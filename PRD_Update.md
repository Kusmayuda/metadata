# PRD Update Roadmap — Local Metadata Studio

| Informasi           | Nilai                                                         |
| ------------------- | ------------------------------------------------------------- |
| Produk              | Local Metadata Studio                                         |
| Dokumen             | Product Requirements Document untuk pengembangan lanjutan     |
| Baseline            | v0.6.0                                                        |
| Target              | v1.0.0                                                        |
| Status              | Draft aktif                                                   |
| Pemilik produk      | Kusmayuda                                                     |
| Platform utama      | Windows 10/11 x64                                             |
| Model distribusi    | Aplikasi desktop lokal dengan GitHub Releases dan auto-update |
| Terakhir diperbarui | 19 Agustus 2026                                               |

> Dokumen ini adalah acuan produk, UX, arsitektur, pengujian, dan penerimaan fitur. Perubahan ruang lingkup harus dicatat pada bagian riwayat keputusan agar implementasi tetap konsisten.

## 1. Ringkasan eksekutif

Local Metadata Studio membantu kontributor microstock memproses gambar, video, dan vector secara lokal untuk menghasilkan judul, deskripsi, keyword, kategori, serta atribut submission. Produk dirancang untuk mengubah alur kerja manual menjadi proses yang sederhana:

1. Pilih atau pantau folder sumber.
2. Pilih folder output dan marketplace tujuan.
3. AI menganalisis media dan membuat metadata.
4. Validator memeriksa metadata berdasarkan aturan marketplace.
5. Metadata ditanam ke file output dan diverifikasi.
6. File yang lolos siap diunggah; file meragukan masuk antrean review.

Fokus pengembangan setelah v0.6.0 adalah membuat proses batch tahan gangguan, meningkatkan pemahaman media, menambahkan otomatisasi tanpa pengawasan, dan menyiapkan kualitas produksi untuk v1.0.0.

## 2. Kondisi produk saat ini

Baseline v0.6.0 sudah menyediakan:

- Pemindaian folder gambar, video, SVG, EPS, dan AI.
- Library media, pencarian, filter, pagination, detail aset, dan preview format tertentu.
- Pemrosesan batch berurutan dengan log progres.
- Pembuatan judul, deskripsi, dan keyword.
- Profil Adobe Stock, Shutterstock, MiriCanvas, Freepik, Vecteezy, dan Depositphotos.
- Ollama lokal sebagai provider default.
- Gemini 2.5 Flash/Flash-Lite dengan beberapa API key terenkripsi dan perpindahan key.
- Penyimpanan draft metadata lokal.
- Penyalinan file ke output, penanaman XMP/IPTC, dan verifikasi baca ulang.
- Export CSV dan JSON.
- Installer Windows tunggal dan pembaruan melalui GitHub Releases.

Keterbatasan baseline:

- Antrean aktif belum dapat dipulihkan penuh setelah aplikasi ditutup atau komputer restart.
- Belum ada pause, resume, cancel, atau retry massal yang persisten.
- Analisis video belum memakai sampling beberapa frame melalui FFmpeg.
- Preview EPS dan AI non-PDF-compatible belum lengkap.
- Belum ada validator komprehensif per marketplace.
- Belum ada confidence score dan antrean review.
- Belum ada Watch Folder atau pemrosesan otomatis di system tray.
- Belum ada deteksi file duplikat atau hampir sama.
- Kategori dan atribut submission belum dihasilkan secara lengkap.
- Status kuota Gemini belum memiliki dashboard operasional.

## 3. Latar belakang masalah

Kontributor microstock sering menangani puluhan hingga ribuan file dalam satu sesi. Hambatan utamanya adalah:

- Metadata harus dibuat berulang untuk setiap file.
- Aturan judul, keyword, kategori, dan bahasa berbeda antar-marketplace.
- Pemrosesan AI dapat gagal karena model lokal berhenti, API terkena limit, jaringan terputus, atau format file tidak dapat dirender.
- Batch yang lama tidak boleh hilang saat aplikasi tertutup.
- Metadata yang terlihat baik belum tentu memenuhi aturan portal.
- Video dan vector memerlukan ekstraksi visual yang berbeda dari gambar raster.
- File yang serupa dapat menghasilkan metadata duplikat dan berisiko dianggap spam.
- Kontributor membutuhkan output yang dapat dipercaya tanpa mengawasi setiap langkah.

## 4. Visi produk

Menjadi aplikasi desktop local-first yang paling sederhana untuk mengubah folder media mentah menjadi paket microstock siap submission, dengan proses yang dapat dipulihkan, transparan, aman, dan sesuai profil marketplace.

### 4.1 Janji utama produk

> Pilih folder sekali, biarkan aplikasi bekerja, periksa hanya file yang benar-benar membutuhkan perhatian.

### 4.2 Prinsip produk

1. **Local-first:** data dan histori tetap lokal kecuali pengguna memilih AI cloud.
2. **Sumber tidak diubah:** file asli hanya dibaca; hasil ditulis ke folder output.
3. **Dapat dipulihkan:** pekerjaan yang selesai tidak boleh hilang karena crash atau restart.
4. **Terlihat jelas:** pengguna selalu mengetahui file aktif, progres, keberhasilan, kegagalan, dan langkah pemulihan.
5. **Profil-aware:** metadata mengikuti marketplace yang dipilih, bukan prompt generik.
6. **Human in control:** hasil berisiko tidak langsung dinyatakan siap tanpa review.
7. **Aman secara default:** API key terenkripsi, akses filesystem dibatasi, dan cloud disclosure ditampilkan.
8. **Tidak menjanjikan kelulusan:** validator mengurangi risiko, tetapi keputusan akhir tetap berada pada portal tujuan.

## 5. Tujuan dan non-tujuan

### 5.1 Tujuan sampai v1.0.0

- Batch 1.000 file dapat dilanjutkan setelah aplikasi ditutup tanpa kehilangan status file yang sudah selesai.
- Pengguna dapat pause, resume, cancel, dan retry file gagal.
- Gambar, video, dan vector memiliki pipeline preview yang layak untuk analisis visual.
- Metadata diperiksa terhadap aturan marketplace sebelum dinyatakan siap.
- File dengan confidence tinggi dapat diproses tanpa review manual; file meragukan dikumpulkan terpisah.
- Watch Folder dapat bekerja di latar belakang dengan notifikasi Windows.
- Pengguna baru dapat menyelesaikan setup Ollama atau Gemini tanpa panduan terminal yang panjang.
- Release v1.0.0 dapat diinstal, diperbarui, dipulihkan, dan didiagnosis secara konsisten.

