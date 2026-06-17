from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class TableRequestModel(Base):
    __tablename__ = "table_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    platform: Mapped[str] = mapped_column(String(32), nullable=False)
    database_name: Mapped[str] = mapped_column(String(128), nullable=False)
    table_name: Mapped[str] = mapped_column(String(128), nullable=False)
    table_comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    applicant_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    approver_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    execution_status: Mapped[str] = mapped_column(String(32), nullable=False)
    approval_comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    generated_ddl: Mapped[str] = mapped_column(Text, default="", nullable=False)
    last_error: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    fields: Mapped[list["TableRequestFieldModel"]] = relationship(back_populates="request", cascade="all, delete-orphan")


class TableRequestFieldModel(Base):
    __tablename__ = "table_request_fields"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    request_id: Mapped[int] = mapped_column(Integer, ForeignKey("table_requests.id"), nullable=False)
    field_name: Mapped[str] = mapped_column(String(128), nullable=False)
    field_type: Mapped[str] = mapped_column(String(128), nullable=False)
    nullable: Mapped[bool] = mapped_column(default=True, nullable=False)
    comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    business_definition: Mapped[str] = mapped_column(Text, default="", nullable=False)
    ordinal_position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    request: Mapped[TableRequestModel] = relationship(back_populates="fields")
