# Executive Project Monitor VP v1.6.0

## Isi rilis

- Modul `exec_project_monitor` versi **18.0.1.6.0**.
- **19 ekstensi Cython `.so`**, termasuk package `__init__`.
- **0 file `.py`** di addon/image; manifest `__manifest__.json`.
- XML/CSV data, views, security, dan aset statis tetap disertakan.

## Fitur

- Dashboard OWL dengan KPI dan drilldown.
- Laporan stage, laporan kesehatan, dan laporan grafis.
- Checklist reusable, progress total/aktif, konversi Won, Lost reason.
- Tiga group akses dan record rules.
- REST API mobile `/api/exec_project_monitor/v1` dengan Bearer API key.
- Tema Odoo purple yang konsisten dengan mobile.

## Docker

- Image: `ghcr.io/prihadi-r/mai_project_vp:1.6.0`
- Alias: `v1.6.0`, `latest`
- Basis: `odoo:18.0`, Python 3.12, linux/amd64
- Manifest loader Odoo dipatch agar menerima `__manifest__.json`
- Compose: PostgreSQL 16 + init service + Odoo
- Digest image `1.6.0`: `sha256:8e94f9d402792f99912313727c1121567b5defb6dd0e08659ead2a37b5c33d12`
- Workflow: `51694341491` (success)
- Akses anonim GHCR terverifikasi.

## Verifikasi

- Build Cython: Cython 3.0.11, gcc 13.3, Python 3.12.
- Fresh install modul ke database baru berhasil.
- API index, `/me`, dan `/dashboard` dapat diakses dari image.
- Login admin dan dashboard dimuat.
- 0 file `.py` di addon image.

## Asset rilis

- `exec-project-monitor-18.0.1.6.0-cython.zip`
- `USER_GUIDE.pdf`
- `docker-compose.yml`
