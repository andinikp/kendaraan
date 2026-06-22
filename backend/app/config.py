from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Konfigurasi aplikasi yang dibaca dari file .env atau environment deployment."""

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    yolo_model_path: str = "yolov8n.pt"
    camera_default_url: str = ""
    cors_origins: str = "http://localhost:3000"
    detection_save_interval_seconds: int = 3
    max_upload_size_mb: int = 250
    upload_directory: Path = BACKEND_DIR / "uploads"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.upload_directory.mkdir(parents=True, exist_ok=True)
    return settings
