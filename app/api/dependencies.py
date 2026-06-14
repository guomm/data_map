from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.domain import Role


def require_admin(role: str = Role.ADMIN.value) -> str:
    if role != Role.ADMIN.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin role required")
    return role


def db_session(db: Session = Depends(get_db)) -> Session:
    return db