### 5.2 Non-tujuan sebelum v1.0.0

- Menggantikan aplikasi editing foto, video, atau vector.
- Mengunggah dan mengirim konten ke seluruh portal secara otomatis menggunakan browser automation.
- Menyimpan library pengguna di server milik aplikasi.
- Menjanjikan bahwa metadata pasti diterima atau menjamin penjualan.
- Melakukan face recognition untuk mengidentifikasi identitas seseorang.
- Mengubah atau menghapus file sumber.
- Menyediakan kolaborasi multi-user dan cloud sync.

Portal upload otomatis hanya dapat dipertimbangkan setelah v1.0.0 jika tersedia API resmi dan mekanismenya tidak melanggar ketentuan platform.

## 6. Pengguna sasaran

### 6.1 Kontributor individu

- Memproses 10–200 aset per batch.
- Menginginkan setup sederhana dan hasil cepat.
- Sering memakai satu komputer dan satu atau dua marketplace.

### 6.2 Produsen volume tinggi

- Memproses ratusan hingga ribuan aset.
- Membutuhkan antrean persisten, Watch Folder, retry, laporan, dan preset.
- Menggunakan beberapa provider AI serta beberapa marketplace.

### 6.3 Pengguna privacy-first

- Tidak ingin media dikirim ke cloud.
- Menggunakan Ollama secara penuh.
- Membutuhkan indikator yang jelas bahwa proses berjalan lokal.

### 6.4 Pengguna nonteknis

- Tidak familiar dengan model AI, command line, API endpoint, atau metadata XMP/IPTC.
- Membutuhkan Setup Assistant, pesan kesalahan yang dapat ditindaklanjuti, dan default yang aman.

## 7. Jobs to be Done

- Ketika saya memiliki folder berisi aset baru, saya ingin seluruh file diproses otomatis agar tidak mengisi metadata satu per satu.
- Ketika proses panjang terputus, saya ingin melanjutkan dari posisi terakhir agar waktu dan kuota tidak terbuang.
- Ketika marketplace memiliki aturan berbeda, saya ingin aplikasi menyesuaikan hasil otomatis agar risiko penolakan berkurang.
- Ketika sebuah file tidak dapat diproses, saya ingin mengetahui penyebab dan tindakan perbaikannya.
- Ketika hasil AI meragukan, saya ingin hanya file tersebut yang masuk review, bukan memeriksa semuanya.
- Ketika Gemini mencapai limit, saya ingin aplikasi berpindah key atau provider secara transparan.
- Ketika saya menambahkan file baru ke folder produksi, saya ingin aplikasi memprosesnya tanpa mengulang setup.

## 8. Alur pengguna target

```mermaid
flowchart LR
  A[Pilih preset atau Watch Folder] --> B[Scan dan deteksi duplikat]
  B --> C[Antrean persisten]
  C --> D[Render preview dan ekstrak fakta]
  D --> E[AI membuat metadata]
  E --> F[Validator marketplace]
  F -->|Lolos| G[Tanam dan verifikasi metadata]
  F -->|Perlu review| H[Review Inbox]
  H --> G
  G --> I[Folder output siap upload]
  I --> J[Laporan batch dan notifikasi]
```

## 9. Indikator keberhasilan

| Metrik                                   | Target v1.0.0                                           |
| ---------------------------------------- | ------------------------------------------------------- |
| Pemulihan batch                          | 100% job selesai tetap tercatat setelah restart         |
| Kehilangan data draft                    | 0 draft hilang pada shutdown normal atau crash simulasi |
| Keberhasilan output format yang didukung | ≥95% pada corpus pengujian yang valid                   |
| File gagal tanpa alasan yang jelas       | <1%                                                     |
| Waktu menemukan penyebab kegagalan       | <30 detik melalui log dan recovery action               |
| File yang membutuhkan review manual      | ≤30% pada aset komersial non-editorial yang jelas       |
| Respons interaksi UI utama               | <150 ms untuk aksi lokal ringan                         |
| Waktu pemuatan library 1.000 file        | <5 detik setelah indeks awal tersedia                   |
| Crash-free batch sessions                | ≥99%                                                    |
| Pelanggaran aturan deterministik         | 0 untuk limit yang dapat divalidasi secara lokal        |

Metrik bersifat lokal dan tidak dikirim keluar tanpa mekanisme opt-in yang eksplisit.

## 10. Prioritas roadmap

| Rilis  | Tema                   | Hasil utama                                                                 |
| ------ | ---------------------- | --------------------------------------------------------------------------- |
| v0.7.0 | Operational Resilience | Antrean persisten, pause/resume/cancel, retry, validator marketplace        |
| v0.8.0 | Media Intelligence     | FFmpeg, vector renderer, confidence score, review inbox, deteksi duplikat   |
| v0.9.0 | Hands-off Automation   | Watch Folder, tray, Setup Assistant, preset, kuota provider, batch editor   |
| v1.0.0 | Production Readiness   | Stabilitas, backup, diagnosis, signing, accessibility, dokumentasi, migrasi |

## 11. EP-01 — Antrean persisten dan pemulihan proses

**Prioritas:** P0

**Target:** v0.7.0

### Masalah

Batch yang hanya hidup di memori berisiko kehilangan progres ketika aplikasi tertutup, crash, atau komputer restart.

### Kebutuhan fungsional

- `FR-QUEUE-01` Semua job disimpan ke SQLite sebelum proses AI dimulai.
- `FR-QUEUE-02` Status job: `pending`, `preparing`, `processing`, `validating`, `writing`, `verifying`, `completed`, `review`, `failed`, `paused`, dan `canceled`.
- `FR-QUEUE-03` Pengguna dapat pause, resume, dan cancel batch.
- `FR-QUEUE-04` Cancel menghentikan job baru; job yang sedang menulis output harus menyelesaikan transaksi aman terlebih dahulu.
- `FR-QUEUE-05` Setelah restart, aplikasi menawarkan melanjutkan batch belum selesai.
- `FR-QUEUE-06` File berstatus selesai tidak dikirim kembali ke AI kecuali pengguna memilih generate ulang.
- `FR-QUEUE-07` Pengguna dapat retry semua kegagalan atau kegagalan terpilih.
- `FR-QUEUE-08` Retry menyimpan jumlah percobaan dan alasan kegagalan sebelumnya.
- `FR-QUEUE-09` Job dapat diprioritaskan, dilewati, atau dipindah urutannya sebelum aktif.
- `FR-QUEUE-10` Aplikasi menyimpan heartbeat job aktif untuk mendeteksi proses yang terhenti tidak normal.

