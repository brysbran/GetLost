# GetLost — Implementation Plan

An app to discover and save hiking trails, climbing routes/gyms, and mountain biking trails. Web-first, mobile later.

---

## 1. Product Vision

Users search a map for outdoor activities (hike / climb / bike), explore rich detail pages, and save their favorites. Community contributions and a paid Pro tier come after the MVP proves useful.

### Guiding principles
- **Geo-first data model** — everything is queried by location (PostGIS), not by text search alone.
- **Web first, mobile later** — the Next.js site is responsive enough to be a PWA; a native app (React Native/Expo) will reuse the same FastAPI API.
- **Free tier forever** — discovery stays free; the subscription monetizes power-user features (unlimited lists, offline maps, advanced filters).

---

## 2. Scope

### MVP (v1 website)
- Browse + search + filters (activity, difficulty, distance from location, max length)
- Interactive map view with markers + popups
- Trail detail pages (name, difficulty, length, elevation gain, duration, description, photos, source link)
- User accounts via **email+password AND OAuth social login (Google, GitHub)** + save/favorite trails
- Seed data from public datasets for at least one region

### Explicitly out of MVP
- Ratings & reviews (v1.5)
- User-submitted trails (v1.5, after moderation tooling)
- Payments / subscriptions (v2)
- Email verification + password reset (v1.5, once real email via SES/Resend is wired)
- Native mobile app (v2+; PWA first)

---

## 3. Architecture

```
┌─────────────┐   REST/JSON    ┌──────────────┐    ┌──────────────────┐
│  Next.js    │ ─────────────► │  FastAPI     │ ──►│ Postgres+PostGIS │
│  (React 19) │                │  (async)     │    └──────────────────┘
│  web + PWA  │ ◄───────────── │  + Alembic   │──►│ Redis (later)    │
└─────────────┘                └──────────────┘    └──────────────────┘
      ▲
      │ same API later
┌─────────────┐
│  Expo app   │  (v2+, future)
└─────────────┘
```

### Repo layout
```
getlost/
├── PLAN.md
├── README.md
├── backend/          # FastAPI service
│   ├── app/
│   │   ├── main.py            # app factory, routers
│   │   ├── core/              # config, security, deps
│   │   ├── models/            # SQLAlchemy models
│   │   ├── schemas/           # Pydantic schemas
│   │   ├── api/v1/            # routers: auth, trails, favorites, users
│   │   └── services/          # geocoding, search, seeding logic
│   ├── seed/                  # data import scripts (Overpass, OpenBeta)
│   ├── tests/
│   ├── alembic/
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/         # Next.js app
│   ├── app/                  # App Router pages
│   ├── components/           # Map, TrailCard, Filters, ...
│   ├── lib/                  # api client, auth helpers
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml # postgres+postgis, backend, frontend
```

---

## 4. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| API | FastAPI + Python 3.12, uvicorn | Async, typed (Pydantic v2), auto OpenAPI docs |
| ORM/migrations | SQLAlchemy 2.x (async) + Alembic | Mature, clean PostGIS integration |
| Database | PostgreSQL 16 + PostGIS | Distance/bbox queries, spatial indexes |
| Auth | JWT (httpOnly cookie); email+password **and** OAuth (Google, GitHub) via authlib | Simple, secure, works for API + web + mobile |
| Frontend | Next.js 15 (App Router) + TypeScript | SSR for SEO on detail pages, PWA later |
| Styling/UI | Tailwind CSS + shadcn/ui | Fast, consistent, dark-mode friendly |
| Maps | Leaflet + react-leaflet, OSM tiles (free) | No cost; swap to Mapbox GL later for polish |
| Data fetching | TanStack Query | Caching, optimistic favorites |
| Testing | pytest (backend), Vitest/Playwright (frontend) | |
| Deploy | Vercel (frontend), Railway/DigitalOcean (backend), managed Postgres | Low ops overhead |

---

## 5. Data Model (v1)

