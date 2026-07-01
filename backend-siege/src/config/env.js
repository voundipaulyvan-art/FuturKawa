import dotenv from 'dotenv';

dotenv.config();

const toBoolean = (value, fallback) => {
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
};

const toPositiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const dataSource = (process.env.DATA_SOURCE || (toBoolean(process.env.USE_MOCK, true) ? 'mock' : 'countries'))
  .toLowerCase();

export const env = Object.freeze({
  port: toPositiveInteger(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  dataSource,
  useMock: dataSource === 'mock',
  databaseUrl: process.env.DATABASE_URL || 'postgres://futurekawa:futurekawa@localhost:5432/futurekawa',
  databaseSsl: toBoolean(process.env.DATABASE_SSL, false),
  requestTimeout: toPositiveInteger(process.env.REQUEST_TIMEOUT, 5000),
  countryUrls: {
    brazil: process.env.BRAZIL_API_URL || 'http://localhost:3001/api',
    ecuador: process.env.ECUADOR_API_URL || 'http://localhost:3002/api',
    colombia: process.env.COLOMBIA_API_URL || 'http://localhost:3003/api'
  }
});
