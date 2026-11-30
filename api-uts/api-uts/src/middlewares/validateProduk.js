// Validasi body produk.
//  - validateProduk : POST dan PUT. Semua field wajib (PUT menolak field yang kurang).
//  - validatePatch  : PATCH. Field opsional, tapi minimal satu field harus ada.
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const MAX_INT = 2147483647;
const MIN_INT = -2147483648;

// Bilangan bulat dari JSON (number) atau string angka.
const isInteger = (v) => {
  if (typeof v === 'string') {
    if (!/^-?\d+$/.test(v.trim())) return false;
  } else if (typeof v !== 'number') {
    return false;
  }
  const n = Number(v);
  return Number.isInteger(n) && n >= MIN_INT && n <= MAX_INT;
};

const isText = (v, max) =>
  typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;

const RULES = {
  kategori_id: {
    valid: (v) => isInteger(v) && Number(v) >= 1,
    message: 'kategori_id wajib berupa bilangan bulat >= 1',
    convert: (v) => Number(v),
  },
  kode_produk: {
    valid: (v) => isText(v, 20),
    message: 'kode_produk wajib diisi dan maksimal 20 karakter',
    convert: (v) => v.trim(),
  },
  nama_produk: {
    valid: (v) => isText(v, 100),
    message: 'nama_produk wajib diisi dan maksimal 100 karakter',
    convert: (v) => v.trim(),
  },
  harga: {
    valid: (v) => isInteger(v) && Number(v) > 0,
    message: 'harga wajib berupa bilangan bulat > 0',
    convert: (v) => Number(v),
  },
  stok: {
    valid: (v) => isInteger(v) && Number(v) >= 0,
    message: 'stok wajib berupa bilangan bulat >= 0',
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
  res.status(400).json({ status: 'error', message: 'Validasi gagal', errors });

function validateProduk(req, res, next) {
  if (!isObject(req.body)) {
    return sendValidation(res, ['Body harus berupa objek JSON']);
  }
  const { errors, data } = check(req.body, true);
  if (errors.length > 0) return sendValidation(res, errors);

  req.body = data;
  return next();
}

function validatePatch(req, res, next) {
  if (!isObject(req.body)) {
    return sendValidation(res, ['Body harus berupa objek JSON']);
  }
  const { errors, data } = check(req.body, false);
  if (errors.length > 0) return sendValidation(res, errors);

  if (Object.keys(data).length === 0) {
    return sendValidation(res, ['Minimal satu field harus diisi untuk PATCH']);
  }

  req.body = data;
  return next();
}

module.exports = { validateProduk, validatePatch };
