# ModSpace

Website katalog aplikasi berbahasa Indonesia, responsif untuk HP dan desktop. Menggunakan Node.js 20+ tanpa instalasi dependensi.

## Jalankan

```sh
cd ~/modspace
npm start
```

Buka **http://127.0.0.1:3000**. Untuk akses dari perangkat lain di jaringan yang sama, jalankan `HOST=0.0.0.0 npm start` dan gunakan IP perangkat server.

## Upload

1. Setelah server dijalankan, lihat kunci admin: `cat ~/modspace/data/admin-key.txt`.
2. Klik **Upload aplikasi**, masukkan kunci admin, dan isi detail aplikasi.
3. Pilih APK/XAPK maksimal 200 MB, lalu publikasikan.

File dan metadata tersimpan di `data/` dan tetap ada setelah restart. Cadangkan seluruh folder ini. Jangan bagikan kunci admin. Kunci bisa ditentukan melalui variabel lingkungan `ADMIN_TOKEN`. Variabel `PORT`, `HOST`, dan `DATA_DIR` juga tersedia.

Koleksi kosong menampilkan enam aplikasi contoh berlabel DEMO tanpa file download. Contoh otomatis digantikan oleh aplikasi asli setelah upload pertama.

Validasi file memeriksa ekstensi dan tanda awal ZIP, bukan pemindaian malware atau verifikasi struktur APK lengkap. Bagikan aplikasi yang kamu berhak distribusikan. Hosting publik memerlukan HTTPS melalui reverse proxy, batas request setidaknya 200 MB, timeout upload 10 menit, serta disk persisten. Belum termasuk layanan hosting atau domain.

## Tes

```sh
npm test
```
