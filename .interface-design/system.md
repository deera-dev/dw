# Sistem tampilan DW: Dua sisi

Dipilih Denny 27 Desember 2026 dari tiga arah (Dua sisi, Kalender sobek, Buku kas).

## Gagasan
Aplikasi ini milik dua orang, dan layarnya dibentuk oleh dua orang itu. Biru selalu Denny, merah muda selalu Wulan. Warna menjawab "ini punya siapa", bukan hiasan. Artinya sama di HP siapa pun, jadi warna tidak lagi berganti mengikuti siapa yang masuk.

Uang milik bersama (Denny, 27 Desember 2026). Angka, catatan, dan riwayat uang tidak memakai nama atau warna orang.

## Warna
Selalu gelap. Semua lewat token.

| Token | Nilai | Untuk |
|---|---|---|
| `surface` | `#101218` | latar layar |
| `ink` | `#F4F3F6` | tulisan utama |
| `muted` | `#B9BCC8` | keterangan |
| `faint` | `#A4A8B5` | keterangan kecil, tab tidak aktif |
| `denny` | `#2F5FBD` | bidang Denny, tulisan putih |
| `denny-deep` | `#1B2F5C` | dasar bidang Denny |
| `wulan` | `#B8366A` | bidang Wulan, tulisan putih |
| `wulan-deep` | `#54203A` | dasar bidang Wulan |
| `action` | `#F4F3F6`, tulisan `on-action` `#101218` | tombol utama |
| `raised` | `#1B1E27` | isian dan yang sedang ditekan |
| `line` | `#343844` | garis antar baris |
| `danger` | `#FF9384` | tulisan salah |

- Tulisan putih di atas `denny` 6,0 banding 1, di atas `wulan` 5,6 banding 1.
- Tombol utama putih, bukan biru atau merah muda, karena dua warna itu berarti orang.
- Warna orang selalu ditemani namanya.
- Salah atau bahaya memakai tulisan yang jelas, bukan merah muda.

## Bentuk
- **Bidang, bukan kartu.** Bagian dibedakan dengan bidang warna yang sampai ke tepi layar dan jarak. Tidak ada kotak abu membulat untuk setiap isi, dan tidak ada garis warna di kiri kotak.
- **Denny di kiri, Wulan di kanan**, tetap, di setiap perbandingan berdua.
- **Isi bidang adalah datanya.** Tinggi atau lebar warna mengikuti angkanya: gelas yang sudah diminum, berat badan, isi pos yang terpakai. Kalau tidak mewakili angka, jangan digambar.
- Baris daftar: garis warna pendek 8 px di kiri kalau barisnya punya satu orang, nama, lalu angka di kanan.
- Uang selalu netral, karena uangnya uang bersama. Tidak ada biru, merah muda, atau nama orang di layar uang.
- Layar yang tidak soal berdua (uang, resep, rencana jalan-jalan) memakai `surface` dan tulisan besar. Warnanya tidak dipaksakan.
- Tepi layar 20 px, jarak kelipatan 4. Sudut tombol dan isian 14 px, bidang tanpa sudut.

## Huruf
Schibsted Grotesk (lisensi OFL), ikut dibundel, menggantikan RealisticNature dan Sleggie. Tanpa `tabular-nums`, karena titik dan koma ikut melebar.

| Untuk | Ukuran |
|---|---|
| Angka utama layar | 42, tebal 800 |
| Angka di bidang | 52, tebal 800 |
| Judul layar | 28, tebal 800 |
| Judul lembar | 20, tebal 800 |
| Isi dan isian | 16 |
| Keterangan dan tab | 14, paling kecil |

## Kepala layar
Judul saja. Tanpa ikon bulat dan tanpa kalimat keterangan di bawahnya. Beranda langsung dibuka dengan sisa uang.

## Navigasi
Lima tab: Beranda, Uang, Makan, Kalender, Menu. Sehat, Jalan-jalan, Peta, Riwayat, dan Pengaturan ada di Menu. Fitur yang sering dipakai punya jalan pintas di Beranda.

## Tombol
- Satu tombol utama per layar, tinggi minimal 52, dengan tulisan. "Catat pengeluaran", bukan cuma tanda tambah.
- Semua yang ditekan minimal 44 px.
- Yang ditekan mengecil sedikit. Gerakan mati kalau HP mengurangi gerakan.

## HP dan layar lebar
- Dirancang untuk HP. Tab ada di bawah, di atas area aman iPhone.
- Di layar lebar isinya selebar 480 px di tengah.

## Ikon
Hanya kalau membantu mengenali. Tidak ada emoji, tidak ada ikon kilau, tidak ada ikon di depan setiap judul bagian. Layar kosong cukup satu kalimat dan satu tombol.
