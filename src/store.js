import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { notify } from './confirm';
import { uploadResume } from './uploadResume';
import { isSupabaseConfigured, RESUME_BUCKET, supabase } from './supabase';
import { validateCandidate } from './utils';

// Jobs and applications live in Supabase so every recruiter sees every application.
// The candidate's own profile and saved jobs stay on this device.
const STORAGE_KEY = 'edevjobs:data:v1';

export const STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];

export const emptyProfile = {
  name: '',
  headline: '',
  email: '',
  phone: '',
  linkedin: '',
  location: '',
  about: '',
  skills: [],
  interests: [],
  resume: null,
};

const AppContext = createContext(null);

// Database rows (snake_case) -> the shapes the screens use.
function toJob(r) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    type: r.type,
    location: r.location,
    address: r.address,
    experience: r.experience,
    description: r.description,
    requirements: r.requirements || [],
    skills: r.skills || [],
    open: r.open,
    postedAt: Date.parse(r.posted_at),
  };
}

function toJobRow(job) {
  return {
    title: job.title,
    category: job.category,
    type: job.type,
    location: job.location,
    address: job.address || '',
    experience: job.experience,
    description: job.description,
    requirements: job.requirements,
    skills: job.skills,
  };
}

function toApplication(r, userId) {
  return {
    id: r.id,
    jobId: r.job_id,
    userId: r.user_id,
    mine: r.user_id === userId,
    name: r.name,
    email: r.email,
    phone: r.phone,
    linkedin: r.linkedin,
    about: r.about,
    skills: r.skills || [],
    resume: r.resume_path ? { name: r.resume_name, size: r.resume_size || 0, path: r.resume_path } : null,
    status: r.status,
    appliedAt: Date.parse(r.applied_at),
  };
}

// Web: remembers a recruiter login for this browser tab only, so reloading the page keeps you
// logged in but a new tab or visit asks for the password. Phones: a fresh app start never counts.
const RECRUITER_TAB_KEY = 'edevjobs:recruiter-tab';
function recruiterTabOpen() {
  if (Platform.OS !== 'web') return false;
  try {
    return window.sessionStorage.getItem(RECRUITER_TAB_KEY) === '1';
  } catch {
    return false;
  }
}
function markRecruiterTab(on) {
  if (Platform.OS !== 'web') return;
  try {
    if (on) window.sessionStorage.setItem(RECRUITER_TAB_KEY, '1');
    else window.sessionStorage.removeItem(RECRUITER_TAB_KEY);
  } catch {
    // Private browsing can block storage; the recruiter simply logs in again.
  }
}

function fail(action, error) {
  console.warn(action, error);
  notify('Something went wrong', `${action} failed. Please check your connection and try again.`);
}

