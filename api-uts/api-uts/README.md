# UTS Pemrograman API

Prasyarat: Node.js LTS, PostgreSQL dengan pgAdmin, dan Postman sudah terpasang.

## Tahap 1: Membuat folder dan proyek Node.js

### Langkah 1. Membuat struktur folder

Buka Command Prompt, lalu buat folder proyek dan subfolder `src`.

```cmd
mkdir api-uts
cd api-uts
mkdir sql
mkdir src
mkdir src\config src\routes src\middlewares src\controllers src\repositories
```

### Langkah 2. Membuat package.json

Inisialisasi proyek Node.js.

```cmd
npm init -y
```

### Langkah 3. Memasang dependency

Pasang tiga library yang dipakai: express, pg, dan dotenv.

```cmd
npm install express pg dotenv
```

### Langkah 4. Mengatur script di package.json

Buka `package.json`, lalu ubah bagian `main` dan `scripts` menjadi berikut.

```json
"main": "src/server.js",
"scripts": {
  "start": "node src/server.js",
  "dev": "node --watch src/server.js"
}
```

### Langkah 5. Buat file `.gitignore`

Membuat file ini agar `node_modules` dan `.env` tidak ikut dikumpulkan.

Isi file dengan kode berikut:

```text
node_modules/
.env
```

### Langkah 6. Buat file `.env.example`

Template konfigurasi database. Nilainya akan disalin ke `.env`.

Isi file dengan kode berikut:

```text
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=isi_password_postgres_anda
DB_NAME=db_uts
```

### Langkah 7. Membuat .env

Salin template, lalu isi password PostgreSQL Anda.

```cmd
copy .env.example .env
```

### Langkah 8. Mengisi DB_PASSWORD

Buka `.env`, lalu ubah `DB_PASSWORD` menjadi password PostgreSQL yang Anda pakai saat instalasi.

Tidak ada perintah di langkah ini.

## Tahap 2: Membuat database

### Langkah 9. Buat file `sql/schema.sql`

Berisi perintah membuat database `db_uts` dan tabel `kategori` serta `produk`.

Isi file dengan kode berikut:

```sql
-- ============================================================
-- schema.sql : membuat database db_uts dan seluruh tabelnya
-- Cara menjalankan di pgAdmin: Tools > PSQL Tool, lalu
--   \i 'C:/path/ke/api-uts/sql/schema.sql'
-- Jalankan dari koneksi ke database "postgres" (default).
-- Jika db_uts sudah ada, hapus dulu lewat pgAdmin atau: DROP DATABASE db_uts;
-- ============================================================

CREATE DATABASE db_uts;

\c db_uts

-- Tabel anak dihapus lebih dulu karena punya foreign key
DROP TABLE IF EXISTS produk;
DROP TABLE IF EXISTS kategori;

-- Tabel induk
CREATE TABLE kategori (
    id             SERIAL PRIMARY KEY,
    nama_kategori  VARCHAR(50) NOT NULL UNIQUE,
    deskripsi      VARCHAR(200),
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Tabel anak (soft delete memakai kolom deleted_at)
CREATE TABLE produk (
    id           SERIAL PRIMARY KEY,
    kategori_id  INTEGER NOT NULL,
    kode_produk  VARCHAR(20) NOT NULL UNIQUE,
    nama_produk  VARCHAR(100) NOT NULL,
    harga        INTEGER NOT NULL CHECK (harga > 0),
    stok         INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0),
    created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted_at   TIMESTAMP NULL,
    CONSTRAINT fk_produk_kategori
        FOREIGN KEY (kategori_id) REFERENCES kategori (id)
);
```

### Langkah 10. Menjalankan schema.sql

Buka pgAdmin, klik database `postgres`, lalu pilih **Tools > PSQL Tool**. Jalankan perintah berikut.

```text
\i 'C:/api-uts/sql/schema.sql'
```

Jika muncul `database "db_uts" already exists`, hapus `db_uts` lewat pgAdmin, lalu ulangi langkah ini.

### Langkah 11. Buat file `sql/seed.sql`

