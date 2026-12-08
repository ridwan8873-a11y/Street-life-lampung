# STREET LIFE: LAMPUNG — RA FKA STUDIOS

Game Open World 2D HD Pixel Art berlatar Provinsi Lampung (Bandar Lampung, Kota Metro, Pedesaan Lampung, dan Pesisir Lampung).

## Cara Download APK dari GitHub (HP & Desktop)

1. Upload / push seluruh folder proyek ini ke repository GitHub (branch `main` atau `master`).
2. Buka tab **Actions** dan tunggu workflow **Build Android APK** selesai (centang hijau).
3. **Cara paling mudah di HP**: Buka halaman utama repository Anda lalu buka menu **Releases** — file **`StreetLifeLampung-v1.0.0.apk`** bisa langsung di-tap untuk diunduh dan diinstal tanpa ZIP.
4. **Alternatif via Actions**: Masuk ke workflow yang selesai -> klik tab **Summary** (bukan log job) -> scroll paling bawah ke bagian **Artifacts** -> tap **`StreetLifeLampung-APK`** (jika dibuka di browser HP, aktifkan "Situs desktop" / "Desktop site" agar tombol download Artifacts muncul).

APK sudah dikonfigurasi untuk berjalan langsung dalam mode **Layar Penuh (Immersive Fullscreen)** dan **HP Miring (Landscape)** dengan kontrol layar sentuh bawaan.

## Perintah Lokal

```bash
npm install
npm run dev       # Jalankan preview web
npm run build     # Build web ke dist/
npm run cap:sync  # Sinkronkan web build ke project Android
```
