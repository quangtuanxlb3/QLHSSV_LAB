import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpenCheck, ClipboardList, GraduationCap, Search, UserRound, UsersRound } from 'lucide-react';
import { apiFetch } from '../api/client.js';

function Card({ icon: Icon, title, children }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2 text-slate-800">
        <Icon className="h-5 w-5" />
        <h3 className="font-black">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export default function PortalDashboard({ currentUser, demoAccounts = [] }) {
  const [selectedStudentId, setSelectedStudentId] = useState(currentUser?.maSV || 'SV001');
  const [profile, setProfile] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [sections, setSections] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [headcounts, setHeadcounts] = useState(null);
  const [error, setError] = useState(null);
  const selectedAccount = demoAccounts.find((account) => account.maSV === selectedStudentId);

  const totalStudents = useMemo(() => {
    return headcounts?.byClass?.reduce((sum, item) => sum + Number(item.SiSo || 0), 0) || 0;
  }, [headcounts]);

  const averageScholarship = useMemo(() => {
    if (scholarships.length === 0) return 0;
    const total = scholarships.reduce((sum, student) => sum + Number(student.HocBong || 0), 0);
    return Math.round(total / scholarships.length);
  }, [scholarships]);

  useEffect(() => {
    setSelectedStudentId(currentUser?.maSV || 'SV001');
  }, [currentUser]);

  useEffect(() => {
    async function loadStudent() {
      setError(null);
      setProfile(null);
      setTranscript(null);

      try {
        const [profileData, transcriptData] = await Promise.all([
          apiFetch(`/api/students/${selectedStudentId}/profile`, { role: 'student', userId: selectedStudentId }),
          apiFetch(`/api/students/${selectedStudentId}/transcript`, { role: 'student', userId: selectedStudentId })
        ]);

        setProfile(profileData);
        setTranscript(transcriptData);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadStudent();
  }, [selectedStudentId]);

  useEffect(() => {
    async function loadReports() {
      try {
        const [sectionData, scholarshipData, headcountData] = await Promise.all([
          apiFetch('/api/lecturers/GV001/sections', { role: 'admin' }),
          apiFetch('/api/admin/reports/scholarships', { role: 'admin' }),
          apiFetch('/api/admin/reports/headcounts', { role: 'admin' })
        ]);
        setSections(sectionData);
        setScholarships(scholarshipData.slice(0, 5));
        setHeadcounts(headcountData);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadReports();
  }, []);

  if (error) {
    return <div className="rounded-lg border border-red-200 bg-red-50 p-4 font-semibold text-red-700">{error}</div>;
  }

  return (
    <section className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-500">Bảng điều khiển học vụ</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">Quản lý hồ sơ sinh viên</h2>
            <p className="mt-1 text-slate-600">Theo dõi hồ sơ, bảng điểm, lớp học phần, học bổng và sĩ số lớp trong một màn hình.</p>
          </div>
          <div className="flex min-w-0 max-w-md flex-1 items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-slate-500" />
            <select
              value={selectedStudentId}
              onChange={(event) => setSelectedStudentId(event.target.value)}
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
              aria-label="Tìm sinh viên"
            >
              {demoAccounts.map((account) => (
                <option key={account.maSV} value={account.maSV}>
                  {account.maSV} - {account.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Sinh viên đang xem</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{profile?.MaSV || selectedStudentId}</p>
          <p className="text-sm text-slate-500">{profile?.HoTen || selectedAccount?.name || 'Đang tải hồ sơ'}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Tổng tín chỉ</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{transcript?.totalCredits ?? '--'}</p>
          <p className="text-sm text-slate-500">GPA /10: {transcript?.gpa10 ?? '--'}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Tổng sinh viên</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{totalStudents || '--'}</p>
          <p className="text-sm text-slate-500">{headcounts?.byClass?.length || 0} lớp đang quản lý</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Học bổng TB</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{averageScholarship ? averageScholarship.toLocaleString('vi-VN') : '--'}</p>
          <p className="text-sm text-slate-500">Top {scholarships.length || 0} sinh viên</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card icon={UserRound} title={`Hồ sơ sinh viên: ${selectedStudentId}`}>
          {profile ? (
            <dl className="space-y-2 text-sm">
              <div><dt className="font-bold text-slate-500">Họ tên</dt><dd>{profile.HoTen}</dd></div>
              <div><dt className="font-bold text-slate-500">Lớp</dt><dd>{profile.TenLop}</dd></div>
              <div><dt className="font-bold text-slate-500">Khoa</dt><dd>{profile.TenKhoa}</dd></div>
              <div><dt className="font-bold text-slate-500">Học bổng</dt><dd>{Number(profile.HocBong).toLocaleString('vi-VN')} VND</dd></div>
            </dl>
          ) : <p className="text-slate-500">Đang tải...</p>}
        </Card>

        <Card icon={GraduationCap} title="Bảng điểm và GPA">
          {transcript ? (
            <div className="space-y-3 text-sm">
              <div className="rounded-md bg-slate-50 p-3">
                <p><b>Tổng tín chỉ:</b> {transcript.totalCredits}</p>
                <p><b>GPA /10:</b> {transcript.gpa10}</p>
                <p><b>GPA /4:</b> {transcript.gpa4}</p>
              </div>
              <ul className="space-y-2">
                {transcript.courses.map((course) => (
                  <li key={course.MaHP} className="rounded-md border border-slate-100 p-3">
                    <b>{course.TenMH}</b> - {course.DiemTongKet}
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="text-slate-500">Đang tải...</p>}
        </Card>

        <Card icon={BookOpenCheck} title="Lớp học phần của giảng viên: GV001">
          <ul className="space-y-2 text-sm">
            {sections.map((section) => (
              <li key={section.MaHP} className="rounded-md border border-slate-100 p-3">
                <b>{section.MaHP}</b> - {section.TenMH}<br />
                <span className="text-slate-500">HK{section.HocKy}, {section.NamHoc}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card icon={Award} title="Báo cáo học bổng cao nhất">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr><th className="py-2">Sinh viên</th><th>Lớp</th><th className="text-right">Học bổng</th></tr>
              </thead>
              <tbody>
                {scholarships.map((student) => (
                  <tr key={student.MaSV} className="border-t border-slate-100">
                    <td className="py-2"><b>{student.MaSV}</b> {student.HoTen}</td>
                    <td>{student.MaLop}</td>
                    <td className="text-right">{Number(student.HocBong).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card icon={UsersRound} title="Sĩ số theo lớp">
          <div className="grid gap-2 sm:grid-cols-2">
            {headcounts?.byClass?.map((item) => (
              <div key={item.MaLop} className="rounded-md bg-slate-50 p-3 text-sm">
                <b>{item.MaLop}</b> - {item.TenLop}
                <p className="text-slate-500">{item.SiSo} sinh viên</p>
              </div>
            )) || <p className="text-slate-500">Đang tải...</p>}
          </div>
        </Card>
      </div>

      <Card icon={ClipboardList} title="Ghi chú vận hành">
        <div className="grid gap-3 text-sm text-slate-600 md:grid-cols-3">
          <p>Tra cứu hồ sơ dùng mã sinh viên, ví dụ SV001.</p>
          <p>Tab Demo tương tranh chỉ dùng để minh họa lỗi giao dịch SQL Server.</p>
          <p>Dữ liệu học bổng trong demo có thể được reset trước mỗi lần chạy kịch bản.</p>
        </div>
      </Card>
    </section>
  );
}
