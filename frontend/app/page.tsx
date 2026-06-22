import { AppShell } from "@/components/app-shell";
import { DashboardClient } from "@/components/dashboard-client";

export default function DashboardPage() {
  return <AppShell title="Dashboard" subtitle="Ringkasan aktivitas deteksi kendaraan Anda"><DashboardClient /></AppShell>;
}
