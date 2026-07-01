import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let pool;

export const getPool = () => {
  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000
    });
  }

  return pool;
};

export const query = (text, params) => getPool().query(text, params);

export const closeDatabasePool = async () => {
  if (!pool) return;
  await pool.end();
  pool = undefined;
};

