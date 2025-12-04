from typing import Optional

from pydantic import BaseModel


class RegisterSchema(BaseModel):
    name: str
    email: str
    password: str
    tg_username: Optional[str] = None


class LoginSchema(BaseModel):
    email: str
    password: str


class UserOutSchema(BaseModel):
    id: int
    name: str
    email: str
    tg_username: Optional[str] = None


class AuthResponseSchema(BaseModel):
    auth_token: str | None
    user: UserOutSchema
