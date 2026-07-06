USE QLHSSV;
GO

/*
  Seed ranking data for lecturer dashboard.
  This script is safe to rerun: it inserts missing registrations and upserts grades.
*/

MERGE dbo.DangKyHocPhan AS target
USING (VALUES
    ('SV001', 'HP001'),
    ('SV002', 'HP001'),
    ('SV003', 'HP001'),
    ('SV004', 'HP001'),
    ('SV005', 'HP001'),
    ('SV006', 'HP001'),
    ('SV007', 'HP001'),
    ('SV008', 'HP001'),
    ('SV009', 'HP001'),
    ('SV010', 'HP001')
) AS source (MaSV, MaHP)
ON target.MaSV = source.MaSV AND target.MaHP = source.MaHP
WHEN NOT MATCHED THEN
    INSERT (MaSV, MaHP, NgayDangKy)
    VALUES (source.MaSV, source.MaHP, SYSUTCDATETIME());
GO

MERGE dbo.KetQua AS target
USING (VALUES
    ('SV001', 'HP001', CAST(8.0 AS DECIMAL(4,2)), CAST(8.5 AS DECIMAL(4,2))),
    ('SV002', 'HP001', CAST(8.2 AS DECIMAL(4,2)), CAST(7.8 AS DECIMAL(4,2))),
    ('SV003', 'HP001', CAST(6.5 AS DECIMAL(4,2)), CAST(7.0 AS DECIMAL(4,2))),
    ('SV004', 'HP001', CAST(9.0 AS DECIMAL(4,2)), CAST(8.8 AS DECIMAL(4,2))),
    ('SV005', 'HP001', CAST(5.8 AS DECIMAL(4,2)), CAST(6.4 AS DECIMAL(4,2))),
    ('SV006', 'HP001', CAST(7.3 AS DECIMAL(4,2)), CAST(7.9 AS DECIMAL(4,2))),
    ('SV007', 'HP001', CAST(6.8 AS DECIMAL(4,2)), CAST(7.2 AS DECIMAL(4,2))),
    ('SV008', 'HP001', CAST(8.7 AS DECIMAL(4,2)), CAST(9.1 AS DECIMAL(4,2))),
    ('SV009', 'HP001', CAST(7.9 AS DECIMAL(4,2)), CAST(8.3 AS DECIMAL(4,2))),
    ('SV010', 'HP001', CAST(9.2 AS DECIMAL(4,2)), CAST(9.4 AS DECIMAL(4,2)))
) AS source (MaSV, MaHP, DiemQT, DiemThi)
ON target.MaSV = source.MaSV AND target.MaHP = source.MaHP
WHEN MATCHED THEN
    UPDATE SET DiemQT = source.DiemQT, DiemThi = source.DiemThi
WHEN NOT MATCHED THEN
    INSERT (MaSV, MaHP, DiemQT, DiemThi)
    VALUES (source.MaSV, source.MaHP, source.DiemQT, source.DiemThi);
GO
