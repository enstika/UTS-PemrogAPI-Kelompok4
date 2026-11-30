// Hanya menjalankan server. Konfigurasi aplikasi ada di app.js.
// Mengimpor app.js juga memuat config/db.js sehingga file .env sudah terbaca di baris berikutnya.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
