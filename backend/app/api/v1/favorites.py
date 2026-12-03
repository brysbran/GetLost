from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user
from app.models import Favorite, Place, User
from app.schemas.favorite import FavoriteCreate, FavoriteOut

router = APIRouter(prefix="/me/favorites", tags=["favorites"])


@router.get("", response_model=list[FavoriteOut])
async def list_favorites(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[FavoriteOut]:
    result = await db.execute(
        select(Favorite, Place.slug, Place.name)
        .join(Place, Place.id == Favorite.place_id)
        .where(Favorite.user_id == user.id)
        .order_by(Favorite.created_at.desc())
    )
    return [
        FavoriteOut(
            id=f.id,
            place_id=f.place_id,
            slug=slug,
            place_name=place_name,
            list_name=f.list_name,
            created_at=f.created_at.isoformat(),
        )
        for f, slug, place_name in result.all()
    ]


@router.post("", status_code=status.HTTP_201_CREATED, response_model=FavoriteOut)
async def add_favorite(
    body: FavoriteCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FavoriteOut:
    place = await db.get(Place, body.place_id)
    if place is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="place not found")
    existing = await db.execute(
        select(Favorite).where(
            Favorite.user_id == user.id,
            Favorite.place_id == body.place_id,
            Favorite.list_name == body.list_name,
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="already favorited")
    fav = Favorite(user_id=user.id, place_id=body.place_id, list_name=body.list_name)
    db.add(fav)
    await db.commit()
    await db.refresh(fav)
    return FavoriteOut(
        id=fav.id,
        place_id=fav.place_id,
        slug=place.slug,
        place_name=place.name,
        list_name=fav.list_name,
        created_at=fav.created_at.isoformat(),
    )


@router.delete("/{favorite_id}")
async def remove_favorite(
    favorite_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, bool]:
    result = await db.execute(
        select(Favorite).where(Favorite.id == favorite_id, Favorite.user_id == user.id)
    )
    fav = result.scalar_one_or_none()
    if fav is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="favorite not found")
    await db.delete(fav)
    await db.commit()
    return {"ok": True}
