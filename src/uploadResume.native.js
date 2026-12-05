import { RESUME_BUCKET, supabase, supabaseKey, supabaseUrl } from './supabase';

// Phones: upload with a multipart form so React Native's networking reads the picked file
// (file:// or content://) itself. Reading it in JavaScript is blocked by file permissions in
// Expo Go, and supabase-js's own form handling needs FormData methods React Native lacks.
export async function uploadResume(path, resume) {
  const { data } = await supabase.auth.getSession();
  const token = data.session ? data.session.access_token : supabaseKey;

  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', {
    uri: resume.uri,
    name: resume.name,
    type: resume.mimeType || 'application/pdf',
  });

  const res = await fetch(`${supabaseUrl}/storage/v1/object/${RESUME_BUCKET}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: supabaseKey, 'x-upsert': 'false' },
    body: form,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Resume upload failed (${res.status}): ${detail}`);
  }
}
