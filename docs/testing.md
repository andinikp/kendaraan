# Panduan Pengujian dan Pemecahan Masalah

## Pengujian cepat aplikasi

1. Pastikan backend berjalan pada port 8000 dan frontend pada port 3000.
2. Buka `http://localhost:8000/health`. Respons harus berisi `"status": "ok"`.
3. Buka `http://localhost:3000/pengaturan`.
4. Masukkan URL kamera Android dan tekan **Uji Koneksi Kamera**.
5. Jika status terhubung, buka halaman **Deteksi Realtime**, tekan **Mulai Deteksi**, lalu tunggu model memuat.
6. Pastikan pratinjau menampilkan bounding box dan kartu hitungan berubah ketika kendaraan terlihat.
7. Tunggu minimal interval simpan (default tiga detik), lalu buka **Riwayat Deteksi** untuk memastikan data masuk.
8. Coba filter tanggal/jenis, ekspor CSV, dan hapus satu rekaman uji.

## Pengujian dengan video file

Cara ini berguna bila HP belum dapat diakses dari komputer.

1. Buka **Deteksi Realtime**.
2. Klik **Unggah video pengujian** dan pilih MP4, AVI, MOV, MKV, atau WEBM maksimal 250 MB.
3. Setelah pesan video siap muncul, klik **Mulai Deteksi**.
4. Video berhenti otomatis saat mencapai frame terakhir. Data yang sudah tersimpan tetap dapat dilihat di riwayat.

## Pengujian API dengan PowerShell

```powershell
Invoke-RestMethod http://localhost:8000/health
```

```powershell
$body = @{ camera_url = "http://192.168.1.10:8080/video" } | ConvertTo-Json
Invoke-RestMethod http://localhost:8000/camera/test -Method Post -ContentType "application/json" -Body $body
```

## Pemeriksaan kualitas kode

Frontend:

```powershell
cd frontend
npm run typecheck
npm run build
```

Backend (setelah virtual environment aktif):

```powershell
cd backend
python -m compileall app main.py
```

## Pemecahan masalah kamera

| Gejala | Kemungkinan penyebab | Solusi praktis |
| --- | --- | --- |
| “Stream tidak dapat dibuka” | URL endpoint salah | Untuk IP Webcam gunakan format `http://IP_HP:8080/video`, bukan alamat halaman utama saja. |
| Uji koneksi habis waktu | HP dan komputer berbeda jaringan atau firewall | Sambungkan ke Wi-Fi yang sama, matikan data seluler sementara, izinkan Python pada Windows Firewall. |
| Pratinjau macet | Stream terlalu besar atau Wi-Fi lemah | Turunkan ke 640 × 480 dan 5–8 FPS. Letakkan HP dekat router. |
| Model gagal dijalankan | Paket/berkas model belum tersedia | Pastikan `pip install -r requirements.txt` berhasil dan koneksi internet ada saat unduhan YOLO pertama. |
| Tidak ada data riwayat | Supabase belum tersambung | Periksa `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, serta pastikan `database/schema.sql` sudah dijalankan. |
| Tidak ada bounding box | Tidak ada kendaraan pada frame atau objek terlalu kecil | Arahkan kamera ke area kendaraan, tingkatkan pencahayaan, dan dekatkan kamera secukupnya. |
| Bentor/tosa salah label | Kelas tidak tersedia pada COCO | Latih model YOLO kustom dengan dataset bentor/tosa berlabel. |

## Catatan performa

- Mulai dari 640 × 480 pada 8 FPS.
- Tutup aplikasi berat lain jika komputer tanpa GPU.
- Untuk GPU NVIDIA, pasang PyTorch versi CUDA yang sesuai sebelum memasang Ultralytics agar inferensi lebih cepat.
- Jangan menyetel FPS lebih tinggi dari kemampuan stream atau mesin; latency biasanya justru bertambah.
