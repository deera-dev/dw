# Tes dan lint, 27 Desember 2026

**Dipakai:** Biome dengan aturan yang sama dengan maryam-app, Jest dengan `jest-expo` (paket resmi Expo untuk SDK 54), dan React Native Testing Library untuk tes layar.

**Kenapa bukan Vitest seperti Maryam:** Vitest tidak menjalankan komponen React Native.

**Semuanya hanya alat waktu menulis kode.** Tidak ikut masuk ke aplikasi, jadi tidak butuh build baru untuk HP.

**Zona waktu tes:** Asia/Jakarta, diatur di `jest.global-setup.js`, karena beberapa hitungan tanggal salah hanya di zona waktu selain UTC.

**Di GitHub:** setiap PR menjalankan pemeriksaan tipe, Biome, dan tes. Database asli tidak pernah dipanggil.