```sql
users
  id, email (unique nullable — NULL for OAuth-only accounts), password_hash,
  display_name, avatar_url, tier (free|pro), created_at, is_active

identities                   -- one row per (user, provider)
  id, user_id FK, provider (google|github), provider_user_id, provider_email,
  created_at, UNIQUE(provider, provider_user_id)

places                       -- one table, PostGIS geometry
  id, slug (unique), name, activity (hiking|climbing|mountain_biking),
  place_type (trail|crag|gym),
  difficulty (easy|moderate|hard|expert), distance_m, elevation_gain_m,
  duration_min, description, access_info,
  geometry (LineString|Point via PostGIS), centroid (Point),
  bbox, address, city, state, country, region,
  source (osm|openbeta|user), external_ref, verified (bool),
  photo_urls (jsonb), created_at, updated_at
  -- index: GiST on geometry, btree on activity+difficulty, slug

climbing_routes              -- child of a place (crag/gym)
  id, place_id FK, name, grade (e.g. "5.10a"), grade_system,
  discipline (sport|trad|boulder|toprope), height_m, pitches

favorites                    -- many-to-many users ↔ places
  id, user_id FK, place_id FK, list_name (default 'favorites'),
  created_at, UNIQUE(user_id, place_id, list_name)

-- v1.5+
reviews       (user_id, place_id, rating, body)
photos        (place_id, user_id, url, uploaded_at)
submissions   (user-created places awaiting moderation)
-- v2+
subscriptions (user_id, provider, provider_customer_id, tier, status, renews_at)
```

Design notes:
- One `places` table with PostGIS geometry keeps all map/bbox queries uniform across activity types; climbing routes are a child table so crag pages can list many routes.
- `external_ref` + `source` enables idempotent re-seeding and later re-syncs.
- Favorites support named lists (e.g. "Weekend Trips", "Training") from day one — cheap now, powerful for Pro.

---

## 6. Data Sourcing (Hybrid)

### Phase A — Seed (MVP)
| Source | Data | License |
|---|---|---|
| OpenStreetMap (Overpass API) | hiking routes (`route=hiking`), MTB (`route=mtb`), climbing crags (`leisure=climbing_area`), gyms (`leisure=sports_centre` + climbing tag) | ODbL |
| OpenBeta API | climbing routes w/ grades at major crags (optionally) | CC BY |

Seed scripts (`backend/seed/`):
1. Query Overpass for a bounded region (start with one state, e.g. CO).
2. Normalize → dedupe by `external_ref` → upsert into `places`.
3. Enrich: compute distance/elevation from geometry, derive difficulty from tags.
4. Rerunnable/idempotent; script stores last-run bbox so regions can be added incrementally.

### Phase B — Community (v1.5)
- User submission form (name, activity, geometry drawn on map, difficulty, description).
- Moderation queue: new submissions are `verified=false`, hidden from public until approved.
- Suggested-edit workflow for existing places (later).

---

## 7. API Design (v1)

```
POST   /api/v1/auth/register          {email, password, display_name} → sets cookie
POST   /api/v1/auth/login             {email, password} → sets httpOnly JWT cookie
POST   /api/v1/auth/logout            clears cookie
GET    /api/v1/auth/oauth/{provider}  provider = google|github → 302 to provider
GET    /api/v1/auth/oauth/{provider}/callback  {code, state} → exchange, upsert, set cookie
GET    /api/v1/users/me               (auth)
POST   /api/v1/users/me/password      (auth) {password}  # attach password to OAuth-only acct
GET    /api/v1/users/linked           (auth) list linked identities
DELETE /api/v1/users/linked/{id}      (auth) unlink (refuse if last identity)

GET    /api/v1/places                 filters: activity, difficulty, q, min/max_distance,
                                       near_lat, near_lng, bbox, limit, offset, sort
GET    /api/v1/places/{slug}          detail incl. climbing_routes for crags/gyms
GET    /api/v1/places/{slug}/similar  (later)

GET    /api/v1/me/favorites           (auth) lists
POST   /api/v1/me/favorites           {place_id, list_name}
DELETE /api/v1/me/favorites/{id}

GET    /api/v1/health                 liveness
GET    /api/v1/health/ready           readiness (DB ping)
```

OAuth flow:
- `GET /auth/oauth/{provider}` mints a short-lived `state` (random, stored in signed cookie or signed JWT) and 302-redirects to the provider's authorize URL. `state` + PKCE (public clients) defeat CSRF/authorization-code injection.
- `GET /auth/oauth/{provider}/callback` validates `state`, exchanges the code, fetches the provider's profile (subject id, email, name, avatar), then **upserts** the local user by `identity(provider, subject_id)`. If an account already exists with the same verified email, link the identity instead of creating a duplicate. Sets the same httpOnly JWT cookie as password login.
- An `identities` child table (`user_id, provider, provider_user_id, provider_email, UNIQUE(provider, provider_user_id)`) backs login/linking and stays forward-compatible with more providers.

Search strategy:
- Bbox/distance queries via PostGIS (`ST_DWithin`, GiST index).
- Text search via Postgres `tsvector`/trigram (v1), upgrade to Meilisearch/Typesense later if needed.
- All list responses paginated; geometry stripped from list view (centroid only) for payload size.

---

## 8. Frontend Pages (v1)

