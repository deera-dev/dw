# DW gerak duluan, 28 Desember 2026

**Permintaan Denny:** "saya masih ngerasa aplikasi ini belum cukup membantu secara maksimal, tergantung rajin atau ngganya kita membuka aplikasi ini", lalu "Kerjain semuanya" untuk usulan menu, daftar belanja, dan rencana uang yang kepakai sendiri kalau mereka diam.

**Diam berarti setuju.** Dulu menu disarankan dan baru jadi setelah ditekan. Sekarang langsung diisi, ditandai "diisi DW", dan bisa diganti atau dikosongkan.

**Dijalankan di database, bukan di HP.** HP hanya bekerja kalau DW dibuka. `pg_cron` sudah dipakai untuk notifikasi, jadi tidak perlu fungsi baru yang harus dipasang.

**Pilihan orang selalu menang.** Dijaga pemicu di `meal_plans`, bukan di layar, karena menu juga ditulis dari kotak catatan dan obrolan.

**Tanpa Claude.** Masakannya dari yang sudah mereka kenal, jadi tidak ada biaya dan tidak ada masakan yang asing.

**Rencana uang baru dinyalakan setelah catatan transaksi yang dobel dibereskan.** File databasenya menolak jalan sebelum itu. Rencana dari catatan yang salah lebih buruk daripada tidak ada rencana. Hitungannya pindah dari HP ke database, supaya hanya ada satu hitungan.

**Barang rutin dan pilihan order,** dari cerita Denny: "kita sering bingung order makan apa di grabfood" dan "kita sering lupa harus belanja apa, tiba2 seperti susu sudah habis, galon sudah abis dll". Galon dan susu langsung ikut dipantau. Denny tidak pernah menghitung berapa lama habisnya, jadi DW belajar dari tombol dan struk, dan tidak menyebut hari sebelum punya dasar.
