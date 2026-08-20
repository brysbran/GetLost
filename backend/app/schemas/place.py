from pydantic import BaseModel, ConfigDict

from app.models import Activity, DataSource, Difficulty, PlaceType, RouteDiscipline


class ErrorDetail(BaseModel):
    detail: str
    code: str


class Point(BaseModel):
    lat: float
    lng: float


class ClimbingRouteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    grade: str
    grade_system: str | None
    discipline: RouteDiscipline
    height_m: float | None
    pitches: int | None


class PlaceListOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    activity: Activity
    place_type: PlaceType
    difficulty: Difficulty | None
    distance_m: float | None
    elevation_gain_m: float | None
    duration_min: int | None
    centroid: Point | None
    city: str | None
    state: str | None
    country: str | None
    photo_urls: list[str] | None
    verified: bool


class PlaceDetailOut(PlaceListOut):
    description: str | None
    access_info: str | None
    geometry: dict | None
    bbox: dict | None
    address: str | None
    region: str | None
    source: DataSource
    external_ref: str | None
    climbing_routes: list[ClimbingRouteOut] = []


class PlaceListResponse(BaseModel):
    items: list[PlaceListOut]
    total: int
    limit: int
    offset: int
