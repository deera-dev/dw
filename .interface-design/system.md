# Sistem tampilan DW: Dua sisi

Dipilih Denny 27 Desember 2026 dari tiga arah (Dua sisi, Kalender sobek, Buku kas).

## Gagasan
Aplikasi ini milik dua orang, dan layarnya dibentuk oleh dua orang itu. Biru selalu Denny, merah muda selalu Wulan. Warna menjawab "ini punya siapa", bukan hiasan. Artinya sama di HP siapa pun, jadi warna tidak lagi berganti mengikuti siapa yang masuk.

Uang milik bersama (Denny, 27 Desember 2026). Angka, catatan, dan riwayat uang tidak memakai nama atau warna orang.

Bentuknya mengikuti riset yang sudah dipakai aplikasi Maryam: sudut membulat, tombol utama besar, menu melayang, dan gerakan membal waktu ditekan. Yang tidak diambil: kain satin dan warna brand Maryam. Alasannya di `docs/keputusan/2026-12-27-tampilan-dari-riset-maryam.md`.

## Warna
Selalu gelap. Semua lewat token.

| Token | Nilai | Untuk |
|---|---|---|
| `surface` | `#101218` | latar layar |
| `card` | `#1A1D27` | kotak isi, lembar, pindah halaman |
| `raised` | `#282C3A` | isian, tombol kedua, menu bawah, yang sedang ditekan |
| `ink` | `#F4F3F6` | tulisan utama |
| `muted` | `#B9BCC8` | keterangan |
| `faint` | `#A4A8B5` | keterangan kecil |
| `denny` | `#2F5FBD` | bidang Denny, tulisan putih |
| `denny-deep` | `#1B2F5C` | dasar bidang Denny |
| `wulan` | `#B8366A` | bidang Wulan, tulisan putih |
| `wulan-deep` | `#54203A` | dasar bidang Wulan |
| `action` | `#F4F3F6`, tulisan `on-action` `#101218` | tombol utama dan yang terpilih |
| `line` | `#333849` | garis antar baris |
| `danger` | `#FF9384` | tulisan salah dan Hapus |
| `money-in` | `#6FDB9B` | jumlah uang masuk |
| `money-out` | `#FF7F78` | jumlah uang keluar |

- Tulisan putih di atas `denny` 6,0 banding 1, di atas `wulan` 5,6 banding 1.
- Tombol utama putih, bukan biru atau merah muda, karena dua warna itu berarti orang.
- Warna orang selalu ditemani namanya.
- Jangan memberi nama yang sama untuk warna dan ukuran huruf. `text-…` jadi berarti dua hal.

## Bentuk
- **Isi ada di kotak membulat** selebar layar dikurangi tepi 20 px. Kelas `panel` untuk satu kotak. Jangan menaruh kotak di dalam kotak.
- **Daftar:** satu kotak per kelompok, barisnya dipisah garis tipis. `ListRow` dan `CheckRow` sudah membentuk sudutnya sendiri. Baris buatan sendiri memakai `LIST_ITEM` dan `ROW`.
- **Denny di kiri, Wulan di kanan**, tetap, di setiap perbandingan berdua. Dua bidang terpisah dengan jarak 12 px.
- **Isi bidang adalah datanya.** Tinggi atau lebar warna mengikuti angkanya: gelas yang sudah diminum, menit olahraga, isi pos yang terpakai. Kalau tidak mewakili angka, jangan digambar.
- Tanda orang di baris daftar: garis pendek 6 px di kiri, kalau barisnya punya satu orang.
- Uang tidak pernah memakai warna orang, karena uangnya uang bersama. Tidak ada biru, merah muda, atau nama orang di layar uang.
- **Transaksi hijau untuk uang masuk, merah untuk uang keluar** (Denny, 29 Desember 2026). Selalu lewat `SignedAmount`, yang menambah tanda `+` atau `-`, jadi artinya tidak bergantung warna saja. Pindah uang antar akun sendiri tetap netral dan tanpa tanda. Di obrolan dan kotak catatan sama (`LineAmount`), termasuk yang baru tersimpan. Saldo, sisa pos, dan rencana juga netral.
- **Sudut:** kotak dan lembar 28 px (`rounded-panel`), isian 20 px (`rounded-control`), tombol dan pilihan `rounded-full`.
- Tepi layar 20 px, antar kotak 12 px, jarak kelipatan 4.

