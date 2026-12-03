from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "GetLost API"
    environment: str = "dev"  # dev | prod
    debug: bool = False

    database_url: str = "postgresql+asyncpg://trailfinder:trailfinder@localhost:5432/trailfinder"

    jwt_secret: str = "change-me-in-production"
    jwt_access_ttl_seconds: int = 7 * 24 * 3600  # 7d, cookie is the session
    cookie_name: str = "gl_access"
    cookie_secure: bool = False  # True in prod
    cookie_samesite: str = "lax"
    cookie_path: str = "/api"

    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:3100"]

    oauth_redirect_base: str = "http://localhost:8100"
    frontend_url: str = "http://localhost:3100"

    google_client_id: str | None = None
    google_client_secret: str | None = None
    github_client_id: str | None = None
    github_client_secret: str | None = None

    rate_limit_auth: str = "10/minute"
    rate_limit_search: str = "60/minute"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
