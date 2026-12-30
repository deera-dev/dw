# Cara kerja dan alasannya

Kode tidak memakai komentar. Alasan yang perlu diketahui sebelum mengubah sesuatu ada di sini.

## Menjalankan
- `pnpm install`, isi `.env.local` seperti `.env.example`, lalu `pnpm dev`. Kuncinya harus yang diawali `sb_publishable_`. Kunci rahasia ditolak waktu aplikasi dibuka.
- `pnpm check` menjalankan tipe, lint, tes, dan build. `pnpm test:e2e` membuka aplikasi di layar 360 dan 390 px dengan server tiruan, tidak pernah database asli.
- Gambar layar dari `pnpm test:e2e` diunggah GitHub sebagai `screens` di setiap PR.

## Masuk
- Denny dan Wulan memilih namanya, bukan mengetik. `shared/username.ts` menambahkan akhiran email karena Supabase butuh email.
- Yang diingat hanya siapa yang terakhir masuk, di `localStorage`. Kata sandi tidak pernah disimpan.
- `session-store` berhenti menunggu setelah 8 detik, karena sesi rusak bisa membuat Supabase menunggu tanpa akhir.
- Keluar hanya berlaku di perangkat itu. Perangkat lain tetap masuk.
- Kalimat kesalahan dibuat di `shared/describe-error.ts`. Pesan asli dari sistem tidak pernah ditampilkan.

## Tombol kembali
- Catat cepat di Beranda membuka halamannya langsung dengan lembarnya (`state={{ overlay }}`). Karena lembar ditutup lewat tombol kembali, setelah simpan layarnya kembali ke Beranda.
- Catat lagi hanya muncul untuk lembar yang namanya berakhiran `-new`.
- Lembar yang terbuka disimpan di riwayat browser lewat `useOverlay`, jadi tombol kembali Android dan geser kembali iPhone menutup lembar dulu, baru pindah halaman.
- Nama lembar adalah id barisnya, atau `...-new` untuk yang baru. Isian selalu mulai dari baris itu, tidak terbawa dari lembar sebelumnya.
- Pindah antar bagian Uang tidak menambah riwayat, supaya kembali tidak perlu ditekan berkali-kali.

## Cari
- Halaman `/search` mencari di data yang sudah diambil layar lain, jadi tidak ada permintaan khusus ke database. Transaksi yang dicari adalah semua transaksi, sama dengan halaman Transaksi.
- Semua kata harus cocok. Kalau tidak ada yang cocok, dicari yang beda satu huruf dan ditulis bahwa itu tebakan. Angka tidak pernah ditebak.
- Halaman atau formulir baru didaftarkan di `src/app/search/features.ts` dan kata lainnya di `messages.search.features`. Data baru di `use-records.ts`.
- Yang dicari ikut di alamatnya, jadi tombol kembali membuka hasil yang tadi.

## Warna orang
- Biru dan merah muda ditentukan dari akun yang masuk (`shared/people.ts`), bukan dari nama di profil, jadi tetap benar kalau namanya diganti.

## Data bersama
- `useRealtimeSync` mendengar perubahan tabel dan memuat ulang data yang terkait, supaya perubahan dari satu HP muncul di HP lain. Tabel baru ditambahkan di `KEYS_BY_TABLE`.
- Data juga dimuat ulang waktu aplikasi dibuka lagi, karena sambungan langsung putus selama HP terkunci.

## Tanggal
- Semua hitungan tanggal lewat `shared/local-date.ts`, memakai jam di HP. `toISOString()` memakai UTC, jadi tengah malam WIB terbaca sebagai hari sebelumnya.

