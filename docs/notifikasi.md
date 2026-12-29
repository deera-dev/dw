# Notifikasi

DW yang mendatangi, bukan kalian yang harus rajin membuka. Dua kabar sehari sudah selesai dibaca di layar kunci, dan yang butuh jawaban cukup sekali tekan.

## Kabar pagi dan malam

| Jam | Isinya, urut dari yang paling penting |
|---|---|
| 07.00 | jadwal hari ini, tagihan sampai tiga hari ke depan dan yang lewat, menu, pertanyaan yang belum dijawab, paket yang dibayar tunai, belanjaan, tanggal penting besok dan seminggu lagi, yang baru ditambah |
| 20.00 | uang keluar hari ini, sisa pos yang dipakai atau tinggal dikit, uang masuk, jadwal dan menu besok, tagihan, pertanyaan yang belum dijawab, paket yang sampai, belanjaan, yang baru ditambah, lalu "Ada uang yang kelewat?" |

Dari urusan sehari-hari (`personal-messages.ts`, datanya dari `personal_facts()`), pagi ikut memuat jam berangkat, bawaan, tugas yang belum beres, dan surat atau servis yang mendekati tanggalnya. Malam memuat jam berangkat dan bawaan besok, isi koper yang belum siap, dan tugas yang belum beres. Surat dan servis disebut di hari pertama batas ingatnya, lalu seminggu sekali, lalu tiga hari dan sehari sebelumnya.

Kemungkinan hujan (`weather.ts`) disebut satu baris: pagi buat sisa hari sampai 21.00, malam cuma buat besok pagi jam 05.00 sampai 11.00, dan di kabar "Waktunya berangkat" kalau hujannya kena di jalan. Disebut hujan kalau peluangnya mulai 60% dan minimal 0,5 mm sejam. Datanya dari Open-Meteo, gratis tanpa daftar dan tanpa kunci. Yang dikirim ke sana cuma posisi rumah yang dibulatkan ke 0,1 derajat (sekitar 11 km), tanpa nama atau alamat. Kalau rumah belum disimpan di Peta, yang dipakai tengah kota Jakarta. Kalau Open-Meteo tidak menjawab dalam tiga detik, barisnya dilewati. Lisensinya CC BY 4.0, jadi sumbernya selalu ikut ditulis.

Pindah uang antar akun sendiri tidak dihitung uang keluar, termasuk yang masih ditanyakan. Baris yang kosong tidak ditulis. Pagi yang kosong tidak dikirim.

Pembagian uang bulanan disebut sekali di pagi setelah DW membaginya. Kalau saldo atau uangnya kurang, disebut tiap Senin.

Barang yang mau habis disebut di kabar pagi, dan pertanyaan "masih ada?" di kabar malam. Datanya dari `automation_report()`.

Tagihan dari email dan pos tagihan yang kata pertamanya sama dianggap satu, jadi disebut sekali.

## Uang yang kelewat
- Kabar malam membuka `/money/missed`. Di sana ada yang sudah tercatat hari itu, tombol "Nggak ada yang kelewat", isian jumlah yang tersimpan begitu kategorinya ditekan, dan tombol foto. Akunnya sudah terisi yang biasa dipakai.
- Jawabannya disimpan per hari di `money_day_checks`, berlaku buat berdua, jadi yang sudah dijawab satu orang tidak ditanyakan lagi.
- Di Android "Nggak ada" bisa ditekan langsung di notifikasinya.

## Isi dari bagian lain
Bagian lain menambah kabarnya lewat `Addition` (`additions.ts`): baris buat pagi dan malam, dan kabar yang berdiri sendiri. `situation.ts` membaca datanya dari fungsi database masing-masing. Fungsi yang belum ada, gagal, atau jawabannya aneh dianggap kosong (`orNothing`), jadi kabar lain tetap jalan.

## Yang langsung bunyi

| Pilihan di Pengaturan | Kapan |
|---|---|
| Pengingat tepat waktu | di jamnya, juga waktu jam tenang |
| Waktunya berangkat | 15 menit sebelum jam berangkat, buat jadwal yang ada lama jalannya. Ikut pilihan Pengingat tepat waktu, jadi jam tenang tetap bunyi |
| Tugas dan titipan | waktu dititipin, di jamnya, dan waktu yang dititipin selesai |
| Pertanyaan soal uang | waktu DW ragu ini uang apa |
| Minta persetujuan | waktu ditanya dan waktu dijawab |
| Uang masuk dan belanja besar | begitu tercatat. Besar berarti mulai dari batas setuju berdua |
| Tagihan | 09.00 di harinya dan sehari setelahnya, kalau belum dibayar |
| Acara dari email | dua jam sebelum jamnya: kereta, tiket, janji dokter |
| Mau order apa | setengah jam sebelum jam makan biasanya, tiga pilihan dari yang pernah dipesan. Tidak dikirim kalau menunya sudah dipilih |
| Pos hampir habis | waktu terpakai 80%, dan waktu habis |
| Olahraga | di jam biasanya, kalau sebulan terakhir pernah gerak dan hari ini belum. Tidak dikirim waktu sedang hamil |
| Minum | 11.00 dan 15.00, cuma buat yang tiga hari terakhir masih mencatat minum |

