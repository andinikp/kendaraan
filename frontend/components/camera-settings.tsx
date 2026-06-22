"use client";

import { useEffect, useState } from "react";
import { Camera, CheckCircle2, LoaderCircle, Save, Wifi, WifiOff } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { readCameraPreferences, saveCameraPreferences } from "@/lib/camera-preferences";
import type { CameraPreferences } from "@/lib/types";

type TestResult = { connected: boolean; message: string; width?: number; height?: number; fps?: number };

export function CameraSettings() {
  const [preferences, setPreferences] = useState<CameraPreferences>({ cameraUrl: "", resolution: "640x480", fpsLimit: 8 });
  const [result, setResult] = useState<TestResult | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => setPreferences(readCameraPreferences()), []);
  const update = <Key extends keyof CameraPreferences>(key: Key, value: CameraPreferences[Key]) => setPreferences((previous) => ({ ...previous, [key]: value }));
  const persist = () => { saveCameraPreferences(preferences); setSaved(true); window.setTimeout(() => setSaved(false), 2500); };
  const testConnection = async () => {
    if (!preferences.cameraUrl.trim()) { setResult({ connected: false, message: "Masukkan URL kamera terlebih dahulu." }); return; }
    setIsTesting(true); setResult(null);
    try { setResult(await apiFetch<TestResult>("/camera/test", { method: "POST", body: JSON.stringify({ camera_url: preferences.cameraUrl.trim() }) })); }
    catch (error) { setResult({ connected: false, message: error instanceof Error ? error.message : "Koneksi kamera gagal diuji." }); }
    finally { setIsTesting(false); }
  };

  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"><section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Camera className="h-5 w-5" /></span><div><h2 className="font-bold text-slate-900">Konfigurasi Kamera Android</h2><p className="text-sm text-slate-500">Pengaturan ini disimpan pada browser perangkat Anda.</p></div></div><div className="mt-7 space-y-5"><label className="block text-sm font-semibold text-slate-700">URL Kamera<input type="url" value={preferences.cameraUrl} onChange={(event) => update("cameraUrl", event.target.value)} placeholder="http://192.168.1.10:8080/video" className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-800 focus:border-brand-500 focus:bg-white" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Resolusi Pemrosesan<select value={preferences.resolution} onChange={(event) => update("resolution", event.target.value as CameraPreferences["resolution"])} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal"><option value="640x480">640 × 480 — disarankan</option><option value="854x480">854 × 480</option><option value="1280x720">1280 × 720</option></select></label><label className="text-sm font-semibold text-slate-700">Batas FPS<select value={preferences.fpsLimit} onChange={(event) => update("fpsLimit", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal"><option value={5}>5 FPS — hemat</option><option value={8}>8 FPS — disarankan</option><option value={12}>12 FPS</option><option value={15}>15 FPS — cepat</option></select></label></div><div className="flex flex-wrap gap-3"><button type="button" onClick={() => void testConnection()} disabled={isTesting} className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-3 text-sm font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60">{isTesting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}Uji Koneksi Kamera</button><button type="button" onClick={persist} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 hover:bg-brand-700"><Save className="h-4 w-4" />Simpan Pengaturan</button></div>{saved && <p className="flex items-center gap-2 text-sm font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" />Pengaturan kamera berhasil disimpan.</p>}</div></section><aside className="space-y-5"><article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card"><h2 className="text-lg font-bold text-slate-900">Status Kamera</h2>{result ? <div className={`mt-4 rounded-xl p-4 ${result.connected ? "bg-emerald-50 text-emerald-900" : "bg-brand-50 text-brand-900"}`}><div className="flex items-center gap-2 font-bold">{result.connected ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}{result.connected ? "Kamera terhubung" : "Kamera belum terhubung"}</div><p className="mt-2 text-sm leading-5">{result.message}</p>{result.connected && <p className="mt-3 text-xs font-medium">Stream: {result.width || "?"} × {result.height || "?"} · {result.fps?.toFixed(1) || "?"} FPS</p>}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">Belum ada pengujian. Tekan “Uji Koneksi Kamera” setelah memasukkan URL.</p>}</article><article className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-6 text-blue-950"><strong>Tips koneksi</strong><ul className="mt-2 list-disc space-y-1 pl-5"><li>Pastikan HP dan komputer/server berada pada Wi-Fi yang sama.</li><li>Biarkan aplikasi IP Webcam atau DroidCam tetap aktif.</li><li>Gunakan alamat stream video, bukan halaman pengaturan kamera.</li></ul></article></aside></div>;
}