## Uang
- Uangnya uang bersama. Tidak ada layar uang yang membedakan siapa yang belanja, lihat `docs/keputusan/2026-12-27-uang-bersama.md`.
- Saldo akun = saldo awal + uang masuk - uang keluar. Tidak disimpan sebagai angka, supaya selalu cocok dengan daftar transaksi.
- Sisa uang, sisa bulan ini, dan semua akun adalah tiga angka berbeda. Artinya di `glossary.md`.
- Tanggal transaksi baru dikirim dari HP. Kalau diserahkan ke database, transaksi sebelum jam 07.00 bisa masuk ke hari kemarin.
- Halaman Transaksi memuat semua transaksi, tapi yang digambar 60 dulu supaya tetap ringan. Cari, saring, dan urutkan berlaku untuk semuanya, aturannya di `record-search.ts`.
- Kalau diurutkan dari jumlahnya, daftar tidak dibagi per hari. Harinya ditulis di tiap baris.
- Akun yang terisi sendiri di formulir adalah akun yang terakhir dipakai orang itu.
- Akun yang masih punya transaksi tidak bisa dihapus, supaya transaksi lama tidak kehilangan akunnya.
- Jumlah harus lebih dari 0, dijaga database. Saldo akun boleh kosong atau minus.

## Rencana uang
- Semua angka rencana dihitung fungsi database `money_plan`. HP hanya menghitung sisa sementara waktu jatah sedang diketik.
- Sisa pos = bawaan bulan lalu + jatah - terpakai. Bawaan hanya ada kalau sisa pos itu ikut bulan depan, dan tidak pernah minus.
- Pos yang kelebihan dan tidak ditutup mengurangi "Belum dibagi" bulan depan.
- Yang selalu benar: belum dibagi + sisa semua pos = uang awal + uang masuk - uang keluar. Tesnya di `supabase/tests`.
- Transaksi masuk pos lewat kategorinya, jadi transaksi lama tidak diubah.
- Memindahkan kategori ke pos lain juga mengubah hitungan bulan yang lewat, karena hitungannya selalu dari transaksi.
- Menghapus pos mengembalikan uangnya ke "Belum dibagi". Transaksinya tetap ada.
- Bulan yang mulai tanggal 15 ke atas memakai nama bulan sesudahnya. Mulai tanggal 25 berarti "Januari" adalah 25 Desember sampai 24 Januari.
- Mengatur awal bulan menanyakan uang yang ada sekarang. Uang awalnya dihitung mundur dari situ, supaya transaksi yang sudah tercatat bulan ini tidak terhitung dua kali.
- Tagihan dianggap lunas begitu ada pengeluaran di posnya bulan itu.
- Tambah pos sebelum rencananya ada membuka "Atur awal bulan" dulu, karena pos butuh uang awal.

## Catatan uang yang masuk sendiri
- Semua yang tidak diketik di formulir transaksi lewat satu fungsi, `record_money_entry`. Kotak catatan, email, dan notifikasi tidak menulis ke `transactions` sendiri.
- `source_key` membuat kabar yang sama tidak tercatat dua kali, juga waktu dikirim ulang.
- Kabar digabung dengan transaksi yang sudah ada kalau arah, jumlah, dan akunnya sama. Dua email dibandingkan jamnya, paling jauh satu jam. Dengan yang diketik cukup harinya.
- Dua kabar dari sumber yang sama tidak pernah digabung, jadi dua kali parkir tetap dua.
- Uang yang muter di Denny dan Wulan (dua orang, bank, dan dompet digitalnya) selalu jadi pindah uang, juga kalau emailnya cuma satu. Lihat "Uang sendiri atau orang lain".
- Tanpa kategori, uangnya tetap terhitung keluar dengan kategori "Belum dipilih". Kemungkinan dobel belum dihitung sampai dijawab.
- Toko dikenali dari namanya tanpa angka. Kalau tidak ada nama toko, dari kata di catatannya.
- Membatalkan hanya menghapus yang dibuat catatan itu. Transaksi yang diketik sendiri tidak ikut terhapus.
- Jam dan tanggal memakai WIB.

