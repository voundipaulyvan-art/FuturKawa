import {
  mockAlerts,
  mockEmailConfig,
  mockLots,
  mockMeasures,
  mockServiceStatus
} from '../data/mockData.js';
import { countryList } from '../config/countries.js';
import { sortLotsFIFO } from './aggregationService.js';

const includes = (value, search) =>
  String(value ?? '').toLocaleLowerCase('fr').includes(search);

export const getMockLots = ({ country, status, search } = {}) => {
  const normalizedSearch = search?.trim().toLocaleLowerCase('fr');
  return sortLotsFIFO(
    mockLots.filter((lot) => {
      if (country && lot.countryKey !== country.toLowerCase()) return false;
      if (status && lot.status.toLocaleLowerCase('fr') !== status.toLocaleLowerCase('fr')) return false;
      if (!normalizedSearch) return true;
      return [lot.id, lot.country, lot.farm, lot.warehouse, lot.quality, lot.status]
        .some((value) => includes(value, normalizedSearch));
    })
  );
};

export const getMockLotById = (id) =>
  mockLots.find((lot) => lot.id.toLowerCase() === id.toLowerCase());

export const getMockMeasuresByLotId = (id) =>
  mockMeasures
    .filter((measure) => measure.lotId.toLowerCase() === id.toLowerCase())
    .map(({ lotId: _lotId, ...measure }) => measure);

export const getMockAlerts = ({ country, type, status, search } = {}) => {
  const normalizedSearch = search?.trim().toLocaleLowerCase('fr');
  return mockAlerts.filter((alert) => {
    if (country && alert.countryKey !== country.toLowerCase()) return false;
    if (type && alert.type !== type.toLowerCase()) return false;
    if (status && alert.status !== status.toLowerCase()) return false;
    if (!normalizedSearch) return true;
    return [alert.id, alert.lotId, alert.country, alert.type, alert.message]
      .some((value) => includes(value, normalizedSearch));
  });
};

export const resolveMockAlert = (id) => {
  const alert = mockAlerts.find((item) => item.id === id);
  if (!alert) return undefined;
  alert.status = 'resolved';
  alert.resolvedAt = new Date().toISOString();
  return alert;
};

export const getMockServiceStatus = () => mockServiceStatus.map((service) => ({ ...service }));
export const getMockThresholds = () => countryList.map((country) => ({ ...country }));
export const getMockEmailConfig = () => ({ ...mockEmailConfig });
