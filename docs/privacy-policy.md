# Kebijakan Privasi - Wedding Planner

**Terakhir diperbarui:** 25 Desember 2026
**Aplikasi:** Wedding Planner (`com.moonsky.weddingplanner`)
**Kontak pengembang:** `[ISI_EMAIL_KONTAK_ANDA]`

> Sebelum dipublikasikan ke Google Play Console, ganti `[ISI_EMAIL_KONTAK_ANDA]` dengan alamat email aktif Anda, lalu host file ini di URL publik (mis. GitHub Pages, Notion publik, atau website Anda).

## 1. Informasi yang Kami Kumpulkan

Saat Anda menggunakan **Wedding Planner**, aplikasi hanya mengelola data yang Anda masukkan sendiri:

- **Informasi akun** (opsional saat menggunakan sinkronisasi cloud): nama lengkap dan alamat email untuk autentikasi melalui Supabase.
- **Data perencanaan pernikahan:** nama pasangan, tanggal dan lokasi acara, daftar tugas (checklist), anggaran dan transaksi pengeluaran, daftar vendor, daftar tamu dan status RSVP, jadwal kalender, pengaturan meja, catatan moodboard, serta teks undangan digital.
- **Foto dan dokumen pilihan Anda:** file atau foto dari galeri/kamera/penyimpanan perangkat yang Anda pilih secara eksplisit untuk foto pasangan, moodboard, atau arsip dokumen.

Aplikasi **tidak** menampilkan iklan, tidak menjual data pribadi, dan tidak menggunakan akses mikrofon.

## 2. Penyimpanan dan Sinkronisasi Data

- **Penyimpanan lokal:** data disimpan di perangkat Anda menggunakan penyimpanan lokal aplikasi (`AsyncStorage`) agar tetap cepat dan dapat diakses saat offline.
- **Sinkronisasi cloud (Supabase):** jika fitur kolaborasi 2 perangkat diaktifkan, data akun dan ruang kerja pernikahan Anda disimpan di layanan **Supabase** (PostgreSQL + Supabase Auth) dan dibatasi menggunakan *Row Level Security (RLS)* sehingga hanya anggota ruang kerja (Owner dan Partner) yang dapat mengaksesnya.

## 3. Izin Perangkat

- **Kamera (`CAMERA`) & Galeri (`READ_MEDIA_IMAGES`):** hanya dipakai ketika Anda memilih atau memotret foto pasangan dan referensi moodboard.
- **Akses Internet:** dipakai untuk sinkronisasi cloud (Supabase), pengecekan pembaruan aplikasi (Expo Updates / OTA), serta membuka tautan eksternal yang Anda tekan (seperti WhatsApp atau peta).

## 4. Penghapusan Akun dan Data

- Anda dapat menghapus seluruh data lokal langsung dari aplikasi melalui **Profil -> Hapus Akun & Data Lokal**.
- Untuk menghapus akun dan data cloud pada server Supabase secara permanen, kirim permintaan ke `[ISI_EMAIL_KONTAK_ANDA]` dengan subjek **"Hapus Akun Wedding Planner"** menggunakan email akun yang terdaftar.

## 5. Perubahan Kebijakan

Jika ada perubahan cara pengelolaan data, kami akan memperbarui dokumen ini beserta tanggal pembaruan di bagian atas.

---

# Privacy Policy - Wedding Planner (English Summary)

**Last updated:** December 25, 2026
**App:** Wedding Planner (`com.moonsky.weddingplanner`)
**Contact:** `[ISI_EMAIL_KONTAK_ANDA]`

Wedding Planner processes only data provided directly by users (account name/email for optional Supabase authentication, wedding planning details, and user-selected photos/documents). Data is stored locally on the device (`AsyncStorage`) and, when two-device collaboration is enabled, synced to Supabase protected by Row Level Security (RLS) so only workspace members can access it. The app contains no ads, does not sell user data, and does not access the microphone. Users can clear local data anytime via **Profil -> Hapus Akun & Data Lokal**, or request permanent cloud account/data deletion by emailing `[ISI_EMAIL_KONTAK_ANDA]`.
