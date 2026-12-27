# Asisten keuangan, 27 Desember 2026

**Permintaan Denny:** "dia juga bisa menjadi asisten keuangan, dia yang mengatur semua, harus ini harus itu, jangan beli ini boleh beli itu", lalu "dia asisten segala asisten, lengkap". Contoh layarnya dijawab "Bikin".

**Jawabannya dihitung di database, tanpa AI.** Fungsinya `purchase_advice`.

| Jawaban | Kapan |
|---|---|
| Boleh | harganya masuk "yang bisa dipakai" |
| Tunggu | belum cukup, tapi cukup di awal salah satu dari tiga bulan berikutnya |
| Jangan dulu | tiga bulan pun belum cukup. Bisa dijadikan target |
| Belum bisa jawab | belum ada rencana, catatan belum sebulan, uang bulan ini belum dibagi, atau ada 5 catatan atau lebih yang perlu dicek |

- **Yang bisa dipakai** = sisa pos dikurangi yang biasanya masih kepakai buat kategori lain di pos itu, dari hari ini sampai akhir bulan. Kategori tanpa pos memakai uang yang belum dibagi, dikurangi pos yang lebih. Uang tagihan tidak pernah ikut dihitung.
- **Biasanya** = nilai tengah dari paling banyak tiga bulan terakhir yang catatannya penuh. Nilai tengah dipilih supaya satu bulan yang aneh tidak mengubah patokan.
- **Sisa tiap bulan**, buat menghitung kapan sesuatu kebeli, juga nilai tengah: uang masuk dikurangi uang keluar, lalu dikurangi jatah target bulan ini.

**Aturan yang dipakai**
- Kalau dijawab jangan, tetap bisa dicatat. Kurangnya ditutup dari tempat yang uangnya cukup, atau dari uang bulan depan. Sesudah itu tidak diungkit lagi.
- Di atas Rp500.000 yang satu lagi harus setuju dulu, kecuali tagihan dan kategori yang dikecualikan. Batas dan kategorinya bisa diganti di Rencana. Yang menjaga aturannya `record_purchase`, bukan cuma layarnya.
- Uangnya uang bersama. Kalimatnya soal pos, bukan soal orang.

**Yang perlu diurus** dihitung `money_todo`, urut dari yang paling mendesak: tagihan hari ini atau besok, permintaan setuju, bagi uang, yang sudah disetujui, tagihan tiga hari lagi, pos yang lebih, belanja yang perlu ditahan, barang yang sudah waktunya, lalu catatan yang perlu dicek.
- Tagihan yang lewat lebih dari 7 hari tidak ditampilkan lagi, karena biasanya sudah dibayar tapi belum dicatat.
- Belanja diminta ditahan hanya kalau kurangnya minimal 5% dari jatah posnya. Yang disebut kategori yang paling jauh di atas biasanya.

**Yang tidak dilakukan:** memindahkan uang di rekening, menyarankan investasi atau utang.

**Kotak catatan:** "mau beli sepatu 480 ribu" dibuka sebagai pertanyaan. "Sepatu 480 ribu" tetap catatan belanja. Dibaca di HP, tanpa AI.
