"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Bike, BusFront, Camera, Car, CircleAlert, FileVideo, LoaderCircle, Play, Radio, Square, Truck, Upload } from "lucide-react";
import { apiFetch, getCameraStatus, getStreamUrl } from "@/lib/api";
import { readCameraPreferences, saveCameraPreferences } from "@/lib/camera-preferences";
import type { CameraPreferences, CameraStatus, VehicleType } from "@/lib/types";

const emptyCounts: Record<VehicleType, number> = { Motor: 0, Mobil: 0, Bus: 0, Truk: 0 };
const cards = [
  { key: "Motor" as const, icon: Bike, color: "text-blue-600 bg-blue-50" },
  { key: "Mobil" as const, icon: Car, color: "text-emerald-600 bg-emerald-50" },
  { key: "Bus" as const, icon: BusFront, color: "text-amber-600 bg-amber-50" },
  { key: "Truk" as const, icon: Truck, color: "text-violet-600 bg-violet-50" }
];

export function RealtimeDetection() {
  const [preferences, setPreferences] = useState<CameraPreferences>({ cameraUrl: "", resolution: "640x480", fpsLimit: 8 });
  const [status, setStatus] = useState<CameraStatus | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedVideoPath, setUploadedVideoPath] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [streamError, setStreamError] = useState("");
  const [streamKey, setStreamKey] = useState(0);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshStatus = async () => {
    try {
      const currentStatus = await getCameraStatus();
      setStatus(currentStatus);
    } catch {
      // Backend mungkin belum aktif; pesan utama ditampilkan saat pengguna memulai proses.
    }
  };

  useEffect(() => {
    const saved = readCameraPreferences();
    setPreferences(saved);
    void refreshStatus();
    pollingRef.current = setInterval(() => void refreshStatus(), 1000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);

  const updatePreference = <Key extends keyof CameraPreferences>(key: Key, value: CameraPreferences[Key]) => {
    setPreferences((previous) => ({ ...previous, [key]: value }));
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (!file.type.startsWith("video/")) {
      setError("Pilih file video yang valid, misalnya MP4, AVI, atau MOV.");
      return;
    }
    if (file.size > 250 * 1024 * 1024) {
      setError("Ukuran video maksimal 250 MB untuk mode pengujian.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await apiFetch<{ video_path: string; filename: string }>("/detection/upload", { method: "POST", body: formData });
      setUploadedVideoPath(result.video_path);
      setUploadedVideoName(result.filename);
      setMessage("Video pengujian siap digunakan. Tekan Mulai Deteksi.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Video tidak dapat diunggah.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const startDetection = async () => {
    setError("");
    setMessage("");
    setStreamError("");
    const useFile = Boolean(uploadedVideoPath);
    if (!useFile && !preferences.cameraUrl.trim()) {
      setError("Masukkan URL kamera Android atau unggah video pengujian terlebih dahulu.");
      return;
    }

    setIsStarting(true);
    try {
      saveCameraPreferences(preferences);
      await apiFetch<CameraStatus>("/detection/start", {
        method: "POST",
        body: JSON.stringify({
          source_type: useFile ? "file" : "camera",
          camera_url: useFile ? undefined : preferences.cameraUrl.trim(),
          video_path: useFile ? uploadedVideoPath : undefined,
          resolution: preferences.resolution,
          fps_limit: preferences.fpsLimit
        })
      });
      setStreamKey(Date.now());
      setMessage(useFile ? "Deteksi video pengujian telah dimulai." : "Deteksi kamera Android telah dimulai.");
      await refreshStatus();
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "Deteksi tidak dapat dimulai.");
    } finally {
      setIsStarting(false);
    }
  };

  const stopDetection = async () => {
    setError("");
    try {
      const response = await apiFetch<CameraStatus>("/detection/stop", { method: "POST", body: "{}" });
      setStatus(response);
      setMessage("Deteksi dihentikan. Riwayat yang sudah tersimpan tetap aman.");
    } catch (stopError) {
      setError(stopError instanceof Error ? stopError.message : "Deteksi tidak dapat dihentikan.");
    }
  };

  const isRunning = Boolean(status?.is_running);
  const hasPreviewSession = Boolean(status?.source_name);
  const counts = status?.counts || emptyCounts;

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Camera className="h-5 w-5" /></span><div><h2 className="font-bold text-slate-900">Sumber Video</h2><p className="text-xs text-slate-500">Kamera Android atau file pengujian</p></div></div>

          <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="camera-url">URL Kamera</label>
          <input id="camera-url" type="url" value={preferences.cameraUrl} onChange={(event) => updatePreference("cameraUrl", event.target.value)} placeholder="http://192.168.1.10:8080/video" className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white" />
          <p className="mt-2 text-xs leading-5 text-slate-500">Contoh IP Webcam: <code className="rounded bg-slate-100 px-1">http://IP_HP:8080/video</code></p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold text-slate-700">Resolusi<select value={preferences.resolution} onChange={(event) => updatePreference("resolution", event.target.value as CameraPreferences["resolution"])} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal"><option value="640x480">640 × 480</option><option value="854x480">854 × 480</option><option value="1280x720">1280 × 720</option></select></label>
            <label className="text-sm font-semibold text-slate-700">Batas FPS<select value={preferences.fpsLimit} onChange={(event) => updatePreference("fpsLimit", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal"><option value={5}>5 FPS</option><option value={8}>8 FPS</option><option value={12}>12 FPS</option><option value={15}>15 FPS</option></select></label>
          </div>

          <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-slate-200" /><span className="text-xs font-semibold uppercase tracking-wide text-slate-400">atau</span><span className="h-px flex-1 bg-slate-200" /></div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 transition hover:border-brand-400 hover:bg-brand-50">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-brand-600 shadow-sm"><Upload className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-slate-700">{isUploading ? "Mengunggah video..." : "Unggah video pengujian"}</span><span className="block truncate text-xs text-slate-500">{uploadedVideoName || "MP4, AVI, MOV — maks. 250 MB"}</span></span>
            <input type="file" className="sr-only" accept="video/*" onChange={handleUpload} disabled={isUploading || isRunning} />
          </label>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => void startDetection()} disabled={isStarting || isRunning || isUploading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">{isStarting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}Mulai Deteksi</button>
            <button type="button" onClick={() => void stopDetection()} disabled={!isRunning} className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-3 text-sm font-bold text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"><Square className="h-4 w-4 fill-current" />Berhenti Deteksi</button>
          </div>

          {message && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          {error && <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><CircleAlert className="h-5 w-5 shrink-0" />{error}</p>}
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-card">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 text-white"><div className="flex items-center gap-2"><Radio className={`h-4 w-4 ${isRunning ? "animate-pulse text-rose-400" : "text-slate-500"}`} /><h2 className="font-bold">Pratinjau Realtime</h2></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${isRunning ? "bg-emerald-400/15 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{isRunning ? "TERHUBUNG" : "MENUNGGU SUMBER"}</span></div>
          <div className="relative aspect-video bg-[radial-gradient(circle_at_center,_#334155,_#0f172a_68%)]">
            {hasPreviewSession && !streamError ? <img key={streamKey} src={`${getStreamUrl()}?t=${streamKey}`} alt="Video deteksi kendaraan dengan kotak pembatas" onError={() => setStreamError("Pratinjau tidak dapat dimuat dari backend. Pastikan backend masih berjalan dan alamat API benar.")} className="h-full w-full object-contain" /> : <div className="absolute inset-0 grid place-items-center p-8 text-center"><div><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-rose-300"><FileVideo className="h-8 w-8" /></span><h3 className="mt-4 font-bold text-white">{streamError ? "Pratinjau tidak tersedia" : "Video belum dimulai"}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-400">{streamError || "Masukkan URL kamera Android atau unggah video, lalu tekan “Mulai Deteksi”."}</p></div></div>}
            {hasPreviewSession && <div className="absolute inset-x-0 bottom-0 bg-slate-950/75 px-4 py-2 text-center text-xs font-medium text-slate-200">{status?.message || "Menyiapkan pratinjau..."}</div>}
          </div>
          <div className="grid grid-cols-2 border-t border-white/10 bg-slate-900 px-5 py-3 text-xs text-slate-400 sm:grid-cols-3"><span>Resolusi: <strong className="text-slate-200">{status?.resolution || preferences.resolution}</strong></span><span>FPS batas: <strong className="text-slate-200">{status?.fps || preferences.fpsLimit}</strong></span><span className="col-span-2 mt-1 truncate sm:col-span-1 sm:mt-0">Sumber: <strong className="text-slate-200">{status?.source_name || "-"}</strong></span></div>
        </article>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <article className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5 shadow-card"><p className="text-sm font-semibold text-brand-800">Kendaraan Terdeteksi</p><p className="mt-2 text-4xl font-extrabold text-brand-700">{status?.total || 0}</p><p className="mt-1 text-xs text-brand-700/70">Pada frame terbaru</p></article>
        {cards.map(({ key, icon: Icon, color }) => <article key={key} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-600">{key}</p><span className={`grid h-9 w-9 place-items-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></span></div><p className="mt-3 text-3xl font-bold text-slate-900">{counts[key]}</p><p className="mt-1 text-xs text-slate-400">Frame terbaru</p></article>)}
      </section>

      <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 text-sm leading-6 text-blue-950"><strong>Catatan akurasi:</strong> model bawaan mengenali motor, mobil, bus, dan truk. Kategori lokal seperti pickup, bentor, atau tosa memerlukan pelatihan <em>custom dataset</em> agar hasilnya konsisten.</section>
    </div>
  );
}
