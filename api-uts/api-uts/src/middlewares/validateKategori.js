// Validasi body untuk POST /api/kategori.
// Aturan: nama_kategori wajib, tidak kosong, maks 50 karakter.
//         deskripsi boleh kosong, maks 200 karakter.
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

module.exports = function validateKategori(req, res, next) {
  const body = req.body;

  if (!isObject(body)) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi gagal',
      errors: ['Body harus berupa objek JSON'],
    });
  }

  const errors = [];
  const data = {};

  const nama = body.nama_kategori;
  if (nama === undefined || nama === null) {
    errors.push('nama_kategori wajib diisi');
  } else if (typeof nama !== 'string' || nama.trim() === '') {
    errors.push('nama_kategori tidak boleh kosong');
  } else if (nama.trim().length > 50) {
    errors.push('nama_kategori maksimal 50 karakter');
  } else {
    data.nama_kategori = nama.trim();
  }

  const deskripsi = body.deskripsi;
  if (deskripsi === undefined || deskripsi === null) {
    data.deskripsi = null;
  } else if (typeof deskripsi !== 'string') {
    errors.push('deskripsi harus berupa teks');
  } else if (deskripsi.trim().length > 200) {
    errors.push('deskripsi maksimal 200 karakter');
  } else {
    data.deskripsi = deskripsi.trim() || null;
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: 'error', message: 'Validasi gagal', errors });
  }

  req.body = data;
  return next();
};
