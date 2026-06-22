# Dokumentasi API

Base URL lokal: `http://localhost:8000`. Dokumentasi Swagger tersedia di `/docs` saat backend aktif.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/health` | Status layanan, model, dan konfigurasi Supabase. |
| POST | `/camera/test` | Menguji URL stream kamera Android. |
| POST | `/detection/start` | Memulai worker sumber kamera atau video. |
| POST | `/detection/stop` | Menghentikan worker deteksi aktif. |
| GET | `/detection/stream` | Stream MJPEG dengan bounding box. |
| GET | `/detection/status` | Status dan hitungan frame terkini. |
| POST | `/detection/upload` | Mengunggah file video pengujian. |
| POST | `/detection/save` | Menyimpan satu rekaman secara manual. |
| GET | `/detections` | Membaca riwayat dari Supabase. |
| DELETE | `/detections/{id}` | Menghapus satu riwayat. |

## Uji kamera

`POST /camera/test`

```json
{
  "camera_url": "http://192.168.1.10:8080/video"
}
```

Contoh respons sukses:

```json
{
  "connected": true,
  "message": "Koneksi kamera berhasil. Stream video dapat dibaca oleh backend.",
  "width": 1280,
  "height": 720,
  "fps": 30.0
}
```

## Mulai deteksi kamera

`POST /detection/start`

```json
{
  "source_type": "camera",
  "camera_url": "http://192.168.1.10:8080/video",
  "resolution": "640x480",
  "fps_limit": 8
}
```

Untuk video unggahan, unggah dulu ke `POST /detection/upload` dengan `multipart/form-data`. Respons memberikan `video_path`, lalu kirim:

```json
{
  "source_type": "file",
  "video_path": "token-file-dari-upload.mp4",
  "resolution": "640x480",
  "fps_limit": 8
}
```

## Respons status

`GET /detection/status`

```json
{
  "is_running": true,
  "source_name": "192.168.1.10:8080/video",
  "message": "Deteksi berjalan. Kotak pembatas ditampilkan pada kendaraan yang dikenali.",
  "fps": 8,
  "resolution": "640x480",
  "counts": {"Motor": 2, "Mobil": 3, "Bus": 0, "Truk": 1},
  "total": 6,
  "last_frame_at": "2026-06-19T10:00:00+00:00"
}
```

## Riwayat

`GET /detections?vehicle_type=Mobil&start_date=2026-06-01&end_date=2026-06-19&limit=100`

Parameter opsional:

- `vehicle_type`: `Motor`, `Mobil`, `Bus`, atau `Truk`.
- `start_date` dan `end_date`: format `YYYY-MM-DD`.
- `limit`: 1–1000, bawaan 100.

## Simpan manual

`POST /detection/save`

```json
{
  "vehicle_type": "Mobil",
  "count": 2,
  "confidence": 0.91,
  "image_url": null
}
```

## Hapus data

`DELETE /detections/{uuid}` akan menghasilkan:

```json
{ "success": true }
```

Kesalahan validasi menggunakan respons HTTP `422`; kegagalan koneksi Supabase akan menghasilkan `502` atau `503` dengan pesan Bahasa Indonesia.
