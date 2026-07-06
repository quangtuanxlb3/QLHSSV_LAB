import { useMemo, useRef, useState } from 'react';
import { Activity, Bug, CheckCircle2, RotateCcw, Play, FlaskConical } from 'lucide-react';
import TerminalPanel from './TerminalPanel.jsx';
import { API_BASE, apiFetch } from '../api/client.js';

const scenarios = [
  {
    id: 'dirty-read',
    title: 'Dirty Read',
    description: 'Phiên 2 đọc dữ liệu học bổng chưa commit, sau đó Phiên 1 rollback.',
    bug: 'READ UNCOMMITTED đọc được 5.000.000 trước khi rollback.',
    fixes: [
      { value: 'readCommitted', label: 'Strict 2PL: READ COMMITTED chặn rồi đọc 3.000.000' },
      { value: 'snapshot', label: 'MVCC: SNAPSHOT đọc ngay phiên bản đã commit' }
    ]
  },
  {
    id: 'non-repeatable-read',
    title: 'Non-Repeatable Read',
    description: 'Phiên 1 đọc học bổng hai lần trong một transaction, trong lúc đó Phiên 2 commit thay đổi.',
    bug: 'READ COMMITTED cho phép lần đọc 1 = 3.000.000 và lần đọc 2 = 6.000.000.',
    fixes: [
      { value: 'repeatableRead', label: 'Strict 2PL: REPEATABLE READ giữ shared lock' },
      { value: 'snapshot', label: 'MVCC: SNAPSHOT giữ hai lần đọc nhất quán' }
    ]
  },
  {
    id: 'phantom-read',
    title: 'Phantom Read',
    description: 'Phiên 1 đếm lớp L01 trong khi Phiên 2 thêm SV999 vào cùng phạm vi.',
    bug: 'REPEATABLE READ bảo vệ các dòng hiện có, không khóa cả phạm vi, nên số lượng 50 thành 51.',
    fixes: [
      { value: 'serializable', label: 'Key-Range Lock: SERIALIZABLE chặn insert vào phạm vi L01' }
    ]
  },
  {
    id: 'lost-update',
    title: 'Lost Update',
    description: 'Hai nhân viên cùng đọc 3.000.000, tính toán trong Node.js rồi ghi đè lên nhau.',
    bug: 'Giá trị cuối thành 4.000.000 thay vì 4.500.000.',
    fixes: [
      { value: 'updlock', label: 'Strict 2PL: UPDLOCK tuần tự hóa thao tác đọc-sửa-ghi' }
    ]
  }
];

