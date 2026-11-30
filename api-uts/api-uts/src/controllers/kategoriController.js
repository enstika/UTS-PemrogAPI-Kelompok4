// Controller tidak menulis SQL. Hanya memanggil repository dan menyusun respons.
const kategoriRepository = require('../repositories/kategoriRepository');

const FK_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';

const kategoriController = {
  async getAll(req, res, next) {
    try {
      const data = await kategoriRepository.findAll();
      return res.status(200).json({
        status: 'success',
        message: 'Daftar kategori berhasil diambil',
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
        return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      return res.status(200).json({
        status: 'success',
        message: 'Detail kategori berhasil diambil',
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
        status: 'success',
        message: 'Kategori berhasil ditambahkan',
        data,
      });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res.status(409).json({ status: 'error', message: 'Nama kategori sudah digunakan' });
      }
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const deleted = await kategoriRepository.deleteById(req.params.id);
      if (!deleted) {
        return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      return res.status(204).end();
    } catch (err) {
      if (err.code === FK_VIOLATION) {
        return res.status(409).json({
          status: 'error',
          message: 'Kategori tidak dapat dihapus karena masih dirujuk oleh produk',
        });
      }
      return next(err);
    }
  },
};

module.exports = kategoriController;
