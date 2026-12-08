# STREET LIFE: LAMPUNG — RA FKA STUDIOS

Game Open World 2D HD Pixel Art berlatar Provinsi Lampung (Bandar Lampung, Kota Metro, Pedesaan Lampung, dan Pesisir Lampung).

## Cara Build APK Otomatis via GitHub Actions

1. Upload / push seluruh folder proyek ini ke repository GitHub (branch `main` atau `master`).
2. Buka tab **Actions** di repository GitHub Anda.
3. Pilih workflow **Build Android APK** (berjalan otomatis saat push, atau klik **Run workflow**).
4. Setelah selesai (centang hijau), buka hasil workflow dan unduh file **`StreetLifeLampung-APK`** di bagian **Artifacts**.
5. Ekstrak dan instal file **`StreetLifeLampung-v1.0.0.apk`** di HP Android Anda.

APK sudah dikonfigurasi untuk berjalan langsung dalam mode **Layar Penuh (Immersive Fullscreen)** dan **HP Miring (Landscape)** dengan kontrol layar sentuh bawaan.

## Perintah Lokal

```bash
npm install
npm run dev       # Jalankan preview web
npm run build     # Build web ke dist/
npm run cap:sync  # Sinkronkan web build ke project Android
```
