import csv
from io import StringIO
from typing import Iterable

from app.domain import FieldDefinition

REQUIRED_FIELD_COLUMNS = {"field_name", "field_type", "nullable", "comment", "business_definition"}


def parse_field_csv(content: str) -> list[FieldDefinition]:
    reader = csv.DictReader(StringIO(content))
    missing = REQUIRED_FIELD_COLUMNS - set(reader.fieldnames or [])
    if missing:
        raise ValueError("missing columns: %s" % ", ".join(sorted(missing)))

    fields = []
    for row_number, row in enumerate(reader, start=2):
        field_name = (row.get("field_name") or "").strip()
        field_type = (row.get("field_type") or "").strip()
        if not field_name or not field_type:
            raise ValueError("field_name and field_type are required at row %s" % row_number)
        fields.append(
            FieldDefinition(
                name=field_name,
                field_type=field_type,
                nullable=_parse_bool(row.get("nullable", "true")),
                comment=(row.get("comment") or "").strip(),
                business_definition=(row.get("business_definition") or "").strip(),
            )
        )
    if not fields:
        raise ValueError("at least one field row is required")
    return fields


def normalize_mysql_columns(columns: Iterable[dict]) -> list[FieldDefinition]:
    fields = []
    for column in columns:
        fields.append(
            FieldDefinition(
                name=str(column["column_name"]),
                field_type=str(column["data_type"]).upper(),
                nullable=_parse_bool(column.get("is_nullable", True)),
                comment=str(column.get("column_comment", "") or ""),
                business_definition="",
            )
        )
    if not fields:
        raise ValueError("source mysql table has no columns")
    return fields


def _parse_bool(value) -> bool:
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {"1", "true", "yes", "y", "是", "可为空", "nullable"}
