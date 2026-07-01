import { countryList } from '../config/countries.js';

export const mockCountries = countryList;

export const mockLots = [
  { id: 'FK-CO-002', countryKey: 'colombia', country: 'Colombie', farm: 'Sierra Nevada', warehouse: 'Entrepôt Medellin', storageDate: '2025-04-12', status: 'Périmé', quality: 'Supremo', quantityKg: 2800 },
  { id: 'FK-BR-003', countryKey: 'brazil', country: 'Brésil', farm: 'Fazenda Aurora', warehouse: 'Entrepôt Minas', storageDate: '2026-01-12', status: 'Alerte', quality: 'Robusta', quantityKg: 3200 },
  { id: 'FK-EC-001', countryKey: 'ecuador', country: 'Équateur', farm: 'Hacienda Loja', warehouse: 'Entrepôt Quito', storageDate: '2026-02-21', status: 'Alerte', quality: 'Arabica SHB', quantityKg: 1900 },
  { id: 'FK-BR-001', countryKey: 'brazil', country: 'Brésil', farm: 'Fazenda Aurora', warehouse: 'Entrepôt Sao Paulo', storageDate: '2026-03-28', status: 'Conforme', quality: 'Arabica AA', quantityKg: 2500 },
  { id: 'FK-BR-111', countryKey: 'brazil', country: 'Brésil', farm: 'Paris', warehouse: 'Paris', storageDate: '2026-06-12', status: 'Conforme', quality: 'nescafe', quantityKg: 2000 }
];

export const mockAlerts = [
  { id: 'ALT-BR-001', type: 'temperature', countryKey: 'brazil', country: 'Brésil', lotId: 'FK-BR-001', message: 'Température 25.20°C hors plage acceptable [26.0°C - 32.0°C] pour le lot FK-BR-001', status: 'unresolved', createdAt: '2026-06-12T10:03:00Z' },
  { id: 'ALT-EC-001', type: 'humidity', countryKey: 'ecuador', country: 'Équateur', lotId: 'FK-EC-001', message: 'Humidité 64.70% hors plage acceptable [58.0% - 62.0%] pour le lot FK-EC-001', status: 'unresolved', createdAt: '2026-06-12T10:04:00Z' },
  { id: 'ALT-CO-001', type: 'temperature', countryKey: 'colombia', country: 'Colombie', lotId: 'FK-CO-002', message: 'Température 50.00°C hors plage acceptable [23.0°C - 29.0°C] pour le lot FK-CO-002', status: 'unresolved', createdAt: '2026-06-12T10:09:00Z' },
  { id: 'ALT-CO-002', type: 'expiration', countryKey: 'colombia', country: 'Colombie', lotId: 'FK-CO-002', message: 'Le lot FK-CO-002 dépasse 365 jours de stockage', status: 'unresolved', createdAt: '2026-06-12T10:10:00Z' }
];

const series = (lotId, temperature, humidity) =>
  ['08', '09', '10', '11', '12'].map((day, index) => ({
    lotId,
    timestamp: `2026-06-${day}T10:00:00Z`,
    temperature: Number((temperature + index * 0.2).toFixed(1)),
    humidity: Number((humidity + index * 0.1).toFixed(1))
  }));

export const mockMeasures = [
  ...series('FK-BR-001', 29.5, 55.2),
  ...series('FK-BR-003', 30.1, 55.4),
  ...series('FK-BR-111', 29, 55),
  ...series('FK-EC-001', 31.2, 60.5),
  ...series('FK-CO-002', 28, 80)
];

export const mockServiceStatus = [
  { name: 'Backend Siège', status: 'online', url: 'http://localhost:3000/api' },
  { name: 'Backend Brésil', countryKey: 'brazil', status: 'online', url: 'http://localhost:3001/api' },
  { name: 'Backend Équateur', countryKey: 'ecuador', status: 'online', url: 'http://localhost:3002/api' },
  { name: 'Backend Colombie', countryKey: 'colombia', status: 'online', url: 'http://localhost:3003/api' },
  { name: 'MQTT Brésil', status: 'online', url: 'mqtt://brazil.futurekawa.local' },
  { name: 'MQTT Équateur', status: 'online', url: 'mqtt://ecuador.futurekawa.local' },
  { name: 'MQTT Colombie', status: 'online', url: 'mqtt://colombia.futurekawa.local' },
  { name: 'Frontend Web', status: 'online', url: 'http://localhost:5173' }
];

export const mockEmailConfig = {
  smtpServer: 'smtp.futurekawa.com',
  port: 587,
  tls: true,
  recipients: {
    brazil: 'alerts@fazenda-aurora.br',
    ecuador: 'alerts@hacienda-loja.ec',
    colombia: 'alerts@finca-huila.co'
  },
  frequency: 'Toutes les 5 minutes'
};
