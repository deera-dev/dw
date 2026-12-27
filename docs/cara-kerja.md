# Cara kerja dan alasannya

Kode tidak memakai komentar. Alasan yang perlu diketahui sebelum mengubah sesuatu ada di sini.

## Android dan papan ketik
- `useKeyboardBehavior`: sejak Expo SDK 53, Android memakai layar penuh sampai tepi. Kalau `behavior` di `KeyboardAvoidingView` selalu menyala, muncul ruang hitam dan isian tetap tertutup. Jadi `behavior` hanya diisi selama papan ketik terlihat.
- `BottomSheetModal` bukan `Modal` dari React Native. Di Android, `Modal` dibuka di jendela terpisah dan `KeyboardAvoidingView` di dalamnya sering tidak bekerja. Lembar ini digambar langsung di layar yang sama, dan tombol kembali Android ditangani sendiri.
- `KeyboardAvoidingView` cukup satu di `App.tsx`. Kalau dipasang lagi di dalam lembar, hitungannya bentrok dan isian paling bawah tertutup.

## Warna dan huruf
- Nilai warna ada di `shared/theme/colors.json`, dibaca oleh `tailwind.config.js` dan `shared/theme/colors.ts`. Jangan memakai variabel CSS: di beberapa HP Android variabel dari NativeWind gagal terbaca dan tulisan jadi hitam.
- Pakai `Text` dan `TextInput` dari `shared/ui/Text`, bukan dari `react-native`. Yang dari `react-native` tidak punya huruf dan warna bawaan aplikasi.
- Tebal huruf lewat `font-medium`, `font-bold`, dan `font-heavy`. Masing-masing memilih berkas huruf sendiri, karena Android tidak menebalkan huruf tambahan lewat `fontWeight`.
- Biru dan merah muda ditentukan dari akun yang masuk (`shared/lib/people.ts`), bukan dari nama di profil, jadi tetap benar kalau namanya diganti.
- `className` di `Animated.View` tidak selalu terbaca NativeWind, jadi isi yang bergerak memakai `style`.

## Di browser
- `Alert.alert` tidak melakukan apa-apa di browser, jadi pesan dan konfirmasi lewat `shared/lib/confirm.ts`.
- `Switch` dan pemilih tanggal bawaan juga tidak jalan di browser. `ToggleSwitch`, `DatePickerField`, dan `TimePickerField` punya penggantinya.
- Peta hanya untuk HP. `mapbox.web.ts`, `MapScreen.web.tsx`, dan `LocationSharing.web.tsx` menjaga supaya paket peta tidak ikut dibundel ke browser.
- `rnmapbox-maps.d.ts` mengganti tipe paket peta yang pernah tidak ikut terpasang di komputer lokal.

## Masuk
- Orang masuk dengan nama. `shared/lib/auth.ts` menambahkan akhiran email karena Supabase butuh email.
- `authStore.init` berhenti menunggu setelah 8 detik, karena sesi rusak di HP bisa membuat Supabase menunggu tanpa akhir.
- `signIn` tidak melempar kesalahan. Hasilnya dibaca dari `error` di store.

- "Ingat saya" menyimpan nama saja. `removeStoredPassword` menghapus kata sandi yang disimpan versi lama, dan dijalankan setiap aplikasi dibuka. Boleh dihapus setelah semua HP memakai versi baru.
- Kalimat kesalahan dibuat di `shared/lib/describeError.ts`. Pesan asli dari sistem tidak pernah ditampilkan.

## Data bersama
- `useRealtimeSync` mendengar perubahan tabel dan memuat ulang data yang terkait, supaya perubahan dari satu HP muncul di HP lain. Baru menyala setelah masuk.
- Riwayat diisi trigger di database. Aplikasi hanya membaca.
- Rentang tanggal di `useReminders` dibulatkan ke hari dan disimpan dengan `useMemo`. Kalau dihitung ulang setiap gambar layar, datanya dimuat terus tanpa henti.