## Asisten uang
- Jawaban "Boleh beli?" dihitung fungsi database `purchase_advice`, daftar "Yang perlu diurus" oleh `money_todo`. Aturan lengkapnya di `docs/keputusan/2026-12-27-asisten-keuangan.md`.
- Yang bisa dipakai lebih kecil dari sisa pos, karena yang biasanya masih kepakai sampai akhir bulan dikurangi dulu.
- Tanpa catatan sebulan penuh, jawabannya "Belum bisa jawab", bukan tebakan.
- Membeli lewat asisten memakai `record_money_entry` juga, jadi email bank yang datang sesudahnya digabung, bukan tercatat dua kali.
- Batas setuju berdua dijaga `record_purchase` di database. Mencatat belanja biasa tidak melewatinya, karena uangnya sudah keluar.
- Yang menyetujui harus orang yang satunya, bukan yang bertanya.
- Uang jalan-jalan diambil dari pos yang memuat kategori "Jalan-Jalan", kategori yang juga dipakai waktu rencananya selesai. Semua rencana memakai pos yang sama. Yang disarankan tiap bulan = kurangnya dibagi berapa kali lagi uang dibagi sebelum berangkat.
- Tanggal penting tampil di Beranda sejak 30 hari sebelumnya, jalan-jalan dan kontrol dokter sejak 14 hari. Paling banyak tiga. Dari tanggal penting ada tombol ke "Boleh beli?" buat kadonya.

## Uang sendiri atau orang lain
- Yang menentukan nama, bukan jumlah (`own_money_sign`). Nama lengkap Denny dan Wulan ada di `known_parties`, bukan di repo. Nama yang disensor dicocokkan dari huruf awal dan panjang tiap katanya (`name_fits`).
- Nama depannya cocok tapi lengkapnya belum dikenal: ditanyakan sekali di "Perlu dicek", dan belum dihitung sampai dijawab. Satu jawaban membereskan semua yang menunggu dengan nama itu.
- Kategori yang pernah dipilih tidak mengalahkan nama sendiri, juga tidak mengalahkan perusahaan dompet digital yang emailnya tanpa nama orang.
- Nama orang lain jadi uang keluar atau masuk biasa. Nama sendiri sebagai pelanggan di tagihan (toko atau cicilan) tetap uang keluar.
- Isi saldo dompet digital atas nama sendiri bukan uang keluar. Yang keluar adalah waktu dompetnya dipakai. Dompet yang tidak mengirim email berarti belanjanya perlu dicatat dari foto atau kotak catatan.
- Akun satunya dicari dari nama bank di email, lalu nama orangnya. Kalau belum ada, dibuatkan, dan dihapus lagi kalau ternyata tidak terpakai (`own_account_for`, `tidy_after_transfer`). Kalau diganti di lembarnya, DW ingat.
- Email kedua dari pindah yang sama masuk ke catatan yang sama, siapa pun yang datang duluan (`other_half_of`). Yang dipilih yang paling dekat waktunya, dengan selisih yang masuk akal sebagai biaya (`pair_distance`). Biayanya dicatat sebagai "Biaya admin" dan ikut terhapus kalau pindahnya dihapus.
- Uang yang cuma lewat dompet digital, dari satu bank ke bank lain, jadi satu pindah antar bank.
- Dua nama orang lain dengan jumlah sama dalam 15 menit ditanyakan sekali. Cuma satu sisi yang dihitung sampai dijawab.
- Dua email dari bank yang sama dengan jumlah, arah, nama, dan detik yang sama dihitung satu.

## Pindah uang
- Mengubah saldo dua akun, tidak mengubah jumlah semua akun.
- Yang salah dibetulkan dari lembarnya dengan satu tombol. `correct_transfer` mengembalikan uang masuk dan keluarnya, `mark_own_money` membuat uang keluar atau masuk jadi pindah uang. Dua-duanya mengingat namanya.
- Pindah uang yang tidak berasal dari email tidak punya transaksi asal, jadi tombolnya dua: uang masuk atau uang keluar.
- Aplikasi Android lama tidak mengenalnya. Di sana saldo per akun bisa beda, tapi pengeluaran dan jumlah semuanya tetap benar.

