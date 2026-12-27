# Tampilan dan teks

## Kerja cepat
1. Jangan tanya yang sudah diketahui. Akun, kategori, dan jumlah yang biasa sudah terisi dan bisa diganti.
2. Catatan berikutnya dekat. Setelah simpan bisa langsung catat lagi.
3. Banyak isian dalam satu layar, bukan satu halaman per isian.
4. Tidak ada jalan buntu. Kalau akun belum ada, tombolnya langsung membuat akun lalu kembali.
5. Dari Beranda, sekali tekan sampai ke isinya.
6. Yang menyangkut uang terlihat jelas begitu tersimpan, dengan Ubah dan Batalkan. Yang belum pasti ditanyakan dulu.

PR layar menyebut jumlah tekan dan ketik dari Beranda sampai tersimpan.

## Teks
- Semua teks di `src/shared/messages.ts`.
- Satu kata kerja per tombol: Simpan, Hapus, Batal. Mengubah data tetap "Simpan", bukan "Update".
- Setelah simpan: "Tersimpan".
- Dilarang: "Berhasil!", "Mohon maaf", "Silakan", "Memproses…", "Memuat...", emoji, tanda seru, tanda pisah panjang.
- Jangan menerangkan yang sudah kelihatan, misal "ketuk untuk edit". Keterangan paling banyak satu kalimat, hanya di tempat yang sering salah.
- Peringatan kesehatan tetap ada, satu kalimat, di tempat angkanya.

| Sekarang | Jadi |
|---|---|
| Dasbor Keluarga, "Ringkasan hari ini, Denny & Wulan" | dihapus, langsung sisa uang |
| Edit Transaksi / Update | Ubah transaksi / Simpan |
| Jumlah (Rp) di dalam kotak | Label "Jumlah" di atas kotak |
| Hidrasi Hari Ini | Minum |
| Ringkas Bulan Ini, dengan ikon kilau | angkanya langsung tampil |

## Pesan error
Apa yang terjadi, lalu apa yang bisa dilakukan. Tanpa kode atau istilah teknis. Pesan asli dari sistem tidak pernah ditampilkan. Isian tidak hilang, dan kalau belum tersimpan, bilang belum tersimpan.

| Kejadian | Pakai |
|---|---|
| Internet putus | Internet putus. Belum tersimpan, coba lagi. |
| Kata sandi salah | Nama atau kata sandi salah. |
| Sesi habis | Sudah lama tidak dipakai. Masuk lagi. |
| Akun belum dipilih | Pilih akun. |

## Loading
- Data yang pernah dibuka langsung tampil, lalu diperbarui.
- Daftar memakai bentuk kosong yang ukurannya sama. Tombol memakai putaran kecil dan tidak bisa ditekan dua kali.
- Indikator baru muncul setelah sekitar 300 milidetik. Tata letak tidak meloncat.

## Tanpa geser ke samping
Tidak ada isi yang harus digeser ke samping, mulai lebar 360. Pilihan turun ke baris berikutnya. Peta boleh digeser, saringan di atasnya tidak.

## Tombol kembali
Menutup lembar yang terbuka dulu, lalu ke halaman sebelumnya. Berlaku untuk semua lembar, di Android dan waktu menggeser dari tepi di iPhone.

## Draf
Isian yang tertutup tidak sengaja masih ada waktu dibuka lagi, dengan tombol Mulai baru. Draf tidak pernah mengubah saldo. Kata sandi tidak pernah masuk draf. Tempat menyimpannya diputuskan waktu formulirnya dikerjakan.

## Angka
- Jangan memakai `tabular-nums`. Di Schibsted Grotesk, titik dan koma ikut selebar angka, jadinya "Rp7 . 303 . 000".
- Uang milik bersama: tidak ada nama atau warna Denny dan Wulan di angka, catatan, atau riwayat uang.
