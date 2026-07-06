import { getPool, sql } from '../config/db.js';

export async function listDemoLecturerAccounts(_req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT gv.MaGV AS maGV,
           gv.HoTen AS name,
           gv.HocVi AS title,
           k.TenKhoa AS faculty,
           '123456' AS password
    FROM dbo.GiangVien gv
    JOIN dbo.Khoa k ON k.MaKhoa = gv.MaKhoa
    ORDER BY gv.MaGV;
  `);

  res.json(result.recordset);
}

export async function getAssignedSections(req, res) {
  const maGV = req.params.maGV || req.user.id;
  if (!maGV) return res.status(400).json({ message: 'Missing MaGV' });

  const pool = await getPool();
  const result = await pool.request()
    .input('maGV', sql.VarChar(10), maGV)
    .query(`
      SELECT hp.MaHP, mh.MaMH, mh.TenMH, mh.SoTinChi, hp.HocKy, hp.NamHoc
      FROM dbo.HocPhan hp
      JOIN dbo.MonHoc mh ON mh.MaMH = hp.MaMH
      WHERE hp.MaGV = @maGV
      ORDER BY hp.NamHoc DESC, hp.HocKy, hp.MaHP;
    `);

  res.json(result.recordset);
}

async function ensureSectionAccess(pool, maHP, user) {
  if (user?.role === 'admin') return;

  const result = await pool.request()
    .input('maHP', sql.VarChar(10), maHP)
    .input('maGV', sql.VarChar(10), user?.id || '')
    .query(`
      SELECT 1 AS allowed
      FROM dbo.HocPhan
      WHERE MaHP = @maHP AND MaGV = @maGV;
    `);

  if (result.recordset.length === 0) {
    const error = new Error('Lecturer is not assigned to this course section');
    error.statusCode = 403;
    throw error;
  }
}

export async function getSectionRoster(req, res) {
  const { maHP } = req.params;
  const pool = await getPool();
  await ensureSectionAccess(pool, maHP, req.user);

  const result = await pool.request()
    .input('maHP', sql.VarChar(10), maHP)
    .query(`
      WITH Roster AS (
        SELECT sv.MaSV, sv.HoTen, sv.Email, l.TenLop,
               kq.DiemQT, kq.DiemThi,
               CAST(CASE WHEN kq.MaSV IS NULL THEN NULL ELSE kq.DiemQT * 0.4 + kq.DiemThi * 0.6 END AS DECIMAL(4,2)) AS DiemTongKet
        FROM dbo.DangKyHocPhan dk
        JOIN dbo.SinhVien sv ON sv.MaSV = dk.MaSV
        JOIN dbo.Lop l ON l.MaLop = sv.MaLop
        LEFT JOIN dbo.KetQua kq ON kq.MaSV = dk.MaSV AND kq.MaHP = dk.MaHP
        WHERE dk.MaHP = @maHP
      )
      SELECT *,
             CASE
               WHEN DiemTongKet IS NULL THEN NULL
               ELSE RANK() OVER (ORDER BY CASE WHEN DiemTongKet IS NULL THEN 1 ELSE 0 END, DiemTongKet DESC, MaSV)
             END AS XepHang
      FROM Roster
      ORDER BY MaSV;
    `);
  res.json(result.recordset);
}

export async function upsertGrade(req, res) {
  const { maSV, maHP } = req.params;
  const { diemQT, diemThi } = req.body;

  if (diemQT == null || diemThi == null) {
    return res.status(400).json({ message: 'diemQT and diemThi are required' });
  }
  if (Number(diemQT) < 0 || Number(diemQT) > 10 || Number(diemThi) < 0 || Number(diemThi) > 10) {
    return res.status(400).json({ message: 'Scores must be between 0 and 10' });
  }

  const pool = await getPool();
  await ensureSectionAccess(pool, maHP, req.user);

  const tx = new sql.Transaction(pool);

  try {
    await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
    const request = new sql.Request(tx);
    request.input('maSV', sql.VarChar(10), maSV);
    request.input('maHP', sql.VarChar(10), maHP);
    request.input('diemQT', sql.Decimal(4, 2), Number(diemQT));
    request.input('diemThi', sql.Decimal(4, 2), Number(diemThi));

    await request.query(`
      IF NOT EXISTS (SELECT 1 FROM dbo.DangKyHocPhan WHERE MaSV = @maSV AND MaHP = @maHP)
      BEGIN
        THROW 50001, 'Student is not registered for this course section', 1;
      END;

      MERGE dbo.KetQua AS target
      USING (SELECT @maSV AS MaSV, @maHP AS MaHP) AS source
      ON target.MaSV = source.MaSV AND target.MaHP = source.MaHP
      WHEN MATCHED THEN
        UPDATE SET DiemQT = @diemQT, DiemThi = @diemThi
      WHEN NOT MATCHED THEN
        INSERT (MaSV, MaHP, DiemQT, DiemThi)
        VALUES (@maSV, @maHP, @diemQT, @diemThi);
    `);

    await tx.commit();
    res.json({ message: 'Grade saved', maSV, maHP, diemQT: Number(diemQT), diemThi: Number(diemThi) });
  } catch (error) {
    if (!tx._aborted) {
      try { await tx.rollback(); } catch { /* ignore rollback error */ }
    }
    throw error;
  }
}