Berisi data awal: 3 kategori dan 5 produk.

Isi file dengan kode berikut:

```sql
-- ============================================================
-- seed.sql : data awal (3 kategori, 5 produk)
-- Dijalankan setelah schema.sql, masih di koneksi db_uts:
--   \i 'C:/path/ke/api-uts/sql/seed.sql'
-- TRUNCATE membuat seed bisa dijalankan ulang tanpa error UNIQUE.
-- ============================================================

TRUNCATE TABLE produk, kategori RESTART IDENTITY CASCADE;

INSERT INTO kategori (nama_kategori, deskripsi) VALUES
    ('Elektronik', 'Perangkat elektronik dan aksesorisnya'),
    ('Pakaian',    'Pakaian pria dan wanita'),
    ('Makanan',    'Makanan dan minuman kemasan');

INSERT INTO produk (kategori_id, kode_produk, nama_produk, harga, stok) VALUES
    (1, 'ELK-001', 'Mouse Wireless',     150000, 25),
    (1, 'ELK-002', 'Keyboard Mekanik',   450000, 10),
    (2, 'PKN-001', 'Kaos Polos Katun',    85000, 50),
    (2, 'PKN-002', 'Jaket Hoodie',       220000, 15),
    (3, 'MKN-001', 'Kopi Bubuk 250g',     45000, 100);
```

### Langkah 12. Menjalankan seed.sql

Masih di psql tool (sudah terhubung ke `db_uts`), jalankan perintah berikut.

```text
\i 'C:/api-uts/sql/seed.sql'
```

### Langkah 13. Memeriksa data awal

Jalankan kedua query berikut. Pastikan kategori ada 3 baris dan produk ada 5 baris.

```sql
SELECT * FROM kategori;
SELECT * FROM produk;
```

## Tahap 3: Koneksi database

### Langkah 14. Buat file `src/config/db.js`

Membuat pool koneksi PostgreSQL. Pool dibuat sekali dan dipakai semua repository.

Isi file dengan kode berikut:

```js
// Koneksi PostgreSQL. Pool dibuat sekali (module di-cache oleh Node).
require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

pool.on("error", (err) => {
  console.error("Pool PostgreSQL error:", err);
});

module.exports = pool;
```

## Tahap 4: Middleware

### Langkah 15. Buat file `src/middlewares/parseId.js`

Memastikan `:id` di URL berupa bilangan bulat positif.

Isi file dengan kode berikut:

```js
// Memvalidasi parameter :id di URL harus bilangan bulat positif.
// Jika valid, req.params.id diubah menjadi number.
const MAX_INT = 2147483647;

module.exports = function parseId(req, res, next) {
  const raw = req.params.id;

  if (!/^[1-9]\d*$/.test(raw) || Number(raw) > MAX_INT) {
    return res.status(400).json({
      status: "error",
      message: "ID tidak valid, harus berupa bilangan bulat positif",
    });
  }

  req.params.id = Number(raw);
  return next();
};
```

### Langkah 16. Buat file `src/middlewares/validateKategori.js`

Memvalidasi body untuk POST `/api/kategori`.

Isi file dengan kode berikut:

```js
// Validasi body untuk POST /api/kategori.
// Aturan: nama_kategori wajib, tidak kosong, maks 50 karakter.
//         deskripsi boleh kosong, maks 200 karakter.
const isObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

module.exports = function validateKategori(req, res, next) {
  const body = req.body;

  if (!isObject(body)) {
    return res.status(400).json({
      status: "error",
      message: "Validasi gagal",
      errors: ["Body harus berupa objek JSON"],
    });
  }

  const errors = [];
  const data = {};

  const nama = body.nama_kategori;
  if (nama === undefined || nama === null) {
    errors.push("nama_kategori wajib diisi");
  } else if (typeof nama !== "string" || nama.trim() === "") {
    errors.push("nama_kategori tidak boleh kosong");
  } else if (nama.trim().length > 50) {
    errors.push("nama_kategori maksimal 50 karakter");
  } else {
    data.nama_kategori = nama.trim();
  }

  const deskripsi = body.deskripsi;
  if (deskripsi === undefined || deskripsi === null) {
    data.deskripsi = null;
  } else if (typeof deskripsi !== "string") {
    errors.push("deskripsi harus berupa teks");
  } else if (deskripsi.trim().length > 200) {
    errors.push("deskripsi maksimal 200 karakter");
  } else {
    data.deskripsi = deskripsi.trim() || null;
  }

  if (errors.length > 0) {
    return res
      .status(400)
      .json({ status: "error", message: "Validasi gagal", errors });
  }

  req.body = data;
  return next();
};
```

