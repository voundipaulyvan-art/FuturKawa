import { countryList } from '../config/countries.js';
import { countries } from '../config/countries.js';
import { query } from '../config/database.js';
import { env } from '../config/env.js';
import { sortLotsFIFO } from './aggregationService.js';

const formatDate = (value) => {
  if (!value) return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
};

const mapLot = (row) => ({
  id: row.id,
  countryKey: row.country_key,
  country: row.country,
  farm: row.farm,
  warehouse: row.warehouse,
  storageDate: formatDate(row.storage_date),
  status: row.status,
  quality: row.quality,
  quantityKg: Number(row.quantity_kg)
});

const mapAlert = (row) => ({
  id: row.id,
  type: row.type,
  countryKey: row.country_key,
  country: row.country,
  lotId: row.lot_id,
  message: row.message,
  status: row.status,
  createdAt: row.created_at,
  ...(row.resolved_at && { resolvedAt: row.resolved_at })
});

const mapMeasure = (row) => ({
  timestamp: row.recorded_at,
  temperature: Number(row.temperature),
  humidity: Number(row.humidity)
});

const mapSensorMeasure = (row) => ({
  id: Number(row.id),
  nom: row.nom,
  valeur: Number(row.valeur),
  date: row.date
});

const buildSearch = (fields, value, params) => {
  if (!value?.trim()) return '';
  params.push(`%${value.trim()}%`);
  return ` AND (${fields.map((field) => `${field} ILIKE $${params.length}`).join(' OR ')})`;
};

export const getPostgresLots = async ({ country, status, search } = {}) => {
  const params = [];
  let sql = 'SELECT * FROM lots WHERE true';

  if (country) {
    params.push(country.toLowerCase());
    sql += ` AND country_key = $${params.length}`;
  }

  if (status) {
    params.push(status);
    sql += ` AND LOWER(status) = LOWER($${params.length})`;
  }

  sql += buildSearch(['id', 'country', 'farm', 'warehouse', 'quality', 'status'], search, params);
  sql += ' ORDER BY storage_date ASC, id ASC';

  const { rows } = await query(sql, params);
  return rows.map(mapLot);
};

export const getPostgresLotById = async (id) => {
  const { rows } = await query('SELECT * FROM lots WHERE LOWER(id) = LOWER($1) LIMIT 1', [id]);
  return rows[0] ? mapLot(rows[0]) : undefined;
};

