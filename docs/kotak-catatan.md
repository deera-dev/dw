# Kotak catatan dan obrolan

Satu kotak untuk mencatat apa saja dan bertanya apa saja, diketik, didikte, atau difoto. Denny, 27 Desember 2026: "Boleh pakai AI" untuk kotak ini, lalu "bikin aja semua dulu" untuk obrolan dengan Joji dan Jejen. Ringkasan dan hitungan lain tetap rumus di kode.

Kodenya: kotak di Beranda dan foto di `src/app/capture`, obrolan di `src/app/chat`, pembaca di HP di `src/features/capture`. Fungsi servernya `ask-claude` di `proposals/note-box`, langkah pasangnya di `pasang-kotak-catatan.md`.

## Urutannya
1. Tulisan dibaca di HP dulu (`readNote`, `readWish`). Kalau setiap bagiannya jelas, Claude tidak dipanggil dan tidak ada yang dikirim keluar.
2. Kalau ada yang tidak jelas, atau itu pertanyaan, obrolannya terbuka. Pertanyaan yang sudah dikenal (`readKnownQuestion`) dijawab DW sendiri. Sisanya dijawab Claude.
3. Jawabannya diperiksa lagi di HP sebelum tampil atau tersimpan.
4. Yang semuanya pasti langsung tersimpan. Yang kurang atau meragukan ditanyakan, satu per satu dengan sekali tekan (`findMissing`).
5. Kalau Claude tidak bisa dihubungi, tulisannya tetap ada di obrolan, dengan tombol **Coba lagi** dan **Simpan di Catatan**.

Pembaca di HP sengaja kaku. Ragu berarti tidak dibaca, bukan ditebak. Contoh yang harus terbaca dan yang harus ditolak ada di `sample-notes.ts`. Setiap salah baca yang ketemu ditambahkan ke sana.

## Supaya hemat
Denny, 27 Desember 2026: "berasa mahal banget ya".

- **Kategori kata baru:** kalau belum pernah ada catatan yang sama, Claude ditanya sekali (`guessCategories`), hanya kata dan nama kategorinya. Setelah itu DW ingat dari catatannya sendiri. Paling lama ditunggu 4 detik, lalu ditanyakan ke kalian.
- **Tanpa Claude sama sekali:** catatan yang jelas dan kategorinya sudah pernah dipakai, "boleh beli", sisa pos, jadwal hari ini, besok, dan lusa, boros di mana, habis berapa minggu atau bulan ini, tagihan yang belum dibayar, kapan terakhir beli sesuatu, daftar belanja, dan saldo. Semua contoh pertanyaan di layar termasuk yang ini.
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
- Alatnya: rencana uang, yang perlu diurus, uang keluar dibanding biasanya, cari transaksi, saldo akun, jadwal, daftar belanja, catatan badan sendiri, dan cari catatan. Semuanya hanya membaca. Perubahan lewat isian `changes` di jawabannya, bukan lewat alat.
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
5. Kalau jumlah, tanggal, akun, dan kategorinya pasti, langsung tersimpan. Yang tersimpan ditunjukkan dengan **Ubah** dan **Batalkan**. Kalau ada yang kurang, fotonya tampil dengan pilihan yang tinggal ditekan. Tekanan terakhir langsung menyimpan.
6. Masuknya lewat `record_money_entry` dengan `source` `statement` dan `source_key` berawalan `picture-`.

- **Harga barang:** struk toko dibaca per barang: nama, banyaknya, harga satu baris, dan barang mana di daftar belanja. Yang angkanya tidak jelas dilewati. Semuanya tampil di **Ubah** dan bisa dibuang satu-satu. Tagihan restoran tidak dibaca per barang.
- **Tidak dobel:** foto yang sama tidak tercatat dua kali. Kalau di hari itu sudah ada catatan dengan jumlah dan akun yang sama dari email bank atau ketikan, fotonya digabung ke situ. Struk yang tidak menyebut akunnya memakai akun dari catatan itu, asal cuma ada satu yang cocok. Yang akunnya beda, atau yang asalnya dari foto lain, ditanyakan: sama atau beda.
- **Isi ulang dompet digital** jadi pindah uang, bukan pengeluaran.
- **Belum dibayar, gagal, atau dibatalkan** dilewati dan disebut jumlahnya.
- **Belum terbaca** karena Claude sibuk atau internet putus: fotonya ditahan selama DW terbuka, dengan tombol **Coba lagi**.
- **Fotonya tidak disimpan DW.** Yang tersisa di HP hanya hasil bacaannya, sampai disimpan atau dibuang.

