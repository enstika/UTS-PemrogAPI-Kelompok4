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
