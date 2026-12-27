# Memasang email bank

Belum terpasang. Semua langkah oleh Denny, urut dari atas. Alasannya di `docs/keputusan/2026-12-27-email-bank.md`.

## 0. Cek email di deera.id dulu
Menyalakan Email Routing mengganti catatan email domainnya. Kalau `deera.id` sudah menerima email di tempat lain, email itu berhenti masuk.
1. Di Cloudflare, buka `deera.id`, **DNS**, **Records**, lalu lihat apakah ada catatan berjenis **MX**.
2. Pastikan tidak ada alamat `@deera.id` yang sedang dipakai siapa pun.
3. Kalau ada salah satunya, berhenti di sini. Jangan hapus catatan yang ada. Alamat DW dipasang di domain lain yang belum dipakai untuk email.

## 1. Database
1. Pindahkan isi `proposals/bank-mail/migrations` ke `supabase/migrations`, lalu jalankan di Supabase, **SQL Editor**.
2. Jalankan `select renew_mail_key();`. Hasilnya cuma muncul sekali, simpan buat langkah 2. Kalau hilang, jalankan lagi.

## 2. Worker
1. Jalankan `pnpm build:bank-mail`. Hasilnya `dist-bank-mail/worker.js`.
2. Di Cloudflare, akun yang memegang `deera.id`, buat Worker baru bernama `dw-bank-mail`, lalu tempel isi file itu dan tekan **Deploy**.
3. Di **Settings**, **Variables and Secrets**, isi:

| Nama | Jenis | Isi |
|---|---|---|
| `SUPABASE_URL` | teks | alamat project DW |
| `SUPABASE_KEY` | teks | kunci publik yang diawali `sb_publishable_` |
| `MAIL_KEY` | rahasia | hasil langkah 1 |
| `CONFIRM_TO` | teks | Gmail Denny |
| `BANKS` | teks | alamat pengirim email transaksi dan nama banknya, huruf kecil semua, contoh `{"transaksi@bank.example":"Bank Contoh"}` |

## 3. Alamat email
1. Di `deera.id`, buka **Email Routing**, tekan **Onboard Domain**. Cloudflare menambahkan catatan DNS untuk menerima email.
2. Tambahkan Gmail Denny di **Destination addresses**, lalu setujui lewat email yang masuk.
3. Buat alamat baru yang susah ditebak, arahkan ke Worker `dw-bank-mail`.

## 4. Gmail, di komputer, untuk Denny lalu Wulan
1. **Settings**, **Forwarding and POP/IMAP**, tambahkan alamat DW. Email persetujuannya sampai di Gmail Denny. Buka tautannya.
2. Jangan nyalakan penerusan untuk semua email.
3. Buat filter: **From** diisi alamat pengirim yang sama dengan `BANKS`, lalu **Forward it to** alamat DW.

## Mematikan
Hapus filter di Gmail. Untuk memutus saat itu juga, jalankan `select renew_mail_key();`, supaya kunci yang dipegang Worker tidak berlaku lagi.
