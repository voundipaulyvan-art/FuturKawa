import axios from 'axios';
import { countries, countryList } from '../config/countries.js';
import { env } from '../config/env.js';

export const fetchFromCountry = async (countryKey, endpoint) => {
  const country = countries[countryKey];
  if (!country) {
    return { countryKey, country: countryKey, online: false, data: [], error: 'Pays inconnu' };
  }

  try {
    const response = await axios.get(`${country.apiUrl}${endpoint}`, {
      timeout: env.requestTimeout
    });
    return { countryKey, country: country.name, online: true, data: response.data };
  } catch (error) {
    return {
      countryKey,
      country: country.name,
      online: false,
      data: [],
      error: error.code === 'ECONNABORTED' ? 'Délai dépassé' : 'Backend pays indisponible'
    };
  }
};

export const fetchFromAllCountries = (endpoint) =>
  Promise.all(countryList.map((country) => fetchFromCountry(country.key, endpoint)));

export const checkCountryHealth = async (countryKey) => {
  const result = await fetchFromCountry(countryKey, '/health');
  return {
    countryKey: result.countryKey,
    country: result.country,
    online: result.online,
    status: result.online ? 'online' : 'offline',
    url: countries[countryKey]?.apiUrl,
    error: result.error
  };
};

export const checkAllCountriesHealth = () =>
  Promise.all(countryList.map((country) => checkCountryHealth(country.key)));
