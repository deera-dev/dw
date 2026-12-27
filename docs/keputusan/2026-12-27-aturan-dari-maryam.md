# Aturan Maryam di DW, 27 Desember 2026

**Permintaan Denny:** "pakai semua rules yang sudah pernah diterapkan di maryam-app", karena DW masih terlalu AI.

**Dipakai apa adanya:** bahasa Inggris di kode, tanpa `any`, tanpa komentar, 200 baris per file, warna lewat token, teks di satu file, kata terlarang, pesan error sederhana, kerja cepat, tanpa geser ke samping, tes bersama kode, keputusan dicatat, PR kecil.

**Disesuaikan:**

| Aturan Maryam | Di DW | Kenapa |
|---|---|---|
| Gaya satin | Dua sisi | Satin dibuat untuk brand Maryam. Denny memilih gaya sendiri untuk DW. |
| Terang dan gelap | Gelap saja | Pilihan Denny dan Wulan sejak awal. |
| RLS per brand dan peran | RLS hanya untuk dua akun | Pemakainya cuma dua orang. |
| Tombol kembali lewat riwayat browser | Lewat tombol kembali Android | DW aplikasi HP, bukan web. |
| Draf bersama di database | Draf tetap ada, tempatnya diputuskan nanti | Perlu perubahan database yang berisi data asli. |
| Tes layar dengan Playwright | Alat tes untuk React Native, dipilih di PR tes | Playwright menguji halaman web. |
| Merge sendiri kalau hijau | Tunggu Denny | Izinnya menyebut aplikasi Maryam saja. |

**Tidak ada padanannya:** multi-brand, HPP, upah, gaji, kasir, stok, struk, nomor dokumen, menu per peran, panduan staf, tampilan tabel di laptop, Cloudflare.

**Skill:** daftar dan sumbernya di `2026-12-27-skill-di-repo.md`.

**Belum diikuti kode waktu aturan ini masuk,** dikerjakan bertahap di PR berikutnya:

- Warna yang ditulis langsung, teks yang tersebar di layar, dan file di atas 200 baris. File yang masih panjang dikecualikan satu per satu di `biome.json`, dan dicoret dari sana waktu dipecah.
- Fitur yang mengambil isi fitur lain, terutama `auth` dan `profile`. Kunci query di `src/app` juga dipakai dari `src/features` dan `src/shared`.
- Saldo akun dan uang masuk keluar bulan ini masih dihitung di aplikasi (`finance/lib/accountBalance.ts`). Memindahkannya butuh perubahan database, jadi menunggu Denny.
- `supabase/migrations`, dan tes untuk layar.
- Sesi masuk masih di penyimpanan biasa HP. Penyimpanan aman butuh library native dan build baru, jadi menunggu Denny.
