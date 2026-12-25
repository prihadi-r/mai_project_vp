# Executive Project Monitor VP v1.6.1

## Perubahan lisensi

- Lisensi publik berubah dari LGPL-3 menjadi **Pay-per-Use Commercial License**.
- Penggunaan hanya berdasarkan **kontrak tertulis** yang ditandatangani.
- Built-in contract template: [PAY-PER-USE-CONTRACT.md](PAY-PER-USE-CONTRACT.md).
- Manifest addon: `license = "Other proprietary"`.
- Odoo dan komponen pihak ketiga tetap mengikuti lisensinya masing-masing.

## Paket

- Distribution release: **1.6.1**
- Module: `exec_project_monitor` versi `18.0.1.6.0`
- 19 Cython `.so`, 0 `.py`, 1 `__manifest__.json`
- Docker image: `ghcr.io/prihadi-r/mai_project_vp:1.6.1` (alias `v1.6.1`, `latest`)
- Basis image: `odoo:18.0`, Python 3.12, linux/amd64

## Docker

- Image dibangun oleh GitHub Actions.
- Compose default memakai tag `1.6.1`.
- Digest image: `sha256:aa28ae09c853f331baa4fb1746c31fb988a3a511d61cc66e4dcb70ec38fc036f`
- Workflow: `51696095815` (success).

## Verifikasi

- Build Cython dipertahankan dari 1.6.0 (Cython 3.0.11, gcc 13.3).
- Manifest `__manifest__.json` diverifikasi memiliki license `Other proprietary`.
- Image 1.6.1 dibangun dan diuji untuk memuat addon tanpa `.py`.
- REST API `/api/exec_project_monitor/v1/me` dan `/dashboard` tetap tersedia.

## Asset rilis

- `exec-project-monitor-18.0.1.6.0-cython.zip`
- `USER_GUIDE.pdf`
- `docker-compose.yml`
