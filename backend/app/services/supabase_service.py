import logging
from datetime import datetime, timezone
from typing import Any

from supabase import Client, create_client

from app.config import Settings

logger = logging.getLogger(__name__)


class SupabaseService:
    """Akses database dipusatkan di backend agar service role key tidak bocor ke browser."""

    table_name = "vehicle_detections"

    def __init__(self, settings: Settings) -> None:
        self._client: Client | None = None
        if settings.supabase_url and settings.supabase_service_role_key:
            self._client = create_client(settings.supabase_url, settings.supabase_service_role_key)
        else:
            logger.warning("Supabase belum dikonfigurasi; deteksi tetap berjalan tetapi riwayat tidak akan tersimpan.")

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    def save_detection(self, payload: dict[str, Any]) -> dict[str, Any] | None:
        if self._client is None:
            return None
        data = {**payload, "detected_at": payload.get("detected_at") or datetime.now(timezone.utc).isoformat()}
        response = self._client.table(self.table_name).insert(data).execute()
        return response.data[0] if response.data else None

    def get_detections(
        self,
        vehicle_type: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        if self._client is None:
            return []
        query = self._client.table(self.table_name).select("*").order("detected_at", desc=True).limit(limit)
        if vehicle_type:
            query = query.eq("vehicle_type", vehicle_type)
        if start_date:
            query = query.gte("detected_at", f"{start_date}T00:00:00+00:00")
        if end_date:
            query = query.lte("detected_at", f"{end_date}T23:59:59.999999+00:00")
        response = query.execute()
        return response.data or []

    def delete_detection(self, detection_id: str) -> bool:
        if self._client is None:
            return False
        response = self._client.table(self.table_name).delete().eq("id", detection_id).execute()
        return bool(response.data)