### Langkah 17. Buat file `src/middlewares/validateProduk.js`

Memvalidasi body untuk POST dan PUT produk (`validateProduk`), dan PATCH produk (`validatePatch`).

Isi file dengan kode berikut:

```js
// Validasi body produk.
//  - validateProduk : POST dan PUT. Semua field wajib (PUT menolak field yang kurang).
//  - validatePatch  : PATCH. Field opsional, tapi minimal satu field harus ada.
const isObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const MAX_INT = 2147483647;
const MIN_INT = -2147483648;

// Bilangan bulat dari JSON (number) atau string angka.
const isInteger = (v) => {
  if (typeof v === "string") {
    if (!/^-?\d+$/.test(v.trim())) return false;
  } else if (typeof v !== "number") {
    return false;
  }
  const n = Number(v);
  return Number.isInteger(n) && n >= MIN_INT && n <= MAX_INT;
};

const isText = (v, max) =>
  typeof v === "string" && v.trim().length > 0 && v.trim().length <= max;

const RULES = {
  kategori_id: {
    valid: (v) => isInteger(v) && Number(v) >= 1,
    message: "kategori_id wajib berupa bilangan bulat >= 1",
    convert: (v) => Number(v),
  },
  kode_produk: {
    valid: (v) => isText(v, 20),
    message: "kode_produk wajib diisi dan maksimal 20 karakter",
    convert: (v) => v.trim(),
  },
  nama_produk: {
    valid: (v) => isText(v, 100),
    message: "nama_produk wajib diisi dan maksimal 100 karakter",
    convert: (v) => v.trim(),
  },
  harga: {
    valid: (v) => isInteger(v) && Number(v) > 0,
    message: "harga wajib berupa bilangan bulat > 0",
    convert: (v) => Number(v),
  },
  stok: {
    valid: (v) => isInteger(v) && Number(v) >= 0,
    message: "stok wajib berupa bilangan bulat >= 0",
    convert: (v) => Number(v),
  },
};

const FIELDS = Object.keys(RULES);

// Mengecek setiap field. requireAll = true untuk POST/PUT.
const check = (body, requireAll) => {
  const errors = [];
  const data = {};

  for (const key of FIELDS) {
    const value = body[key];
    if (value === undefined) {
      if (requireAll) errors.push(`${key} wajib diisi`);
      continue;
    }
    if (!RULES[key].valid(value)) {
      errors.push(RULES[key].message);
    } else {
      data[key] = RULES[key].convert(value);
    }
  }
  return { errors, data };
};

const sendValidation = (res, errors) =>
  res.status(400).json({ status: "error", message: "Validasi gagal", errors });

function validateProduk(req, res, next) {
  if (!isObject(req.body)) {
    return sendValidation(res, ["Body harus berupa objek JSON"]);
  }
  const { errors, data } = check(req.body, true);
  if (errors.length > 0) return sendValidation(res, errors);

  req.body = data;
  return next();
}

function validatePatch(req, res, next) {
  if (!isObject(req.body)) {
    return sendValidation(res, ["Body harus berupa objek JSON"]);
  }
  const { errors, data } = check(req.body, false);
  if (errors.length > 0) return sendValidation(res, errors);

  if (Object.keys(data).length === 0) {
    return sendValidation(res, ["Minimal satu field harus diisi untuk PATCH"]);
  }

  req.body = data;
  return next();
}

module.exports = { validateProduk, validatePatch };
```

## Tahap 5: Repository (satu-satunya tempat SQL)

### Langkah 18. Buat file `src/repositories/kategoriRepository.js`

