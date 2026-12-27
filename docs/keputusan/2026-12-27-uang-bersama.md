# Uang bersama, 27 Desember 2026

**Permintaan Denny:** "oh uang disini kan uang bersama, jadi ga perlu tuh dipisah denny beli ini wulan beli itu"

**Akibatnya**
- Layar Uang tidak membagi, menjumlah, atau mewarnai apa pun menurut orang. Tidak ada nama pencatat di daftar transaksi, dan tidak ada pos milik satu orang.
- Batang pos memakai satu warna netral.

**Database tidak diubah**
- `transactions.recorded_by` tetap diisi, karena aplikasi Android lama dan Riwayat memakainya. Isinya juga dipakai untuk mengisi akun yang terakhir dipakai di HP itu.
- `pockets.owner_id` dan `pocket_categories.person_id` sudah telanjur ada, dibiarkan kosong. Fungsi `money_plan` dan `save_pocket` masih mengenalnya, tapi aplikasi selalu mengirim kosong.
