import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import authRoutes from './authRoutes.js';
import studentRoutes from './studentRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

router.get('/health/db', async (req, res) => {
  const { error } = await supabaseAdmin.from('students').select('id', { head: true, count: 'exact' });
  if (error) return res.status(503).json({ database: 'unavailable' });
  res.json({ database: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/admin', adminRoutes);

export default router;
