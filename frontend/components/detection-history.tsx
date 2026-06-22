"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, LoaderCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import { apiFetch, formatDateTime, formatNumber, getDetections } from "@/lib/api";
import type { DetectionRecord, VehicleType } from "@/lib/types";

const types: VehicleType[] = ["Motor", "Mobil", "Bus", "Truk"];

function csvEscape(value: string | number): string { return `"${String(value).replaceAll('"', '""')}"`; }

export function DetectionHistory() {
  const [records, setRecords] = useState<DetectionRecord[]>([]);
  const [vehicleType, setVehicleType] = useState<VehicleType | "">("");
  const [date, setDate] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const selectedDate = date || undefined;
      setRecords(await getDetections({ vehicleType, startDate: selectedDate, endDate: selectedDate, limit: 500 }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Riwayat deteksi tidak dapat dimuat.");
    } finally { setIsLoading(false); }
  }, [date, vehicleType]);

  useEffect(() => { void loadRecords(); }, [loadRecords]);

  const deleteRecord = async (id: string) => {
    if (!window.confirm("Hapus data deteksi ini? Tindakan ini tidak dapat dibatalkan.")) return;
    setDeletingId(id);
    try {
      await apiFetch<{ success: boolean }>(`/detections/${id}`, { method: "DELETE" });
      setRecords((previous) => previous.filter((record) => record.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Data tidak dapat dihapus.");
    } finally { setDeletingId(null); }
  };

  const exportCsv = () => {
    const rows = [
      ["Jenis Kendaraan", "Jumlah", "Kepercayaan", "Waktu Deteksi"],
      ...records.map((record) => [record.vehicle_type, record.count, `${(record.confidence * 100).toFixed(2)}%`, formatDateTime(record.detected_at)])
    ];
    const blob = new Blob(["\uFEFF" + rows.map((row) => row.map(csvEscape).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riwayat-deteksi-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Filter Tanggal<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-700" /></label>
            <label className="text-sm font-semibold text-slate-700">Filter Jenis Kendaraan<select value={vehicleType} onChange={(event) => setVehicleType(event.target.value as VehicleType | "")} className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-700"><option value="">Semua jenis</option>{types.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
          </div>
          <div className="flex flex-wrap gap-3"><button type="button" onClick={() => void loadRecords()} disabled={isLoading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />Terapkan Filter</button><button type="button" onClick={exportCsv} disabled={!records.length} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 hover:bg-brand-700 disabled:opacity-50"><Download className="h-4 w-4" />Ekspor CSV</button></div>
        </div>
      </section>

      {error && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>}

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="text-lg font-bold text-slate-900">Riwayat Deteksi</h2><p className="mt-1 text-sm text-slate-500">Data dapat difilter, dihapus satu per satu, atau diekspor.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{formatNumber(records.length)} data</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold sm:px-6">Jenis Kendaraan</th><th className="px-5 py-3 font-semibold">Jumlah</th><th className="px-5 py-3 font-semibold">Kepercayaan</th><th className="px-5 py-3 font-semibold">Waktu Deteksi</th><th className="px-5 py-3 text-right font-semibold sm:px-6">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">
          {isLoading && <tr><td colSpan={5} className="px-6 py-14 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-5 w-5 animate-spin text-brand-600" />Memuat riwayat...</td></tr>}
          {!isLoading && records.map((record) => <tr key={record.id} className="text-slate-700"><td className="px-5 py-4 font-bold text-slate-900 sm:px-6">{record.vehicle_type}</td><td className="px-5 py-4">{formatNumber(record.count)}</td><td className="px-5 py-4">{(record.confidence * 100).toFixed(1)}%</td><td className="px-5 py-4 text-slate-500">{formatDateTime(record.detected_at)}</td><td className="px-5 py-4 text-right sm:px-6"><button type="button" disabled={deletingId === record.id} onClick={() => void deleteRecord(record.id)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-50">{deletingId === record.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Hapus Data</button></td></tr>)}
          {!isLoading && records.length === 0 && <tr><td colSpan={5} className="px-6 py-14 text-center"><Search className="mx-auto mb-3 h-7 w-7 text-slate-300" /><p className="font-semibold text-slate-700">Tidak ada data yang cocok.</p><p className="mt-1 text-sm text-slate-500">Coba ubah filter atau mulai proses deteksi baru.</p></td></tr>}
        </tbody></table></div>
      </section>
    </div>
  );
}
