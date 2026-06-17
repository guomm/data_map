from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.database import Base
from app.models.audit import AuditLog
from app.models.background_job import BackgroundJobModel
from app.models.connection import DataSourceConnection
from app.models.job_schedule import JobScheduleModel
from app.models.lineage import TableLineage
from app.models.metadata import DataField, DataTable
from app.models.table_request import TableRequestFieldModel, TableRequestModel
from app.models.user import User
from app.seed_demo_data import seed_demo_data


def server_url_from_database_url(database_url: str) -> str:
    url = make_url(database_url)
    if not url.drivername.startswith("mysql"):
        return database_url
    return URL.create(
        drivername=url.drivername,
        username=url.username,
        password=url.password,
        host=url.host,
        port=url.port,
    ).render_as_string(hide_password=False)


def database_name_from_url(database_url: str) -> str | None:
    url = make_url(database_url)
    if not url.drivername.startswith("mysql"):
        return None
    return url.database


def initialize_database() -> None:
    settings = get_settings()
    database_url = settings.database_url
    database_name = database_name_from_url(database_url)
    if database_name:
        admin_url = settings.mysql_admin_url or server_url_from_database_url(database_url)
        server_engine = create_engine(server_url_from_database_url(admin_url), pool_pre_ping=True)
        with server_engine.begin() as connection:
            connection.execute(
                text(
                    "CREATE DATABASE IF NOT EXISTS `%s` "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci" % database_name.replace("`", "``")
                )
            )
            if settings.mysql_admin_url:
                app_url = make_url(database_url)
                if app_url.username and app_url.password is not None:
                    username = _quote_mysql_string(app_url.username)
                    password = _quote_mysql_string(app_url.password)
                    database = database_name.replace("`", "``")
                    connection.execute(text("CREATE USER IF NOT EXISTS %s@'%%' IDENTIFIED BY %s" % (username, password)))
                    connection.execute(text("GRANT ALL PRIVILEGES ON `%s`.* TO %s@'%%'" % (database, username)))

    engine = create_engine(database_url, pool_pre_ping=True)
    Base.metadata.create_all(bind=engine)
    _ensure_runtime_schema(engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    with SessionLocal() as db:
        seed_demo_data(db)


def main() -> None:
    initialize_database()
    print("Database initialized from DATA_MAP_DATABASE_URL")


def _quote_mysql_string(value: str) -> str:
    return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"


def _ensure_runtime_schema(engine) -> None:
    inspector = inspect(engine)
    if "background_jobs" not in inspector.get_table_names():
        return
    columns = {column["name"] for column in inspector.get_columns("background_jobs")}
    additions = {
        "job_name": "VARCHAR(128)",
        "trigger_source": "VARCHAR(32) DEFAULT 'manual'",
        "schedule_id": "INTEGER",
        "business_ref_type": "VARCHAR(64)",
        "business_ref_id": "INTEGER",
        "priority": "INTEGER DEFAULT 100",
        "started_at": "DATETIME",
        "finished_at": "DATETIME",
        "duration_ms": "INTEGER",
        "created_by": "VARCHAR(128)",
    }
    with engine.begin() as connection:
        for column_name, column_type in additions.items():
            if column_name not in columns:
                connection.execute(text(f"ALTER TABLE background_jobs ADD COLUMN {column_name} {column_type}"))
        connection.execute(text("UPDATE background_jobs SET job_name = job_type WHERE job_name IS NULL"))
        connection.execute(text("UPDATE background_jobs SET trigger_source = 'manual' WHERE trigger_source IS NULL"))
        connection.execute(text("UPDATE background_jobs SET priority = 100 WHERE priority IS NULL"))


if __name__ == "__main__":
    main()


_MODEL_IMPORTS = [
    AuditLog,
    BackgroundJobModel,
    DataSourceConnection,
    JobScheduleModel,
    DataField,
    DataTable,
    TableLineage,
    TableRequestFieldModel,
    TableRequestModel,
    User,
]
