/*
  QLHSSV - Student Profile Management System & Concurrency Control Lab
  Run as a SQL Server login that can create/drop databases.
*/

IF DB_ID(N'QLHSSV') IS NOT NULL
BEGIN
    ALTER DATABASE QLHSSV SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE QLHSSV;
END;
GO

CREATE DATABASE QLHSSV;
GO

ALTER DATABASE QLHSSV SET ALLOW_SNAPSHOT_ISOLATION ON;
GO
ALTER DATABASE QLHSSV SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;
GO

USE QLHSSV;
GO

CREATE TABLE dbo.Khoa (
    MaKhoa VARCHAR(10) NOT NULL,
    TenKhoa NVARCHAR(100) NOT NULL,
    DienThoai VARCHAR(20) NULL,
    Email VARCHAR(120) NULL,
    CONSTRAINT PK_Khoa PRIMARY KEY (MaKhoa),
    CONSTRAINT UQ_Khoa_TenKhoa UNIQUE (TenKhoa),
    CONSTRAINT UQ_Khoa_Email UNIQUE (Email),
    CONSTRAINT CK_Khoa_Email CHECK (Email IS NULL OR Email LIKE '%_@_%._%')
);
GO

CREATE TABLE dbo.Lop (
    MaLop VARCHAR(10) NOT NULL,
    TenLop NVARCHAR(100) NOT NULL,
    KhoaHoc VARCHAR(20) NOT NULL,
    MaKhoa VARCHAR(10) NOT NULL,
    CONSTRAINT PK_Lop PRIMARY KEY (MaLop),
    CONSTRAINT UQ_Lop_TenLop UNIQUE (TenLop),
    CONSTRAINT FK_Lop_Khoa FOREIGN KEY (MaKhoa) REFERENCES dbo.Khoa(MaKhoa)
);
GO

CREATE TABLE dbo.SinhVien (
    MaSV VARCHAR(10) NOT NULL,
    HoTen NVARCHAR(120) NOT NULL,
    NgaySinh DATE NOT NULL,
    GioiTinh NVARCHAR(10) NOT NULL,
    DiaChi NVARCHAR(255) NULL,
    SDT VARCHAR(20) NULL,
    Email VARCHAR(120) NOT NULL,
    MaLop VARCHAR(10) NOT NULL,
    HocBong FLOAT NOT NULL CONSTRAINT DF_SinhVien_HocBong DEFAULT 0,
    CONSTRAINT PK_SinhVien PRIMARY KEY (MaSV),
    CONSTRAINT UQ_SinhVien_Email UNIQUE (Email),
    CONSTRAINT FK_SinhVien_Lop FOREIGN KEY (MaLop) REFERENCES dbo.Lop(MaLop),
    CONSTRAINT CK_SinhVien_GioiTinh CHECK (GioiTinh IN (N'Nam', N'Nữ', N'Khác')),
    CONSTRAINT CK_SinhVien_HocBong CHECK (HocBong >= 0),
    CONSTRAINT CK_SinhVien_Email CHECK (Email LIKE '%_@_%._%')
);
GO

CREATE INDEX IX_SinhVien_MaLop ON dbo.SinhVien(MaLop, MaSV);
GO

CREATE TABLE dbo.GiangVien (
    MaGV VARCHAR(10) NOT NULL,
    HoTen NVARCHAR(120) NOT NULL,
    HocVi NVARCHAR(50) NOT NULL,
    SDT VARCHAR(20) NULL,
    Email VARCHAR(120) NOT NULL,
    MaKhoa VARCHAR(10) NOT NULL,
    CONSTRAINT PK_GiangVien PRIMARY KEY (MaGV),
    CONSTRAINT UQ_GiangVien_Email UNIQUE (Email),
    CONSTRAINT FK_GiangVien_Khoa FOREIGN KEY (MaKhoa) REFERENCES dbo.Khoa(MaKhoa),
    CONSTRAINT CK_GiangVien_Email CHECK (Email LIKE '%_@_%._%')
);
GO

