import { countryList } from '../config/countries.js';

// ============================================================
// NORMALIZERS — Transforment les données des backends pays
// vers le format attendu par le frontend
// ============================================================

/**
 * Mapping des statuts de lots (Joyce → Frontend)
 */
const mapLotStatus = (statut) => {
  const mapping = {
    'conforme': 'Conforme',
    'en_alerte': 'Alerte',
    'perime': 'Périmé',
    'expedie': 'Expédié'
  };
  return mapping[statut?.toLowerCase()] || 'Conforme';
};

/**
 * Mapping des statuts d'alertes (Joyce → Frontend)
 */
const mapAlertStatus = (statut) => {
  const mapping = {
    'ouverte': 'unresolved',
    'resolue': 'resolved'
  };
  return mapping[statut?.toLowerCase()] || 'unresolved';
};

/**
 * Mapping des pays (nom → key)
 */
const mapCountryKey = (pays) => {
  const mapping = {
    'equateur': 'ecuador',
    'brésil': 'brazil',
    'bresil': 'brazil',
    'colombie': 'colombia'
  };
  return mapping[pays?.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')] || 'ecuador';
};

/**
 * Mapping du nom du pays standardisé pour l'affichage
 */
const mapCountryName = (countryKey) => {
  const country = countryList.find((c) => c.key === countryKey);
  return country?.name || 'Inconnu';
};

/**
 * Normalise un lot retourné par un backend pays vers le format frontend
 */
export const normalizeLot = (rawLot) => {
  const countryKey = mapCountryKey(rawLot.pays);
  return {
    id: rawLot.id_unique || rawLot.id,
    countryKey,
    country: mapCountryName(countryKey),
    farm: rawLot.exploitation_nom || rawLot.farm || 'N/A',
    warehouse: rawLot.entrepot_nom || rawLot.warehouse || 'N/A',
    storageDate: (rawLot.date_stockage || rawLot.storageDate || '').split('T')[0],
    status: rawLot.statut ? mapLotStatus(rawLot.statut) : (rawLot.status || 'Conforme'),
    quality: rawLot.qualite || rawLot.quality || 'N/A',
    quantityKg: Number(rawLot.quantite_kg || rawLot.quantityKg || 0)
  };
};

/**
 * Normalise une alerte retournée par un backend pays vers le format frontend
 */
const normalizeAlert = (rawAlert, countryKey = 'ecuador') => ({
  id: rawAlert.id,
  countryKey,
  country: mapCountryName(countryKey),
  type: rawAlert.type || 'qualite',
  message: rawAlert.message || '',
  level: rawAlert.niveau || rawAlert.level || 'warning',
  status: rawAlert.statut ? mapAlertStatus(rawAlert.statut) : (rawAlert.status || 'unresolved'),
  lotRef: rawAlert.lot_ref || rawAlert.lotRef,
  emailSent: rawAlert.email_envoye ?? rawAlert.emailSent ?? false,
  createdAt: rawAlert.created_at || rawAlert.createdAt,
  resolvedAt: rawAlert.resolved_at || rawAlert.resolvedAt || null
});

// ============================================================
// EXTRACT — Récupère les données du payload d'un backend
// ============================================================

const extractData = (result) => {
  const payload = result?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

// ============================================================
// AGGREGATE — Combine les données de tous les backends pays
// ============================================================

export const sortLotsFIFO = (lots) =>
  [...lots].sort((a, b) => new Date(a.storageDate) - new Date(b.storageDate));

export const aggregateLots = (results) =>
  sortLotsFIFO(
    results.flatMap((result) => extractData(result).map(normalizeLot))
  );

export const aggregateAlerts = (results) =>
  results
    .flatMap((result) => {
      const countryKey = result.countryKey;
      return extractData(result).map((alert) => normalizeAlert(alert, countryKey));
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

// ============================================================
// CALCULATE — Statistiques sur les lots
// ============================================================

export const calculateExpiredLots = (lots, now = new Date()) =>
  lots.filter((lot) => {
    const age = now - new Date(`${lot.storageDate}T00:00:00Z`);
    return lot.status === 'Périmé' || age > 365 * 24 * 60 * 60 * 1000;
  }).length;

// ============================================================
// BUILD — Construit la vue dashboard
// ============================================================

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