## Email bank
- Worker-nya di `workers/bank-mail`, cara memasangnya di `docs/pasang-email-bank.md`.
- Worker membaca email, membuang isinya, lalu mengirim jumlah, toko, dan jamnya ke `record_bank_mail`. Setelah itu lewat jalur yang sama dengan catatan lain.
- Email pertama dari sebuah bank memakai akun yang namanya memuat bank itu. Kalau belum ada, `mail_account_for` membuatnya. Kalau ada dua yang cocok, ditanyakan sekali di "Perlu dicek".
- Akun buatan DW saldonya belum diketahui. Layar menulis "Saldo belum diisi", bukan 0, dan akun itu tidak ikut dijumlah. `set_account_balance` menerima saldo sekarang, lalu menghitung mundur saldo awalnya.
- Kategorinya berurutan: yang pernah dipilih untuk toko itu, kategori yang namanya ada di nama toko, daftar kata di `guess_category`, lalu tebakan Claude. Mengganti kategori transaksinya mengajari DW untuk toko itu.
- Toko yang tidak dikenal tersimpan dulu sebagai "Lainnya" dan masuk `shop_categories`. Fungsi `sort-shops` menanyakannya ke Claude sekali, lalu semua transaksi toko itu ikut berubah. Kalau Claude tidak yakin, atau tiga kali gagal, ditanyakan di "Perlu dicek".
- Yang dikirim ke Claude hanya nama toko tanpa angka dan daftar kategori. `shop_name_of` hanya meloloskan nama yang punya tanda usaha (misalnya studio, nama kota, PT) dan tidak memuat nama orang. Sisanya, termasuk transfer ke orang, ditanyakan sekali dan diingat.
- Kategori baru hanya dari daftar `usual_categories`, supaya tidak menumpuk. Waktu pertama dipakai, `join_pocket` memasukkannya ke pos yang sudah memuat kategori sejenis. Kalau tidak ada, tetap di "Belum masuk pos".
- Tebakan yang dihapus di "Catat otomatis" kembali ke "Lainnya" dan tidak ditebak lagi. Yang pernah mereka pilih sendiri tidak pernah diubah.
- Yang masih ditanyakan: mungkin tercatat dua kali, mungkin uang sendiri yang pindah (`own_money_sign`), dan email tanpa nama penerima.
- Memilih akun lain di "Catat otomatis" memindahkan semua yang tercatat dari bank dan kotak surat itu.
- Yang sudah dihafal bisa dilihat dan dilupakan di Akun, "Catat otomatis".

## Dari email
- Tagihan, paket, tiket, dan janji dokter memakai Worker yang sama dengan email bank. Pembacanya di `workers/bank-mail/items`, simpannya lewat `record_mail_items`.
- Setiap email mengubah catatan yang sama di `mail_items`. Yang bertanggal punya satu baris di `reminders`, dan pemicu menjaga keduanya sama. Menghapus salah satunya menghapus dua-duanya.
- Tagihan yang lunas, paket yang tiba, dan pesanan yang batal ditutup oleh emailnya sendiri. "Sudah dibayar" dan "Sudah diterima" bisa ditekan kalau emailnya tidak datang.
- Paket tidak jadi pengingat. Beranda cuma menulis uang tunai yang perlu disiapkan. Paket yang dua minggu tidak ada kabarnya tidak ditampilkan lagi.
- Struk pesan makanan masuk ke `food_orders`: restoran dan menunya. Tidak ada alamat atau catatannya. Kalau tabelnya belum ada, struknya dilewati.
- `mail_facts()` memberi notifikasi pagi dan malam yang belum ada di pengingat.

