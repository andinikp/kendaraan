from .camera import router as camera_router
from .detection import router as detection_router
from .detections import router as detections_router

__all__ = ["camera_router", "detection_router", "detections_router"]
