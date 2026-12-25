# API — Executive Project Monitor

Dokumentasi API backend untuk aplikasi mobile yang berkomunikasi dengan Odoo 18 CE dan modul **Executive Project Monitor**.

Versi modul: `18.0.1.6.0`  
Platform: Odoo 18.0 Community Edition  
Transport: **REST API controller** (utama untuk mobile) dan **Odoo JSON-RPC 2.0** (alternatif/advanced)  
Contoh basis URL pengujian lokal: `http://127.0.0.1:18099`  
Database contoh: `epm`

> Gunakan `https://<domain-odoo-anda>` di produksi. Jangan memakai HTTP biasa untuk aplikasi mobile di jaringan publik.

## Daftar isi

- [1. Ringkasan arsitektur](#1-ringkasan-arsitektur)
- [REST API Controller (ringkas)](#rest-api-controller-ringkas)
- [2. Konsep dasar JSON-RPC Odoo](#2-konsep-dasar-json-rpc-odoo)
- [3. Autentikasi](#3-autentikasi)
- [4. Contoh autentikasi API key](#4-contoh-autentikasi-api-key)
- [5. Method khusus modul](#5-method-khusus-modul)
- [6. Data peluang (crm.lead)](#6-data-peluang-crmlead)
- [7. Data proyek (project.project)](#7-data-proyek-projectproject)
- [8. Checklist proyek (project.task)](#8-checklist-proyek-projecttask)
- [9. Checklist peluang (exec.checklist.item)](#9-checklist-peluang-execchecklistitem)
- [10. Master stage dan health status](#10-master-stage-dan-health-status)
- [11. Alur Won dan Lost](#11-alur-won-dan-lost)
- [12. Export XLSX](#12-export-xlsx)
- [13. Error dan troubleshooting](#13-error-dan-troubleshooting)
- [14. Keamanan dan batasan](#14-keamanan-dan-batasan)
- [15. Contoh klien Dart/Flutter](#15-contoh-klien-dartflutter)
- [16. Referensi](#16-referensi)

## 1. Ringkasan arsitektur

```text
Mobile app
   │ HTTPS + JSON
   ▼
Odoo 18
   ├── REST API controller (utama)
   │     /api/exec_project_monitor/v1/*
   │     Authorization: Bearer <API_KEY>
   │
   ├── JSON-RPC (alternatif/advanced)
   │     /jsonrpc  (db, uid, API key/password)
   │
   ├── ekspor opsional (session + CSRF)
   │     POST /exec_project_monitor/export/xlsx
   │
   └── model umum: crm.lead, project.project, project.task
```

Modul menyediakan REST API controller `ExecProjectMonitorApi` di `controllers/api.py`. Daftar lengkap endpoint dan detail payload ada di [README — API Controller untuk Mobile](README.md#api-controller-untuk-mobile). Bagian JSON-RPC pada dokumen ini tetap berlaku sebagai alternatif untuk operasi Odoo lanjutan.

Semua akses tetap melewati ACL dan record rules Odoo:

- **Project Monitor / User** — hanya record yang dibuat user; project juga dibatasi ke `create_uid = user.id`;
- **Project Monitor / Manager** — semua data;
- **Project Monitor / Administrator** — semua data dan konfigurasi.

Aplikasi mobile tidak boleh mengandalkan filter di sisi klien untuk keamanan.

## REST API Controller (ringkas)

Base path:

```text
/api/exec_project_monitor/v1
```

Autentikasi:

```http
Authorization: Bearer <API_KEY>
```

API key dibuat dari Odoo: **Avatar → My Profile → Account Security → New API Key**. Untuk REST controller, API key dikirim pada header `Authorization`; berbeda dengan `/jsonrpc` yang memakai API key sebagai argumen password.

Prasyarat database: route `auth="bearer"` membutuhkan database sudah terpilih. Pada deployment multi-database, gunakan `dbfilter` per hostname atau lakukan session login `/web/session/authenticate` terlebih dahulu. Contoh: `dbfilter = ^epm$`.

Response sukses:

```json
{"success": true, "data": {}, "meta": {"count": 0, "limit": 50, "offset": 0}}
```

Response error:

```json
{"success": false, "error": {"code": "validation_error", "message": "Pesan error"}}
```

Kode HTTP: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500`. API key tidak valid ditolak Odoo dengan HTTP `401`.

Daftar endpoint utama:

| Resource | Method | Path |
| --- | --- | --- |
| Index | GET | `/api/exec_project_monitor/v1` |
| Identity | GET | `/api/exec_project_monitor/v1/me` |
| Dashboard | GET | `/api/exec_project_monitor/v1/dashboard?period=2026-12` |
| Laporan grafis | GET | `/api/exec_project_monitor/v1/reports/graph?period=2026-12` |
| Master data | GET | `/api/exec_project_monitor/v1/meta/{stages,health-statuses,lost-reasons,checklist-owners}` |
| Peluang | GET, POST | `/api/exec_project_monitor/v1/leads` |
| Peluang | GET, PATCH, DELETE | `/api/exec_project_monitor/v1/leads/{id}` |
| Peluang | POST | `/api/exec_project_monitor/v1/leads/{id}/won` |
| Peluang | POST | `/api/exec_project_monitor/v1/leads/{id}/lost` |
| Checklist peluang | GET | `/api/exec_project_monitor/v1/leads/{id}/checklist-items` |
| Checklist peluang | PATCH | `/api/exec_project_monitor/v1/checklist-items/{id}` |
| Proyek | GET, POST | `/api/exec_project_monitor/v1/projects` |
| Proyek | GET, PATCH, DELETE | `/api/exec_project_monitor/v1/projects/{id}` |
| Task | GET, POST | `/api/exec_project_monitor/v1/projects/{id}/tasks` |
| Task | GET, PATCH, DELETE | `/api/exec_project_monitor/v1/tasks/{id}` |

Daftar lengkap beserta body, query, dan aturan akses: [README — API Controller untuk Mobile](README.md#api-controller-untuk-mobile).

Contoh:

```bash
curl -sS "https://<domain-odoo>/api/exec_project_monitor/v1/leads?status=open&limit=20" \
  -H "Authorization: Bearer <API_KEY>"

curl -sS -X POST "https://<domain-odoo>/api/exec_project_monitor/v1/leads" \
  -H "Authorization: Bearer <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Peluang Baru", "stage_id": 1, "exec_health_status_id": 1, "expected_revenue": 500000000}'

curl -sS -X PATCH "https://<domain-odoo>/api/exec_project_monitor/v1/tasks/256" \
  -H "Authorization: Bearer <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"exec_is_done": true}'
```

## 2. Konsep dasar JSON-RPC Odoo

Endpoint utama:

```text
POST /jsonrpc
Content-Type: application/json
```

Format envelope:

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "project.project",
      "search_read",
      [[["exec_lead_id", "!=", false]]],
      {"fields": ["id", "name"], "limit": 20}
    ]
  },
  "id": 1
}
```

Urutan `args` pada `execute_kw`:

```text
[db, uid, password_or_api_key, model, method, positional_args, keyword_args]
```

Contoh di atas berarti:

- database: `epm`
- user id (`uid`): `10`
- kredensial: API key
- model: `project.project`
- method: `search_read`
- positional args: domain `[["exec_lead_id", "!=", false]]`
- keyword args: field dan limit

Beberapa constraint penting:

- `id` bersifat bebas; aplikasi memakai ID untuk mencocokkan request dan response.
- Domain Odoo ditulis sebagai array bersarang, misalnya `[["active", "=", true]]`.
- **Jangan** memakai `project.project` sebagai string `"project_project"`; gunakan nama model titik seperti `project.project`.
- `password_or_api_key` sebaiknya berisi API key, bukan password user.
- Response sukses berada di `result`; error Odoo berada di `error`.

## 3. Autentikasi

### 3.1 API key — direkomendasikan untuk mobile

Buat API key dari Odoo:

1. Login ke Odoo web.
2. Klik avatar/user di kanan atas → **My Profile**.
3. Buka tab **Account Security**.
4. Pada bagian **API Keys**, klik **New API Key**.
5. Isi deskripsi, pilih durasi, lalu salin key yang ditampilkan.
6. Key hanya ditampilkan sekali. Simpan di secure storage perangkat; jangan di source code.

Contoh path UI Odoo 18: **Avatar → My Profile → Account Security → API Keys → New API Key**.

API key dapat digunakan:

- sebagai `Authorization: Bearer <API_KEY>` pada REST API controller;
- sebagai password pada `execute_kw` (`/jsonrpc`);
- sebagai password pada `service: "common"`, `method: "authenticate"` untuk mendapatkan `uid`;
- sampai key dicabut atau kedaluwarsa.

> Catatan Odoo 18.0: `/jsonrpc` menggunakan API key pada argumen password. Header `Authorization: Bearer <key>` bukan mekanisme autentikasi `/jsonrpc`; header tersebut dipakai Odoo untuk endpoint view `/json/1/...` yang berbeda.

### 3.2 Session login — alternatif untuk aplikasi dengan username/password

Jika aplikasi mobile meminta login user dengan password, gunakan session:

1. `POST /web/session/authenticate` dengan `db`, `login`, `password`.
2. Simpan cookie `session_id`.
3. Panggil `/web/dataset/call_kw/<model>/<method>` dengan cookie tersebut.

Session login juga mengembalikan `session_info` dan `uid`. Session dapat kedaluwarsa; siapkan alur login ulang.

API key lebih disarankan karena:

- tidak perlu menyimpan password user di mobile;
- dapat dicabut per perangkat/aplikasi;
- dapat diberi masa berlaku;
- tetap mengikuti permission user di Odoo.

### 3.3 Memberi akses user

User harus memiliki group modul:

- **Project Monitor / User**
- **Project Monitor / Manager**
- **Project Monitor / Administrator**

Admin Odoo bawaan otomatis masuk ke group Administrator saat modul dipasang. Jika user belum masuk group yang tepat, method `exec.dashboard` dapat mengembalikan `AccessError`.

## 4. Contoh autentikasi API key

### 4.1 Mendapatkan `uid`

Jika aplikasi belum menyimpan `uid`, panggil:

```bash
curl -sS "https://<domain-odoo-anda>/jsonrpc" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
      "service": "common",
      "method": "authenticate",
      "args": ["epm", "rina", "<API_KEY>", {}]
    },
    "id": 1
  }'
```

Response yang berhasil berisi `result` numerik, misalnya:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": 10
}
```

Gunakan angka tersebut sebagai `uid` pada `execute_kw`.

### 4.2 Memanggil dashboard

```bash
curl -sS "https://<domain-odoo-anda>/jsonrpc" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
      "service": "object",
      "method": "execute_kw",
      "args": [
        "epm",
        10,
        "<API_KEY>",
        "exec.dashboard",
        "get_dashboard_data",
        ["2026-12"],
        {}
      ]
    },
    "id": 2
  }'
```

### 4.3 Request JSON-RPC untuk search_read

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "project.project",
      "search_read",
      [
        [
          ["exec_lead_id", "!=", false],
          ["active", "=", true]
        ]
      ],
      {
        "fields": [
          "id",
          "name",
          "partner_id",
          "user_id",
          "exec_stage_id",
          "exec_progress_total",
          "exec_progress_active",
          "exec_health_status_id",
          "exec_active_issue",
          "activity_summary",
          "activity_date_deadline"
        ],
        "limit": 50,
        "order": "name asc"
      }
    ]
  },
  "id": 3
}
```

### 4.4 Session login dengan cookie

```bash
curl -sS -c cookies.txt \
  "https://<domain-odoo-anda>/web/session/authenticate" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
      "db": "epm",
      "login": "rina",
      "password": "<PASSWORD_USER>"
    },
    "id": 1
  }'
```

Setelah itu panggil method model dengan cookie:

```bash
curl -sS -b cookies.txt \
  "https://<domain-odoo-anda>/web/dataset/call_kw/exec.dashboard/get_dashboard_data" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
      "model": "exec.dashboard",
      "method": "get_dashboard_data",
      "args": ["2026-12"],
      "kwargs": {}
    },
    "id": 2
  }'
```

## 5. Method khusus modul

Model service: `exec.dashboard` (TransientModel).

| Method | Parameter | Kegunaan |
| --- | --- | --- |
| `get_dashboard_data` | `period=False` | Payload dashboard lengkap. |
| `get_report_data` | `period=False` | Payload dashboard + data grafik laporan. |
| `get_kpi_action` | `kpi`, `period=False` | Action descriptor web client untuk kartu KPI. |
| `get_stage_action` | `stage_id`, `period=False` | Action descriptor web client untuk stage pipeline. |

`period`:

- format bulan: `"YYYY-MM"`, misalnya `"2026-12"`;
- `"all"` untuk semua waktu;
- `False`/tidak dikirim = bulan berjalan.

`get_kpi_action` dan `get_stage_action` mengembalikan action Odoo untuk web client. Aplikasi mobile sebaiknya memakai `get_dashboard_data`/`search_read`; action descriptor tidak perlu dirender di mobile.

### 5.1 `get_dashboard_data`

Contoh response yang dipersingkat (nilai dari data demo):

```json
{
  "is_manager": true,
  "scope_label": "Semua eksekutif",
  "period": "2026-12",
  "period_label": "Desember 2026",
  "periods": [
    {"value": "2026-12", "label": "Desember 2026"},
    {"value": "all", "label": "Semua waktu"}
  ],
  "kpi": {
    "pipeline_value": 34600000000.0,
    "open_lead_count": 7,
    "project_count": 6,
    "attention_count": 3,
    "won_count": 6,
    "lost_count": 2,
    "closed_count": 8,
    "win_rate": 75.0
  },
  "pipeline": [
    {
      "stage_id": 4,
      "name": "Canvassing",
      "sequence": 1,
      "count": 2,
      "amount": 5800000000.0,
      "pct": 32.2
    }
  ],
  "health": [
    {"id": 1, "name": "On Track", "level": 0, "count": 3},
    {"id": 2, "name": "At Risk", "level": 1, "count": 2}
  ],
  "projects": [
    {
      "id": 13,
      "name": "Sistem Parkir Bandara",
      "customer": "Angkasa Bandara",
      "pic": "Siti Rahmawati",
      "stage": "Won",
      "stage_sequence": 4,
      "progress_total": 80,
      "progress_active": 0,
      "health": "Off Track",
      "health_level": 2,
      "issue": "Perangkat belum terpasang, jadwal mundur",
      "next_activity": "Rapat percepatan",
      "activity_due": "24/12/2026"
    }
  ],
  "attention_total": 3
}
```

Detail field:

| Field | Tipe | Keterangan |
| --- | --- | --- |
| `is_manager` | boolean | True untuk Manager/Administrator. |
| `scope_label` | string | Label scope: `Semua eksekutif` atau `Milik saya`. |
| `period` | string | Periode terpilih dalam format `YYYY-MM` atau `all`. |
| `period_label` | string | Label periode untuk ditampilkan. |
| `periods` | array | Daftar periode yang valid untuk filter. |
| `kpi.pipeline_value` | number | Total `expected_revenue` peluang terbuka. |
| `kpi.open_lead_count` | integer | Jumlah peluang terbuka. |
| `kpi.project_count` | integer | Jumlah proyek aktif. |
| `kpi.attention_count` | integer | Jumlah proyek At Risk + Off Track. |
| `kpi.won_count` | integer | Jumlah peluang Won. |
| `kpi.lost_count` | integer | Jumlah peluang Lost yang diarsipkan. |
| `kpi.closed_count` | integer | Won + Lost. |
| `kpi.win_rate` | number | Persentase 0–100. |
| `pipeline[].stage_id` | integer | ID `crm.stage`. |
| `pipeline[].count` | integer | Peluang terbuka pada stage. |
| `pipeline[].amount` | number | Nilai peluang pada stage. |
| `pipeline[].pct` | number | Proporsi 0–100 terhadap nilai stage terbesar. |
| `health[].id` | integer | ID `exec.health.status`. |
| `health[].level` | integer | 0 On Track, 1 At Risk, 2 Off Track. |
| `health[].count` | integer | Jumlah proyek dengan health tersebut. |
| `projects[].id` | integer | ID proyek. |
| `projects[].progress_total` | number | Progres total 0–100 (proyek). |
| `projects[].progress_active` | number | Progres stage aktif 0–100. |
| `projects[].activity_due` | string | Tanggal `dd/mm/yyyy` untuk tampilan web. |

`exec_latest_update`, `exec_issue_since`, dan field lain yang tidak ada di payload dashboard dapat diambil lewat `project.project.search_read`.

### 5.2 `get_report_data`

Mengembalikan semua field `get_dashboard_data`, ditambah:

```json
{
  "lead_stages": [
    {
      "stage_id": 4,
      "name": "Canvassing",
      "sequence": 1,
      "is_won": false,
      "count": 2,
      "amount": 5800000000.0,
      "pct": 32.2
    }
  ],
  "project_stages": [
    {
      "stage_id": 9,
      "name": "Won",
      "sequence": 4,
      "is_won": true,
      "count": 6,
      "progress_avg": 84.4,
      "pct": 100.0
    }
  ],
  "lead_total_count": 13,
  "lead_total_value": 59700000000.0,
  "project_total_count": 6
}
```

`get_report_data` memakai periode dan scope yang sama dengan dashboard.

## 6. Data peluang (crm.lead)

### 6.1 Daftar peluang terbuka

Domain standar:

```json
[["type", "=", "opportunity"], ["active", "=", true], ["stage_id.is_won", "=", false]]
```

Ambil stage dari master terlebih dahulu. Field yang biasa dipakai mobile:

```text
id, name, partner_id, user_id, stage_id, expected_revenue, probability,
date_deadline, exec_health_status_id, exec_health_level,
exec_progress_total, exec_progress_active, exec_active_issue,
exec_issue_since, exec_latest_update, exec_latest_update_on,
exec_reviewed_on, activity_summary, activity_date_deadline
```

Contoh `search_read` lewat JSON-RPC:

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "crm.lead",
      "search_read",
      [
        [
          ["type", "=", "opportunity"],
          ["active", "=", true],
          ["stage_id.is_won", "=", false]
        ]
      ],
      {
        "fields": [
          "id", "name", "partner_id", "user_id", "stage_id",
          "expected_revenue", "probability", "date_deadline",
          "exec_health_status_id", "exec_progress_total",
          "exec_progress_active", "exec_active_issue",
          "activity_summary", "activity_date_deadline"
        ],
        "limit": 50,
        "order": "date_deadline asc, id desc"
      }
    ]
  },
  "id": 4
}
```

Record rules otomatis membatasi hasil: user hanya mendapat record yang ia buat; Manager/Administrator mendapat semua.

### 6.2 Detail peluang

```text
crm.lead.read([[lead_id]], ["name", "partner_id", "stage_id", "exec_health_status_id", "exec_progress_total", "exec_progress_active", "exec_checklist_payload"])
```

`exec_checklist_payload` berisi struktur checklist siap render untuk peluang yang belum menjadi proyek.

### 6.3 Membuat peluang

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "crm.lead",
      "create",
      [
        {
          "name": "Gudang Otomasi Cikarang",
          "type": "opportunity",
          "partner_id": 7,
          "stage_id": 4,
          "user_id": 10,
          "expected_revenue": 4800000000,
          "date_deadline": "2027-01-15",
          "exec_health_status_id": 1,
          "exec_active_issue": "Kesiapan lahan belum dikonfirmasi klien"
        }
      ]
    ]
  },
  "id": 5
}
```

Membuat `crm.lead` dengan tipe `opportunity` otomatis membuat checklist 15 item. Field `type` harus dikirim; jangan mengandalkan default lead.

### 6.4 Pindah stage

```text
crm.lead.write([[lead_id], {"stage_id": new_stage_id}])
```

Aturan modul:

- maju stage otomatis menandai item stage sebelumnya selesai;
- mundur stage tidak membuat item baru dan tidak menduplikasi checklist;
- stage Won otomatis membuat proyek setelah lead disimpan;
- perubahan stage harus memakai `crm.stage.id` yang valid.

### 6.5 Update field ringkasan

Field yang dapat ditulis lewat API antara lain:

```text
expected_revenue, probability, date_deadline, user_id, partner_id,
exec_health_status_id, exec_active_issue, exec_issue_since,
exec_reviewed_on, exec_reviewed_by_id
```

`exec_progress_total`, `exec_progress_active`, `exec_checklist_item_ids`, dan `exec_checklist_payload` adalah hasil hitungan/checklist; jangan menulis field tersebut dari mobile.

## 7. Data proyek (project.project)

### 7.1 Daftar proyek aktif

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "project.project",
      "search_read",
      [
        [
          ["exec_lead_id", "!=", false],
          ["active", "=", true]
        ]
      ],
      {
        "fields": [
          "id", "name", "partner_id", "user_id", "exec_lead_id",
          "exec_stage_id", "exec_progress_total", "exec_progress_active",
          "exec_health_status_id", "exec_active_issue", "exec_issue_since",
          "exec_latest_update", "exec_latest_update_on",
          "exec_reviewed_on", "activity_summary", "activity_date_deadline"
        ],
        "limit": 50,
        "order": "date_start desc, id desc"
      }
    ]
  },
  "id": 6
}
```

Proyek yang dibuat user lain tidak akan muncul untuk group User. Manager/Administrator melihat semua proyek.

### 7.2 Detail proyek

```text
project.project.read([[project_id]], ["id", "name", "exec_lead_id", "exec_stage_id", "exec_progress_total", "exec_progress_active", "exec_health_status_id", "exec_active_issue", "activity_summary", "activity_date_deadline"])
```

Field `exec_lead_id` menunjuk ke peluang sumber. `exec_stage_id` adalah stage proyek (M2O ke `crm.stage`).

## 8. Checklist proyek (project.task)

Task checklist adalah `project.task` dengan `exec_checklist_item_id` terisi.

### 8.1 Daftar checklist proyek

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "project.task",
      "search_read",
      [
        [
          ["project_id", "=", 13],
          ["exec_checklist_item_id", "!=", false]
        ]
      ],
      {
        "fields": [
          "id", "name", "exec_checklist_stage_id",
          "exec_checklist_item_id", "exec_owner_role_id",
          "exec_is_done", "state", "user_ids",
          "date_deadline", "project_id"
        ],
        "order": "sequence asc, id asc"
      }
    ]
  },
  "id": 7
}
```

Field penting:

| Field | Keterangan |
| --- | --- |
| `exec_checklist_stage_id` | Stage checklist (`crm.stage`). |
| `exec_checklist_item_id` | Item checklist sumber. |
| `exec_owner_role_id` | Role PIC checklist. |
| `exec_is_done` | Boolean tersinkron dengan status task. |
| `state` | Status bawaan Odoo (`01_in_progress`, `1_done`, dan nilai lain yang aktif). |

### 8.2 Centang/selesai item proyek

Gunakan `exec_is_done` agar sinkron dengan `state`:

```text
project.task.write([[task_id], {"exec_is_done": true}])
```

Buka kembali:

```text
project.task.write([[task_id], {"exec_is_done": false}])
```

Progres proyek otomatis dihitung ulang. Jangan mengubah `exec_progress_total` secara langsung.

## 9. Checklist peluang (exec.checklist.item)

Item checklist peluang dapat dibaca sebelum ada proyek.

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "service": "object",
    "method": "execute_kw",
    "args": [
      "epm",
      10,
      "<API_KEY>",
      "exec.checklist.item",
      "search_read",
      [[["lead_id", "=", 31]]],
      {
        "fields": [
          "id", "name", "stage_id", "owner_role_id", "user_id",
          "is_done", "due_date", "done_on", "done_by_id"
        ],
        "order": "sequence asc, id asc"
      }
    ]
  },
  "id": 8
}
```

Centang item:

```text
exec.checklist.item.write([[item_id], {"is_done": true}])
```

Item checklist otomatis menyimpan `done_on` dan `done_by_id`. Item yang sudah selesai dapat dibuka kembali dengan `is_done: false`.

## 10. Master stage dan health status

### 10.1 Stage pipeline

```text
crm.stage.search_read([[["exec_is_pipeline", "=", true]], ["id", "name", "sequence", "is_won"]])
```

Stage Won memiliki `is_won=true`. Digunakan untuk membuat peluang Won dan mengonversi ke proyek.

### 10.2 Health status

```text
exec.health.status.search_read([[], ["id", "name", "level", "sequence"]])
```

Level:

- `0` — On Track
- `1` — At Risk
- `2` — Off Track

### 10.3 Lost reason

```text
crm.lost.reason.search_read([[["active", "=", true]], ["id", "name"]])
```

Lost reason wajib dipilih saat menandai peluang Lost.

## 11. Alur Won dan Lost

### 11.1 Menandai Won

```text
crm.lead.action_set_won([[lead_id]])
```

Efek:

- peluang masuk stage Won;
- project + 15 task checklist dibuat otomatis;
- progress dihitung dari task;
- checklist yang sama dipakai; tidak ada item baru.

Cari proyek yang dihasilkan:

```text
project.project.search_read([[["exec_lead_id", "=", lead_id]], ["id", "name", "exec_stage_id", "exec_progress_total", "exec_progress_active"]])
```

### 11.2 Menandai Lost

Jangan langsung menulis `active=false` jika ingin memakai alasan kalah dan aturan modul. Gunakan wizard `crm.lead.lost`:

```text
crm.lead.lost.create([{
  "lead_ids": [[6, 0, [lead_id]]],
  "lost_reason_id": reason_id,
  "lost_feedback": "Klien memilih vendor lain."
}])
```

Kemudian panggil method wizard dengan ID wizard:

```text
crm.lead.lost.action_lost_reason_apply([[wizard_id]])
```

Efek:

- peluang diarsipkan;
- `lost_reason_id` tersimpan;
- peluang tidak lagi muncul di daftar peluang terbuka.

### 11.3 Komentar chatter

Contoh menambah komentar (opsional):

```text
crm.lead.message_post([[lead_id], {"body": "Klien meminta revisi skema pembayaran.", "message_type": "comment"}])
```

Komentar dengan `message_type="comment"` memperbarui `exec_latest_update`, `exec_latest_update_on`, dan `exec_latest_update_by_id`.

## 12. Export XLSX

Endpoint:

```text
POST /exec_project_monitor/export/xlsx
```

Parameter form:

```text
period=2026-12
```

Endpoint ini mencetak laporan dashboard dalam format XLSX.

Autentikasi export memakai session cookie, bukan API key pada `/jsonrpc`:

1. Login lewat `/web/session/authenticate` dan simpan cookie `session_id`.
2. GET `/web` untuk mengambil `csrf_token` dari halaman web.
3. POST ke `/exec_project_monitor/export/xlsx` dengan cookie dan form field `csrf_token` + `period`.

Contoh Python:

```python
import re
import requests

base = "https://<domain-odoo-anda>"
session = requests.Session()

session.post(
    f"{base}/web/session/authenticate",
    json={
        "jsonrpc": "2.0",
        "method": "call",
        "params": {"db": "epm", "login": "rina", "password": "<PASSWORD>"},
        "id": 1,
    },
    timeout=30,
)

page = session.get(f"{base}/web", timeout=30)
csrf = re.search(r'csrf_token\s*:\s*"([^"]+)"', page.text).group(1)

response = session.post(
    f"{base}/exec_project_monitor/export/xlsx",
    data={"period": "2026-12", "csrf_token": csrf},
    timeout=30,
)
open("executive-project-monitor.xlsx", "wb").write(response.content)
```

Jangan gunakan endpoint export sebagai jalur autentikasi utama mobile. Untuk aplikasi mobile, lebih baik ambil data JSON lewat dashboard lalu susun tampilan/ekspor di aplikasi.

## 13. Error dan troubleshooting

### 13.1 Bentuk error

Odoo dapat mengembalikan HTTP 200 dengan objek `error` JSON-RPC, misalnya:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "error": {
    "code": 200,
    "message": "Odoo Server Error",
    "data": {
      "name": "odoo.exceptions.AccessError",
      "message": "You are not allowed to access ..."
    }
  }
}
```

Aplikasi harus memeriksa `error` walaupun HTTP status 200.

### 13.2 Masalah umum

| Gejala | Kemungkinan penyebab | Solusi |
| --- | --- | --- |
| `AccessDenied` saat `authenticate`/`execute_kw` | DB salah, API key salah/kedaluwarsa, user nonaktif | Cek database, buat key baru, cek user aktif. |
| `AccessError` pada dashboard | User belum punya group Project Monitor | Tambahkan group User/Manager/Administrator. |
| User hanya melihat sebagian project | Record rule User | User hanya melihat project `create_uid = user.id`; gunakan Manager/Administrator jika perlu semua. |
| `Invalid field` | Field tidak ada di model/versi | Cek `fields_get` atau field yang didokumentasikan. |
| Error field `stage_id` pada project | User tidak punya akses stage project | Modul menambahkan group Use Stages on Project ke group User; upgrade modul. |
| `AccessError` saat membuka project milik orang lain | Project visibility | User tidak bisa melihat project yang dibuat orang lain, termasuk jika menjadi follower. |
| Export 400 CSRF/session | Export memakai session dan CSRF | Login session, ambil cookie dan `csrf_token` dari `/web`. |
| `project.project` list kosong | User hanya melihat project miliknya | Pastikan user membuat project, atau gunakan Manager/Administrator. |

## 14. Keamanan dan batasan

- Wajib HTTPS di produksi.
- Jangan menaruh API key atau password di source code/repository mobile.
- Simpan API key di secure storage (Keychain/Keystore/EncryptedSharedPreferences).
- Buat API key per user/perangkat bila memungkinkan dan cabut key yang tidak dipakai.
- Jangan memakai akun Administrator untuk semua user mobile.
- Selalu cek `error` pada response JSON-RPC, atau `success`/`error` pada response REST API.
- Semua filter keamanan tetap di server; domain yang dikirim mobile tidak akan membuka record yang dilarang record rules.
- API key dapat mengakses semua permission user di Odoo, bukan hanya modul Project Monitor.
- REST API kustom tersedia terbatas pada cakupan controller di atas; belum ada webhook, push notification, atau GraphQL.
- Endpoint `get_kpi_action` dan `get_stage_action` mengembalikan action descriptor web client; mobile sebaiknya tidak bergantung pada format internal tersebut.
- Export XLSX memakai session + CSRF; tidak tersedia lewat API key-only JSON-RPC.
- REST API controller tidak menambahkan header CORS; aplikasi native tidak memerlukan CORS. Untuk WebView/hybrid, konfigurasikan CORS di reverse proxy atau gunakan klien native.

## 15. Contoh klien Dart/Flutter

Contoh JSON-RPC minimum memakai package `http`. Untuk mobile, REST API controller lebih sederhana; lihat contoh `curl` di [README — API Controller untuk Mobile](README.md#api-controller-untuk-mobile).

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class EpmApi {
  EpmApi({
    required this.baseUrl,
    required this.database,
    required this.uid,
    required this.apiKey,
  });

  final String baseUrl;
  final String database;
  final int uid;
  final String apiKey;

  Future<dynamic> callRaw(
    String model,
    String method, {
    List<dynamic> args = const [],
    Map<String, dynamic> kwargs = const {},
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/jsonrpc'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'jsonrpc': '2.0',
        'method': 'call',
        'params': {
          'service': 'object',
          'method': 'execute_kw',
          'args': [database, uid, apiKey, model, method, args, kwargs],
        },
        'id': 1,
      }),
    );

    final json = jsonDecode(response.body) as Map<String, dynamic>;
    if (json['error'] != null) {
      throw Exception(json['error']['data']?['message'] ?? 'Odoo API error');
    }
    return json['result'];
  }

  Future<Map<String, dynamic>> dashboard(String period) async {
    final result = await callRaw(
      'exec.dashboard',
      'get_dashboard_data',
      args: [period],
    );
    return Map<String, dynamic>.from(result as Map);
  }

  Future<List<dynamic>> projects() async {
    final result = await callRaw(
      'project.project',
      'search_read',
      args: [
        [
          ['exec_lead_id', '!=', false],
          ['active', '=', true]
        ]
      ],
      kwargs: {
        'fields': [
          'id', 'name', 'partner_id', 'user_id', 'exec_stage_id',
          'exec_progress_total', 'exec_progress_active',
          'exec_health_status_id', 'exec_active_issue',
          'activity_summary', 'activity_date_deadline'
        ],
        'limit': 50,
      },
    );
    return List<dynamic>.from(result as List);
  }
}
```

Untuk login dengan password/session, gunakan cookie jar (`http` dengan `http.Client` + cookie storage) ke `/web/session/authenticate`, lalu panggil `/web/dataset/call_kw/...`. API key disarankan untuk produksi.

## 16. Referensi

- [README](README.md)
- [PROGRESS](PROGRESS.md)
- [USER_GUIDE](USER_GUIDE.md)
- [USER_GUIDE PDF](USER_GUIDE.pdf)
- Dokumentasi resmi Odoo External API/JSON-RPC: https://www.odoo.com/documentation/18.0/developer/reference/external_api.html
- Odoo API keys: https://www.odoo.com/documentation/18.0/developer/reference/external_api.html#api-keys
