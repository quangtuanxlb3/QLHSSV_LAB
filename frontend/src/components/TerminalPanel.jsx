import { Clock, Database, ShieldAlert, CheckCircle2 } from 'lucide-react';

const sessionMeta = {
  session1: {
    title: 'Phiên 1',
    subtitle: 'Transaction học vụ / công tác sinh viên',
    border: 'border-blue-200',
    header: 'bg-blue-600',
    badge: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  session2: {
    title: 'Phiên 2',
    subtitle: 'Transaction tài chính / quản trị cạnh tranh',
    border: 'border-orange-200',
    header: 'bg-orange-500',
    badge: 'bg-orange-50 text-orange-700 border-orange-200'
  }
};

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('vi-VN', { hour12: false });
}

export default function TerminalPanel({ session, logs, running }) {
  const meta = sessionMeta[session];
  return (
    <div className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${meta.border}`}>
      <div className={`${meta.header} px-5 py-4 text-white`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">{meta.title}</h3>
            <p className="text-sm opacity-90">{meta.subtitle}</p>
          </div>
          {running ? (
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Đang chạy</span>
          ) : (
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Sẵn sàng</span>
          )}
        </div>
      </div>

      <div className="terminal-scrollbar h-[520px] overflow-y-auto bg-slate-950 p-4 font-mono text-sm text-slate-100">
        {logs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-slate-500">
            <div>
              <Database className="mx-auto mb-3 h-8 w-8" />
              <p>Chưa có log. Hãy chọn kịch bản rồi chạy chế độ lỗi hoặc chế độ sửa.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log, index) => {
              const isAnomaly = Boolean(log.anomaly);
              const isFixed = Boolean(log.fixedBy);
              return (
                <div key={`${session}-${index}`} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <Clock className="h-3 w-3" />
                    <span>{formatTime(log.timestamp)}</span>
                    {isAnomaly && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-400/40 bg-red-500/10 px-2 py-0.5 text-red-200">
                        <ShieldAlert className="h-3 w-3" /> {log.anomaly}
                      </span>
                    )}
                    {isFixed && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" /> đã sửa: {log.fixedBy}
                      </span>
                    )}
                  </div>
                  <p className="leading-relaxed text-slate-100">{log.message}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-slate-50 px-5 py-3">
        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${meta.badge}`}>
          {logs.length} sự kiện
        </span>
      </div>
    </div>
  );
}
