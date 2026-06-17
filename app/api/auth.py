from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from sqlalchemy import select

from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    ChangePasswordResponse,
    CurrentUserResponse,
    LoginRequest,
    UpdateUserRoleRequest,
    UserPermissionResponse,
)
from app.services.auth import authenticate_user, change_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=CurrentUserResponse)
def login(request: LoginRequest, db: Session = Depends(db_session)):
    user = authenticate_user(db, request.username, request.password)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户名或密码错误")
    return CurrentUserResponse(
        id=user.id,
        username=user.username,
        display_name=user.display_name,
        role=user.role,
    )


@router.post("/change-password", response_model=ChangePasswordResponse)
def update_password(request: ChangePasswordRequest, db: Session = Depends(db_session)):
    changed = change_password(db, request.user_id, request.old_password, request.new_password)
    if not changed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="原密码错误")
    return ChangePasswordResponse(ok=True)


@router.get("/users", response_model=list[UserPermissionResponse])
def list_users(db: Session = Depends(db_session)):
    users = db.scalars(select(User).order_by(User.id)).all()
    return [
        UserPermissionResponse(
            id=user.id,
            username=user.username,
            display_name=user.display_name,
            role=user.role,
        )
        for user in users
    ]


@router.patch("/users/{user_id}/role", response_model=UserPermissionResponse)
def update_user_role(user_id: int, request: UpdateUserRoleRequest, db: Session = Depends(db_session)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")
    user.role = request.role
    db.commit()
    db.refresh(user)
    return UserPermissionResponse(
        id=user.id,
        username=user.username,
        display_name=user.display_name,
        role=user.role,
    )
