import { Router } from 'express';
import { register, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { passportUpload } from '../middleware/upload.js';
import { registerLimiter } from '../middleware/rateLimiters.js';

const router = Router();
router.post('/register', registerLimiter, passportUpload, register);
router.get('/me', requireAuth, me);
export default router;