Berisi seluruh SQL untuk tabel `kategori`.

Isi file dengan kode berikut:

```js
// Seluruh SQL untuk tabel kategori ada di sini. Semua query berparameter.
const pool = require("../config/db");

class KategoriRepository {
  async findAll() {
    const { rows } = await pool.query(
      "SELECT id, nama_kategori, deskripsi, created_at FROM kategori ORDER BY id",
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await pool.query(
      "SELECT id, nama_kategori, deskripsi, created_at FROM kategori WHERE id = $1",
      [id],
    );
    return rows[0] || null;
  }

  async create({ nama_kategori, deskripsi }) {
    const { rows } = await pool.query(
      `INSERT INTO kategori (nama_kategori, deskripsi)
       VALUES ($1, $2)
       RETURNING id, nama_kategori, deskripsi, created_at`,
      [nama_kategori, deskripsi],
    );
    return rows[0];
  }

  // Hard delete: baris dihapus permanen
  async deleteById(id) {
    const result = await pool.query("DELETE FROM kategori WHERE id = $1", [id]);
    return result.rowCount > 0;
  }
}

module.exports = new KategoriRepository();
```

### Langkah 19. Buat file `src/repositories/produkRepository.js`

Berisi seluruh SQL untuk tabel `produk`, termasuk soft delete dan restore.

Isi file dengan kode berikut:

