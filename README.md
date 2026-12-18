# SABDA (Smart AI-Based Device Assistant)

**SABDA** adalah sistem prototipe rumah pintar berbasis **AI Voice Assistant** dan **Internet of Things (IoT)** yang menggabungkan perangkat asisten suara **ESP32-S3 (Xiaozhi AI)**, node IoT **ESP32 V1**, arsitektur **microservices** dengan database **PostgreSQL 16**, serta **Web Dashboard Next.js** yang responsif untuk desktop dan mobile.

Proyek ini dikembangkan untuk memenuhi **Ujian Akhir Semester (UAS)** Mata Kuliah **Internet of Things**, Program Studi **Sistem Informasi**, Fakultas Sains dan Teknologi, **UIN Sunan Ampel Surabaya**.

- **Kelompok:** Kelompok 3
- **Dosen Pengampu:** Muhammad Andik Izzuddin, M.T

---

## Fitur Utama

1. **Kontrol Suara AI (ESP32-S3 Xiaozhi):** Pengguna dapat memberikan perintah suara berbahasa Indonesia (misalnya menyalakan/mematikan lampu ruangan atau menanyakan suhu ruangan) yang diteruskan melalui protokol MCP WebSocket ke ESP32 V1.
2. **Kontrol 3 Lampu LED via GPIO (ESP32 V1):** Pengendalian langsung 3 lampu ruangan (**Ruang Tamu**, **Kamar**, **Dapur**) baik melalui suara maupun tombol sakelar pada dashboard web dengan sinkronisasi status dan konfirmasi ACK.
3. **Pemantauan Sensor DHT22 Real-Time:** Pembacaan suhu (°C) dan kelembapan (%RH) ruangan setiap 5 detik yang tersimpan permanen di PostgreSQL serta divisualisasikan pada grafik tren interaktif.
4. **Deteksi Otomatis Perintah Suara Xiaozhi:** Perubahan status lampu fisik yang berasal dari perintah suara Xiaozhi otomatis tercatat pada riwayat perintah dan riwayat percakapan Asisten AI di dashboard.
5. **Autentikasi PostgreSQL dan RBAC Keluarga:** Sistem login aman menggunakan hash `scrypt` dan sesi cookie terenkripsi (`HttpOnly`) dengan pemisahan peran **Suami (Admin Rumah)** dan **Istri (Anggota Keluarga)**.
6. **Mode Live dan Mode Demo:** Mendukung pembacaan perangkat fisik ESP32 secara langsung (**Live**) serta simulasi interaktif (**Demo**) saat perangkat keras sedang tidak terhubung.

---

## Arsitektur Sistem

```text
[Pengguna] --(Suara)--> [ESP32-S3 SABDA / Xiaozhi AI]
                                |
                         (MCP WebSocket)
                                v
                       [ESP32 V1 IoT Node]
                     (3 LED GPIO + DHT22)
                                |
                   (HTTP POST /api/telemetry & WS /ws/device)
                                v
                   [API Gateway :4000 (Node.js)]
          +------------+------------+------------+
          v            v            v            v
    [Telemetry]  [Relay/Lamp]   [Device/Auth] [Activity]
      (:4001)      (:4002)        (:4003)      (:4004)
          +------------+------------+------------+
                                |
                                v
                       [PostgreSQL 16]
                                ^
                                |
                   [Web Dashboard Next.js :3000]
```

### Pemetaan Hardware ESP32 V1

| Komponen | Pin GPIO | Fungsi |
| --- | --- | --- |
| LED Ruang Tamu | `GPIO 23` | Output Digital (`HIGH` = Menyala) |
| LED Kamar | `GPIO 4` | Output Digital (`HIGH` = Menyala) |
| LED Dapur | `GPIO 19` | Output Digital (`HIGH` = Menyala) |
| Sensor DHT22 | `GPIO 27` | Pembacaan suhu (°C) dan kelembapan (%RH) |

---

## Struktur Repository

