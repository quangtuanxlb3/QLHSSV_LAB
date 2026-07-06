import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { getPool } from './config/db.js';
import apiRoutes from './routes/index.js';
import { demoAuth } from './middleware/auth.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(demoAuth);

app.get('/health', async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query('SELECT 1 AS ok');
  res.json({ ok: result.recordset[0].ok === 1, service: 'qlhssv-backend' });
});

app.use('/api', apiRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error('[error]', error);
  res.status(error.statusCode || 500).json({
    message: error.message || 'Internal Server Error',
    details: process.env.NODE_ENV === 'production' ? undefined : error.stack
  });
});

getPool()
  .then(() => {
    const server = app.listen(port, () => {
      console.log(`[server] Listening on http://localhost:${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`[server] Port ${port} is already in use. Stop the other server or set PORT to another value in .env.`);
        process.exit(1);
      }

      console.error('[server] Cannot start HTTP server', error);
      process.exit(1);
    });
  })
  .catch((error) => {
    console.error('[server] Cannot start because database connection failed', error);
    process.exit(1);
  });
