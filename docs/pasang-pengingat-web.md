# Memasang pengingat versi web

Semua langkah ini sudah dijalankan Denny di Supabase pada 27 Desember 2026. Jangan dijalankan lagi, catatan ini buat yang memasang dari awal. Pengingat aplikasi Android lama tidak ikut berubah.

## Yang ditambahkan
- Tabel `push_settings`: kunci buat kirim kabar. Cuma server yang bisa membukanya, dan aplikasinya cuma bisa membaca kunci publiknya lewat `push_public_key()`.
- Tabel `push_subscriptions`: HP mana yang mau dikabari. Tiap orang cuma bisa membaca, menambah, dan menghapus punyanya sendiri.
- Tabel `push_deliveries`: kabar yang sudah terkirim, supaya tidak bunyi dua kali. Cuma server yang bisa membukanya.
- Edge Function `send-web-push`: jalan tiap 5 menit. Pengingat tepat waktu dikirim di jamnya, ringkasan dikirim jam 07.00 dan 20.00.

## Urutan
1. Jalankan `supabase/migrations/20261227200000_web_push.sql`, lalu `supabase/functions/send-web-push/schedule.sql`, di SQL Editor.
2. Pasang fungsi `send-web-push` dengan `verify_jwt` mati. Fungsinya memeriksa sendiri teks rahasia yang dikirim jadwalnya.

Tidak ada kunci yang perlu dibuat atau disalin. Teks rahasianya dibuat database, dan pasangan kuncinya dibuat fungsi itu sendiri waktu pertama jalan, paling lama 5 menit setelah dipasang. Sebelum kuncinya ada, pilihannya tidak muncul di Pengaturan.

## Di HP
- Android: buka Pengaturan di DW, nyalakan "Kabari di HP ini".
- iPhone butuh iOS 16.4 ke atas. Buka DW di Safari, tekan Bagikan, lalu Tambah ke Layar Utama. Buka DW dari ikonnya, baru nyalakan "Kabari di HP ini".
- Kalau aplikasi Android lama masih terpasang di HP yang sama, pengingatnya bunyi dua kali sampai aplikasi lama dihapus.

## Membatalkan
`select cron.unschedule('send-web-push');`, lalu hapus fungsi `push_public_key()` dan tiga tabelnya. Data lain tidak tersentuh.
