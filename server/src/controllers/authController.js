import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { validateStudentFields, validateAccount } from '../utils/validators.js';
import { detectImageType } from '../utils/fileCheck.js';
import { uploadPassport, removeObjects } from '../services/storageService.js';
import { attachUrls, findByUserId } from '../services/studentService.js';

// POST /api/auth/register  (public, multipart/form-data)
// Always creates a STUDENT. There is no way to request the admin role here.
export const register = asyncHandler(async (req, res) => {
  const { errors, values } = validateStudentFields(req.body);
  const account = validateAccount(req.body);
  Object.assign(errors, account.errors);

  const type = req.file ? detectImageType(req.file.buffer) : null;
  if (!req.file) errors.passport = 'Please upload a passport photograph.';
  else if (!type) errors.passport = 'The file is not a valid JPG or PNG image.';

  if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: account.email,
    password: req.body.password,
    email_confirm: true,
  });
  if (error) {
    if (error.code === 'email_exists' || /already/i.test(error.message)) {
      throw new HttpError(409, 'An account with this email already exists.', { email: 'An account with this email already exists.' });
    }
    if (error.code === 'weak_password') {
      throw new HttpError(400, 'That password is too weak.', { password: 'Choose a stronger password.' });
    }
    console.error(error);
    throw new HttpError(500, 'Could not create the account.');
  }

  const userId = data.user.id;
  let passportPath = null;
  try {
    // The database trigger already adds the 'student' profile; this is a harmless safety net
    await supabaseAdmin.from('user_profiles').upsert({ user_id: userId, role: 'student' }, { onConflict: 'user_id', ignoreDuplicates: true });

    passportPath = await uploadPassport(userId, req.file.buffer, type);
    const { data: row, error: insertError } = await supabaseAdmin
      .from('students')
      .insert({ ...values, passport_url: passportPath, user_id: userId })
      .select()
      .single();
    if (insertError) throw insertError;

    const [student] = await attachUrls([row]);
    res.status(201).json({ message: 'Registration successful.', student });
  } catch (err) {
    // Roll back so a failed registration leaves nothing behind
    await removeObjects([passportPath]);
    await supabaseAdmin.auth.admin.deleteUser(userId);
    if (err.code === '23505') {
      throw new HttpError(409, 'A student with the same name and phone number is already registered.');
    }
    if (err instanceof HttpError) throw err;
    console.error(err);
    throw new HttpError(500, 'Registration failed. Please try again.');
  }
});

// GET /api/auth/me  (any signed-in user)
export const me = asyncHandler(async (req, res) => {
  let student = null;
  if (req.user.role === 'student') {
    const row = await findByUserId(req.user.id);
    if (row) [student] = await attachUrls([row]);
  }
  res.json({ id: req.user.id, email: req.user.email, role: req.user.role, student });
});
