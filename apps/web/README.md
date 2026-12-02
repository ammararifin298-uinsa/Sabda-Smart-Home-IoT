# Frontend Web SABDA (`apps/web`)

Aplikasi web **Next.js (App Router + TypeScript + Tailwind CSS)** untuk **SABDA (Smart AI-Based Device Assistant)**.

## Halaman Utama
- `/` — Landing page publik SABDA (Hero, Fitur, Cara Kerja, Perangkat, Pengujian, Galeri).
- `/login` — Autentikasi keluarga RBAC berbasis PostgreSQL (`Suami / Admin Rumah` dan `Istri`).
- `/dashboard` — Ringkasan rumah pintar, pratinjau denah 3 ruangan, dan status sensor Live.
- `/dashboard/sensors` — Pemantauan suhu dan kelembapan DHT22 beserta grafik tren.
- `/dashboard/control` — Sakelar 3 lampu LED GPIO (`Ruang Tamu`, `Kamar`, `Dapur`) dan riwayat perintah.
- `/dashboard/assistant` — Riwayat percakapan perintah suara Xiaozhi AI (`ESP32-S3`).
- `/dashboard/history` — Log aktivitas sistem secara kronologis.
- `/dashboard/devices` — Status dan detail perangkat `ESP32-S3` serta `ESP32 V1`.
- `/dashboard/settings` — Profil akun, manajemen akun keluarga RBAC, preferensi, dan notifikasi.

## Menjalankan via Docker (Rekomendasi)
Dari folder root repository:
```bash
docker compose up -d --build web
```
Aplikasi dapat diakses di [http://localhost:3000](http://localhost:3000).
