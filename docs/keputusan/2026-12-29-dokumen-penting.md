# Dokumen penting di DW, 29 Desember 2026

**Denny:** "saya mau juga taro hal hal penting seperti ktp dan sebagainya, sebagai backup, dan bisa lihat langsung dari apps dw ini, jadi gak perlu ubek2 file buat nyari dokumen".

Ini mengubah satu hal dari keputusan sebelumnya, "yang rahasia tidak masuk DW sama sekali". Fotonya sekarang boleh, tapi cuma di tempat khusus ini. Nomornya tetap tidak ditulis sebagai teks, karena teks ikut ke pencarian, kabar, dan obrolan.

**Penjagaannya ada di database, bukan di layar.**
- Berkasnya di tempat simpan `documents` yang tertutup di Supabase Storage. Cuma akun yang ada di `profiles` yang bisa membuka, menambah, dan menghapus.
- Satu aturan pembatas (`documents_household_only`) tetap berlaku walaupun suatu hari ada aturan lain yang terlalu longgar.
- Berkas yang sudah masuk tidak bisa ditimpa. Mengganti foto berarti menambah yang baru lalu melepas yang lama.
- Semua lewat `can_open_documents()`, jadi kunci tambahan cukup dipasang di satu fungsi itu.

**Tidak ada tautan ke berkasnya.** DW mengunduhnya dengan login orang itu, menampilkannya dari memori, dan tidak menyimpannya di HP. Begitu lembarnya ditutup, hilang. Waktu DW pindah ke latar belakang, isinya disembunyikan supaya tidak terlihat di daftar aplikasi.

**Tidak pernah ke Claude, kabar, atau Riwayat.** Obrolan dan kotak catatan mengirim foto ke Claude, jadi dokumen punya pintu masuk sendiri. Tabelnya tidak dipasangi pencatat Riwayat. Di pencarian yang muncul cuma nama dokumennya.

**DW salinan, bukan satu-satunya.** Cadangan harian Supabase tidak memuat berkas di Storage, dan paket gratisnya tidak punya cadangan harian sama sekali. Dicek 29 Desember 2026 di dokumentasi Supabase, Database Backups. Karena itu halamannya mengingatkan supaya yang asli tetap disimpan, dan tiap dokumen punya **Kirim atau simpan**.

**Foto digambar ulang dulu.** Sisi panjangnya paling besar 3.000 piksel, cukup untuk dicetak. Lokasi dan data kamera yang menempel di fotonya ikut hilang. PDF disimpan apa adanya, paling besar 10 MB.

**PDF digambar dengan `pdfjs-dist`** (Mozilla, Apache 2.0). iPhone cuma menampilkan halaman pertama kalau PDF ditempel langsung di halaman, dan Android tidak selalu bisa. Pustakanya baru diunduh waktu PDF pertama dibuka.

**Tanggal habis tidak disimpan di sini.** Tempatnya di Hal penting, supaya pengingatnya cuma satu. Setelah Hal penting terpasang, dokumen bisa menawarkan untuk membuatkannya.
