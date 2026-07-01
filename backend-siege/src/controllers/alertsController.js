import axios from 'axios';
import { env } from '../config/env.js';
import { countries, countryList } from '../config/countries.js';
import { aggregateAlerts } from '../services/aggregationService.js';
import { fetchFromAllCountries } from '../services/countryApiService.js';
import { getMockAlerts, resolveMockAlert } from '../services/mockService.js';
import { getPostgresAlerts, getPostgresSources, resolvePostgresAlert } from '../services/postgresService.js';

const types = ['temperature', 'humidity', 'expiration'];
const statuses = ['unresolved', 'resolved'];

const validateFilters = ({ country, type, status }) => {
  if (country && !countryList.some((item) => item.key === country.toLowerCase())) return 'Le paramètre country est invalide';
  if (type && !types.includes(type.toLowerCase())) return 'Le paramètre type est invalide';
  if (status && !statuses.includes(status.toLowerCase())) return 'Le paramètre status est invalide';
  return null;
};

const filterAlerts = (alerts, { country, type, status, search }) => {
  const normalizedSearch = search?.trim().toLocaleLowerCase('fr');
  return alerts.filter((alert) => {
    if (country && alert.countryKey !== country.toLowerCase()) return false;
    if (type && alert.type !== type.toLowerCase()) return false;
    if (status && alert.status !== status.toLowerCase()) return false;
    if (!normalizedSearch) return true;
    return [alert.id, alert.lotId, alert.country, alert.type, alert.message]
      .some((value) => String(value ?? '').toLocaleLowerCase('fr').includes(normalizedSearch));
  });
};

export const getAlerts = async (req, res, next) => {
  try {
    const validationError = validateFilters(req.query);
    if (validationError) return res.status(400).json({ message: validationError });
    if (env.useMock) {
      const alerts = getMockAlerts(req.query);
      return res.json({ total: alerts.length, data: alerts });
    }

    if (env.dataSource === 'postgres') {
      const alerts = await getPostgresAlerts(req.query);
      return res.json({ total: alerts.length, data: alerts, sources: getPostgresSources() });
    }

    const results = await fetchFromAllCountries('/alerts');
    const alerts = filterAlerts(aggregateAlerts(results), req.query);
    return res.json({
      total: alerts.length,
      data: alerts,
      sources: results.map(({ country, countryKey, online, error }) => ({
        country, countryKey, online, ...(error && { error })
      }))
    });
  } catch (error) {
    next(error);
  }
};

export const resolveAlert = async (req, res, next) => {
  try {
    if (env.useMock) {
      const alert = resolveMockAlert(req.params.id);
      if (!alert) return res.status(404).json({ message: 'Alerte non trouvée' });
      return res.json({ message: 'Alerte résolue avec succès', alert });
    }

    if (env.dataSource === 'postgres') {
      const alert = await resolvePostgresAlert(req.params.id);
      if (!alert) return res.status(404).json({ message: 'Alerte non trouvée' });
      return res.json({ message: 'Alerte résolue avec succès', alert });
    }

    for (const country of countryList) {
      try {
        const response = await axios.patch(
          `${countries[country.key].apiUrl}/alerts/${encodeURIComponent(req.params.id)}/resolve`,
          {},
          { timeout: env.requestTimeout }
        );
        return res.json({ message: 'Alerte résolue avec succès', alert: response.data.alert ?? response.data });
      } catch (error) {
        if (error.response?.status !== 404 && error.code !== 'ECONNREFUSED' && error.code !== 'ECONNABORTED') {
          throw error;
        }
      }
    }
    return res.status(404).json({ message: 'Alerte non trouvée' });
  } catch (error) {
    next(error);
  }
};
