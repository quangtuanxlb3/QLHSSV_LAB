import { v4 as uuidv4 } from 'uuid';
import { registerSseClient, clearRun, emit } from '../utils/sseHub.js';
import {
  resetLabState,
  runDirtyRead,
  runNonRepeatableRead,
  runPhantomRead,
  runLostUpdate
} from '../services/lab.service.js';

const scenarioMap = {
  'dirty-read': runDirtyRead,
  'non-repeatable-read': runNonRepeatableRead,
  'phantom-read': runPhantomRead,
  'lost-update': runLostUpdate
};

export function streamLabLogs(req, res) {
  registerSseClient(req.params.runId, res);
}

export async function runLabScenario(req, res) {
  const { scenario, mode } = req.params;
  const runner = scenarioMap[scenario];
  if (!runner) return res.status(400).json({ message: 'Unknown scenario' });
  if (!['bug', 'fix'].includes(mode)) return res.status(400).json({ message: 'Mode must be bug or fix' });

  const runId = req.body.runId || uuidv4();
  const solution = req.body.solution;
  clearRun(runId);

  try {
    const result = await runner(runId, mode, solution);
    emit(runId, { type: 'done', session: 'system', message: 'Scenario completed', result });
    res.json({ runId, ...result });
  } catch (error) {
    emit(runId, { type: 'error', session: 'system', message: error.message });
    throw error;
  }
}

export async function resetLab(req, res) {
  const runId = req.body.runId || uuidv4();
  const result = await resetLabState(runId);
  res.json({ runId, ...result });
}
