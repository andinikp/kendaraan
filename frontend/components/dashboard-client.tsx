"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bike, BusFront, Car, CircleAlert, LoaderCircle, RefreshCw, Truck } from "lucide-react";
import { getDetections, formatDateTime, formatNumber } from "@/lib/api";
import type { DetectionRecord, VehicleType } from "@/lib/types";
import { StatCard } from "./stat-card";

const vehicleTypes: VehicleType[] = ["Motor", "Mobil", "Bus", "Truk"];
const colors: Record<VehicleType, string> = { Motor: "#e11d48", Mobil: "#2563eb", Bus: "#d97706", Truk: "#7c3aed" };

function toTotals(records: DetectionRecord[]): Record<VehicleType, number> {
  return records.reduce(
    (result, record) => {
      if (vehicleTypes.includes(record.vehicle_type as VehicleType)) result[record.vehicle_type as VehicleType] += Number(record.count) || 0;
      return result;
    },
    { Motor: 0, Mobil: 0, Bus: 0, Truk: 0 } as Record<VehicleType, number>
  );
}

export function DashboardClient() {
  const [records, setRecords] = useState<DetectionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setRecords(await getDetections({ limit: 200 }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Data dashboard tidak dapat dimuat.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totals = useMemo(() => toTotals(records), [records]);
  const chartData = vehicleTypes.map((name) => ({ name, jumlah: totals[name], fill: colors[name] }));
  const totalVehicles = Object.values(totals).reduce((sum, value) => sum + value, 0);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-rose-500 px-6 py-7 text-white shadow-xl shadow-brand-700/20 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-rose-100">Pusat pemantauan kendaraan</p>
            <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">Pantau kendaraan secara realtime menggunakan kamera HP Android.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-rose-100">Data di bawah berasal dari rekaman deteksi yang tersimpan di Supabase.</p>
          </div>
          <button onClick={() => void loadData()} disabled={isLoading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-brand-700 transition hover:bg-rose-50 disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Perbarui data
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div><strong>Belum dapat memuat data.</strong><br />{error}</div>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Kendaraan" value={formatNumber(totalVehicles)} icon={Car} accent="rose" hint="Akumulasi riwayat tersimpan" />
        <StatCard label="Motor" value={formatNumber(totals.Motor)} icon={Bike} accent="blue" />
        <StatCard label="Mobil" value={formatNumber(totals.Mobil)} icon={Car} accent="emerald" />
        <StatCard label="Bus" value={formatNumber(totals.Bus)} icon={BusFront} accent="amber" />
        <StatCard label="Truk" value={formatNumber(totals.Truk)} icon={Truck} accent="violet" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <article className="min-h-[360px] rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Statistik Kendaraan</h2>
            <p className="mt-1 text-sm text-slate-500">Akumulasi per kategori dari riwayat deteksi.</p>
          </div>
          {isLoading ? <LoadingChart /> : <ResponsiveContainer width="100%" height={275}>
            <BarChart data={chartData} margin={{ top: 8, left: -18, right: 8, bottom: 0 }}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 13 }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <Tooltip cursor={{ fill: "#fff1f2" }} formatter={(value: number) => [formatNumber(value), "Jumlah"]} />
              <Bar dataKey="jumlah" radius={[9, 9, 0, 0]}>{chartData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>}
        </article>

        <article className="min-h-[360px] rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">Komposisi Kendaraan</h2>
          <p className="mt-1 text-sm text-slate-500">Perbandingan data tiap jenis kendaraan.</p>
          {isLoading ? <LoadingChart /> : totalVehicles === 0 ? <EmptyChart /> : <div className="relative mt-2 h-[275px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="jumlah" nameKey="name" innerRadius={65} outerRadius={99} paddingAngle={4}>
                  {chartData.map((item) => <Cell key={item.name} fill={item.fill} />)}
                </Pie>
                <Tooltip formatter={(value: number) => [formatNumber(value), "Jumlah"]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div><p className="text-2xl font-bold text-slate-900">{formatNumber(totalVehicles)}</p><p className="text-xs text-slate-500">kendaraan</p></div>
            </div>
          </div>}
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {chartData.map((item) => <div key={item.name} className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: item.fill }} />{item.name}: <strong>{formatNumber(item.jumlah)}</strong></div>)}
          </div>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
          <div><h2 className="text-lg font-bold text-slate-900">Riwayat Deteksi Terbaru</h2><p className="mt-1 text-sm text-slate-500">10 data terakhir yang disimpan oleh sistem.</p></div>
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">{records.length} rekaman</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold sm:px-6">Jenis</th><th className="px-5 py-3 font-semibold">Jumlah</th><th className="px-5 py-3 font-semibold">Kepercayaan</th><th className="px-5 py-3 font-semibold sm:px-6">Waktu Deteksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {!isLoading && records.slice(0, 10).map((record) => <tr key={record.id} className="text-slate-700"><td className="px-5 py-4 font-semibold text-slate-900 sm:px-6">{record.vehicle_type}</td><td className="px-5 py-4">{formatNumber(record.count)}</td><td className="px-5 py-4">{(record.confidence * 100).toFixed(1)}%</td><td className="px-5 py-4 text-slate-500 sm:px-6">{formatDateTime(record.detected_at)}</td></tr>)}
              {!isLoading && records.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Belum ada riwayat deteksi. Mulai kamera dari halaman Deteksi Realtime.</td></tr>}
              {isLoading && <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-5 w-5 animate-spin text-brand-600" />Memuat data...</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function LoadingChart() { return <div className="grid h-[275px] place-items-center text-sm text-slate-500"><LoaderCircle className="mr-2 inline h-5 w-5 animate-spin text-brand-600" />Memuat statistik...</div>; }
function EmptyChart() { return <div className="grid h-[275px] place-items-center text-center text-sm text-slate-500">Belum ada data untuk ditampilkan.</div>; }
