export function timeAgo(ts) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
}

export function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// "React, Node.js , SQL, react" -> ['React', 'Node.js', 'SQL'] (repeats dropped, ignoring case)
export function splitList(text) {
  const seen = new Set();
  return text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => {
      const k = s.toLowerCase();
      if (!s || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const isPhone = (s) => s.replace(/\D/g, '').length >= 7;

// One set of rules for the candidate profile, used by Add your details, Profile and Apply.
// Every field is mandatory except LinkedIn. Pass only the keys a screen shows; missing keys are skipped.
export function validateCandidate(form) {
  const e = {};
  const has = (k) => k in form;
  if (has('name') && !form.name.trim()) e.name = 'Please enter your full name.';
  if (has('headline') && !form.headline.trim()) e.headline = 'Please add a headline, e.g. React Native Developer.';
  if (has('email') && !isEmail(form.email)) e.email = 'Please enter a valid email.';
  if (has('phone') && !isPhone(form.phone)) e.phone = 'Please enter a valid phone number.';
  if (has('location') && !form.location.trim()) e.location = 'Please enter your city.';
  if (has('about') && form.about.trim().length < 30) e.about = 'Please write at least a couple of sentences (30+ characters).';
  if (has('skillsText') && !splitList(form.skillsText).length) e.skills = 'Please add at least one skill.';
  if (has('interestsText') && !splitList(form.interestsText).length) e.interests = 'Please add at least one interest.';
  if (has('resume') && !form.resume) e.resume = 'Please upload your resume.';
  return e;
}

export function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
