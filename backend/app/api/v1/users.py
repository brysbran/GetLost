from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user
from app.core.security import hash_password
from app.models import User
from app.schemas.auth import PasswordRequest

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/me/password")
async def set_password(
    body: PasswordRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, bool]:
    user.password_hash = hash_password(body.password)
    await db.commit()
    return {"ok": True}
