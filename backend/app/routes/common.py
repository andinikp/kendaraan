from fastapi import HTTPException, Request, status

from app.services.camera_manager import CameraManager
from app.services.supabase_service import SupabaseService


def get_camera_manager(request: Request) -> CameraManager:
    return request.app.state.camera_manager


def get_database(request: Request) -> SupabaseService:
    return request.app.state.database


def require_valid_stream_url(value: str) -> str:
    """Tolak path lokal; API hanya menerima URL video HTTP(S) atau RTSP."""
    normalized = value.strip()
    if not normalized.startswith(("http://", "https://", "rtsp://")):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="URL kamera harus diawali http://, https://, atau rtsp://.",
        )
    return normalized
