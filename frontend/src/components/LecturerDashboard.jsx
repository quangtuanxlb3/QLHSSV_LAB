import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Save, Trophy, UserRoundCog } from 'lucide-react';
import { apiFetch } from '../api/client.js';

function toScore(value) {
  if (value == null || value === '') return '';
  return Number(value).toFixed(2);
}

export default function LecturerDashboard({ currentUser }) {
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [roster, setRoster] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedSection = useMemo(() => {
    return sections.find((section) => section.MaHP === selectedSectionId);
  }, [sections, selectedSectionId]);

  const rankedRoster = useMemo(() => {
    return roster
      .filter((student) => student.DiemTongKet != null)
      .sort((first, second) => Number(second.DiemTongKet) - Number(first.DiemTongKet) || first.MaSV.localeCompare(second.MaSV))
      .map((student, index) => ({ ...student, XepHang: index + 1 }));
  }, [roster]);

  useEffect(() => {
    async function loadSections() {
      setError('');
      try {
        const data = await apiFetch(`/api/lecturers/${currentUser.maGV}/sections`, {
          role: 'lecturer',
          userId: currentUser.maGV
        });
        setSections(data);
        setSelectedSectionId(data[0]?.MaHP || '');
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadSections();
  }, [currentUser]);

  useEffect(() => {
    if (!selectedSectionId) return;

    async function loadRoster() {
      setError('');
      setMessage('');
      try {
        const data = await apiFetch(`/api/lecturers/sections/${selectedSectionId}/roster`, {
          role: 'lecturer',
          userId: currentUser.maGV
        });
        setRoster(data);
        setDrafts(Object.fromEntries(data.map((student) => [
          student.MaSV,
          {
            diemQT: toScore(student.DiemQT),
            diemThi: toScore(student.DiemThi)
          }
        ])));
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadRoster();
  }, [selectedSectionId, currentUser]);

  function updateDraft(maSV, field, value) {
    setDrafts((current) => ({
      ...current,
      [maSV]: {
        ...current[maSV],
        [field]: value
      }
    }));
  }

  async function saveGrade(student) {
    const draft = drafts[student.MaSV] || {};
    const diemQT = Number(draft.diemQT);
    const diemThi = Number(draft.diemThi);

    if (!Number.isFinite(diemQT) || !Number.isFinite(diemThi) || diemQT < 0 || diemQT > 10 || diemThi < 0 || diemThi > 10) {
      setError('Điểm phải là số từ 0 đến 10.');
      return;
    }

    setSavingId(student.MaSV);
    setError('');
    setMessage('');

    try {
      await apiFetch(`/api/lecturers/sections/${selectedSectionId}/students/${student.MaSV}/grade`, {
        method: 'PUT',
        role: 'lecturer',
        userId: currentUser.maGV,
        body: JSON.stringify({ diemQT, diemThi })
      });

      setRoster((current) => current.map((item) => {
        if (item.MaSV !== student.MaSV) return item;
        return {
          ...item,
          DiemQT: diemQT,
          DiemThi: diemThi,
          DiemTongKet: Number((diemQT * 0.4 + diemThi * 0.6).toFixed(2))
        };
      }));
      setMessage(`Đã lưu điểm cho ${student.MaSV} - ${student.HoTen}.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <section className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-500">Trang giảng viên</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">{currentUser.name}</h2>
            <p className="mt-1 text-slate-600">{currentUser.maGV} - {currentUser.title} - {currentUser.faculty}</p>
          </div>
          <div className="flex min-w-0 max-w-lg flex-1 items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2">
            <BookOpenCheck className="h-4 w-4 shrink-0 text-slate-500" />
            <select
              value={selectedSectionId}
              onChange={(event) => setSelectedSectionId(event.target.value)}
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
              aria-label="Chọn lớp học phần"
            >
              {sections.map((section) => (
                <option key={section.MaHP} value={section.MaHP}>
                  {section.MaHP} - {section.TenMH} - HK{section.HocKy}, {section.NamHoc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Lớp học phần</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{selectedSection?.MaHP || '--'}</p>
          <p className="text-sm text-slate-500">{selectedSection?.TenMH || 'Chưa chọn học phần'}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Số sinh viên</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{roster.length}</p>
          <p className="text-sm text-slate-500">trong danh sách lớp</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Trọng số điểm</p>
          <p className="mt-2 text-2xl font-black text-slate-900">40/60</p>
          <p className="text-sm text-slate-500">quá trình / thi</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Đã có điểm</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{rankedRoster.length}</p>
          <p className="text-sm text-slate-500">sinh viên được xếp hạng</p>
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 font-semibold text-red-700">{error}</div>}
      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 font-semibold text-emerald-700">{message}</div>}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <Trophy className="h-5 w-5 text-slate-700" />
          <h3 className="font-black text-slate-900">Bảng xếp hạng điểm tổng kết</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3">Hạng</th>
                <th className="px-5 py-3">Mã SV</th>
                <th className="px-5 py-3">Họ tên</th>
                <th className="px-5 py-3">Lớp</th>
                <th className="px-5 py-3 text-right">Điểm tổng kết</th>
              </tr>
            </thead>
            <tbody>
              {rankedRoster.slice(0, 10).map((student) => (
                <tr key={`rank-${student.MaSV}`} className="border-t border-slate-100">
                  <td className="px-5 py-3">
                    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-md bg-slate-900 px-2 font-black text-white">
                      {student.XepHang}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-bold text-slate-900">{student.MaSV}</td>
                  <td className="px-5 py-3">{student.HoTen}</td>
                  <td className="px-5 py-3 text-slate-500">{student.TenLop}</td>
                  <td className="px-5 py-3 text-right font-black text-slate-900">{Number(student.DiemTongKet).toFixed(2)}</td>
                </tr>
              ))}
              {rankedRoster.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-slate-500">Chưa có điểm để xếp hạng.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <UserRoundCog className="h-5 w-5 text-slate-700" />
          <h3 className="font-black text-slate-900">Danh sách và nhập điểm sinh viên</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3">Hạng</th>
                <th className="px-5 py-3">Mã SV</th>
                <th className="px-5 py-3">Họ tên</th>
                <th className="px-5 py-3">Lớp</th>
                <th className="px-5 py-3">Điểm QT</th>
                <th className="px-5 py-3">Điểm thi</th>
                <th className="px-5 py-3">Tổng kết</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((student) => {
                const draft = drafts[student.MaSV] || {};
                const diemQT = Number(draft.diemQT);
                const diemThi = Number(draft.diemThi);
                const finalScore = Number.isFinite(diemQT) && Number.isFinite(diemThi)
                  ? (diemQT * 0.4 + diemThi * 0.6).toFixed(2)
                  : '--';

                return (
                  <tr key={student.MaSV} className="border-t border-slate-100">
                    <td className="px-5 py-3 font-bold text-slate-900">{rankedRoster.find((item) => item.MaSV === student.MaSV)?.XepHang || '--'}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{student.MaSV}</td>
                    <td className="px-5 py-3">{student.HoTen}</td>
                    <td className="px-5 py-3 text-slate-500">{student.TenLop}</td>
                    <td className="px-5 py-3">
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        value={draft.diemQT ?? ''}
                        onChange={(event) => updateDraft(student.MaSV, 'diemQT', event.target.value)}
                        className="w-24 rounded-md border border-slate-300 px-3 py-2 outline-none ring-slate-900 focus:ring-2"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        value={draft.diemThi ?? ''}
                        onChange={(event) => updateDraft(student.MaSV, 'diemThi', event.target.value)}
                        className="w-24 rounded-md border border-slate-300 px-3 py-2 outline-none ring-slate-900 focus:ring-2"
                      />
                    </td>
                    <td className="px-5 py-3 font-bold text-slate-900">{finalScore}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => saveGrade(student)}
                        disabled={savingId === student.MaSV}
                        className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" /> {savingId === student.MaSV ? 'Đang lưu' : 'Lưu'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {roster.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-5 py-10 text-center text-slate-500">Chưa có sinh viên trong lớp học phần này.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
