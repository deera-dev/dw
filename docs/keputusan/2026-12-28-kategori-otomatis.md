# Kategori terisi sendiri, 28 Desember 2026

**Permintaan Denny:** "jenis transaksinya bisa automasi juga ga si? buat kategori baru pun ga masalah".

**Claude boleh menebak dari nama toko.** Denny: "Boleh, pakai Claude". Batasnya: hanya nama toko dan daftar kategori yang dikirim, sekali untuk tiap toko baru. Jumlah, rekening, dan nama orang tidak ikut.

**Yang tidak pasti nama toko tidak dikirim.** Nama toko dan nama orang sering tidak bisa dibedakan, jadi hanya yang punya tanda usaha yang lewat. Akibatnya beberapa toko ditanyakan ke mereka, dan itu lebih baik daripada nama orang ikut terkirim.

**Kategori baru dari daftar tetap, bukan karangan Claude.** Kalau bebas, kategorinya cepat menumpuk dan rencana per pos jadi berantakan.

**Jalannya di server** (`supabase/functions/sort-shops`), dibangunkan database waktu ada toko baru dan sekali tiap jam untuk yang tertinggal. Jadi tetap jalan walau tidak ada yang membuka DW. Kuncinya memakai rahasia yang sama dengan pengirim notifikasi, dan **Verify JWT** harus mati.

**Uang masuk tidak ikut ditebak Claude.** Pengirimnya hampir selalu orang.
