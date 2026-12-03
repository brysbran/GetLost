from pydantic import BaseModel, Field


class FavoriteCreate(BaseModel):
    place_id: int
    list_name: str = Field(default="favorites", min_length=1, max_length=80)


class FavoriteOut(BaseModel):
    id: int
    place_id: int
    slug: str
    place_name: str
    list_name: str
    created_at: str
