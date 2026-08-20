# Backend — FastAPI

FastAPI service + PostgreSQL/PostGIS. See ../PLAN.md for architecture and roadmap.

Planned structure:

```
backend/
├── app/            # main.py, core/, models/, schemas/, api/v1/, services/
├── seed/           # Overpass/OpenBeta import scripts
├── tests/
├── alembic/        # migrations
├── pyproject.toml
└── Dockerfile
```