## Makan
- Satu hari punya satu menu untuk sarapan, siang, dan malam. Menyimpan lagi mengganti yang lama.
- Saran resep: favorit dapat nilai 50, ditambah jumlah hari sejak terakhir dimasak, paling banyak 30. Kalau sama, dipilih acak.

## Pembagian uang otomatis
- Tiap jam 05.30 dan 19.30 WIB database membagi uang bulan ini kalau belum ada yang membagi (`fill_money_plan`). Hitungannya di `draft_money_plan`, dan layar Rencana memakai hitungan yang sama. DW tidak pernah memindahkan uang sungguhan.
- Hanya jalan kalau uangnya benar-benar cukup. Kalau kurang, DW menulis kurangnya berapa dan mencoba lagi sampai uangnya masuk.
- Butuh catatan satu bulan penuh, dan untuk pembagian pertama saldo semua akun. Yang kurang disebut, tidak ditebak.
- Tiap kategori diambil nilai tengah dari paling banyak tiga bulan terakhir. Kalau dibayar tepat sekali tiap bulan, tanggal dan jumlahnya mirip, dianggap tagihan beserta tanggalnya, kecuali "Lainnya". Kategori yang kecil-kecil digabung ke "Lainnya".
- Pos yang sudah ada tetap memakai jatah bulan lalu, karena itu pilihan mereka. Biasanya habis berapa ditulis di bawahnya.
- Uang sekarang diambil dari saldo akun, tanpa akun tabungan dan saham. Awal bulannya ikut tanggal gajian kalau tanggalnya tetap.
- Bulan yang dibagi DW tercatat di `plan_fills`. "Balikin" menghapus jatah bulan itu dan pos yang DW buat, dan DW tidak membagi bulan itu lagi. Begitu satu jatah diubah orang, tandanya hilang dan pembagiannya jadi milik mereka.

## Menu
- Tiap jam 05.30 dan 19.30 WIB database mengisi menu yang masih kosong sampai tujuh hari ke depan (`fill_menu`, dijalankan `pg_cron` lewat `fill_in`). Ini jalan walaupun DW tidak dibuka. Diamnya mereka berarti menunya dipakai.
- Isinya dari resep dan menu yang pernah ditulis 56 hari terakhir. Yang paling lama tidak dimakan didahulukan, favorit dapat tambahan tujuh hari. Waktu makannya ikut yang biasa diisi. Menu hari ini hanya diisi kalau waktu makannya belum lewat.
- Yang diisi DW punya `filled_by_dw_at`. Begitu menunya ditulis atau diubah orang, tanda itu hilang dan DW tidak menyentuhnya lagi. Menulis menu di tempat yang diisi DW langsung menggantikannya, dari mana pun ditulisnya.
- "Ganti" memilih masakan berikutnya (`swap_meal`). Menu yang dihapus dicatat di `skipped_meals`, jadi tidak diisi lagi.
- "Jangan isi sendiri" mematikannya dan mengosongkan yang diisi DW mulai hari ini. "Isi sendiri lagi" menyalakan dan langsung mengisi (`set_menu_filling`).
- Butuh paling sedikit tiga masakan yang dikenal. Kalau kurang, DW menawarkan masakan rumahan yang tinggal ditekan.
- Menu yang diisi DW tidak mengirim notifikasi sendiri. Kabarnya ikut notifikasi pagi dan malam, bahannya dari `automation_report`.

## Pilihan order
- Mendekati jam makan, Beranda dan Menu menampilkan tiga pilihan (`order_ideas`). Asalnya struk Grab (`food_orders`) dan catatan uang yang kategorinya makan. Tidak ada tempat yang dikarang.
- Yang dimakan dua hari terakhir tidak ditawarkan, begitu juga yang biasanya lebih mahal dari sisa uang makan. Kalau sisanya belum bisa dihitung, harganya tidak dipakai menyaring dan tidak disebut.
- Kalau riwayatnya kurang dari tiga, sisanya diisi masakan yang mereka kenal.
- "Order" menjadikannya menu dengan `is_ordered`, menyalin namanya, lalu membuka GrabFood lewat alamat yang dipakai Grab di situsnya sendiri. Grab tidak punya alamat resmi untuk langsung ke satu tempat. DW tidak memesan dan tidak membayar.
- Menu yang diorder tidak masuk daftar belanja dan tidak dianggap masakan rumah.
- "Bukan ini" menyembunyikan pilihan itu tujuh hari. Tiga kali dalam 60 hari berarti disembunyikan terus selama itu.

