from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application configuration sourced from environment variables or .env files."""

    app_name: str = "Whizer AI Service"
    environment: str = "development"
    api_prefix: str = "/api"
    openapi_url: str = "/openapi.json"
    docs_url: Optional[str] = "/docs"
    redoc_url: Optional[str] = "/redoc"

    backend_base_url: str = "http://localhost:8000"
    expo_public_api_url: Optional[str] = None
    openai_api_key: Optional[str] = None
    flw_secret_key: Optional[str] = None

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()