### UX

- Halaman Processing menampilkan progres batch keseluruhan dan file aktif.
- Tombol Pause/Resume menjadi aksi utama ketika batch berjalan.
- Cancel memakai dialog konfirmasi dan menjelaskan bahwa file sumber tidak dihapus.
- Setelah crash, banner menampilkan: “Ditemukan proses yang belum selesai” dengan tombol `Lanjutkan` dan `Tinjau`.
- Retry tersedia langsung dari ringkasan kegagalan.

### Acceptance criteria

- Batch 100 file dapat ditutup paksa setelah file ke-20 dan dilanjutkan tanpa memproses ulang 20 file yang sudah selesai.
- Pause tidak menambah job aktif baru setelah job saat ini mencapai checkpoint aman.
- Cancel tidak menghasilkan file output setengah jadi.
- Status UI sama dengan status database setelah aplikasi dibuka kembali.
- Setiap kegagalan memiliki kode, pesan manusiawi, dan recovery action.

## 12. EP-02 — Marketplace Metadata Validator

**Prioritas:** P0

**Target:** v0.7.0

### Tujuan

Mencegah metadata yang pasti melanggar aturan deterministik dan menandai risiko semantik sebelum file ditulis ke output.

### Kebutuhan fungsional

- `FR-VAL-01` Validator memakai profil marketplace terversi.
- `FR-VAL-02` Memeriksa panjang judul/deskripsi, jumlah keyword, bahasa, karakter terlarang, keyword duplikat, dan field wajib.
- `FR-VAL-02A` Batas produk bersifat global: satu aset tidak boleh memiliki lebih dari 49 keyword, termasuk pada marketplace yang menerima lebih banyak.
- `FR-VAL-03` Memeriksa urutan keyword dan memberi bobot lebih besar pada keyword utama.
- `FR-VAL-04` Menandai potensi trademark, nama brand, nama artis, informasi pribadi, spam, serta kata yang tidak relevan.
- `FR-VAL-05` Memvalidasi kategori dan atribut submission bila diwajibkan.
- `FR-VAL-06` Hasil dibagi menjadi `error`, `warning`, dan `suggestion`.
- `FR-VAL-07` Error harus diperbaiki sebelum status `Output siap`; warning boleh diabaikan dengan konfirmasi.
- `FR-VAL-08` Setiap issue menunjukkan field, alasan, aturan, dan saran perbaikan.
- `FR-VAL-09` Profil aturan menyimpan tanggal verifikasi dan tautan sumber resmi.
- `FR-VAL-10` Pengguna dapat menjalankan validasi ulang tanpa memanggil AI.

### Baseline aturan utama

| Marketplace   | Validasi awal                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Adobe Stock   | Judul ringkas, bahasa konsisten, keyword relevan dan terurut, batas profil, top keyword diprioritaskan      |
| Shutterstock  | Bahasa Inggris, title/description faktual, 7–49 keyword sesuai batas global aplikasi, minimal satu kategori |
| MiriCanvas    | Batas dan field mengikuti profil yang telah diverifikasi dari dokumentasi resmi terbaru                     |
| Freepik       | Judul/keyword/kategori serta label AI mengikuti aturan kontributor resmi terbaru                            |
| Vecteezy      | Title, keyword, kategori, lisensi, dan atribut konten mengikuti aturan resmi terbaru                        |
| Depositphotos | Title/description, keyword, kategori, serta atribut model/property mengikuti aturan resmi terbaru           |

Aturan MiriCanvas, Freepik, Vecteezy, dan Depositphotos harus melalui audit dokumentasi resmi sebelum validator dinyatakan production-ready.

### Acceptance criteria

- Validator menangkap keyword duplikat tanpa membedakan kapitalisasi.
- Validator menolak jumlah keyword di luar batas profil.
- Validator menunjukkan aturan yang dilanggar, bukan hanya pesan “metadata tidak valid”.
- Perubahan profil tidak memerlukan perubahan besar pada pipeline AI.
- Unit test mencakup nilai minimum, maksimum, satu di bawah minimum, dan satu di atas maksimum.

## 13. EP-03 — Setup Assistant dan pemeriksaan kesehatan

**Prioritas:** P0

**Target:** v0.9.0

### Kebutuhan fungsional

- `FR-SETUP-01` Wizard pertama kali mendeteksi status Ollama, model, Gemini key, ExifTool, FFmpeg, renderer vector, dan folder kerja.
- `FR-SETUP-02` Ollama tetap menjadi rekomendasi default untuk local-first.
- `FR-SETUP-03` Aplikasi dapat membuka halaman instalasi Ollama dan memberikan perintah model yang dapat disalin.
- `FR-SETUP-04` Jika Ollama tersedia, aplikasi dapat menarik model dengan persetujuan pengguna dan menampilkan progres.
- `FR-SETUP-05` Gemini key dapat diuji sebelum disimpan sebagai aktif.
- `FR-SETUP-06` Wizard menyediakan tes satu aset dan menampilkan hasil metadata percobaan.
- `FR-SETUP-07` Halaman Diagnostics dapat dijalankan kembali dari Settings.
- `FR-SETUP-08` Hasil health check dibagi menjadi `Siap`, `Perlu tindakan`, dan `Tidak tersedia`.

### Acceptance criteria

- Pengguna baru dapat mencapai status siap tanpa mengedit file konfigurasi.
- Setiap kegagalan dependency memiliki langkah perbaikan.
- Tes tidak mengubah file sumber.
- Wizard dapat dilewati dan dijalankan kembali.

## 14. EP-04 — FFmpeg dan analisis video

**Prioritas:** P0

**Target:** v0.8.0

### Kebutuhan fungsional

- `FR-VID-01` FFmpeg/ffprobe dibundel atau dikelola sebagai dependency terversi.
- `FR-VID-02` Aplikasi membaca durasi, dimensi, frame rate, codec, audio presence, dan orientasi.
- `FR-VID-03` Sistem mengambil 3–8 frame representatif dari beberapa timestamp.
- `FR-VID-04` Frame hitam, blur berat, atau transisi dapat dilewati.
- `FR-VID-05` AI menerima contact sheet yang ukurannya dibatasi, bukan seluruh video.
- `FR-VID-06` Metadata harus menggambarkan keseluruhan klip, bukan hanya frame pertama.
- `FR-VID-07` Validator format menandai codec atau parameter yang tidak cocok dengan marketplace.
- `FR-VID-08` Preview video dapat diputar secara lokal tanpa mengirim file penuh ke cloud.
- `FR-VID-09` Temporary frame dibersihkan setelah proses selesai atau gagal.