## Barang rutin
- DW belajar sendiri berapa hari satu barang habis: nilai tengah jarak dari dibeli sampai "Habis" ditekan, atau sampai dibeli lagi. Baru dipakai setelah ada dua jarak, sebelumnya layar menulis "DW masih belajar" dan tidak menyebut hari.
- Dibeli itu artinya dicentang di daftar belanja, ada di struk, atau "Baru beli" ditekan. Barang yang dibeli di tiga hari berbeda ikut dipelajari tanpa dipilih.
- Sehari sebelum perkiraan habis (dua hari kalau lebih dari sepuluh hari), barangnya masuk daftar belanja sendiri dan ditandai "Biasanya sekarang habis" (`fill_shopping`). Menghapusnya berarti masih ada, dan DW menunggu beberapa hari.
- Selama masih belajar, DW sesekali bertanya "Galon masih ada?", satu barang sekali tanya dan paling cepat empat hari sekali untuk barang yang sama.
- `thing_key` di database harus sama dengan `thingOf` di HP. Tesnya membandingkan keduanya.

## Resep
- "Isi bahannya" meminta Claude mengisi bahan dan cara masak dari nama masakannya, buat dua orang (`recipe-help.ts`). Hasilnya dicek dulu, lihat `docs/keputusan/2026-12-27-resep-diisi-claude.md`.
- Menu yang belum punya bahan ditampilkan di atas daftar belanja. Menu yang diketik sendiri memakai resep yang namanya sama.

## Daftar belanja
- Bahan dari resep di menu yang belum lewat, sampai lusa, langsung tampil di daftar dengan tulisan "Dari menu". Bahan itu dihitung di HP (`composeList`), baru disimpan setelah dicentang atau diubah. Jadi kalau menunya ganti, daftarnya ikut ganti.
- "Ayam 1 ekor" dan "Ayam 2 kg" dianggap barang yang sama (`thingOf`).
- Yang baru dibeli tiga hari terakhir dianggap masih ada di rumah, bumbu dan minyak 30 hari. Menghapus bahan dari menu artinya barangnya masih ada.
- "Belanja selesai" mengisi jumlahnya kalau semua yang dicentang ada harganya, lalu mencatat satu pengeluaran lewat `record_purchase`. Kalau struk atau email bank sudah mencatatnya, "Coret dari daftar aja" cuma mengosongkan yang dicentang.
- Yang selesai dibeli tidak dihapus, cuma diberi `cleared_at`. Tiga hari terakhir tampil di "Baru dibeli" dan bisa dibalikin.
- Harga diambil dari foto struk, lewat `record_receipt_items`. Yang ada di daftar sekalian ditandai sudah dibeli. Struk yang dibatalkan harganya tidak dipakai. Barangnya balik ke daftar lewat `putBackBought`.
- Yang disimpan harga satu barang, atau satu kilo buat barang timbangan. Kalau beratnya tidak ditulis di daftar, dipakai yang dibayar terakhir kali.
- Kalau daftarnya lebih mahal dari yang bisa dipakai, DW menawarkan resep yang lebih murah buat menu yang belum lewat, paling banyak dua (`cheaper-swaps.ts`). Hematnya = bahan yang keluar dari daftar - bahan yang harus ditambah. Bahan yang sudah dicentang, sudah di rumah, atau dipakai menu lain tidak dihitung hemat.
- Resep tidak ditawarkan kalau hematnya di bawah Rp5.000, atau lebih dari sepertiga bahan tambahannya belum ada harganya. Yang belum ada harganya disebut.
- Menunya baru berubah setelah tombolnya ditekan.
- Harga dicocokkan dari nama yang sama, lalu dari kata di namanya tanpa jumlah dan satuan. Karena itu selalu ditulis "sekitar" dan "kira-kira".

