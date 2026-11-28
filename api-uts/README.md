# UTS Pemrograman API — REST API Toko Online (`api-uts`)

REST API Toko Online berbasis **Node.js**, **Express.js**, dan **PostgreSQL** yang dibangun menggunakan arsitektur berlapis (*Layered Architecture*: `Routes` $\rightarrow$ `Middlewares` $\rightarrow$ `Controllers` $\rightarrow$ `Repositories`). Sistem ini mendukung relasi *One-to-Many* antara **Kategori** dan **Produk**, validasi input terstruktur, mekanisme *soft delete* & *restore* pada produk, *hard delete* dengan proteksi *foreign key* pada kategori, serta pengujian otomatis menggunakan **Postman Collection Runner**.

## Anggota Kelompok

1. Enstika Elindasari — 

2. Ivon Fadilah Kartika Dewi— 

3. Muhammad Zaenal Arifin — 

4. Setyo Panji paratama — 

5. Faizal Ramadhan — 

## 1. Struktur Direktori Proyek

```
api-uts/
├── screenshots/                     # Bukti tangkapan layar Postman Runner & query pgAdmin
├── sql/
│   ├── schema.sql                   # Definisi DDL tabel kategori & produk beserta constraint
│   └── seed.sql                     # Data awal (seeding) untuk kategori & produk
├── src/
│   ├── config/
│   │   └── db.js                    # Konfigurasi koneksi pool PostgreSQL (pg.Pool)
│   ├── controllers/
│   │   ├── kategoriController.js    # Logika handler HTTP request & response resource kategori
│   │   └── produkController.js      # Logika handler HTTP request & response resource produk
│   ├── middlewares/
│   │   ├── parseId.js               # Validasi & konversi parameter URL :id menjadi integer positif
│   │   ├── validateKategori.js      # Validasi body request untuk pembuatan kategori
│   │   └── validateProduk.js        # Validasi body request lengkap (POST/PUT) & parsial (PATCH)
│   ├── repositories/
│   │   ├── kategoriRepository.js    # Kumpulan query SQL murni untuk tabel kategori
│   │   └── produkRepository.js      # Kumpulan query SQL murni untuk tabel produk
│   ├── routes/
│   │   ├── kategoriRoutes.js        # Definisi endpoint URL untuk /api/kategori
│   │   └── produkRoutes.js          # Definisi endpoint URL untuk /api/produk
│   ├── app.js                       # Konfigurasi Express, routing utama, 404 & global error handler
│   └── server.js                    # Entry point untuk menjalankan server HTTP
├── .env                             # Variabel lingkungan lokal (tidak di-commit ke Git)
├── .env.example                     # Template konfigurasi environment
├── .gitignore                       # Daftar file/folder yang diabaikan Git (node_modules, .env)
├── package.json                     # Metadata proyek, dependensi, dan skrip npm
├── package-lock.json                # Kunci versi dependensi npm
├── README.md                        # Dokumentasi lengkap proyek
└── uts.postman_collection.json      # Koleksi skenario pengujian otomatis Postman

```

## 2. Cara Instalasi & Menjalankan Server

1. **Clone repository & masuk ke direktori proyek:**

   ```
   git clone <url-repository-github>
   cd api-uts
   
   ```

2. **Install seluruh dependensi:**

   ```
   npm install
   
   ```

3. **Siapkan database PostgreSQL (`db_uts`):**

   * Buka **pgAdmin 4** (atau `psql`) dan buat database baru bernama **`db_uts`**.

   * Buka **Query Tool** pada database `db_uts`, lalu jalankan skrip `sql/schema.sql` untuk membuat tabel `kategori` dan `produk`.

   * Jalankan skrip `sql/seed.sql` untuk mengisi data awal (3 kategori dan 5 produk).

4. **Konfigurasi file `.env`:**
   Salin file `.env.example` menjadi `.env` di folder root proyek, lalu sesuaikan kredensial PostgreSQL lokal:

   ```
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=password_postgresql_anda
   DB_NAME=db_uts
   
   ```

5. **Jalankan server dalam mode pengembangan:**

   ```
   npm run dev
   
   ```

   Pastikan terminal menampilkan `injected env (6) from .env` dan `Server berjalan di http://localhost:3000`.

## 3. Rancangan Tabel & Relasi Database

Database `db_uts` menerapkan relasi **One-to-Many (1:N)** di mana satu kategori dapat memiliki banyak produk:

1. **Tabel `kategori` (Tabel Induk)**

   * `id` (`SERIAL PRIMARY KEY`): Primary key auto-increment.

   * `nama_kategori` (`VARCHAR(50) NOT NULL UNIQUE`): Nama kategori (wajib diisi dan unik).

   * `deskripsi` (`VARCHAR(200)`): Penjelasan singkat kategori (opsional).

   * `created_at` (`TIMESTAMP NOT NULL DEFAULT NOW()`): Timestamp pembuatan data.