### Acceptance criteria

- Video pendek, sedang, portrait, landscape, dan tanpa audio dapat dianalisis.
- Metadata tidak menyebut objek yang hanya muncul sebagai frame transisi jika bukan subjek utama.
- Temporary file tidak tersisa setelah aplikasi ditutup normal.
- Error codec menjelaskan tindakan konversi yang disarankan.

## 15. EP-05 — Preview dan analisis vector

**Prioritas:** P0

**Target:** v0.8.0

### Kebutuhan fungsional

- `FR-VEC-01` SVG dirender secara aman dengan external resource dinonaktifkan.
- `FR-VEC-02` EPS dirender melalui adapter terisolasi dan terversi.
- `FR-VEC-03` AI PDF-compatible memakai halaman/artboard preview yang sesuai.
- `FR-VEC-04` AI non-PDF-compatible mendapatkan pesan perbaikan yang spesifik.
- `FR-VEC-05` Sistem mendeteksi artboard count, dimensi, warna dominan, background transparency, dan pola layout dasar jika memungkinkan.
- `FR-VEC-06` Klasifikasi vector mencakup icon set, illustration, pattern, background, infographic, template, logo-like asset, dan isolated object.
- `FR-VEC-07` Preview dibatasi resolusi dan ukuran untuk mencegah penggunaan memori berlebih.

### Acceptance criteria

- Corpus SVG, EPS, AI single-artboard, dan AI multi-artboard memiliki preview yang konsisten.
- File rusak tidak membuat proses utama crash.
- External link dan script dalam SVG tidak dieksekusi.
- Kesalahan renderer hanya menggagalkan aset terkait.

## 16. EP-06 — Confidence score dan Review Inbox

**Prioritas:** P1

**Target:** v0.8.0

### Kebutuhan fungsional

- `FR-CONF-01` Setiap hasil memiliki skor visual, metadata relevance, marketplace compliance, dan overall confidence.
- `FR-CONF-02` Confidence harus menyertakan alasan, bukan angka tanpa penjelasan.
- `FR-CONF-03` Threshold dapat disesuaikan per preset.
- `FR-CONF-04` File di bawah threshold masuk Review Inbox.
- `FR-CONF-05` File dengan error validator selalu masuk review meskipun skor AI tinggi.
- `FR-CONF-06` Review Inbox menyediakan preview, issue list, field editor, validasi ulang, approve, dan generate ulang.
- `FR-CONF-07` Pengguna dapat approve beberapa file sekaligus setelah validasi.
- `FR-CONF-08` Sistem tidak menggunakan confidence sebagai klaim kepastian faktual.

### Acceptance criteria

- Pengguna dapat memfilter berdasarkan alasan review.
- Approve tidak menghapus histori hasil sebelumnya.
- File tidak dapat berstatus siap ketika masih memiliki error validator.
- Threshold disimpan dalam preset.

## 17. EP-07 — Deteksi duplikat dan kemiripan

**Prioritas:** P1

**Target:** v0.8.0

### Kebutuhan fungsional

- `FR-DUP-01` Exact duplicate dideteksi dengan cryptographic hash.
- `FR-DUP-02` Near-duplicate gambar dideteksi dengan perceptual hash.
- `FR-DUP-03` Vector dan preview JPEG terkait dapat dikelompokkan bila kemiripannya tinggi.
- `FR-DUP-04` Pengguna dapat memilih tindakan: skip, proses semua, atau gunakan metadata sebagai dasar.
- `FR-DUP-05` Sistem tidak menghapus file secara otomatis.
- `FR-DUP-06` Metadata tidak boleh disalin mentah jika variasi memiliki perbedaan visual penting.
- `FR-DUP-07` Similarity threshold dapat dikonfigurasi dengan default konservatif.

### Acceptance criteria

- Exact duplicate selalu terdeteksi pada corpus pengujian.
- False positive near-duplicate dapat dibatalkan pengguna.
- Tidak ada operasi penghapusan dari halaman duplikat.
- Keputusan pengguna tercatat dalam batch history.

## 18. EP-08 — Watch Folder, system tray, dan scheduler

**Prioritas:** P1

**Target:** v0.9.0

### Kebutuhan fungsional

- `FR-WATCH-01` Pengguna dapat membuat beberapa Watch Profile.
- `FR-WATCH-02` Setiap profile menyimpan input, output, marketplace, provider, preset, dan jadwal.
- `FR-WATCH-03` File baru menunggu sampai ukuran dan waktu modifikasi stabil sebelum diantrikan.
- `FR-WATCH-04` Folder output tidak boleh berada di dalam input tanpa pengamanan loop.
- `FR-WATCH-05` File yang pernah diproses tidak diantrikan ulang kecuali berubah.
- `FR-WATCH-06` Aplikasi dapat minimize ke tray dan tetap memproses.
- `FR-WATCH-07` Tray menampilkan status, pause, buka aplikasi, dan keluar.
- `FR-WATCH-08` Notifikasi Windows muncul saat batch selesai, gagal, menunggu review, atau provider tidak tersedia.
- `FR-WATCH-09` Scheduler menyediakan `langsung`, `waktu tertentu`, dan `saat komputer idle` jika stabil.
- `FR-WATCH-10` Shutdown Windows diperlakukan sebagai pause aman.

### Acceptance criteria

- File yang masih disalin tidak diproses sebelum stabil.
- Restart aplikasi tidak membuat Watch Profile kehilangan histori.
- Loop input-output tidak dapat terbentuk.
- Keluar dari tray memberi peringatan jika ada proses aktif.

## 19. EP-09 — Preset produksi

**Prioritas:** P1

**Target:** v0.9.0

### Preset bawaan

- Adobe Stock Photo
- Adobe Stock Vector
- Shutterstock Commercial
- Shutterstock Editorial
- Freepik Illustration
- Freepik Generative AI
- MiriCanvas Template
- Vecteezy Vector
- Depositphotos Photo
- Stock Video

### Kebutuhan fungsional

- `FR-PRESET-01` Preset menyimpan marketplace, media type, bahasa, keyword target, kategori, provider, model, output rule, validator threshold, dan embedding format.
- `FR-PRESET-02` Preset bawaan bersifat read-only tetapi dapat diduplikasi.
- `FR-PRESET-03` Preset custom dapat diekspor dan diimpor tanpa API key.
- `FR-PRESET-04` Perubahan preset tidak mengubah batch aktif secara diam-diam.
- `FR-PRESET-05` UI menampilkan ringkasan efek preset sebelum proses dimulai.

