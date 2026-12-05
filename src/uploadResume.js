import { RESUME_BUCKET, supabase } from './supabase';

// Web: the document picker gives a blob: or data: URL, which fetch can read.
// Phones use uploadResume.native.js instead.
export async function uploadResume(path, resume) {
  const body = await (await fetch(resume.uri)).arrayBuffer();
  const { error } = await supabase.storage
    .from(RESUME_BUCKET)
    .upload(path, body, { contentType: resume.mimeType || 'application/pdf' });
  if (error) throw error;
}
