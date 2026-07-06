import { getPool, sql } from '../config/db.js';

export async function listDemoStudentAccounts(_req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT sv.MaSV AS maSV,
           sv.HoTen AS name,
           l.TenLop AS className,
           '123456' AS password
    FROM dbo.SinhVien sv
    JOIN dbo.Lop l ON l.MaLop = sv.MaLop
    ORDER BY sv.MaSV;
  `);

  res.json(result.recordset);
}

export async function getStudentProfile(req, res) {
  const maSV = req.params.maSV || req.user.id;
  if (!maSV) return res.status(400).json({ message: 'Missing MaSV' });

  const pool = await getPool();
  const result = await pool.request()
    .input('maSV', sql.VarChar(10), maSV)
    .query(`
      SELECT sv.MaSV, sv.HoTen, sv.NgaySinh, sv.GioiTinh, sv.DiaChi, sv.SDT, sv.Email,
             sv.HocBong, l.MaLop, l.TenLop, k.MaKhoa, k.TenKhoa
      FROM dbo.SinhVien sv
      JOIN dbo.Lop l ON l.MaLop = sv.MaLop
      JOIN dbo.Khoa k ON k.MaKhoa = l.MaKhoa
      WHERE sv.MaSV = @maSV;
    `);

  if (result.recordset.length === 0) return res.status(404).json({ message: 'Student not found' });
  res.json(result.recordset[0]);
}

export async function getTranscript(req, res) {
  const maSV = req.params.maSV || req.user.id;
  if (!maSV) return res.status(400).json({ message: 'Missing MaSV' });

  const pool = await getPool();
  const result = await pool.request()
    .input('maSV', sql.VarChar(10), maSV)
    .query(`
      SELECT MaSV, HoTen, MaHP, MaMH, TenMH, SoTinChi, DiemQT, DiemThi, DiemTongKet
      FROM dbo.v_BangDiem
      WHERE MaSV = @maSV
      ORDER BY MaHP;
    `);

  const rows = result.recordset;
  const totalCredits = rows.reduce((sum, row) => sum + Number(row.SoTinChi), 0);
  const weightedScore = rows.reduce((sum, row) => sum + Number(row.DiemTongKet) * Number(row.SoTinChi), 0);
  const gpa10 = totalCredits > 0 ? Number((weightedScore / totalCredits).toFixed(2)) : null;
  const gpa4 = gpa10 == null ? null : Number((gpa10 / 10 * 4).toFixed(2));

  res.json({ maSV, totalCredits, gpa10, gpa4, courses: rows });
}

export async function listCourseSections(_req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT hp.MaHP, mh.MaMH, mh.TenMH, mh.SoTinChi, gv.MaGV, gv.HoTen AS TenGV, hp.HocKy, hp.NamHoc
    FROM dbo.HocPhan hp
    JOIN dbo.MonHoc mh ON mh.MaMH = hp.MaMH
    JOIN dbo.GiangVien gv ON gv.MaGV = hp.MaGV
    ORDER BY hp.NamHoc DESC, hp.HocKy, hp.MaHP;
  `);
  res.json(result.recordset);
}

export async function registerCourseSection(req, res) {
  const maSV = req.params.maSV || req.user.id;
  const { maHP } = req.body;
  if (!maSV || !maHP) return res.status(400).json({ message: 'MaSV and maHP are required' });

  const pool = await getPool();
  const tx = new sql.Transaction(pool);

  try {
    await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    const request = new sql.Request(tx);
    request.input('maSV', sql.VarChar(10), maSV);
    request.input('maHP', sql.VarChar(10), maHP);

    const existing = await request.query(`
      SELECT 1 AS existsFlag
      FROM dbo.DangKyHocPhan WITH (UPDLOCK, HOLDLOCK)
      WHERE MaSV = @maSV AND MaHP = @maHP;
    `);

    if (existing.recordset.length > 0) {
      await tx.rollback();
      return res.status(409).json({ message: 'Student already registered this course section' });
    }

    await new sql.Request(tx)
      .input('maSV', sql.VarChar(10), maSV)
      .input('maHP', sql.VarChar(10), maHP)
      .query(`
        INSERT INTO dbo.DangKyHocPhan (MaSV, MaHP, NgayDangKy)
        VALUES (@maSV, @maHP, SYSUTCDATETIME());
      `);

    await tx.commit();
    res.status(201).json({ message: 'Registration created', maSV, maHP });
  } catch (error) {
    if (!tx._aborted) {
      try { await tx.rollback(); } catch { /* ignore rollback error */ }
    }
    throw error;
  }
}
