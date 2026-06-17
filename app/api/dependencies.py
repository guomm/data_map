from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.domain import Role
from app.models.user import User


def require_admin(role: str = Role.ADMIN.value) -> str:
    if role != Role.ADMIN.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin role required")
    return role


def db_session(db: Session = Depends(get_db)) -> Session:
    return db


def require_admin_user(
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(db_session),
) -> User:
    if x_user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="login required")
    user = db.get(User, x_user_id)
    if user is None or user.role != Role.ADMIN.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin role required")
    return user
