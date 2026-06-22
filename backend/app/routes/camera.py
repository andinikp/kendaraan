import asyncio

import cv2
from fastapi import APIRouter

from app.models.schemas import CameraTestRequest, CameraTestResponse
from app.routes.common import require_valid_stream_url
from app.utils.mjpeg import MjpegCapture

router = APIRouter(prefix="/camera", tags=["Kamera"])


def _test_capture(camera_url: str) -> CameraTestResponse:
    capture = MjpegCapture(camera_url) if camera_url.startswith(("http://", "https://")) else cv2.VideoCapture(camera_url)
    try:
        if not capture.isOpened():
            return CameraTestResponse(
                connected=False,
                message="Stream tidak dapat dibuka. Pastikan URL, jaringan Wi-Fi, dan aplikasi kamera sudah benar.",
            )
        success, frame = capture.read()
        if not success or frame is None:
            return CameraTestResponse(
                connected=False,
                message="Kamera merespons tetapi belum mengirim frame video. Coba tunggu beberapa detik lalu uji lagi.",
            )
        return CameraTestResponse(
            connected=True,
            message="Koneksi kamera berhasil. Stream video dapat dibaca oleh backend.",
            width=int(frame.shape[1]),
            height=int(frame.shape[0]),
            fps=float(capture.get(cv2.CAP_PROP_FPS) or 0),
        )
    finally:
        capture.release()


@router.post("/test", response_model=CameraTestResponse)
async def test_camera_connection(payload: CameraTestRequest) -> CameraTestResponse:
    camera_url = require_valid_stream_url(payload.camera_url)
    try:
        return await asyncio.wait_for(asyncio.to_thread(_test_capture, camera_url), timeout=12)
    except TimeoutError:
        return CameraTestResponse(
            connected=False,
            message="Waktu pengujian habis. Pastikan kamera HP dan backend berada pada jaringan yang sama.",
        )
