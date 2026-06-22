import asyncio
import time
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.models.schemas import DetectionSaveRequest, DetectionStartRequest, DetectionStatusResponse
from app.routes.common import get_camera_manager, get_database, require_valid_stream_url
from app.services.camera_manager import CameraManager
from app.services.supabase_service import SupabaseService

router = APIRouter(prefix="/detection", tags=["Deteksi"])
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


def _resolve_uploaded_video(video_path: str, settings: Settings) -> Path:
    # Hanya nama file dari direktori unggahan sendiri yang diperbolehkan.
    safe_name = Path(video_path).name
    candidate = (settings.upload_directory / safe_name).resolve()
    upload_root = settings.upload_directory.resolve()
    if upload_root not in candidate.parents or not candidate.is_file():
        raise HTTPException(status_code=404, detail="File video pengujian tidak ditemukan atau sudah dihapus.")
    return candidate


@router.post("/start", response_model=DetectionStatusResponse)
def start_detection(
    payload: DetectionStartRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> dict:
    manager = get_camera_manager(request)
    if payload.source_type == "camera":
        camera_url = payload.camera_url or settings.camera_default_url
        if not camera_url:
            raise HTTPException(status_code=422, detail="URL kamera belum diisi.")
        source: str | Path = require_valid_stream_url(camera_url)
    else:
        if not payload.video_path:
            raise HTTPException(status_code=422, detail="Pilih video pengujian sebelum memulai deteksi.")
        source = _resolve_uploaded_video(payload.video_path, settings)
    return manager.start(source, payload.resolution, payload.fps_limit)


@router.post("/stop", response_model=DetectionStatusResponse)
def stop_detection(request: Request) -> dict:
    return get_camera_manager(request).stop()


@router.get("/status", response_model=DetectionStatusResponse)
def detection_status(request: Request) -> dict:
    return get_camera_manager(request).status()


@router.get("/stream")
def detection_stream(request: Request) -> StreamingResponse:
    manager = get_camera_manager(request)

    def generate_frames():
        while True:
            frame = manager.latest_jpeg()
            if frame:
                yield b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(frame)).encode() + b"\r\n\r\n" + frame + b"\r\n"
            time.sleep(0.10)

    return StreamingResponse(
        generate_frames(),
        media_type="multipart/x-mixed-replace; boundary=frame",
        headers={"Cache-Control": "no-cache, no-store", "Pragma": "no-cache"},
    )


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> dict[str, str]:
    original_name = file.filename or "video"
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(status_code=422, detail="Format video belum didukung. Gunakan MP4, AVI, MOV, MKV, atau WEBM.")
    stored_name = f"{uuid4().hex}{extension}"
    destination = settings.upload_directory / stored_name
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    written = 0
    try:
        with destination.open("wb") as output:
            while chunk := await file.read(1024 * 1024):
                written += len(chunk)
                if written > max_bytes:
                    output.close()
                    destination.unlink(missing_ok=True)
                    raise HTTPException(status_code=413, detail=f"Ukuran video maksimal {settings.max_upload_size_mb} MB.")
                output.write(chunk)
    finally:
        await file.close()
    return {"video_path": stored_name, "filename": original_name}


@router.post("/save", status_code=status.HTTP_201_CREATED)
def save_detection(
    payload: DetectionSaveRequest,
    request: Request,
) -> dict:
    database = get_database(request)
    try:
        record = database.save_detection(payload.model_dump(mode="json", exclude_none=True))
    except Exception as error:
        raise HTTPException(status_code=502, detail=f"Gagal menyimpan data ke Supabase: {str(error)[:180]}") from error
    if record is None:
        raise HTTPException(status_code=503, detail="Supabase belum dikonfigurasi. Isi variabel environment backend terlebih dahulu.")
    return record
