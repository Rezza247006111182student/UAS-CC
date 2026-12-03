# CloudMart — Testing Guide

---

## 1. Acceptance Criteria Phase 4 (Checklist)

Centang setiap item setelah diverifikasi secara manual atau otomatis.

| # | Kriteria                                   | Cara Verifikasi                              | Status |
|---|--------------------------------------------|----------------------------------------------|--------|
| 1 | Frontend dapat dijalankan                 | `npm run dev` di folder `frontend` → buka http://localhost:5173 | ✅ |
| 2 | Backend dapat dijalankan                  | `npm run dev` di folder `backend` → `Listening on port 4000` | ☐ | [ERROR] 16:58:55 Error: listen EADDRINUSE: address already in use :::4000
| 3 | PostgreSQL dapat diakses                  | `npx prisma db push` mengembalikan 0 error   | ☐ | ✘ [CLI.V7_COMMAND] `prisma db push` is a Prisma 7 command and is not available in Prisma 8
| 4 | Register dan login berhasil               | Test 1–3 di bawah PASS                       | ✅ |
| 5 | Role admin dan customer berfungsi         | Test 7 (403 untuk customer ke admin) PASS    | ✅ |
| 6 | Produk dapat dikelola admin               | POST/PUT/DELETE /api/admin/products berhasil | ✅ |
| 7 | Customer dapat melihat katalog            | GET /api/products mengembalikan data         | ✅ |
| 8 | Shopping cart berfungsi                   | Test 8 (GET /api/cart) PASS                  | ✅ |
| 9 | Checkout berhasil                         | POST /api/orders mengembalikan order dengan reference_code | ✅ |
| 10| Order tersimpan di database               | GET /api/orders mengembalikan order yang baru dibuat | ✅ |
| 11| Admin dapat mengelola pesanan             | PATCH /api/admin/orders/:id/status berhasil  | ✅ |
| 12| UI responsif                              | Buka di browser mobile (DevTools 375px)      | ✅ |
| 13| Build production berhasil                 | `npm run build` di frontend, 0 error         | ✅ |
| 14| TypeScript check 0 error                  | `npx tsc --noEmit` backend + frontend        | ✅ |

---

## 2. TypeScript Verification

### Backend
```powershell
cd "d:\Tugas Kuliah\UAS-CC\backend"
npx tsc --noEmit
```
Expected: tidak ada output (exit code 0 = 0 error).

### Frontend
```powershell
cd "d:\Tugas Kuliah\UAS-CC\frontend"
npm run typecheck
```
Expected: tidak ada output (exit code 0).

---

## 3. Frontend Production Build

```powershell
cd "d:\Tugas Kuliah\UAS-CC\frontend"
npm run build
```

Expected output:
```
✓ built in X.XXs
dist/index.html
dist/assets/index-[hash].js    ~890 kB (gzip: ~257 kB)
dist/assets/index-[hash].css   ~28 kB (gzip: ~6 kB)
```

---

## 4. Urutan Menjalankan Full Stack Lokal

```powershell
# Step 1: Pastikan Docker sudah berjalan

# Step 2: Start PostgreSQL
cd "d:\Tugas Kuliah\UAS-CC"
docker compose -f docker-compose.yml -f docker-compose.dev.yml up postgres -d

# Step 3: Tunggu ~5 detik, lalu sinkronisasi schema
cd backend
npx prisma generate
npx prisma db push

# Step 4: Jalankan seed data
npm run db:seed

# Step 5: Start backend (terminal terpisah)
npm run dev
# Backend berjalan di http://localhost:4000

# Step 6: Start frontend (terminal baru)
cd "d:\Tugas Kuliah\UAS-CC\frontend"
npm run dev
# Frontend berjalan di http://localhost:5173
```

---

## 5. API Test Commands (PowerShell)

Jalankan setelah full stack berjalan (backend di port 4000, database terisi seed).

### Test 1 — Register Customer Baru

