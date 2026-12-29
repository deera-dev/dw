# Email tagihan, paket, dan tiket, 28 Desember 2026

**Permintaan Denny:** "saya masih ngerasa aplikasi ini belum cukup membantu secara maksimal, tergantung rajin atau ngganya kita membuka aplikasi ini". Tawarannya: tagihan, tiket, pesanan, dan janji dokter yang datang lewat email masuk sendiri jadi pengingat atau jadwal. Jawabannya: "Kerjain semuanya".

**Yang dipilih**
- Worker, alamat, dan kunci email bank dipakai lagi. Denny tidak perlu memasang jalur kedua.
- Email dibaca dengan aturan, bukan Claude. Izin Denny untuk AI tidak mencakup email.
- Yang dikirim ke database cuma jenis, nama pengirim di DW, tanggal, tempat, jumlah, dan nama toko. Nomor pelanggan, nomor pesanan, dan kode booking dikirim sebagai hash. Isi email, tautan, dan nama barang tidak pernah dikirim. Barangnya bisa jadi kado.
- Yang punya tanggal jadi satu pengingat biasa, jadi kalender, Beranda, dan notifikasi langsung mengenalnya.
- Yang tidak jelas tanggalnya ditanya sekali, tinggal ditekan. Yang salah dihapus dari barisnya dan bisa dikembalikan.

**Uangnya tidak dicatat di sini.** Pembayaran sudah dikabarkan email bank. Struk tagihan cuma menutup tagihannya.

**Cara mengenali hal yang sama**
- Tagihan: nama penagih, nomor pelanggan, dan bulannya. Tagihan baru, peringatan, dan struknya mengubah satu catatan.
- Struk tanpa bulan menutup tagihan paling lama yang belum dibayar. Struk kedua dalam lima hari dianggap struk yang sama.
- Pesanan dan tiket: nomornya. Yang sudah dihapus atau selesai tidak dibuka lagi oleh email yang datang belakangan.
- Email yang lebih lama tidak mengubah kabar yang lebih baru.

**Cicilan** tidak dikirimi tagihan tiap bulan. Setelah satu bulan lunas, DW mengira tanggal bulan berikutnya dari tanggal yang sama dan menulis bahwa itu perkiraan. Sekali dihapus, DW berhenti mengira.

**Janji dokter** selalu ditulis "Janji dokter". Keperluannya tidak dikirim Worker, dan tempatnya tidak ikut di notifikasi.

**Dicocokkan dengan email asli.** Atas izin Denny, bentuk email di Gmail Denny dibaca, tanpa menyimpan isinya. Tagihan internet, cicilan, struk bayar tagihan, langganan aplikasi, toko online, dan struk pesan makanan terbaca. Gmail Wulan tidak dibuka.

**Belum terbukti:** tiket dan janji dokter. Dalam dua tahun terakhir tidak ada contohnya di Gmail Denny. Pembacanya mengikuti data tiket yang baku (`schema.org`), berkas kalender (`.ics`), dan susunan email berbahasa Indonesia yang umum.

**Yang tidak dibaca:** email lebih dari 1 MB, tagihan yang tanggal dan jumlahnya cuma ada di PDF, token listrik, dan semua email yang berisi kode masuk atau kata sandi.
