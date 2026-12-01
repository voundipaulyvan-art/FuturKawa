// ============================================================
// MODE DÉMO — API simulée dans le navigateur
// ------------------------------------------------------------
// Activé au build avec VITE_DEMO_MODE=true (version publique en ligne).
// Reproduit les réponses du backend siège (mode mock) et des backends
// pays (/api/mesures) pour que l'interface fonctionne sans serveur.
// Les capteurs IoT sont simulés : de nouvelles mesures arrivent en continu
// et une mesure hors seuil déclenche une alerte, comme en production.
// Les modifications (création, édition, suppression, résolution) restent
// en mémoire et sont réinitialisées au rechargement de la page.
// ============================================================

// Date de référence alignée sur src/data/mockData.js (calcul FIFO / péremption).
const REFERENCE_DATE = new Date('2026-06-13T10:00:00Z');
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const SENSOR_INTERVAL_MS = 10_000;
const ALERT_COOLDOWN_MS = 60_000;
const MAX_SIMULATED_ALERTS = 6;

const COUNTRIES = [
  { key: 'brazil', name: 'Brésil', port: '3001', idealTemperature: 29, idealHumidity: 55, warehouse: 'Entrepôt Sao Paulo', lotId: 'FK-BR-001', drift: 0.05 },
  { key: 'ecuador', name: 'Équateur', port: '3002', idealTemperature: 31, idealHumidity: 60, warehouse: 'Entrepôt Quito', lotId: 'FK-EC-001', drift: 0.08 },
  { key: 'colombia', name: 'Colombie', port: '3003', idealTemperature: 26, idealHumidity: 80, warehouse: 'Entrepôt Medellin', lotId: 'FK-CO-014', drift: 0.15 }
].map((country) => ({
  ...country,
  temperatureTolerance: 3,
  humidityTolerance: 2,
  temperatureRange: { min: country.idealTemperature - 3, max: country.idealTemperature + 3 },
  humidityRange: { min: country.idealHumidity - 2, max: country.idealHumidity + 2 }
}));

const countryByKey = Object.fromEntries(COUNTRIES.map((country) => [country.key, country]));
const countryByName = Object.fromEntries(COUNTRIES.map((country) => [country.name.toLocaleLowerCase('fr'), country]));
const countryByPort = Object.fromEntries(COUNTRIES.map((country) => [country.port, country]));

const lot = (id, countryKey, farm, warehouse, storageDate, status, quality, quantityKg) => ({
  id, countryKey, country: countryByKey[countryKey].name, farm, warehouse, storageDate, status, quality, quantityKg
});

