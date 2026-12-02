# auth-service

**Status: Dalam Pengembangan**

Layanan ini disiapkan untuk pemisahan modul autentikasi dan manajemen pengguna secara mandiri pada tahap pengembangan lanjutan.

**Implementasi Aktif Saat Ini:**
Autentikasi akun keluarga RBAC (**Suami sebagai Admin Rumah** dan **Istri sebagai Anggota Keluarga**) dengan hashing `scrypt` di PostgreSQL serta sesi cookie `HttpOnly` saat ini sudah berjalan aktif melalui `services/device-service` (`/api/auth/*`) dan `apps/web/app/api/auth/*`.