CREATE TABLE dbo.MonHoc (
    MaMH VARCHAR(10) NOT NULL,
    TenMH NVARCHAR(120) NOT NULL,
    SoTinChi INT NOT NULL,
    CONSTRAINT PK_MonHoc PRIMARY KEY (MaMH),
    CONSTRAINT UQ_MonHoc_TenMH UNIQUE (TenMH),
    CONSTRAINT CK_MonHoc_SoTinChi CHECK (SoTinChi > 0)
);
GO

CREATE TABLE dbo.HocPhan (
    MaHP VARCHAR(10) NOT NULL,
    MaMH VARCHAR(10) NOT NULL,
    MaGV VARCHAR(10) NOT NULL,
    HocKy TINYINT NOT NULL,
    NamHoc VARCHAR(9) NOT NULL,
    CONSTRAINT PK_HocPhan PRIMARY KEY (MaHP),
    CONSTRAINT FK_HocPhan_MonHoc FOREIGN KEY (MaMH) REFERENCES dbo.MonHoc(MaMH),
    CONSTRAINT FK_HocPhan_GiangVien FOREIGN KEY (MaGV) REFERENCES dbo.GiangVien(MaGV),
    CONSTRAINT CK_HocPhan_HocKy CHECK (HocKy BETWEEN 1 AND 3),
    CONSTRAINT UQ_HocPhan UNIQUE (MaMH, MaGV, HocKy, NamHoc)
);
GO

CREATE TABLE dbo.DangKyHocPhan (
    MaSV VARCHAR(10) NOT NULL,
    MaHP VARCHAR(10) NOT NULL,
    NgayDangKy DATETIME2(0) NOT NULL CONSTRAINT DF_DangKy_NgayDangKy DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_DangKyHocPhan PRIMARY KEY (MaSV, MaHP),
    CONSTRAINT FK_DangKy_SinhVien FOREIGN KEY (MaSV) REFERENCES dbo.SinhVien(MaSV),
    CONSTRAINT FK_DangKy_HocPhan FOREIGN KEY (MaHP) REFERENCES dbo.HocPhan(MaHP)
);
GO

CREATE TABLE dbo.KetQua (
    MaSV VARCHAR(10) NOT NULL,
    MaHP VARCHAR(10) NOT NULL,
    DiemQT DECIMAL(4,2) NOT NULL,
    DiemThi DECIMAL(4,2) NOT NULL,
    CONSTRAINT PK_KetQua PRIMARY KEY (MaSV, MaHP),
    CONSTRAINT FK_KetQua_DangKy FOREIGN KEY (MaSV, MaHP) REFERENCES dbo.DangKyHocPhan(MaSV, MaHP),
    CONSTRAINT CK_KetQua_DiemQT CHECK (DiemQT BETWEEN 0 AND 10),
    CONSTRAINT CK_KetQua_DiemThi CHECK (DiemThi BETWEEN 0 AND 10)
);
GO

INSERT INTO dbo.Khoa (MaKhoa, TenKhoa, DienThoai, Email) VALUES
('CNTT', N'Công nghệ thông tin', '0280001001', 'cntt@qlhssv.edu.vn'),
('QTKD', N'Quản trị kinh doanh', '0280001002', 'qtkd@qlhssv.edu.vn'),
('NN',   N'Ngôn ngữ', '0280001003', 'nn@qlhssv.edu.vn');

INSERT INTO dbo.Lop (MaLop, TenLop, KhoaHoc, MaKhoa) VALUES
('L01', N'CNTT 2023A', '2023-2027', 'CNTT'),
('L02', N'CNTT 2023B', '2023-2027', 'CNTT'),
('L03', N'QTKD 2023A', '2023-2027', 'QTKD'),
('L04', N'Ngôn ngữ Anh 2023A', '2023-2027', 'NN'),
('L05', N'CNTT 2024A', '2024-2028', 'CNTT');