const state = {
  lots: [
    lot('FK-CO-002', 'colombia', 'Sierra Nevada', 'Entrepôt Medellin', '2025-04-12', 'Périmé', 'Supremo', 2800),
    lot('FK-BR-003', 'brazil', 'Fazenda Aurora', 'Entrepôt Minas', '2026-01-12', 'Alerte', 'Robusta', 3200),
    lot('FK-EC-001', 'ecuador', 'Hacienda Loja', 'Entrepôt Quito', '2026-02-21', 'Alerte', 'Arabica SHB', 1900),
    lot('FK-BR-001', 'brazil', 'Fazenda Aurora', 'Entrepôt Sao Paulo', '2026-03-28', 'Alerte', 'Arabica AA', 2500),
    lot('FK-EC-011', 'ecuador', 'Los Cedros', 'Entrepôt Guayaquil', '2026-04-02', 'Expédié', 'Arabica Typica', 4100),
    lot('FK-CO-014', 'colombia', 'Finca El Paraíso', 'Entrepôt Medellin', '2026-05-18', 'Conforme', 'Caturra', 3600),
    lot('FK-CO-021', 'colombia', 'Finca La Esperanza', 'Entrepôt Bogotá', '2026-06-02', 'Conforme', 'Castillo', 2400),
    lot('FK-BR-111', 'brazil', 'Fazenda Santa Inês', 'Entrepôt Santos', '2026-06-12', 'Conforme', 'Bourbon Amarelo', 2000)
  ],
  alerts: [
    { id: 'ALT-BR-001', type: 'temperature', countryKey: 'brazil', lotId: 'FK-BR-001', message: 'Température 25.20°C hors plage acceptable [26.0°C - 32.0°C] pour le lot FK-BR-001', status: 'unresolved', createdAt: '2026-06-12T10:03:00Z' },
    { id: 'ALT-EC-001', type: 'humidity', countryKey: 'ecuador', lotId: 'FK-EC-001', message: 'Humidité 64.70% hors plage acceptable [58.0% - 62.0%] pour le lot FK-EC-001', status: 'unresolved', createdAt: '2026-06-12T10:04:00Z' },
    { id: 'ALT-CO-001', type: 'temperature', countryKey: 'colombia', lotId: 'FK-CO-002', message: 'Température 50.00°C hors plage acceptable [23.0°C - 29.0°C] pour le lot FK-CO-002', status: 'unresolved', createdAt: '2026-06-12T10:09:00Z' },
    { id: 'ALT-CO-002', type: 'expiration', countryKey: 'colombia', lotId: 'FK-CO-002', message: 'Le lot FK-CO-002 dépasse 365 jours de stockage', status: 'unresolved', createdAt: '2026-06-12T10:10:00Z' },
    { id: 'ALT-BR-002', type: 'humidity', countryKey: 'brazil', lotId: 'FK-BR-003', message: 'Humidité 58.40% hors plage acceptable [53.0% - 57.0%] pour le lot FK-BR-003', status: 'resolved', createdAt: '2026-06-10T15:22:00Z', resolvedAt: '2026-06-10T16:05:00Z' }
  ].map((alert) => ({ ...alert, country: countryByKey[alert.countryKey].name })),
  lotMeasures: {},
  sensorReadings: Object.fromEntries(COUNTRIES.map((country) => [country.key, []])),
  lastSensorTick: 0,
  nextReadingId: 1040,
  lastAlertAt: {},
  simulatedAlerts: 0
};

// ---------- Mesures historiques par lot (graphiques "Détail du lot") ----------

const lotSeries = {
  'FK-CO-002': [[28, 82], [31, 84], [34, 90], [42, 96], [50, 100]],
  'FK-BR-003': [[29, 55], [30, 56], [33, 57], [34, 58], [33.8, 55]],
  'FK-EC-001': [[31, 60], [32, 61], [33, 64.7], [32, 63], [31, 64.7]],
  'FK-BR-001': [[29, 55], [28, 55], [27, 54], [26, 55], [25.2, 55]],
  'FK-EC-011': [[30, 60], [31, 60], [31, 61], [32, 60], [31, 60]],
  'FK-CO-014': [[25.6, 79.4], [26.1, 80.2], [26.4, 80.9], [25.9, 79.8], [26.2, 80.4]],
  'FK-CO-021': [[26.3, 80.6], [25.8, 79.9], [26, 80.3], [26.5, 81.1], [26.1, 80.2]],
  'FK-BR-111': [[29, 55], [29.4, 55.2], [29.1, 54.9], [29.3, 55.1], [29, 55]]
};

const buildLotSeries = (points) =>
  points.map(([temperature, humidity], index) => ({
    timestamp: `2026-06-${String(8 + index).padStart(2, '0')}T10:00:00Z`,
    temperature,
    humidity
  }));

Object.entries(lotSeries).forEach(([lotId, points]) => {
  state.lotMeasures[lotId] = buildLotSeries(points);
});

const generateLotSeries = (country) =>
  buildLotSeries(
    Array.from({ length: 5 }, () => [
      round(country.idealTemperature + randomBetween(-1, 1)),
      round(country.idealHumidity + randomBetween(-0.8, 0.8))
    ])
  );

// ---------- Simulation des capteurs IoT (page "Capteurs") ----------

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function round(value) {
  return Math.round(value * 10) / 10;
}

const generateReading = (country, date) => {
  const excursion = Math.random() < country.drift;
  const temperatureOffset = excursion && Math.random() < 0.5 ? randomBetween(3.3, 5) * (Math.random() < 0.5 ? -1 : 1) : randomBetween(-1.8, 1.8);
  const humidityOffset = excursion && temperatureOffset < 3 && temperatureOffset > -3 ? randomBetween(2.3, 4) * (Math.random() < 0.5 ? -1 : 1) : randomBetween(-1.2, 1.2);

  return {
    id: state.nextReadingId++,
    entrepot_nom: country.warehouse,
    lot_id: country.lotId,
    temperature: round(country.idealTemperature + temperatureOffset),
    humidite: round(country.idealHumidity + humidityOffset),
    date_mesure: date.toISOString()
  };
};

