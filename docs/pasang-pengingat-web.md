# Memasang pengingat versi web

Semua langkah ini mengubah Supabase yang dipakai sekarang, jadi baru dijalankan setelah Denny setuju. Pengingat aplikasi Android lama tidak ikut berubah.

## Yang ditambahkan
- Tabel `push_subscriptions`: HP mana yang mau dikabari. Tiap orang cuma bisa membaca, menambah, dan menghapus punyanya sendiri.
- Tabel `push_deliveries`: kabar yang sudah terkirim, supaya tidak bunyi dua kali. Cuma server yang bisa membukanya.
- Edge Function `send-web-push`: jalan tiap 5 menit. Pengingat tepat waktu dikirim di jamnya, ringkasan dikirim jam 07.00 dan 20.00.

## Urutan
1. Pindahkan isi `proposals/web-push` ke `supabase`, lalu jalankan `supabase/migrations/20261227140000_web_push.sql`. Selama masih di `proposals`, tidak ada layanan yang bisa memasangnya sendiri waktu `main` berubah.
2. Buat pasangan kunci sekali saja dengan `pnpm exec web-push generate-vapid-keys`. Kunci privatnya tidak boleh masuk repo atau chat.
3. Isi secret Edge Function: `PUSH_PUBLIC_KEY`, `PUSH_PRIVATE_KEY`, `PUSH_SUBJECT` (alamat web DW, diawali `https://`), dan `PUSH_CRON_SECRET` (teks acak yang panjang).
4. Pasang fungsinya: `supabase functions deploy send-web-push`. `verify_jwt` mati karena fungsinya memeriksa `PUSH_CRON_SECRET` sendiri.
5. Simpan teks acak yang sama di Vault dengan nama `push_cron_secret`, lalu pasang jadwalnya di SQL Editor:

```sql
select cron.schedule(
  'send-web-push',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://ALAMAT_PROJECT.supabase.co/functions/v1/send-web-push',
    headers := jsonb_build_object(
      'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

6. Isi `VITE_PUSH_PUBLIC_KEY` di tempat web-nya dipasang dengan kunci publik tadi, lalu pasang ulang web-nya. Selama ini kosong, pilihannya tidak muncul di Pengaturan.

## Di HP
- Android: buka Pengaturan di DW, nyalakan "Kabari di HP ini".
- iPhone butuh iOS 16.4 ke atas. Buka DW di Safari, tekan Bagikan, lalu Tambah ke Layar Utama. Buka DW dari ikonnya, baru nyalakan "Kabari di HP ini".
- Kalau aplikasi Android lama masih terpasang di HP yang sama, pengingatnya bunyi dua kali sampai aplikasi lama dihapus.

## Membatalkan
`select cron.unschedule('send-web-push');`, lalu hapus dua tabelnya. Data lain tidak tersentuh.
