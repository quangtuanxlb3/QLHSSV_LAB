import { getPool, sql } from '../config/db.js';
import { emit } from '../utils/sseHub.js';

const WAIT_SQL = "WAITFOR DELAY '00:00:08';";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function log(runId, session, message, extra = {}) {
  emit(runId, { type: 'log', session, message, ...extra });
}

function system(runId, message, extra = {}) {
  emit(runId, { type: 'system', session: 'system', message, ...extra });
}

async function safeRollback(tx, runId, session) {
  try {
    await tx.rollback();
    log(runId, session, 'ROLLBACK completed');
  } catch (error) {
    log(runId, session, `Rollback skipped/failed: ${error.message}`, { level: 'warn' });
  }
}

async function resetDemoState(pool) {
  await pool.request().query(`
    DELETE FROM dbo.KetQua WHERE MaSV = 'SV999';
    DELETE FROM dbo.DangKyHocPhan WHERE MaSV = 'SV999';
    DELETE FROM dbo.SinhVien WHERE MaSV = 'SV999';
    UPDATE dbo.SinhVien SET HocBong = 3000000 WHERE MaSV = 'SV001';
  `);
}

async function selectScholarship(tx, maSV = 'SV001') {
  const result = await new sql.Request(tx)
    .input('maSV', sql.VarChar(10), maSV)
    .query('SELECT HocBong FROM dbo.SinhVien WHERE MaSV = @maSV;');
  return Number(result.recordset[0]?.HocBong ?? 0);
}

async function selectScholarshipWithReadCommittedLock(tx, maSV = 'SV001') {
  const result = await new sql.Request(tx)
    .input('maSV', sql.VarChar(10), maSV)
    .query('SELECT HocBong FROM dbo.SinhVien WITH (READCOMMITTEDLOCK) WHERE MaSV = @maSV;');
  return Number(result.recordset[0]?.HocBong ?? 0);
}

async function selectScholarshipWithUpdlock(tx, maSV = 'SV001') {
  const result = await new sql.Request(tx)
    .input('maSV', sql.VarChar(10), maSV)
    .query('SELECT HocBong FROM dbo.SinhVien WITH (UPDLOCK, ROWLOCK) WHERE MaSV = @maSV;');
  return Number(result.recordset[0]?.HocBong ?? 0);
}

async function updateScholarship(tx, value, maSV = 'SV001') {
  await new sql.Request(tx)
    .input('maSV', sql.VarChar(10), maSV)
    .input('hocBong', sql.Float, value)
    .query('UPDATE dbo.SinhVien SET HocBong = @hocBong WHERE MaSV = @maSV;');
}

async function getFinalScholarship(pool) {
  const result = await pool.request().query("SELECT HocBong FROM dbo.SinhVien WHERE MaSV = 'SV001';");
  return Number(result.recordset[0]?.HocBong ?? 0);
}

function isolationName(solution, fallback) {
  return solution || fallback;
}

export async function runDirtyRead(runId, mode, solution = 'readCommitted') {
  const pool = await getPool();
  await resetDemoState(pool);
  system(runId, `Dirty Read ${mode.toUpperCase()} started. Baseline SV001.HocBong = 3,000,000`);

  const useSnapshot = mode === 'fix' && solution === 'snapshot';
  const s2Isolation = mode === 'bug'
    ? sql.ISOLATION_LEVEL.READ_UNCOMMITTED
    : useSnapshot
      ? sql.ISOLATION_LEVEL.SNAPSHOT
      : sql.ISOLATION_LEVEL.READ_COMMITTED;

  const session1 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      log(runId, 'session1', 'BEGIN TRAN; updating SV001 scholarship to 5,000,000, but will rollback later');
      await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
      await updateScholarship(tx, 5000000);
      log(runId, 'session1', 'UPDATE completed. Exclusive lock is held until rollback');
      log(runId, 'session1', "WAITFOR DELAY '00:00:08' to keep transaction open");
      await new sql.Request(tx).query(WAIT_SQL);
      log(runId, 'session1', 'Detected business mistake. Rolling back uncommitted value 5,000,000');
      await tx.rollback();
      log(runId, 'session1', 'ROLLBACK done. Real value is back to 3,000,000');
    } catch (error) {
      log(runId, 'session1', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session1');
      throw error;
    }
  };

  const session2 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      await sleep(1000);
      log(runId, 'session2', `BEGIN TRAN with ${mode === 'bug' ? 'READ UNCOMMITTED' : useSnapshot ? 'SNAPSHOT' : 'READ COMMITTED'}`);
      await tx.begin(s2Isolation);
      log(runId, 'session2', mode === 'fix' && !useSnapshot
        ? 'SELECT HocBong WITH (READCOMMITTEDLOCK). This forces lock-based READ COMMITTED even when RCSI is ON'
        : 'SELECT HocBong FROM SinhVien WHERE MaSV = SV001');
      const value = mode === 'fix' && !useSnapshot
        ? await selectScholarshipWithReadCommittedLock(tx)
        : await selectScholarship(tx);
      log(runId, 'session2', `Read value = ${value.toLocaleString('en-US')}`,
        mode === 'bug' ? { anomaly: 'DIRTY_READ' } : { fixedBy: isolationName(solution, 'readCommitted') });
      await tx.commit();
      log(runId, 'session2', 'COMMIT completed');
      return value;
    } catch (error) {
      log(runId, 'session2', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session2');
      throw error;
    }
  };

  const [, s2Value] = await Promise.all([session1(), session2()]);
  const finalValue = await getFinalScholarship(pool);
  system(runId, `Dirty Read ${mode.toUpperCase()} finished. Session 2 read ${s2Value.toLocaleString('en-US')}; final committed value = ${finalValue.toLocaleString('en-US')}`);
  return { scenario: 'dirty-read', mode, solution, session2Read: s2Value, finalValue };
}

