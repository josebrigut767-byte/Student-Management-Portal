import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { validateStudentFields } from '../utils/validators.js';
import { toCsv } from '../utils/csv.js';
import { removeUserFolder } from '../services/storageService.js';
import { attachUrls, findById, parseFilters, applyFilters, applyUpdate } from '../services/studentService.js';

// GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const [{ data: stats, error }, { data: recentRows, error: recentError }] = await Promise.all([
    supabaseAdmin.rpc('get_student_stats'),
    supabaseAdmin.from('students').select('*').order('created_at', { ascending: false }).limit(5),
  ]);
  if (error || recentError) throw error || recentError;
  res.json({
    stats: {
      total: stats.total,
      male: stats.male,
      female: stats.female,
      junior: stats.junior,
      senior: stats.senior,
      today: stats.today,
      byClass: stats.by_class,
    },
    recent: await attachUrls(recentRows),
  });
});

// GET /api/admin/students?search=&class=&gender=&page=&limit=
export const listStudents = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const from = (page - 1) * limit;

  let q = supabaseAdmin.from('students').select('*', { count: 'exact' });
  q = applyFilters(q, parseFilters(req.query)).order('created_at', { ascending: false }).range(from, from + limit - 1);

  const { data, count, error } = await q;
  if (error) throw error;
  res.json({
    students: await attachUrls(data),
    pagination: { page, limit, total: count, totalPages: Math.max(Math.ceil(count / limit), 1) },
  });
});

// GET /api/admin/students/:id
export const getStudent = asyncHandler(async (req, res) => {
  const row = await findById(req.params.id);
  if (!row) throw new HttpError(404, 'Student not found.');
  const [student] = await attachUrls([row]);
  res.json({ student });
});

// PATCH /api/admin/students/:id  (admins may edit every field and replace the passport)
export const updateStudent = asyncHandler(async (req, res) => {
  const row = await findById(req.params.id);
  if (!row) throw new HttpError(404, 'Student not found.');

  const { errors, values } = validateStudentFields(req.body, { partial: true });
  if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);

  const student = await applyUpdate(row, values, req.file);
  res.json({ message: 'Student record updated.', student });
});

// DELETE /api/admin/students/:id  (removes record, passport files and the login account)
export const deleteStudent = asyncHandler(async (req, res) => {
  const row = await findById(req.params.id);
  if (!row) throw new HttpError(404, 'Student not found.');

  await removeUserFolder(row.user_id);
  // Deleting the auth user cascades to students and user_profiles
  const { error } = await supabaseAdmin.auth.admin.deleteUser(row.user_id);
  if (error) {
    console.error(error);
    throw new HttpError(500, 'Could not delete the student record.');
  }
  res.json({ message: 'Student record deleted.' });
});

// GET /api/admin/students/export?class=&gender=&search=
export const exportStudents = asyncHandler(async (req, res) => {
  let q = supabaseAdmin.from('students').select('*');
  q = applyFilters(q, parseFilters(req.query)).order('class').order('surname').limit(10000);
  const { data, error } = await q;
  if (error) throw error;

  const headers = ['Registration ID', 'First Name', 'Surname', 'Class', 'Gender', 'Phone', 'Address', 'Registered On'];
  const rows = data.map((s) => [
    s.registration_number, s.first_name, s.surname, s.class, s.gender, s.phone_number, s.address,
    new Date(s.created_at).toISOString().slice(0, 10),
  ]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="students-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(toCsv(headers, rows));
});
