# Evaluasi Kritis dan Rekomendasi Pengembangan Industri pada Prototipe Rumah Pintar SABDA (Smart AI-Based Device Assistant)

**Nama:** Ammar Arifin  
**NIM:** 09040624081  
**Kelas / Angkatan:** H7A.7 / 2024 (Kelompok 3)  
**Mata Kuliah:** Internet of Things (UAS)  
**Program Studi:** Sistem Informasi, Fakultas Sains dan Teknologi, UIN Sunan Ampel Surabaya  
**Dosen Pengampu:** Muhammad Andik Izzuddin, M.T.  
**Tanggal:** Senin, 07 Desember 2026  

---

**SABDA (Smart AI-Based Device Assistant)** merupakan prototipe rumah pintar berbasis Internet of Things dan asisten suara berbahasa Indonesia yang saya kembangkan bersama Kelompok 3. Sistem ini memadukan **ESP32-S3 (`Xiaozhi-1AD8`)** sebagai asisten suara AI dengan **ESP32 V1** sebagai pengendali tiga lampu LED ruangan (`GPIO 23` Ruang Tamu, `GPIO 4` Kamar, `GPIO 19` Dapur) dan sensor **DHT22** (`GPIO 27`). Seluruh data dikelola melalui tujuh container Docker berisi PostgreSQL 16, API Gateway, dan dashboard web Next.js 16 dengan hak akses RBAC. Meski telah berfungsi baik pada tahap pameran, evaluasi terhadap keterbatasan, potensi kerusakan, dan pengembangannya menuju skala industri tetap sangat diperlukan.

Dari sisi **keterbatasan**, ESP32 memiliki kapasitas komputasi dan memori terbatas sehingga pemrosesan suara AI Bahasa Indonesia belum bisa berjalan *offline* dan sangat bergantung pada internet. Pin GPIO ESP32 V1 yang hanya bertegangan 3,3V dengan arus kecil juga belum mampu mengendalikan lampu rumah 220V AC secara langsung. Selain itu, ESP32 hanya mendukung Wi-Fi 2,4 GHz, komunikasi dari web masih memakai *HTTP polling* tiap lima detik, dan backend *live* saat ini masih berjalan di server lokal laptop melalui *tunneling*.

Keterbatasan tahap prototipe tersebut menimbulkan **potensi kerusakan** yang nyata. Rangkaian terbuka berbasis breadboard dan kabel jumper sangat rentan terhadap korsleting, kabel longgar, debu, maupun kelembapan. Kami mengalaminya langsung ketika korsleting menyebabkan **ESP32-S3 dan sensor DHT22 terbakar** sehingga harus membeli komponen baru, serta jumlah breadboard harus ditambah dari satu menjadi **empat breadboard** agar jalur kabel lebih lega dan aman. Sensor DHT22 juga berisiko mengalami *drift* akurasi, sedangkan penggunaan listrik AC tanpa isolasi berpotensi memicu arus balik (*back-EMF*) yang merusak mikrokontroler.

Untuk pengembangan menuju **skala industri**, saya merekomendasikan empat langkah utama. Pertama, mengganti empat breadboard menjadi **custom PCB** bersolder di dalam *casing* tertutup berstandar IP, lengkap dengan **relay berisolasi *optocoupler* atau SSR**, sekring pengaman, dan sensor presisi seperti **SHT31/SHT40**. Kedua, sesuai saran dosen *Big Data Analytics*, pemrosesan AI dapat memanfaatkan arsitektur ringan yang sudah teruji di industri seperti **AlexNet** pada **Raspberry Pi** atau **seri ESP khusus** berkemampuan AI. Ketiga, memindahkan seluruh backend lokal ke **Cloud 24/7** dengan protokol **MQTTS/WebSocket** agar kendali benar-benar *real-time*. Keempat, menerapkan **OTA Firmware Update**, enkripsi keamanan perangkat, serta notifikasi suhu otomatis.
