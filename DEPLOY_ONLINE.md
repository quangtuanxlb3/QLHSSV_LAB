# Deploy Online

Frontend is deployed on Vercel. Backend and SQL Server must be deployed separately because Vercel only serves the React app.

## 1. Create an online SQL Server database

Use Azure SQL Database, a VPS-hosted SQL Server, or another SQL Server that allows public TCP access.

Run:

```bash
sqlcmd -S <server>,1433 -U <user> -P "<password>" -i database/schema.sql
```

## 2. Deploy backend

Use Render Blueprint with `render.yaml`, or create a Web Service manually:

```text
Root Directory: backend
Build Command: npm install
Start Command: npm start
Health Check Path: /health
```

Set these environment variables:

```text
NODE_ENV=production
CORS_ORIGIN=https://qlhssv-lab.vercel.app
DB_SERVER=<your-sql-server-host>
DB_PORT=1433
DB_NAME=QLHSSV
DB_USER=<your-sql-user>
DB_PASSWORD=<your-sql-password>
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true
```

After deploy, test:

```text
https://<your-backend-host>/health
```

It should return:

```json
{"ok":true,"service":"qlhssv-backend"}
```

## 3. Connect Vercel frontend to backend

In Vercel project settings, add:

```text
VITE_API_BASE=https://<your-backend-host>
```

Redeploy the Vercel project.