Yang lain (belanja, menu, catatan, pengingat, dan rencana baru) menunggu kabar pagi atau malam.

## Menjawab dari notifikasi
- Ketukan membuka `/money/question`, satu pertanyaan dengan jawabannya sebagai tombol. Alamatnya juga dititipkan di penyimpanan HP, supaya tetap kebuka kalau DW tadinya tertutup.
- Di Android ada tombol di notifikasinya buat "Setuju", "Belum dulu", "Udah minum", "Udah beres", dan "Nggak ada". Jawabannya langsung tersimpan tanpa membuka DW.
- iPhone tidak mendukung tombol di notifikasi web (dicek 28 Desember 2026 di caniuse, sampai iOS 27.3), jadi di sana selalu lewat ketukan.
- Tiap jawaban ditandatangani server buat satu orang dan satu hal. `push_answer()` cuma bisa dipanggil server.

## Aturannya
- Yang kamu lakukan sendiri tidak dikabarin ke kamu. Yang dicatat dari email bank dikabarin ke dua-duanya.
- Yang datang bersamaan digabung jadi satu per kucing, kecuali pertanyaan. Yang dibatalkan sebelum terkirim tidak dikabarin.
- Kalau DW ragu, yang dikirim cuma pertanyaannya, bukan sekalian kabar uangnya.
- Waktu jam tenang (bawaannya 22.00 sampai 06.00) semua ditahan sampai pagi, kecuali pengingat tepat waktu.
- Angka kesehatan dan isi catatan tidak pernah ikut. Tempat dan bawaan buat kontrol juga tidak, dan vaksin cuma disebut "vaksin". Jumlah uang bisa disembunyikan.
- Kabar baru harus punya pilihannya sendiri: tambahkan di `SWITCHES` (`message.ts`) dan di `messages.settings.kinds`. Tesnya gagal kalau cuma salah satu. Tanya dulu: harus langsung, atau cukup satu baris di kabar pagi dan malam (`letters.ts`)?

## Cara kerjanya
- Pemicu di tabel mencatat kejadian ke `push_events`, lalu membangunkan fungsi `send-web-push`. Kalau gagal, catatannya tetap tersimpan dan kabarnya disusul paling lama semenit.
- `push_tick()` jalan tiap menit buat yang ada jamnya.
- `push_facts()` mengumpulkan semua yang perlu diketahui, dan `plan.ts` memilih kabarnya. Isinya tidak disimpan di mana-mana.
- `push_deliveries` memastikan satu kabar cuma sampai sekali di tiap HP.
- Kejadian dihapus setelah dua hari, catatan terkirim setelah 60 hari.

## Memasang dari awal
1. Jalankan `supabase/migrations/20261227200000_web_push.sql`, `20261227230000_all_notifications.sql`, `20261228100000_daily_letters.sql`, `20261228140000_personal_assistant.sql`, lalu `supabase/functions/send-web-push/schedule.sql`, di SQL Editor.
2. Gabungkan isi foldernya jadi satu berkas dengan rolldown (ikut Vite), lalu pasang fungsi `send-web-push` dengan `verify_jwt` mati. Fungsinya memeriksa sendiri teks rahasia yang dikirim jadwalnya. Pilihan ini bisa menyala lagi sendiri setiap fungsinya dipasang ulang.

Tidak ada kunci yang perlu dibuat atau disalin. Teks rahasianya dibuat database, dan pasangan kuncinya dibuat fungsi itu sendiri waktu pertama jalan.

## Di HP
- Android: buka Pengaturan di DW, nyalakan "Kabari di HP ini", lalu tekan "Coba notifikasi".
- iPhone butuh iOS 16.4 ke atas. Buka DW di Safari, tekan Bagikan, lalu Tambah ke Layar Utama. Buka DW dari ikonnya, baru nyalakan "Kabari di HP ini".
- Aplikasi Android lama punya empat jadwal sendiri. Selama jadwal itu menyala, pengingatnya bunyi dua kali.

## Membatalkan
`select cron.unschedule('send-web-push');` menghentikan semuanya. Data lain tidak tersentuh.
