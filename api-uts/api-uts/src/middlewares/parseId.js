// Memvalidasi parameter :id di URL harus bilangan bulat positif.
// Jika valid, req.params.id diubah menjadi number.
const MAX_INT = 2147483647;

module.exports = function parseId(req, res, next) {
  const raw = req.params.id;

  if (!/^[1-9]\d*$/.test(raw) || Number(raw) > MAX_INT) {
    return res.status(400).json({
      status: 'error',
      message: 'ID tidak valid, harus berupa bilangan bulat positif',
    });
  }

  req.params.id = Number(raw);
  return next();
};