### Acceptance criteria

- Pengguna dapat memulai workflow menggunakan preset dalam maksimal tiga keputusan utama: sumber, output, preset.
- Import preset memvalidasi schema dan versi.
- API key dan secret tidak pernah ikut export preset.

## 20. EP-10 — Batch editor

**Prioritas:** P1

**Target:** v0.9.0

### Kebutuhan fungsional

- `FR-EDIT-01` Multi-select melalui checkbox, Shift, dan Ctrl.
- `FR-EDIT-02` Tambah, hapus, cari-ganti, dan urutkan keyword secara massal.
- `FR-EDIT-03` Ubah kategori, jenis submission, label AI, dan bahasa secara massal.
- `FR-EDIT-04` Tambah prefix/suffix judul dengan preview.
- `FR-EDIT-05` Semua perubahan massal memiliki ringkasan dampak dan Undo.
- `FR-EDIT-06` Validator berjalan ulang setelah perubahan.
- `FR-EDIT-07` Perubahan tidak langsung menimpa output tanpa aksi simpan/tulis ulang yang jelas.

### Acceptance criteria

- Undo mengembalikan seluruh file terpilih ke nilai sebelumnya.
- Preview menampilkan jumlah file terdampak.
- Batch edit tidak membuat keyword melewati batas marketplace tanpa warning/error.

## 21. EP-11 — Kategori dan atribut submission

**Prioritas:** P1

**Target:** v0.7.0 untuk model data, v0.9.0 untuk UX lengkap

### Field target

- Kategori utama dan kategori kedua.
- Commercial atau Editorial.
- Photo, illustration, vector, video, atau template.
- Generative AI: yes/no/unknown.
- People count dan people present.
- Model release required/attached.
- Property release required/attached.
- Location bila relevan.
- Editorial date dan caption format bila relevan.
- Orientation, isolated, transparent background, looping video, dan atribut teknis lain bila didukung.

### Kebutuhan fungsional

- `FR-ATTR-01` Atribut memakai schema umum dan adapter per marketplace.
- `FR-ATTR-02` Nilai AI diperlakukan sebagai suggestion sampai dapat diverifikasi.
- `FR-ATTR-03` Aplikasi tidak menebak identitas, etnis, kondisi kesehatan, atau atribut sensitif tanpa dasar dan persetujuan review.
- `FR-ATTR-04` Release attachment hanya menunjuk file lokal yang dipilih pengguna.
- `FR-ATTR-05` Field yang tidak dapat ditanam ke media tetap tersedia pada export marketplace.

### Acceptance criteria

- Mapping kategori dapat diuji tanpa memanggil AI.
- Atribut wajib yang kosong menghasilkan error validator.
- Editorial workflow meminta lokasi/tanggal yang diperlukan, tidak mengarangnya.

## 22. EP-12 — Provider fallback dan Gemini quota dashboard

**Prioritas:** P1

**Target:** v0.9.0

### Kebutuhan fungsional

- `FR-AI-01` Dashboard menampilkan key aktif, request berhasil/gagal, rate limit terakhir, cooldown, dan status validasi.
- `FR-AI-02` Key ditampilkan dalam bentuk label tersamarkan, tidak pernah plaintext setelah disimpan.
- `FR-AI-03` Key invalid dinonaktifkan otomatis dan dapat diuji ulang.
- `FR-AI-04` Rotasi membedakan limit per-key dan limit per-project jika dapat diketahui.
- `FR-AI-05` Pengguna dapat mengatur strategi provider: Ollama only, Gemini only, atau fallback chain.
- `FR-AI-06` Fallback tidak boleh mengirim media ke cloud tanpa persetujuan eksplisit.
- `FR-AI-07` Log mencatat provider/model yang menghasilkan metadata, tanpa mencatat secret.
- `FR-AI-08` Estimasi antrean menampilkan file tersisa dan kisaran waktu selesai.
- `FR-AI-09` Retry memakai exponential backoff dan menghormati server retry hint.

### Acceptance criteria

- Key yang rate-limited tidak dipanggil terus menerus selama cooldown.
- Fallback dari lokal ke cloud selalu meminta atau memakai consent yang sudah disimpan secara jelas.
- Log diagnostik bebas API key.
- Pengguna dapat menghapus semua Gemini key dari satu aksi terkonfirmasi.

## 23. EP-13 — Histori batch, laporan, dan backup

**Prioritas:** P1

**Target:** v1.0.0

### Kebutuhan fungsional

- `FR-HIST-01` Simpan minimal 20 batch terakhir dengan opsi retensi.
- `FR-HIST-02` Ringkasan mencakup total, berhasil, review, gagal, dilewati, provider, marketplace, waktu, dan output.
- `FR-HIST-03` Laporan dapat diekspor ke HTML, CSV, dan JSON.
- `FR-HIST-04` File gagal memiliki tautan ke log dan recovery action.
- `FR-HIST-05` Database dibackup otomatis sebelum migrasi schema.
- `FR-HIST-06` Pengguna dapat export/import backup pengaturan, preset, dan draft.
- `FR-HIST-07` Secret menggunakan mekanisme backup terpisah atau harus dimasukkan ulang; tidak diekspor plaintext.
- `FR-HIST-08` Restore menampilkan isi, versi, dan konflik sebelum diterapkan.

### Acceptance criteria

- Restore database lama diuji pada minimal dua versi schema sebelumnya.
- Backup rusak tidak menimpa database aktif.
- Report tidak berisi API key atau data rahasia.

## 24. EP-14 — Integrasi Windows dan kenyamanan

**Prioritas:** P2

**Target:** v0.9.0–v1.0.0

- Drag-and-drop file dan folder.
- Context menu Explorer: `Process with Metadata Studio` sebagai fitur opt-in.
- Tombol buka sumber, buka output, dan reveal file.
- Dark mode mengikuti sistem.
- Shortcut keyboard untuk navigasi dan operasi batch.
- Filter cepat: semua, aktif, siap, review, gagal, dan dilewati.
- Saved filters untuk produksi volume besar.
- Layout density normal/compact.
- Estimasi ruang disk output sebelum batch besar.
- Pemeriksaan nama file dan normalisasi opsional dengan preview serta Undo.

## 25. Model data yang diusulkan

SQLite menjadi sumber kebenaran untuk operasi persisten. File JSON lama dimigrasikan dengan backup.

### 25.1 Entitas utama