## Huruf
Schibsted Grotesk (lisensi OFL), ikut dibundel. Tanpa `tabular-nums`, karena titik dan koma ikut melebar.

| Untuk | Ukuran |
|---|---|
| Angka di bidang | 52, tebal 800 |
| Angka utama layar | 42, tebal 800 |
| Judul layar | 32, tebal 800 |
| Judul lembar | 24, tebal 800 |
| Judul bagian | 20, tebal 800 |
| Tombol, nama di daftar, isian | 18 |
| Isi | 16 |
| Keterangan, nama isian, dan tab | 14, paling kecil |

## Tombol
- Utama: tinggi 60 px, putih, selalu bertulisan. Di halaman daftar melayang di kanan bawah lewat `PageAction`. Di lembar selalu terlihat di bawah lewat `SaveBar`.
- Kedua: kelas `pill`, dasar `raised`. Di dalam bidang orang tetap putih.
- Hapus: tulisan `danger`, bertanya dulu.
- Semua yang ditekan minimal 44 px dan memakai kelas `press`: mengecil lalu membal. Mati kalau HP mengurangi gerakan.

## Daftar
- Mulai 8 isi, daftar punya kotak cari serta **Saring dan urutkan** lewat `useListSearch`. Di bawah itu tidak, supaya daftar pendek tetap bersih.
- Saringan yang aktif tampil sebagai label yang bisa dilepas. Pilihannya diingat selama DW terbuka.
- Selama menunggu data, `LoadingRows` menahan tempatnya. Muncul setelah 300 milidetik.

## Serba otomatis
Denny, 27 Desember 2026: "pokoknya diaplikasi ini minimalkan catat atau ketik manual, saya mau serba otomatis aja".

- Jangan menanyakan yang DW sudah tahu atau bisa menebaknya. Urutannya: catat sendiri, usulkan buat dipencet, baru minta diketik.
- Angka yang jarang jauh berubah memakai `StepField`: terisi angka terakhir, tinggal tekan kurang atau tambah. Menahan tombolnya mempercepat.
- Tulisan yang sering dipakai jadi `QuickPicks`, hilang begitu isiannya terisi.
- Yang bisa ditebak dari isian lain terisi sendiri, sampai mereka memilih yang lain.
- **Angka kesehatan tidak pernah tercatat sendiri.** Berat dan tensi terakhir cuma diusulkan, dengan tanggalnya, dan baru tersimpan kalau mereka menekan Simpan. Olahraga tercatat sendiri cuma dari sesi yang mereka mulai.
- Semua yang tercatat sendiri bisa dibatalkan dari tempat yang sama.

## Isian
- Nama isian ada di dalam kotaknya, di atas isinya.
- 2 atau 3 pilihan berdampingan dalam satu kotak, lebih dari itu berupa pilihan yang turun ke baris berikutnya. Dua-duanya lewat `Choices`.
- Enter pindah ke isian berikutnya, dan menyimpan di isian terakhir (`goToNextField`).
- Setelah simpan muncul **Tersimpan** dengan **Catat lagi** kalau itu catatan baru. `EntryForm` sudah mengurusnya. Formulir sendiri memanggil `useSaved()`. Kalau layarnya sudah punya kabar sendiri, pakai `saysSaved={false}`.

## Navigasi
- Lima tab melayang: Beranda, Uang, Makan, Kalender, Lainnya. Ikon selalu ditemani tulisan.
- Halaman di dalam satu tab lewat `SectionNav`, satu deret membulat yang muat tanpa digeser.
- Lainnya memperlihatkan semua fitur sekaligus, dikelompokkan, tiap kotak berisi ikon, nama, dan beberapa kata tentang gunanya. Tidak ada yang dilipat. Fitur baru wajib masuk `src/app/features/catalog.ts`, dan otomatis ikut di Lainnya, di jawaban "kamu bisa apa?", dan di perkenalan di Beranda.
- Yang mengambang (menu, kotak catatan, kucing) tidak pernah menutupi isi halaman. `expectNothingCovered` di `tests/e2e` memeriksanya di tiap halaman.
- Cari ada di kanan atas setiap halaman (`PageTitle` dan `BackTitle`), menemukan semua catatan dan fitur.
- Yang menempel di atas tab memakai `above-tabs`. Jangan menulis jaraknya sendiri.

