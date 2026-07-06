import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAssignedSections,
  getSectionRoster,
  listDemoLecturerAccounts,
  upsertGrade
} from '../controllers/lecturer.controller.js';

const router = Router();

router.get('/demo-accounts', asyncHandler(listDemoLecturerAccounts));
router.get('/:maGV/sections', requireRole('lecturer', 'admin'), asyncHandler(getAssignedSections));
router.get('/sections/:maHP/roster', requireRole('lecturer', 'admin'), asyncHandler(getSectionRoster));
router.put('/sections/:maHP/students/:maSV/grade', requireRole('lecturer', 'admin'), asyncHandler(upsertGrade));

export default router;
