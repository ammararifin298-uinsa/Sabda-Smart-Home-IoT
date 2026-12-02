# Backend Microservices SABDA (`services/`)

Folder ini berisi layanan backend berbasis **Node.js + TypeScript** yang terhubung ke **PostgreSQL 16** melalui Docker Compose.

## Layanan Aktif (Berjalan di Produksi)
| Service | Port | Tanggung Jawab |
| --- | --- | --- |
| `gateway` | `4000` | API Gateway, CORS, request logging, dan agregasi `/api/health` |
| `telemetry-service` | `4001` | Menerima telemetri DHT22 dan status 3 LED dari ESP32 V1 serta deteksi otomatis perintah suara Xiaozhi |
| `relay-command-service` | `4002` | Antrean perintah kontrol 3 lampu LED GPIO, deduplikasi ACK, dan pencatatan sumber perintah |
| `device-service` | `4003` | Manajemen perangkat IoT, autentikasi `X-Device-Token`, dan autentikasi akun keluarga RBAC (`PostgreSQL`) |
| `activity-service` | `4004` | Pencatatan dan riwayat log aktivitas sistem |

## Layanan dalam Tahap Pengembangan
| Service | Status | Keterangan |
| --- | --- | --- |
| `auth-service` | **Dalam Pengembangan** | Pemisahan layanan autentikasi mandiri (saat ini autentikasi PostgreSQL + RBAC sudah berjalan aktif di `device-service` dan API Route Next.js) |
| `assistant-service` | **Dalam Pengembangan** | Chat langsung dan input suara dua arah dari web ke Xiaozhi AI (saat ini riwayat perintah suara perangkat fisik sudah otomatis tercatat) |
| `realtime-service` | **Dalam Pengembangan** | Push WebSocket/SSE ke browser (saat ini dashboard memakai polling cepat ke gateway) |
| `notification-service` | **Dalam Pengembangan** | Pengiriman notifikasi eksternal (push/email/Telegram) untuk anomali sensor dan koneksi |
