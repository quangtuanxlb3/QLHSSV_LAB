import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getStudentProfile,
  getTranscript,
  listDemoStudentAccounts,
  listCourseSections,
  registerCourseSection
} from '../controllers/student.controller.js';

const router = Router();

router.get('/courses', asyncHandler(listCourseSections));
router.get('/demo-accounts', asyncHandler(listDemoStudentAccounts));
router.get('/:maSV/profile', requireRole('student', 'admin'), asyncHandler(getStudentProfile));
router.get('/:maSV/transcript', requireRole('student', 'admin'), asyncHandler(getTranscript));
router.post('/:maSV/registrations', requireRole('student', 'admin'), asyncHandler(registerCourseSection));

export default router;
