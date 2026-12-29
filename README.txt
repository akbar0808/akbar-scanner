AKBAR SCANNER PWA v1.0

Isi project:
- Scan QR menggunakan BarcodeDetector bawaan browser (jika didukung).
- Membaca kota tujuan jika nama kota ikut tersimpan di data QR.
- Jika QR hanya berisi kode, pilih kota secara manual.
- Anti-duplikat berdasarkan nomor tiket / isi QR.
- Rekap per kota, total tiket, riwayat, export CSV.
- Data disimpan lokal di browser pada perangkat.
- PWA dengan service worker untuk cache aplikasi.

PENTING:
1. Kamera membutuhkan HTTPS (atau localhost). Membuka index.html langsung dari Files tidak akan mengaktifkan kamera.
2. Dukungan BarcodeDetector berbeda antar browser/iOS. Gunakan Safari terbaru. Jika tidak tersedia, input manual masih bisa dipakai.
3. Versi ini BELUM melakukan OCR dari tulisan tiket. QR yang tidak berisi tujuan perlu dipasangkan dengan input kota manual.
4. Data lokal hanya ada di perangkat/browser yang digunakan. Jangan hapus data situs/browser sebelum export rekap.
5. Uji dahulu dengan tiket contoh dan cocokkan hitungan sebelum dipakai untuk laporan resmi.

Cara online gratis dengan GitHub Pages:
- Buat akun GitHub, buat repository baru bernama akbar-scanner.
- Upload semua isi folder ini ke repository (index.html harus di root).
- Settings > Pages > Deploy from a branch > main > /(root) > Save.
- Buka URL HTTPS yang diberikan GitHub Pages di Safari.
- Tekan Share > Add to Home Screen.

Untuk pengoperasian kamera di iPhone, beri izin Camera saat Safari meminta.