export async function runNonRepeatableRead(runId, mode, solution = 'repeatableRead') {
  const pool = await getPool();
  await resetDemoState(pool);
  system(runId, `Non-Repeatable Read ${mode.toUpperCase()} started. Baseline SV001.HocBong = 3,000,000`);

  const useSnapshot = mode === 'fix' && solution === 'snapshot';
  const s1Isolation = mode === 'bug'
    ? sql.ISOLATION_LEVEL.READ_COMMITTED
    : useSnapshot
      ? sql.ISOLATION_LEVEL.SNAPSHOT
      : sql.ISOLATION_LEVEL.REPEATABLE_READ;

  const session1 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      log(runId, 'session1', `BEGIN TRAN with ${mode === 'bug' ? 'READ COMMITTED' : useSnapshot ? 'SNAPSHOT' : 'REPEATABLE READ'}`);
      await tx.begin(s1Isolation);
      const read1 = await selectScholarship(tx);
      log(runId, 'session1', `Read 1 = ${read1.toLocaleString('en-US')}`);
      log(runId, 'session1', "WAITFOR DELAY '00:00:08' while transaction remains open");
      await new sql.Request(tx).query(WAIT_SQL);
      const read2 = await selectScholarship(tx);
      log(runId, 'session1', `Read 2 = ${read2.toLocaleString('en-US')}`,
        read1 !== read2 ? { anomaly: 'NON_REPEATABLE_READ' } : { fixedBy: isolationName(solution, 'repeatableRead') });
      await tx.commit();
      log(runId, 'session1', 'COMMIT completed');
      return { read1, read2 };
    } catch (error) {
      log(runId, 'session1', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session1');
      throw error;
    }
  };

  const session2 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      await sleep(1000);
      log(runId, 'session2', 'BEGIN TRAN; attempting UPDATE SV001.HocBong = 6,000,000');
      await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
      await updateScholarship(tx, 6000000);
      log(runId, 'session2', 'UPDATE completed. COMMIT next');
      await tx.commit();
      log(runId, 'session2', 'COMMIT completed');
    } catch (error) {
      log(runId, 'session2', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session2');
      throw error;
    }
  };

  const [reads] = await Promise.all([session1(), session2()]);
  const finalValue = await getFinalScholarship(pool);
  system(runId, `Non-Repeatable Read ${mode.toUpperCase()} finished. Read1=${reads.read1.toLocaleString('en-US')}, Read2=${reads.read2.toLocaleString('en-US')}, final=${finalValue.toLocaleString('en-US')}`);
  return { scenario: 'non-repeatable-read', mode, solution, ...reads, finalValue };
}

async function countClassL01(tx) {
  const result = await new sql.Request(tx).query("SELECT COUNT(*) AS total FROM dbo.SinhVien WHERE MaLop = 'L01';");
  return Number(result.recordset[0]?.total ?? 0);
}

async function insertSv999(tx) {
  await new sql.Request(tx).query(`
    INSERT INTO dbo.SinhVien (MaSV, HoTen, NgaySinh, GioiTinh, DiaChi, SDT, Email, MaLop, HocBong)
    VALUES ('SV999', N'Sinh viên Phantom', '2005-09-09', N'Nam', N'Demo phantom row', '0999999999', 'sv999@qlhssv.edu.vn', 'L01', 0);
  `);
}

