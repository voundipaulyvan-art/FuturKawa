export const typeLabels = {
  temperature: 'température',
  humidity: 'humidité',
  expiration: 'péremption',
  qualite: 'température',
  peremption: 'péremption'
};

export const statusLabels = {
  unresolved: 'Non résolue',
  resolved: 'Résolue',
  online: 'En ligne',
  offline: 'Déconnecté'
};

export const countryKeyByApiKey = {
  brazil: 'Bresil',
  ecuador: 'Equateur',
  colombia: 'Colombie'
};

export const mapAlert = (alert) => ({
  ...alert,
  type: typeLabels[alert.type] ?? alert.type,
  status: statusLabels[alert.status] ?? alert.status,
  date: alert.createdAt ? new Date(alert.createdAt).toLocaleString('fr-FR') : alert.date
});

export const mapCountryStatus = (country) => ({
  country: country.country,
  lots: country.lots,
  connected: country.online ? 1 : 0,
  totalSensors: 1,
  status: country.online === false ? 'Déconnecté' : country.alerts > 0 ? 'Attention' : 'Connecté'
});

export const mapDashboard = (dashboard) => ({
  totals: {
    lots: dashboard.totalLots,
    activeAlerts: dashboard.activeAlerts,
    connectedCountries: dashboard.connectedCountries,
    expiredLots: dashboard.expiredLots
  },
  lots: dashboard.countryStatus ? [] : [],
  alerts: (dashboard.recentAlerts ?? []).map(mapAlert),
  countryStatus: (dashboard.countryStatus ?? []).map(mapCountryStatus)
});

export const mapThresholds = (countries) =>
  Object.fromEntries(
    countries.map((country) => [
      countryKeyByApiKey[country.key] ?? country.key,
      {
        label: country.name,
        idealTemp: country.idealTemperature,
        idealHumidity: country.idealHumidity,
        tempTolerance: country.temperatureTolerance,
        humidityTolerance: country.humidityTolerance
      }
    ])
  );

export const mapServices = (services) =>
  services.map((service) => ({
    ...service,
    status: statusLabels[service.status] ?? service.status
  }));

