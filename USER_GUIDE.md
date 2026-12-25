# Panduan Pengguna — Executive Project Monitor

Panduan ini menjelaskan cara memakai modul **Executive Project Monitor** di Odoo 18 Community Edition.

**Versi modul:** 18.0.1.6.0  
**Platform:** Odoo 18.0 Community Edition  
**Tanggal:** 25 Desember 2026  
**Cakupan:** UI web Odoo, dashboard eksekutif, laporan, checklist, dan REST API mobile.

## Daftar isi

- [1. Peran pengguna](#1-peran-pengguna)
- [2. Membuka aplikasi](#2-membuka-aplikasi)
- [3. Master data (Administrator)](#3-master-data-administrator)
- [4. Membuat dan mengelola peluang](#4-membuat-dan-mengelola-peluang)
- [5. Menandai Won dan membuat proyek](#5-menandai-won-dan-membuat-proyek)
- [6. Mengelola proyek](#6-mengelola-proyek)
- [7. Menandai Lost](#7-menandai-lost)
- [8. Arti angka progres](#8-arti-angka-progres)
- [9. Dashboard](#9-dashboard)
- [10. Chatter dan update terakhir](#10-chatter-dan-update-terakhir)
- [11. Konfigurasi lanjutan (Administrator)](#11-konfigurasi-lanjutan-administrator)
- [12. Pertanyaan umum](#12-pertanyaan-umum)
- [13. Troubleshooting dan backup](#13-troubleshooting-dan-backup)
- [14. Untuk tim teknis: REST API mobile](#14-untuk-tim-teknis-rest-api-mobile)
- [15. Referensi](#15-referensi)

## 1. Peran pengguna

| Peran | Group Odoo | Yang bisa dilihat / dilakukan |
| --- | --- | --- |
| User | Project Monitor / User | Membuat dan mengelola peluang/proyek yang ia buat; hanya melihat **project yang ia buat**; melihat dashboard “Milik saya”; memakai checklist; menulis chatter. |
| Manager | Project Monitor / Manager | Melihat semua peluang, proyek, checklist, dan dashboard “Semua eksekutif”. |
| Administrator | Project Monitor / Administrator | Melihat semua data; mengelola Template Checklist, Health Status, Checklist Owner, Alasan Kalah; menghapus/memoderasi chatter. Group ini juga mewarisi Settings Odoo. |

Cara memberi group: **Settings → Users & Companies → Users**, buka user, pilih tab **Access Rights**, lalu tambahkan **Project Monitor / User**, **Project Monitor / Manager**, atau **Project Monitor / Administrator**.

> User dan Manager tidak otomatis menjadi Administrator. Group **Project Monitor / Administrator** mewarisi hak **Settings** Odoo; Odoo Administrator bawaan otomatis dimasukkan ke group ini saat modul dipasang.

## 2. Membuka aplikasi

Setelah modul diinstal, buka menu aplikasi **Project Monitor**. Menu utama:

- **Dashboard** — ringkasan eksekutif.
- **Peluang** — daftar peluang/opportunity yang masih terbuka.
- **Proyek** — daftar proyek hasil konversi peluang Won.
- **Laporan** — empat laporan: Proyek per Kesehatan, Peluang berdasarkan Stage, Proyek berdasarkan Stage, dan Laporan Grafis.
- **Konfigurasi** — hanya Administrator: Template Checklist, Alasan Kalah, Health Status, Checklist Owner.

### Setelah login

- Anggota **User** dan **Manager** langsung diarahkan ke **Dashboard Project Monitor** setelah login.
- **Administrator** tidak dipaksa ke dashboard; ia masuk ke landing Odoo biasa dan dapat membuka aplikasi Project Monitor dari menu aplikasi.

Tampilan memakai chrome Odoo 18 (top bar dan kontrol Odoo) dengan palet ungu Odoo (`#714B67`), topbar putih, dashboard OWL kustom, dan komponen checklist kustom.

![Dashboard Project Monitor](docs/screenshots/dashboard.png)

## 3. Master data (Administrator)

### Health Status

**Project Monitor → Konfigurasi → Health Status** berisi:

| Nama | Level | Arti |
| --- | --- | --- |
| On Track | 0 | Sehat |
| At Risk | 1 | Perlu perhatian |
| Off Track | 2 | Kritis |

Level menentukan warna badge dan urutan proyek pada dashboard. Anda dapat menambah/mengubah label; field Health pada peluang/proyek memakai M2O ke master ini.

### Checklist Owner

Role penanggung jawab template: **PIC, Presales, Finance, Legal, PM**. Setiap role bisa memiliki *Default Assignee*. Saat checklist peluang dibuat, assignee diambil dari default assignee role; jika kosong, dipakai PIC peluang.

### Template Checklist

**Project Monitor → Konfigurasi → Template Checklist** berisi 15 item bawaan:

- **Canvassing** (3): Identifikasi kebutuhan pelanggan, Verifikasi anggaran & waktu, Tentukan PIC & stakeholder.
- **Qualification** (4): Survey lokasi, Analisis kebutuhan teknis, Estimasi biaya awal, Validasi kelayakan komersial.
- **Proposal / Negotiation** (5): Susun proposal teknis, Susun penawaran harga, Presentasi ke pelanggan, Negosiasi komersial, Review kontrak & legal.
- **Won** (3): Kontrak ditandatangani, Serah terima ke tim delivery, Kick-off internal (tidak wajib).

Setiap baris memiliki Pipeline Stage (M2O ke `crm.stage`), Checklist Item, Required, Owner Role, Due (days), dan Active.

Aturan penting:

- Item aktif diambil saat peluang dibuat; item peluang tidak berubah otomatis bila template diubah kemudian.
- Setiap pasangan (peluang, template) hanya dibuat sekali.
- Stage dengan `Executive Pipeline Stage = True` yang dipakai; saat ini Canvassing, Qualification, Proposal / Negotiation, Won.

### Alasan Kalah

**Project Monitor → Konfigurasi → Alasan Kalah** berbasis model bawaan `crm.lost.reason`. Modul menyediakan:

- Harga
- Kalah Tender
- Ditunda Klien
- Teknis Tidak Feasible

Alasan nonaktif tetap tersimpan pada data historis tetapi tidak muncul di dropdown alasan kalah.

## 4. Membuat dan mengelola peluang

Buka **Project Monitor → Peluang**, klik **New**.

Field utama:

- **Peluang** — nama peluang/proyek (wajib).
- **Pelanggan** — partner. Anda dapat memilih pelanggan yang ada atau membuat pelanggan baru.
- **PIC** — penanggung jawab peluang.
- **Nilai peluang**, **Target tutup**, **Probabilitas**.
- **Kesehatan** — radio On Track / At Risk / Off Track.
- **Progres keseluruhan** dan **Progres tahap aktif** — dihitung otomatis; lihat penjelasan di bagian 8.
- **Isu aktif** dan **Tanggal kejadian** — isi jika ada kendala; tanggal adalah tanggal mulai/temuan isu.
- **Update terakhir** — otomatis dari komentar chatter terakhir; tidak diedit langsung.
- **Terakhir di-review** dan **Direview oleh** — diisi manual.
- **Aktivitas berikutnya** dan **Batas waktu** — diambil dari aktivitas (Activities) di chatter; jadwalkan aktivitas lewat panel chatter, bukan diketik manual.
- **Checklist** — tab berisi kelompok checklist per tahap.
- **Detail** — catatan peluang, alasan kalah (jika ada), deskripsi.

Tekan **Save** / simpan seperti biasa. Baris stage di atas form dapat diklik untuk memindahkan tahap.

![Form peluang dengan ringkasan eksekutif dan checklist](docs/screenshots/lead-form.png)

### Memindahkan tahap

Saat peluang dipindah ke tahap dengan urutan lebih tinggi:

- Semua item checklist pada tahap sebelumnya otomatis ditandai **Selesai**.
- Item tahap yang dilewati dibuat/dipertahankan; tidak ada item baru yang menggandakan item lama.
- Progres keseluruhan dan tahap aktif dihitung ulang.

Saat peluang dipindah mundur:

- Tidak ada item baru yang dibuat.
- Item yang sebelumnya sudah selesai tetap selesai; checklist lama dipakai ulang.

Contoh: peluang di Proposal memiliki Canvassing 3/3 dan Qualification 4/4 selesai; item Proposal bisa diselesaikan satu per satu. Jika peluang dipindah ke Qualification lalu kembali ke Proposal, total item tetap 15 dan tidak ada duplikasi.

### Checklist

Pada tab **Checklist**:

- Klik header tahap untuk membuka/menutup kelompok.
- Centang item untuk menandai selesai; hapus centang untuk membuka kembali.
- Tahap aktif biasanya terbuka; tahap selesai atau mendatang dapat dibuka dengan klik.
- Setiap item menampilkan nama, assignee, dan tenggat.
- Perubahan langsung memperbarui progress.

## 5. Menandai Won dan membuat proyek

### Cara 1 — Tombol Tandai Won (disarankan)

1. Buka peluang yang belum Won.
2. Klik **Tandai Won**.
3. Dialog **Konversi ke Proyek** tampil:
   - Nama Proyek
   - Manajer Proyek
   - Tanggal Mulai
   - Ringkasan checklist: 15 item dipakai ulang, item tahap lama sudah selesai.
4. Klik **Buat Proyek**. Peluang menjadi stage Won dan proyek dibuat.
5. Form proyek terbuka otomatis.

### Cara 2 — Stage Won langsung / tombol Won CRM bawaan

Jika peluang dipindah ke stage **Won** (manual atau tombol Won CRM standar), modul otomatis membuat proyek dari peluang tersebut. Proyek membawa checklist yang sama; tidak ada item baru yang dibuat ulang.

### Apa yang terjadi saat konversi?

- `exec_lead_id` pada proyek terhubung ke peluang sumber; `exec_project_ids` pada peluang menunjuk ke proyek.
- 15 item checklist menjadi 15 task proyek:
  - task dari tahap Canvassing, Qualification, Proposal / Negotiation berstatus **Done**;
  - task tahap Won terbuka.
- Progres proyek dihitung dari task / template yang sama.
- Peluang menjadi Won dan tidak lagi muncul di daftar **Peluang** (daftar hanya menampilkan peluang terbuka).
- Project Manager diset dari dialog atau PIC peluang. Hanya **pembuat proyek** (converter) yang otomatis menjadi follower proyek.
- Proyek memakai `privacy_visibility = followers`, tetapi aturan global modul membatasi User ke project dengan `create_uid = user.id`. User tidak mendapat akses proyek lain hanya karena menjadi follower, task assignee, atau pembuat peluang sumber.
- Manager dan Administrator melihat semua project tanpa bergantung pada follower.

Catatan: tombol **New** di daftar Proyek sengaja tidak ditampilkan; proyek dibuat melalui konversi peluang Won, bukan dibuat manual dari daftar.

## 6. Mengelola proyek

Form proyek menampilkan:

- **Peluang sumber** dan tombol **Buka Peluang**.
- **Tandai stage checklist** di header (Canvassing → Qualification → Proposal / Negotiation → Won).
- **Ringkasan eksekutif**: Kesehatan, dua progress, Isu aktif, Tanggal kejadian, Update terakhir, Aktivitas berikutnya, Batas waktu.
- **Checklist**: daftar task per tahap; tahap selesai ditampilkan dengan badge Selesai; tahap aktif terbuka.
- Tombol **Semua Task Checklist** membuka list `project.task` untuk proyek tersebut.
- Tab **Detail** berisi deskripsi.
- Chatter untuk diskusi, aktivitas, dan pengikut.

Mengubah checklist proyek:

- Centang task di widget Checklist (status task menjadi Done).
- Atau buka task lewat **Semua Task Checklist**; ubah status/assignee/deadline di sana.
- Progres proyek dihitung dari task checklist (bukan dari task non-checklist).

## 7. Menandai Lost

1. Buka peluang yang belum Won.
2. Klik **Tandai Lost**.
3. Wizard Lost muncul. Pilih **Alasan kalah** (wajib).
4. Opsional isi catatan tambahan.
5. Klik **Tandai Lost**. Peluang diarsipkan dan tidak muncul di daftar peluang terbuka; data tetap tersimpan.

Catatan: peluang pada stage Won tidak menampilkan tombol Lost di form.

## 8. Arti angka progres

Contoh peluang pada tahap Proposal:

| Angka | Rumus | Contoh |
| --- | --- | --- |
| **Progres keseluruhan** | item selesai ÷ seluruh item checklist | 9 item selesai dari 15 = 60% |
| **Progres tahap aktif** | item selesai pada tahap sekarang ÷ item tahap sekarang | 2 selesai dari 5 item Proposal = 40% |

Catatan:

- Seluruh item dari semua tahap memang dibuat sejak awal. Karena itu peluang tahap awal dapat memiliki progres keseluruhan kecil (misalnya 3/15 = 20%).
- Saat peluang maju, item tahap lama otomatis selesai; saat mundur, item lama tetap ada dan tidak diduplikasi.
- Proyek menghitung progres dengan rumus yang sama dari task checklist.

## 9. Dashboard

### Cakupan

- **Semua eksekutif** (Manager/Administrator): semua peluang dan proyek.
- **Milik saya** (User): peluang yang dibuat user dan **proyek yang dibuat user** (bukan sekadar proyek dari peluangnya).

Label cakupan tampil di kanan atas dashboard.

### Filter periode

Pilih bulan pada dropdown. Periode memfilter record berdasarkan tanggal pembuatan (`create_date`). Pilihan **Semua waktu** menampilkan seluruh data. Bulan ditampilkan dalam nama Indonesia (Desember 2026, dst.).

### Komponen

- **KPI**: Nilai pipeline aktif, Proyek berjalan, Win rate, Perlu perhatian.
- **KPI dapat diklik**: Proyek berjalan membuka daftar proyek aktif; Win rate membuka daftar peluang tertutup (Won/Lost beserta hasil dan alasan kalah); Perlu perhatian membuka daftar proyek At Risk/Off Track. Daftar mengikuti periode dan scope dashboard.
- **Pipeline per tahap dapat diklik**: klik baris Canvassing, Qualification, atau Proposal / Negotiation untuk membuka daftar peluang terbuka pada stage tersebut, dengan periode dan scope yang sama.
- **Pipeline per tahap**: jumlah peluang terbuka dan nilai per tahap.
- **Kesehatan portofolio**: distribusi On Track / At Risk / Off Track dan risiko utama.
- **Perlu perhatian**: daftar proyek dengan health At Risk/Off Track, diurutkan berdasarkan tingkat risiko dan tenggat aktivitas.
- Klik baris proyek membuka form proyek kustom (ringkasan eksekutif, checklist, isu, dan aktivitas).
- **Lihat semua proyek** membuka daftar proyek.
- **Ekspor** mengunduh file XLSX ringkasan dashboard.

Ekspor XLSX berisi sheet **Ringkasan** (KPI, pipeline, kesehatan) dan **Proyek Perlu Perhatian** (detail proyek, isu, aktivitas, tenggat).

### Laporan

![Laporan Grafis](docs/screenshots/report-graph.png)

Menu **Project Monitor → Laporan** memiliki empat pilihan:

- **Proyek per Kesehatan** – daftar proyek yang dikelompokkan berdasarkan kesehatan; klik header group untuk membuka detail.
- **Peluang berdasarkan Stage** – tabel pivot jumlah dan nilai peluang aktif per stage (termasuk Won). Lost yang diarsipkan tidak masuk laporan ini.
- **Proyek berdasarkan Stage** – tabel pivot jumlah proyek aktif per stage proyek (`exec_stage_id`).
- **Laporan Grafis** – halaman grafik: KPI peluang/proyek, grafik peluang per stage, grafik proyek per stage, kesehatan portofolio, filter periode, serta tombol ke tiga laporan tabel.

Semua laporan mengikuti cakupan akses: Manager/Administrator melihat semua; User hanya melihat peluang/proyek miliknya. Periode pada Laporan Grafis memakai tanggal pembuatan record.

## 10. Chatter dan update terakhir

- Semua pengguna dapat menulis komentar/note dan menjadwalkan aktivitas.
- Pengguna non-Administrator dapat mengedit pesan miliknya sendiri.
- **Menghapus pesan hanya Administrator**. Menu aksi pesan non-Admin tidak menampilkan Hapus; server juga menolak permintaan hapus.
- Saat komentar baru dikirim, field **Update terakhir** peluang/proyek otomatis diperbarui dari komentar tersebut, beserta tanggal dan penulisnya.
- Pesan sistem/otomatis (misalnya “Lead/Opportunity created”) tidak dianggap sebagai update terakhir.

Untuk mengisi **Aktivitas berikutnya** dan **Batas waktu**, klik **Activities** di panel chatter, lalu jadwalkan aktivitas dengan summary dan due date.

## 11. Konfigurasi lanjutan (Administrator)

### Template Checklist

- Buka menu Template Checklist.
- Daftar menampilkan item dengan kolom Pipeline Stage, Checklist Item, Required, Owner Role, Due (days), Active. List dapat diedit langsung.
- Gunakan filter **Active/Archived** dan **Group By** Stage/Owner Role.
- Stage yang dipilih harus stage pipeline (exec_is_pipeline=True).
- Perubahan template hanya berlaku untuk peluang baru; peluang lama memakai checklist yang sudah dibuat.

### Health Status

Tambah/ubah label dan level. Level dipakai untuk warna badge (`0` hijau, `1` kuning, `2` merah) dan prioritas dashboard. Jangan menghapus status yang sedang dipakai; nonaktifkan saja.

### Checklist Owner

Atur role dan default assignee. Default assignee dipakai saat checklist peluang dibuat; jika kosong, assignee = PIC peluang.

### Alasan Kalah

Tambah/ubah/nonaktifkan alasan. Alasan aktif muncul di wizard Lost.

## 12. Pertanyaan umum

**User tidak melihat menu Project Monitor?**  
Pastikan user memiliki group Project Monitor / User, Manager, atau Administrator.

**User tidak bisa melihat peluang/proyek rekan?**  
Sesuai aturan: User hanya melihat peluang yang ia buat dan project yang ia buat. Manager dan Administrator melihat semua. User tidak bisa membuka project orang lain meskipun ia ditambahkan sebagai follower atau assignee task.

**Kenapa daftar Proyek tidak memiliki tombol New?**  
Proyek dibuat dari peluang Won. Gunakan tombol Tandai Won di peluang. Ini sengaja agar semua proyek memiliki jejak peluang dan checklist yang konsisten.

**Kenapa progres keseluruhan peluang baru kecil?**  
Checklist semua tahap dibuat sejak awal; tahap mendatang belum selesai. Progres tahap aktif menunjukkan kemajuan tahap sekarang.

**Saya pindah tahap lalu kembali; apakah checklist terduplikasi?**  
Tidak. Item lama dipakai ulang; tidak ada item baru untuk stage yang sudah ada.

**Apakah saya bisa mengedit Update terakhir?**  
Tidak dari form; field ini otomatis dari komentar chatter. Untuk memperbarui, kirim komentar/note baru. (Data lama dapat diubah lewat administrator teknis bila perlu.)

**Apakah chatter bisa dihapus?**  
Hanya Administrator. Non-Admin dapat menulis dan mengedit pesan sendiri, tetapi aksi Hapus tidak tersedia.

**Mengapa setelah login saya langsung masuk dashboard?**  
User dan Manager memakai Home Action ke Dashboard Project Monitor. Administrator tidak diatur demikian dan tetap memakai landing Odoo biasa.

**Saya login tetapi tidak masuk dashboard, apa yang harus dilakukan?**  
Logout lalu login ulang. Modul memeriksa dan memulihkan Home Action saat webclient dimuat; migrasi 18.0.1.1.1 juga mengisi ulang Home Action user lama yang belum tersetel. Pastikan user memiliki group Project Monitor / User, Manager, atau Administrator.

**Kenapa proyek baru tidak punya checklist?**  
Proyek dibuat manual di luar alur peluang tidak memiliki checklist. Gunakan konversi dari peluang Won; atau Administrator dapat memeriksa apakah proyek memiliki peluang sumber.

**Kenapa hasil ekspor kosong?**  
Periksa filter periode dan cakupan. Periode default adalah bulan berjalan. Pilih **Semua waktu** untuk melihat seluruh data.

**Bahasa tampilan Odoo masih Inggris?**  
Modul memakai label kustom berbahasa Indonesia, sedangkan label/base UI mengikuti bahasa Odoo. Ubah bahasa user melalui Preferences atau instal language pack Indonesia bila diperlukan.

## 13. Troubleshooting dan backup

- Backup database sebelum instalasi/upgrade, terutama karena hook instalasi mengubah nama stage dan alasan kalah bawaan CRM.
- Jika ekspor XLSX gagal, pastikan library `xlsxwriter` tersedia di lingkungan Odoo.
- Jika menu Konfigurasi tidak muncul, pastikan user adalah **Project Monitor / Administrator** (atau Odoo Administrator dengan hak Settings).
- Jika peluang Won sudah punya proyek, tombol *Buat Proyek* akan membuka proyek yang ada; modul tidak membuat proyek ganda.
- Untuk peluang yang sudah ada sebelum instalasi, hook mengisi checklist dan menandai stage lama selesai. Untuk peluang Won yang sudah ada, proyek dibuat otomatis.

## 14. Untuk tim teknis: REST API mobile

Modul menyediakan REST API berversi untuk aplikasi mobile dan integrasi eksternal:

- Base path: `/api/exec_project_monitor/v1`
- Autentikasi: `Authorization: Bearer <API_KEY>`
- Format response: `{success, data, meta}` atau `{success, error}`
- Cakupan data mengikuti user pemilik API key (User/Manager/Administrator) dan record rules Odoo.
- Endpoint mencakup dashboard, laporan grafis, master data, peluang, proyek, task, checklist, Won/Lost, dan konversi proyek.

Buat API key dari Odoo: **avatar → My Profile → Account Security → API Keys → New API Key**. Simpan key hanya di secure storage aplikasi; jangan menaruhnya di source code. Key bisa dicabut kapan saja.

Dokumentasi lengkap endpoint, contoh request/response, JSON-RPC alternatif, penanganan error, dan contoh klien Dart/Flutter ada di [API.md](API.md).

Prototype UI mobile statis tersedia di [mobile/](mobile/); aplikasi Flutter produksinya belum dibuat dan terhubung ke API.

## 15. Referensi

- README: [README.md](README.md)
- Panduan pengguna versi PDF: [USER_GUIDE.pdf](USER_GUIDE.pdf)
- Progres implementasi: [PROGRESS.md](PROGRESS.md)
- Desain FigCraft: [design/exec-project-monitor.figcraft](design/exec-project-monitor.figcraft)
- Catatan desain: [design/DESIGN_NOTES.md](design/DESIGN_NOTES.md)
- Dokumentasi API mobile: [API.md](API.md)
- Daftar REST API controller untuk mobile: [README — API Controller untuk Mobile](README.md#api-controller-untuk-mobile)
- Contoh klien mobile Dart/Flutter: [API.md — Contoh klien Dart/Flutter](API.md#15-contoh-klien-dartflutter)
