INSERT INTO kategori (nama_kategori, deskripsi) VALUES
('Elektronik', 'Perangkat elektronik dan aksesoris komputer'),
('Pakaian', 'Pakaian kasual pria dan wanita'),
('Makanan & Minuman', 'Produk makanan dan minuman kemasan');

INSERT INTO produk (kategori_id, kode_produk, nama_produk, harga, stok) VALUES
(1, 'ELK-001', 'Keyboard Mechanical', 450000, 15),
(1, 'ELK-002', 'Mouse Wireless', 150000, 30),
(2, 'PKN-001', 'Kaos Polos Hitam', 75000, 50),
(2, 'PKN-002', 'Jaket Hoodie', 220000, 20),
(3, 'MKN-001', 'Kopi Bubuk Robusta 250g', 45000, 40);