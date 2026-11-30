// Seluruh SQL untuk tabel kategori ada di sini. Semua query berparameter.
const pool = require('../config/db');

class KategoriRepository {
  async findAll() {
    const { rows } = await pool.query(
      'SELECT id, nama_kategori, deskripsi, created_at FROM kategori ORDER BY id'
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await pool.query(
      'SELECT id, nama_kategori, deskripsi, created_at FROM kategori WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async create({ nama_kategori, deskripsi }) {
    const { rows } = await pool.query(
      `INSERT INTO kategori (nama_kategori, deskripsi)
       VALUES ($1, $2)
       RETURNING id, nama_kategori, deskripsi, created_at`,
      [nama_kategori, deskripsi]
    );
    return rows[0];
  }

  // Hard delete: baris dihapus permanen
  async deleteById(id) {
    const result = await pool.query('DELETE FROM kategori WHERE id = $1', [id]);
    return result.rowCount > 0;
  }
}

module.exports = new KategoriRepository();
