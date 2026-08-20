from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.models import Activity, Difficulty
from app.schemas.place import PlaceDetailOut, PlaceListResponse
from app.services.places import PlaceSearchParams, get_place_detail, search_places

router = APIRouter(prefix="/places", tags=["places"])


@router.get("", response_model=PlaceListResponse)
async def list_places(
    activity: Activity | None = None,
    difficulty: Difficulty | None = None,
    q: str | None = Query(default=None, max_length=120),
    near_lat: float | None = Query(default=None, ge=-90, le=90),
    near_lng: float | None = Query(default=None, ge=-180, le=180),
    max_distance_m: float | None = Query(default=None, ge=0),
    min_distance_m: float | None = Query(default=None, ge=0),
    bbox: str | None = Query(default=None, description="min_lon,min_lat,max_lon,max_lat"),
    sort: str = Query(default="newest", pattern="^(newest|distance|difficulty|name)$"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> PlaceListResponse:
    params = PlaceSearchParams(
        activity=activity.value if activity else None,
        difficulty=difficulty.value if difficulty else None,
        q=q,
        near_lat=near_lat,
        near_lng=near_lng,
        max_distance_m=max_distance_m,
        min_distance_m=min_distance_m,
        bbox=bbox,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    items, total = await search_places(db, params)
    return PlaceListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get("/{slug}", response_model=PlaceDetailOut)
async def get_place(slug: str, db: AsyncSession = Depends(get_db)) -> PlaceDetailOut:
    place = await get_place_detail(db, slug)
    if place is None:
        raise HTTPException(status_code=404, detail="place not found")
    return PlaceDetailOut(
        id=place.id,
        slug=place.slug,
        name=place.name,
        activity=place.activity,
        place_type=place.place_type,
        difficulty=place.difficulty,
        distance_m=place.distance_m,
        elevation_gain_m=place.elevation_gain_m,
        duration_min=place.duration_min,
        centroid={
            "lat": (await db.execute(select(func.ST_Y(place.centroid)))).scalar(),
            "lng": (await db.execute(select(func.ST_X(place.centroid)))).scalar(),
        },
        city=place.city,
        state=place.state,
        country=place.country,
        photo_urls=place.photo_urls,
        verified=place.verified,
        description=place.description,
        access_info=place.access_info,
        geometry=place._geometry_geojson,
        bbox=place._bbox_geojson,
        address=place.address,
        region=place.region,
        source=place.source,
        external_ref=place.external_ref,
        climbing_routes=place.climbing_routes,
    )
