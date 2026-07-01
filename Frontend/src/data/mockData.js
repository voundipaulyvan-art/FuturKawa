const DAY_IN_MS = 24 * 60 * 60 * 1000;
const today = new Date('2026-06-13T10:00:00');

export const countries = ['Brésil', 'Équateur', 'Colombie'];

export const countryThresholds = {
  Bresil: { label: 'Brésil', idealTemp: 29, idealHumidity: 55, tempTolerance: 3, humidityTolerance: 2 },
  Equateur: { label: 'Équateur', idealTemp: 31, idealHumidity: 60, tempTolerance: 3, humidityTolerance: 2 },
  Colombie: { label: 'Colombie', idealTemp: 26, idealHumidity: 80, tempTolerance: 3, humidityTolerance: 2 }
};

export const countryKeyByLabel = {
  Brésil: 'Bresil',
  Équateur: 'Equateur',
  Colombie: 'Colombie'
};

export const lots = [
  {
    id: 'FK-CO-002',
    country: 'Colombie',
    farm: 'Sierra Nevada',
    warehouse: 'Entrepôt Medellin',
    storageDate: '2025-04-12',
    quantityKg: 2800,
    status: 'Périmé',
    quality: 'Supremo'
  },
  {
    id: 'FK-BR-003',
    country: 'Brésil',
    farm: 'Fazenda Aurora',
    warehouse: 'Entrepôt Minas',
    storageDate: '2026-01-12',
    quantityKg: 3200,
    status: 'Alerte',
    quality: 'Robusta'
  },
  {
    id: 'FK-EC-001',
    country: 'Équateur',
    farm: 'Hacienda Loja',
    warehouse: 'Entrepôt Quito',
    storageDate: '2026-02-21',
    quantityKg: 1900,
    status: 'Alerte',
    quality: 'Arabica SHB'
  },
  {
    id: 'FK-BR-001',
    country: 'Brésil',
    farm: 'Fazenda Aurora',
    warehouse: 'Entrepôt Sao Paulo',
    storageDate: '2026-03-28',
    quantityKg: 2500,
    status: 'Alerte',
    quality: 'Arabica AA'
  },
  {
    id: 'FK-BR-111',
    country: 'Brésil',
    farm: 'Paris',
    warehouse: 'Paris',
    storageDate: '2026-06-12',
    quantityKg: 2000,
    status: 'Conforme',
    quality: 'nescafe'
  },
  {
    id: 'FK-EC-011',
    country: 'Équateur',
    farm: 'Los Cedros',
    warehouse: 'Entrepôt Guayaquil',
    storageDate: '2026-04-02',
    quantityKg: 4100,
    status: 'Expédié',
    quality: 'Arabica Typica'
  }
];

export const measuresByLot = {
  'FK-CO-002': [
    { date: '08/06', temperature: 28, humidity: 82 },
    { date: '09/06', temperature: 31, humidity: 84 },
    { date: '10/06', temperature: 34, humidity: 90 },
    { date: '11/06', temperature: 42, humidity: 96 },
    { date: '12/06', temperature: 50, humidity: 100 }
  ],
  'FK-BR-003': [
    { date: '08/06', temperature: 29, humidity: 55 },
    { date: '09/06', temperature: 30, humidity: 56 },
    { date: '10/06', temperature: 33, humidity: 57 },
    { date: '11/06', temperature: 34, humidity: 58 },
    { date: '12/06', temperature: 33.8, humidity: 55 }
  ],
  'FK-EC-001': [
    { date: '08/06', temperature: 31, humidity: 60 },
    { date: '09/06', temperature: 32, humidity: 61 },
    { date: '10/06', temperature: 33, humidity: 64.7 },
    { date: '11/06', temperature: 32, humidity: 63 },
    { date: '12/06', temperature: 31, humidity: 64.7 }
  ],
  'FK-BR-001': [
    { date: '08/06', temperature: 29, humidity: 55 },
    { date: '09/06', temperature: 28, humidity: 55 },
    { date: '10/06', temperature: 27, humidity: 54 },
    { date: '11/06', temperature: 26, humidity: 55 },
    { date: '12/06', temperature: 25.2, humidity: 55 }
  ],
  'FK-BR-111': [
    { date: '08/06', temperature: 29, humidity: 55 },
    { date: '09/06', temperature: 29.4, humidity: 55.2 },
    { date: '10/06', temperature: 29.1, humidity: 54.9 },
    { date: '11/06', temperature: 29.3, humidity: 55.1 },
    { date: '12/06', temperature: 29, humidity: 55 }
  ],
  'FK-EC-011': [
    { date: '08/06', temperature: 30, humidity: 60 },
    { date: '09/06', temperature: 31, humidity: 60 },
    { date: '10/06', temperature: 31, humidity: 61 },
    { date: '11/06', temperature: 32, humidity: 60 },
    { date: '12/06', temperature: 31, humidity: 60 }
  ]
};

