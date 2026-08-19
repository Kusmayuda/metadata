# Local Metadata Studio

Aplikasi desktop Windows yang memindai koleksi gambar, video, dan vector secara lokal. Tujuan akhirnya adalah membuat title, description, dan keywords untuk workflow microstock tanpa mengunggah file kecuali pengguna memilih provider AI cloud.

Roadmap pengembangan lengkap tersedia di [PRD_Update.md](./PRD_Update.md).

## Fitur v0.6.0

- Memilih dan memindai folder secara rekursif.
- Mengenali JPG/JPEG, PNG, WEBP, GIF, TIFF, BMP, HEIC, MP4, MOV, M4V, AVI, MKV, WEBM, SVG, EPS, dan AI.
- Mencari, memfilter, melakukan pagination, dan melihat detail aset.
- Membuat thumbnail lokal untuk gambar/SVG dan preview halaman pertama file AI yang PDF-compatible.
- Memilih profil Adobe Stock, Shutterstock, MiriCanvas, Freepik, Vecteezy, atau Depositphotos.
- Menggunakan Ollama lokal sebagai default atau Gemini 2.5 Flash/Flash-Lite sebagai provider cloud.
- Menyimpan beberapa Gemini API key secara terenkripsi dan berpindah key otomatis saat key ditolak, terkena rate limit, atau layanan terganggu.
- Membuat title, description, dan keywords terstruktur sesuai batas marketplace tujuan.
- Membatasi maksimal 49 keyword per aset untuk seluruh marketplace dan input manual.
- Memproses seluruh aset yang belum memiliki metadata secara berurutan.
- Mengedit dan menyimpan draft metadata secara lokal.
- Menyalin file ke folder output, menanam XMP/IPTC, lalu membaca ulang hasilnya untuk verifikasi.
- Mengekspor metadata ke CSV ber-BOM atau JSON bila tetap dibutuhkan.
- Menjaga akses filesystem di proses utama melalui IPC terbatas; renderer tidak memperoleh akses Node.js langsung.
- Membatasi pemindaian ke 10.000 aset agar UI tetap responsif.
- Memeriksa update resmi dari GitHub, menampilkan progres download, lalu memasang update setelah aplikasi dimulai ulang.

File asli hanya dibaca dan tidak diubah. Draft disimpan sebagai data aplikasi lokal.

## Mengaktifkan Ollama

1. Instal Ollama untuk Windows.
2. Jalankan `ollama run qwen3-vl:2b` di PowerShell.
3. Buka **Settings** di aplikasi dan klik **Test koneksi**.
4. Pilih aset di Library lalu klik **Generate metadata**, atau gunakan **AI Processing** untuk batch.

Model yang lebih besar dapat meningkatkan kualitas tetapi lebih lambat dan membutuhkan RAM/VRAM lebih banyak.

## Mengaktifkan Gemini

1. Buat API key di Google AI Studio.
2. Buka **Settings → Gemini API** lalu tambahkan satu atau beberapa key.
3. Pilih **Gemini 2.5 Flash** dan klik **Test Gemini**.
4. Untuk kuota yang benar-benar terpisah, gunakan key dari project Google yang berbeda. Rate limit Gemini berlaku per project, bukan per key.

Key disimpan terenkripsi menggunakan penyimpanan aman Electron/Windows. Saat Gemini dipilih, preview aset dikirim ke Google untuk dianalisis.

## Batasan saat ini

- Preview EPS memerlukan adapter Ghostscript yang belum dibundel.
- Preview dan analisis video memerlukan adapter FFmpeg yang belum dibundel.
- File AI harus disimpan menggunakan opsi **Create PDF Compatible File**.
- Pembacaan metadata otomatis oleh portal tujuan tetap bergantung pada format file dan kebijakan portal.

## Menjalankan proyek

```powershell
npm install
npm run dev
```

Pemeriksaan kualitas:

```powershell
npm run typecheck
npm run lint
npm run build
```

Membuat installer Windows:

```powershell
npm run build:win
```

Installer yang dipakai pengguna selalu tersedia sebagai satu file:

```text
release\Local-Metadata-Studio-Setup.exe
```

Folder `dist` adalah artefak teknis untuk build dan auto-update. Folder tersebut dibersihkan sebelum setiap build sehingga installer versi lama tidak menumpuk.

## Menerbitkan update

Repository resmi: https://github.com/Kusmayuda/metadata

1. Naikkan versi pada `package.json` dan `package-lock.json`.
2. Commit perubahan ke branch `main`.
3. Aktifkan template `docs/release-workflow.yml` dengan menyalinnya ke `.github/workflows/release.yml` menggunakan kredensial GitHub yang memiliki scope `workflow`.
4. Buat dan push tag versi, misalnya `v0.6.1`.
5. GitHub Actions membangun installer, `latest.yml`, dan blockmap lalu memublikasikannya ke GitHub Releases.
6. Aplikasi yang sudah terpasang akan mendeteksi rilis tersebut secara otomatis.

Versi sebelum v0.6.0 belum memiliki updater, jadi pengguna perlu memasang v0.6.0 satu kali secara manual. Update berikutnya dapat dipasang dari dalam aplikasi.

## Roadmap

1. Metadata engine: ExifTool untuk baca/tulis XMP/IPTC/EXIF.
2. FFmpeg untuk thumbnail dan sampling beberapa frame video.
3. Ghostscript adapter untuk preview EPS.
4. DeepSeek sebagai opsi perapihan teks tambahan.
5. Sidecar XMP untuk format yang tidak mendukung penanaman metadata penuh.

Jangan menaruh API key di source code atau mengirimkannya melalui chat.
