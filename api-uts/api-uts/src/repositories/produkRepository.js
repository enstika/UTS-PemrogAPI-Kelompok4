// Seluruh SQL untuk tabel produk ada di sini. Semua nilai dikirim sebagai parameter ($1, $2, ...).
// Baris dengan deleted_at IS NOT NULL dianggap tidak ada, kecuali pada findAnyById,
// restore, dan hardDeleteSoftDeleted.
const pool = require('../config/db');

const COLUMNS = 'id, kategori_id, kode_produk, nama_produk, harga, stok, created_at, deleted_at';

// Daftar kolom yang boleh diubah lewat PATCH (nama kolom diambil dari daftar ini, bukan dari input klien)
const PATCHABLE = ['kategori_id', 'kode_produk', 'nama_produk', 'harga', 'stok'];

class ProdukRepository {
  // Produk aktif. kategoriId null = semua produk, angka = filter per kategori.
  async findAll(kategoriId = null) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS}
         FROM produk
        WHERE deleted_at IS NULL
          AND ($1::int IS NULL OR kategori_id = $1)
        ORDER BY id`,
      [kategoriId]
    );
    return rows;
  }

  async findActiveById(id) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM produk WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    return rows[0] || null;
  }

  // Termasuk baris yang sudah di-soft delete
  async findAnyById(id) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM produk WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async create({ kategori_id, kode_produk, nama_produk, harga, stok }) {
    const { rows } = await pool.query(
      `INSERT INTO produk (kategori_id, kode_produk, nama_produk, harga, stok)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [kategori_id, kode_produk, nama_produk, harga, stok]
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
      [kategori_id, kode_produk, nama_produk, harga, stok, id]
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
          SET ${sets.join(', ')}
        WHERE id = $${values.length} AND deleted_at IS NULL
        RETURNING ${COLUMNS}`,
      values
    );
    return rows[0] || null;
  }

  // Soft delete: hanya mengisi deleted_at
  async softDelete(id) {
    const result = await pool.query(
      'UPDATE produk SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    return result.rowCount > 0;
  }

  async restore(id) {
    const { rows } = await pool.query(
      `UPDATE produk
          SET deleted_at = NULL
        WHERE id = $1 AND deleted_at IS NOT NULL
        RETURNING ${COLUMNS}`,
      [id]
    );
    return rows[0] || null;
  }

  // Hard delete pada tabel anak, hanya untuk baris yang sudah di-soft delete
  async hardDeleteSoftDeleted(id) {
    const result = await pool.query(
      'DELETE FROM produk WHERE id = $1 AND deleted_at IS NOT NULL',
      [id]
    );
    return result.rowCount > 0;
  }
}

module.exports = new ProdukRepository();
