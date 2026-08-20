import pytest
from fastapi.testclient import TestClient

from app.core.db import get_db
from app.main import app


class FakeResult:
    def __init__(self, rows=None, scalar_one=None, first=None):
        self._rows = rows or []
        self._scalar_one = scalar_one
        self._first = first

    def all(self):
        return self._rows

    def scalars(self):
        return self._rows

    def scalar_one(self):
        if self._scalar_one is not None:
            return self._scalar_one
        raise AssertionError("scalar_one not stubbed")

    def first(self):
        return self._first


class FakeSession:
    async def execute(self, stmt):
        text = str(stmt)
        if "count(" in text:
            return FakeResult(scalar_one=0)
        if "limit" in text:
            return FakeResult(rows=[])
        return FakeResult(first=None)

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False


@pytest.fixture(autouse=True)
def override_db():
    app.dependency_overrides[get_db] = lambda: FakeSession()
    yield
    app.dependency_overrides.pop(get_db, None)


client = TestClient(app)


def test_health():
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_places_empty():
    resp = client.get("/api/v1/places")
    assert resp.status_code == 200
    body = resp.json()
    assert body["items"] == []
    assert body["total"] == 0


def test_places_validation():
    resp = client.get("/api/v1/places", params={"limit": 0})
    assert resp.status_code == 422


def test_unknown_place_404():
    resp = client.get("/api/v1/places/nope")
    assert resp.status_code == 404
