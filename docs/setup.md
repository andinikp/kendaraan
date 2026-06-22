# Panduan Setup Lokal

## 1. Prasyarat

Siapkan komponen berikut.

- Node.js 20 LTS atau lebih baru.
- Python 3.12. Gunakan versi ini untuk environment lokal agar binary dependency OpenCV, NumPy, dan YOLO memakai ABI yang sama.
- Akun dan proyek Supabase.
- HP Android dengan aplikasi **IP Webcam** atau **DroidCam**.
- Komputer dan HP pada jaringan Wi-Fi yang sama jika backend berjalan lokal.

## 2. Konfigurasi Supabase

1. Buat proyek baru di [Supabase](https://supabase.com/dashboard).
2. Buka **SQL Editor**, buat kueri baru, lalu salin isi [../database/schema.sql](../database/schema.sql) dan jalankan.
3. Buka **Project Settings → API**.
4. Salin **Project URL** dan **service_role key**. Jangan pernah memasukkan service role key ke frontend atau repositori Git.

RLS pada tabel tetap aktif. Backend memakai service role key, sehingga browser tidak mengakses tabel secara langsung.

## 3. Menjalankan backend FastAPI

Buka PowerShell pada folder `backend`.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Jika sebelumnya environment dibuat dengan versi Python lain, hapus folder `backend/.venv` lalu jalankan blok perintah di atas lagi. Periksa versi aktif dengan `python --version`; hasilnya harus Python 3.12.

Edit `backend/.env` dan isi nilai berikut.

```env
SUPABASE_URL=https://nama-proyek.supabase.co
SUPABASE_SERVICE_ROLE_KEY=service_role_key_anda
YOLO_MODEL_PATH=yolov8n.pt
CAMERA_DEFAULT_URL=
CORS_ORIGINS=http://localhost:3000
DETECTION_SAVE_INTERVAL_SECONDS=3
MAX_UPLOAD_SIZE_MB=250
```

Jalankan server.

```powershell
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Saat inferensi pertama, Ultralytics dapat mengunduh `yolov8n.pt`. Karena itu internet diperlukan sekali pada proses awal apabila model belum tersedia di komputer.

Periksa endpoint berikut di browser: `http://localhost:8000/health` dan dokumentasi interaktif: `http://localhost:8000/docs`.

## 4. Menjalankan frontend Next.js

Buka terminal PowerShell kedua pada folder `frontend`.

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Isi `frontend/.env.local`.

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://nama-proyek.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=anon_key_anda
```

`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` disediakan untuk pengembangan integrasi browser di masa depan. MVP ini sengaja memakai API FastAPI untuk data supaya kunci layanan Supabase tidak terekspos.

Buka `http://localhost:3000`.

## 5. Menyiapkan kamera HP Android

### IP Webcam

1. Buka IP Webcam pada Android dan pilih **Start server**.
2. Catat alamat yang ditampilkan, misalnya `http://192.168.1.10:8080`.
3. Gunakan URL video `http://192.168.1.10:8080/video` pada aplikasi ini.

### DroidCam

Gunakan URL stream yang diberikan DroidCam. Pastikan URL merupakan endpoint video yang dapat dibuka oleh OpenCV, bukan hanya halaman konfigurasi.

Masuk ke **Pengaturan Kamera** untuk menguji URL sebelum memulai deteksi. Untuk laptop biasa, 640 × 480 dan 8 FPS adalah titik awal yang nyaman.

## Variabel environment

| Variabel | Lokasi | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | frontend | Alamat publik/lokal API FastAPI. |
| `NEXT_PUBLIC_SUPABASE_URL` | frontend | URL proyek Supabase untuk kebutuhan masa depan. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | frontend | Anon key Supabase, bukan service role key. |
| `SUPABASE_URL` | backend | URL proyek Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | backend | Kunci server rahasia untuk menulis/menghapus database. |
| `YOLO_MODEL_PATH` | backend | `yolov8n.pt` atau path model YOLO kustom. |
| `CAMERA_DEFAULT_URL` | backend | URL kamera default opsional. |

## Keamanan dasar

- Jangan commit file `.env` dan `.env.local`.
- API menerima URL HTTP(S)/RTSP karena memang bertugas membaca stream kamera. Jika backend dipublikasikan, lindungi API dengan autentikasi dan/atau daftar IP kamera yang diizinkan.
- Gunakan HTTPS untuk deployment publik.