2. **Tabel `produk` (Tabel Anak)**

   * `id` (`SERIAL PRIMARY KEY`): Primary key auto-increment.

   * `kategori_id` (`INTEGER NOT NULL REFERENCES kategori(id)`): Foreign key yang merujuk ke `kategori(id)`.

   * `kode_produk` (`VARCHAR(20) NOT NULL UNIQUE`): Kode unik barang.

   * `nama_produk` (`VARCHAR(100) NOT NULL`): Nama produk.

   * `harga` (`INTEGER NOT NULL CHECK (harga > 0)`): Harga barang (wajib bilangan bulat positif `> 0`).

   * `stok` (`INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0)`): Jumlah stok (minimal `0`).

   * `created_at` (`TIMESTAMP NOT NULL DEFAULT NOW()`): Timestamp pembuatan data.

   * `deleted_at` (`TIMESTAMP NULL`): Penanda *soft delete*. Bernilai `NULL` jika produk aktif, dan terisi waktu penghapusan jika di-*soft delete*.

## 4. Penjelasan Routing (`src/routes/`)

Seluruh *routing* didaftarkan melalui `src/app.js` dengan awalan `/api/kategori` dan `/api/produk`.

### A. Kategori Routes (`src/routes/kategoriRoutes.js`)

| Method | Endpoint | Urutan Middleware & Handler | Deskripsi | Status Sukses | 
| ----- | ----- | ----- | ----- | ----- | 
| `GET` | `/api/kategori` | `ctrl.getAll` | Mengambil seluruh daftar kategori | `200` | 
| `GET` | `/api/kategori/:id` | `parseId` $\rightarrow$ `ctrl.getById` | Mengambil detail satu kategori berdasarkan ID | `200` | 
| `GET` | `/api/kategori/:id/produk` | `parseId` $\rightarrow$ `ctrl.getProdukByKategori` | Mengambil seluruh produk aktif pada kategori tertentu | `200` | 
| `POST` | `/api/kategori` | `validateKategori` $\rightarrow$ `ctrl.create` | Menambahkan kategori baru | `201` | 
| `DELETE` | `/api/kategori/:id` | `parseId` $\rightarrow$ `ctrl.remove` | Menghapus kategori secara permanen (*hard delete*) | `204` | 

### B. Produk Routes (`src/routes/produkRoutes.js`)

| Method | Endpoint | Urutan Middleware & Handler | Deskripsi | Status Sukses | 
| ----- | ----- | ----- | ----- | ----- | 
| `GET` | `/api/produk` | `ctrl.getAll` | Daftar produk aktif (mendukung query `?kategori_id=1`) | `200` | 
| `GET` | `/api/produk/:id` | `parseId` $\rightarrow$ `ctrl.getById` | Mengambil detail satu produk aktif | `200` | 
| `POST` | `/api/produk` | `validateProduk` $\rightarrow$ `ctrl.create` | Menambahkan produk baru | `201` | 
| `PUT` | `/api/produk/:id` | `parseId` $\rightarrow$ `validateProduk` $\rightarrow$ `ctrl.replace` | Mengganti seluruh data produk (wajib 5 field lengkap) | `200` | 
| `PATCH` | `/api/produk/:id` | `parseId` $\rightarrow$ `validatePatch` $\rightarrow$ `ctrl.update` | Memperbarui sebagian field produk yang dikirim saja | `200` | 
| `PATCH` | `/api/produk/:id/restore` | `parseId` $\rightarrow$ `ctrl.restore` | Memulihkan produk yang di-*soft delete* (`deleted_at = NULL`) | `200` | 
| `DELETE` | `/api/produk/:id` | `parseId` $\rightarrow$ `ctrl.remove` | Menghapus produk sementara (*soft delete*) | `204` | 
| `DELETE` | `/api/produk/:id/permanent` | `parseId` $\rightarrow$ `ctrl.removePermanent` | Menghapus permanen produk yang sudah di-*soft delete* | `204` | 

> **Catatan Urutan Route:** Route spesifik seperti `DELETE /api/produk/:id/permanent` dan `PATCH /api/produk/:id/restore` ditempatkan sebelum route dinamis `/:id` agar path sub-resource terbaca dengan tepat.

## 5. Penjelasan Middleware (`src/middlewares/` & `src/app.js`)

Middleware bertugas menyaring dan memvalidasi setiap *request* sebelum masuk ke lapisan *controller*:

1. **`parseId.js`**

   * Memeriksa parameter URL `:id` pada endpoint detail, ubah, *restore*, dan hapus.

   * Memastikan nilai `:id` berupa bilangan bulat positif (`> 0`). Jika tidak valid (misalnya `/api/produk/abc` atau `/api/produk/-1`), middleware langsung menghentikan proses dan mengembalikan respons **`400 Bad Request`**.

