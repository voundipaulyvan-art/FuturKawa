import { countryList } from '../config/countries.js';

const extractData = (result) => {
  const payload = result?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

export const sortLotsFIFO = (lots) =>
  [...lots].sort((a, b) => new Date(a.storageDate) - new Date(b.storageDate));

export const aggregateLots = (results) =>
  sortLotsFIFO(results.flatMap((result) => extractData(result)));

export const aggregateAlerts = (results) =>
  results
    .flatMap((result) => extractData(result))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const calculateExpiredLots = (lots, now = new Date()) =>
  lots.filter((lot) => {
    const age = now - new Date(`${lot.storageDate}T00:00:00Z`);
    return lot.status === 'Périmé' || age > 365 * 24 * 60 * 60 * 1000;
  }).length;

export const buildCountryStatus = (lots, alerts, services) =>
  countryList.map((country) => {
    const countryLots = lots.filter((lot) => lot.countryKey === country.key);
    const activeAlerts = alerts.filter(
      (alert) => alert.countryKey === country.key && alert.status === 'unresolved'
    );
    const service = services.find((item) => item.countryKey === country.key);
    const online = service ? service.online ?? service.status === 'online' : false;
    return {
      country: country.name,
      countryKey: country.key,
      status: !online ? 'Hors ligne' : activeAlerts.length ? 'Alerte' : 'Conforme',
      lots: countryLots.length,
      alerts: activeAlerts.length,
      online
    };
  });

export const buildDashboard = (lots, alerts, services) => {
  const activeAlerts = alerts.filter((alert) => alert.status === 'unresolved');
  const countryStatus = buildCountryStatus(lots, alerts, services);
  return {
    totalLots: lots.length,
    activeAlerts: activeAlerts.length,
    connectedCountries: countryStatus.filter((country) => country.online).length,
    expiredLots: calculateExpiredLots(lots),
    countryStatus,
    recentAlerts: [...alerts]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5),
    lastUpdated: new Date().toISOString()
  };
};
