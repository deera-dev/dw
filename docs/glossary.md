# Istilah

Satu istilah punya satu nama Inggris. Nama tabel mengikuti database yang sekarang.

| Di layar | Di kode | Tabel | Catatan |
|---|---|---|---|
| Transaksi | `transaction` | `transactions` | `type`: `pemasukan`, `pengeluaran` |
| Uang masuk | `income` | | nilai lama `pemasukan` |
| Uang keluar | `expense` | | nilai lama `pengeluaran` |
| Akun | `account` | `accounts` | tempat uang: rekening, tabungan, tunai. Bukan akun untuk masuk. |
| Saldo awal | `initialBalance` | `accounts.initial_balance` | dihitung mundur dari saldo sekarang, tidak ditampilkan |
| Saldo sekarang | `currentBalance` | | saldo awal ditambah semua yang tercatat di akun itu |
| Saldo belum diisi | `isBalanceUnknown` | `accounts.is_balance_known` | akun yang dibuat DW dari email bank. Tidak ikut dijumlah sampai saldonya diisi |
| Kategori tebakan | `isCategoryGuessed` | `money_entries.is_category_guessed` | kategori yang dipilih DW dari nama toko, belum dibetulkan siapa pun |
| Sisa uang | `balance` | `v_current_balance` | semua uang masuk dikurangi semua uang keluar, tanpa saldo awal akun |
| Sisa bulan ini | `cashFlow` | | uang masuk dikurangi uang keluar bulan ini |
| Semua akun | `totalBalance` | | jumlah saldo semua akun, termasuk saldo awal |
| Pindah uang | `transfer` | `account_transfers` | antar akun sendiri. Bukan uang masuk atau keluar |
| Catatan uang | `moneyEntry` | `money_entries` | satu kabar tentang uang, dari kotak catatan, email, atau notifikasi. Bisa jadi transaksi, pindah uang, atau digabung |
| Sudah dicek hari ini | `dayCheck` | `money_day_checks` | jawaban "Ada uang yang kelewat?" untuk satu hari, berlaku buat berdua |
| Perlu dicek | `needsReview` | `money_entries.status` | `reason`: `category`, `account`, `possible_double`, `possible_transfer` |
| Aturan kategori | `categoryRule` | `category_rules` | toko atau kata yang selalu masuk satu kategori |
| Tebakan kategori | `shopCategory` | `shop_categories` | kategori yang ditebak Claude untuk satu toko. `status`: `waiting`, `sent`, `answered`, `unknown`, `declined` |
| Rencana uang | `moneyPlan` | `budget_settings` | dihitung fungsi `money_plan` |
| Uang sendiri, orang lain | `knownParty` | `known_parties` | nama di email bank yang pernah dijawab akun sendiri atau orang lain |
| Email bank | `mailOrigin` | `mail_origins` | satu bank yang mengirim ke satu kotak surat, dan akun yang dimaksud |
| Dari email | `mailItem` | `mail_items` | tagihan, paket, tiket, atau janji yang diisi DW dari email. `asking` artinya tanggalnya belum jelas |
| Yang sudah hafal | `transferRule`, `categoryRule`, `knownParty` | `transfer_rules`, `category_rules`, `known_parties` | jawaban di "Perlu dicek" yang diingat untuk berikutnya |
| Pos | `pocket` | `pockets` | jatah uang untuk satu keperluan. Jenisnya `spending`, `bill`, `goal` |
| Kategori di pos | `pocketCategory` | `pocket_categories` | kategori transaksi yang mengurangi pos itu |
| Jatah | `allocated` | `pocket_allocations` | uang yang dibagi ke satu pos untuk satu bulan |
| Belum dibagi | `unassigned` | | uang yang belum punya pos |
| Belum masuk pos | `unsorted` | | uang keluar yang kategorinya belum punya pos |
| Sisa akhir bulan | `leftover` | `pockets.leftover` | `return` ke belum dibagi, `carry` ikut bulan depan |
| Boleh beli? | `purchaseAdvice` | | jawaban `yes`, `wait`, `no`, `unknown`, dihitung fungsi `purchase_advice` |
| Yang bisa dipakai | `room` | | sisa pos dikurangi yang biasanya masih kepakai buat kategori lain di pos itu |
| Pembelian | `purchase` | `purchases` | barang yang ditunggu, menunggu disetujui, atau sudah dibeli |
| Menu diisi DW | `filledMeal` | `meal_plans.filled_by_dw_at` | menu yang diisi database karena kosong. Tandanya hilang begitu orang mengubahnya |
| Barang rutin | `staple` | `staples` | barang yang selalu dibeli lagi. Tanda habis, baru beli, dan masih ada tersimpan di `staple_signs` |
| Pilihan order | `orderIdea` | | tiga pilihan dari `food_orders` dan catatan uang. Yang ditolak tersimpan di `order_skips` |
| Pembagian otomatis | `planFill` | `plan_fills` | bulan yang uangnya dibagi DW karena tidak ada yang membagi |
| Daftar belanja | `shoppingItem` | `shopping_items` | yang mau dibeli, juga bahan dari menu. Yang sudah dibayar diberi `cleared_at` |
| Harga barang | `itemPrice` | `item_prices` | harga satu barang dari struk terakhir, dipakai buat mengira-ngira belanja |
| Batas setuju berdua | `agreementAbove` | `assistant_settings` | di atas harga ini, yang satu lagi harus setuju dulu |
| Yang perlu diurus | `todo` | | tagihan, pos yang lebih, belanja yang perlu ditahan. Dihitung fungsi `money_todo` |
| Menu makan | `mealPlan` | `meal_plans` | |
| Resep | `recipe` | `recipes` | |
| Pengingat | `reminder` | `reminders` | kategori dan pengulangan memakai nilai lama berbahasa Indonesia |
| Berat badan | `weightLog` | `weight_logs` | |
| Tensi | `bloodPressureLog` | `blood_pressure_logs` | |
| Minum | `waterLog` | `water_logs` | |
| Olahraga | `exerciseLog` | `exercise_logs` | |
| Rokok | `smokingLog` | `smoking_logs` | |
| Kehamilan | `pregnancy` | `pregnancy_profile`, `pregnancy_checklist_items`, `pregnancy_emergency_contacts` | |
| Rencana jalan-jalan | `travelPlan` | `travel_plans` | |
| Tempat impian | `wishlistItem` | `travel_wishlist` | |
| Persiapan | `checklistItem` | `travel_checklist_items` | |
| Lokasi | `location` | `locations` | posisi terakhir, bukan jejak |
| Tempat favorit | `savedPlace` | `saved_places` | |
| Dokumen | `document` | `documents` | surat penting berupa foto atau PDF. Berkasnya di Storage `documents`, alamatnya di `paths`. Tanpa `owner_id` berarti milik berdua |
| PIN dokumen | `documentPin` | `document_pin` | satu untuk berdua. HP yang sedang kebuka ada di `document_unlocks`, salah ketik dihitung di `document_pin_tries` |
| Riwayat | `activityLog` | `activity_log` | |
| Profil | `profile` | `profiles` | |
| Tugas, titipan | `errand` | `errands` | yang harus dikerjakan Denny, Wulan, atau siapa aja, sampai ditandai beres |
| Hal penting | `householdFact` | `household_facts` | surat, servis, vaksin, ukuran, dan kesukaan. Tanpa nomor apa pun |
| Jadwal yang didatangi | `outing` | `reminders.place`, `travel_minutes`, `bring` | tempat, lama jalan, dan bawaan sebuah pengingat |
| Kotak catatan | `capture` | | tempat mencatat apa saja di Beranda |
| Perubahan dari obrolan | `recordChange` | | satu catatan lama yang diubah, dibatalkan, atau dicoret lewat tulisan |
| Catatan yang terbaca | `noteEntry` | | satu kalimat bisa berisi beberapa |
