# Data Map Platform

Internal data map platform for Doris and Hive metadata search, table creation workflow, approval, MySQL-backed background jobs, and table-level lineage.

## Backend

Requires Python 3.12.

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
```

Run the MySQL-backed worker:

```bash
python -m app.worker run
```

The current local verification path uses standard-library tests so core logic can be checked without installing dependencies:

```bash
/Users/aineli/miniconda3/envs/py312/bin/python -m unittest discover -s tests -v
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## First-phase Scope

- Local RBAC users: user, owner, admin.
- Doris/Hive metadata is synchronized into the platform database.
- Governance fields such as owner, business definition, hot/cold retention are maintained in the platform and are not overwritten by sync.
- Approved table creation requests enqueue `execute_create_table` jobs into MySQL `background_jobs`.
- Table-level lineage is manually maintained or imported from CSV/Excel.
