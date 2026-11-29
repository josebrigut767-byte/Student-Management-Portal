import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { validateStudentFields } from '../utils/validators.js';
import { attachUrls, findByUserId, applyUpdate } from '../services/studentService.js';

// GET /api/students/me
export const getMyRecord = asyncHandler(async (req, res) => {
  const row = await findByUserId(req.user.id);
  if (!row) throw new HttpError(404, 'No student record was found for your account.');
  const [student] = await attachUrls([row]);
  res.json({ student });
});

// PATCH /api/students/me  (students may change only address, phone and passport)
export const updateMyRecord = asyncHandler(async (req, res) => {
  const row = await findByUserId(req.user.id);
  if (!row) throw new HttpError(404, 'No student record was found for your account.');

  const { errors, values } = validateStudentFields(req.body, { fields: ['address', 'phone'], partial: true });
  if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);

  const student = await applyUpdate(row, values, req.file);
  res.json({ message: 'Your details have been updated.', student });
});