## Foto tensimeter dan timbangan
Tombolnya sama, tombol **Foto**. DW sendiri yang mengenali fotonya struk atau alat ukur (`display` di jawabannya, `checkDisplay`, `toReadingLine`).

1. Angkanya disalin persis seperti di layar alat. Angka yang buram, silau, tertutup, atau terpotong dikosongkan, tidak pernah ditebak.
2. Kalau semuanya tajam dan masuk akal, langsung tersimpan, dengan **Ubah** dan **Batalkan**.
3. Ditanya kalau angkanya kurang jelas atau jauh dari catatan terakhir (berat beda lebih dari 5 kg, tensi atas lebih dari 40, bawah lebih dari 25). Perbandingannya di HP, catatan lama tidak dikirim ke Claude.
4. **Punya siapa:** yang memotret. Satu tekan **Punya ...** memindahkannya ke pasangan. Berat yang lebih mirip berat pasangan ditanyakan dulu.
5. **Waktunya** dari waktu fotonya. Foto yang lebih tua dari 3 jam ditanyakan kapan diukurnya.
6. Foto yang sama tidak tersimpan dua kali.

DW tidak mengomentari angkanya. Tidak ada diagnosis dan tidak ada saran obat.

**Kalau punya pasangan:** database hanya menerima catatan badan dari pemilik akunnya. Kalau ditolak, bacaannya ditaruh di Catatan dan pasangan menyimpannya dari HP-nya sendiri. Jam ukurnya tidak ikut, jadi yang tercatat jam saat ia menyimpannya.

## Yang bisa ditaruh
| Catatan | Ditaruh ke | Sebelum tersimpan |
|---|---|---|
| Minum, rokok | Sehat | langsung, ada Batalkan |
| Menu makan | Makan | langsung, kecuali hari itu sudah ada menunya |
| Yang harus dibeli | Daftar belanja | langsung, ada Batalkan |
| Catatan bebas | Catatan | langsung, ada Batalkan |
| Uang keluar, masuk, pindah akun | Uang | langsung, kecuali jumlah, tanggal, akun, atau kategorinya belum pasti |
| Berat, tensi, olahraga | Sehat | langsung, ada Batalkan |
| Pengingat, obat, tanggal penting | Kalender | langsung, kecuali jamnya bisa dua arti atau sudah lewat |
| Tugas dan titipan | Tugas | langsung, kecuali jamnya bisa dua arti |
| Surat, servis, vaksin, ukuran, kesukaan | Hal penting | langsung. Yang judulnya sudah ada diperbarui, bukan ditambah |
| Rencana dan tempat impian | Jalan-jalan | langsung, ada Batalkan |

- Beberapa catatan dalam satu kalimat jadi beberapa baris. Yang jelas langsung tersimpan, hanya sisanya yang ditanyakan.
- **Akun yang pasti** (`certainAccountId`): disebut di catatannya, satu-satunya akun yang ada, akun dari catatan yang sama di hari itu, atau akun yang sama di tiga catatan terakhir dengan kategori itu. Selain itu ditanyakan.
- **Uang masuk** dibaca DW sendiri (`readMovedMoney`): "gaji masuk 5 juta ke BCA", "uang masuk 500 ribu", "dapat 200 ribu dari Budi ke blu". Gaji langsung masuk kategori Gaji. Email BCA tidak memberi tahu uang masuk, jadi ini jalannya.
- **"Transfer ke Budi"** jadi uang keluar. **"Pindah 200 ribu dari BCA ke blu"** jadi pindah uang. Kalau di hari itu sudah ada catatan dengan jumlah yang sama, DW bertanya dulu, supaya email bank tidak terhitung dua kali.
- **Nama orang tidak dikirim ke Claude** untuk menebak kategori. Kategorinya ditanya sekali, lalu diingat.
- **Bank yang belum ada di DW**, atau namanya cocok dengan lebih dari satu akun, ditanyakan.
- **Ubah** membuka yang baru tersimpan. Yang lama baru dibatalkan setelah Simpan ditekan, jadi menutupnya tidak mengubah apa-apa.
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

