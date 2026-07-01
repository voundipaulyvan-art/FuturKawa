// src/alerting/rules.js
const country = require('../config/country');

/**
 * Vérifie si une mesure est hors des seuils acceptables
 * @param {number} temperature
 * @param {number} humidite
 * @returns {{ alerte: boolean, message: string }}
 */
function verifierSeuils(temperature, humidite) {
  const tempHors  = temperature < country.tempMin  || temperature > country.tempMax;
  const humidHors = humidite    < country.humiditeMin || humidite > country.humiditeMax;

  if (!tempHors && !humidHors) {
    return { alerte: false, message: 'Conditions conformes' };
  }

  const details = [];
  if (tempHors) {
    details.push(
      `Température ${temperature}°C hors plage [${country.tempMin}–${country.tempMax}°C]`
    );
  }
  if (humidHors) {
    details.push(
      `Humidité ${humidite}% hors plage [${country.humiditeMin}–${country.humiditeMax}%]`
    );
  }

  return {
    alerte: true,
    message: `[${country.pays}] Conditions hors plage : ${details.join(' | ')}`,
  };
}

/**
 * Vérifie si un lot est périmé (> MAX_JOURS_STOCKAGE jours)
 * @param {Date|string} dateStockage
 * @returns {{ alerte: boolean, joursEcoules: number, message: string }}
 */
function verifierPeremption(dateStockage) {
  const maintenant   = new Date();
  const debut        = new Date(dateStockage);
  const diffMs       = maintenant - debut;
  const joursEcoules = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (joursEcoules <= country.maxJoursStockage) {
    return { alerte: false, joursEcoules, message: 'Lot dans les délais' };
  }

  return {
    alerte: true,
    joursEcoules,
    message: `[${country.pays}] Lot stocké depuis ${joursEcoules} jours (max ${country.maxJoursStockage} jours)`,
  };
}

module.exports = { verifierSeuils, verifierPeremption };