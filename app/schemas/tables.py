from typing import Optional
from datetime import datetime

from pydantic import BaseModel, Field


class FieldResponse(BaseModel):
    id: int
    field_name: str
    field_type: str
    nullable: bool
    comment: str
    business_definition: str


class TableResponse(BaseModel):
    id: int
    platform: str
    database_name: str
    table_name: str
    table_comment: str
    business_definition: str
    owner_id: Optional[int]
    owner_name: Optional[str] = None
    storage_lifecycle_days: Optional[int]
    hot_days: Optional[int]
    cold_days: Optional[int]
    external_updated_at: Optional[datetime] = None
    synced_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class GovernanceUpdateRequest(BaseModel):
    owner_id: Optional[int] = None
    table_comment: Optional[str] = None
    business_definition: Optional[str] = None
    storage_lifecycle_days: Optional[int] = Field(default=None, ge=0)
    hot_days: Optional[int] = Field(default=None, ge=0)
    cold_days: Optional[int] = Field(default=None, ge=0)
