-- eDev Jobs database setup.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: it skips what already exists.

-- ---------------------------------------------------------------------------
-- Admins: user ids allowed to manage jobs and see every application.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
-- No policies: nobody can read or change this table from the app.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Jobs: anyone can read; only admins can add, edit or delete.
-- ---------------------------------------------------------------------------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  type text not null,
  location text not null,
  address text not null default '',
  experience text not null,
  description text not null,
  requirements text[] not null default '{}',
  skills text[] not null default '{}',
  open boolean not null default true,
  posted_at timestamptz not null default now()
);
alter table public.jobs enable row level security;

drop policy if exists "Anyone can read jobs" on public.jobs;
create policy "Anyone can read jobs" on public.jobs
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Admins manage jobs" on public.jobs
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;

-- ---------------------------------------------------------------------------
-- Applications: a candidate sees and withdraws only their own;
-- admins see all and change the status.
-- Candidates are signed in anonymously by the app, so each has a user id.
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  email text not null,
  phone text not null,
  linkedin text not null default '',
  about text not null,
  skills text[] not null default '{}',
  resume_path text,
  resume_name text,
  resume_size integer,
  status text not null default 'Applied'
    check (status in ('Applied', 'Shortlisted', 'Interview', 'Hired', 'Rejected')),
  applied_at timestamptz not null default now(),
  unique (job_id, user_id)
);
alter table public.applications enable row level security;

drop policy if exists "Read own or admin" on public.applications;
create policy "Read own or admin" on public.applications
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Apply to open jobs" on public.applications;
create policy "Apply to open jobs" on public.applications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'Applied'
    and exists (select 1 from public.jobs j where j.id = job_id and j.open)
  );

drop policy if exists "Admins update status" on public.applications;
create policy "Admins update status" on public.applications
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Withdraw own or admin delete" on public.applications;
create policy "Withdraw own or admin delete" on public.applications
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

grant select, insert, update, delete on public.applications to authenticated;

-- Applicant count per job, shown to candidates without revealing who applied.
create or replace function public.job_applicant_counts()
returns table (job_id uuid, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select a.job_id, count(*) from public.applications a group by a.job_id;
$$;
grant execute on function public.job_applicant_counts() to anon, authenticated;

-- Registered candidates (not guests, not recruiters), for the recruiter dashboard's Users list.
-- Account emails live in auth.users, which the app cannot read directly; this checks the
-- caller is a recruiter first.
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  applications bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Recruiters only';
  end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at,
      (select count(*) from public.applications a where a.user_id = u.id)
    from auth.users u
    where not coalesce(u.is_anonymous, false)
      and not exists (select 1 from public.admins ad where ad.user_id = u.id)
    order by u.created_at desc;
end;
$$;
revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- ---------------------------------------------------------------------------
-- Moving a guest's applications to their account when they sign in.
-- While still a guest, the app asks for a one-time ticket. After signing in with
-- the email code it redeems the ticket, which moves the guest's applications over.
-- Tickets work once and expire after 30 minutes.
-- ---------------------------------------------------------------------------
create table if not exists public.transfer_tickets (
  token uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.transfer_tickets enable row level security;
-- No policies: only the two functions below touch this table.

create or replace function public.create_transfer_ticket()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  ticket uuid;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true then
    raise exception 'Only guests can create a transfer ticket';
  end if;
  delete from public.transfer_tickets where created_at < now() - interval '30 minutes';
  insert into public.transfer_tickets (from_user) values (auth.uid()) returning token into ticket;
  return ticket;
end;
$$;

create or replace function public.redeem_transfer_ticket(ticket uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  guest uuid;
  moved integer;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from public.transfer_tickets
  where token = ticket and created_at > now() - interval '30 minutes'
  returning from_user into guest;
  if guest is null or guest = auth.uid() then
    return 0;
  end if;
  -- Skip jobs the account has already applied to (one application per job).
  update public.applications a
  set user_id = auth.uid()
  where a.user_id = guest
    and not exists (
      select 1 from public.applications b where b.user_id = auth.uid() and b.job_id = a.job_id
    );
  get diagnostics moved = row_count;
  return moved;
end;
$$;

revoke execute on function public.create_transfer_ticket() from public, anon;
revoke execute on function public.redeem_transfer_ticket(uuid) from public, anon;
grant execute on function public.create_transfer_ticket() to authenticated;
grant execute on function public.redeem_transfer_ticket(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Resume files: private bucket. Each candidate uploads into a folder named
-- after their user id; they and admins can read it.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes', 'resumes', false, 5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

drop policy if exists "Upload own resume" on storage.objects;
create policy "Upload own resume" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Read own resume or admin" on storage.objects;
create policy "Read own resume or admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'resumes'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

drop policy if exists "Delete own resume or admin" on storage.objects;
create policy "Delete own resume or admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'resumes'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

-- ---------------------------------------------------------------------------
-- Sample jobs, added only when the jobs table is empty.
-- ---------------------------------------------------------------------------
insert into public.jobs (title, category, type, location, experience, description, requirements, skills, posted_at)
select * from (values
  ('React Native Developer', 'Engineering', 'Full Time', 'Remote', '2-4 yrs',
   'Build and ship our cross-platform mobile apps for Android and iOS. You will work closely with design and backend teams to deliver smooth, reliable features.',
   array['2+ years building apps with React Native', 'Published at least one app on Play Store or App Store', 'Comfortable with REST APIs and Git'],
   array['React Native', 'JavaScript', 'TypeScript', 'REST APIs'], now() - interval '2 days'),
  ('Senior Software Engineer', 'Engineering', 'Full Time', 'Remote India', '6+ yrs',
   'Lead the design and development of scalable backend services and mentor other engineers on the team.',
   array['6+ years of professional software development', 'Strong experience with Node.js or Java', 'Experience designing APIs and databases'],
   array['Node.js', 'Java', 'SQL', 'AWS'], now() - interval '4 days'),
  ('Data Engineer', 'Engineering', 'Full Time', 'Remote', '2-4 yrs',
   'Design and maintain data pipelines that power analytics and reporting for our clients.',
   array['Experience with Python and SQL', 'Hands-on with ETL tools and cloud data warehouses'],
   array['Python', 'SQL', 'ETL', 'Spark'], now() - interval '6 days'),
  ('IT Support Specialist', 'Administrator', 'Full Time', 'Chennai', '2-5 yrs',
   'Support our team with hardware, software and network issues, and keep our systems running smoothly.',
   array['2+ years in IT support', 'Good knowledge of Windows, networking and Office 365'],
   array['Windows', 'Networking', 'Office 365'], now() - interval '8 days')
) as seed
where not exists (select 1 from public.jobs);

-- ---------------------------------------------------------------------------
-- Make someone an admin (run separately, after creating their account under
-- Authentication -> Users -> Add user, with "Auto confirm user" ticked):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'recruiter@example.com';
-- ---------------------------------------------------------------------------
