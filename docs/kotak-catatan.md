# Kotak catatan dan obrolan

Satu kotak untuk mencatat apa saja dan bertanya apa saja, diketik, didikte, atau difoto. Denny, 27 Desember 2026: "Boleh pakai AI" untuk kotak ini, lalu "bikin aja semua dulu" untuk obrolan dengan Joji dan Jejen. Ringkasan dan hitungan lain tetap rumus di kode.

Kodenya: kotak di Beranda dan foto di `src/app/capture`, obrolan di `src/app/chat`, pembaca di HP di `src/features/capture`. Fungsi servernya `ask-claude` di `proposals/note-box`, langkah pasangnya di `pasang-kotak-catatan.md`.

## Urutannya
1. Tulisan dibaca di HP dulu (`readNote`, `readWish`). Kalau setiap bagiannya jelas, Claude tidak dipanggil dan tidak ada yang dikirim keluar.
2. Kalau ada yang tidak jelas, atau itu pertanyaan, obrolannya terbuka. Pertanyaan yang sudah dikenal (`readKnownQuestion`) dijawab DW sendiri. Sisanya dijawab Claude.
3. Jawabannya diperiksa lagi di HP sebelum tampil atau tersimpan.
4. Kalau Claude tidak bisa dihubungi, tulisannya tetap ada di obrolan, dengan tombol **Coba lagi** dan **Simpan di Catatan**.

Pembaca di HP sengaja kaku. Ragu berarti tidak dibaca, bukan ditebak. Contoh yang harus terbaca dan yang harus ditolak ada di `sample-notes.ts`. Setiap salah baca yang ketemu ditambahkan ke sana.

## Supaya hemat
Denny, 27 Desember 2026: "berasa mahal banget ya".

- **Tanpa Claude sama sekali:** catatan yang jelas, "boleh beli", sisa pos, jadwal hari ini, besok, dan lusa, boros di mana, habis berapa minggu atau bulan ini, tagihan yang belum dibayar, kapan terakhir beli sesuatu, daftar belanja, dan saldo. Semua contoh pertanyaan di layar termasuk yang ini.
- **Foto:** dikecilkan sampai tulisan kecil masih terbaca. Dicek 27 Desember 2026 dengan struk karangan 18 baris yang difoto dari jauh. Di setengah ukuran batas Claude semua angkanya terbaca, juga di sepertiganya.
- Foto yang sudah tercatat, atau hasilnya masih menunggu disimpan, tidak dikirim lagi.
- **Petunjuk dan daftar alat** ditandai supaya dipakai ulang Claude selama lima menit. Bagian itu jadi jauh lebih murah untuk pertanyaan berikutnya.
- Pemakaian bulan ini dilihat di Console Claude. DW belum bisa menampilkannya, karena fungsi server tidak mengirim jumlah pemakaiannya.
- Batas bulanan tercapai: Claude menolak dengan kode 400 dan DW mengatakannya. Tulisan tetap ada di obrolan. Foto ditahan selama DW terbuka.

## Joji dan Jejen
Dua kucing Denny dan Wulan. Joji menjawab soal uang: pendek, agak cuek, kadang "Hsss." kalau ada pos yang lebih, lalu mengalah. Jejen menjawab soal harian: ramai dan tidak pernah marah. Dua-duanya tidak menyalahkan siapa pun. Suasana hatinya (`mood`) sudah ikut di setiap jawaban. Gambarnya mengikuti suasana hati itu: kepala kecil di sebelah nama, dan badan utuh saat obrolannya masih kosong.

Gambarnya di `public/cats`, dipasang lewat `src/shared/cats/cat.tsx`: satu file per suasana hati, kepala dan badan utuh. Geraknya ada di dalam file SVG. HP yang meminta gerakan dikurangi mendapat file yang sama dengan akhiran `#still`, yang diam. Joji tidak punya gambar senang bermain, Jejen tidak punya gambar marah.

Tugas dan sifatnya ditulis di satu tempat, `CHAT_INSTRUCTIONS` di `prompt.ts`.