```powershell
try {
  $r1 = Invoke-RestMethod -Method POST `
    -Uri "http://localhost:4000/api/auth/register" `
    -ContentType "application/json" `
    -Body '{"name":"Test User","email":"test@example.com","password":"Test1234!"}'
  Write-Host "Test 1 PASS: token diterima = $($r1.data.token.Substring(0,20))..."
} catch { Write-Host "Test 1 FAIL: $($_.Exception.Message)" }
```

### Test 2 — Login Admin

```powershell
try {
  $r2 = Invoke-RestMethod -Method POST `
    -Uri "http://localhost:4000/api/auth/login" `
    -ContentType "application/json" `
    -Body '{"email":"admin@cloudmart.local","password":"Admin123!"}'
  $adminToken = $r2.data.token
  Write-Host "Test 2 PASS: admin token diterima"
} catch { Write-Host "Test 2 FAIL: $($_.Exception.Message)" }
```

### Test 3 — Login Customer

```powershell
try {
  $r3 = Invoke-RestMethod -Method POST `
    -Uri "http://localhost:4000/api/auth/login" `
    -ContentType "application/json" `
    -Body '{"email":"customer@cloudmart.local","password":"Customer123!"}'
  $customerToken = $r3.data.token
  Write-Host "Test 3 PASS: customer token diterima"
} catch { Write-Host "Test 3 FAIL: $($_.Exception.Message)" }
```

### Test 4 — Daftar Produk

```powershell
try {
  $r4 = Invoke-RestMethod -Method GET -Uri "http://localhost:4000/api/products"
  Write-Host "Test 4 PASS: $($r4.data.Count) produk, total=$($r4.pagination.total)"
} catch { Write-Host "Test 4 FAIL: $($_.Exception.Message)" }
```

### Test 5 — Daftar Kategori

```powershell
try {
  $r5 = Invoke-RestMethod -Method GET -Uri "http://localhost:4000/api/categories"
  Write-Host "Test 5 PASS: $($r5.data.Count) kategori"
} catch { Write-Host "Test 5 FAIL: $($_.Exception.Message)" }
```

### Test 6 — Admin Stats

```powershell
try {
  $headers6 = @{"Authorization" = "Bearer $adminToken"}
  $r6 = Invoke-RestMethod -Method GET `
    -Uri "http://localhost:4000/api/admin/stats" -Headers $headers6
  Write-Host "Test 6 PASS: revenue=$($r6.data.totalRevenue), orders=$($r6.data.totalOrders)"
} catch { Write-Host "Test 6 FAIL: $($_.Exception.Message)" }
```

### Test 7 — Otorisasi: Customer Tidak Dapat Akses Admin

```powershell
try {
  $headers7 = @{"Authorization" = "Bearer $customerToken"}
  Invoke-RestMethod -Method GET `
    -Uri "http://localhost:4000/api/admin/stats" -Headers $headers7
  Write-Host "Test 7 FAIL: seharusnya 403"
} catch {
  if ($_.Exception.Response.StatusCode -eq 403) {
    Write-Host "Test 7 PASS: 403 Forbidden dikembalikan"
  } else {
    Write-Host "Test 7 PARTIAL: $($_.Exception.Message)"
  }
}
```

### Test 8 — Ambil Cart Customer

```powershell
try {
  $headers8 = @{"Authorization" = "Bearer $customerToken"}
  $r8 = Invoke-RestMethod -Method GET `
    -Uri "http://localhost:4000/api/cart" -Headers $headers8
  Write-Host "Test 8 PASS: cart items=$($r8.data.items.Count)"
} catch { Write-Host "Test 8 FAIL: $($_.Exception.Message)" }
```

### Test 9 — Tambah Produk ke Cart

```powershell
# Ambil product ID dari test 4 dulu
try {
  $firstProduct = $r4.data[0].id
  $headers9 = @{"Authorization" = "Bearer $customerToken"}
  $body9 = "{`"productId`":`"$firstProduct`",`"quantity`":1}"
  $r9 = Invoke-RestMethod -Method POST `
    -Uri "http://localhost:4000/api/cart/items" `
    -Headers $headers9 -ContentType "application/json" -Body $body9
  Write-Host "Test 9 PASS: item ditambahkan ke cart"
} catch { Write-Host "Test 9 FAIL: $($_.Exception.Message)" }
```

### Test 10 — Checkout

```powershell
try {
  $headers10 = @{"Authorization" = "Bearer $customerToken"}
  $checkoutBody = @{
    addressData = @{
      recipientName = "Test User"
      phone = "081234567890"
      street = "Jl. Test No. 1"
      city = "Tasikmalaya"
      province = "Jawa Barat"
      postalCode = "46114"
    }
    paymentMethod = "BANK_TRANSFER"
  } | ConvertTo-Json
  $r10 = Invoke-RestMethod -Method POST `
    -Uri "http://localhost:4000/api/orders" `
    -Headers $headers10 -ContentType "application/json" -Body $checkoutBody
  Write-Host "Test 10 PASS: order ID=$($r10.data.id), ref=$($r10.data.payment.reference_code)"
} catch { Write-Host "Test 10 FAIL: $($_.Exception.Message)" }
```

---

## 6. Security Checks (Manual)

| Check                      | Cara Verifikasi                                              |
|----------------------------|--------------------------------------------------------------|
| Password tidak ter-expose  | `GET /api/auth/me` — pastikan `password_hash` tidak ada di response |
| JWT diperlukan             | Panggil `/api/cart` tanpa token → harus 401                  |
| Admin-only endpoint        | Panggil `/api/admin/stats` dengan customer token → harus 403 |
| Rate limiting auth         | POST `/api/auth/login` > 10x dalam 15 menit → harus 429      |
| Input validation           | POST register dengan email tidak valid → harus 400           |

---

## 7. Build dan TypeCheck — Hasil Phase 4

Berdasarkan step sebelumnya (Phase 4):

| Komponen | Perintah                 | Hasil                                   |
|----------|--------------------------|-----------------------------------------|
| Backend TypeScript | `npx tsc --noEmit` | Exit code 0, 0 error              |
| Frontend TypeScript | `npm run typecheck` | Exit code 0, 0 error              |
| Frontend Build | `npm run build`     | Berhasil: 890.82 kB JS, 28.28 kB CSS |

---

## 8. Hasil Verifikasi Lokal — 2026-12-03

Lingkungan: Windows, Docker `29.9.2`, Docker Compose `v5.6.1`, Node `v24.20.0`, npm `11.19.0`.

Stack dijalankan dengan:

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Perbaikan yang diperlukan agar stack lokal berjalan:

- `backend/Dockerfile`: menambahkan `apk add --no-cache openssl` pada stage build dan production. Sebelumnya Prisma gagal dengan `Unable to require ... libquery_engine-linux-musl.so.node` / `libssl.so.1.1: No such file or directory`.
- `docker-compose.yml`: mount konfigurasi nginx ke `/etc/nginx/conf.d/default.conf` (bukan `cloudmart.conf`) agar tidak kalah oleh default page nginx.
- `backend/src/routes/index.ts`: menambahkan `GET /api/health` dengan response `{ success: true, data: { status: "ok", service: "cloudmart-backend", timestamp } }`.
- `frontend/src/store/authStore.ts`, `App.tsx`, `ProtectedRoute.tsx`: menambahkan status `isHydrated` agar guard menunggu `/auth/me` selesai sebelum mengecek role admin.
- `frontend/src/pages/storefront/LoginPage.tsx`: admin diarahkan ke `/admin` setelah login jika tidak ada tujuan awal.
- `frontend/src/components/layout/Navbar.tsx`: menambahkan menu `Admin`/`Admin Panel` untuk role `ADMIN`.

Hasil Prisma:

| Perintah | Hasil |
|---|---|
| `npx prisma generate` | PASS |
| `npx prisma db push` | PASS, schema sinkron |
| `npm run db:seed` | PASS, `Seed completed successfully.` |

Hasil smoke test API/UI:

| # | Pengujian | Hasil | Catatan |
|---|---|---|---|
| 1 | `GET /api/health` | PASS | HTTP 200; `status=ok` |
| 2 | Login admin | PASS | HTTP 200 |
| 3 | Login customer | PASS | HTTP 200 |
| 4 | Register customer | PASS | HTTP 201 |
| 5 | `GET /api/products` | PASS | 12 produk/halaman; total 15 |
| 6 | `GET /api/categories` | PASS | 5 kategori |
| 7 | `GET /api/cart` | PASS | HTTP 200 |
| 8 | `POST /api/cart/items` | PASS | HTTP 200 |
| 9 | `POST /api/orders` (checkout) | PASS | HTTP 201; `reference_code` diterima |
| 10 | `GET /api/orders` | PASS | Order baru ditemukan |
| 11 | `GET /api/admin/stats` | PASS | HTTP 200 |
| 12 | Customer ke `/api/admin/stats` | PASS | HTTP 403 |
| 13 | `PATCH /api/admin/orders/:id/status` | PASS | HTTP 200 |
| 14 | `GET /api/cart` tanpa token | PASS | HTTP 401 |
| 15 | UI melalui nginx `http://localhost:8080/` | PASS | HTTP 200, root SPA ditemukan |
| 16 | API melalui nginx `http://localhost:8080/api/products` | PASS | HTTP 200, 12 produk |

Ringkasan: **16 PASS, 0 FAIL**. Endpoint health sudah tersedia, merespons HTTP 200, dan mengembalikan `status=ok` baik langsung ke backend maupun melalui nginx.

Typecheck/build:

| Komponen | Perintah | Hasil |
|---|---|---|
| Backend TypeScript | `npx tsc --noEmit` | PASS, 0 error |
| Frontend TypeScript | `npm run typecheck` | PASS, 0 error |
| Frontend production build | Docker build stage frontend | PASS, 891.43 kB JS / 28.28 kB CSS |

Uji manual UI/CRUD telah dieksekusi dan dikonfirmasi **PASS** oleh pengguna pada 2026-12-03. Bukti detail (screenshot/catatan) disimpan terpisah oleh pengguna. Prosedur lengkapnya tersedia di §9; deploy ke VM102 belum dilakukan.

---

## 9. Prosedur Uji Manual UI dan CRUD — CloudMart

Gunakan prosedur ini setelah stack Docker berjalan. Semua langkah diuji dari browser pada `http://localhost:8080` (nginx). Jangan memakai `http://localhost:5173` kecuali frontend Vite dijalankan terpisah.

> **Status eksekusi (2026-12-03):** pengguna mengonfirmasi seluruh checklist uji manual UI/CRUD **PASS**. Bukti detail disimpan terpisah; tabel di bawah tetap menjadi format pencatatan bila pengujian diulang.

### 9.1 Prasyarat dan persiapan

1. Pastikan container aktif:

   ```powershell
   docker compose -f docker-compose.yml -f docker-compose.dev.yml ps
   ```

   Expected: `postgres` berstatus `healthy`; `backend`, `frontend`, dan `nginx` berstatus `Up`.

2. Cek health endpoint:

   ```powershell
   Invoke-RestMethod http://localhost:8080/api/health | ConvertTo-Json -Depth 5
   ```

   Expected: `success=true`, `data.status="ok"`, `data.service="cloudmart-backend"`.

3. Buka `http://localhost:8080` di browser. Untuk mulai tanpa sesi lama, buka DevTools → Application → Local Storage → hapus key token CloudMart, lalu refresh.

4. Akun seed:

   | Role | Email | Password |
   |---|---|---|
   | Admin | `admin@cloudmart.local` | `Admin123!` |
   | Customer | `customer@cloudmart.local` | `Customer123!` |

5. Siapkan data uji unik agar tidak bentrok dengan seed, misalnya gunakan suffix tanggal/jam:
   - Produk: `Produk Uji 2026-12-03-01`
   - Slug: `produk-uji-2026-12-03-01`
   - Kategori: `Kategori Uji 2026-12-03-01`
   - Slug kategori: `kategori-uji-2026-12-03-01`

6. Catat bukti untuk setiap skenario: URL, waktu, screenshot, actual result, dan status PASS/FAIL.

### 9.2 Matriks halaman

| Rute | Role | Fokus uji |
|---|---|---|
| `/` | Publik | Hero, kategori, produk unggulan, navigasi |
| `/products` | Publik | Search, filter kategori, sort, pagination |
| `/products/:productId` | Publik | Detail produk, stok, tambah ke keranjang |
| `/login` | Publik | Login valid/invalid, redirect |
| `/register` | Publik | Registrasi, validasi, auto-login |
| `/cart` | Customer | Ubah qty, hapus item, subtotal/total |
| `/checkout` | Customer | Form pengiriman, review, pembayaran, order |
| `/orders` | Customer | Daftar order dan status |
| `/orders/:orderId` | Customer | Detail order, pembayaran, alamat |
| `/profile` | Customer | Edit nama/telepon, email read-only |
| `/admin` | Admin | Statistik dan pesanan terbaru |
| `/admin/products` | Admin | Create, read, update, delete produk |
| `/admin/categories` | Admin | Create, read, update, delete kategori |
| `/admin/orders` | Admin | Filter dan ubah status order |
| `/admin/users` | Admin | Daftar pengguna (read-only) |
| `/admin/platform` | Admin | Status integrasi Portainer (placeholder) |
| `/admin/infrastructure` | Admin | Status integrasi Proxmox (placeholder) |

### 9.3 Autentikasi dan otorisasi

| No | Skenario | Langkah | Expected |
|---|---|---|---|
| A1 | Login admin valid | Buka `/login`, isi `Email` `admin@cloudmart.local`, `Password` `Admin123!`, klik `Masuk` | Login berhasil; admin diarahkan ke `/admin` jika tidak ada tujuan awal; menu `Admin` tampil di navbar |
| A2 | Login customer valid | Logout, login `customer@cloudmart.local` / `Customer123!` | Login berhasil; navbar menampilkan menu user |
| A3 | Login password salah | Buka `/login`, isi email valid dan password salah, klik `Masuk` | Muncul pesan error, mis. `Email atau password salah.`; tetap di halaman login |
| A4 | Validasi login | Kosongkan field atau isi email tanpa format valid | Muncul `Format email tidak valid` atau `Password minimal 6 karakter` |
| A5 | Registrasi customer baru | Buka `/register`, isi `Nama Lengkap`, `Email` baru, `Password`, `Konfirmasi Password`, klik `Daftar Sekarang` | Registrasi berhasil; user otomatis login dan diarahkan ke home |
| A6 | Validasi registrasi | Uji nama kosong, email tidak valid, password < 6 karakter, konfirmasi berbeda | Muncul pesan sesuai: `Nama lengkap wajib diisi`, `Format email tidak valid`, `Password minimal 6 karakter`, `Password tidak cocok` |
| A7 | Logout | Klik dropdown user di navbar, pilih `Logout` | Sesi berakhir; halaman customer/admin tidak bisa diakses tanpa login ulang |
| A8 | Proteksi rute customer | Tanpa login buka `/cart` atau `/checkout` | Dialihkan ke `/login`; setelah login kembali ke tujuan awal bila didukung |
| A9 | Proteksi rute admin | Login customer lalu buka `/admin` atau `/admin/products` | Dialihkan ke `/`; customer tidak boleh melihat halaman admin |
| A10 | Admin-only API | Dengan token customer panggil `/api/admin/stats` | HTTP 403 |
| A11 | Cart tanpa token | Panggil `/api/cart` tanpa header Authorization | HTTP 401 |
| A12 | Refresh halaman admin | Login admin, buka `/admin`, tekan refresh browser | Tetap di `/admin`; tidak terlempar ke `/` saat `/auth/me` sedang dimuat |

### 9.4 Storefront publik

| No | Skenario | Langkah | Expected |
|---|---|---|---|
| S1 | Home | Buka `/` | Tampil badge `Platform E-Commerce Cloud`, judul `CloudMart`, tombol `Mulai Belanja`, `Lihat Infrastruktur`, section `Jelajahi Kategori`, dan `Produk Unggulan` |
| S2 | Navigasi kategori | Klik salah satu kategori di home | Masuk ke `/products?category=<slug>` dan daftar produk terfilter |
| S3 | Katalog | Buka `/products` | Tampil judul `Katalog Produk`, input `Cari produk...`, tombol `Cari`, dropdown `Semua Kategori`, dan pilihan sort `Terbaru`, `Harga Terendah`, `Harga Tertinggi`, `Nama A-Z` |
| S4 | Search | Isi kata kunci nama produk, tekan Enter atau klik `Cari` | Hanya produk relevan yang tampil; URL memuat query search |
| S5 | Filter kategori | Pilih kategori pada dropdown | Produk terfilter; URL memuat query kategori |
| S6 | Sort harga | Pilih `Harga Terendah`, lalu `Harga Tertinggi` | Urutan produk berubah sesuai harga |
| S7 | Pagination | Scroll ke bawah, klik `Next` lalu `Prev` | Halaman berubah; teks `Halaman X dari Y — Z produk` konsisten |
| S8 | Detail produk | Klik salah satu produk | Tampil nama, gambar, kategori, harga, deskripsi, badge `Tersedia (N unit)` atau `Stok Habis`, input jumlah, dan tombol `Tambah ke Keranjang` |
| S9 | Tambah ke keranjang dari detail | Pilih jumlah valid, klik `Tambah ke Keranjang` | Muncul `✓ Produk berhasil ditambahkan ke keranjang`; badge cart bertambah |
| S10 | Stok habis | Buka produk dengan stok 0, bila tersedia | Tombol menampilkan `Stok Habis` dan tidak dapat menambah melebihi stok |

### 9.5 Alur customer: cart, checkout, order, profile

| No | Skenario | Langkah | Expected |
|---|---|---|---|
| C1 | Buka cart | Login customer, buka `/cart` | Tampil `Keranjang Belanja`, item, harga/unit, stepper qty, subtotal, `Subtotal`, `Ongkos Kirim` Rp15.000, `Total`, tombol `Checkout`, link `Lanjut Belanja` |
| C2 | Ubah qty | Naikkan/turunkan qty pada item | Subtotal item dan total berubah; qty tidak boleh kurang dari 1 atau melebihi stok |
| C3 | Hapus item | Klik ikon hapus pada item | Item hilang; total diperbarui |
| C4 | Cart kosong | Hapus semua item | Tampil `Keranjang Anda kosong`, deskripsi ajakan belanja, dan CTA `Mulai Belanja` |
| C5 | Checkout langkah 1 | Dari cart klik `Checkout` | Tampil step `Informasi Pengiriman` dengan field `Nama Penerima`, `Nomor Telepon`, `Alamat Jalan`, `Kota`, `Provinsi`, `Kode Pos` |
| C6 | Validasi alamat | Klik `Lanjut →` dengan field kosong | Muncul pesan wajib isi untuk setiap field; tidak lanjut ke review |
| C7 | Checkout langkah 2 | Isi alamat valid, klik `Lanjut →` | Tampil step `Review Pesanan`; produk, qty, ongkir, dan total sesuai cart |
| C8 | Checkout langkah 3 | Klik `Lanjut ke Pembayaran →` | Tampil pilihan `Transfer Bank` (`TRANSFER`) dan `Bayar di Tempat (COD)` (`COD`); default `Transfer Bank` |
| C9 | Konfirmasi order | Pilih metode, klik `Konfirmasi Pesanan` | Tampil `Pesanan Berhasil Dibuat!`, `Nomor pesanan Anda:`, tombol `Lihat Pesanan` dan `Lanjut Belanja` |
| C10 | Order list | Buka `/orders` | Tampil `Pesanan Saya`; tabel memuat No. Pesanan, Tanggal, Jumlah, Total, Status, dan link `Detail` |
| C11 | Order detail | Klik `Detail` pada order baru | Tampil ID order, tanggal, badge status, item, Subtotal, Ongkos Kirim, Total, Informasi Pembayaran, Alamat Pengiriman, dan Catatan |
| C12 | Profile | Buka `/profile` | Tampil `Profil Saya`; field `Nama Lengkap`, `Email` read-only dengan keterangan `Email tidak dapat diubah.`, `Nomor Telepon`, tombol `Simpan Perubahan` |
| C13 | Update profile | Ubah nama/telepon, klik `Simpan Perubahan` | Muncul toast `Profil berhasil diperbarui`; nilai baru tetap setelah refresh |
| C14 | Empty order | Buka akun customer baru di `/orders` | Tampil `Belum ada pesanan`, `Pesanan yang Anda buat akan muncul di sini.`, dan CTA `Mulai Belanja` |

### 9.6 Admin: dashboard dan CRUD

#### 9.6.1 Dashboard

| No | Langkah | Expected |
|---|---|---|
| D1 | Login admin, buka `/admin` | Tampil kartu `Total Pendapatan`, `Total Pesanan`, `Total Produk`, `Total Pelanggan`, chart `Revenue 7 Hari Terakhir`, dan tabel `Pesanan Terbaru` |
| D2 | Bandingkan angka | Total produk/pesanan/pelanggan konsisten dengan data yang terlihat di halaman admin lain |
| D3 | Buka setelah membuat order/produk baru | Statistik dan pesanan terbaru ikut diperbarui setelah refresh |

Catatan: chart revenue memakai data placeholder hardcoded; jangan menandai sebagai kegagalan CRUD, tetapi catat sebagai keterbatasan UI.

#### 9.6.2 CRUD produk

| No | Langkah | Expected |
|---|---|---|
| P1 | Buka `/admin/products` | Tampil tabel Produk, Kategori, Harga, Stok, Status, Aksi dan tombol `Produk Baru` |
| P2 | Create | Klik `Produk Baru`; isi `Nama Produk`, `Slug`, `Deskripsi`, `Harga`, `Kategori`, `Stok`, `URL Gambar`; klik `Tambah Produk` | Modal tertutup; produk baru muncul di tabel dengan status `Aktif` |
| P3 | Validasi create | Kosongkan nama/harga/kategori, klik `Tambah Produk` | Muncul `Nama, harga, dan kategori wajib diisi.`; produk tidak dibuat |
| P4 | Read publik | Buka `/products`, cari nama produk uji | Produk baru tampil di katalog dan halaman detail |
| P5 | Update | Klik aksi edit pada baris produk; ubah `Harga`/`Stok`; klik `Simpan` | Perubahan tampil di tabel dan halaman detail publik |
| P6 | Delete | Klik aksi hapus; konfirmasi dialog `Hapus produk "<nama>"?` | Produk hilang dari tabel dan katalog publik |
| P7 | Empty/error state | Hapus semua produk uji atau hentikan backend sementara | Tampil `Belum ada produk.` atau `Gagal memuat produk.` sesuai kondisi |

Catatan: form produk tidak menyediakan toggle aktif/nonaktif; status hanya ditampilkan di tabel. Gunakan `window.confirm`/`alert` browser sebagai dialog. Gunakan produk uji CRUD yang belum pernah dipakai checkout; produk yang sudah direferensikan order dapat gagal dihapus karena relasi database.

#### 9.6.3 CRUD kategori

| No | Langkah | Expected |
|---|---|---|
| K1 | Buka `/admin/categories` | Tampil tabel Nama, Slug, Jumlah Produk, Status, Aksi dan tombol `Kategori Baru` |
| K2 | Create | Klik `Kategori Baru`; isi `Nama Kategori`, `Slug`, `Deskripsi` (opsional); klik `Tambah Kategori` | Kategori baru muncul di tabel |
| K3 | Validasi create | Kosongkan nama, klik `Tambah Kategori` | Muncul `Nama kategori wajib diisi.` |
| K4 | Read publik | Buka `/products`; pilih kategori baru pada filter | Filter kategori berfungsi; kategori tampil di home bila relevan |
| K5 | Update | Klik aksi edit; ubah nama/slug/deskripsi; klik `Simpan` | Perubahan tampil di tabel dan filter publik |
| K6 | Delete | Klik aksi hapus; konfirmasi `Hapus kategori "<nama>"?` | Kategori uji terhapus; jangan hapus kategori yang masih memiliki produk |
| K7 | Empty state | Buka halaman tanpa data kategori | Tampil `Belum ada kategori.` |

#### 9.6.4 Order dan pengguna

| No | Langkah | Expected |
|---|---|---|
| O1 | Buka `/admin/orders` | Tampil tab `Semua`, `Menunggu`, `Diproses`, `Dikirim`, `Diterima`, `Dibatalkan`; tabel order dan select `Ubah Status` |
| O2 | Filter status | Klik tiap tab | Hanya order dengan status terkait yang tampil |
| O3 | Ubah status | Ubah status order uji menjadi `Diproses` | Request PATCH berhasil; status di tabel berubah |
| O4 | Cross-check customer | Login customer pemilik order, buka `/orders/:orderId` | Badge status order ikut berubah menjadi `Diproses` |
| O5 | Status invalid/error | Putuskan backend lalu ubah status | Muncul `Gagal memperbarui status pesanan.`; UI tidak crash |
| U1 | Buka `/admin/users` | Tampil tabel Nama, Email, Role, Bergabung, Status |
| U2 | User baru | Daftarkan customer baru, lalu buka `/admin/users` | User baru muncul; halaman bersifat read-only (tidak ada form CRUD) |
| U3 | Empty/error | Hentikan backend sementara | Tampil `Gagal memuat daftar pengguna.` |

#### 9.6.5 Platform dan infrastructure

| No | Langkah | Expected |
|---|---|---|
| I1 | Buka `/admin/platform` | Tampil card `Docker & Portainer Integration`, badge `NOT CONFIGURED`, env block, tombol `Panduan Konfigurasi` disabled, dan empty state container |
| I2 | Buka `/admin/infrastructure` | Tampil card `Integrasi Proxmox`, badge `NOT CONFIGURED`, daftar VM statis (VM-100/101/102), status `Waiting for connection...` |
| I3 | Klik tombol panduan | Tombol disabled; tidak ada aksi yang diharapkan sampai integrasi dikonfigurasi |

Catatan: kedua halaman ini masih placeholder/read-only; jangan menganggap `NOT CONFIGURED` sebagai kegagalan aplikasi inti.

### 9.7 Uji negatif dan edge case

| No | Skenario | Expected |
|---|---|---|
| N1 | Checkout dengan cart kosong | Dialihkan ke `/cart`; tidak ada order dibuat |
| N2 | Checkout tanpa login | Dialihkan ke `/login` |
| N3 | Akses `/admin` sebagai customer | Dialihkan ke `/` |
| N4 | Tambah produk melebihi stok | Ditolak atau qty dibatasi; tidak ada error UI yang tidak tertangani |
| N5 | Harga/stok produk negatif atau bukan angka | Form menolak atau backend mengembalikan error validasi |
| N6 | Duplicate slug produk/kategori | Backend menolak; UI menampilkan pesan gagal, bukan sukses palsu |
| N7 | Refresh setelah login | Sesi tetap aktif selama token valid |
| N8 | Refresh setelah logout | Halaman terproteksi mengarah ke login |
| N9 | Network/API mati | Halaman menampilkan pesan error yang dapat dipahami; tidak blank screen |
| N10 | XSS dasar pada nama/deskripsi produk | Teks ditampilkan sebagai teks, bukan script yang dieksekusi |

### 9.8 Uji responsif 375px

1. Buka DevTools → Toggle device toolbar → pilih lebar `375px` (mis. iPhone SE/13 mini).
2. Uji halaman: `/`, `/products`, `/products/:id`, `/cart`, `/checkout`, `/orders`, `/profile`, `/admin/products`.
3. Expected:
   - Navbar berubah menjadi menu hamburger dan dapat dibuka.
   - Grid produk menjadi satu kolom; tidak ada horizontal scroll.
   - Cart dan form checkout tetap dapat diisi; tombol tidak terpotong.
   - Tabel admin dapat di-scroll horizontal atau tetap terbaca.
   - Modal produk/kategori dapat ditutup dan field tetap dapat diakses.
4. Catat sebagai temuan bila sidebar admin tidak dapat diakses pada layar kecil.

### 9.9 Format bukti PASS/FAIL

| No | Skenario | Langkah ringkas | Expected | Actual | Status | Bukti |
|---|---|---|---|---|---|---|
| 1 | Login admin | Isi kredensial, klik Masuk | Masuk ke dashboard |  | PASS/FAIL | screenshot |
| 2 | Create produk | Isi modal, klik Tambah Produk | Produk muncul di tabel |  | PASS/FAIL | screenshot |
| 3 | Checkout | Isi alamat, konfirmasi order | Order berhasil dibuat |  | PASS/FAIL | screenshot |
| ... | ... | ... | ... | ... | ... | ... |

Kriteria lulus minimal:
- `GET /api/health` HTTP 200 dan `status=ok`.
- Login admin/customer, registrasi, dan logout berfungsi.
- Customer dapat menambah ke cart, checkout, dan melihat order.
- Admin dapat create/update/delete produk dan kategori; update status order tercermin di sisi customer.
- Tidak ada console error kritis atau blank screen pada alur utama.
- Tidak ada secret/token yang tampil di UI, URL, atau screenshot.

### 9.10 Pembersihan data uji

1. Hapus produk uji melalui `/admin/products`.
2. Hapus kategori uji melalui `/admin/categories` setelah tidak ada produk yang memakainya.
3. Order dan user uji tidak memiliki fitur hapus di UI. Biarkan di database development atau reset database bila diizinkan.
4. Reset database development bersifat destruktif; jalankan hanya jika data boleh hilang:

   ```powershell
   docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
   docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend npx prisma db push
   docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend npm run db:seed
   ```
