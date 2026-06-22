import { AppShell } from "@/components/app-shell";
import { CameraSettings } from "@/components/camera-settings";

export default function SettingsPage() {
  return <AppShell title="Pengaturan Kamera" subtitle="Simpan dan uji koneksi kamera HP Android"><CameraSettings /></AppShell>;
}