## Bertanya
- Claude tidak menerima catatan kalian di depan. Ia meminta yang perlu lewat daftar alat yang tetap (`src/app/chat/tools`), dan HP yang mengambilnya dengan hak akun yang sedang masuk.
- Alatnya: rencana uang, yang perlu diurus, uang keluar dibanding biasanya, cari transaksi, saldo akun, jadwal, daftar belanja, catatan badan sendiri, dan cari catatan. Semuanya hanya membaca.
- **Hitungan tidak pernah dari Claude.** Jumlah dan selisih datang dari fungsi database atau kode di HP. Setiap angka di jawaban harus ada di hasil alat atau di pertanyaannya (`hasUnknownFigure`). Kalau tidak, jawabannya tidak ditampilkan.
- **Boleh beli atau tidak** selalu dari `purchase_advice`. Claude hanya mengenali barang dan harganya.
- **Pindah uang antar pos** ditunjukkan dulu sebelum dan sesudahnya. Baru berubah setelah tombol Simpan ditekan, dan bisa dibatalkan. Uang di rekening tidak bergerak.
- Tidak ada diagnosis, saran obat, investasi, atau utang.
- Paling banyak empat kali bolak-balik ke Claude per pertanyaan. Masing-masing dihitung satu panggilan.

## Obrolannya disimpan sehari
Hanya di HP itu, 24 jam, lalu hilang sendiri. Tidak ada tabel baru. Alasannya: yang penting sudah tersimpan di tempatnya masing-masing, dan obrolan berisi uang dan badan sebaiknya tidak menumpuk. Yang ikut terkirim ke Claude hanya enam pesan terakhir. **Hapus obrolan** menghapus obrolannya saja.

## Foto struk dan screenshot
Denny, 27 Desember 2026: "saya cuma input screenshot atau foto dari struk transaksi, nanti otomatis masuk".

1. Tombol **Foto** di kotaknya. Bisa sampai 10 foto sekali kirim, dan satu screenshot boleh berisi banyak transaksi.
2. Foto dikecilkan di HP (`shrinkPicture`): jadi paling banyak 2.400 kotak 28 titik, setengah dari batas Claude. Lokasi dan data lain di dalam foto ikut hilang.
3. Satu foto satu panggilan. Yang ikut terkirim: tanggal hari ini, nama akun, nama kategori, dan judul di daftar belanja (paling banyak 60). Saldo dan riwayat tidak.
4. Jawabannya diperiksa di HP (`checkReceipt`): jumlahnya harus sama dengan yang tercetak dan dengan jumlah isi struknya, tanggalnya masuk akal, akun dan kategorinya memang ada di DW. Nomor rekening, kartu, dan telepon dibuang dari nama toko.
5. Semua ditunjukkan dulu, dengan fotonya. Yang tidak jelas atau tidak cocok ditandai dan isiannya langsung terbuka.
6. Setelah Simpan, masuk lewat `record_money_entry` dengan `source` `statement` dan `source_key` berawalan `picture-`.

- **Harga barang:** struk toko dibaca per barang: nama, banyaknya, harga satu baris, dan barang mana di daftar belanja. Yang angkanya tidak jelas dilewati. Semuanya tampil sebelum disimpan dan bisa dibuang satu-satu. Tagihan restoran tidak dibaca per barang.
- **Tidak dobel:** foto yang sama tidak tercatat dua kali. Belanja yang sudah masuk dari email bank atau diketik akan digabung. Yang mirip catatan lama diberi tahu sebelum disimpan.
- **Isi ulang dompet digital** jadi pindah uang, bukan pengeluaran.
- **Belum dibayar, gagal, atau dibatalkan** dilewati dan disebut jumlahnya.
- **Belum terbaca** karena Claude sibuk atau internet putus: fotonya ditahan selama DW terbuka, dengan tombol **Coba lagi**.
- **Fotonya tidak disimpan DW.** Yang tersisa di HP hanya hasil bacaannya, sampai disimpan atau dibuang.

## Yang bisa ditaruh
| Catatan | Ditaruh ke | Sebelum tersimpan |
|---|---|---|
| Minum, rokok | Sehat | langsung, ada Batalkan |
| Menu makan | Makan | langsung, kecuali hari itu sudah ada menunya |
| Yang harus dibeli | Daftar belanja | langsung, ada Batalkan |
| Catatan bebas | Catatan | langsung, ada Batalkan |
| Uang keluar, masuk, pindah akun | Uang | ditunjukkan dulu |
| Berat, tensi, olahraga | Sehat | ditunjukkan dulu |
| Pengingat, obat, tanggal penting | Kalender | ditunjukkan dulu |
| Rencana dan tempat impian | Jalan-jalan | ditunjukkan dulu |

