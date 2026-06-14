# Backend Architecture

This document describes the first-phase backend architecture for the data map platform.

## Overview

The backend is a modular FastAPI monolith. HTTP APIs handle validation, authorization entry points, and resource orchestration. Business behavior lives in services, persistence is isolated behind repositories, and long-running work is executed by a MySQL-backed worker using the `background_jobs` table.

```mermaid
flowchart TB
    subgraph Clients["Clients"]
        Web["React Admin UI"]
        Admin["Admin / Owner / User"]
    end

    subgraph Backend["Python 3.12 FastAPI Backend"]
        Main["app.main\nFastAPI app factory"]
        Api["app.api\nResource routers"]
        Schemas["app.schemas\nPydantic request / response models"]
        Services["app.services\nBusiness use cases"]
        Repositories["Repositories\nSQLAlchemy persistence boundary"]
        Models["app.models\nSQLAlchemy domain tables"]
        Core["app.core\nSettings / DB session"]
        WorkerCli["app.worker\nWorker CLI"]
        WorkerHandlers["app.workers.handlers\nJob handlers"]
    end

    subgraph Storage["Platform Storage"]
        MySQL[("MySQL 8\nmetadata, requests, lineage,\nbackground_jobs, audit logs")]
    end

    subgraph External["External Data Platforms"]
        Doris[("Doris")]
        Hive[("Hive")]
        SourceMySQL[("Source MySQL")]
    end

    Web --> Api
    Admin --> Web
    Main --> Api
    Api --> Schemas
    Api --> Services
    Services --> Repositories
    Repositories --> Models
    Repositories --> Core
    Models --> MySQL
    Core --> MySQL
    WorkerCli --> WorkerHandlers
    WorkerHandlers --> Services
    WorkerHandlers --> Repositories
    Services --> Doris
    Services --> Hive
    Services --> SourceMySQL
```

## Backend Layers

| Layer | Package | Responsibility |
| --- | --- | --- |
| API | `app.api` | FastAPI routers for tables, metadata sync jobs, table requests, and lineage. |
| Schemas | `app.schemas` | Pydantic models for request validation and response contracts. |
| Services | `app.services` | Business workflows such as DDL generation, metadata sync orchestration, table request state transitions, lineage import, and background job operations. |
| Models | `app.models` | SQLAlchemy models for users, connections, metadata, table requests, lineage, background jobs, and audit logs. |
| Core | `app.core` | Runtime settings and database/session wiring. |
| Worker | `app.worker`, `app.workers` | Polls MySQL `background_jobs`, claims work, runs handlers, and writes final job status. |
| Migrations | `alembic` | Database schema migration management. |

## API And Service Flow

```mermaid
sequenceDiagram
    participant UI as React Admin UI
    participant API as FastAPI Router
    participant Service as Service Layer
    participant Repo as Repository / SQLAlchemy
    participant DB as MySQL

    UI->>API: HTTP request
    API->>API: Validate request schema
    API->>Service: Execute use case
    Service->>Repo: Read / write aggregate data
    Repo->>DB: SQL transaction
    DB-->>Repo: Rows
    Repo-->>Service: Domain data
    Service-->>API: Result DTO
    API-->>UI: JSON response
```

## Background Job Flow

Slow or external-side-effect operations are not executed directly in API handlers. The API writes business state and enqueues a row in `background_jobs`. The worker polls, claims, executes, and records completion or failure.

```mermaid
stateDiagram-v2
    [*] --> pending: API inserts job
    pending --> running: worker claims row
    running --> succeeded: handler completes
    running --> pending: retryable failure\nattempts < max_attempts
    running --> failed: non-retryable failure\nor attempts exhausted
    succeeded --> [*]
    failed --> [*]
```

```mermaid
flowchart LR
    ApiRequest["API request\napprove / sync / import"] --> BusinessRow["Write business state"]
    BusinessRow --> JobRow["Insert background_jobs row"]
    WorkerPoll["Worker poll loop"] --> Claim["Claim pending job\nwith row lock"]
    Claim --> Handler["Run job handler"]
    Handler --> ExternalOp["Sync metadata / execute DDL / import lineage"]
    ExternalOp --> UpdateBusiness["Update business table status"]
    UpdateBusiness --> JobDone["Mark job succeeded or failed"]
    JobRow --> WorkerPoll
```

First-phase job types:

- `sync_metadata`: synchronize Doris/Hive database, table, and field metadata.
- `execute_create_table`: execute approved Doris/Hive create-table DDL.
- `import_lineage`: bulk import table-level lineage.
- `parse_table_template`: optional large Excel field-template parsing.

## Core Domains

```mermaid
erDiagram
    users ||--o{ table_requests : creates
    users ||--o{ audit_logs : produces
    data_sources ||--o{ metadata_tables : syncs
    metadata_tables ||--o{ metadata_fields : contains
    metadata_tables ||--o{ lineage_edges : upstream
    metadata_tables ||--o{ lineage_edges : downstream
    table_requests ||--o{ background_jobs : enqueues

    users {
        bigint id
        string username
        string role
    }

    data_sources {
        bigint id
        string source_type
        string name
        string host
    }

    metadata_tables {
        bigint id
        string platform
        string database_name
        string table_name
        string owner
        int hot_days
        int cold_days
    }

    metadata_fields {
        bigint id
        bigint table_id
        string field_name
        string field_type
        string comment
        string business_definition
    }

    table_requests {
        bigint id
        string target_platform
        string status
        string execution_status
    }

    background_jobs {
        bigint id
        string job_type
        string status
        int attempts
        datetime next_run_at
    }

    lineage_edges {
        bigint id
        bigint upstream_table_id
        bigint downstream_table_id
        string source
    }

    audit_logs {
        bigint id
        string action
        string actor
    }
```

## Request Examples

### Metadata Search

```mermaid
flowchart LR
    UI["GET /tables"] --> Router["app.api.tables"]
    Router --> Service["metadata query service"]
    Service --> DB[("metadata_tables\nmetadata_fields")]
    DB --> Service
    Service --> Router
    Router --> UI
```

### Create Table Request

```mermaid
flowchart TB
    Submit["POST /table-requests"] --> Draft["Create submitted request"]
    Approve["POST /table-requests/{id}/approve"] --> Approved["Mark approved"]
    Approved --> Enqueue["Enqueue execute_create_table"]
    Enqueue --> Worker["Worker executes DDL"]
    Worker --> DorisHive["Doris / Hive"]
    Worker --> FinalStatus["Update request succeeded / failed"]
```

### Lineage Import And Query

```mermaid
flowchart LR
    Import["POST /lineage/imports"] --> Job["background_jobs: import_lineage"]
    Job --> Worker["Worker validates and imports edges"]
    Worker --> LineageTable[("lineage_edges")]
    Query["GET /lineage/tables/{id}"] --> LineageTable
    LineageTable --> Graph["Upstream / downstream table graph"]
```

## Runtime Notes

- API handlers should remain fast and avoid direct DDL execution or large file parsing.
- Governance fields such as owner, business definition, hot retention, and cold retention are platform-managed and should not be overwritten by metadata sync.
- Connection secrets must not be logged. Future production deployment should use encrypted storage or environment-managed secrets.
- The worker may be scaled horizontally if job claiming uses database transactions and row-level locking.
- SQL auto-lineage parsing is intentionally out of scope for phase one; lineage is manual or imported.

