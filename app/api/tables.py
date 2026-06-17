from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from app.models.metadata import DataField, DataTable
from app.models.user import User
from app.schemas.tables import FieldResponse, GovernanceUpdateRequest, TableResponse

router = APIRouter(prefix="/tables", tags=["tables"])


@router.get("", response_model=list[TableResponse])
def list_tables(
    platform: str | None = None,
    database_name: str | None = None,
    table_name: str | None = None,
    owner_id: int | None = None,
    db: Session = Depends(db_session),
):
    query = select(DataTable)
    if platform:
        query = query.where(DataTable.platform == platform)
    if database_name:
        query = query.where(DataTable.database_name == database_name)
    if table_name:
        query = query.where(DataTable.table_name.like("%" + table_name + "%"))
    if owner_id:
        query = query.where(DataTable.owner_id == owner_id)
    tables = db.scalars(query.order_by(DataTable.platform, DataTable.database_name, DataTable.table_name)).all()
    return [_table_response(table, db) for table in tables]


@router.get("/{table_id}", response_model=TableResponse)
def get_table(table_id: int, db: Session = Depends(db_session)):
    table = db.get(DataTable, table_id)
    if table is None:
        raise HTTPException(status_code=404, detail="table not found")
    return _table_response(table, db)


@router.get("/{table_id}/fields", response_model=list[FieldResponse])
def list_fields(table_id: int, db: Session = Depends(db_session)):
    query = select(DataField).where(DataField.table_id == table_id).order_by(DataField.ordinal_position)
    return db.scalars(query).all()


@router.patch("/{table_id}/governance", response_model=TableResponse)
def update_governance(table_id: int, request: GovernanceUpdateRequest, db: Session = Depends(db_session)):
    table = db.get(DataTable, table_id)
    if table is None:
        raise HTTPException(status_code=404, detail="table not found")
    for name, value in request.model_dump(exclude_unset=True).items():
        setattr(table, name, value)
    db.commit()
    db.refresh(table)
    return _table_response(table, db)


def _table_response(table: DataTable, db: Session) -> TableResponse:
    owner = db.get(User, table.owner_id) if table.owner_id else None
    return TableResponse(
        id=table.id,
        platform=table.platform,
        database_name=table.database_name,
        table_name=table.table_name,
        table_comment=table.table_comment,
        business_definition=table.business_definition,
        owner_id=table.owner_id,
        owner_name=owner.display_name if owner else None,
        storage_lifecycle_days=table.storage_lifecycle_days,
        hot_days=table.hot_days,
        cold_days=table.cold_days,
        external_updated_at=table.external_updated_at,
        synced_at=table.synced_at,
        created_at=table.created_at,
        updated_at=table.updated_at,
    )
