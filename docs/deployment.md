# Panduan Deployment

## Rekomendasi arsitektur

- **Frontend Next.js:** Vercel.
- **Backend FastAPI:** Render atau Railway.
- **Database dan bucket opsional:** Supabase.

## Batasan penting: kamera Android di jaringan lokal

Backend yang dipasang di Render/Railway **tidak dapat membuka alamat privat** seperti `192.168.x.x` milik HP Anda. Alamat tersebut hanya tersedia di Wi-Fi lokal. Ini bukan kesalahan aplikasi.

Untuk penggunaan kamera HP realtime, pilihan paling praktis adalah:

1. Jalankan **backend FastAPI di komputer lokal** yang satu jaringan dengan HP, lalu frontend boleh tetap lokal atau disajikan dari Vercel.
2. Jika backend harus di cloud, gunakan tunnel aman dari jaringan lokal (misalnya Cloudflare Tunnel) dan lindungi aksesnya. Jangan memublikasikan stream kamera tanpa autentikasi.
3. Untuk demo cloud penuh, gunakan fitur **unggah video**; backend cloud dapat memproses file unggahan tersebut.

## Deploy backend ke Render

1. Push proyek ke repositori Git privat/publik tanpa file `.env`.
2. Buat **Web Service** baru di Render dan pilih repositori.
3. Atur:

   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Runtime: Python 3.11

4. Tambahkan environment variables:

```env
SUPABASE_URL=https://nama-proyek.supabase.co
SUPABASE_SERVICE_ROLE_KEY=service_role_key_anda
YOLO_MODEL_PATH=yolov8n.pt
CORS_ORIGINS=https://nama-aplikasi.vercel.app
DETECTION_SAVE_INTERVAL_SECONDS=3
MAX_UPLOAD_SIZE_MB=250
```

5. Buka `https://domain-backend/health` untuk memeriksa layanan.

Catatan: paket YOLO/PyTorch cukup besar. Pilih paket/instance dengan RAM memadai; minimal 2 GB lebih nyaman untuk demo CPU. Penyedia dapat memiliki batas waktu request stream—untuk produksi skala besar, gunakan worker terpisah dan reverse proxy yang mendukung long-lived connections.

## Deploy frontend ke Vercel

1. Impor repositori ke Vercel.
2. Set **Root Directory** ke `frontend`.
3. Tambahkan environment variables berikut:

```env
NEXT_PUBLIC_API_URL=https://domain-backend-anda
NEXT_PUBLIC_SUPABASE_URL=https://nama-proyek.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=anon_key_anda
```

4. Deploy. Pastikan `NEXT_PUBLIC_API_URL` tidak memiliki garis miring `/` di akhir.
5. Perbarui `CORS_ORIGINS` backend agar memuat domain Vercel yang benar, kemudian redeploy backend.

## Checklist produksi

- Gunakan HTTPS pada frontend, backend, dan endpoint kamera yang dipublikasikan.
- Simpan `SUPABASE_SERVICE_ROLE_KEY` hanya di secret manager provider backend.
- Tambahkan autentikasi pengguna dan otorisasi admin sebelum aplikasi dibuka ke publik.
- Batasi URL/IP stream yang boleh dibaca backend agar fitur URL kamera tidak disalahgunakan sebagai proxy internal.
- Atur retensi/pembersihan file pada direktori `backend/uploads` untuk video pengujian.
- Tambahkan observabilitas, rate limit, dan backup database bila volume data meningkat.
