# assistant-service
**Status: ABU-ABU (folder disediakan).**

Tanggung jawab (rencana): menyimpan dan menyajikan percakapan AI untuk halaman AI Assistant.

Belum terverifikasi (lihat docs/open-questions.md, pertanyaan 34-36):
- Apakah riwayat percakapan Xiaozhi bisa diambil lewat API atau webhook.
- Panggilan MCP hanya membawa argumen alat, bukan teks percakapan.
- Di log MCP, `agentId` terkirim tetapi `clientId` dan `serialNumber` kosong, jadi identitas perangkat per sesi belum bisa diandalkan.

Alternatif yang mungkin: V1 mencatat tiap panggilan MCP dan mengirimnya sebagai event ke `activity-service`
(kategori `voice`). Itu hanya mencatat aksi, bukan teks percakapan.
Sampai terverifikasi, frontend memakai percakapan contoh berlabel simulasi.
