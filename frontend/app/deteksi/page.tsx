import { AppShell } from "@/components/app-shell";
import { RealtimeDetection } from "@/components/realtime-detection";

export default function DetectionPage() {
  return <AppShell title="Deteksi Realtime" subtitle="Hubungkan kamera Android dan pantau kendaraan secara langsung"><RealtimeDetection /></AppShell>;
}
