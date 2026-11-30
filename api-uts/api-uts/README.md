# UTS Pemrograman API: REST API Toko Online

REST API dengan Express.js dan PostgreSQL untuk dua resource yang berelasi one-to-many:
**kategori** (tabel induk, hard delete) dan **produk** (tabel anak, soft delete).

## Cara menjalankan

### 1. Membuat database dan data awal (pgAdmin, psql tool)

1. Buka pgAdmin, klik kanan server PostgreSQL, lalu pilih **Tools > PSQL Tool**.
2. Jalankan schema (psql tool harus terhubung ke database `postgres`):

```
\i 'C:/path/ke/api-uts/sql/schema.sql'
```

3. Jalankan seed. Perintah ini tetap di database `db_uts` karena `schema.sql` sudah memakai `\c db_uts`:

```
\i 'C:/path/ke/api-uts/sql/seed.sql'
```

Jika muncul error `database "db_uts" already exists`, hapus database lama lewat pgAdmin (klik kanan database > Delete/Drop) lalu ulangi langkah 2.

### 2. Menyiapkan aplikasi

```bash
cp .env.example .env        # lalu isi DB_PASSWORD sesuai password PostgreSQL Anda
npm install
npm start                   # server berjalan di http://localhost:3000
```

Untuk mode pengembangan gunakan `npm run dev`.

## Rancangan tabel dan relasi

| Tabel | Peran | Kolom |
|---|---|---|
| `kategori` | Induk | `id` (SERIAL PK), `nama_kategori` (VARCHAR 50, NOT NULL, UNIQUE), `deskripsi` (VARCHAR 200, boleh NULL), `created_at` |
| `produk` | Anak | `id` (SERIAL PK), `kategori_id` (INTEGER NOT NULL, FK ke `kategori(id)`), `kode_produk` (VARCHAR 20, NOT NULL, UNIQUE), `nama_produk` (VARCHAR 100, NOT NULL), `harga` (INTEGER, CHECK > 0), `stok` (INTEGER, DEFAULT 0, CHECK >= 0), `created_at`, `deleted_at` (NULL berarti aktif) |

Relasinya one-to-many: satu kategori memiliki banyak produk, dan setiap produk merujuk tepat satu kategori lewat `kategori_id`.

## Struktur kode

```
src/
  server.js          menjalankan listen
  app.js             menyusun middleware, router, handler 404, dan error handler
  config/db.js       pg Pool (dibuat sekali), konfigurasi dari .env
  routes/            definisi endpoint
  middlewares/       parseId, validateKategori, validateProduk (validate & validatePatch)
  controllers/       alur request dan respons, tanpa SQL
  repositories/      class berisi seluruh SQL, diekspor sebagai satu instance
```

## Format respons

| Situasi | Bentuk respons |
|---|---|
| Sukses | `{ "status": "success", "message": "...", "data": ... }`. Daftar juga memuat `count`. |
| Hapus sukses (soft dan hard) | Status `204` tanpa body |
| Gagal validasi | `{ "status": "error", "message": "Validasi gagal", "errors": [...] }` |
| Gagal lain (404, 409, 422, dst.) | `{ "status": "error", "message": "..." }` |
| URL tidak dikenal | `404` dengan message `Route tidak ditemukan` |
| JSON rusak | `400` |
| Error tak terduga | `500` dengan pesan umum. Detail hanya dicetak ke console. |

## Daftar endpoint

### Kategori (hard delete)

| Method | URL | Fungsi | Status |
|---|---|---|---|
| GET | `/api/kategori` | Daftar semua kategori | 200 |
| GET | `/api/kategori/:id` | Detail satu kategori | 200, 400, 404 |
| GET | `/api/kategori/:id/produk` | Produk aktif dalam satu kategori (kosong tetap 200) | 200, 400, 404 |
| POST | `/api/kategori` | Tambah kategori | 201, 400, 409 |
| DELETE | `/api/kategori/:id` | Hard delete (`DELETE FROM`) | 204, 400, 404, 409 |

Contoh body POST kategori:

```json
{ "nama_kategori": "Olahraga", "deskripsi": "Peralatan olahraga" }
```

### Produk (soft delete)