## Notifikasi
DW yang mendatangi. Kabar 07.00 dan 20.00 harus selesai dibaca di layar kunci, dan ketukan pada pertanyaan membuka satu pertanyaan dengan jawabannya sebagai tombol besar, bukan daftar. Hal baru cuma boleh bunyi sendiri kalau butuh reaksi cepat. Rinciannya di `docs/notifikasi.md`.

## Beranda
Judulnya hari dan tanggal, tanpa sapaan. Bagian atasnya ikut jam (`src/app/home/day-ahead.tsx`), bagian bawahnya tetap: minum, uang, catat cepat, berat badan, lalu kotak catatan yang menempel di bawah.

Di bawah bagian atas, Joji atau Jejen mengenalkan satu fitur yang belum pernah dibuka di HP itu: paling banyak satu sehari, dipilih dari keadaannya (menu terisi mengenalkan Belanja, uang baru dibagi mengenalkan Rencana), dan berhenti kalau semua sudah dikenal. Kehamilan tidak pernah dikenalkan.

| Jam | Urutan bagian atas |
|---|---|
| sampai 11.00 | yang perlu diurus, lalu pengingat dan makan hari ini |
| 11.00 sampai 15.00 | makan siang, yang masih akan datang, yang perlu diurus |
| 15.00 sampai 19.00 | makan malam atau ajakan mengisi menunya, yang masih akan datang, yang perlu diurus |
| mulai 19.00 | uang keluar hari ini, pengingat malam ini, besok, yang perlu diurus |

Di antara keduanya, kalau ada: siap-siap (jam berangkat, tempat, dan bawaan acara hari ini, mulai 17.00 juga besok), tugas kamu (paling banyak tiga), dan hal penting yang udah waktunya (paling banyak dua). Kalau kosong, tidak ada judulnya.

Paling banyak tiga hal yang perlu diurus dan tiga pengingat. Sisanya satu baris yang membuka halamannya. Pengingat yang lewat setengah jam diringkas jadi jumlahnya. Olahraga muncul di jam yang biasanya, sore kalau belum ada catatannya, dan hilang kalau sudah selesai. Di bawahnya paling banyak tiga yang sebentar lagi: tanggal penting (30 hari), kontrol dokter dan jalan-jalan (14 hari).

## HP dan layar lebar
- Dirancang untuk HP. Menu bawah ada di atas area aman iPhone.
- Di layar lebar isinya selebar 480 px di tengah.

## Ikon
Digambar sendiri dalam satu gaya di `src/shared/ui/icon.tsx`: garis 2 px, ujung bulat. Dipakai di menu bawah, Lainnya, dan catat cepat, selalu dengan tulisan. Tidak ada emoji dan ikon kilau. Layar kosong cukup satu kalimat dan satu tombol.

## Joji dan Jejen
Denny, 27 Desember 2026: "saya maunya dia bisa dimana2".

- Setiap halaman punya satu kucing di bawah judulnya, duduk di tepi kotak pertama. Joji di layar uang, Riwayat, dan Pengaturan. Jejen di layar harian. Pasangnya otomatis lewat `PageTitle` dan `BackTitle`, isinya diatur di `src/app/cats/screen-cat.tsx`.
- Wajah dan kalimatnya mengikuti data di layar itu: pos yang lebih membuat Joji hissing, pos yang sisa di bawah 15 persen membuat Joji melotot. Kalau tidak ada yang perlu dikatakan, cukup "Ngobrol sama Joji".
- Dipencet membuka obrolan dengan pertanyaan soal layar itu.
- Di Beranda Jejen yang jaga. Joji menggantikan mulai jam 19.00 kalau ada pos yang bermasalah. Jam 22.00 sampai 05.00 Jejen tidur.
- Tidak ada komentar soal berat, tensi, atau kehamilan. Jejen tidak pernah marah.
- Tidak menutupi tombol atau angka. Di obrolan kucingnya ada di jawabannya, bukan di bawah judul.
- Selain itu mereka muncul di kabar **Tersimpan**, halaman masuk, halaman yang tidak ketemu, dan pencarian yang kosong.
