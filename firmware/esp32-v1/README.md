# Firmware ESP32 V1 IoT Node (`sabda_node.ino`)

Firmware C++ (Arduino IDE) untuk mikrokontroler **ESP32 V1** pada proyek **SABDA (Smart AI-Based Device Assistant)**.

## Fitur Utama
- **Integrasi Suara AI (MCP WebSocket SSL):** Terhubung ke Xiaozhi AI (`ESP32-S3`) dengan dua tool aktif: `set_lampu` dan `baca_suhu`.
- **Kontrol 3 Lampu LED via GPIO:** Mengendalikan lampu Ruang Tamu, Kamar, dan Dapur secara langsung tanpa modul relay.
- **Monitoring Sensor DHT22:** Membaca suhu (°C) dan kelembapan (%RH) ruangan secara periodik (interval aman minimal 2,5 detik).
- **Telemetri & Sinkronisasi Dashboard:** Mengirim HTTP POST ke SABDA Gateway (`/api/telemetry`) tiap 5 detik (dan instan saat terjadi perubahan status lampu) serta mengeksekusi perintah dari dashboard web lengkap dengan deduplikasi ID dan ACK.
- **Auto-Reconnect & Backoff:** Mendukung reconnect Wi-Fi otomatis (mDNS + fallback IP) dan backoff telemetri 30 detik jika server sedang tidak aktif agar perintah suara Xiaozhi tetap berjalan lancar.

## Pemetaan Pin Hardware (ESP32 V1)
| Komponen | Pin GPIO | Keterangan |
| --- | --- | --- |
| LED Ruang Tamu | `GPIO 23` | Output Digital (`HIGH` = ON) |
| LED Kamar | `GPIO 4` | Output Digital (`HIGH` = ON) |
| LED Dapur | `GPIO 19` | Output Digital (`HIGH` = ON) |
| Sensor DHT22 | `GPIO 27` | Data Pin DHT22 |

## Library Arduino yang Diperlukan
1. `WebSockets` by Markus Sattler
2. `ArduinoJson` (v7) by Benoit Blanchon
3. `DHT sensor library` by Adafruit

## Cara Menjalankan
1. Buka folder `firmware/esp32-v1/sabda_node/` di Arduino IDE.
2. Salin `secrets.h.example` menjadi `secrets.h` di folder yang sama.
3. Isi `WIFI_SSID`, `WIFI_PASS`, `MCP_PATH` (token Xiaozhi), `SERVER_MDNS_HOST` / `FALLBACK_SERVER_IP`, dan `DEVICE_TOKEN` (harus sama dengan `DEV_DEVICE_TOKEN` di `.env` backend).
4. Pilih board **ESP32 Dev Module** dan klik **Upload**.

> **Keamanan:** File `secrets.h` sudah masuk `.gitignore` agar password Wi-Fi, token MCP Xiaozhi, dan device token tidak ikut terunggah ke GitHub.
