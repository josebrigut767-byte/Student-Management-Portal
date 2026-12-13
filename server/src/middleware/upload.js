import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

export const PASSPORT_MAX_BYTES = 2 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PASSPORT_MAX_BYTES, files: 1, fields: 20, fieldSize: 2000 },
  fileFilter: (req, file, cb) =>
    ['image/jpeg', 'image/png'].includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, 'Passport must be a JPG, JPEG or PNG image.', { passport: 'Passport must be a JPG, JPEG or PNG image.' })),
});

export const passportUpload = upload.single('passport');