const raiseAlertIfNeeded = (country, reading) => {
  if (state.simulatedAlerts >= MAX_SIMULATED_ALERTS) return;
  const checks = [
    { type: 'temperature', value: reading.temperature, range: country.temperatureRange, label: 'Température', unit: '°C' },
    { type: 'humidity', value: reading.humidite, range: country.humidityRange, label: 'Humidité', unit: '%' }
  ];

  for (const check of checks) {
    if (check.value >= check.range.min && check.value <= check.range.max) continue;
    const cooldownKey = `${country.key}-${check.type}`;
    const now = Date.now();
    if (now - (state.lastAlertAt[cooldownKey] ?? 0) < ALERT_COOLDOWN_MS) continue;

    state.lastAlertAt[cooldownKey] = now;
    state.simulatedAlerts += 1;
    state.alerts.unshift({
      id: `ALT-SIM-${reading.id}-${check.type}`,
      type: check.type,
      countryKey: country.key,
      country: country.name,
      lotId: country.lotId,
      message: `${check.label} ${check.value.toFixed(2)}${check.unit} hors plage acceptable [${check.range.min.toFixed(1)}${check.unit} - ${check.range.max.toFixed(1)}${check.unit}] pour le lot ${country.lotId}`,
      status: 'unresolved',
      createdAt: new Date(reading.date_mesure).toISOString()
    });
    return;
  }
};

const seedSensorHistory = () => {
  const now = Date.now();
  COUNTRIES.forEach((country) => {
    const history = [];
    for (let index = 11; index >= 0; index -= 1) {
      const reading = generateReading({ ...country, drift: 0 }, new Date(now - (index + 1) * 5 * 60 * 1000));
      history.unshift(reading);
    }
    state.sensorReadings[country.key] = history;
  });
  state.lastSensorTick = now;
};

const tickSensors = () => {
  const now = Date.now();
  if (now - state.lastSensorTick < SENSOR_INTERVAL_MS) return;
  state.lastSensorTick = now;

  COUNTRIES.forEach((country) => {
    const reading = generateReading(country, new Date(now));
    state.sensorReadings[country.key] = [reading, ...state.sensorReadings[country.key]].slice(0, 30);
    raiseAlertIfNeeded(country, reading);
  });
};

seedSensorHistory();

// ---------- Logique métier (reprise du backend siège) ----------

const sortLotsFIFO = (lots) => [...lots].sort((a, b) => new Date(a.storageDate) - new Date(b.storageDate));

const isExpired = (lotItem) =>
  lotItem.status === 'Périmé' || REFERENCE_DATE - new Date(`${lotItem.storageDate}T00:00:00Z`) > 365 * DAY_IN_MS;

const includesSearch = (values, search) => {
  const normalizedSearch = search?.trim().toLocaleLowerCase('fr');
  if (!normalizedSearch) return true;
  return values.some((value) => String(value ?? '').toLocaleLowerCase('fr').includes(normalizedSearch));
};

const filterLots = ({ country, status, search } = {}) =>
  sortLotsFIFO(
    state.lots.filter((item) => {
      if (country && item.countryKey !== country.toLowerCase()) return false;
      if (status && item.status.toLocaleLowerCase('fr') !== status.toLocaleLowerCase('fr')) return false;
      return includesSearch([item.id, item.country, item.farm, item.warehouse, item.quality, item.status], search);
    })
  );

