// src/alerting/mailer.js
// =========================================================
// VERSION MODIFIÉE : appel au microservice d'alerting central
// au lieu d'envoyer l'email directement via SMTP
// =========================================================

const country = require('../config/country');
require('dotenv').config();

// URL du microservice d'alerting (envoi d'emails centralisé)
const ALERTING_SERVICE_URL = process.env.ALERTING_SERVICE_URL 
  || 'http://host.docker.internal:4000';

/**
 * Envoie une alerte au microservice d'alerting centralisé
 * Le microservice se charge ensuite de construire et envoyer l'email
 * 
 * @param {string} sujet - Le sujet de l'alerte
 * @param {string} message - Le message détaillé
 * @param {'qualite'|'peremption'} type - Type d'alerte
 * @returns {Promise<boolean>} - true si l'alerte a été transmise avec succès
 */
async function envoyerAlerte(sujet, message, type = 'qualite') {
  try {
    const payload = {
      pays: country.pays,
      sujet,
      message,
      type,
      emailDestinataire: country.emailResponsable,
      date: new Date().toISOString()
    };

    console.log(`[MAILER] Appel du microservice : ${ALERTING_SERVICE_URL}/api/notify/email`);
    
    const response = await fetch(`${ALERTING_SERVICE_URL}/api/notify/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Microservice a retourné ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    console.log(`[MAILER] ✅ Alerte transmise au microservice (id: ${result.messageId || 'OK'})`);
    return true;

  } catch (err) {
    console.error('[MAILER] ❌ Erreur appel microservice :', err.message);
    return false;
  }
}

module.exports = { envoyerAlerte };