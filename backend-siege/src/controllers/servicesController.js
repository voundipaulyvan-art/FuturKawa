import { env } from '../config/env.js';
import { checkAllCountriesHealth } from '../services/countryApiService.js';
import { getMockServiceStatus } from '../services/mockService.js';
import { getPostgresServiceStatus } from '../services/postgresService.js';

export const getServiceStatus = async (_req, res, next) => {
  try {
    if (env.useMock) return res.json({ services: getMockServiceStatus() });
    if (env.dataSource === 'postgres') return res.json({ services: await getPostgresServiceStatus() });
    const countries = await checkAllCountriesHealth();
    return res.json({
      services: [
        { name: 'Backend Siège', status: 'online', url: `http://localhost:${env.port}/api` },
        ...countries.map((country) => ({
          name: `Backend ${country.country}`,
          countryKey: country.countryKey,
          status: country.status,
          online: country.online,
          url: country.url,
          ...(country.error && { error: country.error })
        })),
        { name: 'Frontend Web', status: 'online', url: env.frontendUrl }
      ]
    });
  } catch (error) {
    next(error);
  }
};
