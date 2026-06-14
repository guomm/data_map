from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class DataTable(Base):
    __tablename__ = "data_tables"
    __table_args__ = (UniqueConstraint("platform", "database_name", "table_name", name="uq_data_table_identity"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    platform: Mapped[str] = mapped_column(String(32), nullable=False)
    database_name: Mapped[str] = mapped_column(String(128), nullable=False)
    table_name: Mapped[str] = mapped_column(String(128), nullable=False)
    table_comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    business_definition: Mapped[str] = mapped_column(Text, default="", nullable=False)
    owner_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    storage_lifecycle_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    hot_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cold_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    external_updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    synced_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    fields: Mapped[list["DataField"]] = relationship(back_populates="table", cascade="all, delete-orphan")


class DataField(Base):
    __tablename__ = "data_fields"
    __table_args__ = (UniqueConstraint("table_id", "field_name", name="uq_data_field_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    table_id: Mapped[int] = mapped_column(Integer, ForeignKey("data_tables.id"), nullable=False)
    field_name: Mapped[str] = mapped_column(String(128), nullable=False)
    field_type: Mapped[str] = mapped_column(String(128), nullable=False)
    nullable: Mapped[bool] = mapped_column(default=True, nullable=False)
    comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    business_definition: Mapped[str] = mapped_column(Text, default="", nullable=False)
    ordinal_position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    table: Mapped[DataTable] = relationship(back_populates="fields")
