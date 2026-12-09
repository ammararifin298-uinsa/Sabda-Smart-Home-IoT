# Evaluasi Kritis dan Rekomendasi Pengembangan Industri pada Prototipe Rumah Pintar SABDA (Smart AI-Based Device Assistant)

**Nama:** Ammar Arifin  
**NIM:** 09040624081  
**Kelas / Angkatan:** H7A.7 / 2024 (Kelompok 3)  
**Mata Kuliah:** Internet of Things (UAS)  
**Program Studi:** Sistem Informasi, Fakultas Sains dan Teknologi, UIN Sunan Ampel Surabaya  
**Dosen Pengampu:** Muhammad Andik Izzuddin, M.T.  
**Tanggal:** Senin, 07 Desember 2026  

---

Selama mengerjakan proyek rumah pintar **SABDA (Smart AI-Based Device Assistant)** bersama Kelompok 3, saya belajar bahwa mewujudkan produk IoT tidak berhenti ketika lampu berhasil menyala lewat suara. SABDA menggabungkan **ESP32-S3** sebagai asisten suara Xiaozhi berbahasa Indonesia dengan **ESP32 V1** yang membaca sensor **DHT22** (`GPIO 27`) dan mengendalikan tiga LED ruangan (`GPIO 23`, `4`, `19`), terhubung ke backend Docker PostgreSQL dan dashboard web Next.js 16. Namun, jika dinilai secara kritis untuk penerapan nyata, prototipe ini masih menyimpan sejumlah keterbatasan dan risiko.

**Keterbatasan utama** terletak pada spesifikasi ESP32 dan infrastruktur prototipe. Memori ESP32-S3 terlalu terbatas untuk menjalankan pemrosesan suara AI secara mandiri tanpa internet, sementara pin GPIO 3,3V pada ESP32 V1 belum dapat menggerakkan beban listrik rumah 220V AC. Koneksi Wi-Fi 2,4 GHz juga mudah terganggu saat berpindah hotspot, mekanisme *HTTP polling* lima detik masih menyisakan jeda kendali, dan layanan *live* saat ini masih bergantung pada server lokal laptop melalui Cloudflare Tunnel, belum berjalan mandiri di cloud.

Dari sisi **potensi kerusakan**, pengalaman lapangan membuktikan betapa rentannya rangkaian terbuka. Pada tahap perakitan, insiden korsleting sempat membuat **ESP32-S3 dan sensor DHT22 terbakar** hingga kami terpaksa membeli perangkat pengganti. Rangkaian awal yang hanya memakai satu breadboard pun terlalu padat sehingga akhirnya kami tambah menjadi **empat breadboard** agar lebih rapi dan aman. Selain risiko fisik seperti debu, kelembapan, dan penurunan akurasi DHT22, kendala jaringan seperti pemblokiran firewall port 4000 dan bentrok subnet Docker juga berpotensi memutus sinkronisasi sistem apabila tidak diantisipasi.

Agar SABDA layak masuk ke **dunia industri**, ada beberapa rekomendasi strategis yang perlu ditempuh. Perangkat keras harus ditingkatkan dari breadboard menjadi **custom PCB** dalam *casing* pelindung standar industri, dipadukan dengan **modul relay AC terisolasi (*optocoupler*/SSR)**, proteksi sekring, serta sensor kelas industri seperti **SHT40**. Sejalan dengan masukan dosen *Big Data Analytics*, kecerdasan buatan dapat dikembangkan memakai model efisien seperti **AlexNet** yang dijalankan pada **Raspberry Pi** sebagai *edge server* maupun **seri ESP khusus** pendukung AI. Terakhir, backend lokal perlu dimigrasikan penuh ke **Cloud 24/7** menggunakan protokol **MQTTS** agar respons lebih cepat, disertai fitur **OTA Update** dan enkripsi keamanan agar mudah dirawat dalam skala besar.
