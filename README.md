# Executive Project Monitor VP

![Odoo 18](https://img.shields.io/badge/Odoo-18-714B67?style=for-the-badge&logo=odoo&logoColor=white)
![Cython](https://img.shields.io/badge/Cython-compiled-F3A712?style=for-the-badge&logo=cython&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-image-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![GHCR](https://img.shields.io/badge/GHCR-mai__project__vp-181717?style=for-the-badge&logo=github&logoColor=white)
![Version](https://img.shields.io/badge/version-1.6.1-714B67?style=for-the-badge)
![License](https://img.shields.io/badge/license-Pay--per--Use%20by%20contract-9C6B33?style=for-the-badge)
![Release](https://img.shields.io/github/v/release/prihadi-r/mai_project_vp?style=for-the-badge)

**Executive Project Monitor VP** adalah distribusi **compiled Cython** dari modul
Odoo 18 **Executive Project Monitor**, dilisensikan secara **Pay-per-Use melalui kontrak tertulis**. Repositori publik ini hanya berisi hasil
terkompilasi: ekstensi `.so`, XML/CSV, aset UI statis, dan manifest JSON.
**Tidak ada file `.py` di repositori maupun di `/mnt/extra-addons` image.**

- 1 addon: `exec_project_monitor`
- **19 ekstensi Cython `.so`** (termasuk package `__init__` yang dikompilasi)
- 1 manifest `__manifest__.json`
- **0 file `.py`** di addon dan image
- Image Docker berbasis **`odoo:18.0`**, Python 3.12, `linux/amd64`
- Registry: `ghcr.io/prihadi-r/mai_project_vp`
- Dashboard OWL eksekutif, laporan, checklist, tiga group akses, dan REST API mobile

Rilis distribusi **1.6.1** berisi modul `exec_project_monitor` versi `18.0.1.6.0` dengan lisensi proprietary Pay-per-Use; rilis historis 1.6.0 tetap menjadi riwayat LGPL-3.

## Fitur

- Dashboard OWL: KPI, pipeline per tahap, kesehatan portofolio, perlu perhatian, filter periode, scope User/Manager.
- KPI **Proyek berjalan**, **Win rate**, dan **Perlu perhatian** dapat diklik ke daftar terkait.
- Pipeline per tahap dapat diklik ke daftar peluang sesuai stage.
- Laporan: Proyek per Kesehatan, Peluang berdasarkan Stage, Proyek berdasarkan Stage, dan Laporan Grafis.
- Checklist reusable 15 item di 4 tahap; Won otomatis membuat proyek dan 15 task.
- Health/role/stage/lost-reason memakai Many2one ke master data.
- Tiga group: **User**, **Manager**, **Administrator**; User hanya project yang ia buat.
- REST API mobile berversi `/api/exec_project_monitor/v1` dengan **Bearer API key**.
- Tema Odoo purple `#714B67` dengan topbar putih, selaras dengan desain mobile.

## Screenshot

### Dashboard

![Dashboard Executive Project Monitor](screenshots/dashboard.png)

### Form peluang

![Form peluang](screenshots/lead-form.png)

### Laporan Grafis

![Laporan Grafis](screenshots/report-graph.png)

## Panduan pengguna dan API

- [USER_GUIDE.md](USER_GUIDE.md)
- [USER_GUIDE.pdf](USER_GUIDE.pdf) — panduan A4 13 halaman
- [API.md](API.md) — REST API + JSON-RPC, contoh request/response, role, API key

## Docker image

```bash
docker pull ghcr.io/prihadi-r/mai_project_vp:1.6.1
```

Tag yang tersedia untuk rilis ini:

| Tag | Keterangan |
| --- | --- |
| `1.6.1` | rilis lisensi Pay-per-Use ini |
| `v1.6.1` | alias dengan awalan `v` |
| `latest` | build terbaru yang diterbitkan |

Image mendukung **`linux/amd64`** dan Python 3.12.

- Digest `1.6.0`: `sha256:a875484fa6fa51bab274dad673b10c13a5638ed0b5d41392a002a515237c3ece`
- Workflow build: `51694138573`
- Akses anonim GHCR sudah diverifikasi dengan `docker manifest inspect`.
- Release: https://github.com/prihadi-r/mai_project_vp/releases/tag/v1.6.1

## Quick start

Butuh Docker Engine dengan Compose v2.

```bash
git clone https://github.com/prihadi-r/mai_project_vp.git
cd mai_project_vp

# 1) instal addon terkompilasi ke database baru (sekali saja)
docker compose --profile init run --rm init

# 2) jalankan Odoo
docker compose up -d odoo
```

Buka:

| Tujuan | URL |
| --- | --- |
| Login Odoo | <http://localhost:18099/web/login?db=mai_project> |
| Aplikasi Project Monitor | <http://localhost:18099/odoo/action-exec_project_monitor.action_exec_dashboard> |
| REST API | <http://localhost:18099/api/exec_project_monitor/v1> |

Port host dapat diubah dengan `MAI_PROJECT_VP_PORT`, misalnya:

```bash
MAI_PROJECT_VP_PORT=18101 docker compose up -d odoo
```

Image yang dipakai compose dapat diganti lewat `MAI_PROJECT_VP_IMAGE`:

```bash
MAI_PROJECT_VP_IMAGE=ghcr.io/prihadi-r/mai_project_vp:latest docker compose up -d odoo
```

### Login awal

Database baru dibuat dengan akun Odoo Administrator bawaan:

```text
login:    admin
password: admin
```

**Ganti password admin dan `admin_passwd` di `odoo.conf` sebelum dipakai di jaringan yang tidak tepercaya.**

## Akses API

Buat API key dari Odoo:

**avatar → My Profile → Account Security → API Keys → New API Key**

Gunakan pada header:

```http
Authorization: Bearer <API_KEY>
```

Contoh:

```bash
curl -sS "http://localhost:18099/api/exec_project_monitor/v1/me" \
  -H "Authorization: Bearer <API_KEY>"
```

Base path REST API: `/api/exec_project_monitor/v1`.

Endpoint utama: `/me`, `/dashboard`, `/reports/graph`, `/meta/stages`,
`/meta/health-statuses`, `/meta/lost-reasons`, `/meta/checklist-owners`,
`/leads`, `/leads/{id}`, `/leads/{id}/won`, `/leads/{id}/lost`,
`/leads/{id}/checklist-items`, `/checklist-items/{id}`, `/projects`,
`/projects/{id}`, `/projects/{id}/tasks`, `/tasks/{id}`.

REST API membutuhkan database Odoo terpilih. Image ini memakai `dbfilter = ^mai_project$`
dan `db_name = mai_project`, sehingga route Bearer bekerja untuk database tersebut.

## Role

| Group | Cakupan |
| --- | --- |
| User | Peluang dan **project yang ia buat**; dashboard “Milik saya”. |
| Manager | Semua peluang, proyek, checklist, dashboard “Semua eksekutif”. |
| Administrator | Semua data + konfigurasi master (Template Checklist, Health Status, Checklist Owner, Alasan Kalah). |

## Verifikasi

- Build Cython di Docker `odoo:18.0` (Python 3.12, Cython 3.0.11, gcc 13.3).
- Fresh install modul terkompilasi ke database baru berhasil.
- `POST /web/session/authenticate` dan halaman dashboard dapat dimuat.
- Runtime API test pada image: `/api/exec_project_monitor/v1/me` dan `/dashboard` berhasil.
- **0 file `.py`** di addon image; 19 `.so`; manifest JSON.
- Image lokal diuji dengan database `mai_project`; GHCR image dibangun oleh GitHub Actions.

## Lisensi

**Executive Project Monitor — Pay-per-Use Commercial License.**

Penggunaan, distribusi, hosting, atau eksploitasi komersial Software hanya diperbolehkan berdasarkan **kontrak Pay-per-Use tertulis yang ditandatangani Lisensor dan Licensee**. Tanpa kontrak tersebut, tidak ada lisensi yang diberikan.

- Ketentuan lengkap: [LICENSE.md](LICENSE.md)
- Template kontrak: [docs/PAY-PER-USE-CONTRACT.md](docs/PAY-PER-USE-CONTRACT.md)
- Metadata manifest addon: `Other proprietary`
- Odoo 18 dan komponen pihak ketiga lain tetap mengikuti lisensi masing-masing (Odoo: LGPL).
- Rilis **1.6.1** dan seterusnya memakai lisensi Pay-per-Use; rilis historis **1.6.0** dipublikasikan dengan LGPL-3.
- Pertanyaan lisensi: [github.com/prihadi-r](https://github.com/prihadi-r)
