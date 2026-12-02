# SABDA (Smart AI-Based Device Assistant)

Backend microservice (Node + TypeScript, penyimpanan in-memory) yang dijalankan dengan Docker Compose, disimpan dalam satu repo,
frontend dibangun terpisah oleh Google Antigravity di `apps/web`.

## Struktur
```
apps/web/                 # kosong, dibuat Antigravity (lihat docs/ANTIGRAVITY_PROMPT.md)
packages/contracts/       # tipe TS bersama + OpenAPI usulan
services/
  gateway/                # skeleton  :4000
  telemetry-service/      # skeleton  :4001
  relay-command-service/  # skeleton  :4002
  device-service/         # skeleton  :4003
  activity-service/       # skeleton  :4004
  auth-service/           # folder saja
  assistant-service/      # folder saja (abu-abu)
  realtime-service/       # folder saja (abu-abu)
  notification-service/   # folder saja (opsional)
firmware/esp32-v1/        # catatan pekerjaan firmware
docs/                     # architecture, open-questions, prompt Antigravity
```

## Menjalankan (Docker)
```bash
cp .env.example .env      # isi DEV_DEVICE_TOKEN dengan token acak
docker compose up --build # semua service + hot reload (via docker-compose.override.yml)
docker compose logs -f telemetry-service   # log satu service
docker compose down       # hentikan
```
- Ubah kode di `services/*/src` atau `packages/contracts/src`: service restart otomatis di dalam kontainer.
- Ubah `package.json` service: jalankan ulang `docker compose up --build`.
- Mode tanpa hot reload (mirip produksi): `docker compose -f docker-compose.yml up --build`.
- Bila hot reload tidak terdeteksi di Windows (bind mount WSL2), jalankan repo dari dalam filesystem WSL, bukan `/mnt/c`.
- Gateway: http://localhost:4000 . Tiap service juga bisa diakses langsung di port 4001-4004.
- `npm install` di host hanya perlu bila ingin typecheck/autocomplete di editor.

## Uji cepat (tanpa perangkat)
```bash
# 1. Simulasi V1 kirim telemetri
curl -X POST localhost:4000/api/telemetry -H 'content-type: application/json' \
  -H 'X-Device-Token: ganti-dengan-token-acak-panjang' \
  -d '{"device_id":"sabda-node-01","rssi":-60,"uptime_s":1234,"event":"periodik",
       "sensor":{"status":"ok","suhu":29.4,"lembap":63},
       "lampu":{"ruang_tamu":true,"kamar":false,"dapur":false}}'

# 2. Dashboard antre perintah
curl -X POST localhost:4000/api/relay -H 'content-type: application/json' \
  -d '{"lampu":"kamar","nyala":true}'

# 3. Telemetri berikutnya membawa perintah; kirim ack dengan id-nya
curl -X POST localhost:4000/api/telemetry -H 'content-type: application/json' \
  -H 'X-Device-Token: ganti-dengan-token-acak-panjang' \
  -d '{"device_id":"sabda-node-01","rssi":-60,"uptime_s":1239,"event":"perubahan",
       "sensor":{"status":"ok","suhu":29.4,"lembap":63},
       "lampu":{"ruang_tamu":true,"kamar":true,"dapur":false},"ack":[1]}'

curl localhost:4000/api/telemetry/latest
curl localhost:4000/api/relay/commands
curl localhost:4000/api/activity
```

## Keamanan
Token MCP Xiaozhi dan password Wi-Fi tidak boleh masuk repo. Backend memakai device token terpisah.
Status data: semua in-memory, hilang saat service restart.