function newRunId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `run-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function ConcurrencyLab() {
  const [scenarioId, setScenarioId] = useState('dirty-read');
  const [solution, setSolution] = useState('readCommitted');
  const [logs, setLogs] = useState({ session1: [], session2: [], system: [] });
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);

  const scenario = useMemo(() => scenarios.find((item) => item.id === scenarioId), [scenarioId]);

  function updateScenario(id) {
    const next = scenarios.find((item) => item.id === id);
    setScenarioId(id);
    setSolution(next.fixes[0].value);
    setLastResult(null);
    setError(null);
  }

  function pushLog(event) {
    if (!event.session || event.session === 'system') {
      setLogs((current) => ({ ...current, system: [...current.system, event] }));
      return;
    }
    setLogs((current) => ({
      ...current,
      [event.session]: [...(current[event.session] || []), event]
    }));
  }

  async function run(mode) {
    setRunning(true);
    setError(null);
    setLastResult(null);
    setLogs({ session1: [], session2: [], system: [] });

    const runId = newRunId();
    eventSourceRef.current?.close();
    const eventSource = new EventSource(`${API_BASE}/api/lab/stream/${runId}`);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (message) => {
      const event = JSON.parse(message.data);
      if (event.type === 'done') {
        setLastResult(event.result);
        setRunning(false);
        eventSource.close();
      } else if (event.type === 'error') {
        setError(event.message);
        setRunning(false);
        eventSource.close();
      } else if (event.type !== 'connected') {
        pushLog(event);
      }
    };

    eventSource.onerror = () => {
      setError('Mất kết nối SSE. Hãy kiểm tra log của backend.');
      setRunning(false);
      eventSource.close();
    };

    setTimeout(async () => {
      try {
        const payload = await apiFetch(`/api/lab/${scenarioId}/${mode}`, {
          method: 'POST',
          body: JSON.stringify({ runId, solution })
        });
        setLastResult(payload);
      } catch (requestError) {
        setError(requestError.message);
        setRunning(false);
        eventSource.close();
      }
    }, 250);
  }

  async function resetLab() {
    setError(null);
    setLastResult(null);
    setLogs({ session1: [], session2: [], system: [] });
    await apiFetch('/api/lab/reset', { method: 'POST', body: JSON.stringify({ runId: newRunId() }) });
  }

  return (
    <section className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
              <FlaskConical className="h-4 w-4" /> Lab điều khiển tương tranh SQL Server
            </div>
            <h1 className="text-3xl font-black tracking-tight">Bảng điều khiển chia đôi phiên</h1>
            <p className="mt-2 max-w-3xl text-slate-200">
              Chạy song song hai phiên SQL Server độc lập để quan sát lock, chờ khóa, commit, rollback, MVCC, range lock và UPDLOCK theo thời gian thực.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 text-sm">
            <p className="font-bold">Dữ liệu demo</p>
            <p className="text-slate-200">SV001.HocBong được đặt lại về 3.000.000 trước mỗi lần chạy.</p>
            <p className="text-slate-200">Demo phantom đặt lại SV999 trước mỗi lần chạy.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="mb-2 block text-sm font-bold text-slate-700">Kịch bản</label>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {scenarios.map((item) => (
              <button
                key={item.id}
                onClick={() => updateScenario(item.id)}
                className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${scenarioId === item.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-800'}`}
              >
                <p className="font-black">{item.title}</p>
                <p className={`mt-1 text-xs ${scenarioId === item.id ? 'text-slate-200' : 'text-slate-500'}`}>{item.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="mb-2 block text-sm font-bold text-slate-700">Chiến lược sửa lỗi</label>
          <select
            value={solution}
            onChange={(event) => setSolution(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none ring-slate-900 focus:ring-2"
          >
            {scenario.fixes.map((fix) => (
              <option key={fix.value} value={fix.value}>{fix.label}</option>
            ))}
          </select>
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"><b>Lỗi:</b> {scenario.bug}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => run('bug')}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Bug className="h-5 w-5" /> Chạy chế độ lỗi
        </button>
        <button
          onClick={() => run('fix')}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckCircle2 className="h-5 w-5" /> Chạy chế độ sửa
        </button>
        <button
          onClick={resetLab}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw className="h-5 w-5" /> Đặt lại dữ liệu demo
        </button>
        {running && (
          <span className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 font-semibold text-blue-700">
            <Activity className="h-5 w-5 animate-pulse" /> Đang chạy các transaction đồng thời...
          </span>
        )}
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-semibold text-red-700">{error}</div>}

      {logs.system.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 font-black text-slate-800"><Play className="h-4 w-4" /> Dòng thời gian hệ thống</h3>
          <div className="space-y-2 text-sm text-slate-600">
            {logs.system.map((log, index) => (
              <p key={`system-${index}`}><span className="font-mono text-xs text-slate-400">{new Date(log.timestamp).toLocaleTimeString('vi-VN', { hour12: false })}</span> {log.message}</p>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <TerminalPanel session="session1" logs={logs.session1} running={running} />
        <TerminalPanel session="session2" logs={logs.session2} running={running} />
      </div>

      {lastResult && (
        <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-800 shadow-sm">
          {JSON.stringify(lastResult, null, 2)}
        </pre>
      )}
    </section>
  );
}