INSERT INTO dbo.SinhVien (MaSV, HoTen, NgaySinh, GioiTinh, DiaChi, SDT, Email, MaLop, HocBong) VALUES
('SV001', N'Nguyễn Văn An', '2005-01-12', N'Nam', N'TP. Hồ Chí Minh', '0900000001', 'sv001@qlhssv.edu.vn', 'L01', 3000000),
('SV002', N'Trần Thị Bình', '2005-03-21', N'Nữ', N'Đồng Nai', '0900000002', 'sv002@qlhssv.edu.vn', 'L01', 2500000),
('SV003', N'Lê Minh Cường', '2005-07-09', N'Nam', N'Bình Dương', '0900000003', 'sv003@qlhssv.edu.vn', 'L01', 0),
('SV004', N'Phạm Hoài Dung', '2005-11-30', N'Nữ', N'Long An', '0900000004', 'sv004@qlhssv.edu.vn', 'L01', 1000000),
('SV005', N'Hoàng Gia Huy', '2005-06-14', N'Nam', N'Tây Ninh', '0900000005', 'sv005@qlhssv.edu.vn', 'L01', 0),
('SV006', N'Võ Thảo Linh', '2005-09-01', N'Nữ', N'TP. Hồ Chí Minh', '0900000006', 'sv006@qlhssv.edu.vn', 'L02', 2000000),
('SV007', N'Đặng Quốc Minh', '2004-12-20', N'Nam', N'Bến Tre', '0900000007', 'sv007@qlhssv.edu.vn', 'L03', 0),
('SV008', N'Bùi Hà My', '2005-02-17', N'Nữ', N'Vũng Tàu', '0900000008', 'sv008@qlhssv.edu.vn', 'L04', 1500000),
('SV009', N'Ngô Tuấn Kiệt', '2005-04-25', N'Nam', N'Cần Thơ', '0900000009', 'sv009@qlhssv.edu.vn', 'L05', 0),
('SV010', N'Đỗ Mai Phương', '2005-08-18', N'Nữ', N'Tiền Giang', '0900000010', 'sv010@qlhssv.edu.vn', 'L02', 3000000);

DECLARE @i INT = 11;
WHILE @i <= 55
BEGIN
    DECLARE @ma VARCHAR(10) = CONCAT('SV', RIGHT('000' + CAST(@i AS VARCHAR(3)), 3));
    INSERT INTO dbo.SinhVien (MaSV, HoTen, NgaySinh, GioiTinh, DiaChi, SDT, Email, MaLop, HocBong)
    VALUES (
        @ma,
        CONCAT(N'Sinh viên demo ', @i),
        DATEFROMPARTS(2005, ((@i - 1) % 12) + 1, ((@i - 1) % 27) + 1),
        CASE WHEN @i % 2 = 0 THEN N'Nữ' ELSE N'Nam' END,
        N'Lớp demo L01',
        CONCAT('091', RIGHT('0000000' + CAST(@i AS VARCHAR(7)), 7)),
        CONCAT(LOWER(@ma), '@qlhssv.edu.vn'),
        'L01',
        0
    );
    SET @i += 1;
END;
GO

INSERT INTO dbo.GiangVien (MaGV, HoTen, HocVi, SDT, Email, MaKhoa) VALUES
('GV001', N'TS. Nguyễn Thanh Tùng', N'Tiến sĩ', '0910000001', 'gv001@qlhssv.edu.vn', 'CNTT'),
('GV002', N'ThS. Trần Mỹ Hạnh', N'Thạc sĩ', '0910000002', 'gv002@qlhssv.edu.vn', 'CNTT'),
('GV003', N'TS. Lê Quốc Việt', N'Tiến sĩ', '0910000003', 'gv003@qlhssv.edu.vn', 'QTKD'),
('GV004', N'ThS. Phạm Anh Thư', N'Thạc sĩ', '0910000004', 'gv004@qlhssv.edu.vn', 'NN'),
('GV005', N'PGS. Đặng Minh Khoa', N'Phó giáo sư', '0910000005', 'gv005@qlhssv.edu.vn', 'CNTT');

