import { env } from '../config/env.js';
import { aggregateAlerts, aggregateLots, buildDashboard } from '../services/aggregationService.js';
import { checkAllCountriesHealth, fetchFromAllCountries } from '../services/countryApiService.js';
import { getMockAlerts, getMockLots, getMockServiceStatus } from '../services/mockService.js';
import { getPostgresDashboardData } from '../services/postgresService.js';

export const getDashboard = async (_req, res, next) => {
  try {
    if (env.useMock) {
      return res.json(buildDashboard(getMockLots(), getMockAlerts(), getMockServiceStatus()));
    }
    if (env.dataSource === 'postgres') {
      const { lots, alerts, services } = await getPostgresDashboardData();
      return res.json(buildDashboard(lots, alerts, services));
    }
    const [lotResults, alertResults, services] = await Promise.all([
      fetchFromAllCountries('/lots'),
      fetchFromAllCountries('/alerts'),
      checkAllCountriesHealth()
    ]);
    return res.json(buildDashboard(
      aggregateLots(lotResults),
      aggregateAlerts(alertResults),
      services
    ));
  } catch (error) {
    next(error);
  }
};