## Pengingat
- Jam pengingat harian boleh lebih dari satu. Kalau cuma satu, `daily_times` dikosongkan dan jamnya diambil dari `start_at`.
- `is_urgent` berarti dikabari tepat jamnya. Sisanya masuk ringkasan jam 07.00 dan 20.00.
- Kabar ke HP lewat web push, satu langganan per HP di `push_subscriptions`. Yang dikabarin dan cara memasangnya di `docs/notifikasi.md`.
- Kabar yang telat masih dikirim sampai 15 menit. `push_deliveries` memastikan tiap kabar cuma sekali per HP.
- iPhone cuma bisa dikabari kalau DW dibuka dari ikon di Layar Utama.
- Keluar dari DW memutus kabar ke HP itu.
- Menghapus pengingat hanya mengisi `is_active` dengan `false`, supaya catatan notifikasinya tidak kehilangan induk.
- Tanggal penting adalah pengingat tahunan jam 08.00 dengan kategori `tanggal_penting`.

## Sehat
- Setelah jam 18.00, target minum yang belum tercapai disorot supaya bisa saling mengingatkan.
- Kategori berat memakai batas Asia-Pasifik, dan tensi memakai acuan umum AHA dan Kemenkes. Keduanya tabel tetap di kode.
- Selama mode hamil menyala, target berat dan program olahraga disembunyikan untuk semua yang jenis kelaminnya bukan pria. Keduanya dibuat untuk menurunkan atau menaikkan berat orang yang tidak hamil. Tensi 140/90 ke atas waktu hamil disuruh periksa segera.
- Hitungan siklus memakai ovulasi 14 hari sebelum haid berikutnya. Usia kehamilan dihitung dari hari pertama haid terakhir, perkiraan lahir 280 hari kemudian.
- Perkiraan waktu ke berat ideal memakai 0,5 kg per minggu dan bukan jaminan.
- Program olahraga disusun per hari, kategori berat, dan jenis kelamin. Kategori yang lebih berat memakai gerakan yang ringan untuk lutut. Tahapnya dihitung dari catatan olahraga pertama dan naik tiap dua minggu.
- Tiap gerakan ditunjukkan dengan gambar bergerak, karena Denny dan Wulan bingung kalau cuma teks. Teksnya cuma nama dan jumlah. Gambarnya di `public/moves`, daftarnya di `exercise/pictures.ts`, lisensinya CC BY-SA 4.0 dan sumbernya wajib tetap ditulis di halaman Olahraga.
- Tiap gerakan wajib punya gambar yang pas, karena gambar yang salah bisa bikin cedera. Gambar jalan dirangkai dari dua gambar di kumpulan yang sama, dan naik-turun tangga memakai gambar naik satu pijakan. Bicycle crunch cuma satu gambar diam, karena gambar lainnya tidak jelas memperlihatkan ganti kaki.
- Kalau HP disetel mengurangi gerakan, yang tampil posisi awal dan akhir berdampingan.
- Nama gerakan di `moves.ts` jangan diganti. Nama itu yang tersimpan di database dan dipakai untuk mengenali gerakan yang sudah dicentang, juga di aplikasi Android.
- `duration_minutes` hanya perkiraan: 3 detik per repetisi dan 0,6 detik per langkah.
- Hari berturut-turut tidak putus hanya karena hari ini belum dicatat.

