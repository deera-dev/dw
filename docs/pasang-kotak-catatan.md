# Memasang Claude di DW

Langkah 1 sampai 3 dikerjakan Denny. Langkah 4 dan 5 mengubah Supabase yang dipakai sekarang, jadi baru dijalankan setelah Denny setuju.

## Yang ditambahkan
- Tabel `notes`: catatan bebas dan yang belum ketaruh. Cuma Denny dan Wulan yang bisa membuka dan mengubahnya.
- Tabel `note_ai_usage`: jumlah panggilan AI per hari. Tidak ada isi catatan di dalamnya. Tidak bisa dibuka dari aplikasi.
- Fungsi database `claim_note_ai_call`: menghitung dan menolak setelah 100 panggilan sehari berdua, dan menolak akun selain Denny dan Wulan.
- Edge Function `ask-claude`: meneruskan satu obrolan atau satu foto struk ke Claude dan mengembalikan jawabannya. Fungsi ini tidak membaca, menyimpan, atau mengubah catatan apa pun.

## Urutan
1. Buat akun di platform.claude.com dan isi saldo $10. Biarkan isi ulang otomatis mati, jadi kalau saldonya habis AI-nya berhenti.
2. Buat workspace khusus DW dan pasang batas belanja $20 sebulan.
3. Buat kunci di workspace itu, lalu langsung tempel di Supabase, Edge Functions, Secrets, dengan nama `ANTHROPIC_API_KEY`. Kuncinya tidak boleh masuk repo, chat, atau file.
4. Tabelnya sudah dijalankan 27 Desember 2026 (`20261227150000_note_ai_usage.sql` dan `20261227151000_notes.sql`).
5. Pasang fungsinya: `supabase functions deploy ask-claude`, atau lewat editor di dashboard dengan nama persis `ask-claude`. Selama fungsinya masih di `proposals`, tidak ada layanan yang bisa memasangnya sendiri waktu `main` berubah. `verify_jwt` mati karena fungsinya memeriksa akunnya sendiri lewat `claim_note_ai_call`.

Modelnya `claude-sonnet-5-6`. Untuk menggantinya, isi secret `AI_MODEL`. Mengubah petunjuk, alat, atau bentuk jawaban cukup di aplikasi, tidak perlu memasang ulang.

## Membatalkan
Hapus kuncinya di Console, hapus Edge Function `ask-claude`, lalu hapus `claim_note_ai_call` dan `note_ai_usage`. Tabel `notes` berisi catatan asli, jadi simpan salinannya dulu sebelum dihapus. Data lain tidak tersentuh.

## Kalau AI-nya menolak
Aplikasi menyebut kode dari Claude.
- **401 atau 403:** kuncinya salah, terhapus, atau ditempel tidak utuh.
- **402:** ada masalah di tagihan akunnya.
- **400:** saldo habis atau permintaannya tidak cocok dengan modelnya. Cek saldo dulu.

Tanpa kode berarti Claude lambat atau sedang sibuk. Catatannya bisa ditaruh lagi nanti.
