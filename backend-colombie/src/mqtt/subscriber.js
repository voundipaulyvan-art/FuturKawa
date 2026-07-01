// src/mqtt/subscriber.js
const mqtt             = require('mqtt');
const MesureModel      = require('../models/mesure.model');
const AlerteModel      = require('../models/alerte.model');
const LotModel         = require('../models/lot.model');
const { verifierSeuils } = require('../alerting/rules');
const { envoyerAlerte }  = require('../alerting/mailer');
require('dotenv').config();

const BROKER_URL = process.env.MQTT_BROKER_URL    || 'mqtt://localhost:1883';
const TOPIC      = process.env.MQTT_TOPIC_MESURES  || 'futurekawa/equateur/mesures';
const CLIENT_ID  = process.env.MQTT_CLIENT_ID      || 'backend-equateur';

let client;

function connecterMQTT() {
  client = mqtt.connect(BROKER_URL, {
    clientId:        CLIENT_ID,
    reconnectPeriod: 5000,
    connectTimeout:  10000,
  });

  client.on('connect', () => {
    console.log(`[MQTT] Connecté au broker : ${BROKER_URL}`);
    client.subscribe(TOPIC, (err) => {
      if (err) {
        console.error('[MQTT] Erreur abonnement :', err.message);
      } else {
        console.log(`[MQTT] Abonné au topic : ${TOPIC}`);
      }
    });
  });

  client.on('message', async (topic, payload) => {
    try {
      // Payload attendu :
      // { entrepot_id, lot_id, temperature, humidite }
      const data = JSON.parse(payload.toString());
      console.log(`[MQTT] Message reçu :`, data);

      const { entrepot_id, lot_id, temperature, humidite } = data;

      // 1. Persister la mesure
      const mesure = await MesureModel.create({
        entrepot_id,
        lot_id:      lot_id || null,
        temperature,
        humidite,
      });
      console.log(`[MQTT] Mesure enregistrée (id=${mesure.id})`);

      // 2. Vérifier les seuils
      const { alerte, message } = verifierSeuils(temperature, humidite);

      if (alerte) {
        // 3. Créer l'alerte
        const nouvelleAlerte = await AlerteModel.create({
          type:         'qualite',
          message,
          niveau:       'warning',
          lot_id:       lot_id || null,
          entrepot_id,
          email_envoye: false,
        });

        // 4. Mettre à jour le statut du lot
        if (lot_id) {
          await LotModel.updateStatut(lot_id, 'en_alerte');
        }

        // 5. Envoyer l'email
        const emailOk = await envoyerAlerte(
          `Conditions hors plage – Entrepôt ${entrepot_id}`,
          message,
          'qualite'
        );

        if (emailOk) {
          await AlerteModel.marquerEmailEnvoye(nouvelleAlerte.id);
        }

        console.log(`[MQTT] Alerte qualité créée (id=${nouvelleAlerte.id})`);
      } else {
        // Conditions conformes → remettre le lot en conforme si nécessaire
        if (lot_id) {
          const lot = await LotModel.getById(lot_id);
          if (lot && lot.statut === 'en_alerte') {
            await LotModel.updateStatut(lot_id, 'conforme');
          }
        }
      }
    } catch (err) {
      console.error('[MQTT] Erreur traitement message :', err.message);
    }
  });

  client.on('error', (err) => {
    console.error('[MQTT] Erreur connexion :', err.message);
  });

  client.on('reconnect', () => {
    console.log('[MQTT] Tentative de reconnexion...');
  });

  client.on('offline', () => {
    console.warn('[MQTT] Client hors ligne');
  });
}

module.exports = { connecterMQTT };