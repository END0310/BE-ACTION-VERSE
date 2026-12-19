# ActionVerse Back-End RESTful API (`actionverse-be`)

Repositori Back-End RESTful API resmi untuk **ActionVerse** — platform Katalog Digital & E-Commerce Action Figure 3D Printing yang melayani **Front-End Web (React + Vite)** dan **Mobile App (Flutter)** secara terintegrasi.

---

## 1. Tech Stack & Arsitektur

- **Runtime & Framework:** Node.js (`>=18.0.0`) + Express.js
- **Database & ORM:** MySQL + Prisma ORM (`prisma/schema.prisma`)
- **Keamanan & Autentikasi:** `jsonwebtoken` (JWT Bearer Token), `bcrypt`, `helmet`, `cors` (Multi-Origin)
- **Validasi Input:** `zod` (Middleware validasi terpusat)
- **Media Storage:** `multer` + `cloudinary` (dilengkapi **fallback otomatis** ke penyimpanan lokal `/uploads` yang di-serve secara static apabila `CLOUDINARY_URL` kosong)

### Struktur Folder Modular
```text
actionverse-be/
├── src/
│   ├── config/         # Konfigurasi env, Prisma singleton, Multer, & Cloudinary fallback
│   ├── middlewares/    # authMiddleware (JWT), roleMiddleware (RBAC), validateMiddleware, errorHandler
│   ├── routes/         # Pengelompokan route /api/v1/*
│   ├── controllers/    # HTTP request & response handling
│   ├── services/       # Business logic & transaksi atomik Prisma
│   ├── validators/     # Skema validasi Zod per modul
│   ├── utils/          # responseFormatter, orderNumberGenerator, ApiError, helpers
│   ├── app.js          # Setup Express, CORS, Helmet, static /uploads, routes, error handler
│   └── server.js       # Entry point HTTP server & graceful shutdown
├── prisma/
│   ├── migrations/     # SQL migration awal untuk MySQL
│   ├── schema.prisma   # Skema 10 tabel database MySQL
│   └── seed.js         # Seeder idempotent siap Demo Day
├── postman/
│   └── ActionVerse_API.postman_collection.json
├── uploads/            # Direktori fallback penyimpanan gambar lokal
├── .env.example
└── package.json
```

---

## 2. Panduan Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Node.js** `v18+` (disarankan `v20 LTS` atau lebih baru)
- **MySQL Server** `v8.0+` (lokal via Laragon/XAMPP/Docker, atau cloud via Railway/Aiven)

### Langkah Instalasi

1. **Masuk ke direktori repositori & instal dependensi:**
   ```bash
   cd actionverse-be
   npm install
   ```

2. **Salin file `.env.example` menjadi `.env` dan sesuaikan kredensial MySQL:**
   ```bash
   cp .env.example .env
   ```

3. **Jalankan migrasi database & generate Prisma Client:**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

4. **Jalankan seeder data awal (Idempotent — aman dijalankan berulang):**
   ```bash
   npm run prisma:seed
   ```

5. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Server akan berjalan di `http://localhost:5000` dengan base endpoint `http://localhost:5000/api/v1`.

---

## 3. Konfigurasi Variabel Environment (`.env`)

| Variabel | Contoh Nilai | Keterangan |
| :--- | :--- | :--- |
| `DATABASE_URL` | `mysql://root:password@localhost:3306/actionverse` | Connection string database MySQL |
| `JWT_SECRET` | `rahasia_jwt_actionverse_super_kuat_2026` | Secret key untuk menandatangani token JWT |
| `JWT_EXPIRES_IN` | `7d` | Masa berlaku token JWT |
| `PORT` | `5000` | Port HTTP server |
| `CORS_ORIGIN` | `*` atau `http://localhost:5173,https://actionverse.vercel.app` | Daftar origin yang diizinkan (mendukung multi-origin dipisahkan koma) |
| `CLOUDINARY_URL` | `cloudinary://key:secret@cloud_name` *(opsional)* | Jika dikosongkan, upload gambar otomatis disimpan di `/uploads` |

---

## 4. Kredensial Akun Uji Demo Day (Hasil Seeder)

Seeder (`npm run prisma:seed`) menyediakan data siap demonstrasi yang mencakup **4 Kategori (`Mecha`, `Anime`, `Heroes`, `Kaiju`)**, **14 Produk Action Figure 3D Printing** (dengan variasi stok tinggi, stok menipis `<= 3`, dan *Out of Stock* `0` dalam mata uang **Rupiah / IDR**), alamat pengiriman default, wishlist, serta contoh pesanan:

