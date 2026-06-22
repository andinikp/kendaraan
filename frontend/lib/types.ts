export type VehicleType = "Motor" | "Mobil" | "Bus" | "Truk";

export interface DetectionRecord {
  id: string;
  vehicle_type: VehicleType | string;
  count: number;
  confidence: number;
  image_url: string | null;
  detected_at: string;
  created_at: string;
}

export interface CameraStatus {
  is_running: boolean;
  source_name: string | null;
  message: string;
  fps: number;
  resolution: string;
  counts: Record<VehicleType, number>;
  total: number;
  last_frame_at: string | null;
}

export interface CameraPreferences {
  cameraUrl: string;
  resolution: "640x480" | "854x480" | "1280x720";
  fpsLimit: number;
}