export function AppProvider({ children }) {
  const [local, setLocal] = useState({ profile: emptyProfile, savedJobs: [] });
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applicantCounts, setApplicantCounts] = useState({});
  // Registered candidates, for recruiters (null when the list could not be loaded).
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState(null);
  // Email of a signed-in candidate or recruiter; '' while browsing as a guest (anonymous).
  const [accountEmail, setAccountEmail] = useState('');
  const [adminAuthed, setAdminAuthed] = useState(false);
  // One-time ticket that moves a guest's applications to the account they sign in to.
  const transferTicket = useRef(null);
  // Without a server there is nothing to wait for.
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [backendError, setBackendError] = useState(
    isSupabaseConfigured ? '' : 'The app is not connected to its server yet.'
  );
  const localLoaded = useRef(false);

  // Profile and saved jobs: load once, then save on every change.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        setLocal({ profile: { ...emptyProfile, ...saved.profile }, savedJobs: saved.savedJobs || [] });
      })
      .catch(() => {})
      .finally(() => {
        localLoaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (localLoaded.current) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(local)).catch(() => {});
  }, [local]);

  const refresh = useCallback(async (uid) => {
    if (!supabase) return;
    const [jobsRes, appsRes, countsRes, adminRes] = await Promise.all([
      supabase.from('jobs').select('*').order('posted_at', { ascending: false }),
      supabase.from('applications').select('*').order('applied_at', { ascending: false }),
      supabase.rpc('job_applicant_counts'),
      supabase.rpc('is_admin'),
    ]);
    const error = jobsRes.error || appsRes.error || countsRes.error || adminRes.error;
    if (error) {
      console.warn('Loading data failed', error);
      setBackendError('Could not load jobs. Please check your connection and try again.');
      return;
    }
    setBackendError('');
    setJobs(jobsRes.data.map(toJob));
    setApplications(appsRes.data.map((r) => toApplication(r, uid)));
    setApplicantCounts(Object.fromEntries(countsRes.data.map((c) => [c.job_id, Number(c.total)])));
    setAdminAuthed(Boolean(adminRes.data));

    // Recruiters also get the list of registered candidates.
    if (adminRes.data) {
      const usersRes = await supabase.rpc('admin_list_users');
      if (usersRes.error) {
        console.warn('Loading users failed (run supabase/schema.sql again?)', usersRes.error);
        setUsers(null);
      } else {
        setUsers(
          usersRes.data.map((u) => ({
            id: u.id,
            email: u.email,
            joinedAt: Date.parse(u.created_at),
            lastSignInAt: u.last_sign_in_at ? Date.parse(u.last_sign_in_at) : null,
            applications: Number(u.applications),
          }))
        );
      }
    } else {
      setUsers([]);
    }
  }, []);

  // Every visitor gets a session: recruiters log in, candidates are signed in anonymously
  // so their applications are tied to them without creating an account.
  // Returns the signed-in user (a guest gets an anonymous one).
  const ensureSession = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      // Ask the server too: idle anonymous accounts are cleaned up after 30 days (supabase/cleanup.sql).
      const { data: check, error: checkErr } = await supabase.auth.getUser();
      if (check && check.user) return check.user;
      if (checkErr && checkErr.status && checkErr.status < 500) await supabase.auth.signOut({ scope: 'local' });
      else return data.session.user; // Offline or server trouble: keep the saved session.
    }
    const { data: anon, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    return anon.user;
  }, []);

  const setUser = useCallback((user) => {
    setUserId(user.id);
    setAccountEmail(user.is_anonymous ? '' : user.email || '');
  }, []);

  useEffect(() => {
    if (!supabase) return;
    ensureSession()
      .then(async (user) => {
        // Recruiter logins last until the app (or browser tab) is closed: a saved recruiter
        // session from an earlier visit is signed out, so the password is asked again.
        if (!user.is_anonymous && !recruiterTabOpen()) {
          const { data: isAdmin } = await supabase.rpc('is_admin');
          if (isAdmin) {
            await supabase.auth.signOut();
            user = await ensureSession();
          }
        }
        setUser(user);
        return refresh(user.id);
      })
      .catch((e) => {
        console.warn('Starting session failed', e);
        setBackendError('Could not connect to the server. Please try again later.');
      })
      .finally(() => setReady(true));
  }, [ensureSession, refresh, setUser]);

  // After signing out (recruiter or candidate), continue as a fresh guest.
  const continueAsGuest = useCallback(async () => {
    await supabase.auth.signOut();
    const user = await ensureSession();
    setUser(user);
    await refresh(user.id);
  }, [ensureSession, refresh, setUser]);

  // A guest who already applied gets a one-time ticket, so those applications move to the account.
  const prepareTransfer = useCallback(async () => {
    transferTicket.current = null;
    if (accountEmail || !applications.some((a) => a.mine)) return;
    const { data: ticket, error } = await supabase.rpc('create_transfer_ticket');
    if (error) console.warn('Could not prepare moving guest applications', error);
    transferTicket.current = ticket || null;
  }, [accountEmail, applications]);

  const finishSignIn = useCallback(
    async (user) => {
      if (transferTicket.current) {
        const { error } = await supabase.rpc('redeem_transfer_ticket', { ticket: transferTicket.current });
        if (error) console.warn('Moving guest applications failed', error);
        transferTicket.current = null;
      }
      setUser(user);
      await refresh(user.id);
    },
    [refresh, setUser]
  );

  const value = useMemo(
    () => ({
      ...local,
      jobs,
      applications,
      applicantCounts,
      users,
      ready,
      adminAuthed,
      backendError,
      accountEmail,
      refresh: () => refresh(userId),

      // Candidate accounts (email + password). Each returns an error message, or '' on success.
      async candidateSignUp(email, password) {
        if (!supabase) return 'The app is not connected to its server yet.';
        await prepareTransfer();
        const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password });
        if (error) {
          console.warn('Sign up failed', error);
          if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) {
            return 'An account with this email already exists. Choose "Sign in" instead.';
          }
          if (error.code === 'weak_password') return 'Please choose a stronger password (at least 8 characters).';
          if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
          return 'Could not create your account. Please check your connection and try again.';
        }
        // With "Confirm email" switched on in Supabase, sign-up waits for an email link instead.
        if (!data.session) return 'Account created. Please confirm it from the email we sent, then sign in.';
        await finishSignIn(data.user);
        return '';
      },
      async candidateSignIn(email, password) {
        if (!supabase) return 'The app is not connected to its server yet.';
        await prepareTransfer();
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) {
          console.warn('Sign in failed', error);
          if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
          return 'Incorrect email or password. Please try again.';
        }
        await finishSignIn(data.user);
        return '';
      },
      async candidateSignOut() {
        await continueAsGuest();
      },

      // Forgot password: email a reset code, then set a new password with it.
      // Needs custom SMTP and {{ .Token }} in Supabase's "Reset password" email template.
      async requestPasswordReset(email) {
        if (!supabase) return 'The app is not connected to its server yet.';
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
        if (!error) return '';
        console.warn('Password reset email failed', error);
        if (error.status === 429) return 'Too many requests. Please wait a minute and try again.';
        return 'Could not send the reset code. Please check the email address and try again.';
      },
      // Returns { error, isRecruiter }. On success the user is signed in with the new password.
      async resetPassword(email, code, newPassword) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: code.trim(),
          type: 'recovery',
        });
        if (error) return { error: 'That code is wrong or has expired. Check it, or send a new code.' };
        const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
        if (pwError) {
          console.warn('Setting new password failed', pwError);
          await continueAsGuest();
          if (pwError.code === 'weak_password') return { error: 'Please choose a stronger password (at least 8 characters).' };
          if (pwError.code === 'same_password') return { error: 'Please choose a password different from your old one.' };
          return { error: 'Could not save the new password. Please try again.' };
        }
        const { data: isRecruiter } = await supabase.rpc('is_admin');
        if (isRecruiter) markRecruiterTab(true);
        setUser(data.user);
        await refresh(data.user.id);
        return { error: '', isRecruiter: Boolean(isRecruiter) };
      },

      // Admin
      async adminLogin(email, password) {
        if (!supabase) return 'The app is not connected to its server yet.';
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return 'Incorrect email or password. Please try again.';
        const { data: isAdmin } = await supabase.rpc('is_admin');
        if (!isAdmin) {
          await continueAsGuest();
          return 'This account does not have recruiter access.';
        }
        markRecruiterTab(true);
        setUser(data.user);
        await refresh(data.user.id);
        return '';
      },
      async adminLogout() {
        markRecruiterTab(false);
        setAdminAuthed(false);
        await continueAsGuest();
      },
      async addJob(job) {
        const { data, error } = await supabase.from('jobs').insert(toJobRow(job)).select().single();
        if (error) return fail('Posting the job', error);
        setJobs((js) => [toJob(data), ...js]);
      },
      async updateJob(jobId, changes) {
        setJobs((js) => js.map((j) => (j.id === jobId ? { ...j, ...changes } : j)));
        const { error } = await supabase.from('jobs').update(toJobRow(changes)).eq('id', jobId);
        if (error) {
          fail('Saving the job', error);
          refresh(userId);
        }
      },
      async deleteJob(jobId) {
        const paths = applications.filter((a) => a.jobId === jobId && a.resume).map((a) => a.resume.path);
        setJobs((js) => js.filter((j) => j.id !== jobId));
        setApplications((as) => as.filter((a) => a.jobId !== jobId));
        const { error } = await supabase.from('jobs').delete().eq('id', jobId);
        if (error) {
          fail('Deleting the job', error);
          refresh(userId);
          return;
        }
        if (paths.length) supabase.storage.from(RESUME_BUCKET).remove(paths);
      },
      async toggleJobOpen(jobId) {
        const job = jobs.find((j) => j.id === jobId);
        if (!job) return;
        setJobs((js) => js.map((j) => (j.id === jobId ? { ...j, open: !job.open } : j)));
        const { error } = await supabase.from('jobs').update({ open: !job.open }).eq('id', jobId);
        if (error) {
          fail('Updating the job', error);
          refresh(userId);
        }
      },
      async setApplicationStatus(appId, status) {
        setApplications((as) => as.map((a) => (a.id === appId ? { ...a, status } : a)));
        const { error } = await supabase.from('applications').update({ status }).eq('id', appId);
        if (error) {
          fail('Updating the status', error);
          refresh(userId);
        }
      },
      // Opens an applicant's resume through a link that works for one hour.
      async openResume(app) {
        const { data, error } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(app.resume.path, 3600);
        if (error) return fail('Opening the resume', error);
        return data.signedUrl;
      },

      // Candidate
      // Uploads the resume and saves the application. Throws if either step fails.
      async apply(jobId, form) {
        if (!supabase) throw new Error('Not connected');
        const uid = userId || (await ensureSession()).id;
        let resumeFields = { resume_path: null, resume_name: null, resume_size: null };
        if (form.resume) {
          const safeName = form.resume.name.replace(/[^\w.-]+/g, '_');
          const path = `${uid}/${jobId}-${Date.now()}-${safeName}`;
          await uploadResume(path, form.resume);
          resumeFields = { resume_path: path, resume_name: form.resume.name, resume_size: form.resume.size || null };
        }
        const { data, error } = await supabase
          .from('applications')
          .insert({
            job_id: jobId,
            name: form.name,
            email: form.email,
            phone: form.phone,
            linkedin: form.linkedin,
            about: form.about,
            skills: form.skills,
            ...resumeFields,
          })
          .select()
          .single();
        if (error) {
          if (resumeFields.resume_path) supabase.storage.from(RESUME_BUCKET).remove([resumeFields.resume_path]);
          throw error;
        }
        setApplications((as) => [toApplication(data, uid), ...as]);
        setApplicantCounts((c) => ({ ...c, [jobId]: (c[jobId] || 0) + 1 }));
        // Remember what they typed so the next application is pre-filled.
        setLocal((d) => ({
          ...d,
          profile: {
            ...d.profile,
            name: form.name,
            email: form.email,
            phone: form.phone,
            linkedin: form.linkedin,
            about: form.about,
            skills: form.skills.length ? form.skills : d.profile.skills,
            resume: form.resume || d.profile.resume,
          },
        }));
      },
      saveProfile(profile) {
        setLocal((d) => ({ ...d, profile: { ...d.profile, ...profile } }));
      },
      toggleSaveJob(jobId) {
        setLocal((d) => ({
          ...d,
          savedJobs: d.savedJobs.includes(jobId) ? d.savedJobs.filter((id) => id !== jobId) : [...d.savedJobs, jobId],
        }));
      },
      async withdrawApplication(appId) {
        const app = applications.find((a) => a.id === appId);
        setApplications((as) => as.filter((a) => a.id !== appId));
        if (app) setApplicantCounts((c) => ({ ...c, [app.jobId]: Math.max(0, (c[app.jobId] || 1) - 1) }));
        const { error } = await supabase.from('applications').delete().eq('id', appId);
        if (error) {
          fail('Cancelling the application', error);
          refresh(userId);
          return;
        }
        if (app && app.resume) supabase.storage.from(RESUME_BUCKET).remove([app.resume.path]);
      },
      // "Delete my data": removes the candidate's profile, saved jobs, their applications and resumes.
      async deleteMyData() {
        const mine = applications.filter((a) => a.mine);
        setLocal({ profile: emptyProfile, savedJobs: [] });
        setApplications((as) => as.filter((a) => !a.mine));
        if (!supabase || !mine.length) return;
        const { error } = await supabase.from('applications').delete().eq('user_id', userId);
        if (error) {
          fail('Deleting your applications', error);
          refresh(userId);
          return;
        }
        const paths = mine.filter((a) => a.resume).map((a) => a.resume.path);
        if (paths.length) supabase.storage.from(RESUME_BUCKET).remove(paths);
        refresh(userId);
      },
    }),
    [local, jobs, applications, applicantCounts, users, ready, adminAuthed, backendError, accountEmail, userId, refresh, ensureSession, setUser, continueAsGuest, prepareTransfer, finishSignIn]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

export function hasApplied(applications, jobId) {
  return applications.some((a) => a.mine && a.jobId === jobId);
}

export function profileCompletion(p) {
  const checks = [
    p.name,
    p.headline,
    p.email,
    p.phone,
    p.location,
    p.about && p.about.length >= 30,
    p.skills.length > 0,
    p.interests.length > 0,
    p.resume,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

// True when every mandatory profile field is filled in correctly.
export function isProfileComplete(p) {
  const errors = validateCandidate({
    ...p,
    skillsText: p.skills.join(', '),
    interestsText: p.interests.join(', '),
  });
  return Object.keys(errors).length === 0;
}