2. **`validateKategori.js`**

   * Memvalidasi payload JSON pada `POST /api/kategori`.

   * Memastikan field `nama_kategori` tersedia, bertipe *string*, tidak kosong setelah di-`trim()`, dan maksimal 50 karakter, serta `deskripsi` (jika diisi) tidak melebihi 200 karakter. Jika melanggar, mengembalikan **`400 Bad Request`**.

3. **`validateProduk.js` (Mengekspor `validateProduk` & `validatePatch`)**

   * **`validateProduk` (untuk `POST` dan `PUT`):** Mewajibkan kelima field utama (`kategori_id`, `kode_produk`, `nama_produk`, `harga`, `stok`) terisi lengkap dan valid (`harga > 0`, `stok >= 0`, tipe angka valid). Seluruh kesalahan dikumpulkan ke dalam array `errors` dan dikembalikan sekaligus dengan status **`400 Bad Request`**.

   * **`validatePatch` (untuk `PATCH`):** Menolak body kosong `{}` dengan **`400 Bad Request`**, serta memvalidasi hanya field-field yang dikirimkan oleh klien agar field lain yang tidak dikirim tetap aman.

4. **Middleware Global & Error Handler Terpusat (`src/app.js`)**

   * **`express.json()` & SyntaxError Catcher:** Mem-parsing body JSON dan menangkap format JSON rusak (misalnya *trailing comma*) menjadi respons terstruktur **`400 Bad Request`**.

   * **404 Not Found Handler:** Menangani seluruh URL atau metode HTTP yang tidak terdaftar dengan status **`404 Not Found`**.

   * **Centralized Database Error Handler:** Menerjemahkan kode error PostgreSQL menjadi status HTTP yang sesuai:

     * Kode `23505` (*Unique Violation* / duplikat `nama_kategori` atau `kode_produk`) $\rightarrow$ **`409 Conflict`**.

     * Kode `23503` (*Foreign Key Violation* saat menghapus `kategori` yang masih memiliki produk) $\rightarrow$ **`409 Conflict`**.

     * Kode `23503` (*Foreign Key Violation* saat membuat/mengubah `produk` dengan `kategori_id` yang tidak ada di tabel `kategori`) $\rightarrow$ **`422 Unprocessable Entity`**.

## 6. Penjelasan Controller (`src/controllers/`)

Controller bertindak sebagai penghubung antara HTTP *request/response* dengan lapisan akses database (`repositories/`), tanpa menuliskan query SQL mentah di dalamnya:

### A. `kategoriController.js`

* **`getAll(req, res, next)`**: Memanggil `kategoriRepo.findAll()` dan mengembalikan daftar seluruh kategori beserta total jumlahnya (`count`) dengan status `200 OK`.

* **`getById(req, res, next)`**: Mengambil satu kategori berdasarkan `req.params.id`. Jika tidak ditemukan di database, mengembalikan status `404 Not Found`.

* **`getProdukByKategori(req, res, next)`**: Memastikan kategori induk tersedia terlebih dahulu (`404` jika tidak ada), lalu mengambil daftar produk aktif (`deleted_at IS NULL`) milik kategori tersebut melalui `produkRepo.findByKategoriId()`.

* **`create(req, res, next)`**: Meneruskan data kategori baru ke `kategoriRepo.create()` dan mengembalikan data yang tersimpan dengan status `201 Created`.

* **`remove(req, res, next)`**: Melakukan *hard delete* pada kategori. Mengembalikan `404` jika ID tidak ditemukan, `409 Conflict` jika masih direferensikan oleh tabel `produk`, atau `204 No Content` jika berhasil dihapus.

### B. `produkController.js`

* **`getAll(req, res, next)`**: Mengambil daftar produk aktif (`deleted_at IS NULL`), dengan dukungan filter opsional berdasarkan query parameter `?kategori_id=...`.

* **`getById(req, res, next)`**: Mengambil detail satu produk aktif. Produk yang sudah di-*soft delete* dianggap tidak tersedia dan menghasilkan `404 Not Found`.

* **`create(req, res, next)`**: Menyimpan produk baru ke database dan mengembalikan respons `201 Created`.

* **`replace(req, res, next)`**: Menjalankan operasi `PUT` untuk mengganti seluruh atribut produk aktif secara menyeluruh (`200 OK`, atau `404` jika ID tidak ditemukan / sudah terhapus).

* **`update(req, res, next)`**: Menjalankan operasi `PATCH` untuk memperbarui sebagian atribut produk aktif tanpa mengubah field lainnya (`200 OK`).

