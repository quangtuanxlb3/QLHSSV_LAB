import dotenv from 'dotenv';
import sql from 'mssql';

dotenv.config();

const required = ['DB_SERVER', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const sqlConfig = {
  server: process.env.DB_SERVER,
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
    enableArithAbort: true
  },
  pool: {
    min: Number(process.env.DB_POOL_MIN || 0),
    max: Number(process.env.DB_POOL_MAX || 20),
    idleTimeoutMillis: 30000
  },
  requestTimeout: 45000,
  connectionTimeout: 15000
};

let poolPromise;

export function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(sqlConfig)
      .connect()
      .then((pool) => {
        console.log(`[db] Connected to SQL Server database ${sqlConfig.database}`);
        return pool;
      })
      .catch((error) => {
        poolPromise = undefined;
        console.error('[db] Connection failed', error);
        throw error;
      });
  }
  return poolPromise;
}

export { sql };
