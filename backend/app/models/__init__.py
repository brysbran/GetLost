import enum
from datetime import datetime

from geoalchemy2 import Geometry
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base


class Tier(enum.StrEnum):
    FREE = "free"
    PRO = "pro"


class Activity(enum.StrEnum):
    HIKING = "hiking"
    CLIMBING = "climbing"
    MOUNTAIN_BIKING = "mountain_biking"


class PlaceType(enum.StrEnum):
    TRAIL = "trail"
    CRAG = "crag"
    GYM = "gym"


class Difficulty(enum.StrEnum):
    EASY = "easy"
    MODERATE = "moderate"
    HARD = "hard"
    EXPERT = "expert"


class DataSource(enum.StrEnum):
    OSM = "osm"
    OPENBETA = "openbeta"
    USER = "user"


class RouteDiscipline(enum.StrEnum):
    SPORT = "sport"
    TRAD = "trad"
    BOULDER = "boulder"
    TOPROPE = "toprope"


class Provider(enum.StrEnum):
    GOOGLE = "google"
    GITHUB = "github"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str | None] = mapped_column(String(320), unique=True, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    display_name: Mapped[str] = mapped_column(String(80))
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    tier: Mapped[Tier] = mapped_column(String(10), default=Tier.FREE, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    identities: Mapped[list["Identity"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    favorites: Mapped[list["Favorite"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class Identity(Base):
    __tablename__ = "identities"
    __table_args__ = (
        UniqueConstraint("provider", "provider_user_id", name="uq_identity_provider_user"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider: Mapped[Provider] = mapped_column(String(20), nullable=False)
    provider_user_id: Mapped[str] = mapped_column(String(255), nullable=False)
    provider_email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped[User] = relationship(back_populates="identities")


class Place(Base):
    __tablename__ = "places"
    __table_args__ = (
        Index("ix_places_geometry", "geometry", postgresql_using="gist"),
        Index("ix_places_activity_difficulty", "activity", "difficulty"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    activity: Mapped[Activity] = mapped_column(String(20), nullable=False)
    place_type: Mapped[PlaceType] = mapped_column(String(20), nullable=False)
    difficulty: Mapped[Difficulty | None] = mapped_column(String(20), nullable=True)
    distance_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    elevation_gain_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    access_info: Mapped[str | None] = mapped_column(Text, nullable=True)

    geometry: Mapped[object | None] = mapped_column(
        Geometry("LINESTRING", srid=4326), nullable=True
    )
    centroid: Mapped[object] = mapped_column(Geometry("POINT", srid=4326), nullable=False)
    bbox: Mapped[object | None] = mapped_column(Geometry("POLYGON", srid=4326), nullable=True)

    address: Mapped[str | None] = mapped_column(String(300), nullable=True)
    city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)
    country: Mapped[str | None] = mapped_column(String(80), nullable=True)
    region: Mapped[str | None] = mapped_column(String(120), nullable=True)

    source: Mapped[DataSource] = mapped_column(String(20), nullable=False)
    external_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    photo_urls: Mapped[list | None] = mapped_column(JSONB, default=list, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    climbing_routes: Mapped[list["ClimbingRoute"]] = relationship(
        back_populates="place", cascade="all, delete-orphan"
    )


class ClimbingRoute(Base):
    __tablename__ = "climbing_routes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    place_id: Mapped[int] = mapped_column(
        ForeignKey("places.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    grade: Mapped[str] = mapped_column(String(20), nullable=False)
    grade_system: Mapped[str | None] = mapped_column(String(30), nullable=True)
    discipline: Mapped[RouteDiscipline] = mapped_column(String(20), nullable=False)
    height_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    pitches: Mapped[int | None] = mapped_column(Integer, nullable=True)

    place: Mapped[Place] = relationship(back_populates="climbing_routes")


class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (
        UniqueConstraint("user_id", "place_id", "list_name", name="uq_favorite_user_place_list"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    place_id: Mapped[int] = mapped_column(
        ForeignKey("places.id", ondelete="CASCADE"), nullable=False, index=True
    )
    list_name: Mapped[str] = mapped_column(String(80), default="favorites", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped[User] = relationship(back_populates="favorites")
    place: Mapped[Place] = relationship()
