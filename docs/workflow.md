# Alur Kerja Sistem

## Alur pengguna

1. Pengguna membuka **Dashboard** untuk melihat statistik dan rekaman yang telah masuk ke Supabase.
2. Pada **Pengaturan Kamera**, pengguna menyimpan URL stream HP Android, memilih resolusi dan batas FPS, kemudian menjalankan uji koneksi.
3. Pada **Deteksi Realtime**, pengguna memilih URL kamera atau mengunggah file video untuk pengujian.
4. Frontend memanggil `POST /detection/start` ke FastAPI.
5. Worker backend membuka sumber video dengan OpenCV, mengubah ukuran frame, lalu menjalankan YOLOv8n.
6. Hanya kelas kendaraan yang dipertahankan: `motorcycle → Motor`, `car → Mobil`, `bus → Bus`, dan `truck → Truk`.
7. Backend menggambar bounding box, label Indonesia, dan confidence ke frame. Frame JPEG tersebut dipublikasikan sebagai stream MJPEG melalui `GET /detection/stream`.
8. Frontend menampilkan stream dan melakukan polling `GET /detection/status` untuk memperbarui jumlah kendaraan pada frame terbaru.
9. Setiap interval simpan (default tiga detik), backend menyimpan ringkasan kategori yang terlihat ke tabel `vehicle_detections` di Supabase.
10. Riwayat dapat disaring, dihapus, atau diekspor CSV dari halaman **Riwayat Deteksi**.

## Aliran komponen

```text
Kamera Android / Video File
            │
            ▼
   OpenCV VideoCapture (FastAPI worker)
            │
            ▼
     YOLOv8n + filter kelas kendaraan
       ┌────┴────┐
       ▼         ▼
MJPEG beranotasi  Ringkasan berkala
       │         │
       ▼         ▼
Next.js UI     Supabase PostgreSQL
       │         │
       └──── Dashboard & Riwayat ────┘
```

## Optimasi MVP

- **YOLOv8n** dipilih karena paling ringan di keluarga YOLOv8.
- Frame diproses pada resolusi maksimal yang dipilih pengguna; preset awalnya 640 × 480.
- Batas FPS mencegah CPU/GPU memproses frame tak terbatas.
- Satu worker membagikan frame hasil ke semua klien MJPEG sehingga model tidak dijalankan berulang kali untuk setiap browser.
- Penyimpanan memakai interval, bukan setiap frame, agar Supabase dan dashboard tetap responsif.

## Catatan tentang hitungan

Angka pada halaman realtime adalah jumlah objek pada **frame terakhir**, bukan sistem pelacakan identitas kendaraan. Rekaman database adalah snapshot berkala; karenanya total dashboard merupakan akumulasi snapshot. Untuk menghitung kendaraan unik yang melintasi garis, pengembangan lanjutan sebaiknya menambahkan tracker seperti ByteTrack/DeepSORT dan virtual counting line.
