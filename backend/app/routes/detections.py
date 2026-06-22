from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request

from app.routes.common import get_database

router = APIRouter(tags=["Riwayat Deteksi"])
VehicleType = Literal["Motor", "Mobil", "Bus", "Truk"]


@router.get("/detections")
def list_detections(
    request: Request,
    vehicle_type: VehicleType | None = None,
    start_date: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    end_date: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    limit: int = Query(default=100, ge=1, le=1000),
) -> list[dict]:
    try:
        return get_database(request).get_detections(vehicle_type, start_date, end_date, limit)
    except Exception as error:
        raise HTTPException(status_code=502, detail=f"Gagal mengambil data dari Supabase: {str(error)[:180]}") from error


@router.delete("/detections/{detection_id}")
def delete_detection(detection_id: UUID, request: Request) -> dict[str, bool]:
    try:
        deleted = get_database(request).delete_detection(str(detection_id))
    except Exception as error:
        raise HTTPException(status_code=502, detail=f"Gagal menghapus data dari Supabase: {str(error)[:180]}") from error
    if not deleted:
        raise HTTPException(status_code=404, detail="Data deteksi tidak ditemukan.")
    return {"success": True}
