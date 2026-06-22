from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class CameraTestRequest(BaseModel):
    camera_url: str = Field(min_length=4, max_length=2048)


class CameraTestResponse(BaseModel):
    connected: bool
    message: str
    width: int | None = None
    height: int | None = None
    fps: float | None = None


class DetectionStartRequest(BaseModel):
    source_type: Literal["camera", "file"] = "camera"
    camera_url: str | None = Field(default=None, max_length=2048)
    video_path: str | None = Field(default=None, max_length=255)
    resolution: Literal["640x480", "854x480", "1280x720"] = "640x480"
    fps_limit: int = Field(default=8, ge=1, le=30)

    @field_validator("camera_url")
    @classmethod
    def clean_camera_url(cls, value: str | None) -> str | None:
        return value.strip() if value else value


class DetectionSaveRequest(BaseModel):
    vehicle_type: Literal["Motor", "Mobil", "Bus", "Truk"]
    count: int = Field(ge=0)
    confidence: float = Field(ge=0, le=1)
    image_url: str | None = None
    detected_at: datetime | None = None


class DetectionStatusResponse(BaseModel):
    is_running: bool
    source_name: str | None = None
    message: str
    fps: int
    resolution: str
    counts: dict[str, int]
    total: int
    last_frame_at: datetime | None = None
