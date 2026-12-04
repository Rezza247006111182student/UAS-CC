# PROJECT_CONTEXT.md — Proyek Komputasi Awan (Simulasi IaaS / PaaS / SaaS)

> **Untuk agen AI:** baca file ini dulu sebelum membantu. File ini adalah sumber kebenaran tentang konteks proyek.
> **Aturan update:** setiap kali pengguna melaporkan progres, keputusan, atau perubahan, perbarui bagian **Status Terkini** dan tambahkan satu baris di **Changelog** (paling atas = terbaru). Jangan menghapus riwayat. Jangan menulis fakta yang belum dikonfirmasi pengguna; tandai dengan `[BELUM DIKONFIRMASI]`.
> **Bahasa:** pengguna berkomunikasi dalam Bahasa Indonesia (campur istilah teknis Inggris). Balas dalam bahasa yang dipakai pengguna. Laporan ditulis dalam Bahasa Indonesia akademik.

Terakhir diperbarui: 2026-12-04 (CloudMart full-stack deployed ke VM102 :8088, publik `app.kelompok3ccg.dpdns.org` aktif, smoke test PASS)

---

## 1. Ringkasan Proyek

Mata kuliah **Komputasi Awan (Semester 5)**, Program Studi Informatika, Fakultas Teknik, Universitas Siliwangi. Dosen pengampu: Bapak Reza Febriana, S.Kom., M.Kom., CEH.

Tujuan besar: membuat proyek kecil yang **mensimulasikan tiga model layanan cloud (IaaS, PaaS, SaaS)**. Pekerjaan dibagi menjadi beberapa tugas yang saling berurutan; hasil tugas sebelumnya menjadi infrastruktur untuk tugas berikutnya.

**Kelompok 3** (kode berkas: CC3_G):

| Nama | NIM |
|---|---|
| M. Gibran Fajar | 24700611181 |
| Muhammad Rezza (pengguna/penulis percakapan ini) | 247006111182 |
| Sammi Zaki Fadillah | 24700611187 |
| Mochamad Dzikra Rahayu | 247006111201 |
| Farrell Di Derych Putra Pratama | 247006111202 |

> Catatan (2026-12-03): NIM Gibran (`24700611181`) dan Sammi (`24700611187`) telah dikonfirmasi pengguna sebagai benar meskipun hanya 11 digit. Mochamad Dzikra Rahayu (`247006111201`) dan Farrell Di Derych Putra Pratama (`247006111202`) tercantum 12 digit.

---

## 2. Peta Tugas dan Status

| # | Tugas | Model layanan | Status | Dokumen |
|---|---|---|---|---|
| 1 | Rancangan Infrastruktur Virtual Private Server berbasis Cloud (UTS) | **IaaS** | Draf laporan selesai | `247006111182_MUHAMMADREZZA_G.pdf` |
| 2 | Tugas asinkronus: Docker, Portainer, Monitoring, Uji Beban | Kontainer di atas IaaS (jembatan menuju PaaS) | Laporan Bagian A dan B selesai | `CC3_G_DockerMonitoring.pdf` |
| 3 | PaaS | **PaaS** | Docker/Portainer/monitoring berjalan di VM102; sebagai landasan deploy CloudMart. Detail tugas tertulis `[BELUM DIKONFIRMASI]` | `CC3_G_DockerMonitoring.pdf` |
| 4 | SaaS | **SaaS** | CloudMart: frontend/backend selesai; smoke test lokal 16/16 dan uji manual UI/CRUD PASS. Deployed full-stack di VM102 `192.168.18.35:8088`, publik via `https://app.kelompok3ccg.dpdns.org`; layanan lama tetap jalan | `README.md`, `docs/**`, repo `UAS-CC/` |

---

## 3. Tugas 1 — IaaS (Proxmox + Debian + Cloudflare Tunnel)

