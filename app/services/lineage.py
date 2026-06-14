from dataclasses import dataclass


@dataclass(frozen=True)
class LineageImportRow:
    upstream_platform: str
    upstream_db: str
    upstream_table: str
    downstream_platform: str
    downstream_db: str
    downstream_table: str


REQUIRED_LINEAGE_COLUMNS = {
    "upstream_platform",
    "upstream_db",
    "upstream_table",
    "downstream_platform",
    "downstream_db",
    "downstream_table",
}


def validate_lineage_rows(rows: list[dict]) -> list[LineageImportRow]:
    result = []
    for index, row in enumerate(rows, start=1):
        missing = [column for column in REQUIRED_LINEAGE_COLUMNS if not str(row.get(column, "")).strip()]
        if missing:
            raise ValueError("lineage row %s missing: %s" % (index, ", ".join(sorted(missing))))
        result.append(
            LineageImportRow(
                upstream_platform=row["upstream_platform"],
                upstream_db=row["upstream_db"],
                upstream_table=row["upstream_table"],
                downstream_platform=row["downstream_platform"],
                downstream_db=row["downstream_db"],
                downstream_table=row["downstream_table"],
            )
        )
    return result
