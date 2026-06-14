from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class TableLineage(Base):
    __tablename__ = "table_lineage"
    __table_args__ = (UniqueConstraint("upstream_table_id", "downstream_table_id", name="uq_table_lineage_edge"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    upstream_table_id: Mapped[int] = mapped_column(Integer, ForeignKey("data_tables.id"), nullable=False)
    downstream_table_id: Mapped[int] = mapped_column(Integer, ForeignKey("data_tables.id"), nullable=False)
    source: Mapped[str] = mapped_column(String(32), default="manual", nullable=False)
    maintainer_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
