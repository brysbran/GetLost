from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=80)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str | None
    display_name: str
    avatar_url: str | None
    tier: str
    created_at: str


class PasswordRequest(BaseModel):
    password: str = Field(min_length=8, max_length=128)


class IdentityOut(BaseModel):
    id: int
    provider: str
    provider_email: str | None
    created_at: str
