import { Router } from 'express';
import { getStats, listStudents, getStudent, updateStudent, deleteStudent, exportStudents } from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { passportUpload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth, requireRole('admin')); // every admin route is protected here
router.get('/stats', getStats);
router.get('/students/export', exportStudents); // must come before /students/:id
router.get('/students', listStudents);
router.get('/students/:id', getStudent);
router.patch('/students/:id', passportUpload, updateStudent);
router.delete('/students/:id', deleteStudent);
export default router;