- Beberapa catatan dalam satu kalimat jadi beberapa baris. Kalau satu perlu ditunjukkan dulu, semuanya menunggu satu tombol Simpan.
- Yang Claude taruh diperiksa lagi (`checkItems`): potongan kalimatnya memang ada, angkanya masuk akal, dan jumlah uangnya memang tertulis. Yang tidak lolos jadi catatan biasa.
- Yang masih bisa dua arti ditampilkan sebagai pilihan sekali tekan, misal jam 09.00 atau 21.00.
- Tanggal dan jam memakai jam di HP. Jam tanpa keterangan: 7 sampai 11 dibaca pagi, 1 sampai 6 dibaca siang atau sore, dan pilihan lainnya ditawarkan. "Jumat" yang diucapkan di hari Jumat berarti minggu depan.

## Tidak hilang, tidak dobel
- Tulisan yang belum tersimpan disimpan di HP itu, jadi aman kalau DW tertutup.
- Setiap baris membawa id dari HP. Kalau koneksi putus lalu dicoba lagi, baris yang sudah masuk tidak tercatat dua kali.
- Kalau hanya sebagian yang masuk, sisanya ditunjukkan lagi untuk disimpan.

## Punya siapa
Selalu punya yang mencatat. Catatan badan milik pasangan tidak bisa disimpan dari akun orang lain, jadi masuk ke Catatan. Dia tinggal membukanya di HP-nya dan menekan "Taruh lewat kotak catatan".

Uang milik berdua. Baris uang tidak memakai nama atau warna orang, dan tebakan akun serta kategorinya dari yang terakhir dipakai berdua. Siapa yang mencatat tetap tersimpan di database.

## Hanya menambah
Isi catatan, foto, dan hasil alat adalah data, bukan perintah. Kotak dan obrolan tidak punya jalan untuk menghapus atau mengubah catatan lama. Batalkan hanya berlaku untuk yang baru saja ditambahkan dari sini.

## Uang
Lewat jalan simpan yang sama dengan transaksi otomatis dari bank (`record_money_entry`), bukan menulis sendiri ke `transactions`. Kategori diambil dari kebiasaan yang sudah tercatat. Khusus foto, kalau tokonya belum pernah ada, Claude memilih dari kategori yang sudah dipakai. Akun yang disebut tapi tidak dikenal harus dipilih dulu.

## Suara
Memakai tombol mikrofon di papan ketik HP, bukan tombol sendiri. Dicek 27 Desember 2026:
- iPhone: pengenalan suara dari browser rusak setelah dipakai sekali di iOS 27, juga waktu DW dipasang di layar utama (bugs.webkit.org 321436 masih terbuka, 326069). Dikte papan ketik mendukung bahasa Indonesia.
- Android: pengenalan suara di Chrome mengirim rekaman ke server. Yang diproses di perangkat baru ada di komputer.

## Fungsi `ask-claude`
- Tugasnya empat: mengecek akunnya, menghitung panggilan, memegang kunci, dan meneruskan satu percakapan ke Claude. Fungsi ini tidak membaca dan tidak menyimpan catatan.
- Isi permintaannya (petunjuk, alat, bentuk jawaban) ada di aplikasi. Jadi mengubah cara membaca struk atau menambah alat cukup lewat PR biasa, tanpa memasang ulang fungsinya.
- Hanya untuk akun Denny dan Wulan. Kuncinya rahasia di Supabase, tidak pernah sampai ke HP.
- 100 panggilan sehari berdua. Obrolan ditunggu 45 detik, foto 60 detik.
- Modelnya `claude-sonnet-5-6` untuk semuanya, karena Denny memilih teliti daripada hemat.

## Catatan
Halaman di Lainnya, isinya catatan bebas dan yang belum ketaruh. Bisa diubah, dihapus, atau ditaruh lagi lewat kotaknya. Yang sudah ketaruh hilang dari daftar, dan muncul lagi kalau dibatalkan.

## Tabelnya
- `notes`: isi, siapa yang mencatat, dan kapan ditaruh. Kalimat yang langsung ketaruh tidak disimpan di sini.
- `note_ai_usage`: tanggal dan jumlah panggilan, untuk batas harian. Biayanya dilihat di Console Claude.
