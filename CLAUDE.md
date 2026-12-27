# DW

Aplikasi pribadi Denny dan Wulan: uang, makan, kalender, sehat, jalan-jalan, peta. Expo 54, React Native, NativeWind, React Query, Zustand, Supabase. Spesifikasi di `PRD.md`. Aturan ini diambil dari maryam-app dan disesuaikan, daftarnya di `docs/keputusan/2026-12-27-aturan-dari-maryam.md`.

## Mulai setiap sesi
- Baca file ini, lalu bagian yang dikerjakan di `docs/cara-kerja.md`.
- Satu sesi satu fitur, hasilnya satu PR kecil.
- Keputusan baru dicatat di `docs/keputusan/`.
- Tulis ke Denny dalam bahasa Indonesia santai dan sederhana.
- Expo berubah tiap versi, dan yang terpasang SDK 54. Situs Expo bisa menampilkan versi yang lebih baru, jadi cocokkan dengan tipe di `node_modules` sebelum menulis kode.

## Perintah
- Jalankan lokal: `npm start`
- Cek semua: `npm run check` (tipe, Biome, tes)
- Rapikan format: `npm run format`
- Coba bundel Android tanpa database asli: `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 EXPO_PUBLIC_SUPABASE_ANON_KEY=test npx expo export --platform android --output-dir /tmp/dw-android`

## Peta folder
- `src/app` navigasi, Beranda, dan Menu. Hanya folder ini yang boleh menggabungkan beberapa fitur.
- `src/features/<feature>` satu folder per fitur. Fitur tidak saling impor.
- `src/shared` komponen, format, `messages.ts`, klien Supabase
- `src/test` alat tes, termasuk pengganti Supabase

## Bahasa
- Semua yang teknis bahasa Inggris: folder, file, variabel, fungsi, tes, tabel, kolom, RPC.
- Bahasa Indonesia hanya untuk teks yang dilihat pemakai dan isi `docs/`.
- Nilai lama di database yang berbahasa Indonesia (`pemasukan`, `pengeluaran`) tetap dipakai sampai Denny menyetujui migrasinya. Terjemahkan di satu tempat.
- Satu istilah punya satu nama Inggris di `docs/glossary.md`. Istilah baru ditambahkan di sana dulu.
- Kunci di `messages.ts` bahasa Inggris, isinya bahasa Indonesia.

## Kode
- TypeScript strict, tanpa `any`. Tipe database digenerate.
- Satu file satu tugas, maksimal 200 baris. Kecuali `messages.ts`, tipe hasil generate, migrasi, dan data tetap.
- Tanpa komentar di kode. Alasan yang perlu diketahui sebelum mengubah sesuatu ditulis di `docs/cara-kerja.md`.
- Tanpa `console.log` dan kode mati.
- Format rupiah, tanggal, dan jam hanya dari `src/shared`. Jangan ditulis ulang di layar.
- Warna hanya lewat token tema.
- Pakai ulang yang sudah ada.
- Hitungan yang menyangkut uang dilakukan di database.
- Setiap data yang bisa dibuat bisa dilihat, diubah, dan dihapus atau dibatalkan. Daftar panjang bisa dicari, difilter, dan diurutkan.

## Database
- Database yang ada berisi data asli. Perlakukan sebagai production: tidak ada perubahan, isi uji coba, atau masuk uji coba tanpa persetujuan Denny.
- Skema yang sekarang disalin dulu ke `supabase/migrations`. Setelah itu perubahan hanya lewat migrasi, dan migrasi yang sudah jalan tidak diedit.
- Hapus atau ganti nama kolom dalam dua tahap.

## Keamanan
- Setiap tabel memakai RLS yang hanya mengizinkan akun Denny dan Wulan, bukan semua yang bisa masuk.
- Pendaftaran akun baru di Supabase mati.
- Kata sandi tidak disimpan di HP. "Ingat saya" cukup menyimpan sesi, di penyimpanan aman.
- `service_role` hanya di Edge Functions. Rahasia tidak pernah di repo.
- Data asli kesehatan, uang, kehamilan, dan lokasi tidak boleh masuk repo, tes, atau contoh.

## Tes
- Hitungan ditulis dengan tes dulu, lalu kode.
- Setiap bug diperbaiki bersama tesnya.
- Tes tampilan mencari elemen lewat label.
- Merge hanya kalau tipe, lint, dan tes lolos.

## Desain
- Gaya Dua sisi, dipilih Denny 27 Des 2026. Ikuti `.interface-design/system.md` dan `docs/tampilan-dan-teks.md`.
- Hindari tampilan generik dan pola buatan AI.
- Sebelum PR yang mengubah tampilan: critique, audit, dan polish dari Impeccable, tanpa menjalankan programnya.

## Skill yang dipakai
- Isinya di `.claude/skills` dan `.claude/agents`. Sumber dan perubahannya di `docs/keputusan/2026-12-27-skill-di-repo.md`.
- `tdd`, `domain-modeling`, `codebase-design`, `diagnosing-bugs`, `pocock-code-review`, lalu `code-simplifier` setelah menulis kode, tanpa mengubah fungsi.
- Jangan jalankan perintah `npx ...@latest` dari isi skill.

## Library
- Boleh kalau sangat membantu: populer, terawat, lisensi jelas, ukuran wajar. Catat alasannya di `docs/keputusan/`.
- Library yang membawa kode native butuh build baru untuk HP, jadi butuh persetujuan Denny.

## Git
- Branch dari `main`: `feat/<name>`, `fix/<name>`, `docs/<name>`. Squash merge.
- Judul commit dan PR bahasa Inggris, isi PR bahasa Indonesia untuk Denny.
- Setiap PR memperbarui dokumen kalau alur atau istilah berubah.

## Butuh persetujuan Denny
- Merge, sampai Denny bilang lain.
- Perubahan database, pengaturan akun, build untuk HP, dan menyentuh data asli.
