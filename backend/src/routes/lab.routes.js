import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { streamLabLogs, runLabScenario, resetLab } from '../controllers/lab.controller.js';

const router = Router();

router.get('/stream/:runId', streamLabLogs);
router.post('/reset', asyncHandler(resetLab));
router.post('/:scenario/:mode', asyncHandler(runLabScenario));

export default router;