| Peran | Email | Password | Keterangan Data Awal |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@actionverse.id` | `Admin123!` | Akses penuh ke `/api/v1/admin/*` & Dashboard Analitik |
| **CUSTOMER 1** | `raka@actionverse.id` | `User123!` | Memiliki alamat default (Bandung), 3 item Wishlist, & 2 pesanan (`DELIVERED` & `PROCESSING`) |
| **CUSTOMER 2** | `sinta@actionverse.id` | `User123!` | Memiliki alamat default (Jakarta Selatan) & 1 pesanan (`DELIVERED`) |

---

## 5. Standar Format Respons & Daftar Endpoint (`/api/v1`)

### Format Respons Seragam
- **Sukses (`200` / `201`):**
  ```json
  {
    "success": true,
    "message": "Berhasil mengambil daftar produk.",
    "data": [],
    "meta": { "page": 1, "limit": 12, "totalItems": 14, "totalPages": 2 }
  }
  ```
- **Error (`400` / `401` / `403` / `404` / `409` / `500`):**
  ```json
  {
    "success": false,
    "message": "Pesan error yang jelas",
    "errors": []
  }
  ```

### Ringkasan Endpoint Utama
- **Health:** `GET /api/v1/health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Katalog Publik (Guest Mode):** `GET /categories`, `GET /products`, `GET /products/:id` (ID atau slug)
- **Wishlist:** `GET /wishlists`, `POST /wishlists`, `DELETE /wishlists/:productId`
- **Cart (Flat Ongkir Rp 25.000):** `GET /cart`, `POST /cart`, `PATCH /cart/:itemId`, `DELETE /cart/:itemId`
- **Profil & Alamat:** `PUT /profile`, `PUT /profile/password`, `GET /addresses`, `POST /addresses`, `PUT /addresses/:id`, `DELETE /addresses/:id`
- **Checkout & Pesanan:** `POST /orders/checkout`, `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/cancel`
- **Admin Panel (`Role: ADMIN`):**
  - `GET /admin/dashboard`
  - `GET /admin/products`, `POST /admin/products`, `PUT /admin/products/:id`, `DELETE /admin/products/:id` (soft-delete)
  - `POST /admin/categories`, `PUT /admin/categories/:id`, `DELETE /admin/categories/:id`
  - `GET /admin/orders`, `GET /admin/orders/:id`, `PATCH /admin/orders/:id/status`
  - `GET /admin/customers`

### Koleksi Postman
Impor file `postman/ActionVerse_API.postman_collection.json` ke Postman. Request **Login Customer** dan **Login Admin** sudah dilengkapi script otomatis yang menyimpan token JWT ke variabel koleksi `{{customerToken}}` dan `{{adminToken}}`.

---

## 6. Panduan Singkat Deployment ke Railway / Render

### Opsi A — Deploy ke Railway (Direkomendasikan)
1. Buat project baru di **Railway**, tambahkan service **MySQL**, lalu tambahkan service **GitHub Repo** (`actionverse-be`).
2. Pada tab **Variables** service API, tambahkan:
   - `DATABASE_URL` = `${{MySQL.MYSQL_URL}}`
   - `JWT_SECRET` = *(isi string acak minimal 32 karakter)*
   - `JWT_EXPIRES_IN` = `7d`
   - `NODE_ENV` = `production`
   - `CORS_ORIGIN` = `https://<domain-web-vercel>.vercel.app,http://localhost:5173` (atau `*` saat tahap pengujian integrasi)
   - `CLOUDINARY_URL` = *(isi untuk penyimpanan gambar permanen di cloud)*
3. Set **Build Command**: `npm install && npx prisma generate`
4. Set **Custom Start Command** (jalankan `npm run deploy:setup` sekali untuk migrasi + seed awal, atau gunakan):
   ```bash
   npx prisma migrate deploy && npm start
   ```
   *(Jalankan `npm run prisma:seed` satu kali melalui Railway CLI / One-off Command untuk mengisi data awal Demo Day).*

### Opsi B — Deploy ke Render (+ MySQL Aiven / Railway)
1. Buat **Web Service** baru di Render dan hubungkan ke repositori `actionverse-be`.
2. Set **Build Command**: `npm install && npx prisma generate && npx prisma migrate deploy`
3. Set **Start Command**: `npm start`
4. Masukkan variabel environment (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `CLOUDINARY_URL`), lalu jalankan `npm run prisma:seed` satu kali melalui tab **Shell** setelah deploy pertama berhasil.
