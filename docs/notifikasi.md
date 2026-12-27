# Notifikasi

DW mengabari kedua HP begitu ada kejadian, ditambah kabar yang ada jamnya. Kabar uang disampaikan Joji, sisanya Jejen.

## Yang dikabarin

| Pilihan di Pengaturan | Kapan |
|---|---|
| Pengingat tepat waktu | di jamnya, juga waktu jam tenang |
| Ringkasan | 07.00 buat hari ini, 20.00 buat besok |
| Uang masuk dan keluar | begitu tercatat |
| Perlu dipilih | waktu DW ragu ini uang apa |
| Pos hampir habis | waktu terpakai 80%, dan waktu habis |
| Tagihan | tiga hari sebelumnya dan di harinya, kalau belum dibayar, juga kalau jatuhnya di bulan berikutnya |
| Minta persetujuan | waktu ditanya dan waktu dijawab |
| Belanja | daftarnya nambah, atau semua sudah dibeli |
| Menu | 09.00 menu hari ini, atau 15.00 kalau belum ada |
| Olahraga | di jam biasanya, kalau belum gerak. Tidak dikirim waktu sedang hamil |
| Minum | 10.00, 13.00, 16.00, 19.00, kalau dua jam belum minum dan targetnya belum tercapai |
| Tanggal penting dan dokter | seminggu, sehari, dan di harinya |
| Catatan, pengingat, dan jalan-jalan | begitu ditambah |

## Aturannya
- Yang kamu lakukan sendiri tidak dikabarin ke kamu. Yang dicatat dari email bank dikabarin ke dua-duanya.
- Kalau DW ragu, yang dikirim cuma pertanyaannya, bukan sekalian kabar uangnya.
- Yang datang bersamaan digabung jadi satu per kucing. Yang dibatalkan sebelum terkirim tidak dikabarin.
- Waktu jam tenang (bawaannya 22.00 sampai 06.00) semua ditahan sampai pagi, kecuali pengingat tepat waktu.
- Angka kesehatan dan isi catatan tidak pernah ikut. Jumlah uang bisa disembunyikan.
- Kabar baru harus punya pilihannya sendiri: tambahkan di `SWITCHES` (`message.ts`) dan di `messages.settings.kinds`. Tesnya gagal kalau cuma salah satu.

## Cara kerjanya
- Pemicu di tabel mencatat kejadian ke `push_events`, lalu membangunkan fungsi `send-web-push`. Kalau gagal, catatannya tetap tersimpan dan kabarnya disusul paling lama semenit.
- `push_tick()` jalan tiap menit buat yang ada jamnya.
- `push_facts()` mengumpulkan semua yang perlu diketahui, dan `plan.ts` memilih kabarnya. Isinya tidak disimpan di mana-mana.
- `push_deliveries` memastikan satu kabar cuma sampai sekali di tiap HP.
- Kejadian dihapus setelah dua hari, catatan terkirim setelah 60 hari.

## Memasang dari awal
1. Jalankan `supabase/migrations/20261227200000_web_push.sql`, `20261227230000_all_notifications.sql`, lalu `supabase/functions/send-web-push/schedule.sql`, di SQL Editor.
2. Pasang fungsi `send-web-push` dengan `verify_jwt` mati. Fungsinya memeriksa sendiri teks rahasia yang dikirim jadwalnya. Pilihan ini bisa menyala lagi sendiri setiap fungsinya dipasang ulang.

Tidak ada kunci yang perlu dibuat atau disalin. Teks rahasianya dibuat database, dan pasangan kuncinya dibuat fungsi itu sendiri waktu pertama jalan.

## Di HP
- Android: buka Pengaturan di DW, nyalakan "Kabari di HP ini", lalu tekan "Coba notifikasi".
- iPhone butuh iOS 16.4 ke atas. Buka DW di Safari, tekan Bagikan, lalu Tambah ke Layar Utama. Buka DW dari ikonnya, baru nyalakan "Kabari di HP ini".
- Aplikasi Android lama punya empat jadwal sendiri. Selama jadwal itu menyala, pengingatnya bunyi dua kali.

## Membatalkan
`select cron.unschedule('send-web-push');` menghentikan semuanya. Data lain tidak tersentuh.
