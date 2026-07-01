import { env } from './env.js';

const defineCountry = (key, name, idealTemperature, idealHumidity) => ({
  key,
  name,
  apiUrl: env.countryUrls[key],
  idealTemperature,
  idealHumidity,
  temperatureTolerance: 3,
  humidityTolerance: 2,
  temperatureRange: {
    min: idealTemperature - 3,
    max: idealTemperature + 3,
    label: `${idealTemperature - 3} - ${idealTemperature + 3}°C`
  },
  humidityRange: {
    min: idealHumidity - 2,
    max: idealHumidity + 2,
    label: `${idealHumidity - 2} - ${idealHumidity + 2}%`
  }
});

export const countries = Object.freeze({
  brazil: defineCountry('brazil', 'Brésil', 29, 55),
  ecuador: defineCountry('ecuador', 'Équateur', 31, 60),
  colombia: defineCountry('colombia', 'Colombie', 26, 80)
});

export const countryList = Object.values(countries);