**Soal/tujuan:** menyimulasikan layanan IaaS tanpa server fisik, dengan tiga tingkat akses: cloud provider, administrator server, dan pengguna akhir.

**Arsitektur (nested virtualization):**

```
Windows (host fisik)
 └─ VMware Workstation (hypervisor tipe 2)
     └─ Proxmox VE 9.2.2 (cloud provider)  [8 GB RAM, 4 core, 80 GB disk, NAT]
         ├─ Debian-1 (VM 100)  192.168.18.31  Apache
         ├─ Debian-2 (VM 101)  192.168.18.33  Apache
         └─ Debian-3 (VM 102)  192.168.18.35  Apache (server "Deploy")
 cloudflared (Cloudflare Tunnel) di tiap server → jaringan Cloudflare → pengguna
```

- Spesifikasi tiap VM Debian: 2 GB RAM, 1 socket 1 core, disk 32 GB di `local-lvm` (VirtIO SCSI single), SeaBIOS/i440fx, NIC VirtIO di bridge `vmbr0`, firewall aktif.
- Jaringan: segmen 192.168.18.0/24. Alamat Proxmox lokal: `192.168.18.40/24` (dikonfirmasi pengguna 2026-12-03). Web UI Proxmox di port 8006. Tanpa IP publik dan tanpa port forwarding (tunnel outbound-only).
- Domain gratis: `kelompok3ccg.dpdns.org` (DigitalPlat), nameserver dialihkan ke Cloudflare. Contoh hostname publik: `web.kelompok3ccg.dpdns.org`.
- Akses publik Proxmox ditambahkan setelah UTS: tunnel khusus dengan connector di host Proxmox, hostname `proxmox.kelompok3ccg.dpdns.org`, DNS Proxied. Konfigurasi Public Hostname yang diharapkan: Service `HTTPS localhost:8006` + No TLS Verify; SSL/TLS Cloudflare Full/Full(strict). Pengguna melaporkan Proxmox kembali dapat diakses (2026-11-24/2026-12-03). `[BELUM DIKONFIRMASI: status dashboard tunnel HEALTHY dengan 1 connector, hasil uji akhir dari luar jaringan, dan detail konfigurasi terkini]`
- Akses admin: SSH dengan user `sammi01` + sudo (autentikasi kata sandi).
- Konten web: tiga landing page bertema pesawat tempur (MiG-31 Foxhound, Su-47 Berkut, F-14 Tomcat) di `/var/www/html`.
- Kesimpulan laporan: tujuan simulasi IaaS tercapai; keterbatasan utama adalah performa akibat dua lapis virtualisasi.

---

## 4. Tugas 2 — Docker, Portainer, Monitoring, Uji Beban (tugas asinkronus)

**Soal (kutipan inti):** efisiensi sumber daya host adalah kunci pada arsitektur cloud. Kontainer (Docker) lebih ringan daripada VM berbasis hypervisor karena berbagi kernel OS host. Mahasiswa diminta **menguji dan menganalisis secara langsung seberapa efektif kontainer Docker mengelola alokasi CPU saat menerima beban request yang bervariasi dari client.**

