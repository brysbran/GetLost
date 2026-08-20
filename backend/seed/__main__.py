"""Overpass-based region seeder.

Idempotent: rows are upserted on (source, external_ref); rerunning is safe.

Usage:
    python -m seed --bbox "-109.1,36.99,-102.0,41.0" --region "Colorado"
"""

import argparse
import asyncio
import re
from datetime import UTC, datetime

import httpx
from sqlalchemy import text
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.core.db import SessionLocal, engine
from app.models import Activity, DataSource, Difficulty, Place, PlaceType

OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]

HIKING_QUERY = """
[out:json][timeout:90];
(
  way["route"="hiking"]({bbox});
  relation["route"="hiking"]({bbox});
);
out body geom;
"""

MTB_QUERY = """
[out:json][timeout:90];
(
  way["route"="mtb"]({bbox});
  relation["route"="mtb"]({bbox});
);
out body geom;
"""

CLIMBING_QUERY = """
[out:json][timeout:90];
(
  node["leisure"="climbing_area"]({bbox});
  way["leisure"="climbing_area"]({bbox});
  node["sport"="climbing"]["leisure"~"sports_centre|fitness_centre|sports_hall"]({bbox});
  way["sport"="climbing"]["leisure"~"sports_centre|fitness_centre|sports_hall"]({bbox});
);
out body geom;
"""

_SLUG_STRIP = re.compile(r"[^a-z0-9]+")


def make_slug(name: str) -> str:
    slug = _SLUG_STRIP.sub("-", name.lower()).strip("-")
    return slug[:160] or "place"


def _to_wkt(element: dict) -> str:
    if "geometry" not in element:
        return None
    coords = [(g["lon"], g["lat"]) for g in element["geometry"]]
    if len(coords) == 1:
        return f"POINT({coords[0][0]} {coords[0][1]})"
    points = ", ".join(f"{lon} {lat}" for lon, lat in coords)
    return f"LINESTRING({points})"


def derive_difficulty(tags: dict, activity: Activity) -> Difficulty | None:
    if activity == Activity.HIKING:
        sac = tags.get("sac_scale")
        if sac in ("hiking", "mountain_hiking"):
            return Difficulty.EASY if sac == "hiking" else Difficulty.MODERATE
        if sac == "demanding_mountain_hiking":
            return Difficulty.HARD
        if sac and sac.startswith("alpine"):
            return Difficulty.EXPERT
    if activity == Activity.MOUNTAIN_BIKING:
        scale = tags.get("mtb:scale")
        if scale in ("0", "1"):
            return Difficulty.EASY
        if scale in ("2", "3"):
            return Difficulty.MODERATE
        if scale in ("4", "5"):
            return Difficulty.HARD
        if scale and int(scale) > 5:
            return Difficulty.EXPERT
    if activity == Activity.CLIMBING:
        grade = tags.get("difficulty")
        if grade:
            if grade in ("3", "4", "5.0", "5.1", "5.2", "5.3", "5.4", "5.5", "5.6"):
                return Difficulty.EASY
            if grade in ("5.7", "5.8", "5.9", "5.10"):
                return Difficulty.MODERATE
            if grade in ("5.11", "5.12", "5.13"):
                return Difficulty.HARD
            return Difficulty.EXPERT
    return None


def _difficulty_value(tags: dict, activity: Activity) -> str | None:
    difficulty = derive_difficulty(tags, activity)
    return difficulty.value if difficulty else None


def _element_entries(elements: list[dict], activity: Activity, place_type: PlaceType) -> list[dict]:
    rows = []
    for el in elements:
        tags = el.get("tags", {})
        name = tags.get("name")
        if not name:
            continue
        ext_ref = f"{el['type'][0]}/{el['id']}"
        wkt = _to_wkt(el)
        if wkt is None:
            continue
        rows.append(
            {
                "slug": make_slug(name),
                "name": name,
                "activity": activity.value,
                "place_type": place_type.value,
                "difficulty": _difficulty_value(tags, activity),
                "distance_m": None,
                "elevation_gain_m": None,
                "duration_min": None,
                "description": tags.get("description") or tags.get("website") or None,
                "access_info": None,
                "geometry_wkt": wkt,
                "address": tags.get("addr:full") or None,
                "city": tags.get("addr:city") or None,
                "state": tags.get("addr:state") or None,
                "country": tags.get("addr:country") or None,
                "region": None,
                "source": DataSource.OSM.value,
                "external_ref": ext_ref,
                "verified": False,
                "photo_urls": [],
            }
        )
    return rows


