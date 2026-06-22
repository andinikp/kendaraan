import { AppShell } from "@/components/app-shell";
import { DetectionHistory } from "@/components/detection-history";

export default function HistoryPage() {
  return <AppShell title="Riwayat Deteksi" subtitle="Kelola rekaman hasil deteksi yang tersimpan di database"><DetectionHistory /></AppShell>;
}
