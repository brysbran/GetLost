from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hash_roundtrip():
    h = hash_password("hunter2-secure")
    assert h != "hunter2-secure"
    assert verify_password("hunter2-secure", h)
    assert not verify_password("wrong", h)


def test_jwt_roundtrip():
    token = create_access_token(42)
    assert decode_access_token(token) == 42
    assert decode_access_token("garbage") is None
