import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  scholarshipReport,
  headcountReport
} from '../controllers/admin.controller.js';

const router = Router();

router.use(requireRole('admin'));

router.get('/categories/:category', asyncHandler(listCategory));
router.post('/categories/:category', asyncHandler(createCategory));
router.put('/categories/:category/:id', asyncHandler(updateCategory));
router.delete('/categories/:category/:id', asyncHandler(deleteCategory));

router.get('/students', asyncHandler(listStudents));
router.post('/students', asyncHandler(createStudent));
router.put('/students/:maSV', asyncHandler(updateStudent));
router.delete('/students/:maSV', asyncHandler(deleteStudent));

router.get('/reports/scholarships', asyncHandler(scholarshipReport));
router.get('/reports/headcounts', asyncHandler(headcountReport));

export default router;
