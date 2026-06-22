# Deteksi Kendaraan Realtime

Aplikasi full-stack untuk mendeteksi **Motor**, **Mobil**, **Bus**, dan **Truk** secara realtime dari kamera HP Android. Frontend dibuat dengan Next.js + Tailwind CSS, sedangkan backend memakai FastAPI, OpenCV, YOLOv8n, dan Supabase PostgreSQL.

## Yang tersedia

- Dashboard statistik kendaraan dan riwayat terbaru.
- Deteksi realtime dari URL IP Webcam/DroidCam dengan kotak pembatas, label Indonesia, confidence, dan hitungan frame saat ini.
- Unggah video sebagai sumber pengujian bila kamera Android belum dapat terhubung.
- Riwayat Supabase dengan filter tanggal/jenis, hapus data, dan ekspor CSV.
- Pengaturan URL kamera, resolusi, batas FPS, serta pengujian koneksi.
- API terdokumentasi dan pemisahan service role key dari browser.

## Struktur proyek

```text
.
├── frontend/                 # Next.js, React, Tailwind, Recharts
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── styles/
│   └── public/
├── backend/                  # FastAPI, OpenCV, YOLO, Supabase
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── uploads/
│   ├── main.py
│   └── requirements.txt
├── database/schema.sql       # Skema tabel Supabase
└── docs/                     # Setup, alur, API, pengujian, deployment
```

## Menjalankan secara singkat

1. Buat proyek Supabase, kemudian jalankan [database/schema.sql](database/schema.sql).
2. Ikuti [panduan setup lengkap](docs/setup.md).
3. Jalankan backend pada `http://localhost:8000` dan frontend pada `http://localhost:3000`.
4. Buka halaman **Deteksi Realtime**, masukkan URL stream Android, lalu pilih **Mulai Deteksi**.

## Dokumen

- [Setup lokal dan Supabase](docs/setup.md)
- [Alur kerja sistem](docs/workflow.md)
- [Dokumentasi API](docs/api-documentation.md)
- [Panduan pengujian dan pemecahan masalah](docs/testing.md)
- [Panduan deployment](docs/deployment.md)

## Batasan model MVP

YOLOv8n bawaan menggunakan kelas COCO. Ia dapat mengenali motor, mobil, bus, dan truk, tetapi **pickup**, **bentor**, serta **tosa** belum mempunyai kelas lokal tersendiri. Untuk membedakan kategori tersebut dengan akurat, siapkan dataset berlabel dan latih model YOLO kustom, lalu atur `YOLO_MODEL_PATH` ke file model hasil pelatihan.
