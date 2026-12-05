import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeSeed } from './seed';
import { validateCandidate } from './utils';

// Local, on-device data store. Good for a demo; a real release needs a backend
// so admins see applications from every candidate's phone.
const STORAGE_KEY = 'edevjobs:data:v1';

// Demo-only admin password. Replace with real login (e.g. Firebase Auth) before release.
export const DEMO_ADMIN_PASSWORD = 'admin123';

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

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function AppProvider({ children }) {
  const [data, setData] = useState(() => ({ ...makeSeed(), profile: emptyProfile, savedJobs: [] }));
  const [ready, setReady] = useState(false);
  // Admin session lasts until the app is closed (not saved to storage).
  const [adminAuthed, setAdminAuthed] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        setData((d) => ({ ...d, ...saved, profile: { ...emptyProfile, ...saved.profile }, savedJobs: saved.savedJobs || [] }));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, ready]);

  const value = useMemo(
    () => ({
      ...data,
      ready,
      adminAuthed,

      // Admin
      adminLogin(password) {
        const ok = password === DEMO_ADMIN_PASSWORD;
        if (ok) setAdminAuthed(true);
        return ok;
      },
      adminLogout() {
        setAdminAuthed(false);
      },
      updateJob(jobId, changes) {
        setData((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, ...changes } : j)) }));
      },
      deleteJob(jobId) {
        setData((d) => ({
          ...d,
          jobs: d.jobs.filter((j) => j.id !== jobId),
          applications: d.applications.filter((a) => a.jobId !== jobId),
          savedJobs: d.savedJobs.filter((id) => id !== jobId),
        }));
      },
      addJob(job) {
        setData((d) => ({
          ...d,
          jobs: [{ ...job, id: newId('job'), open: true, postedAt: Date.now() }, ...d.jobs],
        }));
      },
      toggleJobOpen(jobId) {
        setData((d) => ({
          ...d,
          jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, open: !j.open } : j)),
        }));
      },
      setApplicationStatus(appId, status) {
        setData((d) => ({
          ...d,
          applications: d.applications.map((a) => (a.id === appId ? { ...a, status } : a)),
        }));
      },

      // Candidate
      apply(jobId, form) {
        setData((d) => ({
          ...d,
          applications: [
            { ...form, id: newId('app'), jobId, mine: true, status: 'Applied', appliedAt: Date.now() },
            ...d.applications,
          ],
          // Remember what they typed so the next application is pre-filled.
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
        setData((d) => ({ ...d, profile: { ...d.profile, ...profile } }));
      },
      toggleSaveJob(jobId) {
        setData((d) => ({
          ...d,
          savedJobs: d.savedJobs.includes(jobId) ? d.savedJobs.filter((id) => id !== jobId) : [...d.savedJobs, jobId],
        }));
      },
      withdrawApplication(appId) {
        setData((d) => ({ ...d, applications: d.applications.filter((a) => a.id !== appId) }));
      },
      // "Delete my data": removes the candidate's profile, saved jobs and their own applications.
      deleteMyData() {
        setData((d) => ({
          ...d,
          profile: emptyProfile,
          savedJobs: [],
          applications: d.applications.filter((a) => !a.mine),
        }));
      },
    }),
    [data, ready, adminAuthed]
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
