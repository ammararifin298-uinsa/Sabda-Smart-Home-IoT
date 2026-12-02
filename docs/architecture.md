# Arsitektur SABDA

```
Jalur suara (sudah jalan):
  Pengguna -> SABDA ESP32-S3 -> Cloud Xiaozhi -> (MCP / WebSocket) -> ESP32 V1

Jalur data (rancangan, folder services/):
  ESP32 V1 --POST /api/telemetry (tiap 5 dtk + saat lampu berubah)--> gateway -> telemetry-service
  telemetry-service -> device-service (verifikasi token)
  telemetry-service -> relay-command-service (ack + ambil perintah tertunda)
  telemetry-service / relay-command-service -> activity-service (event)
  Dashboard -> gateway -> POST /api/relay -> relay-command-service (antrean)
  Dashboard polling 5 dtk -> GET /api/telemetry/latest, /history, /api/activity
```

Prinsip:
- ESP32-S3 memakai firmware Xiaozhi bawaan dan TIDAK mengirim telemetri. Sumber data dashboard adalah ESP32 V1.
- Perintah suara dan perintah dashboard sama-sama berakhir di V1, sehingga V1 melaporkan status lampu aktual.
- Timestamp diberikan server (V1 belum memakai NTP).
- Perintah lampu: pending -> acked (atau failed bila >60 dtk tanpa ack). V1 dedup berdasarkan id.
- Penyimpanan saat ini in-memory di tiap service. Ganti dengan database saat backend dikembangkan.

| Service | Port | Status |
|---|---|---|
| gateway | 4000 | skeleton jalan |
| telemetry-service | 4001 | skeleton jalan |
| relay-command-service | 4002 | skeleton jalan |
| device-service | 4003 | skeleton jalan |
| activity-service | 4004 | skeleton jalan |
| auth-service | - | folder saja |
| assistant-service | - | folder saja (abu-abu) |
| realtime-service | - | folder saja (abu-abu) |
| notification-service | - | folder saja (opsional) |
