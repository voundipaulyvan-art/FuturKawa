// src/config/country.js
require('dotenv').config();

const config = {
  pays:              process.env.PAYS                            || 'Equateur',
  tempIdeale:        parseFloat(process.env.TEMP_IDEALE)        || 31,
  humiditeIdeale:    parseFloat(process.env.HUMIDITE_IDEALE)    || 60,
  toleranceTemp:     parseFloat(process.env.TOLERANCE_TEMP)     || 3,
  toleranceHumidite: parseFloat(process.env.TOLERANCE_HUMIDITE) || 2,
  maxJoursStockage:  parseInt(process.env.MAX_JOURS_STOCKAGE)   || 365,
  emailResponsable:  process.env.EMAIL_RESPONSABLE              || 'responsable.equateur@futurekawa.com',
};

// Seuils min/max calculés automatiquement
config.tempMin     = config.tempIdeale     - config.toleranceTemp;
config.tempMax     = config.tempIdeale     + config.toleranceTemp;
config.humiditeMin = config.humiditeIdeale - config.toleranceHumidite;
config.humiditeMax = config.humiditeIdeale + config.toleranceHumidite;

console.log(`[CONFIG] Pays        : ${config.pays}`);
console.log(`[CONFIG] Temp        : ${config.tempMin}°C – ${config.tempMax}°C`);
console.log(`[CONFIG] Humidité    : ${config.humiditeMin}% – ${config.humiditeMax}%`);
console.log(`[CONFIG] Péremption  : ${config.maxJoursStockage} jours`);

module.exports = config;