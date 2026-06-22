import type { CameraStatus, DetectionRecord, VehicleType } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

type ApiErrorPayload = { detail?: string; message?: string };

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers
    },
    cache: "no-store"
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
    throw new Error(payload.detail || payload.message || "Permintaan ke server gagal.");
  }

  return response.json() as Promise<T>;
}

export function getStreamUrl(): string {
  return `${API_URL}/detection/stream`;
}

export async function getDetections(filters?: {
  vehicleType?: VehicleType | "";
  startDate?: string;
  endDate?: string;
  limit?: number;
}): Promise<DetectionRecord[]> {
  const query = new URLSearchParams();
  if (filters?.vehicleType) query.set("vehicle_type", filters.vehicleType);
  if (filters?.startDate) query.set("start_date", filters.startDate);
  if (filters?.endDate) query.set("end_date", filters.endDate);
  if (filters?.limit) query.set("limit", String(filters.limit));
  const suffix = query.size ? `?${query.toString()}` : "";
  return apiFetch<DetectionRecord[]>(`/detections${suffix}`);
}

export async function getCameraStatus(): Promise<CameraStatus> {
  return apiFetch<CameraStatus>("/detection/status");
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium"
  }).format(new Date(value));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}
