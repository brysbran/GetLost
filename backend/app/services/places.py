import json

from geoalchemy2 import Geography
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Place
from app.schemas.place import PlaceListOut


class PlaceSearchParams:
    def __init__(
        self,
        activity: str | None = None,
        difficulty: str | None = None,
        q: str | None = None,
        near_lat: float | None = None,
        near_lng: float | None = None,
        max_distance_m: float | None = None,
        min_distance_m: float | None = None,
        bbox: str | None = None,
        sort: str = "newest",
        limit: int = 20,
        offset: int = 0,
    ):
        self.activity = activity
        self.difficulty = difficulty
        self.q = q
        self.near_lat = near_lat
        self.near_lng = near_lng
        self.max_distance_m = max_distance_m
        self.min_distance_m = min_distance_m
        self.bbox = bbox
        self.sort = sort
        self.limit = limit
        self.offset = offset

    def _apply_filters(self, stmt):
        if self.activity:
            stmt = stmt.where(Place.activity == self.activity)
        if self.difficulty:
            stmt = stmt.where(Place.difficulty == self.difficulty)
        if self.q:
            pattern = f"%{self.q}%"
            stmt = stmt.where(or_(Place.name.ilike(pattern), Place.description.ilike(pattern)))
        if self.bbox and self.near_lat is None:
            min_lon, min_lat, max_lon, max_lat = (float(v) for v in self.bbox.split(","))
            envelope = func.ST_MakeEnvelope(min_lon, min_lat, max_lon, max_lat, 4326)
            stmt = stmt.where(func.ST_Intersects(Place.centroid, envelope))
        if self.near_lat is not None and self.near_lng is not None:
            centroid = Place.centroid.cast(Geography("POINT", srid=4326))
            geog_point = func.ST_GeographyFromText(
                f"SRID=4326;POINT({self.near_lng} {self.near_lat})"
            )
            if self.max_distance_m:
                stmt = stmt.where(
                    func.ST_DWithin(
                        centroid, geog_point, self.max_distance_m
                    )
                )
            if self.min_distance_m:
                stmt = stmt.where(
                    func.ST_Distance(centroid, geog_point)
                    >= self.min_distance_m
                )
        return stmt

    def _apply_sort(self, stmt):
        if self.sort == "distance" and self.near_lat is not None and self.near_lng is not None:
            geog_point = func.ST_GeographyFromText(
                f"SRID=4326;POINT({self.near_lng} {self.near_lat})"
            )
            centroid = Place.centroid.cast(Geography("POINT", srid=4326))
            stmt = stmt.order_by(func.ST_Distance(centroid, geog_point))
        elif self.sort == "difficulty":
            stmt = stmt.order_by(Place.difficulty)
        elif self.sort == "name":
            stmt = stmt.order_by(Place.name)
        else:
            stmt = stmt.order_by(Place.created_at.desc())
        return stmt


async def search_places(
    db: AsyncSession,
    params: PlaceSearchParams,
) -> tuple[list[PlaceListOut], int]:
    base = select(Place)
    base = params._apply_filters(base)

    count_stmt = select(func.count()).select_from(base.subquery())
    total = (await db.execute(count_stmt)).scalar_one()

    lat_col = func.ST_Y(Place.centroid).label("lat")
    lng_col = func.ST_X(Place.centroid).label("lng")
    stmt = select(Place, lat_col, lng_col)
    stmt = params._apply_filters(stmt)
    stmt = params._apply_sort(stmt)
    stmt = stmt.limit(params.limit).offset(params.offset)

    rows = (await db.execute(stmt)).all()
    items = [
        PlaceListOut(
            id=p.id,
            slug=p.slug,
            name=p.name,
            activity=p.activity,
            place_type=p.place_type,
            difficulty=p.difficulty,
            distance_m=p.distance_m,
            elevation_gain_m=p.elevation_gain_m,
            duration_min=p.duration_min,
            centroid={"lat": lat, "lng": lng},
            city=p.city,
            state=p.state,
            country=p.country,
            photo_urls=p.photo_urls,
            verified=p.verified,
        )
        for p, lat, lng in rows
    ]
    return items, total


async def get_place_detail(db: AsyncSession, slug: str) -> Place | None:
    stmt = (
        select(Place, func.ST_AsGeoJSON(Place.geometry).label("geometry_geojson"))
        .where(Place.slug == slug)
        .options(selectinload(Place.climbing_routes))
    )
    row = (await db.execute(stmt)).first()
    if row is None:
        return None
    place = row[0]
    geojson = row.geometry_geojson
    place._geometry_geojson = json.loads(geojson) if geojson else None
    bbox_geojson = (
        await db.execute(select(func.ST_AsGeoJSON(Place.bbox)).where(Place.slug == slug))
    ).scalar()
    place._bbox_geojson = json.loads(bbox_geojson) if bbox_geojson else None
    return place
