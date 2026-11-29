import { Router } from 'express';
import { getMyRecord, updateMyRecord } from '../controllers/studentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { passportUpload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth, requireRole('student'));
router.get('/me', getMyRecord);
router.patch('/me', passportUpload, updateMyRecord);
export default router;