INSERT INTO dbo.MonHoc (MaMH, TenMH, SoTinChi) VALUES
('MH001', N'Cơ sở dữ liệu', 3),
('MH002', N'Lập trình Web', 3),
('MH003', N'Mạng máy tính', 3),
('MH004', N'Quản trị học', 2),
('MH005', N'Tiếng Anh học thuật', 2);

INSERT INTO dbo.HocPhan (MaHP, MaMH, MaGV, HocKy, NamHoc) VALUES
('HP001', 'MH001', 'GV001', 1, '2025-2026'),
('HP002', 'MH002', 'GV002', 1, '2025-2026'),
('HP003', 'MH003', 'GV005', 2, '2025-2026'),
('HP004', 'MH004', 'GV003', 1, '2025-2026'),
('HP005', 'MH005', 'GV004', 1, '2025-2026');

INSERT INTO dbo.DangKyHocPhan (MaSV, MaHP, NgayDangKy) VALUES
('SV001', 'HP001', SYSUTCDATETIME()),
('SV001', 'HP002', SYSUTCDATETIME()),
('SV002', 'HP001', SYSUTCDATETIME()),
('SV003', 'HP001', SYSUTCDATETIME()),
('SV004', 'HP001', SYSUTCDATETIME()),
('SV004', 'HP002', SYSUTCDATETIME()),
('SV005', 'HP001', SYSUTCDATETIME()),
('SV006', 'HP001', SYSUTCDATETIME()),
('SV006', 'HP003', SYSUTCDATETIME()),
('SV007', 'HP001', SYSUTCDATETIME()),
('SV007', 'HP004', SYSUTCDATETIME()),
('SV008', 'HP001', SYSUTCDATETIME()),
('SV008', 'HP005', SYSUTCDATETIME()),
('SV009', 'HP001', SYSUTCDATETIME()),
('SV010', 'HP001', SYSUTCDATETIME());

INSERT INTO dbo.KetQua (MaSV, MaHP, DiemQT, DiemThi) VALUES
('SV001', 'HP001', 8.0, 8.5),
('SV001', 'HP002', 7.5, 8.0),
('SV002', 'HP001', 8.2, 7.8),
('SV003', 'HP001', 6.5, 7.0),
('SV004', 'HP001', 9.0, 8.8),
('SV004', 'HP002', 9.0, 8.8),
('SV005', 'HP001', 5.8, 6.4),
('SV006', 'HP001', 7.3, 7.9),
('SV006', 'HP003', 7.0, 7.5),
('SV007', 'HP001', 6.8, 7.2),
('SV007', 'HP004', 8.0, 6.8),
('SV008', 'HP001', 8.7, 9.1),
('SV008', 'HP005', 9.0, 9.2),
('SV009', 'HP001', 7.9, 8.3),
('SV010', 'HP001', 9.2, 9.4);
GO

CREATE OR ALTER VIEW dbo.v_BangDiem AS
SELECT
    sv.MaSV,
    sv.HoTen,
    hp.MaHP,
    mh.MaMH,
    mh.TenMH,
    mh.SoTinChi,
    kq.DiemQT,
    kq.DiemThi,
    CAST(kq.DiemQT * 0.4 + kq.DiemThi * 0.6 AS DECIMAL(4,2)) AS DiemTongKet
FROM dbo.KetQua kq
JOIN dbo.SinhVien sv ON sv.MaSV = kq.MaSV
JOIN dbo.HocPhan hp ON hp.MaHP = kq.MaHP
JOIN dbo.MonHoc mh ON mh.MaMH = hp.MaMH;
GO

CREATE OR ALTER VIEW dbo.v_SiSoLop AS
SELECT l.MaLop, l.TenLop, k.MaKhoa, k.TenKhoa, COUNT(sv.MaSV) AS SiSo
FROM dbo.Lop l
JOIN dbo.Khoa k ON k.MaKhoa = l.MaKhoa
LEFT JOIN dbo.SinhVien sv ON sv.MaLop = l.MaLop
GROUP BY l.MaLop, l.TenLop, k.MaKhoa, k.TenKhoa;
GO

SELECT N'Database QLHSSV is ready' AS Message;
GO
