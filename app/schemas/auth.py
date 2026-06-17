from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class CurrentUserResponse(BaseModel):
    id: int
    username: str
    display_name: str
    role: str


class UserPermissionResponse(BaseModel):
    id: int
    username: str
    display_name: str
    role: str


class UpdateUserRoleRequest(BaseModel):
    role: str = Field(pattern="^(user|admin)$")


class ChangePasswordRequest(BaseModel):
    user_id: int
    old_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ChangePasswordResponse(BaseModel):
    ok: bool