export const createPostgresLot = async (lot) => {
  const { rows } = await query(
    `INSERT INTO lots (
       id, country_key, country, farm, warehouse, storage_date, status, quality, quantity_kg
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      lot.id,
      lot.countryKey,
      lot.country,
      lot.farm,
      lot.warehouse,
      lot.storageDate,
      lot.status,
      lot.quality,
      lot.quantityKg
    ]
  );
  return mapLot(rows[0]);
};

export const getPostgresMeasuresByLotId = async (id) => {
  const { rows } = await query(
    'SELECT recorded_at, temperature, humidity FROM measures WHERE LOWER(lot_id) = LOWER($1) ORDER BY recorded_at ASC',
    [id]
  );
  return rows.map(mapMeasure);
};

export const getPostgresSensorMeasures = async ({ nom, limit = 100 } = {}) => {
  const params = [];
  let sql = 'SELECT id, nom, valeur, "date" FROM mesures_capteurs WHERE true';

  if (nom) {
    params.push(nom);
    sql += ` AND nom = $${params.length}`;
  }

  params.push(Math.min(Number(limit) || 100, 500));
  sql += ` ORDER BY "date" DESC, id DESC LIMIT $${params.length}`;

  const { rows } = await query(sql, params);
  return rows.map(mapSensorMeasure);
};

const createAlertId = (lotId, type, measuredAt) =>
  `ALT-${lotId}-${type}-${new Date(measuredAt).getTime()}`.replace(/[^A-Za-z0-9-]/g, '-');

export const createPostgresSensorMeasures = async ({ lotId, temperature, humidity, measuredAt }) => {
  const timestamp = measuredAt || new Date().toISOString();
  const { rows: sensorRows } = await query(
    `INSERT INTO mesures_capteurs (nom, valeur, "date")
     VALUES
       ('dht22-t1', $1, $3),
       ('dht22-h1', $2, $3)
     RETURNING id, nom, valeur, "date"`,
    [temperature, humidity, timestamp]
  );

  let lot;
  if (lotId) {
    const existingLot = await getPostgresLotById(lotId);
    if (existingLot) {
      lot = existingLot;
      await query(
        `INSERT INTO measures (lot_id, recorded_at, temperature, humidity)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (lot_id, recorded_at)
         DO UPDATE SET temperature = EXCLUDED.temperature, humidity = EXCLUDED.humidity`,
        [lotId, timestamp, temperature, humidity]
      );

      const country = countries[lot.countryKey];
      const alertsToCreate = [];
      if (country && (temperature < country.temperatureRange.min || temperature > country.temperatureRange.max)) {
        alertsToCreate.push({
          id: createAlertId(lotId, 'temperature', timestamp),
          type: 'temperature',
          message: `Température ${temperature.toFixed(2)}°C hors plage acceptable [${country.temperatureRange.min.toFixed(1)}°C - ${country.temperatureRange.max.toFixed(1)}°C] pour le lot ${lotId}`
        });
      }
      if (country && (humidity < country.humidityRange.min || humidity > country.humidityRange.max)) {
        alertsToCreate.push({
          id: createAlertId(lotId, 'humidity', timestamp),
          type: 'humidity',
          message: `Humidité ${humidity.toFixed(2)}% hors plage acceptable [${country.humidityRange.min.toFixed(1)}% - ${country.humidityRange.max.toFixed(1)}%] pour le lot ${lotId}`
        });
      }

      for (const alert of alertsToCreate) {
        await query(
          `INSERT INTO alerts (id, type, country_key, country, lot_id, message, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, 'unresolved', $7)
           ON CONFLICT (id) DO NOTHING`,
          [alert.id, alert.type, lot.countryKey, lot.country, lotId, alert.message, timestamp]
        );
      }
    }
  }

  return {
    sensorMeasures: sensorRows.map(mapSensorMeasure),
    lotMeasure: lot ? { lotId, timestamp, temperature, humidity } : undefined
  };
};

export const getPostgresAlerts = async ({ country, type, status, search } = {}) => {
  const params = [];
  let sql = 'SELECT * FROM alerts WHERE true';

  if (country) {
    params.push(country.toLowerCase());
    sql += ` AND country_key = $${params.length}`;
  }

  if (type) {
    params.push(type.toLowerCase());
    sql += ` AND type = $${params.length}`;
  }

  if (status) {
    params.push(status.toLowerCase());
    sql += ` AND status = $${params.length}`;
  }

  sql += buildSearch(['id', 'lot_id', 'country', 'type', 'message'], search, params);
  sql += ' ORDER BY created_at DESC, id ASC';

  const { rows } = await query(sql, params);
  return rows.map(mapAlert);
};

export const resolvePostgresAlert = async (id) => {
  const { rows } = await query(
    `UPDATE alerts
     SET status = 'resolved', resolved_at = COALESCE(resolved_at, NOW())
     WHERE LOWER(id) = LOWER($1)
     RETURNING *`,
    [id]
  );
  return rows[0] ? mapAlert(rows[0]) : undefined;
};

export const getPostgresServiceStatus = async () => {
  await query('SELECT 1');
  return [
    { name: 'Backend Siège', status: 'online', url: `http://localhost:${env.port}/api` },
    { name: 'PostgreSQL', status: 'online', url: 'postgresql://postgres:5432/futurekawa' },
    ...countryList.map((country) => ({
      name: `Données ${country.name}`,
      countryKey: country.key,
      status: 'online',
      online: true,
      url: 'postgresql://postgres:5432/futurekawa'
    })),
    { name: 'Frontend Web', status: 'online', url: env.frontendUrl }
  ];
};

export const getPostgresSources = () =>
  countryList.map((country) => ({
    country: country.name,
    countryKey: country.key,
    online: true,
    source: 'postgres'
  }));

export const getPostgresDashboardData = async () => {
  const [lots, alerts, services] = await Promise.all([
    getPostgresLots(),
    getPostgresAlerts(),
    getPostgresServiceStatus()
  ]);

  return { lots: sortLotsFIFO(lots), alerts, services };
};
