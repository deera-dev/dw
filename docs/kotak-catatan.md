# Kotak catatan

Satu kotak di Beranda untuk mencatat apa saja, diketik atau didikte. DW yang menaruhnya. Denny, 27 Desember 2026: "Boleh pakai AI", untuk kotak ini saja. Ringkasan dan hitungan lain tetap rumus di kode.

Status: kotaknya di Beranda (`src/app/capture`), pembaca di HP (`src/features/capture`), dan halaman Catatan sudah ditulis. Bagian AI dan tabelnya (`proposals/note-box`) belum dipasang dan menunggu persetujuan Denny. Langkahnya di `pasang-kotak-catatan.md`.

## Urutannya
1. Kalimat dibaca di HP dulu (`readNote`). Kalau setiap bagiannya jelas, AI tidak dipanggil dan tidak ada yang dikirim keluar.
2. Kalau ada satu saja yang tidak jelas, seluruh kalimat dikirim ke Edge Function, lalu ke AI.
3. Jawabannya diperiksa lagi di HP (`checkAnswer`): potongan kalimatnya memang ada, angkanya masuk akal, tanggalnya benar, dan jumlah uangnya memang tertulis. Bagian kalimat yang terlewat ikut dihitung belum ketaruh.
4. Yang tidak ketaruh jadi catatan biasa di Lainnya, Catatan. Tidak ada kalimat yang hilang.

Pembaca di HP sengaja kaku. Ragu berarti tidak dibaca, bukan ditebak. Contoh yang harus terbaca dan yang harus ditolak ada di `sample-notes.ts`. Setiap salah baca yang ketemu ditambahkan ke sana.

## Yang bisa ditaruh
| Catatan | Ditaruh ke | Sebelum tersimpan |
|---|---|---|
| Minum, rokok | Sehat | langsung, ada Batalkan |
| Menu makan | Makan | langsung, kecuali hari itu sudah ada menunya |
| Catatan bebas | Catatan | langsung, ada Batalkan |
| Uang keluar, masuk, pindah akun | Uang | ditunjukkan dulu |
| Berat, tensi, olahraga | Sehat | ditunjukkan dulu |
| Pengingat, obat, tanggal penting | Kalender | ditunjukkan dulu |
| Rencana dan tempat impian | Jalan-jalan | ditunjukkan dulu |

- Beberapa catatan dalam satu kalimat jadi beberapa baris. Kalau satu perlu ditunjukkan dulu, semuanya menunggu satu tombol Simpan.
- Yang masih bisa dua arti ditampilkan sebagai pilihan sekali tekan, misal jam 09.00 atau 21.00.
- Resep, tempat di peta, dan data kehamilan belum ditaruh otomatis. Jadi catatan biasa dulu.
- Tanggal dan jam memakai jam di HP. Jam tanpa keterangan: 7 sampai 11 dibaca pagi, 1 sampai 6 dibaca siang atau sore, dan pilihan lainnya ditawarkan. "Jumat" yang diucapkan di hari Jumat berarti minggu depan.

## Tidak hilang, tidak dobel
- Tulisan yang belum tersimpan disimpan di HP itu sampai ketaruh atau dihapus, jadi aman kalau DW tertutup.
- Setiap baris membawa id dari HP. Kalau koneksi putus lalu dicoba lagi, baris yang sudah masuk tidak tercatat dua kali.
- Kalau hanya sebagian yang masuk, sisanya ditunjukkan lagi untuk disimpan.

## Punya siapa
Selalu punya yang mencatat. Catatan badan milik pasangan tidak bisa disimpan dari akun orang lain, jadi masuk ke Catatan. Dia tinggal membukanya di HP-nya dan menekan "Taruh lewat kotak catatan".

Uang milik berdua. Baris uang tidak memakai nama atau warna orang, dan tebakan akun serta kategorinya dari yang terakhir dipakai berdua. Siapa yang mencatat tetap tersimpan di database.

## Hanya menambah
Isi catatan adalah data, bukan perintah. Kotak ini tidak punya jalan untuk menghapus atau mengubah catatan lama. "Hapus transaksi bensin" jadi catatan biasa dengan tautan ke halamannya. Batalkan hanya berlaku untuk yang baru saja ditambahkan kotak ini.

## Uang
Lewat jalan simpan yang sama dengan transaksi otomatis dari bank (`record_money_entry`), bukan menulis sendiri ke `transactions`. Selama jalan itu belum ada, kotak ini menambah ke `transactions` seperti formulir Catat transaksi. Kategori diambil dari kebiasaan yang sudah tercatat, bukan dari AI. AI tidak menghitung uang. Akun yang disebut tapi tidak dikenal harus dipilih dulu.

## Suara
Memakai tombol mikrofon di papan ketik HP, bukan tombol sendiri. Dicek 27 Desember 2026:
- iPhone: pengenalan suara dari browser rusak setelah dipakai sekali di iOS 27, juga waktu DW dipasang di layar utama (bugs.webkit.org 321436 masih terbuka, 326069). Dikte papan ketik mendukung bahasa Indonesia.
- Android: pengenalan suara di Chrome mengirim rekaman ke server. Yang diproses di perangkat baru ada di komputer.

## AI
- Dipanggil dari Edge Function, hanya untuk akun Denny dan Wulan. Kuncinya rahasia di Supabase, tidak pernah sampai ke HP.
- Yang dikirim: kalimatnya, tanggal dan jam, dan dua nama. Hanya kalimat yang tidak jelas buat pembaca di HP. Tidak ada saldo, akun, riwayat, atau data lain.
- Menunggu paling lama 20 detik. Lewat itu, putus, atau saldo habis: kalimatnya disimpan sebagai catatan dan bisa ditaruh nanti. Catatan sederhana tetap jalan.
- Paling banyak 500 huruf per catatan dan 100 panggilan per hari berdua.
- Penyedia dan modelnya diatur di server, jadi bisa diganti tanpa mengubah aplikasi.

## Catatan
Halaman di Lainnya, isinya catatan bebas dan yang belum ketaruh. Bisa diubah, dihapus, atau ditaruh lagi lewat kotaknya. Yang sudah ketaruh hilang dari daftar, dan muncul lagi kalau dibatalkan.

## Tabel baru yang diusulkan
- `notes`: isi, siapa yang mencatat, dan kapan ditaruh. Kalimat yang langsung ketaruh tidak disimpan di sini.
- `note_ai_usage`: tanggal dan jumlah panggilan, untuk batas harian. Biayanya dilihat di Console Claude.
