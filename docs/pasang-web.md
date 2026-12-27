# Memasang DW versi web

DW dipasang di Vercel, di `dw.deera.id`. Setiap `main` berubah, Vercel membangun dan memasangnya sendiri. Branch lain tidak dipasang.

## Menyambungkan pertama kali
Oleh Denny, sekali saja, urut dari atas.

1. **Matikan pendaftaran.** Di Supabase project DW, buka **Authentication**, **Sign In / Providers**, lalu matikan **Allow new users to sign up**. Alamat DW bisa dibuka siapa saja, jadi cuma akun Denny dan Wulan yang boleh ada.
2. **Buat project.** Di Vercel, tekan **Add New**, **Project**, lalu import repo `dw`. Pengaturan build sudah ada di `vercel.json`, jadi tidak ada yang perlu diubah.
3. **Isi kunci publik.** Sebelum menekan **Deploy**, buka **Environment Variables**. Namanya `VITE_SUPABASE_PUBLISHABLE_KEY`, isinya kunci yang diawali `sb_publishable_` dari Supabase DW, **Settings**, **API Keys**. Kunci rahasia ditolak waktu build.
4. **Pasang alamat.** Di project itu, buka **Settings**, **Domains**, tambahkan `dw.deera.id`. Kalau Vercel meminta catatan DNS, tambahkan di tempat `deera.id` diatur, sama seperti aplikasi `deera.id` yang lain.

Data yang terbuka adalah data asli yang sama dengan aplikasi Android.

## Kunci Google Maps
Setelah alamatnya jadi. Kuncinya khusus DW, jangan pakai kunci aplikasi lain.

1. Di Google Cloud, buat project baru bernama `dw`, lalu sambungkan ke akun penagihan.
2. Di **APIs & Services**, **Library**, nyalakan **Maps JavaScript API** dan **Places API (New)**.
3. Di **Google Maps Platform**, **Keys & Credentials**, tekan **Create credentials**, lalu **API key**.
4. Batasi ke dua API itu saja. Di **Application restrictions**, pilih **Websites**, lalu isi `https://dw.deera.id/*`.
5. Di **Quotas**, turunkan batas hariannya untuk dua API itu, supaya tidak lewat dari jatah gratis.
6. Tambahkan `VITE_GOOGLE_MAPS_KEY` di Vercel, **Environment Variables**, lalu pasang ulang.

Jatah gratis per bulan, dicek 27 Desember 2026: 10.000 kali buka peta, 10.000 pencarian, 10.000 detail tempat.

## Kalau versi barunya rusak
Di Vercel, buka project `dw`, **Deployments**, pilih versi sebelumnya, lalu **Promote to Production**. Datanya tidak ikut mundur.
