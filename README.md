# Student Profile Management System (QLHSSV) & Concurrency Control Lab

Full-stack demo app for academic management and SQL Server concurrency anomalies.

## Stack

- Backend: Node.js, Express.js, `mssql`
- Database: Microsoft SQL Server
- Frontend: React + Vite + Tailwind CSS
- Real-time logs: Server-Sent Events (SSE)

## What is included

- `database/schema.sql`: creates database `QLHSSV`, enables row-versioning options, creates 8 relational tables, constraints, indexes, seed data, and demo baseline rows.
- `backend`: REST APIs for Student, Lecturer, Admin, and Concurrency Lab.
- `frontend`: split-screen dashboard for Session 1 and Session 2 with terminal-style real-time logs.

## Prerequisites

- SQL Server 2019+ or SQL Server Developer Edition
- Node.js 20+
- npm 10+

## 1. Database setup

Optional local SQL Server container:

```bash
docker compose up -d sqlserver
```

Then run the SQL script in SQL Server Management Studio, Azure Data Studio, or `sqlcmd`:

```bash
sqlcmd -S localhost -U sa -P "YourStrong!Passw0rd" -i database/schema.sql
```

If you use the included Docker Compose database, connect through host port `14333`:

```bash
sqlcmd -S localhost,14333 -U sa -P "YourStrong!Passw0rd" -i database/schema.sql
```

The script recreates the `QLHSSV` database. Do not run it against a database that contains data you want to keep.

## 2. Backend setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Edit `.env` to match your SQL Server settings.

Default backend URL: `http://localhost:4000`.

## 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Default frontend URL: `http://localhost:5173`.

## 4. API role headers

This lab uses lightweight demo RBAC headers rather than a full login system:

- Student: `x-user-role: student`, `x-user-id: SV001`
- Lecturer: `x-user-role: lecturer`, `x-user-id: GV001`
- Admin: `x-user-role: admin`

You can replace this with JWT/Auth.js/Passport later without changing the database lab logic.

## 5. Concurrency Lab workflow

Open the React app, choose a scenario, then click Bug Mode or Fix Mode.

The frontend:

1. Creates a `runId`.
2. Opens an SSE stream at `/api/lab/stream/:runId`.
3. POSTs to `/api/lab/:scenario/:mode`.
4. Displays Session 1 and Session 2 logs in parallel.

The backend intentionally starts two independent SQL Server transactions with `new sql.Transaction(pool)`. Each transaction reserves its own connection from the pool while active. SQL Server blocking occurs inside the database engine, while Node.js remains asynchronous and streams logs as each awaited database request resolves. Because the schema enables `READ_COMMITTED_SNAPSHOT`, the Dirty Read lock-based fix uses `WITH (READCOMMITTEDLOCK)` to force classic lock-based READ COMMITTED behavior.

## 6. Scenario IDs

- `dirty-read`
- `non-repeatable-read`
- `phantom-read`
- `lost-update`

Modes:

- `bug`
- `fix`

Optional fix solutions:

- Dirty Read: `readCommitted`, `snapshot`
- Non-Repeatable Read: `repeatableRead`, `snapshot`
- Phantom Read: `serializable`
- Lost Update: `updlock`

Example:

```bash
curl -X POST http://localhost:4000/api/lab/lost-update/fix \
  -H "Content-Type: application/json" \
  -d '{"runId":"demo-001","solution":"updlock"}'
```
