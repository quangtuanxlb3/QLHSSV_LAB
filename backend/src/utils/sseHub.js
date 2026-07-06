const clients = new Map();
const buffers = new Map();
const MAX_BUFFERED_EVENTS = 200;

function writeEvent(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

export function registerSseClient(runId, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  if (!clients.has(runId)) clients.set(runId, new Set());
  clients.get(runId).add(res);

  writeEvent(res, {
    type: 'connected',
    runId,
    timestamp: new Date().toISOString(),
    message: 'SSE stream connected'
  });

  const buffered = buffers.get(runId) || [];
  for (const event of buffered) writeEvent(res, event);

  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 15000);

  res.on('close', () => {
    clearInterval(keepAlive);
    const set = clients.get(runId);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) clients.delete(runId);
  });
}

export function emit(runId, payload) {
  const event = {
    timestamp: new Date().toISOString(),
    ...payload
  };

  const buffered = buffers.get(runId) || [];
  buffered.push(event);
  if (buffered.length > MAX_BUFFERED_EVENTS) buffered.shift();
  buffers.set(runId, buffered);

  const set = clients.get(runId);
  if (!set) return;
  for (const res of set) writeEvent(res, event);
}

export function clearRun(runId) {
  buffers.delete(runId);
}
