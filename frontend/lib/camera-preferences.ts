import type { CameraPreferences } from "./types";

const STORAGE_KEY = "deteksi-kendaraan-camera-preferences";

export const defaultCameraPreferences: CameraPreferences = {
  cameraUrl: "",
  resolution: "640x480",
  fpsLimit: 8
};

export function readCameraPreferences(): CameraPreferences {
  if (typeof window === "undefined") return defaultCameraPreferences;
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...defaultCameraPreferences, ...saved };
  } catch {
    return defaultCameraPreferences;
  }
}

export function saveCameraPreferences(preferences: CameraPreferences): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}