| Method | URL | Fungsi | Status |
|---|---|---|---|
| GET | `/api/produk` | Daftar produk aktif beserta `count`. Opsional `?kategori_id=1` | 200, 400 |
| GET | `/api/produk/:id` | Detail produk aktif | 200, 400, 404 |
| POST | `/api/produk` | Tambah produk | 201, 400, 409, 422 |
| PUT | `/api/produk/:id` | Ganti seluruh data (semua field wajib) | 200, 400, 404, 409, 422 |
| PATCH | `/api/produk/:id` | Ubah sebagian field | 200, 400, 404, 409, 422 |
| DELETE | `/api/produk/:id` | Soft delete (mengisi `deleted_at`) | 204, 400, 404 |
| PATCH | `/api/produk/:id/restore` | Pulihkan produk yang di-soft delete | 200, 400, 404 |
| DELETE | `/api/produk/:id/permanent` | (Bonus) Hard delete, hanya untuk baris yang sudah di-soft delete | 204, 400, 404, 409 |

Contoh body POST dan PUT produk (semua field wajib):

```json
{
  "kategori_id": 1,
  "kode_produk": "ELK-010",
  "nama_produk": "Headset Gaming",
  "harga": 275000,
  "stok": 12
}
```

Contoh body PATCH produk (cukup field yang berubah):

```json
{ "stok": 40 }
```

### Kode status yang dipakai

- `409` untuk pelanggaran UNIQUE (23505), misalnya nama kategori kembar atau `kode_produk` kembar. Pada hapus kategori, `409` juga dipakai untuk foreign key (23503) karena kategori masih dirujuk produk.
- `422` untuk foreign key yang gagal pada INSERT atau UPDATE produk (23503), yaitu `kategori_id` yang tidak ada.
- `400` untuk validasi, ID tidak valid, JSON rusak, dan PUT atau PATCH yang tidak lengkap.

## Keputusan desain

**Mengapa memakai PUT dan PATCH.** PUT berarti mengganti seluruh representasi resource. Klien harus mengirim semua field, sehingga hasilnya pasti dan idempoten: mengirim request yang sama dua kali menghasilkan kondisi yang sama. Karena itu PUT menolak body yang kurang field (400). PATCH dipakai untuk perubahan sebagian. Klien cukup mengirim field yang berubah, sehingga payload lebih kecil dan field lain tidak tertimpa tanpa sengaja. Body `{}` ditolak karena tidak ada yang diubah.

**Soft delete terhadap UNIQUE.** Produk yang di-soft delete tetap menyimpan `kode_produk`, sehingga kode itu masih tercatat sebagai milik baris tersebut. Mengirim kode yang sama lagi akan mendapat `409`. Alasannya, produk yang di-restore harus tetap valid dan kodenya tidak boleh bentrok dengan produk lain. Jika ingin kode bisa dipakai ulang, constraint UNIQUE bisa diganti dengan partial unique index `WHERE deleted_at IS NULL`, tetapi keputusan ini tidak dipakai di proyek ini.

**Soft delete terhadap foreign key.** Produk yang sudah di-soft delete tetap merujuk kategorinya. Karena itu hard delete kategori tetap ditolak dengan `409` selama baris produk tersebut masih ada, walaupun produknya sudah tidak tampil. Kategori tidak bisa terhapus tanpa sengaja dan produk yang di-soft delete tetap utuh untuk keperluan restore.

**Mengapa hard delete pada tabel induk.** Kategori tidak memiliki siklus hidup yang perlu diarsipkan dalam proyek ini, jadi baris dihapus permanen dengan `DELETE FROM`. Integritas dijaga oleh foreign key: kategori yang masih punya produk tidak bisa dihapus. Opsi `ON DELETE CASCADE` sengaja tidak dipakai karena akan menghapus produk secara diam-diam.

**Bonus.** Endpoint `DELETE /api/produk/:id/permanent` hanya menghapus baris yang sudah di-soft delete, dan baris aktif dibalas `409`. Filter `GET /api/produk?kategori_id=1` juga tersedia.

## Pengujian

Import `uts.postman_collection.json` dan `uts.postman_environment.json` ke Postman, pilih environment **UTS Pemrograman API - Local**, lalu jalankan folder 1, 2, dan 3 dengan Collection Runner. Variabel `kategoriId`, `produkId`, dan `kategoriSementaraId` diisi otomatis oleh test script.
