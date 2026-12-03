# GetLost

Discover and save hiking trails, climbing routes/gyms, and mountain biking trails.

- Web: React + TypeScript with Vite (frontend/)
- API: FastAPI + Postgres/PostGIS (backend/)
- Original MVP plan: [PLAN.md](PLAN.md)

## Local development

Requires Docker (for PostGIS) or an existing Postgres with PostGIS.

```sh
# Full stack (PostGIS + backend + frontend)
make up

# Or without Docker:
cd backend
python3 -m venv .venv && .venv/bin/pip install -e ".[dev]"
cp .env.example .env            # fill DATABASE_URL
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload --port 8100

cd ../frontend
npm ci
npm run dev
```

Open http://localhost:3100. See the [frontend README](frontend/README.md) for API configuration and static deployment.

Seed a region (Colorado by default):

```sh
make seed                          # default CO bbox
cd backend && .venv/bin/python -m seed --bbox "min_lon,min_lat,max_lon,max_lat" --region "Name"
```

## Testing & lint

```sh
make test    # backend pytest + frontend lint/typecheck
make lint
```

## API

Docs at http://localhost:8100/docs. Key endpoints:

- `GET /api/v1/places` — geo search (activity, difficulty, q, bbox, near + distance, sort, pagination)
- `GET /api/v1/places/{slug}` — detail incl. climbing routes
- `POST /api/v1/auth/register|login|logout` — email+password sessions (httpOnly JWT cookie)
- `GET /api/v1/auth/oauth/{google|github}` — OAuth login
- `GET/POST/DELETE /api/v1/me/favorites` — saved places (named lists)
- `GET /api/v1/health` / `GET /api/v1/health/ready`

## Data sources

- OpenStreetMap via Overpass (ODbL) — hiking/MTB routes, climbing crags and gyms
- OpenBeta (CC BY) — climbing routes (planned)