export async function runPhantomRead(runId, mode, solution = 'serializable') {
  const pool = await getPool();
  await resetDemoState(pool);
  system(runId, `Phantom Read ${mode.toUpperCase()} started. Class L01 baseline count should be 50`);

  const s1Isolation = mode === 'bug'
    ? sql.ISOLATION_LEVEL.REPEATABLE_READ
    : sql.ISOLATION_LEVEL.SERIALIZABLE;

  const session1 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      log(runId, 'session1', `BEGIN TRAN with ${mode === 'bug' ? 'REPEATABLE READ' : 'SERIALIZABLE'}`);
      await tx.begin(s1Isolation);
      const count1 = await countClassL01(tx);
      log(runId, 'session1', `Count 1 for L01 = ${count1}`);
      log(runId, 'session1', "WAITFOR DELAY '00:00:08' while transaction remains open");
      await new sql.Request(tx).query(WAIT_SQL);
      const count2 = await countClassL01(tx);
      log(runId, 'session1', `Count 2 for L01 = ${count2}`,
        count1 !== count2 ? { anomaly: 'PHANTOM_READ' } : { fixedBy: solution });
      await tx.commit();
      log(runId, 'session1', 'COMMIT completed');
      return { count1, count2 };
    } catch (error) {
      log(runId, 'session1', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session1');
      throw error;
    }
  };

  const session2 = async () => {
    const tx = new sql.Transaction(pool);
    try {
      await sleep(1000);
      log(runId, 'session2', 'BEGIN TRAN; attempting INSERT SV999 into class L01');
      await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
      await insertSv999(tx);
      log(runId, 'session2', 'INSERT completed. COMMIT next');
      await tx.commit();
      log(runId, 'session2', 'COMMIT completed');
    } catch (error) {
      log(runId, 'session2', `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, 'session2');
      throw error;
    }
  };

  const [counts] = await Promise.all([session1(), session2()]);
  system(runId, `Phantom Read ${mode.toUpperCase()} finished. Count1=${counts.count1}, Count2=${counts.count2}`);
  return { scenario: 'phantom-read', mode, solution, ...counts };
}

export async function runLostUpdate(runId, mode, solution = 'updlock') {
  const pool = await getPool();
  await resetDemoState(pool);
  system(runId, `Lost Update ${mode.toUpperCase()} started. Baseline SV001.HocBong = 3,000,000`);

  const useUpdlock = mode === 'fix';

  const worker = async ({ session, delta, delayBeforeWrite }) => {
    const tx = new sql.Transaction(pool);
    try {
      log(runId, session, `BEGIN TRAN; staff wants to add +${delta.toLocaleString('en-US')}`);
      await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
      log(runId, session, useUpdlock
        ? 'Initial read uses WITH (UPDLOCK, ROWLOCK), so competing reader must wait'
        : 'Initial read does NOT use an update lock');
      const current = useUpdlock
        ? await selectScholarshipWithUpdlock(tx)
        : await selectScholarship(tx);
      log(runId, session, `Read current scholarship = ${current.toLocaleString('en-US')}`);
      const nextValue = current + delta;
      log(runId, session, `Node.js calculates next value = ${nextValue.toLocaleString('en-US')}`);
      await sleep(delayBeforeWrite);
      await updateScholarship(tx, nextValue);
      log(runId, session, `UPDATE absolute value to ${nextValue.toLocaleString('en-US')}`);
      await tx.commit();
      log(runId, session, 'COMMIT completed');
      return { current, nextValue };
    } catch (error) {
      log(runId, session, `ERROR: ${error.message}`, { level: 'error' });
      await safeRollback(tx, runId, session);
      throw error;
    }
  };

  const p1 = worker({ session: 'session1', delta: 500000, delayBeforeWrite: 2200 });
  const p2 = sleep(250).then(() => worker({ session: 'session2', delta: 1000000, delayBeforeWrite: 3200 }));
  const [s1, s2] = await Promise.all([p1, p2]);
  const finalValue = await getFinalScholarship(pool);
  log(runId, 'system', `Expected correct final value = 4,500,000. Actual final value = ${finalValue.toLocaleString('en-US')}`,
    finalValue !== 4500000 ? { anomaly: 'LOST_UPDATE' } : { fixedBy: solution });
  system(runId, `Lost Update ${mode.toUpperCase()} finished`);
  return { scenario: 'lost-update', mode, solution, session1: s1, session2: s2, finalValue, expectedFinalValue: 4500000 };
}

export async function resetLabState(runId = 'manual-reset') {
  const pool = await getPool();
  await resetDemoState(pool);
  const finalValue = await getFinalScholarship(pool);
  system(runId, `Lab state reset. SV001.HocBong = ${finalValue.toLocaleString('en-US')}; SV999 removed.`);
  return { message: 'Lab state reset', sv001HocBong: finalValue };
}
