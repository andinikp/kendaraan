from pathlib import Path

import cv2
import numpy as np


def parse_resolution(value: str) -> tuple[int, int]:
    width, height = value.lower().split("x", maxsplit=1)
    return int(width), int(height)


def safe_source_name(source: str | Path) -> str:
    source_string = str(source)
    if source_string.startswith(("http://", "https://", "rtsp://")):
        return source_string.split("//", maxsplit=1)[-1][:80]
    return Path(source_string).name[:80]


def blank_frame(message: str = "Menunggu video...") -> bytes:
    """Membuat JPEG fallback agar endpoint MJPEG tetap memberikan gambar yang valid."""
    frame = np.full((480, 854, 3), (15, 23, 42), dtype=np.uint8)
    cv2.putText(frame, message, (55, 230), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (226, 232, 240), 2, cv2.LINE_AA)
    success, jpeg = cv2.imencode(".jpg", frame)
    return jpeg.tobytes() if success else b""
