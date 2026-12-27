# Satu jalur untuk catatan uang, 27 Desember 2026

**Permintaan Denny:** transaksi masuk sendiri kalau bisa.

**Yang dipilih**
- Satu fungsi database untuk semua sumber, supaya aturan dobel, pindah uang, dan kategori cuma ada di satu tempat.
- Kabar yang ragu ditanyakan di "Perlu dicek", tidak ditebak diam-diam.
- `money_entries` hanya bisa dibaca dari aplikasi. Yang menulis cuma fungsinya.
- `record_money_entry_for` untuk layanan yang membaca email nanti, dan tidak bisa dipanggil dari aplikasi.
- Isi email atau notifikasi tidak disimpan. Yang disimpan cuma jumlah, toko, akun, dan waktunya.

**Belum ada**
- Penerima email dan notifikasi. Bentuk pesan aslinya harus dilihat dulu.
- Formulir transaksi masih menulis langsung. Begitu email menyala, formulir harus lewat jalur ini juga, supaya yang diketik setelah emailnya masuk tidak dobel.
