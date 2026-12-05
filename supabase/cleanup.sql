-- eDev Jobs: nightly cleanup of idle anonymous accounts.
-- Every visitor gets an anonymous account so their applications belong to them.
-- Visitors who never apply leave empty accounts behind; this removes them after 30 days.
--
-- Setup (once):
--   1. Database -> Extensions: enable "pg_cron".
--   2. SQL Editor -> New query: paste this file -> Run.
-- Accounts with at least one application are never touched.

select cron.schedule(
  'delete-idle-anonymous-users',
  '0 3 * * *', -- every day at 03:00 UTC
  $$
    delete from auth.users u
    where u.is_anonymous
      and u.created_at < now() - interval '30 days'
      and not exists (select 1 from public.applications a where a.user_id = u.id);
  $$
);

-- To see it:    select * from cron.job;
-- To remove it: select cron.unschedule('delete-idle-anonymous-users');