const filterAlerts = ({ country, type, status, search } = {}) =>
  [...state.alerts]
    .filter((alert) => {
      if (country && alert.countryKey !== country.toLowerCase()) return false;
      if (type && alert.type !== type.toLowerCase()) return false;
      if (status && alert.status !== status.toLowerCase()) return false;
      return includesSearch([alert.id, alert.lotId, alert.country, alert.type, alert.message], search);
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

const findLot = (id) => state.lots.find((item) => item.id.toLowerCase() === String(id).toLowerCase());

const services = () => [
  { name: 'Backend Siège', status: 'online', url: 'Démo en ligne (API simulée)' },
  ...COUNTRIES.map((country) => ({ name: `Backend ${country.name}`, countryKey: country.key, status: 'online', url: 'Démo en ligne (API simulée)' })),
  ...COUNTRIES.map((country) => ({ name: `MQTT ${country.name}`, status: 'online', url: 'Capteur simulé' })),
  { name: 'Frontend Web', status: 'online', url: 'GitHub Pages' }
];

const buildDashboard = () => {
  const alerts = filterAlerts();
  const activeAlerts = alerts.filter((alert) => alert.status === 'unresolved');
  const countryStatus = COUNTRIES.map((country) => {
    const countryAlerts = activeAlerts.filter((alert) => alert.countryKey === country.key);
    return {
      country: country.name,
      countryKey: country.key,
      status: countryAlerts.length ? 'Alerte' : 'Conforme',
      lots: state.lots.filter((item) => item.countryKey === country.key).length,
      alerts: countryAlerts.length,
      online: true
    };
  });

  return {
    totalLots: state.lots.length,
    activeAlerts: activeAlerts.length,
    connectedCountries: countryStatus.filter((country) => country.online).length,
    expiredLots: state.lots.filter(isExpired).length,
    countryStatus,
    recentAlerts: alerts.slice(0, 5),
    lastUpdated: new Date().toISOString()
  };
};

const allowedStatuses = ['conforme', 'alerte', 'périmé', 'expédié'];

const createLot = (body = {}) => {
  const country = body.countryKey
    ? countryByKey[String(body.countryKey).toLowerCase()]
    : countryByName[String(body.country ?? '').toLocaleLowerCase('fr')];
  const storageDate = String(body.storageDate ?? '').slice(0, 10);
  const newLot = {
    id: String(body.id ?? '').trim().toUpperCase(),
    countryKey: country?.key,
    country: country?.name,
    farm: String(body.farm ?? '').trim(),
    warehouse: String(body.warehouse ?? '').trim(),
    storageDate,
    status: body.status ? String(body.status).trim() : 'Conforme',
    quality: String(body.quality ?? '').trim(),
    quantityKg: Number(body.quantityKg)
  };

  if (!newLot.id) throw httpError(400, 'Le champ id est obligatoire');
  if (!country) throw httpError(400, 'Le pays est invalide');
  if (!newLot.farm) throw httpError(400, 'Le champ farm est obligatoire');
  if (!newLot.warehouse) throw httpError(400, 'Le champ warehouse est obligatoire');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(storageDate)) throw httpError(400, 'Le champ storageDate doit être une date valide au format YYYY-MM-DD');
  if (!newLot.quality) throw httpError(400, 'Le champ quality est obligatoire');
  if (!Number.isFinite(newLot.quantityKg) || newLot.quantityKg <= 0) throw httpError(400, 'Le champ quantityKg doit être un nombre positif');
  if (!allowedStatuses.includes(newLot.status.toLocaleLowerCase('fr'))) throw httpError(400, 'Le statut est invalide');
  if (findLot(newLot.id)) throw httpError(409, 'Un lot avec cet id existe deja');

  if (!body.status && isExpired({ ...newLot, status: '' })) newLot.status = 'Périmé';
  state.lots.push(newLot);
  state.lotMeasures[newLot.id] = generateLotSeries(country);
  return newLot;
};

const updateLot = (id, body = {}) => {
  const existing = findLot(id);
  if (!existing) throw httpError(404, 'Lot non trouvé');
  const quantityKg = body.quantityKg === undefined ? existing.quantityKg : Number(body.quantityKg);
  if (!Number.isFinite(quantityKg) || quantityKg < 0) throw httpError(400, 'Le champ quantityKg doit être un nombre positif');

  Object.assign(existing, {
    farm: body.farm?.trim() || existing.farm,
    warehouse: body.warehouse?.trim() || existing.warehouse,
    storageDate: body.storageDate || existing.storageDate,
    quality: body.quality?.trim() || existing.quality,
    quantityKg
  });
  return { ...existing };
};

const deleteLot = (id) => {
  const existing = findLot(id);
  if (!existing) throw httpError(404, 'Lot non trouvé');
  state.lots = state.lots.filter((item) => item !== existing);
};

const resolveAlert = (id) => {
  const alert = state.alerts.find((item) => item.id === id);
  if (!alert) throw httpError(404, 'Alerte non trouvée');
  alert.status = 'resolved';
  alert.resolvedAt = new Date().toISOString();
  return { ...alert };
};

// ---------- Routage façon Express ----------

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
};

