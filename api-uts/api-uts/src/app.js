// Menyusun aplikasi: middleware global, router, handler 404, dan error handler terpusat.
const express = require('express');
const kategoriRoutes = require('./routes/kategoriRoutes');
const produkRoutes = require('./routes/produkRoutes');

const app = express();

app.use(express.json());

app.use('/api/kategori', kategoriRoutes);
app.use('/api/produk', produkRoutes);

// Route yang tidak dikenal
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Route tidak ditemukan' });
});

// Error handler terpusat (4 parameter wajib agar dikenali Express)
// Detail error hanya dicetak ke console; klien hanya menerima pesan umum.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', message: 'Format JSON tidak valid' });
  }
  console.error(err);
  return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server' });
});

module.exports = app;
