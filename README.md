# Wedding Planner (Android & iOS)

Aplikasi mobile perencanaan pernikahan berbasis **React Native + Expo SDK 54 (TypeScript)** dengan dukungan **Android, iOS, dan preview web**, serta **OTA Update (`expo-updates` + EAS Update)**.

> Mengikuti spesifikasi di [prd.md](../prd.md) dan [design.md](../design.md) dengan palet Sage Green, Ivory, White, dan Dusty Rose (rasio kontras teks disesuaikan ke standar WCAG AA).

## Fitur yang Tersedia

- **Onboarding & Auth Lokal**: Splash, 3 slide onboarding, Register, Login, dan Wedding Setup.
- **Beranda (Dashboard)**: Countdown hari pernikahan, progres persiapan otomatis, ringkasan anggaran, tugas terdekat, jadwal mendatang, akses cepat.
- **Checklist**: Filter status dan kategori, tambah/edit/hapus tugas, prioritas, penanggung jawab, opsi muat 8 tugas template.
- **Anggaran**: Target total anggaran, pengeluaran & status pembayaran (`Lunas` / `DP` / `Belum Dibayar`), ringkasan per kategori, riwayat transaksi.
- **Vendor**: Cari, filter kategori & favorit, bandingkan hingga 3 vendor, status pemesanan, tambah/edit/hapus vendor.
- **Daftar Tamu & RSVP**: Ringkasan pax (Hadir / Menunggu / Berhalangan), kirim undangan via WhatsApp/Share, ekspor daftar tamu.
- **Kalender & Timeline**: Kalender bulanan interaktif dengan penanda jadwal dan hari H, pengingat meeting/fitting.
- **Moodboard & Inspirasi**: Grid 2 kolom, pilih gambar dari galeri atau kartu palet warna, favorit, filter kategori.
- **Undangan Digital**: 3 template (`Botanical Sage`, `Classic Ivory`, `Dusty Rose`), pratinjau langsung, bagikan via WhatsApp/Share.
- **Denah Meja**: Buat meja & kapasitas kursi, tempatkan/lepas tamu, bagikan denah.
- **Dokumen**: Simpan file dari perangkat atau catatan kontrak/kwitansi, filter kategori, bagikan metadata.
- **Notifikasi In-App**: Dihitung otomatis dari deadline tugas, sisa pembayaran DP, jadwal vendor, dan RSVP yang menunggu.
- **Kolaborasi Pasangan**: Kode undangan workspace, salin/bagikan kode, daftar anggota, log aktivitas (penyimpanan lokal sampai backend dihubungkan).
- **Profil, Backup JSON & OTA Update**: Edit profil, preferensi notifikasi, impor/ekspor JSON backup (termasuk file data test), dan tombol **Cek Pembaruan OTA**.

## Cara Menjalankan

```bash
cd WeddingPlanner
npm install
npm start
```

- **Android**: tekan `a` di terminal Metro, atau jalankan `npm run android`.
- **iOS**: tekan `i` di macOS/Xcode, atau pindai QR code memakai Expo Go di iPhone.
- **Web Preview**: jalankan `npm run web`.

## Data Test (Tanpa Hardcode di Aplikasi)

Data uji tidak di-hardcode di layar aplikasi. Untuk membuat dan memuat data test:

```bash
npm run test:data
```

Perintah tersebut menghasilkan file `tests/fixtures/wedding-test-data.json` (bisa dikustomisasi dengan `--days=90 --budget=150000000`).

Cara memuatnya di aplikasi:
1. Buka tab **Profil**.
2. Pilih **Impor Data JSON (Backup / Data Test)**.
3. Pilih file `tests/fixtures/wedding-test-data.json`.

Untuk menjalankan uji logika & validasi fixture:

```bash
npm run test:logic
```

## Sinkronisasi Realtime 2 Device (Supabase)

Kolaborasi 2 HP menggunakan **Supabase** (cukup 2 tabel + 1 fungsi join kode undangan):

1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu tempel & jalankan isi [supabase/schema.sql](supabase/schema.sql).
3. Buka **Project Settings -> API**, lalu salin `Project URL` dan `anon public key` ke file `.env` (sudah masuk `.gitignore`, template tersedia di [.env.example](.env.example)):
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
4. Restart server Expo (`npx expo start -c`).
5. **HP A (Owner):** Daftar/login -> atur pernikahan -> bagikan kode undangan dari menu **Kolaborasi Pasangan**.
6. **HP B (Partner):** Daftar/login -> pilih **Gabung dengan Kode Pasangan** -> masukkan kode -> data langsung tersinkron realtime.

> Jika `.env` dibiarkan kosong, aplikasi otomatis berjalan dalam **mode penyimpanan lokal** (`AsyncStorage`).

## Konfigurasi & Publish OTA Update (EAS Update)

Aplikasi sudah dikonfigurasi dengan `expo-updates`, `runtimeVersion: { policy: "appVersion" }`, dan profil `development`, `preview`, serta `production` di [eas.json](eas.json).

### 1. Inisialisasi EAS Project (sekali saja)

```bash
npm install -g eas-cli
eas login
eas init
```

`eas init` akan mengisi `extra.eas.projectId` dan `updates.url` di [app.json](app.json).

### 2. Build Binary Native Pertama (Android & iOS)

```bash
# Preview APK / internal iOS
npm run build:eas:preview

# Production
npm run build:eas:android
npm run build:eas:ios
```

### 3. Kirim Update OTA (Perubahan JS/UI tanpa rebuild APK/IPA)

```bash
# Channel production (auto bump versi .build_version)
npm run ota:prod -- --message="Perbaikan tampilan anggaran"

# Channel preview
npm run ota:preview -- --message="Uji fitur undangan digital"
```

> Catatan: `expo-updates` bekerja pada binary hasil build EAS (`preview` / `production`), bukan di Expo Go atau mode `__DEV__`. Di aplikasi, Anda juga bisa menekan **Profil -> Cek Pembaruan OTA** untuk mengecek manual.

## Catatan Keterbatasan & Placeholder

- **Penyimpanan lokal**: Saat ini seluruh data tersimpan lokal di perangkat melalui `AsyncStorage` (autentikasi lokal dan kolaborasi belum tersambung ke server/Supabase).
- **Aset ikon/splash**: `assets/images/*.png` adalah placeholder geometris sederhana (cincin Sage di atas Ivory). Ganti dengan logo final sebelum rilis ke Play Store / App Store.
- **Tautan eksternal**: Fitur Google Maps memakai kolom tautan manual (belum memakai Google Maps SDK).
