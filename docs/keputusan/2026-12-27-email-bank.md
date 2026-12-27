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
- Hanya email yang lolos DMARC menurut Cloudflare, dari domain di daftar `BANKS`, yang dibaca. Daftarnya di pengaturan Worker, bukan di repo.
- Email yang berisi kode, kabar masuk perangkat, dan transaksi gagal dibuang sebelum apa pun dikirim.
- Worker masuk ke database lewat `record_bank_mail` dengan satu kunci acak. Kunci itu cuma bisa menambah catatan, tidak bisa membaca apa pun. Yang disimpan cuma hash-nya, dan `renew_mail_key()` membuat kunci lama mati. Karena itu fungsi ini memang terbuka tanpa login.
- Email bank yang ada jumlahnya tapi bentuknya belum dikenal tidak dicatat. Jumlahnya kelihatan di "Catat otomatis".

**Belajar dari jawaban**
- Akun tiap bank ditanyakan sekali di "Perlu dicek", lalu diingat.
- Isi saldo dan kirim uang ke akun sendiri dijawab "Pindah uang" sekali, lalu diingat. Kalau dua bank sama-sama memberi kabar, pindahnya ketahuan sendiri.
- Tarik tunai jadi pindah uang ke akun tunai, kalau akun tunainya cuma satu.

**Belum pasti**
- Label yang dibaca di `read-mail.ts` disusun dari contoh karangan. Harus dicocokkan dengan bentuk email asli sebelum dipakai.

**Library:** `postal-mime` (MIT-0), membaca susunan email di dalam Worker. Tidak ikut ke aplikasi.
