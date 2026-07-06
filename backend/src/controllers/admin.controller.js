import { getPool, sql } from '../config/db.js';

const categoryConfig = {
  khoa: {
    table: 'dbo.Khoa',
    key: 'MaKhoa',
    columns: {
      MaKhoa: sql.VarChar(10),
      TenKhoa: sql.NVarChar(100),
      DienThoai: sql.VarChar(20),
      Email: sql.VarChar(120)
    }
  },
  lop: {
    table: 'dbo.Lop',
    key: 'MaLop',
    columns: {
      MaLop: sql.VarChar(10),
      TenLop: sql.NVarChar(100),
      KhoaHoc: sql.VarChar(20),
      MaKhoa: sql.VarChar(10)
    }
  },
  monhoc: {
    table: 'dbo.MonHoc',
    key: 'MaMH',
    columns: {
      MaMH: sql.VarChar(10),
      TenMH: sql.NVarChar(120),
      SoTinChi: sql.Int
    }
  },
  hocphan: {
    table: 'dbo.HocPhan',
    key: 'MaHP',
    columns: {
      MaHP: sql.VarChar(10),
      MaMH: sql.VarChar(10),
      MaGV: sql.VarChar(10),
      HocKy: sql.TinyInt,
      NamHoc: sql.VarChar(9)
    }
  }
};

function getConfig(name) {
  const config = categoryConfig[String(name || '').toLowerCase()];
  if (!config) {
    const error = new Error('Invalid category. Use khoa, lop, monhoc, or hocphan.');
    error.statusCode = 400;
    throw error;
  }
  return config;
}

function bindInputs(request, config, body, includeKey = true) {
  for (const [column, type] of Object.entries(config.columns)) {
    if (!includeKey && column === config.key) continue;
    if (Object.prototype.hasOwnProperty.call(body, column)) {
      request.input(column, type, body[column]);
    }
  }
}

export async function listCategory(req, res) {
  const config = getConfig(req.params.category);
  const pool = await getPool();
  const result = await pool.request().query(`SELECT * FROM ${config.table} ORDER BY ${config.key};`);
  res.json(result.recordset);
}

export async function createCategory(req, res) {
  const config = getConfig(req.params.category);
  const body = req.body;
  const columns = Object.keys(config.columns).filter((column) => Object.prototype.hasOwnProperty.call(body, column));
  if (!columns.includes(config.key)) return res.status(400).json({ message: `${config.key} is required` });

  const pool = await getPool();
  const request = pool.request();
  bindInputs(request, config, body);
  await request.query(`
    INSERT INTO ${config.table} (${columns.join(', ')})
    VALUES (${columns.map((column) => `@${column}`).join(', ')});
  `);
  res.status(201).json({ message: 'Created', key: body[config.key] });
}

export async function updateCategory(req, res) {
  const config = getConfig(req.params.category);
  const keyValue = req.params.id;
  const body = req.body;
  const columns = Object.keys(config.columns)
    .filter((column) => column !== config.key && Object.prototype.hasOwnProperty.call(body, column));

  if (columns.length === 0) return res.status(400).json({ message: 'No updatable fields were provided' });

  const pool = await getPool();
  const request = pool.request();
  request.input('id', config.columns[config.key], keyValue);
  bindInputs(request, config, body, false);
  const result = await request.query(`
    UPDATE ${config.table}
    SET ${columns.map((column) => `${column} = @${column}`).join(', ')}
    WHERE ${config.key} = @id;
  `);
  res.json({ message: 'Updated', rowsAffected: result.rowsAffected[0] });
}

export async function deleteCategory(req, res) {
  const config = getConfig(req.params.category);
  const keyValue = req.params.id;
  const pool = await getPool();
  const request = pool.request();
  request.input('id', config.columns[config.key], keyValue);
  const result = await request.query(`DELETE FROM ${config.table} WHERE ${config.key} = @id;`);
  res.json({ message: 'Deleted', rowsAffected: result.rowsAffected[0] });
}

