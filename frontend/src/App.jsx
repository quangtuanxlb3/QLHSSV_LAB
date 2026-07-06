import { useEffect, useState } from 'react';
import { DatabaseZap, LayoutDashboard, LogIn, UserRoundCog, UsersRound } from 'lucide-react';
import ConcurrencyLab from './components/ConcurrencyLab.jsx';
import LecturerDashboard from './components/LecturerDashboard.jsx';
import PortalDashboard from './components/PortalDashboard.jsx';
import { apiFetch } from './api/client.js';

const namedDemoAccounts = [
  { maSV: 'SV001', name: 'Nguyễn Văn An', className: 'CNTT 2023A', password: '123456' },
  { maSV: 'SV002', name: 'Trần Thị Bình', className: 'CNTT 2023A', password: '123456' },
  { maSV: 'SV003', name: 'Lê Minh Cường', className: 'CNTT 2023A', password: '123456' },
  { maSV: 'SV004', name: 'Phạm Hoài Dung', className: 'CNTT 2023A', password: '123456' },
  { maSV: 'SV005', name: 'Hoàng Gia Huy', className: 'CNTT 2023A', password: '123456' },
  { maSV: 'SV006', name: 'Võ Thảo Linh', className: 'CNTT 2023B', password: '123456' },
  { maSV: 'SV007', name: 'Đặng Quốc Minh', className: 'QTKD 2023A', password: '123456' },
  { maSV: 'SV008', name: 'Bùi Hà My', className: 'Ngôn ngữ Anh 2023A', password: '123456' },
  { maSV: 'SV009', name: 'Ngô Tuấn Kiệt', className: 'CNTT 2024A', password: '123456' },
  { maSV: 'SV010', name: 'Đỗ Mai Phương', className: 'CNTT 2023B', password: '123456' }
];

const generatedDemoAccounts = Array.from({ length: 45 }, (_, index) => {
  const number = index + 11;
  const maSV = `SV${String(number).padStart(3, '0')}`;
  return {
    maSV,
    name: `Sinh viên demo ${number}`,
    className: 'CNTT 2023A',
    password: '123456'
  };
});

const demoAccounts = [...namedDemoAccounts, ...generatedDemoAccounts];

const fallbackLecturerAccounts = [
  { maGV: 'GV001', name: 'TS. Nguyễn Thanh Tùng', title: 'Tiến sĩ', faculty: 'Công nghệ thông tin', password: '123456' },
  { maGV: 'GV002', name: 'ThS. Trần Mỹ Hạnh', title: 'Thạc sĩ', faculty: 'Công nghệ thông tin', password: '123456' },
  { maGV: 'GV003', name: 'TS. Lê Quốc Việt', title: 'Tiến sĩ', faculty: 'Quản trị kinh doanh', password: '123456' },
  { maGV: 'GV004', name: 'ThS. Phạm Anh Thư', title: 'Thạc sĩ', faculty: 'Ngôn ngữ', password: '123456' },
  { maGV: 'GV005', name: 'PGS. Đặng Minh Khoa', title: 'Phó giáo sư', faculty: 'Công nghệ thông tin', password: '123456' }
];

