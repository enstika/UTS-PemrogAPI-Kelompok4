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
