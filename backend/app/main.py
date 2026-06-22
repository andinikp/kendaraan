import logging
import os
from contextlib import asynccontextmanager

# OpenCV/FFmpeg membaca proxy saat modulnya pertama kali dimuat. Jalankan ini
# sebelum route/service diimpor agar stream kamera LAN tidak dialihkan ke proxy.
for proxy_name in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"):
    os.environ.pop(proxy_name, None)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes import camera_router, detection_router, detections_router
from app.services import CameraManager, SupabaseService, VehicleDetector

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(name)s | %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    database = SupabaseService(settings)
    detector = VehicleDetector(settings.yolo_model_path)
    app.state.database = database
    app.state.camera_manager = CameraManager(detector, database, settings)
    yield
    app.state.camera_manager.stop()


settings = get_settings()
app = FastAPI(
    title="API Deteksi Kendaraan Realtime",
    version="1.0.0",
    description="Backend FastAPI untuk stream kamera Android, YOLO, dan riwayat Supabase.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/health", tags=["Sistem"])
def health_check() -> dict:
    manager = getattr(app.state, "camera_manager", None)
    database = getattr(app.state, "database", None)
    return {
        "status": "ok",
        "service": "vehicle-detection-api",
        "model_loaded": bool(manager and manager.detector.is_loaded),
        "supabase_configured": bool(database and database.is_configured),
    }


app.include_router(camera_router)
app.include_router(detection_router)
app.include_router(detections_router)
