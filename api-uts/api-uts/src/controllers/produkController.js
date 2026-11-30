// Controller tidak menulis SQL. Hanya memanggil repository dan menyusun respons.
const produkRepository = require('../repositories/produkRepository');
const kategoriRepository = require('../repositories/kategoriRepository');

const FK_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';
const MAX_INT = 2147483647;

const produkController = {
  // GET /api/produk  (opsional: ?kategori_id=1)
  async getAll(req, res, next) {
    try {
      let kategoriId = null;

      if (req.query.kategori_id !== undefined) {
        const raw = req.query.kategori_id;
        if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw) || Number(raw) > MAX_INT) {
          return res.status(400).json({
            status: 'error',
            message: 'Parameter kategori_id harus bilangan bulat positif',
          });
        }
        kategoriId = Number(raw);
      }

      const data = await produkRepository.findAll(kategoriId);
      return res.status(200).json({
        status: 'success',
        message: 'Daftar produk berhasil diambil',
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
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      return res.status(200).json({ status: 'success', message: 'Detail produk berhasil diambil', data });
    } catch (err) {
      return next(err);
    }
  },

  // GET /api/kategori/:id/produk
  async getByKategori(req, res, next) {
    try {
      const kategori = await kategoriRepository.findById(req.params.id);
      if (!kategori) {
        return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      const data = await produkRepository.findAll(req.params.id);
      return res.status(200).json({
        status: 'success',
        message: 'Daftar produk per kategori berhasil diambil',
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
      return res.status(201).json({ status: 'success', message: 'Produk berhasil ditambahkan', data });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res.status(409).json({ status: 'error', message: 'Kode produk sudah digunakan' });
      }
      if (err.code === FK_VIOLATION) {
        return res.status(422).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      return next(err);
    }
  },

  // PUT /api/produk/:id : seluruh field diganti
  async update(req, res, next) {
    try {
      const data = await produkRepository.updateFull(req.params.id, req.body);
      if (!data) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      return res.status(200).json({ status: 'success', message: 'Produk berhasil diperbarui', data });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res.status(409).json({ status: 'error', message: 'Kode produk sudah digunakan' });
      }
      if (err.code === FK_VIOLATION) {
        return res.status(422).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      return next(err);
    }
  },

  // PATCH /api/produk/:id : sebagian field
  async patch(req, res, next) {
    try {
      const data = await produkRepository.updatePartial(req.params.id, req.body);
      if (!data) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      return res.status(200).json({ status: 'success', message: 'Produk berhasil diubah', data });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return res.status(409).json({ status: 'error', message: 'Kode produk sudah digunakan' });
      }
      if (err.code === FK_VIOLATION) {
        return res.status(422).json({ status: 'error', message: 'Kategori tidak ditemukan' });
      }
      return next(err);
    }
  },

  // DELETE /api/produk/:id : soft delete
  async remove(req, res, next) {
    try {
      const deleted = await produkRepository.softDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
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
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan atau tidak sedang terhapus' });
      }
      return res.status(200).json({ status: 'success', message: 'Produk berhasil dipulihkan', data });
    } catch (err) {
      return next(err);
    }
  },

  // (Bonus) DELETE /api/produk/:id/permanent : hard delete, hanya untuk baris yang sudah di-soft delete
  async permanentDelete(req, res, next) {
    try {
      const produk = await produkRepository.findAnyById(req.params.id);
      if (!produk) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      if (produk.deleted_at === null) {
        return res.status(409).json({
          status: 'error',
          message: 'Produk masih aktif. Lakukan soft delete terlebih dahulu',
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
