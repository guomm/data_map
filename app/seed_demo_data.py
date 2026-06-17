from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.models.background_job import BackgroundJobModel
from app.models.connection import DataSourceConnection
from app.models.job_schedule import JobScheduleModel
from app.models.lineage import TableLineage
from app.models.metadata import DataField, DataTable
from app.models.user import User
from app.services.auth import hash_password


def seed_demo_data(db: Session) -> None:
    users = [
        User(id=1, username="liqing", display_name="李青", role="user", password_hash="demo"),
        User(id=2, username="wanglan", display_name="王岚", role="user", password_hash="demo"),
        User(id=3, username="chenyue", display_name="陈越", role="user", password_hash="demo"),
        User(id=99, username="admin", display_name="平台管理员", role="admin", password_hash=hash_password("admin123")),
    ]
    for user in users:
        if db.get(User, user.id) is None:
            db.add(user)

    db.flush()

    tables = [
        DataTable(
            id=1,
            platform="doris",
            database_name="ads",
            table_name="user_profile",
            table_comment="用户画像宽表",
            business_definition="面向增长和运营分析的用户画像宽表，按用户维度聚合基础属性、活跃、交易和偏好标签。",
            owner_id=1,
            storage_lifecycle_days=395,
            hot_days=30,
            cold_days=365,
            external_updated_at=datetime(2026, 6, 13, 9, 20),
            synced_at=datetime(2026, 6, 13, 9, 25),
            created_at=datetime(2026, 6, 12, 16, 30),
            updated_at=datetime(2026, 6, 13, 17, 20),
        ),
        DataTable(
            id=2,
            platform="hive",
            database_name="dwd",
            table_name="event_log",
            table_comment="埋点事件明细层",
            business_definition="埋点事件明细层，保留原始事件上下文，供行为分析和下游宽表加工使用。",
            owner_id=2,
            storage_lifecycle_days=187,
            hot_days=7,
            cold_days=180,
            external_updated_at=datetime(2026, 6, 13, 8, 10),
            synced_at=datetime(2026, 6, 13, 8, 12),
            created_at=datetime(2026, 6, 11, 11, 15),
            updated_at=datetime(2026, 6, 13, 17, 25),
        ),
        DataTable(
            id=3,
            platform="doris",
            database_name="ads",
            table_name="order_stats",
            table_comment="订单主题统计表",
            business_definition="订单主题统计表，按日期、渠道和商品类目沉淀核心交易指标。",
            owner_id=3,
            storage_lifecycle_days=790,
            hot_days=60,
            cold_days=730,
            external_updated_at=datetime(2026, 6, 12, 23, 40),
            synced_at=datetime(2026, 6, 12, 23, 50),
            created_at=datetime(2026, 6, 10, 14, 0),
            updated_at=datetime(2026, 6, 13, 16, 50),
        ),
    ]
    for table in tables:
        if db.get(DataTable, table.id) is None:
            db.add(table)

    db.flush()

    fields = [
        DataField(table_id=1, field_name="user_id", field_type="BIGINT", nullable=False, comment="用户ID", business_definition="用户业务主键", ordinal_position=1),
        DataField(table_id=1, field_name="active_days_30d", field_type="INT", nullable=True, comment="30日活跃天数", business_definition="近30天发生有效行为的自然日数量", ordinal_position=2),
        DataField(table_id=2, field_name="event_name", field_type="STRING", nullable=True, comment="事件名", business_definition="埋点事件唯一标识", ordinal_position=1),
        DataField(table_id=2, field_name="event_time", field_type="TIMESTAMP", nullable=True, comment="事件时间", business_definition="客户端事件发生时间", ordinal_position=2),
        DataField(table_id=3, field_name="dt", field_type="DATE", nullable=False, comment="统计日期", business_definition="订单指标归属日期", ordinal_position=1),
        DataField(table_id=3, field_name="pay_amount", field_type="DECIMAL(18,2)", nullable=True, comment="支付金额", business_definition="成功支付订单的实付金额汇总", ordinal_position=2),
    ]
    for field in fields:
        exists = db.scalar(
            select(DataField).where(DataField.table_id == field.table_id, DataField.field_name == field.field_name)
        )
        if exists is None:
            db.add(field)

    sources = [
        DataSourceConnection(id=1, name="用户生产 MySQL", platform="mysql", host="10.20.1.15", port=3306, username="readonly_user", encrypted_password="demo", database_pattern="user_prod"),
        DataSourceConnection(id=2, name="画像 Doris 集群", platform="doris", host="10.30.2.21", port=9030, username="doris_reader", encrypted_password="demo", database_pattern="ads"),
        DataSourceConnection(id=3, name="离线 Hive 集群", platform="hive", host="10.40.3.31", port=10000, username="hive_reader", encrypted_password="demo", database_pattern="dwd"),
    ]
    for source in sources:
        if db.get(DataSourceConnection, source.id) is None:
            db.add(source)

    schedules = [
        JobScheduleModel(
            id=1,
            name="Doris 元数据同步",
            job_type="sync_metadata",
            trigger_type="interval",
            interval_seconds=21600,
            payload='{"source_id": 2}',
            enabled=True,
            next_run_at=datetime(2026, 6, 13, 16, 0),
            last_run_at=datetime(2026, 6, 13, 10, 0),
            created_by="system",
        ),
        JobScheduleModel(
            id=2,
            name="血缘解析",
            job_type="parse_lineage",
            trigger_type="interval",
            interval_seconds=86400,
            payload="{}",
            enabled=True,
            next_run_at=datetime(2026, 6, 14, 2, 0),
            created_by="system",
        ),
    ]
    for schedule in schedules:
        if db.get(JobScheduleModel, schedule.id) is None:
            db.add(schedule)

    db.flush()

    jobs = [
        BackgroundJobModel(id=1, job_name="Doris 元数据同步", job_type="sync_metadata", trigger_source="system_schedule", schedule_id=1, payload="{}", status="succeeded", priority=100, attempts=1, max_attempts=3, locked_by=None, next_run_at=datetime(2026, 6, 13, 10, 0), started_at=datetime(2026, 6, 13, 10, 0), finished_at=datetime(2026, 6, 13, 10, 0, 3), duration_ms=3000, created_by="system", created_at=datetime(2026, 6, 13, 9, 59), updated_at=datetime(2026, 6, 13, 10, 0)),
        BackgroundJobModel(id=2, job_name="建表执行", job_type="execute_create_table", trigger_source="user_request", business_ref_type="table_request", business_ref_id=1, payload='{"request_id": 1}', status="running", priority=50, attempts=1, max_attempts=3, locked_by="worker-1", next_run_at=datetime(2026, 6, 13, 10, 5), started_at=datetime(2026, 6, 13, 10, 5), created_by="王岚", created_at=datetime(2026, 6, 13, 10, 4), updated_at=datetime(2026, 6, 13, 10, 5)),
        BackgroundJobModel(id=3, job_name="血缘解析", job_type="parse_lineage", trigger_source="system_schedule", schedule_id=2, payload="{}", status="pending", priority=100, attempts=0, max_attempts=3, locked_by=None, next_run_at=datetime(2026, 6, 13, 10, 10), created_by="system", created_at=datetime(2026, 6, 13, 10, 10), updated_at=datetime(2026, 6, 13, 10, 10)),
    ]
    for job in jobs:
        if db.get(BackgroundJobModel, job.id) is None:
            db.add(job)

    db.flush()

    if db.scalar(select(TableLineage).where(TableLineage.upstream_table_id == 2, TableLineage.downstream_table_id == 3)) is None:
        db.add(TableLineage(upstream_table_id=2, downstream_table_id=3, source="manual", maintainer_id=3))

    db.commit()


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_demo_data(db)


if __name__ == "__main__":
    main()