export async function listStudents(req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT sv.MaSV, sv.HoTen, sv.NgaySinh, sv.GioiTinh, sv.Email, sv.SDT, sv.HocBong,
           l.MaLop, l.TenLop, k.MaKhoa, k.TenKhoa
    FROM dbo.SinhVien sv
    JOIN dbo.Lop l ON l.MaLop = sv.MaLop
    JOIN dbo.Khoa k ON k.MaKhoa = l.MaKhoa
    ORDER BY sv.MaSV;
  `);
  res.json(result.recordset);
}

export async function createStudent(req, res) {
  const { MaSV, HoTen, NgaySinh, GioiTinh, DiaChi, SDT, Email, MaLop, HocBong = 0 } = req.body;
  if (!MaSV || !HoTen || !NgaySinh || !GioiTinh || !Email || !MaLop) {
    return res.status(400).json({ message: 'MaSV, HoTen, NgaySinh, GioiTinh, Email, and MaLop are required' });
  }

  const pool = await getPool();
  await pool.request()
    .input('MaSV', sql.VarChar(10), MaSV)
    .input('HoTen', sql.NVarChar(120), HoTen)
    .input('NgaySinh', sql.Date, NgaySinh)
    .input('GioiTinh', sql.NVarChar(10), GioiTinh)
    .input('DiaChi', sql.NVarChar(255), DiaChi ?? null)
    .input('SDT', sql.VarChar(20), SDT ?? null)
    .input('Email', sql.VarChar(120), Email)
    .input('MaLop', sql.VarChar(10), MaLop)
    .input('HocBong', sql.Float, Number(HocBong))
    .query(`
      INSERT INTO dbo.SinhVien (MaSV, HoTen, NgaySinh, GioiTinh, DiaChi, SDT, Email, MaLop, HocBong)
      VALUES (@MaSV, @HoTen, @NgaySinh, @GioiTinh, @DiaChi, @SDT, @Email, @MaLop, @HocBong);
    `);

  res.status(201).json({ message: 'Student created', MaSV });
}

export async function updateStudent(req, res) {
  const { maSV } = req.params;
  const allowed = {
    HoTen: sql.NVarChar(120),
    NgaySinh: sql.Date,
    GioiTinh: sql.NVarChar(10),
    DiaChi: sql.NVarChar(255),
    SDT: sql.VarChar(20),
    Email: sql.VarChar(120),
    MaLop: sql.VarChar(10),
    HocBong: sql.Float
  };
  const columns = Object.keys(allowed).filter((column) => Object.prototype.hasOwnProperty.call(req.body, column));
  if (columns.length === 0) return res.status(400).json({ message: 'No updatable student fields were provided' });

  const pool = await getPool();
  const request = pool.request().input('maSV', sql.VarChar(10), maSV);
  for (const column of columns) request.input(column, allowed[column], req.body[column]);
  const result = await request.query(`
    UPDATE dbo.SinhVien
    SET ${columns.map((column) => `${column} = @${column}`).join(', ')}
    WHERE MaSV = @maSV;
  `);
  res.json({ message: 'Student updated', rowsAffected: result.rowsAffected[0] });
}

export async function deleteStudent(req, res) {
  const { maSV } = req.params;
  const pool = await getPool();
  const tx = new sql.Transaction(pool);

  try {
    await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
    await new sql.Request(tx)
      .input('maSV', sql.VarChar(10), maSV)
      .query(`
        DELETE FROM dbo.KetQua WHERE MaSV = @maSV;
        DELETE FROM dbo.DangKyHocPhan WHERE MaSV = @maSV;
        DELETE FROM dbo.SinhVien WHERE MaSV = @maSV;
      `);
    await tx.commit();
    res.json({ message: 'Student and related records deleted transactionally', maSV });
  } catch (error) {
    if (!tx._aborted) {
      try { await tx.rollback(); } catch { /* ignore rollback error */ }
    }
    throw error;
  }
}

export async function scholarshipReport(_req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT MaSV, HoTen, MaLop, HocBong
    FROM dbo.SinhVien
    WHERE HocBong > 0
    ORDER BY HocBong DESC, MaSV;
  `);
  res.json(result.recordset);
}

export async function headcountReport(_req, res) {
  const pool = await getPool();
  const byClass = await pool.request().query('SELECT * FROM dbo.v_SiSoLop ORDER BY MaLop;');
  const byFaculty = await pool.request().query(`
    SELECT k.MaKhoa, k.TenKhoa, COUNT(sv.MaSV) AS SiSo
    FROM dbo.Khoa k
    LEFT JOIN dbo.Lop l ON l.MaKhoa = k.MaKhoa
    LEFT JOIN dbo.SinhVien sv ON sv.MaLop = l.MaLop
    GROUP BY k.MaKhoa, k.TenKhoa
    ORDER BY k.MaKhoa;
  `);
  res.json({ byClass: byClass.recordset, byFaculty: byFaculty.recordset });
}
