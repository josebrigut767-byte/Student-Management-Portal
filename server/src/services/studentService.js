import { supabaseAdmin } from '../config/supabase.js';
import { HttpError } from '../utils/httpError.js';
import { CLASSES, GENDERS, UUID_RE } from '../utils/validators.js';
import { detectImageType } from '../utils/fileCheck.js';
import { signedUrlMap, uploadPassport, removeObjects } from './storageService.js';

export function toDTO(row, urls = {}) {
  return {
    id: row.id,
    registrationNumber: row.registration_number,
    firstName: row.first_name,
    surname: row.surname,
    address: row.address,
    phone: row.phone_number,
    gender: row.gender,
    className: row.class,
    passportUrl: urls[row.passport_url] || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function attachUrls(rows) {
  const urls = await signedUrlMap(rows.map((r) => r.passport_url));
  return rows.map((r) => toDTO(r, urls));
}

export async function findByUserId(userId) {
  const { data, error } = await supabaseAdmin.from('students').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function findById(id) {
  if (!UUID_RE.test(id)) throw new HttpError(404, 'Student not found.');
  const { data, error } = await supabaseAdmin.from('students').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

// ---- search + filters (shared by list and CSV export) ----
export function parseFilters(query = {}) {
  const terms = String(query.search || '')
    .replace(/[^A-Za-z0-9À-ÿ'’\- ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  return {
    terms,
    className: CLASSES.includes(query.class) ? query.class : null,
    gender: GENDERS.includes(query.gender) ? query.gender : null,
  };
}

export function applyFilters(q, { terms, className, gender }) {
  if (className) q = q.eq('class', className);
  if (gender) q = q.eq('gender', gender);
  // Each term must match name or registration number (separate .or() calls are ANDed)
  for (const t of terms) {
    q = q.or(`first_name.ilike.%${t}%,surname.ilike.%${t}%,registration_number.ilike.%${t}%`);
  }
  return q;
}

// Applies edits, optionally replacing the passport. Cleans up files if the save fails.
export async function applyUpdate(existing, values, file) {
  const update = { ...values };
  let newPath = null;

  if (file) {
    const type = detectImageType(file.buffer);
    if (!type) throw new HttpError(400, 'The file is not a valid JPG or PNG image.', { passport: 'The file is not a valid JPG or PNG image.' });
    newPath = await uploadPassport(existing.user_id, file.buffer, type);
    update.passport_url = newPath;
  }
  if (!Object.keys(update).length) throw new HttpError(400, 'There is nothing to update.');

  const { data, error } = await supabaseAdmin.from('students').update(update).eq('id', existing.id).select().single();
  if (error) {
    await removeObjects([newPath]);
    if (error.code === '23505') throw new HttpError(409, 'Another student with the same name and phone number already exists.');
    console.error(error);
    throw new HttpError(500, 'Could not save the changes.');
  }
  if (newPath) await removeObjects([existing.passport_url]);
  const [dto] = await attachUrls([data]);
  return dto;
}
