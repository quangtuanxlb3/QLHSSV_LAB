import { Router } from 'express';
import studentRoutes from './student.routes.js';
import lecturerRoutes from './lecturer.routes.js';
import adminRoutes from './admin.routes.js';
import labRoutes from './lab.routes.js';

const router = Router();

router.use('/students', studentRoutes);
router.use('/lecturers', lecturerRoutes);
router.use('/admin', adminRoutes);
router.use('/lab', labRoutes);

export default router;
