// Koneksi PostgreSQL. Pool dibuat sekali (module di-cache oleh Node).
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

pool.on('error', (err) => {
  console.error('Pool PostgreSQL error:', err);
});

module.exports = pool;