| Entitas              | Data inti                                                                              |
| -------------------- | -------------------------------------------------------------------------------------- |
| `assets`             | id, hash, path, relative path, media kind, ukuran, modified time, technical metadata   |
| `batches`            | id, status, source, output, preset, marketplace, provider strategy, timestamps         |
| `jobs`               | id, batch id, asset id, stage, status, attempt, progress, heartbeat, error code        |
| `drafts`             | asset id, version, title, description, keywords, category, attributes, provider, model |
| `validation_results` | draft version, severity, rule id, field, message, source version                       |
| `output_results`     | job id, path, metadata format, verified, warnings, checksum                            |
| `presets`            | id, schema version, name, configuration, built-in flag                                 |
| `watch_profiles`     | input, output, preset, enabled, schedule, last scan                                    |
| `provider_events`    | provider, key id tersamarkan, result, cooldown, timestamp                              |
| `batch_events`       | append-only audit log tanpa secret                                                     |

### 25.2 Aturan integritas

- Setiap perubahan draft membuat versi baru atau menyimpan revision history yang dapat di-Undo.
- `completed` hanya valid jika output selesai dan verifikasi telah dijalankan.
- Penulisan output menggunakan file sementara lalu atomic rename jika filesystem mendukung.
- Path harus dinormalisasi dan diverifikasi tetap berada di source/output root yang diizinkan.
- Delete record tidak otomatis menghapus media.
- Migrasi schema harus transactional dan membuat backup terlebih dahulu.

## 26. State machine job

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Preparing
  Preparing --> Processing
  Processing --> Validating
  Validating --> Review: warning atau confidence rendah
  Validating --> Writing: valid
  Review --> Writing: disetujui
  Review --> Processing: generate ulang
  Writing --> Verifying
  Verifying --> Completed
  Preparing --> Failed
  Processing --> Failed
  Validating --> Failed
  Writing --> Failed
  Verifying --> Failed
  Failed --> Pending: retry
  Pending --> Paused
  Processing --> Paused: checkpoint aman
  Paused --> Pending: resume
  Pending --> Canceled
  Completed --> [*]
  Canceled --> [*]
