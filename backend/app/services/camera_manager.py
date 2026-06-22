import logging
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

import cv2

from app.config import Settings
from app.services.detector import VehicleDetector
from app.services.supabase_service import SupabaseService
from app.utils.mjpeg import MjpegCapture
from app.utils.video import blank_frame, parse_resolution, safe_source_name

logger = logging.getLogger(__name__)

EMPTY_COUNTS = {"Motor": 0, "Mobil": 0, "Bus": 0, "Truk": 0}


class CameraManager:
    """Mengelola satu sesi video aktif dan menyiapkan frame MJPEG untuk banyak klien frontend."""

    def __init__(self, detector: VehicleDetector, database: SupabaseService, settings: Settings) -> None:
        self.detector = detector
        self.database = database
        self.settings = settings
        self._lock = threading.RLock()
        self._thread: threading.Thread | None = None
        self._stop_event = threading.Event()
        self._session_id = 0
        self._is_running = False
        self._source_name: str | None = None
        self._message = "Belum ada deteksi yang berjalan."
        self._fps_limit = 8
        self._resolution = "640x480"
        self._counts = EMPTY_COUNTS.copy()
        self._last_frame_at: datetime | None = None
        self._latest_jpeg = blank_frame("Menunggu sumber video...")

    def start(self, source: str | Path, resolution: str, fps_limit: int) -> dict:
        self.stop(join_timeout=3)
        stop_event = threading.Event()
        with self._lock:
            self._session_id += 1
            session_id = self._session_id
            self._stop_event = stop_event
            self._is_running = True
            self._source_name = safe_source_name(source)
            self._message = "Menyambungkan ke sumber video..."
            self._resolution = resolution
            self._fps_limit = fps_limit
            self._counts = EMPTY_COUNTS.copy()
            self._last_frame_at = None
            self._latest_jpeg = blank_frame("Menyambungkan ke kamera...")
            self._thread = threading.Thread(
                target=self._run,
                args=(str(source), resolution, fps_limit, stop_event, session_id),
                name="vehicle-detection-worker",
                daemon=True,
            )
            self._thread.start()
        return self.status()

    def stop(self, join_timeout: float = 5) -> dict:
        with self._lock:
            thread = self._thread
            was_running = self._is_running
            self._stop_event.set()
            self._is_running = False
            if was_running:
                self._message = "Deteksi dihentikan oleh pengguna."
        if thread and thread.is_alive() and thread is not threading.current_thread():
            thread.join(timeout=join_timeout)
        return self.status()

    def status(self) -> dict:
        with self._lock:
            counts = self._counts.copy()
            return {
                "is_running": self._is_running,
                "source_name": self._source_name,
                "message": self._message,
                "fps": self._fps_limit,
                "resolution": self._resolution,
                "counts": counts,
                "total": sum(counts.values()),
                "last_frame_at": self._last_frame_at,
            }

    def latest_jpeg(self) -> bytes:
        with self._lock:
            return self._latest_jpeg

    def _is_current_session(self, session_id: int) -> bool:
        with self._lock:
            return session_id == self._session_id

    def _set_state(self, session_id: int, **changes: object) -> None:
        with self._lock:
            if session_id != self._session_id:
                return
            for key, value in changes.items():
                setattr(self, key, value)

    def _run(self, source: str, resolution: str, fps_limit: int, stop_event: threading.Event, session_id: int) -> None:
        target_width, target_height = parse_resolution(resolution)
        frame_interval = 1 / max(fps_limit, 1)
        last_saved_at = 0.0
        is_network_stream = source.startswith(("http://", "https://", "rtsp://"))
        capture: cv2.VideoCapture | MjpegCapture | None = None

        try:
            while not stop_event.is_set() and self._is_current_session(session_id):
                # Stream HP dapat belum siap atau putus saat aplikasi kamera berhenti.
                # VideoCapture perlu dibuat ulang setelah read() gagal agar sesi pulih.
                if capture is None:
                    self._set_state(session_id, _message="Menyambungkan ke kamera Android...")
                    capture = MjpegCapture(source) if source.startswith(("http://", "https://")) else cv2.VideoCapture(source)
                    if isinstance(capture, cv2.VideoCapture) and is_network_stream:
                        capture.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                    if not capture.isOpened():
                        capture.release()
                        capture = None
                        if not is_network_stream:
                            self._set_state(
                                session_id,
                                _is_running=False,
                                _message="Video pengujian tidak dapat dibuka.",
                                _latest_jpeg=blank_frame("Video tidak dapat dibuka"),
                            )
                            return
                        self._set_state(
                            session_id,
                            _message="Kamera belum dapat dijangkau. Memeriksa ulang koneksi...",
                            _latest_jpeg=blank_frame("Menunggu koneksi kamera..."),
                        )
                        stop_event.wait(1)
                        continue
                    self._set_state(session_id, _message="Kamera terhubung. Memuat model YOLO dan memproses video...")

                started_at = time.monotonic()
                success, frame = capture.read()
                if not success or frame is None:
                    if is_network_stream:
                        capture.release()
                        capture = None
                        self._set_state(
                            session_id,
                            _message="Sambungan kamera terputus atau belum mengirim frame. Menghubungkan ulang...",
                            _latest_jpeg=blank_frame("Menunggu frame kamera..."),
                        )
                        stop_event.wait(0.8)
                        continue
                    self._set_state(session_id, _is_running=False, _message="Video pengujian selesai diproses.")
                    return

                frame = cv2.resize(frame, (target_width, target_height), interpolation=cv2.INTER_AREA)
                try:
                    annotated, detections = self.detector.detect_and_annotate(frame)
                except Exception as error:  # Kesalahan model tidak boleh mematikan server web.
                    logger.exception("Inferensi YOLO gagal")
                    self._set_state(
                        session_id,
                        _is_running=False,
                        _message=f"Model YOLO gagal dijalankan: {str(error)[:160]}",
                        _latest_jpeg=blank_frame("Model YOLO gagal dijalankan"),
                    )
                    return

                counts, confidences = self.detector.summarize(detections)
                encoded, jpeg = cv2.imencode(".jpg", annotated, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
                timestamp = datetime.now(timezone.utc)
                if encoded:
                    self._set_state(
                        session_id,
                        _latest_jpeg=jpeg.tobytes(),
                        _counts=counts,
                        _last_frame_at=timestamp,
                        _message="Deteksi berjalan. Kotak pembatas ditampilkan pada kendaraan yang dikenali.",
                    )

                now = time.monotonic()
                if counts and sum(counts.values()) > 0 and now - last_saved_at >= self.settings.detection_save_interval_seconds:
                    self._save_summary(counts, confidences, timestamp)
                    last_saved_at = now

                remaining = frame_interval - (time.monotonic() - started_at)
                if remaining > 0:
                    stop_event.wait(remaining)
        finally:
            if capture is not None:
                capture.release()
            if self._is_current_session(session_id):
                with self._lock:
                    if self._message.startswith("Deteksi berjalan"):
                        self._message = "Deteksi berhenti."
                    self._is_running = False

    def _save_summary(self, counts: dict[str, int], confidences: dict[str, float], detected_at: datetime) -> None:
        for vehicle_type, count in counts.items():
            if count <= 0:
                continue
            try:
                self.database.save_detection(
                    {
                        "vehicle_type": vehicle_type,
                        "count": count,
                        "confidence": confidences.get(vehicle_type, 0),
                        "image_url": None,
                        "detected_at": detected_at.isoformat(),
                    }
                )
            except Exception:
                # Streaming adalah prioritas; kegagalan Supabase cukup dicatat tanpa menghentikan kamera.
                logger.exception("Gagal menyimpan hasil deteksi ke Supabase")
