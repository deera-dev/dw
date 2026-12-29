# DW

Aplikasi web pribadi Denny dan Wulan: uang, makan, kalender, sehat, jalan-jalan, peta. Dibuka di browser dan dipasang di layar utama, di Android (Denny) dan iPhone (Wulan). React, Vite, TypeScript, Tailwind, shadcn/ui, TanStack Query dan Router, Supabase. Spesifikasi di `PRD.md`. Aturan ini diambil dari maryam-app, bedanya di `docs/keputusan/2026-12-27-aturan-dari-maryam.md`.

## Tujuan
DW adalah asisten pribadi Denny dan Wulan yang mencatat segalanya dan membantu tiap saat. Setiap layar diukur dengan `docs/tujuan.md`: mencatat selesai sesedikit mungkin langkah, dan Beranda menunjukkan yang penting sekarang.

## Mulai setiap sesi
- Baca file ini, lalu bagian yang dikerjakan di `docs/`.
- Satu sesi satu fitur, hasilnya satu PR kecil.
- Keputusan baru dicatat di `docs/keputusan/`.
- Tulis ke Denny dalam bahasa Indonesia santai dan sederhana.

## Dari aplikasi HP ke web
- Denny, 27 Des 2026: "kita ubah semua aja jadi versi web". Semua fitur pindah, termasuk Peta dan pengingat.
- Aplikasi Android yang lama tetap dipakai sampai Denny bilang web menggantikannya. Jangan ubah database dengan cara yang membuatnya rusak.
- Kode layar lama ada di riwayat git. Bacalah dari sana waktu memindahkan fitur, dan pastikan tidak ada yang tertinggal.

## Peta folder
- `src/app` router, layout, Beranda, Menu. Hanya folder ini yang boleh menggabungkan beberapa fitur.
- `src/features/<feature>` satu folder per fitur. Fitur tidak saling impor.
- `src/shared` komponen, format, `messages.ts`
- `src/lib` klien Supabase, tipe hasil generate
- `workers/bank-mail` Worker Cloudflare yang membaca email bank, dan di `items/` tagihan, paket, serta tiket
- `tests/e2e` Playwright

## Bahasa
- Semua yang teknis bahasa Inggris: folder, file, variabel, fungsi, tes, tabel, kolom, RPC.
- Bahasa Indonesia hanya untuk teks yang dilihat pemakai dan isi `docs/`.
- Nilai lama di database yang berbahasa Indonesia (`pemasukan`, `pengeluaran`) tetap dipakai sampai Denny menyetujui migrasinya.
- Satu istilah punya satu nama Inggris di `docs/glossary.md`. Istilah baru ditambahkan di sana dulu.
- Kunci di `messages.ts` bahasa Inggris, isinya bahasa Indonesia.

## Kode
- TypeScript strict, tanpa `any`. Tipe database digenerate.
- Satu file satu tugas, maksimal 200 baris. Kecuali `messages.ts`, tipe hasil generate, migrasi, dan data tetap.
- Tanpa komentar di kode. Alasan yang perlu diketahui sebelum mengubah sesuatu ditulis di `docs/`.
- Tanpa `console.log` dan kode mati.
- Format rupiah, tanggal, dan jam hanya dari `src/shared`. Tanggal memakai jam di HP, bukan `toISOString()`.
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
- Kata sandi tidak pernah disimpan. "Ingat saya" cukup mengingat nama.
- `service_role` hanya di Edge Functions. Rahasia tidak pernah di repo.
- Dilarang `dangerouslySetInnerHTML`.
- Data asli kesehatan, uang, kehamilan, dan lokasi tidak boleh masuk repo, tes, atau contoh.

## Tes
- Hitungan ditulis dengan tes dulu, lalu kode.
- Setiap fitur: tes hitungan, tes tampilan, tes alur, di PR yang sama.
- Setiap bug diperbaiki bersama tesnya.
- Tes tampilan mencari elemen lewat label.
- Tes memakai pengganti Supabase, tidak pernah database asli.
- Merge hanya kalau tipe, lint, tes, dan build lolos.

## Desain
- Gaya Dua sisi, dipilih Denny 27 Des 2026. Ikuti `.interface-design/system.md` dan `docs/tampilan-dan-teks.md`.
- Hindari tampilan generik dan pola buatan AI.
- Sebelum PR yang mengubah tampilan: critique, audit, dan polish dari Impeccable tanpa menjalankan programnya, lalu `web-design-guidelines`.

## Tanpa geser ke samping
- Tidak ada geser ke samping di halaman mana pun, mulai lebar 360 px. Kecuali menggeser peta.
- Tes Playwright 360 px dan 390 px: `scrollWidth` tidak boleh lebih dari lebar layar.

## Tombol kembali
- Tidak menutup aplikasi. Tutup lembar yang terbuka dulu, lalu ke halaman sebelumnya.
- Lembar menambah satu langkah riwayat browser saat dibuka, dan membuangnya saat ditutup.

## Skill yang dipakai
- Isinya di `.claude/skills` dan `.claude/agents`. Sumber dan perubahannya di `docs/keputusan/2026-12-27-skill-di-repo.md`.
- `tdd`, `domain-modeling`, `codebase-design`, `diagnosing-bugs`, `pocock-code-review`, lalu `code-simplifier` setelah menulis kode, tanpa mengubah fungsi.
- Jangan jalankan perintah `npx ...@latest` dari isi skill.

## Library
- Boleh kalau sangat membantu: populer, terawat, lisensi jelas, ukuran wajar. Catat alasannya di `docs/keputusan/`.

## Git
- Branch dari `main`: `feat/<name>`, `fix/<name>`, `docs/<name>`. Squash merge.
- Judul commit dan PR bahasa Inggris, isi PR bahasa Indonesia untuk Denny.
- Setiap PR memperbarui dokumen kalau alur atau istilah berubah.

## Butuh persetujuan Denny
- Merge, sampai Denny bilang lain.
- Perubahan database, alamat dan hosting, pengaturan akun, dan menyentuh data asli.