```

## 27. Arsitektur dan batas keamanan

### 27.1 Batas proses

- Renderer tidak mendapatkan akses Node.js langsung.
- Semua filesystem, database, model execution, dan update dilakukan di main process atau worker terbatas.
- IPC menggunakan channel eksplisit, validasi tipe runtime, serta validasi root path.
- Operasi CPU berat dan renderer media tidak boleh memblokir event loop UI.
- Tool eksternal dijalankan dengan argumen terstruktur, bukan command string dari input pengguna.

### 27.2 Data dan privasi

- Ollama memproses preview secara lokal.
- Gemini hanya menerima preview terkompresi yang diperlukan, bukan file resolusi penuh kecuali secara eksplisit dibutuhkan dan disetujui.
- UI harus menunjukkan provider aktif dan apakah data meninggalkan perangkat.
- API key disimpan menggunakan Electron safeStorage/Windows protection.
- Clipboard key dibersihkan hanya jika dapat dilakukan tanpa merusak clipboard pengguna; default tidak melakukan manipulasi diam-diam.
- Log melakukan redaction URL query, token, header, dan path sensitif bila laporan dibagikan.
- Telemetry nonaktif secara default.

### 27.3 Auto-update

- Update hanya berasal dari repository/release resmi.
- Manifest dan checksum diverifikasi oleh updater.
- Instalasi update ditunda selama batch aktif.
- Release notes ditampilkan sebelum restart.
- Target v1.0.0 memakai code signing untuk mengurangi peringatan Windows SmartScreen.
- Rollback mempertahankan backup database yang kompatibel.

## 28. UX dan accessibility requirements

- Semua tombol icon-only memiliki `aria-label` dan tooltip.
- Navigasi dan workflow utama dapat dipakai dengan keyboard.
- Focus state terlihat jelas.
- Status tidak disampaikan dengan warna saja; selalu ada icon dan teks.
- Error memakai bahasa: penyebab, dampak, dan tindakan berikutnya.
- Progress download dan batch memakai semantic progress element atau ekuivalen yang dapat dibaca screen reader.
- Animasi menghormati `prefers-reduced-motion`.
- Kontras teks memenuhi WCAG AA.
- Modal memiliki fokus awal, focus trap, Escape, dan pengembalian fokus.
- Layout minimum 980×640 tetap dapat dioperasikan tanpa tombol utama tersembunyi.
- Daftar 1.000+ item memakai virtualisasi agar scroll tetap responsif.
- Operasi lebih dari 300 ms memberikan feedback visual.

## 29. Error taxonomy dan recovery

| Kategori       | Contoh                                       | Recovery                                        |
| -------------- | -------------------------------------------- | ----------------------------------------------- |
| `SOURCE_*`     | file hilang, permission, berubah saat proses | scan ulang, pilih ulang, skip                   |
| `PREVIEW_*`    | SVG/EPS/AI tidak dapat dirender              | instal/repair adapter, simpan AI PDF-compatible |
| `VIDEO_*`      | codec tidak didukung, FFmpeg gagal           | tampilkan detail codec, saran konversi          |
| `OLLAMA_*`     | service mati, model tidak ada, timeout       | start service, pull model, retry                |
| `GEMINI_*`     | key invalid, rate limit, quota, network      | rotate key, cooldown, fallback sesuai consent   |
| `AI_PARSE_*`   | JSON tidak lengkap atau schema salah         | repair parse, retry terkontrol, review          |
| `VALIDATION_*` | field wajib, limit, policy risk              | edit field, auto-fix aman, validasi ulang       |
| `OUTPUT_*`     | disk penuh, permission, file terkunci        | pilih output lain, kosongkan disk, retry        |
| `EMBED_*`      | format tidak mendukung metadata penuh        | sidecar/CSV fallback, warning                   |
| `VERIFY_*`     | metadata baca ulang tidak cocok              | tulis ulang, simpan hasil gagal                 |
| `UPDATE_*`     | manifest tidak ada, download gagal           | retry, buka halaman release                     |

Setiap error menyimpan `code`, `userMessage`, `technicalDetail`, `retryable`, `recoveryActions`, dan timestamp.

## 30. Logging dan diagnostik

- Log UI ringkas tetap tersedia per batch.
- Log teknis memakai file berotasi dengan batas ukuran dan retensi.
- Setiap event memiliki batch ID, job ID, asset ID, stage, provider, attempt, dan durasi.
- Tidak mencatat API key, authorization header, preview base64, atau respons mentah sensitif.
- Tombol `Salin laporan diagnostik` melakukan redaction otomatis.
- Diagnostics bundle berisi versi aplikasi, OS, dependency versions, konfigurasi non-secret, ringkasan error, dan potongan log relevan.
- Pengguna melihat isi bundle sebelum menyimpan atau membagikannya.

## 31. Performa dan reliability

- Maksimum default satu job AI aktif; concurrency lanjutan hanya setelah profiling.
- Preview cache memiliki batas ukuran dan strategi eviction.
- Thumbnail/list memakai lazy loading dan virtualisasi.
- SQLite memakai transaksi singkat dan indeks untuk status, batch, asset hash, serta modified time.
- Memory target pada batch gambar biasa: <1 GB di luar beban model Ollama.
- UI tidak menyimpan base64 preview seluruh library sekaligus.
- Watch Folder menggunakan debounce dan stability window.
- Shutdown handler memberi waktu checkpoint dengan batas maksimum agar Windows tidak menggantung.
- Proses external tool mempunyai timeout, kill tree, dan pembersihan temporary directory.

## 32. Strategi pengujian

### 32.1 Unit test

- Validator setiap marketplace.
- Parser respons AI dan JSON repair.
- Keyword normalization dan duplicate removal.
- State machine job.
- Path containment dan sanitization.
- Preset migration.
- Error mapping dan redaction.

### 32.2 Integration test

- Database queue → process → output → verify.
- Ollama mock dan Gemini mock untuk success, timeout, 429, 5xx, malformed JSON, dan key rotation.
- ExifTool untuk JPEG, PNG, TIFF, SVG/sidecar, EPS/AI, dan video sesuai dukungan.
- FFmpeg pada beragam codec dan orientasi.
- Crash/restart pada setiap stage utama.
- Disk penuh dan output permission denied.

### 32.3 End-to-end test

- First-run setup.
- Batch campuran gambar/vector/video.
- Pause, restart aplikasi, resume.
- Review Inbox dan batch edit.
- Watch Folder ke output.
- Update tersedia → download → restart & install.
- Migrasi database dari versi sebelumnya.

### 32.4 Corpus pengujian

- File valid dan rusak untuk setiap extension.
- Nama file Unicode, spasi, karakter panjang, dan nested directory.
- Gambar tanpa subjek jelas, banyak subjek, teks, brand-like marks, dan background transparan.
- Video pendek/panjang, vertical/horizontal, fade, black frame, scene changes, dan tanpa audio.
- SVG dengan external link/script untuk security test.
- AI PDF-compatible dan non-compatible.

### 32.5 Acceptance gate rilis

- Typecheck dan lint tanpa error.
- Unit/integration test lulus.
- Build installer dan updater artifacts berhasil.
- Smoke test clean install dan upgrade dari versi sebelumnya.
- Database migration serta rollback backup diuji.
- Tidak ada secret pada repository, log, installer config, atau diagnostics sample.
- Manual UX pass untuk keyboard, focus, reduced motion, dan resolusi minimum.

## 33. Distribusi, versioning, dan migrasi

- Semantic versioning: major untuk perubahan kompatibilitas besar, minor untuk fitur, patch untuk perbaikan.
- Setiap release memiliki changelog yang menjelaskan fitur, perbaikan, known issues, dan migration notes.
- Stable installer memakai nama `Local-Metadata-Studio-Setup.exe`.
- GitHub Release menyertakan installer, `latest.yml`, dan blockmap.
- Update tidak berjalan saat batch aktif.
- Database menyimpan schema version.
- Backup dibuat sebelum migrasi dan diberi timestamp.
- Jika migrasi gagal, aplikasi tidak membuka database setengah termigrasi.
- Minimum satu versi sebelumnya diuji untuk setiap minor release; target v1.0.0 menguji dua versi sebelumnya.

## 34. Dependency dan lisensi

Sebelum dependency baru dibundel:

- Verifikasi lisensi untuk distribusi komersial/pribadi.
- Catat versi, sumber download, checksum, dan update policy.
- Audit ukuran installer dan CVE.
- Pastikan binary sesuai Windows x64.
- Sediakan attribution/license notices bila diwajibkan.
- FFmpeg, Ghostscript/renderer alternatif, SQLite binding, dan perceptual hashing harus ditinjau khusus.

## 35. Risiko dan mitigasi

| Risiko                                | Dampak                      | Mitigasi                                                               |
| ------------------------------------- | --------------------------- | ---------------------------------------------------------------------- |
| Aturan marketplace berubah            | Validator menjadi usang     | Profil terversi, audit berkala, tautan sumber, update cepat            |
| Metadata embedded tidak dibaca portal | Field kosong setelah upload | Verifikasi per format, sidecar/CSV fallback, penjelasan kompatibilitas |
| Hallucination AI                      | Metadata salah atau ditolak | Prompt faktual, confidence, validator, Review Inbox                    |
| Gemini limit lintas key/project       | Batch berhenti              | Dashboard cooldown, fallback, status per project jika diketahui        |
| Ollama memakai resource tinggi        | Komputer lambat             | Model rekomendasi ringan, concurrency 1, resource warning              |
| Renderer file berbahaya               | Security/crash              | Sandbox process, timeout, external resource off, dependency patching   |
| Database rusak                        | Histori dan antrean hilang  | WAL/transaction, backup, integrity check, recovery copy                |
| Watch Folder loop                     | File diproses berulang      | Root validation, fingerprint, processed index, loop guard              |
| Installer unsigned                    | SmartScreen warning         | Code signing sebelum atau pada v1.0.0                                  |
| Fitur terlalu kompleks                | Pengguna nonteknis bingung  | Preset, progressive disclosure, default aman, Setup Assistant          |

## 36. Urutan implementasi detail

### v0.7.0 — Operational Resilience

**Must have**

- SQLite dan migrasi draft lama.
- Persistent queue dan state machine.
- Pause, resume, cancel, retry.
- Crash recovery dan resume banner.
- Validator framework.
- Aturan Adobe Stock dan Shutterstock yang telah diverifikasi.
- Model data kategori dan atribut submission.
- Error taxonomy serta recovery actions.

**Should have**

- Filter status dan retry terpilih.
- Log teknis berotasi.
- Estimasi waktu sederhana.

**Release exit criteria**

- Simulasi crash pada setiap stage tidak kehilangan job selesai.
- Batch 500 gambar dapat dilanjutkan.
- Semua limit deterministik Adobe/Shutterstock memiliki test.

### v0.8.0 — Media Intelligence

**Must have**

- FFmpeg/ffprobe dan multi-frame video analysis.
- Renderer EPS dan peningkatan AI preview.
- Confidence score.
- Review Inbox.
- Exact dan near-duplicate detection.

**Should have**

- Contact sheet tuning.
- Cache preview terbatas.
- Klasifikasi vector lebih detail.

**Release exit criteria**

- Corpus media campuran dapat diproses tanpa crash aplikasi.
- File berisiko masuk Review Inbox secara konsisten.
- Temporary file selalu dibersihkan.

### v0.9.0 — Hands-off Automation

**Must have**

- Watch Folder.
- System tray dan notifikasi Windows.
- Setup Assistant.
- Preset produksi.
- Gemini quota dashboard dan provider fallback consent.
- Batch editor dengan Undo.
- Kategori dan submission attributes UI.

**Should have**

- Scheduler.
- Context menu Windows.
- Import/export preset.

**Release exit criteria**

- Watch Folder berjalan minimal 8 jam pada soak test tanpa loop atau memory leak signifikan.
- Pengguna baru dapat menyelesaikan setup dengan alur UI.
- Batch edit dapat di-Undo penuh.

### v1.0.0 — Production Readiness

**Must have**

- Stabilitas dan performance pass.
- Histori dan laporan batch.
- Backup/restore serta migrasi teruji.
- Diagnostics bundle dengan redaction.
- Keyboard/accessibility pass.
- Installer dan updater production-ready.
- Code signing jika sertifikat tersedia.
- Dokumentasi pengguna dan troubleshooting.
- Profil enam marketplace diaudit dan diberi tanggal verifikasi.

**Release exit criteria**

- Clean install, upgrade, rollback backup, dan uninstall diuji.
- Tidak ada P0/P1 bug terbuka.
- Soak test batch besar selesai.
- Known limitations ditampilkan secara jelas.

## 37. Backlog setelah v1.0.0

- Plugin/adaptor marketplace agar aturan dapat diperbarui independen.
- API upload resmi jika platform menyediakan dan ketentuannya memungkinkan.
- Integrasi SFTP/FTP generik untuk portal yang mendukung.
- Model lokal tambahan dan benchmark kualitas/kecepatan.
- OCR dan text safety yang lebih kuat.
- Pengelompokan seri aset serta konsistensi metadata antar-varian.
- Template release/model release manager.
- Dukungan macOS setelah dependency dan signing siap.
- Optional encrypted cloud backup yang sepenuhnya opt-in.

## 38. Keputusan produk yang sudah ditetapkan

1. Windows menjadi platform utama sampai v1.0.0.
2. Ollama adalah provider default.
3. Gemini adalah cloud provider opsional dengan multi-key.
4. File sumber tidak pernah dimodifikasi.
5. Output menggunakan salinan file dan verifikasi baca ulang.
6. Metadata profile dipilih sebelum batch.
7. Batch default berjalan berurutan untuk stabilitas.
8. Update dipasang setelah download dan restart pengguna.
9. Secret tidak masuk preset, report, log, atau repository.
10. Browser automation portal bukan bagian dari scope v1.0.0.
11. Seluruh profil marketplace dibatasi maksimal 49 keyword per aset.

## 39. Keputusan yang masih terbuka

- Library SQLite yang akan digunakan dan dampaknya pada native build.
- Renderer EPS/AI yang lisensinya paling sesuai.
- Apakah FFmpeg dibundel penuh atau diunduh saat setup.
- Formula confidence dan proses kalibrasinya.
- Format sidecar standar untuk file yang metadata embedded-nya terbatas.
- Retensi default histori, cache, dan log.
- Kebijakan auto-fix validator yang aman.
- Ketersediaan sertifikat code signing.
- Apakah scheduler “saat idle” cukup stabil untuk v0.9.0.
- Detail aturan resmi terbaru untuk MiriCanvas, Freepik, Vecteezy, dan Depositphotos.

## 40. Definition of Ready

Sebuah fitur siap dikerjakan jika:

- Masalah dan pengguna sasaran jelas.
- Requirement memiliki ID dan acceptance criteria.
- Dependency dan lisensi telah diperiksa.
- Perubahan database/migrasi telah dirancang.
- Kondisi error dan recovery telah ditentukan.
- Dampak privasi/cloud telah dijelaskan.
- Desain UI memiliki state loading, empty, success, warning, error, dan disabled.
- Test plan tersedia.

## 41. Definition of Done

Sebuah fitur selesai jika:

- Acceptance criteria terpenuhi.
- Typecheck, lint, test, dan build lulus.
- Tidak ada secret atau data sensitif pada log.
- Error memiliki recovery action.
- Dokumentasi pengguna dan changelog diperbarui.
- Migrasi serta backward compatibility diuji bila relevan.
- UI dapat digunakan dengan keyboard dan memiliki focus state.
- Fitur diuji pada file valid, rusak, besar, Unicode, dan nested path yang relevan.
- Installer upgrade diuji jika perubahan menyentuh main process, dependency binary, atau data storage.
- PRD dan keputusan teknis diperbarui bila implementasi berbeda dari rencana.

## 42. Referensi aturan resmi

- [Adobe Stock — Tips for effective titles and keywords](https://helpx.adobe.com/stock/contributor/content-policies-guidelines/metadata/tips-effective-titles-keywords.html)
- [Adobe Stock — Contributor upload guidelines](https://helpx.adobe.com/stock/contributor/content-policies-guidelines/content-policies/content-upload-guidelines.html)
- [Adobe Stock — Vector keywords and metadata](https://helpx.adobe.com/stock/contributor/content-policies-guidelines/metadata/keywords-metadata-submitting-vectors.html)
- [Adobe Stock — CSV requirements](https://helpx.adobe.com/stock/contributor/manage-your-portfolio/csv-requirements-content.html)
- [Shutterstock — Contextual metadata requirements](https://submit.shutterstock.com/help/en/articles/10617427-content-publishing-standards-contextual-metadata)
- [Shutterstock — Description and keyword best practices](https://submit.shutterstock.com/help/en/articles/10594702-description-and-keyword-best-practices)

Aturan marketplace harus diperiksa ulang sebelum setiap minor release yang mengubah validator. Bila dua halaman resmi berbeda, gunakan aturan yang paling spesifik terhadap jenis media dan alur submission, lalu catat keputusan tersebut.

## 43. Riwayat perubahan dokumen

| Tanggal         | Versi dokumen | Perubahan                                            |
| --------------- | ------------- | ---------------------------------------------------- |
| 19 Agustus 2026 | 1.0-draft     | Dokumen awal roadmap v0.7.0 sampai v1.0.0            |
| 19 Agustus 2026 | 1.1-draft     | Menetapkan batas global maksimal 49 keyword per aset |
