# Rencana uang per pos, 27 Desember 2026

**Permintaan Denny:** "saya mau perencanaan keuangan yang lebih detail termasuk pos2 nya, dan kalau bisa otomatis terinput kalau ada transaksi". Contoh layarnya dijawab "Bikin".

**Yang dipilih**
- Uang dibagi dulu ke pos, baru dipakai. Uang yang belum punya tugas selalu kelihatan di "Belum dibagi".
- Pos memakai kategori yang sudah ada. Tabel `transactions` tidak berubah, jadi aplikasi Android lama tetap jalan.
- Tabel baru hanya bisa dibuka akun yang punya baris di `profiles`, bukan semua yang bisa masuk. Kalau pendaftaran akun masih terbuka dan profil dibuat otomatis, batas ini tidak cukup. Pendaftaran harus mati.

**Database**
- Migrasi pertama di repo ini hanya menambah tabel dan fungsi. Skema lama belum disalin ke `supabase/migrations`, karena database asli belum boleh dibuka dari sini. `supabase/tests/existing-schema.sql` hanya tiruan untuk tes, jangan dijalankan di database. Tipe kolom, aturan akses, dan pemicunya sudah dicocokkan dengan database asli pada 27 Desember 2026.
- Tesnya memakai PGlite 0.3, karena isinya Postgres 17, sama dengan database asli. Versi yang lebih baru memakai Postgres yang lebih baru juga.
- Migrasi dijalankan setelah Denny setuju, sebelum layar Rencana dipakai.
- Perubahan pos belum masuk Riwayat, karena cara pencatatannya di database asli belum bisa dilihat.

**Library:** `@electric-sql/pglite` (Apache 2.0), hanya untuk tes. Isinya Postgres yang jalan di dalam tes, jadi hitungan database bisa dites di setiap PR tanpa server.