* **`restore(req, res, next)`**: Mengubah kolom `deleted_at` kembali menjadi `NULL` pada produk yang sebelumnya di-*soft delete* (`200 OK`). Jika produk tidak sedang dalam status terhapus atau ID tidak ada, mengembalikan `404 Not Found`.

* **`remove(req, res, next)`**: Menjalankan *soft delete* dengan mengisi `deleted_at = NOW()` pada produk aktif (`204 No Content`). Jika dipanggil dua kali pada produk yang sudah terhapus, mengembalikan `404 Not Found`.

* **`removePermanent(req, res, next)`**: Menghapus baris produk secara fisik dari database (`DELETE FROM produk`) khusus untuk produk yang sudah berstatus *soft delete* (`204 No Content`).

## 7. Cara Penggunaan & Pengujian di Postman

File koleksi pengujian otomatis tersedia di **`uts.postman_collection.json`** yang mencakup **15 skenario alur utama (`S01–S15`)** dan **16 skenario negatif/error (`N01–N14`)** dengan total **55 assertions**.

### Langkah Menjalankan Pengujian Otomatis:

1. **Pastikan Server & Database Aktif:**
   Jalankan `npm run dev` di terminal VS Code hingga muncul `Server berjalan di http://localhost:3000`.

2. **Import Collection ke Postman:**
   Buka aplikasi **Postman** $\rightarrow$ masuk ke Workspace $\rightarrow$ klik **Import** (`Ctrl + O`) $\rightarrow$ pilih file **`uts.postman_collection.json`**.

3. **Buat dan Aktifkan Environment (`uts_api.env`):**

   * Buka menu **Environments** di panel kiri $\rightarrow$ klik **`+`** $\rightarrow$ beri nama **`uts_api.env`**.

   * Tambahkan 4 variabel berikut lalu simpan (`Ctrl + S`):

     * `baseUrl` : `http://localhost:3000`

     * `kategoriId` : *(kosongkan — diisi otomatis oleh skrip tes S01)*

     * `produkId` : *(kosongkan — diisi otomatis oleh skrip tes S02)*

     * `kategoriSementaraId` : *(kosongkan — diisi otomatis oleh skrip tes S13)*

   * Pilih **`uts_api.env`** pada dropdown Environment di pojok kanan atas Postman.

4. **Jalankan Collection Runner:**

   * Klik collection **UTS Pemrograman API** $\rightarrow$ klik tombol **`▷ Run`** di kanan atas.

   * Pastikan urutan folder adalah **`1-Alur Utama`** di atas dan **`2-Skenario Error`** di bawah.

   * Klik tombol oranye **Start run** dan pastikan seluruh **55 assertions** berstatus **Passed** (`Failed: 0`).

### Contoh Payload Pengujian Manual:

* **Tambah Kategori (`POST {{baseUrl}}/api/kategori`):**

  ```
  {
    "nama_kategori": "Aksesoris Gaming",
    "deskripsi": "Perlengkapan pendukung gaming"
  }
  
  ```

* **Tambah / Ubah Penuh Produk (`POST` atau `PUT {{baseUrl}}/api/produk`):**

  ```
  {
    "kategori_id": 1,
    "kode_produk": "ELK-010",
    "nama_produk": "Headset Wireless",
    "harga": 350000,
    "stok": 20
  }
  
  ```

* **Ubah Sebagian Produk (`PATCH {{baseUrl}}/api/produk/1`):**

  ```
  {
    "stok": 15
  }
  
  ```

## 8. Keputusan Desain API

1. **Pemisahan `PUT` dan `PATCH`:**

   * `PUT` mewajibkan pengiriman seluruh 5 field utama produk (*full replacement*) untuk menjamin sifat idempoten.

   * `PATCH` memungkinkan pembaruan parsial (misalnya pembaruan stok saja) tanpa risiko menimpa kolom lain dan menghemat ukuran *payload*.

2. **Perilaku *Soft Delete* terhadap Constraint `UNIQUE` dan `FOREIGN KEY`:**

   * Karena *soft delete* hanya mengisi timestamp pada `deleted_at` tanpa menghapus baris fisik di PostgreSQL, nilai `kode_produk` tetap terdaftar pada indeks `UNIQUE` sehingga mencegah penggunaan ulang kode produk lama yang masih terikat pada riwayat data (`409 Conflict`).

   * Produk yang di-*soft delete* tetap mempertahankan referensi `kategori_id`, sehingga penghapusan kategori induknya tetap ditolak dengan `409 Conflict` selama data anak masih ada di tabel `produk`.

3. **Penggunaan *Hard Delete* pada `kategori`:**

   * Tabel `kategori` berfungsi sebagai data master pengelompokan yang tidak menyimpan riwayat transaksi individual. Penghapusan permanen menjaga tabel master tetap bersih apabila sebuah kategori sudah tidak memiliki produk yang bergantung padanya.