```text
sabda/
├── apps/
│   └── web/                        # Frontend Next.js (Landing Page, Login, Dashboard)
├── db/
│   └── init.sql                    # Skema tabel PostgreSQL & seed akun awal
├── docs/
│   ├── architecture.md             # Dokumentasi arsitektur sistem
│   └── esai/                       # Laporan & esai UAS IoT (MD, DOCX, PDF)
├── firmware/
│   └── esp32-v1/
│       ├── README.md               # Panduan pinout, library, dan upload ESP32
│       └── sabda_node/
│           ├── sabda_node.ino      # Kode sumber C++ ESP32 V1 (Arduino IDE)
│           └── secrets.h.example   # Template kredensial Wi-Fi, MCP, dan Device Token
├── packages/
│   └── contracts/                  # Kontrak tipe TypeScript & spesifikasi OpenAPI
├── services/                       # Backend Microservices (Node.js + TypeScript)
│   ├── README.md                   # Ringkasan layanan aktif dan dalam pengembangan
│   ├── gateway/                    # [Aktif] API Gateway (:4000) & agregasi /api/health
│   ├── telemetry-service/          # [Aktif] Penerima telemetri DHT22 & status lampu (:4001)
│   ├── relay-command-service/      # [Aktif] Antrean perintah lampu & log Xiaozhi (:4002)
│   ├── device-service/             # [Aktif] Manajemen perangkat & autentikasi RBAC (:4003)
│   ├── activity-service/           # [Aktif] Pencatatan log aktivitas sistem (:4004)
│   ├── auth-service/               # [Dalam Pengembangan] Pemisahan auth mandiri
│   ├── assistant-service/          # [Dalam Pengembangan] Chat/suara web dua arah
│   ├── realtime-service/           # [Dalam Pengembangan] Push WebSocket/SSE ke browser
│   └── notification-service/       # [Dalam Pengembangan] Notifikasi eksternal
├── docker-compose.yml              # Konfigurasi produksi (7 kontainer)
├── docker-compose.dev.yml          # Konfigurasi pengembangan (hot reload)
└── .env.example                    # Template variabel lingkungan
```

---

## Cara Menjalankan Proyek

### 1. Menjalankan Backend, Database, dan Web Dashboard (Docker Compose)

Pastikan **Docker Desktop** sudah terpasang dan berjalan, lalu jalankan perintah berikut:

```bash
# 1. Salin template environment
cp .env.example .env

# 2. Sesuaikan nilai DEV_DEVICE_TOKEN di file .env (opsional)

# 3. Build dan jalankan seluruh layanan (mode produksi)
docker compose up -d --build
```

Setelah seluruh kontainer berjalan:
- **Web Dashboard:** [http://localhost:3000](http://localhost:3000)
- **API Gateway:** [http://localhost:4000/api/health](http://localhost:4000/api/health)

Untuk mode pengembangan dengan hot reload:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

### 2. Mengunggah Firmware C++ ke ESP32 V1

1. Buka folder `firmware/esp32-v1/sabda_node/` menggunakan **Arduino IDE**.
2. Salin `secrets.h.example` menjadi `secrets.h` di folder yang sama.
3. Isi `WIFI_SSID`, `WIFI_PASS`, `MCP_PATH` (token MCP Xiaozhi), `SERVER_MDNS_HOST` / `FALLBACK_SERVER_IP`, dan `DEVICE_TOKEN` (harus sama dengan `DEV_DEVICE_TOKEN` di `.env`).
4. Pastikan library `WebSockets`, `ArduinoJson`, dan `DHT sensor library` sudah terpasang.
5. Pilih board **ESP32 Dev Module** lalu klik **Upload**.

Detail lengkap tersedia di [firmware/esp32-v1/README.md](firmware/esp32-v1/README.md).

---

## Akun Bawaan (RBAC Keluarga)

Database PostgreSQL otomatis membuat 2 akun bawaan saat inisialisasi pertama:

| Peran | Nama | Email | Password | Hak Akses |
| --- | --- | --- | --- | --- |
| **Suami (Admin Rumah)** | Hendra Wijaya | `ayah@sabda.id` | `ayah123` | Kontrol penuh + kelola akun keluarga |
| **Istri (Anggota Keluarga)** | Nadia Kusuma | `ibu@sabda.id` | `ibu123` | Pemantauan sensor, kontrol lampu, dan riwayat |

---

## Uji Cepat API (Tanpa Perangkat Fisik)

```bash
# 1. Cek kesehatan seluruh microservice
curl http://localhost:4000/api/health

# 2. Simulasi pengiriman telemetri dari ESP32 V1
curl -X POST http://localhost:4000/api/telemetry \
  -H "Content-Type: application/json" \
  -H "X-Device-Token: ganti-dengan-token-acak-panjang" \
  -d '{"device_id":"sabda-node-01","rssi":-58,"uptime_s":1200,"event":"periodik","sensor":{"status":"ok","suhu":28.6,"lembap":54},"lampu":{"ruang_tamu":true,"kamar":false,"dapur":false}}'

# 3. Lihat data telemetri terbaru
curl http://localhost:4000/api/telemetry/latest
```

---

## Keamanan

- File `.env` dan `firmware/esp32-v1/sabda_node/secrets.h` tidak disertakan pada repository (`.gitignore`) agar password Wi-Fi, token MCP Xiaozhi, dan token perangkat tetap aman.
- Autentikasi perangkat keras ke backend menggunakan header `X-Device-Token` terpisah dari token MCP Xiaozhi.