function LoginPage({ studentAccounts, setStudentAccounts, lecturerAccounts, setLecturerAccounts, onLogin }) {
  const [role, setRole] = useState('student');
  const [accountId, setAccountId] = useState('SV001');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const accounts = role === 'student' ? studentAccounts : lecturerAccounts;
  const selectedAccount = accounts.find((account) => (role === 'student' ? account.maSV : account.maGV) === accountId);

  useEffect(() => {
    async function loadAccounts() {
      try {
        const [studentData, lecturerData] = await Promise.all([
          apiFetch('/api/students/demo-accounts', { role: 'admin' }),
          apiFetch('/api/lecturers/demo-accounts', { role: 'admin' })
        ]);
        if (studentData.length > 0) setStudentAccounts(studentData);
        if (lecturerData.length > 0) setLecturerAccounts(lecturerData);
      } catch {
        setStudentAccounts(demoAccounts);
        setLecturerAccounts(fallbackLecturerAccounts);
      }
    }

    loadAccounts();
  }, []);

  useEffect(() => {
    const firstAccount = accounts[0];
    if (!firstAccount) return;
    setAccountId(role === 'student' ? firstAccount.maSV : firstAccount.maGV);
    setError('');
  }, [role, accounts]);

  function handleSubmit(event) {
    event.preventDefault();
    const account = accounts.find((item) => {
      const id = role === 'student' ? item.maSV : item.maGV;
      return id === accountId && item.password === password;
    });

    if (!account) {
      setError('Tài khoản hoặc mật khẩu không đúng. Mật khẩu demo là 123456.');
      return;
    }

    setError('');
    onLogin({ ...account, role });
  }

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-5">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-500">QLHSSV</p>
            <h1 className="mt-2 text-4xl font-black text-slate-950">Hệ thống quản lý sinh viên</h1>
            <p className="mt-3 max-w-2xl text-slate-600">
              Đăng nhập bằng tài khoản demo để xem hồ sơ sinh viên hoặc vào trang giảng viên để cập nhật điểm theo lớp học phần.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-widest text-slate-500">Khẩu hiệu</p>
            <p className="mt-3 text-2xl font-black leading-tight text-slate-950">
              Quản lý chính xác, tra cứu nhanh, phục vụ sinh viên tốt hơn mỗi ngày.
            </p>
            <p className="mt-3 text-slate-600">
              Một cổng dữ liệu thống nhất cho hồ sơ, điểm số, học phần và học bổng.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-md bg-slate-900 p-2 text-white">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Đăng nhập hệ thống</h2>
              <p className="text-sm text-slate-500">Mật khẩu mẫu cho mọi tài khoản: 123456</p>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <span className="mb-1 block text-sm font-bold text-slate-700">Vai trò</span>
              <div className="grid grid-cols-2 gap-2 rounded-md bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold ${role === 'student' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  <UsersRound className="h-4 w-4" /> Sinh viên
                </button>
                <button
                  type="button"
                  onClick={() => setRole('lecturer')}
                  className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold ${role === 'lecturer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  <UserRoundCog className="h-4 w-4" /> Giảng viên
                </button>
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-bold text-slate-700">{role === 'student' ? 'Tài khoản sinh viên' : 'Tài khoản giảng viên'}</span>
              <select
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-sm outline-none ring-slate-900 focus:ring-2"
              >
                {accounts.map((account) => (
                  <option key={role === 'student' ? account.maSV : account.maGV} value={role === 'student' ? account.maSV : account.maGV}>
                    {role === 'student'
                      ? `${account.maSV} - ${account.name} - ${account.className}`
                      : `${account.maGV} - ${account.name} - ${account.faculty}`}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-bold text-slate-700">Mật khẩu</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-sm outline-none ring-slate-900 focus:ring-2"
              />
            </label>

            {selectedAccount && (
              <div className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">
                <b>{selectedAccount.name}</b>
                <p>{role === 'student' ? `${selectedAccount.maSV} - ${selectedAccount.className}` : `${selectedAccount.maGV} - ${selectedAccount.title} - ${selectedAccount.faculty}`}</p>
              </div>
            )}

            {error && <p className="rounded-md bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

            <button className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-3 font-bold text-white transition hover:bg-slate-800">
              {role === 'student' ? <UsersRound className="h-5 w-5" /> : <UserRoundCog className="h-5 w-5" />} Vào hệ thống
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

export default function App() {
  const [tab, setTab] = useState('portal');
  const [currentUser, setCurrentUser] = useState(null);
  const [studentAccounts, setStudentAccounts] = useState(demoAccounts);
  const [lecturerAccounts, setLecturerAccounts] = useState(fallbackLecturerAccounts);

  if (!currentUser) {
    return (
      <LoginPage
        studentAccounts={studentAccounts}
        setStudentAccounts={setStudentAccounts}
        lecturerAccounts={lecturerAccounts}
        setLecturerAccounts={setLecturerAccounts}
        onLogin={(account) => {
          setCurrentUser(account);
          setTab(account.role === 'lecturer' ? 'lecturer' : 'portal');
        }}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-500">QLHSSV</p>
            <h1 className="text-xl font-black text-slate-900">Hệ thống quản lý sinh viên</h1>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="text-sm text-slate-600">
              <b>{currentUser.role === 'lecturer' ? currentUser.maGV : currentUser.maSV}</b> - {currentUser.name}
            </div>
            <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
              <button
                onClick={() => setTab('portal')}
                disabled={currentUser.role !== 'student'}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition ${tab === 'portal' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
              >
                <LayoutDashboard className="h-4 w-4" /> Quản lý sinh viên
              </button>
              {currentUser.role === 'lecturer' && (
                <button
                  onClick={() => setTab('lecturer')}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition ${tab === 'lecturer' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
                >
                  <UserRoundCog className="h-4 w-4" /> Trang giảng viên
                </button>
              )}
              <button
                onClick={() => setTab('lab')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition ${tab === 'lab' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
              >
                <DatabaseZap className="h-4 w-4" /> Demo tương tranh
              </button>
            </div>
            <button
              onClick={() => {
                setCurrentUser(null);
                setTab('portal');
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-5 py-6">
        {tab === 'portal' && <PortalDashboard currentUser={currentUser} demoAccounts={studentAccounts} />}
        {tab === 'lecturer' && <LecturerDashboard currentUser={currentUser} />}
        {tab === 'lab' && <ConcurrencyLab />}
      </div>
    </main>
  );
}
