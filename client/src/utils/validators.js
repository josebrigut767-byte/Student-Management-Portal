import { CLASSES, GENDERS, PASSPORT_TYPES, PASSPORT_MAX_BYTES } from './constants';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-zÀ-ÿ'’\- ]+$/;

export function validatePhone(value) {
  const v = (value || '').trim();
  if (!v) return 'Phone number is required.';
  if (!/^[+\d\s()-]+$/.test(v)) return 'Use digits only (you may include +, spaces or hyphens).';
  const digits = v.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return 'Phone number must have 10 to 15 digits.';
  return '';
}

export function validatePassport(file) {
  if (!file) return 'Please upload a passport photograph.';
  if (!PASSPORT_TYPES.includes(file.type)) return 'Passport must be a JPG, JPEG or PNG image.';
  if (file.size > PASSPORT_MAX_BYTES) return 'Passport must be 2 MB or smaller.';
  return '';
}

export function validatePassword(value) {
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.';
  return '';
}

export function validateEmail(value) {
  const v = (value || '').trim();
  if (!v) return 'Email is required.';
  if (!EMAIL_RE.test(v)) return 'Enter a valid email address.';
  return '';
}

export function validateRegistration(f) {
  const e = {};
  if (!f.firstName.trim()) e.firstName = 'First name is required.';
  else if (!NAME_RE.test(f.firstName.trim())) e.firstName = 'Use letters only.';
  if (!f.surname.trim()) e.surname = 'Surname is required.';
  else if (!NAME_RE.test(f.surname.trim())) e.surname = 'Use letters only.';
  if (!f.address.trim()) e.address = 'Address is required.';
  else if (f.address.trim().length < 8) e.address = 'Enter the full home address.';
  const phone = validatePhone(f.phone); if (phone) e.phone = phone;
  if (!GENDERS.includes(f.gender)) e.gender = 'Select a gender.';
  if (!CLASSES.includes(f.className)) e.className = 'Select a class.';
  const email = validateEmail(f.email); if (email) e.email = email;
  const pw = validatePassword(f.password); if (pw) e.password = pw;
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match.';
  const pp = validatePassport(f.passport); if (pp) e.passport = pp;
  return e;
}
