# Email bank jadi transaksi, 27 Desember 2026

**Permintaan Denny:** "untuk transaksi bisa otomatis terisi sendiri tanpa manual gimana kabarnya?"

**Yang dipilih**
- Email transaksi dari bank diteruskan dari Gmail ke satu alamat DW. Tidak ada login bank, jadi DW tidak bisa membuka rekening atau memindahkan uang.
- Alamatnya di Cloudflare Email Routing dengan satu Worker. Gratis, dan email tidak lewat layanan lain.
- Yang dikirim ke database cuma bank, arah, jumlah, nama toko, dan jamnya. Alamat email dan nomor email dikirim sebagai hash. Isi email tidak disimpan di mana pun.

**Yang tidak dipilih**
- Layanan yang minta login bank: menyimpan akses ke rekening.
- Layanan penerima email pihak ketiga: isi email bank lewat di sana.
- Skrip di dalam Gmail: butuh izin membaca seluruh kotak surat, dan harus dipasang di dua akun.

**Penjagaan**
- Hanya email yang lolos DMARC menurut Cloudflare, dari pengirim di daftar `BANKS`, yang dibaca. Daftarnya di pengaturan Worker, bukan di repo.
- Email yang berisi kode, kabar masuk perangkat, dan transaksi gagal dibuang sebelum apa pun dikirim.
- Worker masuk ke database lewat `record_bank_mail` dengan satu kunci acak. Kunci itu cuma bisa menambah catatan, tidak bisa membaca apa pun. Yang disimpan cuma hash-nya, dan `renew_mail_key()` membuat kunci lama mati. Karena itu fungsi ini memang terbuka tanpa login.
- Email bank yang ada jumlahnya tapi bentuknya belum dikenal tidak dicatat. Jumlahnya kelihatan di "Catat otomatis".

**Serba otomatis**
- Denny, 27 Des 2026: "emang akunnya gabisa otomatis?" dan "minimalkan catat atau ketik manual, saya mau serba otomatis aja".
- Email yang jelas langsung tersimpan. Akun dibuat DW, kategori ditebak DW, dan keduanya bisa diganti kapan saja. Baris yang tersimpan sendiri ditandai "Otomatis".
- Saldo akun buatan DW tidak ditebak. Diisi sekali sesuai aplikasi bank, dan sampai itu tidak ikut dijumlah.
- Bank yang sama di dua Gmail jadi dua akun, karena bisa dua rekening. Kalau ternyata satu, pilih akun yang sama di "Catat otomatis".
- Tebakan kategori memakai daftar kata di database, bukan Claude. Izin Denny untuk AI hanya untuk kotak catatan, bukan email bank.

**Belajar dari jawaban**
- Kategori yang diganti di transaksinya diingat untuk toko itu.
- Isi saldo dan kirim uang ke akun sendiri jadi pindah uang tanpa ditanya, kalau namanya nama Denny atau Wulan.
- Denny, 28 Des 2026: "pencatatan transaksi otomatis banyak jadi double, karena ada transfer masuk dan transfer keluar, ada pindah dana segala macem". Sejak itu nama yang menentukan, juga yang disensor. Denny setuju: "nah iya gitu aja, karena nama kita kan ga bakal berubah". Jumlah dan waktu hanya dipakai buat menggabungkan dua email dari pindah yang sama.
- Tarik dan setor tunai jadi pindah uang dengan akun tunai. Kalau belum ada, akunnya dibuatkan.

**Dicocokkan dengan email asli (27 Des 2026)**
- Atas izin Denny, bentuk email dari Gmail Denny dibaca. Tidak ada isinya yang disimpan. Contoh di tes memakai nama dan angka karangan.
- Yang terbaca: QRIS, transfer sesama bank, transfer ke bank lain, virtual account, isi dompet digital, tarik dan setor tunai, belanja kartu online, dan uang masuk di bank yang mengabarkannya.
- Biaya transfer ikut dihitung. Transaksi gagal dilewati.
- Untuk virtual account, yang diingat nama produknya dan nama pemiliknya. Jadi isi saldo sendiri dan isi saldo orang lain tidak tertukar.
- Email dari bank dan dompet digital yang dipakai Wulan juga sudah dicocokkan, dari contoh yang Wulan teruskan sendiri. Gmail Wulan tidak dibuka.
- Kirim uang ke orang mencatat nama banknya juga, kalau emailnya menulis itu. Dua rekening atas nama yang sama jadi tidak tertukar waktu "Pindah uang" diingat.
- Struk dari toko atau aplikasi belanja tidak dibaca kalau uang yang sama sudah dikabarkan banknya. Kalau dibaca juga, belanjanya tercatat dua kali.
- Kecuali struk yang dibayar lewat bank yang tidak mengabarkannya. Pengirimnya ditulis di `BANKS` dengan `paidWith`, dan hanya struk dengan cara bayar itu yang dicatat. Cara bayar lain dilewati, supaya tidak dobel. Struk pesanan yang sama hanya dicatat sekali, walau emailnya dikirim ulang.
- `BANKS` berisi alamat pengirim, bukan domainnya, supaya email promo tidak ikut.

**Kalau belanja yang sama juga difoto**
- Foto struk dan email bank digabung jadi satu kalau arah, jumlah, hari, dan akunnya sama. Mana pun yang datang duluan.
- Kalau akunnya beda atau belum diketahui, ditanyakan dulu di "Perlu dicek" dan belum dihitung dua kali.
- Tidak ketahuan kalau jumlah atau tanggal di struk beda dengan email, misalnya karena biaya tambahan. Itu jadi dua catatan.

**Yang tetap dicatat sendiri**
- Tidak semua bank mengirim email buat gesek kartu di toko atau uang masuk.
- Tidak semua dompet digital mengirim email transaksi. Yang tidak mengirim hanya ketahuan waktu saldonya diisi dari bank.

**Sudah terbukti (27 Des 2026)**
- Email asli dari satu bank lolos DMARC setelah diteruskan Gmail Denny, lalu tercatat. Gmail Wulan belum terbukti.

**Library:** `postal-mime` (MIT-0), membaca susunan email di dalam Worker. Tidak ikut ke aplikasi.