| Route | Purpose |
|---|---|
| `/` | Hero + search bar + popular trails |
| `/explore` | Split map + list view, filter sidebar (activity, difficulty, distance), search box |
| `/places/[slug]` | Detail page: gallery, stats, description, map embed, access info, save/favorite button, related trails |
| `/login`, `/register` | Auth pages |
| `/account` | Profile + saved lists/favorites management |
| `/about` | How data is sourced (ODbL credit) |

Key components: `MapView` (Leaflet, markers + popups, clustering at low zoom), `FilterBar`, `TrailCard`, `FavoriteButton`, `SearchBar`.

SEO matters for detail pages → SSR (`fetch` server-side with caching), OpenGraph meta.

---

## 9. Auth Design

Two ways in, one session: **email+password** and **OAuth social login (Google, GitHub)** both mint the same session.

- **Session** — stateless JWT access token in an httpOnly cookie (`samesite=lax`, `secure` in prod, `path=/api`). Access-token lifetime short (e.g. 7d web, refreshable). No separate refresh-token table for MVP; the cookie IS the refresh mechanism.
- **Passwords** — `bcrypt` (or `argon2id` — pick one, default bcrypt for broad support). Validate strength client+server.
- **OAuth** — implemented via `authlib` (`OAuth register / OAuth / OAuthCredential`). Flow: redirect → callback → code exchange → fetch profile → upsert user by identity. See Section 7 for endpoints.
  - `state` is a signed, expiring value (prevents CSRF / auth-code injection); use PKCE where the provider supports it.
  - **Identity linking**: log in with Google, then later "link GitHub" — identities accumulate under one `users` row. Two accounts with the same verified email merge on link.
  - Providers are pluggable; adding one = one config block + one provider entry.
- **Route protection** — FastAPI dependency (`get_current_user`) checks the cookie → validates JWT → loads user. Next.js middleware mirrors this for page-level redirects (reads the same cookie).
- **Email verification & password reset** — deferred to v1.5 (needs real email via SES/Resend). Until then, OAuth-verified emails are treated as trusted.

### OAuth providers
| Provider | Auth URL | Token URL | userinfo | Notes |
|---|---|---|---|---|
| Google | accounts.google.com/o/oauth2/v2/auth | oauth2.googleapis.com/token | open-id connect userinfo | scope: `openid email profile` |
| GitHub | github.com/login/oauth/authorize | github.com/login/oauth/access_token | api.github.com/user | scope: `read:user user:email` (needs a separate email call) |

---

## 10. Monetization Brainstorm (deferred to v2)

Subscription ("GetLost Pro", ~$4–6/mo via Stripe):
- Unlimited saved lists / synced across devices
- Offline maps + GPX export of trails (huge mobile hook)
- Advanced filters: surface type, elevation profile, shuttle routes, winter accessibility
- Route tracking (mobile) with stats history
- Weather & trail-condition alerts
- Ad-free + early access to community submissions
- Crag-grade filter across all disciplines

Free tier remains: browse/search, map, detail pages, favorites on one default list.

Revenue-moats to keep in mind: offline data, saved data portability, and community volume are why users pay — build them as data features, not UI features.

---

## 11. Roadmap

| Phase | Milestone | Deliverable |
|---|---|---|
| 0 | Scaffold | Repo, docker-compose (PostGIS), FastAPI hello, Next.js hello, CI |
| 1 | Data foundation | Models + Alembic, seed scripts (OSM region), place list/detail API |
| 2 | Search | Filters + geo search + pagination, seeded region browsable via API |
| 3 | Web UX | Explore page (map+list), detail pages, search — **MVP core demo** |
| 4 | Accounts | Auth (email+password **and** OAuth Google/GitHub) + identity linking, favorites API + UI (lists) |
| 5 | Polish | Pagination/perf, SEO, PWA shell, deploy to prod (Vercel + Railway) |
| 6 | Community | User submissions + moderation queue |
| 7 | Ratings | Reviews + photos (storage via S3-compatible) |
| 8 | Mobile | Responsive/PWA hardening → Expo app reusing API |
| 9 | Monetize | Stripe subscriptions, Pro gating (offline maps, GPX, unlimited lists) |

Phase 0–4 = v1 MVP. Target: seed data for one region end-to-end before scaling to more.

---

## 12. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| OSM data sparse/inconsistent for climbing gyms | Supplemental seed via OpenBeta; community submissions later |
| Overpass quota on big regions | Bounded bbox queries, caching raw JSON, rate limiting, incremental regions |
| Map tiles cost/limits | Start with free OSM tiles; cache; move to Mapbox only if needed |
| Geo search perf | PostGIS GiST indexes from day one; centroid-only list payloads |
| Scope creep | Frozen MVP scope (Section 2); every later feature gated by "does it help v1 users?" |

---

## 13. Environment & Configuration

