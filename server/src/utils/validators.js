export const CLASSES = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'];
export const GENDERS = ['Male', 'Female'];

const NAME_RE = /^[A-Za-zÀ-ÿ'’\- ]+$/;
const PHONE_RE = /^[+\d\s()-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const cleanText = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

function nameRule(label) {
  return (raw) => {
    const value = cleanText(raw);
    if (!value) return { error: `${label} is required.` };
    if (value.length > 60) return { error: `${label} must be 60 characters or fewer.` };
    if (!NAME_RE.test(value)) return { error: 'Use letters only.' };
    return { value };
  };
}

// key = field name sent by the client, col = database column
const SPEC = {
  firstName: { col: 'first_name', validate: nameRule('First name') },
  surname: { col: 'surname', validate: nameRule('Surname') },
  address: {
    col: 'address',
    validate: (raw) => {
      const value = cleanText(raw);
      if (!value) return { error: 'Address is required.' };
      if (value.length < 8) return { error: 'Enter the full home address.' };
      if (value.length > 300) return { error: 'Address must be 300 characters or fewer.' };
      return { value };
    },
  },
  phone: {
    col: 'phone_number',
    validate: (raw) => {
      const value = cleanText(raw);
      if (!value) return { error: 'Phone number is required.' };
      if (!PHONE_RE.test(value) || value.length > 20) return { error: 'Use digits only (you may include +, spaces or hyphens).' };
      const digits = value.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) return { error: 'Phone number must have 10 to 15 digits.' };
      return { value };
    },
  },
  gender: {
    col: 'gender',
    validate: (raw) => (GENDERS.includes(raw) ? { value: raw } : { error: 'Select a gender.' }),
  },
  className: {
    col: 'class',
    validate: (raw) => (CLASSES.includes(raw) ? { value: raw } : { error: 'Select a class.' }),
  },
};

/**
 * Validates student fields. Returns { errors, values }:
 *  - errors keyed by input name (firstName, phone, ...)
 *  - values keyed by database column (first_name, phone_number, ...)
 * `fields` limits which inputs are read; `partial` skips fields that were not sent.
 */
export function validateStudentFields(input = {}, { fields = Object.keys(SPEC), partial = false } = {}) {
  const errors = {};
  const values = {};
  for (const key of fields) {
    const raw = input[key];
    if (partial && raw === undefined) continue;
    const result = SPEC[key].validate(raw);
    if (result.error) errors[key] = result.error;
    else values[SPEC[key].col] = result.value;
  }
  return { errors, values };
}

export function validateAccount({ email, password } = {}) {
  const errors = {};
  const cleanEmail = cleanText(email).toLowerCase();
  if (!cleanEmail) errors.email = 'Email is required.';
  else if (cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) errors.email = 'Enter a valid email address.';

  if (typeof password !== 'string' || !password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Use at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Include at least one letter and one number.';

  return { errors, email: cleanEmail };
}
