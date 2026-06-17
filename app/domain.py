from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional


class Platform(str, Enum):
    DORIS = "doris"
    HIVE = "hive"
    MYSQL = "mysql"


class Role(str, Enum):
    USER = "user"
    OWNER = "owner"
    ADMIN = "admin"


class TableRequestStatus(str, Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    REJECTED = "rejected"


class ExecutionStatus(str, Enum):
    NOT_STARTED = "not_started"
    PENDING = "pending"
    EXECUTING = "executing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


@dataclass(frozen=True)
class FieldDefinition:
    name: str
    field_type: str
    nullable: bool
    comment: str = ""
    business_definition: str = ""


@dataclass
class TableRequest:
    id: int
    platform: Platform
    database_name: str
    table_name: str
    table_comment: str
    fields: List[FieldDefinition]
    applicant_id: int
    status: TableRequestStatus = TableRequestStatus.SUBMITTED
    execution_status: ExecutionStatus = ExecutionStatus.NOT_STARTED
    approver_id: Optional[int] = None
    approval_comment: str = ""
    created_at: datetime = field(default_factory=datetime.utcnow)
    reviewed_at: Optional[datetime] = None
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class TableMetadata:
    id: int
    platform: Platform
    database_name: str
    table_name: str
    owner_id: Optional[int]
    table_comment: str
    business_definition: str
    storage_lifecycle_days: Optional[int]
    hot_days: Optional[int]
    cold_days: Optional[int]
