# Data Map Platform

Internal data map platform for Doris and Hive metadata search, table creation workflow, approval, MySQL-backed background jobs, scheduled system jobs, and table-level lineage.

## Modules

- Backend API: FastAPI service. Provides auth, table search, table requests, approvals, data sources, background jobs, schedules, and lineage APIs.
- Platform DB: MySQL 8. Stores metadata, governance fields, users, approvals, job schedules, and background job records.
- Scheduler: scans `job_schedules` and enqueues due system jobs into `background_jobs`.
- Worker: polls `background_jobs`, claims pending jobs, executes handlers, and writes execution results back to business tables.
- Frontend: React + TypeScript + Ant Design management console.

## Prerequisites

- Python 3.12. Local path used in this workspace:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python
```

- MySQL 8 running locally.
- Node.js and npm for the frontend.

## Configuration

Create `.env` from `.env.example` and update local MySQL credentials:

```bash
cp .env.example .env
```

Typical local configuration:

```env
DATA_MAP_APP_NAME=Data Map Platform
DATA_MAP_DATABASE_URL=mysql+pymysql://data_map:data_map@127.0.0.1:3306/data_map?charset=utf8mb4
DATA_MAP_MYSQL_ADMIN_URL=mysql+pymysql://root:12345678@127.0.0.1:3306/mysql?charset=utf8mb4
DATA_MAP_WORKER_ID=local-worker
DATA_MAP_WORKER_POLL_INTERVAL_SECONDS=2
DATA_MAP_CONNECTION_SECRET_KEY=change-me-in-production
DATA_MAP_LOG_DIR=logs
DATA_MAP_LOG_LEVEL=INFO
```

`DATA_MAP_MYSQL_ADMIN_URL` is only used by the initialization script to create the database, app user, grants, and tables.

## Backend Setup

Install backend dependencies:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m pip install -e ".[dev]"
```

Initialize MySQL schema and seed data:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m app.init_database
```

This creates or updates:

- `data_map` database
- `data_map` MySQL app user
- platform tables
- demo users, demo metadata, demo data sources
- default system schedules for metadata sync and lineage parsing

## Start Backend API

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs:

```text
http://127.0.0.1:8000/docs
```

## Start Scheduler

The Scheduler creates due system jobs from `job_schedules`.

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m app.scheduler run
```

Run one scheduling pass for local debugging:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m app.scheduler run-once
```

System jobs currently include:

- `sync_metadata`
- `parse_lineage`

## Start Worker

The Worker executes pending jobs from `background_jobs`.

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m app.worker run
```

Run one job for local debugging:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m app.worker run-once
```

Important job flow:

- Approved table requests enqueue `execute_create_table`.
- Worker marks table request execution as `executing`.
- Worker success marks table request execution as `succeeded`.
- Final Worker failure marks table request execution as `failed` and writes `last_error`.

## Frontend Setup

```bash
cd frontend
npm install
```

Start frontend dev server:

```bash
npm run dev -- --port 5173
```

Frontend URL:

```text
http://127.0.0.1:5173/
```

The Vite dev server proxies API paths to `http://127.0.0.1:8000`.

## Local Startup Order

Use separate terminals:

```bash
# 1. Start MySQL first.

# 2. Initialize database once, or after schema changes.
/Users/aineli/miniconda3/envs/py312/bin/python -m app.init_database

# 3. Backend API.
/Users/aineli/miniconda3/envs/py312/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 4. Scheduler.
/Users/aineli/miniconda3/envs/py312/bin/python -m app.scheduler run

# 5. Worker.
/Users/aineli/miniconda3/envs/py312/bin/python -m app.worker run

# 6. Frontend.
cd frontend
npm run dev -- --port 5173
```

For UI-only checks, API and frontend are enough. Scheduler and Worker are required for asynchronous job execution.

## Default Users

Seed data includes:

- Admin: `admin` / `admin123`
- Normal users: `liqing`, `wanglan`, `chenyue`

Only admins can access background jobs and schedule configuration. Normal users view table request execution status from the approval center.

## Verification

Backend tests:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m pytest -q
```

Frontend tests:

```bash
cd frontend
npm test -- --run
```

Frontend production build:

```bash
cd frontend
npm run build
```

Quick API smoke checks:

```bash
curl -H 'X-User-Id: 99' http://127.0.0.1:8000/background-jobs
curl -H 'X-User-Id: 99' http://127.0.0.1:8000/job-schedules
curl http://127.0.0.1:8000/tables
```

Normal users should not access admin job APIs:

```bash
curl -i -H 'X-User-Id: 1' http://127.0.0.1:8000/background-jobs
curl -i -H 'X-User-Id: 1' http://127.0.0.1:8000/job-schedules
```

Expected response: `403 Forbidden`.

## First-phase Scope

- Local RBAC users: normal user, owner, admin.
- Doris/Hive metadata is synchronized into the platform database.
- Governance fields such as owner, business definition, hot/cold retention are maintained in the platform and are not overwritten by sync.
- Approved table creation requests enqueue `execute_create_table` jobs into MySQL `background_jobs`.
- System schedules enqueue metadata sync and lineage parsing jobs.
- Table-level lineage is manually maintained or imported from CSV/Excel.
