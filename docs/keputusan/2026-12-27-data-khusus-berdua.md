# Data khusus berdua, 27 Desember 2026

Belum terpasang. Menunggu persetujuan Denny.

**Yang ditemukan:** beberapa tabel dan tampilan lama bisa dibuka tanpa login. Izinnya sudah dicabut hari itu juga. Yang belum: aturan di tabel lama masih mengizinkan semua yang bisa masuk, dan tampilan lama berjalan dengan hak pemilik database, jadi melewati aturan tabelnya.

**Yang diusulkan** (`proposals/household-only`)
- Setiap tabel mendapat satu aturan tambahan: hanya orang yang ada di `profiles`. Aturan lama tidak dihapus, jadi keduanya harus lolos.
- Tabel yang aturannya masih mati dinyalakan. Denny dan Wulan tetap bisa melakukan semua yang sekarang bisa.
- Tampilan ikut aturan tabelnya.
- Tabel dan fungsi baru tidak lagi otomatis terbuka tanpa login. Yang memang perlu dibuka harus ditulis di migrasinya.

**Penjagaan waktu dijalankan:** kodenya menghitung isi yang terlihat oleh Denny dan Wulan sebelum dan sesudahnya. Kalau ada yang beda, semuanya dibatalkan.