const route = (method, path, params, body) => {
  tickSensors();

  // Backends pays : GET http://localhost:300X/api/mesures (page Capteurs)
  const countryMeasures = path.match(/^https?:\/\/[^/]+:(\d{4})\/api\/mesures\/?$/);
  if (countryMeasures && method === 'get') {
    const country = countryByPort[countryMeasures[1]];
    if (!country) throw httpError(404, 'Backend pays inconnu');
    return { status: 200, data: { success: true, data: state.sensorReadings[country.key] } };
  }

  const apiPath = path.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '').replace(/\/+$/, '') || '/';
  const segments = apiPath.split('/').filter(Boolean).map(decodeURIComponent);
  const [resource, id, action] = segments;

  switch (`${method} ${resource ?? ''}`) {
    case 'get health':
      return { status: 200, data: { status: 'ok', service: 'backend-siege (démo)', timestamp: new Date().toISOString() } };
    case 'get dashboard':
      return { status: 200, data: buildDashboard() };
    case 'get lots': {
      if (id && action === 'measures') {
        if (!findLot(id)) throw httpError(404, 'Lot non trouvé');
        return { status: 200, data: { lotId: id, data: state.lotMeasures[findLot(id).id] ?? [] } };
      }
      if (id) {
        const found = findLot(id);
        if (!found) throw httpError(404, 'Lot non trouvé');
        return { status: 200, data: { ...found } };
      }
      const lots = filterLots(params);
      return {
        status: 200,
        data: {
          total: lots.length,
          data: lots.map((item) => ({ ...item })),
          sources: COUNTRIES.map((country) => ({ country: country.name, countryKey: country.key, online: true }))
        }
      };
    }
    case 'post lots':
      return { status: 201, data: { message: 'Lot cree avec succes', data: { ...createLot(body) } } };
    case 'patch lots':
      return { status: 200, data: { message: 'Lot modifié avec succès', data: updateLot(id, body) } };
    case 'delete lots':
      deleteLot(id);
      return { status: 200, data: { message: 'Lot supprimé avec succès' } };
    case 'get alerts': {
      const alerts = filterAlerts(params).map((alert) => ({ ...alert }));
      return { status: 200, data: { total: alerts.length, data: alerts } };
    }
    case 'patch alerts':
      if (action !== 'resolve') break;
      return { status: 200, data: { message: 'Alerte résolue avec succès', alert: resolveAlert(id) } };
    case 'get services':
      return { status: 200, data: { services: services() } };
    case 'get settings':
      if (id === 'thresholds') return { status: 200, data: { data: COUNTRIES.map((country) => ({ ...country })) } };
      if (id === 'email') {
        return {
          status: 200,
          data: {
            smtpServer: 'smtp.futurekawa.com',
            port: 587,
            tls: true,
            recipients: { brazil: 'alerts@fazenda-aurora.br', ecuador: 'alerts@hacienda-loja.ec', colombia: 'alerts@finca-huila.co' },
            frequency: 'Toutes les 5 minutes'
          }
        };
      }
      break;
    case 'get notifications':
      return { status: 200, data: { data: filterAlerts({ status: 'unresolved' }) } };
    default:
      break;
  }

  throw httpError(404, `Route ${method.toUpperCase()} ${apiPath} indisponible en mode démo`);
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Adaptateur axios : intercepte toutes les requêtes et répond depuis la simulation.
 */
export async function demoAdapter(config) {
  await wait(120 + Math.random() * 180);
  const method = (config.method || 'get').toLowerCase();
  const url = /^https?:\/\//.test(config.url) ? config.url : `${config.baseURL || ''}/${config.url || ''}`.replace(/([^:])\/{2,}/g, '$1/');

  try {
    const { status, data } = route(method, url, config.params || {}, parseBody(config.data));
    return { data, status, statusText: 'OK', headers: { 'content-type': 'application/json' }, config, request: {} };
  } catch (error) {
    const status = error.status || 500;
    const failure = new Error(`Request failed with status code ${status}`);
    failure.config = config;
    failure.response = { data: { message: error.message }, status, statusText: 'Error', headers: {}, config };
    throw failure;
  }
}
