# Memasang DW versi web

DW dipasang di Cloudflare, paket gratis, di `dw.bynamed.com`. Setiap `main` berubah, Cloudflare membangun dan memasangnya sendiri.

## Menyambungkan pertama kali
Oleh Denny, sekali saja.

1. Di Cloudflare: **Workers & Pages**, **Create application**, pilih GitHub, lalu repo `dw`. Kalau reponya tidak ada di daftar, beri izin dulu lewat tautan pengaturan GitHub di layar itu.
2. Isi seperti tabel ini.
3. Matikan build untuk branch selain `main`.

| Isian | Nilai |
|---|---|
| Nama Worker | `dw` |
| Branch utama | `main` |
| Perintah build | `pnpm build` |
| Perintah deploy | `pnpm run deploy` |
| Variabel build `VITE_SUPABASE_URL` | Alamat project DW di Supabase |
| Variabel build `VITE_SUPABASE_PUBLISHABLE_KEY` | Kunci `sb_publishable_` dari Supabase DW |

Subdomain dan sertifikatnya dibuat Cloudflare sendiri. Data yang terbuka adalah data asli yang sama dengan aplikasi Android.

## Sebelum dibuka
Di Supabase, **Authentication**, **Sign In / Providers**, pastikan **Allow new users to sign up** mati. Alamatnya bisa dibuka siapa saja, jadi cuma akun Denny dan Wulan yang boleh ada.

## Kunci Google Maps
Setelah alamatnya jadi. Kuncinya khusus DW, jangan pakai kunci aplikasi lain.

1. Di Google Cloud, buat project baru bernama `dw`, lalu sambungkan ke akun penagihan.
2. Di **APIs & Services**, **Library**, nyalakan **Maps JavaScript API** dan **Places API (New)**.
3. Di **Google Maps Platform**, **Keys & Credentials**, tekan **Create credentials**, lalu **API key**.
4. Batasi ke dua API itu saja. Di **Application restrictions**, pilih **Websites**, lalu isi `https://dw.bynamed.com/*`.
5. Di **Quotas**, turunkan batas hariannya untuk dua API itu, supaya tidak pernah lewat dari jatah gratis.
6. Tambahkan variabel build `VITE_GOOGLE_MAPS_KEY` di Cloudflare, lalu pasang ulang.

Jatah gratis per bulan, dicek 27 Desember 2026: 10.000 kali buka peta, 10.000 pencarian, 10.000 detail tempat.

## Kalau versi barunya rusak
Di Cloudflare, Worker `dw`, **Deployments**, pilih versi sebelumnya, **Rollback**. Datanya tidak ikut mundur.
