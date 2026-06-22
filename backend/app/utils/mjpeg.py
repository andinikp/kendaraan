from __future__ import annotations

from urllib.request import ProxyHandler, build_opener

import cv2
import numpy as np


class MjpegCapture:
    """Pembaca stream MJPEG HTTP yang tidak memakai proxy environment."""

    def __init__(self, url: str, timeout_seconds: float = 10) -> None:
        self._response = None
        self._buffer = bytearray()
        self._opened = False
        try:
            # IP camera berada di LAN; proxy workstation dapat mengarahkan request
            # ke host lain dan membuat OpenCV gagal menerima frame.
            self._response = build_opener(ProxyHandler({})).open(url, timeout=timeout_seconds)
            self._opened = self._response.headers.get_content_type() == "multipart/x-mixed-replace"
        except Exception:
            self.release()

    def isOpened(self) -> bool:
        return self._opened and self._response is not None

    def read(self) -> tuple[bool, np.ndarray | None]:
        if not self.isOpened():
            return False, None

        try:
            while True:
                jpeg_start = self._buffer.find(b"\xff\xd8")
                jpeg_end = self._buffer.find(b"\xff\xd9", jpeg_start + 2)
                if jpeg_start >= 0 and jpeg_end >= 0:
                    jpeg = bytes(self._buffer[jpeg_start : jpeg_end + 2])
                    del self._buffer[: jpeg_end + 2]
                    frame = cv2.imdecode(np.frombuffer(jpeg, dtype=np.uint8), cv2.IMREAD_COLOR)
                    return frame is not None, frame

                chunk = self._response.read(16 * 1024)
                if not chunk:
                    self.release()
                    return False, None
                self._buffer.extend(chunk)
        except Exception:
            self.release()
            return False, None

    def release(self) -> None:
        if self._response is not None:
            try:
                self._response.close()
            except Exception:
                pass
        self._response = None
        self._opened = False
        self._buffer.clear()