```js
// Seluruh SQL untuk tabel produk ada di sini. Semua nilai dikirim sebagai parameter ($1, $2, ...).
// Baris dengan deleted_at IS NOT NULL dianggap tidak ada, kecuali pada findAnyById,
// restore, dan hardDeleteSoftDeleted.
const pool = require("../config/db");

const COLUMNS =
  "id, kategori_id, kode_produk, nama_produk, harga, stok, created_at, deleted_at";

// Daftar kolom yang boleh diubah lewat PATCH (nama kolom diambil dari daftar ini, bukan dari input klien)
const PATCHABLE = [
  "kategori_id",
  "kode_produk",
  "nama_produk",
  "harga",
  "stok",
];

class ProdukRepository {
  // Produk aktif. kategoriId null = semua produk, angka = filter per kategori.
  async findAll(kategoriId = null) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS}
         FROM produk
        WHERE deleted_at IS NULL
          AND ($1::int IS NULL OR kategori_id = $1)
        ORDER BY id`,
      [kategoriId],
    );
    return rows;
  }

  async findActiveById(id) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM produk WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return rows[0] || null;
  }

  // Termasuk baris yang sudah di-soft delete
  async findAnyById(id) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM produk WHERE id = $1`,
      [id],
    );
    return rows[0] || null;
  }

  async create({ kategori_id, kode_produk, nama_produk, harga, stok }) {
    const { rows } = await pool.query(
      `INSERT INTO produk (kategori_id, kode_produk, nama_produk, harga, stok)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [kategori_id, kode_produk, nama_produk, harga, stok],
    );
    return rows[0];
  }

  // PUT: seluruh field diganti
  async updateFull(id, { kategori_id, kode_produk, nama_produk, harga, stok }) {
    const { rows } = await pool.query(
      `UPDATE produk
          SET kategori_id = $1, kode_produk = $2, nama_produk = $3, harga = $4, stok = $5
        WHERE id = $6 AND deleted_at IS NULL
        RETURNING ${COLUMNS}`,
      [kategori_id, kode_produk, nama_produk, harga, stok, id],
    );
    return rows[0] || null;
  }

  // PATCH: hanya field yang dikirim
  async updatePartial(id, fields) {
    const keys = Object.keys(fields).filter((k) => PATCHABLE.includes(k));
    if (keys.length === 0) return null;

    const sets = keys.map((k, i) => `${k} = $${i + 1}`);
    const values = keys.map((k) => fields[k]);
    values.push(id);

    const { rows } = await pool.query(
      `UPDATE produk
          SET ${sets.join(", ")}
        WHERE id = $${values.length} AND deleted_at IS NULL
        RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0] || null;
  }

  // Soft delete: hanya mengisi deleted_at
  async softDelete(id) {
    const result = await pool.query(
      "UPDATE produk SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL",
      [id],
    );
    return result.rowCount > 0;
  }

  async restore(id) {
    const { rows } = await pool.query(
      `UPDATE produk
          SET deleted_at = NULL
        WHERE id = $1 AND deleted_at IS NOT NULL
        RETURNING ${COLUMNS}`,
      [id],
    );
    return rows[0] || null;
  }

  // Hard delete pada tabel anak, hanya untuk baris yang sudah di-soft delete
  async hardDeleteSoftDeleted(id) {
    const result = await pool.query(
      "DELETE FROM produk WHERE id = $1 AND deleted_at IS NOT NULL",
      [id],
    );
    return result.rowCount > 0;
  }
}

module.exports = new ProdukRepository();
```

## Tahap 6: Controller

### Langkah 20. Buat file `src/controllers/kategoriController.js`

Mengatur alur request dan respons untuk kategori. Tidak menulis SQL.

Isi file dengan kode berikut:

```js
// Controller tidak menulis SQL. Hanya memanggil repository dan menyusun respons.
const kategoriRepository = require("../repositories/kategoriRepository");

const FK_VIOLATION = "23503";
const UNIQUE_VIOLATION = "23505";

const kategoriController = {
  async getAll(req, res, next) {
    try {
      const data = await kategoriRepository.findAll();
      return res.status(200).json({
        status: "success",
        message: "Daftar kategori berhasil diambil",
        count: data.length,
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const data = await kategoriRepository.findById(req.params.id);
      if (!data) {
        return res
          .status(404)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      return res.status(200).json({
        status: "success",
        message: "Detail kategori berhasil diambil",
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const data = await kategoriRepository.create(req.body);
      return res.status(201).json({
        status: "success",
        message: "Kategori berhasil ditambahkan",
        data,
      });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ status: "error", message: "Nama kategori sudah digunakan" });
      }
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const deleted = await kategoriRepository.deleteById(req.params.id);
      if (!deleted) {
        return res
          .status(404)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      return res.status(204).end();
    } catch (err) {
      if (err.code === FK_VIOLATION) {
        return res.status(409).json({
          status: "error",
          message:
            "Kategori tidak dapat dihapus karena masih dirujuk oleh produk",
        });
      }
      return next(err);
    }
  },
};

module.exports = kategoriController;
```

### Langkah 21. Buat file `src/controllers/produkController.js`

Mengatur alur request dan respons untuk produk. Tidak menulis SQL.

Isi file dengan kode berikut:

```js
// Controller tidak menulis SQL. Hanya memanggil repository dan menyusun respons.
const produkRepository = require("../repositories/produkRepository");
const kategoriRepository = require("../repositories/kategoriRepository");

const FK_VIOLATION = "23503";
const UNIQUE_VIOLATION = "23505";
const MAX_INT = 2147483647;

const produkController = {
  // GET /api/produk  (opsional: ?kategori_id=1)
  async getAll(req, res, next) {
    try {
      let kategoriId = null;

      if (req.query.kategori_id !== undefined) {
        const raw = req.query.kategori_id;
        if (
          typeof raw !== "string" ||
          !/^[1-9]\d*$/.test(raw) ||
          Number(raw) > MAX_INT
        ) {
          return res.status(400).json({
            status: "error",
            message: "Parameter kategori_id harus bilangan bulat positif",
          });
        }
        kategoriId = Number(raw);
      }

      const data = await produkRepository.findAll(kategoriId);
      return res.status(200).json({
        status: "success",
        message: "Daftar produk berhasil diambil",
        count: data.length,
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const data = await produkRepository.findActiveById(req.params.id);
      if (!data) {
        return res
          .status(404)
          .json({ status: "error", message: "Produk tidak ditemukan" });
      }
      return res.status(200).json({
        status: "success",
        message: "Detail produk berhasil diambil",
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  // GET /api/kategori/:id/produk
  async getByKategori(req, res, next) {
    try {
      const kategori = await kategoriRepository.findById(req.params.id);
      if (!kategori) {
        return res
          .status(404)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      const data = await produkRepository.findAll(req.params.id);
      return res.status(200).json({
        status: "success",
        message: "Daftar produk per kategori berhasil diambil",
        count: data.length,
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const data = await produkRepository.create(req.body);
      return res.status(201).json({
        status: "success",
        message: "Produk berhasil ditambahkan",
        data,
      });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ status: "error", message: "Kode produk sudah digunakan" });
      }
      if (err.code === FK_VIOLATION) {
        return res
          .status(422)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      return next(err);
    }
  },

  // PUT /api/produk/:id : seluruh field diganti
  async update(req, res, next) {
    try {
      const data = await produkRepository.updateFull(req.params.id, req.body);
      if (!data) {
        return res
          .status(404)
          .json({ status: "error", message: "Produk tidak ditemukan" });
      }
      return res.status(200).json({
        status: "success",
        message: "Produk berhasil diperbarui",
        data,
      });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ status: "error", message: "Kode produk sudah digunakan" });
      }
      if (err.code === FK_VIOLATION) {
        return res
          .status(422)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      return next(err);
    }
  },

  // PATCH /api/produk/:id : sebagian field
  async patch(req, res, next) {
    try {
      const data = await produkRepository.updatePartial(
        req.params.id,
        req.body,
      );
      if (!data) {
        return res
          .status(404)
          .json({ status: "error", message: "Produk tidak ditemukan" });
      }
      return res
        .status(200)
        .json({ status: "success", message: "Produk berhasil diubah", data });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ status: "error", message: "Kode produk sudah digunakan" });
      }
      if (err.code === FK_VIOLATION) {
        return res
          .status(422)
          .json({ status: "error", message: "Kategori tidak ditemukan" });
      }
      return next(err);
    }
  },

  // DELETE /api/produk/:id : soft delete
  async remove(req, res, next) {
    try {
      const deleted = await produkRepository.softDelete(req.params.id);
      if (!deleted) {
        return res
          .status(404)
          .json({ status: "error", message: "Produk tidak ditemukan" });
      }
      return res.status(204).end();
    } catch (err) {
      return next(err);
    }
  },

  // PATCH /api/produk/:id/restore
  async restore(req, res, next) {
    try {
      const data = await produkRepository.restore(req.params.id);
      if (!data) {
        return res.status(404).json({
          status: "error",
          message: "Produk tidak ditemukan atau tidak sedang terhapus",
        });
      }
      return res.status(200).json({
        status: "success",
        message: "Produk berhasil dipulihkan",
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  // (Bonus) DELETE /api/produk/:id/permanent : hard delete, hanya untuk baris yang sudah di-soft delete
  async permanentDelete(req, res, next) {
    try {
      const produk = await produkRepository.findAnyById(req.params.id);
      if (!produk) {
        return res
          .status(404)
          .json({ status: "error", message: "Produk tidak ditemukan" });
      }
      if (produk.deleted_at === null) {
        return res.status(409).json({
          status: "error",
          message: "Produk masih aktif. Lakukan soft delete terlebih dahulu",
        });
      }
      await produkRepository.hardDeleteSoftDeleted(req.params.id);
      return res.status(204).end();
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = produkController;
```

## Tahap 7: Routes

### Langkah 22. Buat file `src/routes/kategoriRoutes.js`

Mendaftarkan endpoint `/api/kategori`.

Isi file dengan kode berikut:

```js
const express = require("express");
const kategoriController = require("../controllers/kategoriController");
const produkController = require("../controllers/produkController");
const parseId = require("../middlewares/parseId");
const validateKategori = require("../middlewares/validateKategori");

const router = express.Router();

router.get("/", kategoriController.getAll);
router.get("/:id", parseId, kategoriController.getById);
router.get("/:id/produk", parseId, produkController.getByKategori);
router.post("/", validateKategori, kategoriController.create);
router.delete("/:id", parseId, kategoriController.remove);

module.exports = router;
```

### Langkah 23. Buat file `src/routes/produkRoutes.js`

Mendaftarkan endpoint `/api/produk`.

Isi file dengan kode berikut:

```js
const express = require("express");
const produkController = require("../controllers/produkController");
const parseId = require("../middlewares/parseId");
const {
  validateProduk,
  validatePatch,
} = require("../middlewares/validateProduk");

const router = express.Router();

router.get("/", produkController.getAll);
router.post("/", validateProduk, produkController.create);

router.get("/:id", parseId, produkController.getById);
router.put("/:id", parseId, validateProduk, produkController.update);
router.patch("/:id/restore", parseId, produkController.restore);
router.patch("/:id", parseId, validatePatch, produkController.patch);
router.delete("/:id/permanent", parseId, produkController.permanentDelete);
router.delete("/:id", parseId, produkController.remove);

module.exports = router;
```

## Tahap 8: Aplikasi dan server

### Langkah 24. Buat file `src/app.js`

Menyusun middleware, router, handler 404, dan error handler.

Isi file dengan kode berikut:

```js
// Menyusun aplikasi: middleware global, router, handler 404, dan error handler terpusat.
const express = require("express");
const kategoriRoutes = require("./routes/kategoriRoutes");
const produkRoutes = require("./routes/produkRoutes");

const app = express();

app.use(express.json());

app.use("/api/kategori", kategoriRoutes);
app.use("/api/produk", produkRoutes);

// Route yang tidak dikenal
app.use((req, res) => {
  res.status(404).json({ status: "error", message: "Route tidak ditemukan" });
});

// Error handler terpusat (4 parameter wajib agar dikenali Express)
// Detail error hanya dicetak ke console; klien hanya menerima pesan umum.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ status: "error", message: "Format JSON tidak valid" });
  }
  console.error(err);
  return res
    .status(500)
    .json({ status: "error", message: "Terjadi kesalahan pada server" });
});

module.exports = app;
```

### Langkah 25. Buat file `src/server.js`

Hanya menjalankan `listen`.

Isi file dengan kode berikut:

```js
// Hanya menjalankan server. Konfigurasi aplikasi ada di app.js.
// Mengimpor app.js juga memuat config/db.js sehingga file .env sudah terbaca di baris berikutnya.
const app = require("./app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
```

## Tahap 9: Menjalankan dan memeriksa server

### Langkah 26. Menjalankan server

Di folder `api-uts`, jalankan server. Biarkan terminal tetap terbuka.

```cmd
npm start
```

### Langkah 27. Memeriksa di browser

Buka alamat berikut dan pastikan 5 produk tampil dalam format JSON.

```text
http://localhost:3000/api/produk
```

## Tahap 10: Pengujian dengan Postman

### Langkah 28. Mengimpor collection dan environment

Satu-satunya file yang diimpor adalah collection dan environment, karena jumlah request-nya banyak. Pilih **Import**, lalu impor `uts.postman_collection.json` dan `uts.postman_environment.json`.

Tidak ada perintah di langkah ini.

### Langkah 29. Memilih environment

Di pojok kanan atas, pilih **UTS Pemrograman API - Local**. Klik ikon mata, lalu pastikan `baseUrl` bernilai `http://localhost:3000`.

Tidak ada perintah di langkah ini.

### Langkah 30. Menjalankan folder 1 dan 2

Klik kanan koleksi, pilih **Run collection**, centang **1-Alur Utama** dan **2-Skenario Error**, lalu klik **Run**. Pastikan Failed dan Errors bernilai 0.

Tidak ada perintah di langkah ini.

### Langkah 31. Bukti soft delete dan hard delete (B4)

Jalankan request berikut satu per satu dengan **Send**, lalu periksa database di psql setelah langkah yang ditandai.

1. **S07** DELETE produk, respons `204`. Lalu di psql: `SELECT id, kode_produk, nama_produk, deleted_at FROM produk WHERE id = <produkId>;`. `deleted_at` harus berisi waktu.
2. **S10** restore, respons `200`. Lalu jalankan query yang sama. `deleted_at` harus `NULL`.
3. **S13** POST kategori sementara, respons `201`.
4. **S14** DELETE kategori sementara, respons `204`. Lalu di psql: `SELECT * FROM kategori;`. Kategori sementara tidak boleh ada.

### Langkah 32. Menjalankan folder 3 (B3)

Jalankan **S01** dan **S02** dulu agar produk baru tersedia. Lalu klik kanan **3-Bukti Delete**, pilih **Run folder**, dan pastikan 10 passed, 0 failed.

Tidak ada perintah di langkah ini.

## Tahap 11: Pengumpulan

### Langkah 33. Memeriksa isi repository

## Referensi

## Rancangan tabel dan relasi

| Tabel      | Peran | Kolom                                                                                                                                                                                                                                                                                 |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kategori` | Induk | `id` (SERIAL PK), `nama_kategori` (VARCHAR 50, NOT NULL, UNIQUE), `deskripsi` (VARCHAR 200, boleh NULL), `created_at`                                                                                                                                                                 |
| `produk`   | Anak  | `id` (SERIAL PK), `kategori_id` (INTEGER NOT NULL, FK ke `kategori(id)`), `kode_produk` (VARCHAR 20, NOT NULL, UNIQUE), `nama_produk` (VARCHAR 100, NOT NULL), `harga` (INTEGER, CHECK > 0), `stok` (INTEGER, DEFAULT 0, CHECK >= 0), `created_at`, `deleted_at` (NULL berarti aktif) |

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

| Situasi                          | Bentuk respons                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| Sukses                           | `{ "status": "success", "message": "...", "data": ... }`. Daftar juga memuat `count`. |
| Hapus sukses (soft dan hard)     | Status `204` tanpa body                                                               |
| Gagal validasi                   | `{ "status": "error", "message": "Validasi gagal", "errors": [...] }`                 |
| Gagal lain (404, 409, 422, dst.) | `{ "status": "error", "message": "..." }`                                             |
| URL tidak dikenal                | `404` dengan message `Route tidak ditemukan`                                          |
| JSON rusak                       | `400`                                                                                 |
| Error tak terduga                | `500` dengan pesan umum. Detail hanya dicetak ke console.                             |

## Daftar endpoint

### Kategori (hard delete)

| Method | URL                        | Fungsi                                              | Status             |
| ------ | -------------------------- | --------------------------------------------------- | ------------------ |
| GET    | `/api/kategori`            | Daftar semua kategori                               | 200                |
| GET    | `/api/kategori/:id`        | Detail satu kategori                                | 200, 400, 404      |
| GET    | `/api/kategori/:id/produk` | Produk aktif dalam satu kategori (kosong tetap 200) | 200, 400, 404      |
| POST   | `/api/kategori`            | Tambah kategori                                     | 201, 400, 409      |
| DELETE | `/api/kategori/:id`        | Hard delete (`DELETE FROM`)                         | 204, 400, 404, 409 |

Contoh body POST kategori:

```json
{ "nama_kategori": "Olahraga", "deskripsi": "Peralatan olahraga" }
```

### Produk (soft delete)

| Method | URL                         | Fungsi                                                           | Status                  |
| ------ | --------------------------- | ---------------------------------------------------------------- | ----------------------- |
| GET    | `/api/produk`               | Daftar produk aktif beserta `count`. Opsional `?kategori_id=1`   | 200, 400                |
| GET    | `/api/produk/:id`           | Detail produk aktif                                              | 200, 400, 404           |
| POST   | `/api/produk`               | Tambah produk                                                    | 201, 400, 409, 422      |
| PUT    | `/api/produk/:id`           | Ganti seluruh data (semua field wajib)                           | 200, 400, 404, 409, 422 |
| PATCH  | `/api/produk/:id`           | Ubah sebagian field                                              | 200, 400, 404, 409, 422 |
| DELETE | `/api/produk/:id`           | Soft delete (mengisi `deleted_at`)                               | 204, 400, 404           |
| PATCH  | `/api/produk/:id/restore`   | Pulihkan produk yang di-soft delete                              | 200, 400, 404           |
| DELETE | `/api/produk/:id/permanent` | (Bonus) Hard delete, hanya untuk baris yang sudah di-soft delete | 204, 400, 404, 409      |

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