async def fetch_region(client: httpx.AsyncClient, bbox: str) -> list[dict]:
    headers = {"User-Agent": "GetLost-seed/0.1"}
    min_lon, min_lat, max_lon, max_lat = (float(v) for v in bbox.split(","))
    obbox = f"{min_lat},{min_lon},{max_lat},{max_lon}"
    queries = [
        (HIKING_QUERY.format(bbox=obbox), Activity.HIKING, PlaceType.TRAIL),
        (MTB_QUERY.format(bbox=obbox), Activity.MOUNTAIN_BIKING, PlaceType.TRAIL),
        (CLIMBING_QUERY.format(bbox=obbox), Activity.CLIMBING, PlaceType.CRAG),
    ]
    all_rows: list[dict] = []
    for query, activity, place_type in queries:
        resp = None
        for attempt in range(6):
            for url in OVERPASS_URLS:
                resp = await client.post(url, data={"data": query}, headers=headers)
                if resp.status_code == 200:
                    break
                print(f"  {activity.value}: {url.split('/')[2]} -> {resp.status_code}")
            if resp.status_code == 200:
                break
            print(f"  {activity.value}: all mirrors failed, retrying in {60 * (attempt + 1)}s...")
            await asyncio.sleep(60 * (attempt + 1))
        resp.raise_for_status()
        elements = resp.json().get("elements", [])
        rows = _element_entries(elements, activity, place_type)
        all_rows.extend(rows)
        print(f"  {activity.value}: {len(elements)} elements -> {len(rows)} rows")
        await asyncio.sleep(5)
    return all_rows


async def upsert_rows(rows: list[dict]) -> int:
    inserted = 0
    async with SessionLocal() as session:
        for row in rows:
            geometry_wkt = row.pop("geometry_wkt")
            values = {
                **row,
                "geometry": text(f"ST_GeomFromText('{geometry_wkt}', 4326)"),
                "centroid": text(f"ST_Centroid(ST_GeomFromText('{geometry_wkt}', 4326))"),
            }
            stmt = pg_insert(Place).values(**values)
            stmt = stmt.on_conflict_do_nothing(index_elements=["slug"])
            result = await session.execute(stmt)
            inserted += result.rowcount or 0
        await session.commit()
    return inserted


async def run(bbox: str, region: str | None) -> None:
    async with engine.begin() as conn:
        await conn.execute(text("SELECT 1"))
    async with httpx.AsyncClient(timeout=120) as client:
        print(f"Fetching Overpass for bbox {bbox} ...")
        rows = await fetch_region(client, bbox)

    deduped: dict[str, dict] = {}
    for row in rows:
        deduped.setdefault(row["external_ref"], row)
    rows = list(deduped.values())

    slug_counts: dict[str, int] = {}
    for row in rows:
        slug = row["slug"]
        slug_counts[slug] = slug_counts.get(slug, 0) + 1
        if slug_counts[slug] > 1:
            row["slug"] = f"{slug}-{slug_counts[slug]}"

    inserted = await upsert_rows(rows)
    print(
        f"Done: {len(rows)} normalized, {inserted} inserted, {len(rows) - inserted} already present"
    )
    print(f"Last run: {datetime.now(UTC).isoformat()} region={region or 'unknown'} bbox={bbox}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed places from Overpass for a bbox")
    parser.add_argument("--bbox", required=True, help="min_lon,min_lat,max_lon,max_lat")
    parser.add_argument(
        "--region", default=None, help="human-readable region name (e.g. 'Colorado')"
    )
    args = parser.parse_args()
    asyncio.run(run(args.bbox, args.region))


if __name__ == "__main__":
    main()
