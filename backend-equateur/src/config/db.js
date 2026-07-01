// src/config/db.js
const dotenv = require('dotenv');
const path   = require('path');

// Charger le bon .env selon l'environnement
if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.test'), override: true });
} else {
  dotenv.config({ override: true });
}

const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'futurekawa_equateur',
  user:     process.env.DB_USER     || 'futurekawa',
  password: process.env.DB_PASSWORD || 'futurekawa_password',
});

pool.on('connect', () => {
  console.log(`[DB] Connecté à PostgreSQL - host: ${process.env.DB_HOST}`);
});

pool.on('error', (err) => {
  console.error('[DB] Erreur PostgreSQL :', err.message);
});

module.exports = pool;