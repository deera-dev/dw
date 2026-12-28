# Memasang email bank

Semuanya terpasang 27 Desember 2026. Semua langkah oleh Denny, urut dari atas. Alasannya di `docs/keputusan/2026-12-27-email-bank.md`.

## 0. Cek email di deera.id dulu
Domain cuma bisa punya satu penerima email. Kalau `deera.id` sudah menerima email di tempat lain, Cloudflare menolak menyalakan Email Routing.
1. Di Cloudflare, buka `deera.id`, **DNS**, **Records**, lalu lihat apakah ada catatan berjenis **MX**.
2. Kalau ada, berhenti di sini dan jangan hapus catatannya. Alamat DW dipasang di domain lain yang belum dipakai untuk email.

Menurut Denny (27 Des 2026) tidak ada alamat `@deera.id` yang dipakai.

## 1. Database
1. Jalankan `supabase/migrations/20261227180000_bank_mail.sql`, lalu `supabase/migrations/20261227210000_automatic_bank_mail.sql`, di Supabase, **SQL Editor**.
2. Jalankan `select renew_mail_key();`. Hasilnya cuma muncul sekali dan langsung ditempel di langkah 2. Jangan dikirim ke mana pun. Kalau hilang, jalankan lagi.

## 2. Worker
1. Jalankan `pnpm build:bank-mail`. Hasilnya `dist-bank-mail/worker.js`.
2. Di Cloudflare, akun yang memegang `deera.id`, buka **Workers & Pages**, **Create application**, pilih contoh **Hello world**, beri nama `dw-bank-mail`, lalu **Deploy**.
3. Tekan **Edit code**, hapus isinya, tempel isi file itu, lalu **Deploy**.
4. Di **Settings**, **Variables and Secrets**, tekan **Add**, isi yang di bawah, lalu **Deploy**:

| Nama | Jenis | Isi |
|---|---|---|
| `SUPABASE_URL` | teks | alamat project DW |
| `SUPABASE_KEY` | teks | kunci publik yang diawali `sb_publishable_` |
| `MAIL_KEY` | rahasia | hasil langkah 1 |
| `CONFIRM_TO` | teks | Gmail Denny |
| `BANKS` | teks | alamat pengirim email transaksi dan nama banknya, huruf kecil semua, contoh `{"transaksi@bank.example":"Bank Contoh"}`. Struk toko yang banknya tidak mengabarkan: `"struk@toko.example":{"paidWith":"Bank Contoh"}` |

## 3. Alamat email
1. Buka **Compute**, **Email Service**, **Email Routing**, lalu **Destination Addresses**. Tambahkan Gmail Denny dan setujui lewat email yang masuk.
2. Tekan **Onboard Domain**, pilih `deera.id`, lalu **Done**.
3. Buka `deera.id`, **Routing Rules**, **Create routing rule**. Isi nama yang susah ditebak, pilih **Send to a Worker**, lalu `dw-bank-mail`.

## 4. Gmail, di komputer, untuk Denny lalu Wulan
1. **Settings**, **Forwarding and POP/IMAP**, tambahkan alamat DW. Email persetujuannya sampai di Gmail Denny. Buka tautannya.
2. Jangan nyalakan penerusan untuk semua email.
3. Buat filter: **From** diisi alamat pengirim yang sama dengan `BANKS`, lalu **Forward it to** alamat DW.

## 5. Tagihan, paket, dan tiket
Memakai Worker, alamat, dan kunci yang sama. Alasannya di `docs/keputusan/2026-12-28-email-tagihan-dan-paket.md`.
1. Jalankan `supabase/migrations/20261228160000_mail_items.sql` di **SQL Editor**.
2. Tulis pengirimnya di satu berkas JSON di luar repo, lalu jalankan `MAIL_SENDERS_FILE=<berkas> pnpm build:bank-mail`. Daftarnya ikut di dalam `dist-bank-mail/worker.js`, jadi tidak ada pengaturan baru di Cloudflare. Variabel `SENDERS` di Worker mengalahkan daftar itu kalau diisi.
3. Di Worker `dw-bank-mail`, tekan **Edit code**, ganti isinya dengan berkas itu, lalu **Deploy**.
4. Di Gmail Denny dan Gmail Wulan, buat satu filter lagi untuk pengirim itu, diteruskan ke alamat DW yang sama.

Isi berkas pengirim, huruf kecil semua:

| `reads` | Untuk | Isian lain |
|---|---|---|
| `bill` | perusahaan yang menagih | `label` nama di DW, `names` kata yang muncul di struknya, `repeats` kalau cicilan |
| `receipt` | toko atau aplikasi tempat tagihan dibayar | |
| `renewal` | langganan yang diperpanjang sendiri | |
| `notice` | kabar jatuh tempo tanpa tanggal | `label` |
| `order` | toko online | `label` |
| `booking` | tiket, penginapan, klinik. Boleh cuma domainnya | `label`, `kind`: `trip`, `event`, atau `appointment` |
| `food` | struk pesan makanan | |

## Mematikan
Hapus filter di Gmail. Untuk memutus saat itu juga, jalankan `select renew_mail_key();`, supaya kunci yang dipegang Worker tidak berlaku lagi.