## Tanggal
- Semua hitungan tanggal lewat `shared/lib/localDate.ts`, memakai jam di HP. `toISOString()` memakai UTC, jadi tengah malam WIB terbaca sebagai hari sebelumnya.

## Uang
- Saldo akun = saldo awal + uang masuk - uang keluar. Tidak disimpan sebagai angka, supaya selalu cocok dengan daftar transaksi.
- Sisa uang, sisa bulan ini, dan semua akun adalah tiga angka berbeda. Artinya di `glossary.md`.
- Tanggal transaksi baru dikirim dari HP. Kalau diserahkan ke database, transaksi sebelum jam 07.00 bisa masuk ke hari kemarin.
- Akun yang terisi sendiri di formulir adalah akun yang terakhir dipakai orang itu.
- Naik turunnya nilai investasi dicatat sebagai transaksi biasa.
- Akun yang masih punya transaksi tidak bisa dihapus, supaya transaksi lama tidak kehilangan akunnya.
- Jumlah harus lebih dari 0, dijaga database. Saldo awal boleh kosong atau minus.
- Rencana jalan-jalan yang ditandai selesai dan punya anggaran otomatis tercatat sebagai uang keluar. Kalau statusnya dikembalikan, transaksinya ikut dihapus.

## Sehat
- Kategori BMI memakai batas Asia-Pasifik, dan tensi memakai acuan umum AHA dan Kemenkes. Keduanya tabel tetap di kode.
- Satu gelas = 250 ml. Setelah jam 18.00, target minum yang belum tercapai disorot supaya bisa saling mengingatkan.
- Tensi boleh dicatat berkali-kali sehari.
- Hari beruntun tidak putus hanya karena hari ini belum dicatat.
- Program olahraga disusun per hari, kategori BMI, dan gender, semuanya tanpa alat. Kategori berat memakai gerakan rendah benturan.
- Fase program dihitung dari catatan olahraga pertama. Belum ada catatan berarti fase pertama.
- Gerakan ditulis dalam set dan repetisi, detik, langkah, atau anak tangga, bukan menit. `duration_minutes` di database hanya perkiraan: 3 detik per repetisi dan 0,6 detik per langkah.
- Perkiraan waktu ke berat ideal memakai 0,5 kg per minggu dan bukan jaminan.
- Hitungan siklus memakai ovulasi 14 hari sebelum siklus berikutnya. Usia kehamilan dihitung dari hari pertama haid terakhir, perkiraan lahir 280 hari kemudian.

## Peta
- Pengiriman posisi berjalan di `app/LocationSharing.tsx`, bukan di layar Peta, jadi tetap jalan waktu layar lain dibuka.
- Tabel `locations` hanya menyimpan posisi terakhir, satu baris per orang. Tidak ada jejak perjalanan.
- Posisi dikirim setiap pindah sekitar 50 meter atau 90 detik, supaya hemat baterai.
- `arrived_at` tetap selama masih di tempat yang sama, dan diisi ulang waktu pindah.
- Mematikan berbagi lokasi tidak menghapus posisi terakhir. Baris baru diisi 0,0 hanya kalau orangnya belum pernah berbagi.
- 8 meter per detik dianggap berkendara. Menginap berarti sudah 5 jam di satu tempat dan sampai antara jam 20.00 dan 05.00.
- Mapbox memakai urutan bujur lalu lintang.

## Makan
- Saran resep: favorit dapat nilai 50, ditambah jumlah hari sejak terakhir dimasak, paling banyak 30. Kalau sama, dipilih acak.

## Pengingat
- Jam pengingat harian boleh lebih dari satu. Kalau kosong, pengingat datang sekali sehari pada jam dibuat.
- Pengingat mendesak dikirim tiap 5 menit pengecekan, sisanya di ringkasan jam 07.00 dan 20.00. Cara memasangnya di `SETUP_NOTIFIKASI.md`.
