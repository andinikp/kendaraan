-- Skema Supabase untuk Aplikasi Pendeteksi Kendaraan Realtime
-- Jalankan seluruh berkas ini dari Supabase Dashboard > SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.vehicle_detections (
  id uuid primary key default gen_random_uuid(),
  vehicle_type text not null check (vehicle_type in ('Motor', 'Mobil', 'Bus', 'Truk')),
  count integer not null check (count >= 0),
  confidence real not null check (confidence >= 0 and confidence <= 1),
  image_url text null,
  detected_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists vehicle_detections_detected_at_idx
  on public.vehicle_detections (detected_at desc);

create index if not exists vehicle_detections_type_detected_at_idx
  on public.vehicle_detections (vehicle_type, detected_at desc);

-- Semua operasi database dilakukan oleh FastAPI menggunakan SERVICE_ROLE_KEY.
-- RLS tetap aktif sehingga browser anonim tidak dapat membaca/menulis langsung.
alter table public.vehicle_detections enable row level security;

-- Opsional: bucket privat jika pada masa depan screenshot ingin disimpan.
-- Backend MVP tidak mengunggah screenshot secara default, sehingga ini aman dibiarkan kosong.
insert into storage.buckets (id, name, public)
values ('vehicle-captures', 'vehicle-captures', false)
on conflict (id) do nothing;
