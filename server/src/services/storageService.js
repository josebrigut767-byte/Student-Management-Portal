import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const bucket = () => supabaseAdmin.storage.from(env.passportBucket);

export async function uploadPassport(userId, buffer, { ext, mime }) {
  const path = `${userId}/passport-${Date.now()}.${ext}`;
  const { error } = await bucket().upload(path, buffer, { contentType: mime, upsert: false });
  if (error) {
    console.error('Passport upload failed:', error);
    throw new HttpError(500, 'Could not upload the passport photograph.');
  }
  return path;
}

export async function removeObjects(paths) {
  const list = paths.filter(Boolean);
  if (!list.length) return;
  const { error } = await bucket().remove(list);
  if (error) console.error('Passport cleanup failed:', error);
}

export async function removeUserFolder(userId) {
  const { data, error } = await bucket().list(userId);
  if (error) return console.error('Passport list failed:', error);
  await removeObjects((data || []).map((f) => `${userId}/${f.name}`));
}

// Returns { [path]: signedUrl } valid for one hour
export async function signedUrlMap(paths) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {};
  const { data, error } = await bucket().createSignedUrls(unique, 3600);
  if (error) {
    console.error('Signed URL failed:', error);
    return {};
  }
  return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}