## Jalan-jalan
- "Sudah jalan" mencatat biayanya sebagai uang keluar dan menyimpan id transaksinya di rencana. Kalau rencananya dibuka lagi, transaksinya ikut dihapus. Kalau menyimpan rencananya gagal, transaksi yang baru dibuat dibatalkan supaya tidak tercatat dua kali.

## Peta
- Lokasi hanya terkirim selama DW terbuka, dan hanya dari HP yang menyalakannya. Browser tidak bisa mengirim lokasi di latar belakang.
- Posisi dikirim setiap pindah 50 meter atau 90 detik. Tabel `locations` hanya menyimpan posisi terakhir, satu baris per orang. Tidak ada jejak perjalanan.
- `arrived_at` tetap selama masih di radius 100 meter, dan diisi ulang waktu pindah.
- Posisi 0,0 berarti orangnya belum pernah berbagi.
- 8 meter per detik dianggap di jalan. Menginap berarti sudah 5 jam di satu tempat dan sampai antara jam 20.00 dan 05.00.
- Peta dan pencarian memakai Google Maps dengan `VITE_GOOGLE_MAPS_KEY`. Tanpa kunci itu, petanya tidak muncul, tapi daftar tempat, tempel link, dan rute tetap jalan.
- Kuncinya terlihat di browser, jadi wajib dibatasi ke alamat DW dan ke Maps JavaScript API serta Places API (New).
- Pencarian memakai token sesi dan hanya meminta `location`, supaya biayanya tetap di kelas termurah. Nama tempat diambil dari saran pencariannya.
- Link pendek `maps.app.goo.gl` tidak bisa dibaca dari browser. Itu butuh server.

## Dokumen
- Menyimpan: berkas naik dulu, baru barisnya dicatat. Menghapus: barisnya dulu, baru berkasnya. Jadi yang tampil di daftar selalu punya berkas.
- Berkas yang tertinggal karena internet putus dicari `stray_document_files` dan dibersihkan sehari kemudian, waktu ada dokumen yang disimpan.
- Mengubah dokumen gagal kalau isinya sudah diubah dari HP lain, supaya halaman yang baru ditambah tidak ikut hilang.
- Waktu lima menitnya habis, dokumen yang sedang dilihat ditutup dan PIN ditanya lagi. Isian yang sedang diubah tetap ada di baliknya.
- `delete` di dalam fungsi database wajib memakai `where`, karena Supabase menolak yang tanpa itu. Tes di sini tidak menangkapnya.
- Berkasnya baru diunduh waktu dokumennya dibuka, dan tidak disimpan di HP.
- Dokumen tidak ikut salinan data di Pengaturan. Pakai **Kirim atau simpan** di dokumennya.
- Alasannya di `docs/keputusan/2026-12-29-dokumen-penting.md`.

## Riwayat dan salinan data
- Riwayat diisi trigger di database. Aplikasi hanya membaca.
- Supabase memberi paling banyak 1.000 baris sekali minta. Hitungan saldo dan salinan data memakai `unwrapAll`, yang meminta lagi sampai habis.
- Salinan data tidak memuat lokasi.

## Pemasangan
- Cara memasang dan kunci Google Maps ada di `docs/pasang-web.md`.
- Header keamanan ditentukan di `config/security-headers.ts`, dan `vercel.json` harus berisi hal yang sama. Tesnya gagal kalau berbeda. Kalau menambah layanan luar, ubah dua-duanya.
- Alamat database ada di `config/database-url.ts`, karena alamat itu memang terlihat di aplikasi. Yang diisi di Vercel cuma kunci publiknya.
- `public/recover-start.js` membuka ulang DW sendiri kalau berkasnya belum sampai setelah versi baru dipasang. Disalin dari maryam-app.

## Aplikasi Android lama
- Kodenya ada di riwayat git sampai `feat/home-and-money`. Aplikasi yang sudah terpasang tidak bergantung pada repo ini, cuma pada database.
- `SETUP_NOTIFIKASI.md` menjelaskan pengingat yang masih dipakai aplikasi itu.
