import { RESUME_BUCKET, supabase, supabaseKey, supabaseUrl } from './supabase';

// Phones: upload with a multipart form so React Native's own networking reads the picked file
// (file:// or content://) from its path. Things that do not work here:
// - reading the file in JavaScript (expo-file-system): denied by file permissions in Expo Go;
// - supabase-js upload with FormData: it needs FormData methods React Native lacks;
// - fetch: Expo SDK 58 replaces it with expo/fetch, which rejects { uri } form parts.
// XMLHttpRequest still goes through React Native's networking, which supports { uri } parts.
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

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${supabaseUrl}/storage/v1/object/${RESUME_BUCKET}/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', supabaseKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Resume upload failed (${xhr.status}): ${xhr.responseText}`));
    };
    xhr.onerror = () => reject(new Error('Resume upload failed: network error'));
    xhr.ontimeout = () => reject(new Error('Resume upload failed: timed out'));
    xhr.timeout = 60000;
    xhr.send(form);
  });
}
