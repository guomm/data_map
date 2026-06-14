from typing import Iterable

from app.domain import FieldDefinition, Platform


def build_create_table_sql(
    platform: Platform,
    database_name: str,
    table_name: str,
    fields: Iterable[FieldDefinition],
    table_comment: str = "",
    hot_days: int = 0,
    cold_days: int = 0,
) -> str:
    field_list = list(fields)
    if not field_list:
        raise ValueError("at least one field is required")

    if platform == Platform.DORIS:
        return _build_doris_sql(database_name, table_name, field_list, table_comment, hot_days, cold_days)
    if platform == Platform.HIVE:
        return _build_hive_sql(database_name, table_name, field_list, table_comment, hot_days, cold_days)
    raise ValueError("unsupported platform: %s" % platform)


def _build_doris_sql(
    database_name: str,
    table_name: str,
    fields: list,
    table_comment: str,
    hot_days: int,
    cold_days: int,
) -> str:
    columns = ",\n  ".join(_column_sql(field, include_nullable=True) for field in fields)
    comment = _retention_comment(table_comment, hot_days, cold_days)
    return (
        "CREATE TABLE %s.%s (\n"
        "  %s\n"
        ") ENGINE=OLAP\n"
        "COMMENT '%s';"
    ) % (database_name, table_name, columns, _escape_sql_literal(comment))


def _build_hive_sql(
    database_name: str,
    table_name: str,
    fields: list,
    table_comment: str,
    hot_days: int,
    cold_days: int,
) -> str:
    columns = ",\n  ".join(_column_sql(field, include_nullable=False) for field in fields)
    comment = _retention_comment(table_comment, hot_days, cold_days)
    return (
        "CREATE TABLE %s.%s (\n"
        "  %s\n"
        ")\n"
        "COMMENT '%s'\n"
        "STORED AS PARQUET;"
    ) % (database_name, table_name, columns, _escape_sql_literal(comment))


def _column_sql(field: FieldDefinition, include_nullable: bool) -> str:
    parts = [field.name, field.field_type.upper()]
    if include_nullable:
        parts.append("NULL" if field.nullable else "NOT NULL")
    column_comment = _field_comment(field)
    if column_comment:
        parts.append("COMMENT '%s'" % _escape_sql_literal(column_comment))
    return " ".join(parts)


def _field_comment(field: FieldDefinition) -> str:
    items = [item.strip() for item in [field.comment, field.business_definition] if item and item.strip()]
    return " | ".join(items)


def _retention_comment(table_comment: str, hot_days: int, cold_days: int) -> str:
    pieces = []
    if table_comment:
        pieces.append(table_comment)
    if hot_days:
        pieces.append("hot_days=%s" % hot_days)
    if cold_days:
        pieces.append("cold_days=%s" % cold_days)
    return "; ".join(pieces)


def _escape_sql_literal(value: str) -> str:
    return value.replace("'", "''")