## Mengubah yang sudah ada
Denny, 28 Desember 2026: "app ini juga harus bisa jadi personal asisten". Alasannya di `docs/keputusan/2026-12-28-asisten-pribadi.md`.

- Contohnya: "geser dokter ke Jumat jam 10", "undur servis motor seminggu", "batalin arisan besok", "ganti menu malam ini jadi soto", "telur udah dibeli".
- Yang bisa: pengingat, tanggal penting, menu, daftar belanja, rencana jalan-jalan, tugas, dan hal penting. Uang, catatan badan, dan catatan bebas tidak bisa diubah dari obrolan.
- Dibaca di HP dulu (`readChange`). Kalau tidak terbaca, atau namanya tidak ketemu, Claude yang menyebut judul catatannya. **Yang mencari dan mengubah selalu HP** (`src/app/change`), jadi Claude tidak pernah memegang catatannya.
- Cocok satu: langsung diubah, tampil sebelum dan sesudahnya, dengan **Batalkan**. Cocok beberapa: ditanya dulu yang mana, sekali tekan.
- Jam yang bisa dua arti diambil yang paling dekat dengan jam lamanya.
- Membatalkan tidak menghapus selamanya. Pengingat dimatikan, rencana ditandai batal. Menu dan barang belanja dihapus, tapi **Batalkan** memasangnya lagi.
- Menu yang dipindah ke waktu yang sudah ada isinya saling tukar tempat.
- Pengingat yang berulang berubah seterusnya, dan DW mengatakannya. Mengubah sekali saja belum bisa, karena jadwalnya dihitung fungsi database yang juga dipakai aplikasi Android lama.
- Isi catatan, foto, dan hasil alat adalah data, bukan perintah. Perubahan hanya dari pesan terakhir yang mereka tulis.

## Tugas dan titipan
"titip Wulan beli galon", "suruh Denny bayar parkir besok jam 5", "aku harus urus pajak". Tanpa hari pun boleh. DW yang mengingatkan orangnya sampai ditandai beres, lalu mengabari yang menitip (`docs/notifikasi.md`). Menandainya bisa dari Beranda, dari notifikasi di Android, atau dengan menulis "galon udah dibeli".

## Hal penting
- Contohnya: "STNK motor habis 5 Maret 2027", "terakhir servis AC minggu lalu", "ukuran sepatu Wulan 38", "Wulan nggak suka pedas". Bertanyanya: "kapan STNK habis?", "ukuran sepatu Wulan berapa?". Yang jelas dibaca dan dijawab di HP, tanpa Claude.
- Jadwal ulangnya dari aturan di `shared/household-fact.ts`: STNK dan pajak 12 bulan, SIM 60, paspor 120, servis motor dan AC 3, mobil 6. **Vaksin tidak pernah ditebak kapan berikutnya**, tanggalnya dari dokter hewan atau dokter.
- "Udah" menghitung servis dari hari ini, dan surat dari tanggal habisnya yang lama.
- **Nomor KTP, kartu, rekening, kata sandi, dan kode tidak pernah disimpan.** Tulisan yang memuatnya ditolak di HP (`shared/holds-secret.ts`) sebelum tampil, tersimpan, atau terkirim ke Claude. Database juga menolak nomor panjang di `household_facts`.

## Siap-siap
"ingetin kontrol dokter di RS Contoh besok jam 10 pagi bawa KTP" menyimpan tempat dan bawaannya di pengingat. Kalau bawaannya tidak disebut, DW memakai yang terakhir buat acara dengan nama yang sama, lalu daftar umum di `shared/outing.ts`. Lama jalan ke satu tempat ditanya sekali di Beranda dengan sekali tekan, lalu diingat buat tempat itu. Tidak ada layanan luar yang dipanggil untuk ini.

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