**Lingkungan uji:**
- Host Docker: server Debian pada infrastruktur IaaS Tugas 1, IP **192.168.18.35**. Debian GNU/Linux 12 (bookworm).
- Kontainer: `web1` (nginx, port 8081) dan `web2` (nginx, port 8082), Portainer (https://192.168.18.35:9443).
- Monitoring: cAdvisor → Prometheus (scrape interval 5 detik, port 9090) → Grafana (port 3000, dashboard cAdvisor Exporter ID 14282).
- Remote access: PuTTY via SSH dari laptop.
- Klien uji beban: Apache JMeter 5.6.3 di laptop. Target `GET http://192.168.18.35:8081/` (halaman statis nginx).

**Skenario uji beban:** thread 200, 400, 600, 800, 1000; ramp-up 10 detik; 50 iterasi per thread. `web1` di-restart dan idle ±10 detik sebelum tiap uji. Nilai yang dicatat adalah nilai **puncak**.

**Pengujian fungsional (8 kebutuhan):** SSH login, pull image dari registry, buat/jalankan/hentikan/hapus kontainer, operasi via Portainer, monitoring via Grafana dan Prometheus. Semua berstatus OK.

**Query Prometheus yang dipakai:**
- CPU: `max_over_time((rate(container_cpu_usage_seconds_total{name="web1"}[15s]) * 100)[10m:5s])`
- Memori: `max_over_time(container_memory_working_set_bytes{name="web1"}[10m]) / 1024 / 1024`

**Hasil (puncak, kontainer web1):**

| User request | CPU puncak (%) | Memori puncak (MiB) |
|---|---|---|
| 200 | 0,31 | 5,08 |
| 400 | 3,19 | 5,11 |
| 600 | 28,41 | 6,79 |
| 800 | 28,42 | 7,02 |
| 1000 | 28,41 | 7,77 |

Data tambahan: uji 400 user di JMeter = 20.000 sampel, error 0%, rata-rata respons 10,20 ms, throughput 1.988,7 req/detik. Batas memori kontainer 1,921 GiB. `docker stats` saat beban menunjukkan CPU 24,19%.

**Interpretasi di laporan:** CPU rendah di 200–400 user, naik tajam di 600 user lalu mendatar di ±28% pada 800–1000 user; memori naik bertahap tetapi sangat kecil; semua request berhasil tanpa error.

---

## 5. Konsep Kunci untuk Analisis (jika agen diminta membantu menulis/menganalisis)

- Kontainer berbagi kernel host (namespace + cgroup), sehingga overhead lebih kecil daripada VM dengan kernel sendiri.
- Alokasi CPU kontainer diatur lewat cgroup; persentase `docker stats`/cAdvisor dihitung relatif terhadap 1 core (bisa melebihi 100% pada multi-core) `[verifikasi sebelum dipakai di laporan]`.
- Efektivitas pengelolaan CPU baru terbukti kuat jika ada pembanding atau pembatas, misalnya `--cpus` / `--cpu-shares` / `cpuset`, dan/atau pembanding VM vs kontainer. Laporan saat ini **belum** memakai batas CPU eksplisit `[BELUM DIKONFIRMASI apakah ada di bagian lain tugas]`.

---

## 6. Status Terkini

- **Verifikasi lokal CloudMart (2026-12-03):** Docker daemon aktif; `.env` root dan `backend/.env` dibuat dari example dengan secret lokal (tidak di-commit, tidak ditampilkan). Stack development berjalan via `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build`: `backend` `:4000`, `postgres` `:5432` (healthy), `nginx` `:8080`. `prisma generate`, `prisma db push`, dan `npm run db:seed` PASS. Smoke test API/UI **16 PASS, 0 FAIL**; `GET /api/health` ditambahkan dan merespons HTTP 200 dengan `status=ok`, baik langsung maupun melalui nginx. Perbaikan yang dilakukan: `backend/Dockerfile` menambahkan `openssl` (sebelumnya Prisma gagal memuat `libssl.so.1.1`) dan `docker-compose.yml` mount nginx ke `/etc/nginx/conf.d/default.conf` (sebelumnya default page nginx yang tampil). Detail hasil di `docs/TESTING.md` §8. Deploy ke VM102 belum dilakukan.
- **Perbaikan akses admin (2026-12-03):** Ditemukan bahwa login admin sebenarnya berhasil di API, tetapi guard frontend mengecek `user.role` sebelum `/auth/me` selesai; pada refresh/direct URL `user` masih `null` sehingga admin terlempar ke `/`. Perbaikan: `authStore` memiliki `isHydrated`, `ProtectedRoute` menunggu hydration, admin diarahkan ke `/admin` setelah login, dan Navbar menampilkan menu `Admin`/`Admin Panel` untuk role `ADMIN`. Frontend typecheck/build PASS (891.43 kB JS / 28.28 kB CSS); smoke test API/UI **16 PASS, 0 FAIL** setelah rate limiter direset. Uji manual UI/CRUD (termasuk login admin dan refresh `/admin`) dikonfirmasi PASS oleh pengguna pada 2026-12-03; bukti detail disimpan terpisah.
- **Prosedur uji manual UI/CRUD (2026-12-03):** `docs/TESTING.md` §9 memuat prosedur lengkap untuk auth/otorisasi, storefront, cart/checkout/order/profile, CRUD admin produk/kategori, update status order, halaman read-only users/platform/infrastructure, uji negatif, responsif 375px, format bukti PASS/FAIL, dan pembersihan data uji. Prosedur sudah dieksekusi dan dikonfirmasi PASS oleh pengguna; tabel tetap tersedia untuk pengulangan.
- **Keputusan deploy CloudMart (2026-12-03):** CloudMart akan di-deploy sebagai **full-stack Docker Compose** di **VM102 `192.168.18.35`** dengan subdomain publik **`app.kelompok3ccg.dpdns.org`**. Kontainer/layanan lama (`web1`, `web2`, Portainer, Prometheus, Grafana) tetap dipertahankan. Docker di komputer lokal cukup untuk verifikasi sebelum deploy; Docker di VM102 wajib tersedia saat deploy. `[BELUM DIKONFIRMASI: versi/ketersediaan Docker di VM102]`
- **Deploy CloudMart VM102 (2026-12-04):** CloudMart full-stack di-deploy ke VM102 `192.168.18.35` via SSH Cloudflare tunnel `server3.kelompok3ccg.dpdns.org` (user `sammi01`, key sementara opencode). Repo `~/cloudmart` pada commit `95fa747` (fix bcrypt build deps). `.env` production dibuat di VM102 (secret lokal, tidak di-commit); `NGINX_PORT=8088` karena `8080` dipakai cAdvisor. `docker compose up -d postgres` + `--profile tools run --rm migrate` (db push+seed PASS) + `up -d --build` PASS. Public hostname `https://app.kelompok3ccg.dpdns.org` → `http://localhost:8088` aktif; smoke test publik `/api/health` 200 dan UI 200. Layanan lama tetap Up: `web1:8081`, `web2:8082`, Portainer `9443`, Prometheus `9090`, Grafana `3000`, cAdvisor `8080`. Web1/web2 sempat berhenti saat Docker daemon restart (IPv6 disabled) lalu distart ulang.
- **Penundaan verifikasi lokal (2026-12-03; sudah teratasi):** pada sesi kerja sebelumnya, perintah `docker` tidak ditemukan di `PATH`, tidak ada service/proses Docker aktif, serta file `.env` tidak ditemukan di root repo maupun `backend/`. Pengguna kemudian pindah ke PC dengan Docker; verifikasi lokal dilanjutkan dan berhasil pada pengujian awal (15/16), lalu menjadi 16/16 setelah endpoint health ditambahkan (lihat bullet verifikasi lokal di atas). Tidak ada instalasi Docker yang dilakukan dari sesi ini.
- **Pemulihan akses Proxmox (dilaporkan 2026-11-24; dikonfirmasi lanjutan 2026-12-03):** hostname `https://proxmox.kelompok3ccg.dpdns.org` kembali dapat diakses. Insiden sebelumnya berupa tunnel Cloudflare DOWN/`no connectors` karena `/etc/cloudflared/token` hilang dan `cloudflared` crash-loop; origin Proxmox sehat (`127.0.0.1:8006` merespons) dan internet keluar berfungsi. Perbaikan dilakukan dengan menginstal ulang service/menulis ulang token dan me-restart `cloudflared`. Sesuai permintaan pengguna, rotasi token tidak dibahas untuk sementara. `[BELUM DIKONFIRMASI: detail konfigurasi akhir tunnel, hasil uji akhir dari luar jaringan, dan status HEALTHY 1 connector]`
- **Phase 4 selesai (2026-11-24):** Bug fixes dan dokumentasi lengkap.
  - **Bug fixes frontend:** 18 perubahan field snake_case di 12 file TypeScript/TSX (types/index.ts, ProductCard, CartDrawer, CartPage, CheckoutPage, ProductDetailPage, OrderDetailPage, OrdersPage, admin/ProductsPage, UsersPage, CategoriesPage, DashboardPage, admin/OrdersPage). TypeScript check: 0 error.
  - **Bug fixes backend:** `order.service.ts` diperluas dengan interface `AddressData` dan logika `resolvedAddressId` untuk support checkout tanpa addressId tersimpan. `order.controller.ts` membaca `addressData` camelCase dari request dan memetakannya ke snake_case. `backend/.env.example` dibuat.
  - **Frontend build:** 890.82 kB JS (gzip: 256.77 kB), 28.28 kB CSS (gzip: 5.75 kB). Build berhasil.
  - **Database:** `backend/.env` dibuat untuk development (tidak di-commit). Docker tidak tersedia saat step ini berjalan — prisma db push dan seed dilewati, harus dijalankan manual.
  - **Dokumentasi baru:** `docs/API.md`, `docs/DATABASE.md`, `docs/TESTING.md`, `docs/ARCHITECTURE.md`, `docs/ACADEMIC_EVIDENCE.md` dibuat. `README.md` diperbarui dengan quick start guide lengkap.
- **Sudah selesai (draf):** laporan IaaS (Tugas 1); laporan Docker Bagian A dan B (Tugas 2); frontend CloudMart (Phase 3).
- **Dokumen pendukung baru:** `PROSEDUR_AKSES.md` berisi prosedur akses Proxmox (lokal dan publik via tunnel), VM Debian (SSH/konsol), web via Cloudflare Tunnel, `web1`/`web2`, Portainer, Prometheus, Grafana, dan JMeter; kredensial sengaja tidak ditulis. Beberapa alamat/akun ditandai `[BELUM DIKONFIRMASI]`.
- **Prompt onboarding (2026-11-24):** `PROMPT_ONBOARDING.md` berisi instruksi siap pakai untuk orang/agen yang baru clone repo: urutan membaca, ringkasan konteks, aturan kerja, dan format jawaban awal.
- **Progres terbaru (2026-11-21):** connector Cloudflare dipasang di host Proxmox, tunnel berstatus HEALTHY, Public Hostname `proxmox.kelompok3ccg.dpdns.org` dibuat dan DNS Proxied. Akses web masih terkendala `ERR_TOO_MANY_REDIRECTS`; dugaan Service Public Hostname masih `HTTP`. Pengguna memilih **tanpa Cloudflare Access**, cukup kata sandi administrator yang kuat.
- **Catatan akun:** `sammi01` hanya untuk VM Debian; host Proxmox memakai akun administrator (default `root`). Upaya SSH dengan `sammi01` menghasilkan `Permission denied`.
- **Update 2026-11-24:** pengguna sudah mengubah Service Type Public Hostname menjadi `HTTPS`. `[BELUM DIKONFIRMASI: No TLS Verify, mode SSL/TLS, dan hasil uji akses akhir]`
- **Berikutnya:** ambil bukti akademik deploy (screenshot `app.kelompok3ccg.dpdns.org`, `/api/health`, `docker compose ps`, Portainer, Grafana/Prometheus); pertimbangkan membersihkan sudoers docker/key sementara opencode di VM102 sesuai kebijakan keamanan; selesaikan dokumen laporan SaaS.
- **Deadline:** `[BELUM DIKONFIRMASI]`

---

## 7. Changelog (terbaru di atas)

- 2026-12-04 — Deploy CloudMart full-stack ke VM102 `192.168.18.35` (port host `8088`, cAdvisor tetap `8080`); `prisma db push`+seed PASS; Cloudflare hostname `https://app.kelompok3ccg.dpdns.org` → `http://localhost:8088` aktif; smoke test publik `/api/health` 200 dan UI 200; layanan lama web1/web2/Portainer/Prometheus/Grafana/cAdvisor tetap berjalan | file terdampak: `docker-compose.yml` (`NGINX_PORT`), `backend/Dockerfile` (build deps bcrypt), `PROJECT_CONTEXT.md` | langkah berikutnya: bukti akademik deploy dan pembersihan akses sementara VM102
- 2026-12-03 — Menambahkan service Compose one-off `migrate` (profile `tools`) untuk `prisma db push` + seed di VM102; mencatat blocker jaringan lokal dan alur deploy via Proxmox console setelah commit/push | file terdampak: `docker-compose.yml`, `docs/TESTING.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: deploy di VM102, jalankan `--profile tools run --rm migrate`, lalu konfigurasi tunnel `app.kelompok3ccg.dpdns.org`
- 2026-12-03 — Uji manual UI/CRUD dikonfirmasi **PASS** oleh pengguna (termasuk login admin, CRUD produk/kategori, checkout, status order, dan responsif); status proyek siap masuk tahap deploy VM102 | file terdampak: `docs/TESTING.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: deploy full-stack ke VM102 dan publikasi `app.kelompok3ccg.dpdns.org`
- 2026-12-03 — Memperbaiki akses admin: menambahkan `isHydrated` di auth store, guard menunggu `/auth/me` sebelum cek role, redirect admin ke `/admin` setelah login, dan menu `Admin`/`Admin Panel` di Navbar; frontend typecheck/build PASS dan smoke test 16/16 PASS | file terdampak: `frontend/src/store/authStore.ts`, `frontend/src/App.tsx`, `frontend/src/components/common/ProtectedRoute.tsx`, `frontend/src/components/layout/Navbar.tsx`, `frontend/src/pages/storefront/LoginPage.tsx`, `docs/TESTING.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: verifikasi manual login admin + refresh `/admin` di browser, lalu lanjut CRUD/responsif
- 2026-12-03 — Menambahkan `GET /api/health` dengan response `{ success, data: { status, service, timestamp } }`, smoke test lokal naik ke **16 PASS, 0 FAIL**, dan menambahkan prosedur uji manual UI/CRUD lengkap di `docs/TESTING.md` §9 | file terdampak: `backend/src/routes/index.ts`, `docs/API.md`, `docs/TESTING.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: eksekusi uji manual UI/CRUD dengan bukti PASS/FAIL, lalu deploy ke VM102
- 2026-12-03 — Verifikasi lokal CloudMart: Docker/Compose aktif, `.env` root + `backend/.env` dibuat lokal (tidak di-commit), Compose dev Up (`backend:4000`, `postgres:5432` healthy, `nginx:8080`), `prisma generate`/`db push`/`db:seed` PASS, smoke test API/UI 15 PASS 1 FAIL (`/api/health` 404); perbaikan `backend/Dockerfile` (openssl untuk Prisma) dan mount nginx ke `default.conf` | file terdampak: `backend/Dockerfile`, `docker-compose.yml`, `docs/TESTING.md`, `PROJECT_CONTEXT.md`; `.env`/`backend/.env` tidak di-commit | langkah berikutnya: tambah endpoint health opsional, uji manual UI/CRUD admin, lalu deploy ke VM102
- 2026-12-03 — Konfirmasi IP Proxmox lokal `192.168.18.40/24`, status akses Proxmox kembali dapat dibuka, dan keputusan deploy CloudMart full-stack di VM102 `192.168.18.35` dengan subdomain `app.kelompok3ccg.dpdns.org`; layanan lama tetap dipertahankan; verifikasi lokal ditunda karena Docker CLI tidak tersedia di sesi kerja saat ini dan pengguna akan pindah ke PC yang sudah memiliki Docker | file terdampak: `PROJECT_CONTEXT.md`, `PROSEDUR_AKSES.md` | langkah berikutnya: ulangi verifikasi CloudMart lokal pada PC dengan Docker, lalu deploy ke VM102
- 2026-11-24 — Phase 4 SELESAI: 18 bug diperbaiki (backend response shapes, frontend type snake_case, checkout addressData, env config), TypeScript 0 error, build production berhasil (891KB JS/28KB CSS), dokumentasi docs/ dibuat (API.md, DATABASE.md, TESTING.md, ARCHITECTURE.md, ACADEMIC_EVIDENCE.md), README.md diperbarui dengan quick start | file terdampak: `backend/src/controllers/order.controller.ts`, `backend/src/services/order.service.ts`, `backend/.env.example`, `frontend/src/types/index.ts`, `frontend/src/components/**`, `frontend/src/pages/**`, `docs/**`, `README.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: jalankan Docker → prisma db push → seed → npm run dev untuk verifikasi end-to-end

- 2026-11-24 — Phase 3 SELESAI: Backend (Express+TypeScript+Prisma, 29 API endpoint, 0 TS error) + Frontend (React+TypeScript, 52 file, build production berhasil 891KB) + root infrastructure files (docker-compose, nginx, .gitignore) | file terdampak: `backend/src/**`, `frontend/src/**`, `docker-compose.yml`, `docker/nginx/nginx.conf`, `.env.example`, `README.md`, `.agents/tasks/backend-report.md`, `.agents/tasks/frontend-report.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: jalankan full stack lokal (setup .env → prisma db push → prisma seed → npm run dev), lalu lanjutkan Phase 4 SaaS

- 2026-11-24 — Phase 3 Frontend CloudMart selesai: 52 file source code React+TypeScript, TypeCheck lulus, build production berhasil (static files di `dist/`), semua halaman SaaS storefront dan admin dashboard diimplementasi | file terdampak: `frontend/src/**`, `frontend/dist/`, `.agents/tasks/frontend-report.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: Phase 3 Backend (Express + PostgreSQL + Prisma) dan Docker Compose + Nginx

- 2026-11-24 — Prompt onboarding dibuat untuk orang/agen yang baru clone repository; status update Service Type Proxmox juga dicatat | file terdampak: `PROMPT_ONBOARDING.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: konfirmasi hasil uji akses Proxmox dari luar jaringan
- 2026-11-21 — Tunnel khusus Proxmox aktif (connector di host, HEALTHY) dan Public Hostname proxied; akses web terkendala redirect loop, panduan perbaikan dan prosedur publik ditambahkan | file terdampak: `PROSEDUR_AKSES.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: Service → HTTPS + No TLS Verify, cek mode SSL/TLS, uji dari luar jaringan
- 2026-11-21 — Dokumen `PROSEDUR_AKSES.md` dibuat untuk prosedur akses seluruh komponen IaaS dan Docker/Portainer/monitoring | file terdampak: `PROSEDUR_AKSES.md`, `PROJECT_CONTEXT.md` | langkah berikutnya: konfirmasi IP Proxmox, hostname publik VM 100/101, serta kredensial Layanan
- 2026-11-21 — File konteks dibuat dari dua laporan: laporan IaaS (UTS) dan laporan Docker (tugas asinkronus).
- 2026-10-08 — (dari dokumen) pembangunan infrastruktur IaaS dan deployment web di Proxmox/Debian.
- 2026-11-10 — (dari dokumen) pengujian beban JMeter 200–1000 user pada `web1`, data Prometheus/Grafana diambil.

---

## 8. Template Entri Changelog

```
- YYYY-MM-DD — <apa yang dikerjakan/diputuskan> | file terdampak: <nama berkas> | langkah berikutnya: <opsional>
```
