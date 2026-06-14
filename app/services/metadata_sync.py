from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Protocol

from app.domain import FieldDefinition, Platform


@dataclass(frozen=True)
class SyncedTable:
    platform: Platform
    database_name: str
    table_name: str
    table_comment: str
    fields: list[FieldDefinition]
    external_updated_at: datetime | None = None


class MetadataAdapter(Protocol):
    def list_tables(self) -> list[SyncedTable]:
        raise NotImplementedError


class EmptyMetadataAdapter:
    def list_tables(self) -> list[SyncedTable]:
        return []


def sync_metadata(adapter: MetadataAdapter) -> dict:
    tables = adapter.list_tables()
    return {
        "table_count": len(tables),
        "field_count": sum(len(table.fields) for table in tables),
        "synced_at": datetime.now(UTC).isoformat(),
    }