Configuration is **12-factor**: all env-driven, no secrets in code, `.env` loaded at boot.

| Concern | Backend | Frontend |
|---|---|---|
| Config layer | `pydantic-settings` (`app/core/config.py`) | `next.config.js` + `process.env.NEXT_PUBLIC_*` |
| Env files | `.env`, `.env.example` (committed) | `.env.local`, `.env.example` (committed) |
| Secrets | `DATABASE_URL`, `JWT_SECRET`, OAuth client id/secret | `NEXT_PUBLIC_API_URL`, OAuth redirect base |
| Modes | `dev` (default) / `prod` | `dev` / `prod` |

Rules:
- `.env` and `.env.local` are **never committed**; only `.env.example` templates are.
- Backend reads config once at startup into a frozen `Settings` object (importable via `from app.core.config import settings`).
- Frontend public vars must be prefixed `NEXT_PUBLIC_` to be exposed to the browser; the API base URL is the only required public var.
- A `health/ready` endpoint (Section 7) reports DB reachability so orchestrators (Docker/Railway) can gate traffic.

---

## 14. Security

- **Passwords:** bcrypt (`passlib[bcrypt]`), never plaintext or reversible.
- **JWT:** HS256 signed with `JWT_SECRET`; `access` token in httpOnly cookie (short TTL) + `refresh` token in httpOnly cookie (long TTL, separate path). Cookie flags: `Secure` (prod), `HttpOnly`, `SameSite=Lax`.
- **OAuth:** `state` (CSRF) + `PKCE` on the authlib flow; provider callbacks validated server-side; no tokens stored client-side.
- **Input validation:** all request bodies via Pydantic schemas (Section 4); never trust client payloads for geo/identity.
- **CORS:** locked to the known frontend origin(s) via settings, not `*` in prod.
- **Rate limiting:** applied to auth + search endpoints (slowapi) to curb abuse and protect Overpass/tile budgets.
- **SQLi/XSS:** SQLAlchemy ORM parameterizes all queries; Next.js escapes by default — no raw string SQL, no `dangerouslySetInnerHTML` without sanitization.
- **Headers:** security headers (CSP, HSTS, X-Content-Type-Options) set at the Next.js layer / reverse proxy in prod.

---

## 15. Observability & Error Handling

- **Structured logging:** `structlog`/`logging` JSON in prod; request-id propagated for correlation.
- **Health:** `GET /health` (liveness) and `GET /health/ready` (DB ping) per Section 7.
- **Errors:** consistent envelope `{ "detail": str, "code": str }` with stable HTTP codes (400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict, 422 validation detail, 429 rate-limited, 500 unexpected). FastAPI exception handlers normalize to this shape.
- **Metrics (later):** request latency/status histograms if a metrics sink is added; not in MVP.

---

## 16. Testing Strategy

| Layer | Tool | Scope |
|---|---|---|
| Backend unit | `pytest` + `pytest-asyncio` | services, config, schemas |
| Backend API | `pytest` + `httpx.AsyncClient` (ASGI) | endpoints incl. auth + search |
| DB integration | `pytest` + PostGIS test container (or shared test DB) | models, geo queries, Alembic upgrade/downgrade |
| Frontend | `vitest` + `@testing-library/react` | components, hooks, map interactions (mocked) |
| E2E (later) | Playwright | Explore → detail → auth → favorites flows |

- Tests run in CI on every push/PR (Section 17).
- A seeded test dataset (small bbox) makes geo tests deterministic.
- Coverage is reported, not gated, in MVP.

---

## 17. CI/CD

**CI (GitHub Actions):** on push/PR —
1. Backend: install deps, run `ruff` (lint) + `pytest` (with a PostGIS service container).
2. Frontend: install deps, run typecheck + lint + build + tests.
3. Fail fast on either.

**CD:**
- Frontend → **Vercel** (auto on merge to `main`).
- Backend → **Railway** (Dockerfile build + deploy), DB as a managed Postgres w/ PostGIS extension.
- Migrations (Alembic) run as a deploy step before the app starts.
- Envs promoted: `dev` → `prod`; secrets injected from platform secret stores, never in the repo.

---

## 18. Local Development

- **Docker Compose** (`docker-compose.yml`) brings up the full stack: `postgis`, `backend` (uvicorn --reload), `frontend` (next dev).
- Without Docker: run PostGIS (or a local Postgres + `CREATE EXTENSION postgis`), then `uvicorn app.main:app --reload` and `npm run dev`.
- `.env.example` files document every required variable; copy to `.env` / `.env.local` and fill.
- Seed: `python -m seed` (Phase 1) loads a chosen OSM region for local browsing.
- `make dev` / `make test` targets (optional Makefile) wrap common commands.
