from hashlib import sha256

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


def authenticate_user(db: Session, username: str, password: str) -> User | None:
    user = db.scalar(select(User).where(User.username == username))
    if user is None:
        return None
    if user.password_hash not in {password, hash_password(password)}:
        return None
    return user


def change_password(db: Session, user_id: int, old_password: str, new_password: str) -> bool:
    user = db.get(User, user_id)
    if user is None:
        return False
    if user.password_hash not in {old_password, hash_password(old_password)}:
        return False
    user.password_hash = hash_password(new_password)
    db.commit()
    return True


def hash_password(password: str) -> str:
    return sha256(password.encode("utf-8")).hexdigest()
