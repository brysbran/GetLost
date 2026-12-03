.PHONY: dev up down logs backend frontend seed test lint

dev: up

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

backend:
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8100

frontend:
	cd frontend && npm run dev

seed:
	cd backend && .venv/bin/python -m seed --bbox "$${BBOX:--109.1,36.99,-102.0,41.0}"

test:
	cd backend && .venv/bin/pytest
	cd frontend && npm run lint && npm run typecheck

lint:
	cd backend && .venv/bin/ruff check .
	cd frontend && npm run lint