export const alerts = [
  {
    id: 1,
    type: 'température',
    country: 'Colombie',
    lotId: 'FK-CO-002',
    message: 'Température 50.00°C hors plage acceptable [23.0C - 29.0C] pour le lot FK-CO-002',
    date: '12/06/2026 10:09',
    status: 'Non résolue'
  },
  {
    id: 2,
    type: 'humidité',
    country: 'Colombie',
    lotId: 'FK-CO-002',
    message: 'Humidité 100.00% hors plage acceptable [78.0% - 82.0%] pour le lot FK-CO-002',
    date: '12/06/2026 10:09',
    status: 'Non résolue'
  },
  {
    id: 3,
    type: 'humidité',
    country: 'Équateur',
    lotId: 'FK-EC-001',
    message: 'Humidité 64.70% hors plage acceptable [58.0% - 62.0%] pour le lot FK-EC-001',
    date: '12/06/2026 10:04',
    status: 'Non résolue'
  },
  {
    id: 4,
    type: 'température',
    country: 'Brésil',
    lotId: 'FK-BR-001',
    message: 'Température 25.20°C hors plage acceptable [26.0C - 32.0C] pour le lot FK-BR-001',
    date: '12/06/2026 10:03',
    status: 'Non résolue'
  }
];

export const sensors = [
  {
    id: 'SIM-BR-01',
    country: 'Brésil',
    warehouse: 'Entrepôt Sao Paulo',
    temperature: 33.8,
    humidity: 55,
    measuredAt: '2026-06-13 09:45',
    state: 'Connecté'
  },
  {
    id: 'SIM-EC-01',
    country: 'Équateur',
    warehouse: 'Entrepôt Quito',
    temperature: 31.1,
    humidity: 64.7,
    measuredAt: '2026-06-13 09:43',
    state: 'Connecté'
  },
  {
    id: 'SIM-CO-01',
    country: 'Colombie',
    warehouse: 'Entrepôt Medellin',
    temperature: 50,
    humidity: 100,
    measuredAt: '2026-06-13 09:35',
    state: 'Connecté'
  }
];

export const emailConfig = {
  smtpServer: 'smtp.futurekawa.com',
  port: '587 (TLS)',
  recipients: {
    Brésil: 'alerts@fazenda-aurora.br',
    Équateur: 'alerts@hacienda-loja.ec',
    Colombie: 'alerts@finca-huila.co'
  },
  frequency: 'Toutes les 5 minutes'
};

export const serviceStatus = [
  { name: 'Backend Siège (API)', status: 'En ligne' },
  { name: 'Backend Brésil', status: 'En ligne' },
  { name: 'Backend Équateur', status: 'En ligne' },
  { name: 'Backend Colombie', status: 'En ligne' },
  { name: 'MQTT Brésil', status: 'En ligne' },
  { name: 'MQTT Équateur', status: 'En ligne' },
  { name: 'MQTT Colombie', status: 'En ligne' },
  { name: 'Frontend Web', status: 'En ligne' }
];

export const getDaysInStorage = (storageDate) => {
  return Math.floor((today - new Date(`${storageDate}T00:00:00`)) / DAY_IN_MS);
};

export const getComputedLotStatus = (storageDate) => {
  return getDaysInStorage(storageDate) > 365 ? 'Périmé' : 'Conforme';
};

export const sortLotsFifo = (items) => {
  return [...items].sort((a, b) => new Date(a.storageDate) - new Date(b.storageDate));
};

export const getThresholdRange = (threshold) => {
  return {
    tempMin: threshold.idealTemp - threshold.tempTolerance,
    tempMax: threshold.idealTemp + threshold.tempTolerance,
    humidityMin: threshold.idealHumidity - threshold.humidityTolerance,
    humidityMax: threshold.idealHumidity + threshold.humidityTolerance
  };
};

export const getDashboardData = () => {
  const activeAlerts = alerts.filter((alert) => alert.status === 'Non résolue').length;
  const expiredLots = lots.filter((lot) => getDaysInStorage(lot.storageDate) > 365 || lot.status === 'Périmé').length;
  const connectedCountries = new Set(sensors.filter((sensor) => sensor.state === 'Connecté').map((sensor) => sensor.country)).size;

  return {
    totals: {
      lots: lots.length,
      activeAlerts,
      connectedCountries,
      expiredLots
    },
    lots: sortLotsFifo(lots).slice(0, 5),
    alerts: alerts.slice(0, 4),
    countryStatus: countries.map((country) => {
      const countrySensors = sensors.filter((sensor) => sensor.country === country);
      const connected = countrySensors.filter((sensor) => sensor.state === 'Connecté').length;
      const countryLots = lots.filter((lot) => lot.country === country);
      return {
        country,
        connected,
        totalSensors: countrySensors.length,
        lots: countryLots.length,
        status: connected === countrySensors.length ? 'Connecté' : 'Attention'
      };
    })
  };
};
