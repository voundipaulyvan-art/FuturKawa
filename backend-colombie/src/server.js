// src/server.js
const cron    = require('node-cron');
require('dotenv').config();

const app         = require('./app');
const { connecterMQTT }      = require('./mqtt/subscriber');
const { verifierPeremption } = require('./alerting/rules');
const LotModel               = require('./models/lot.model');
const AlerteModel            = require('./models/alerte.model');
const { envoyerAlerte }      = require('./alerting/mailer');
const country                = require('./config/country');

const PORT = process.env.PORT || 3002;

// ============================================================
// Tâche planifiée — vérification péremption (tous les jours à 8h)
// ============================================================
cron.schedule('0 8 * * *', async () => {
  console.log('[CRON] Vérification quotidienne des péremptions...');
  try {
    const lots = await LotModel.getLotsPourVerification();
    for (const lot of lots) {
      const { alerte, message } = verifierPeremption(lot.date_stockage);
      if (alerte) {
        await LotModel.updateStatut(lot.id, 'perime');
        const nouvelleAlerte = await AlerteModel.create({
          type:         'peremption',
          message,
          niveau:       'critical',
          lot_id:       lot.id,
          entrepot_id:  lot.entrepot_id,
          email_envoye: false,
        });
        const emailOk = await envoyerAlerte(
          `Lot périmé – ${lot.id_unique}`,
          message,
          'peremption'
        );
        if (emailOk) {
          await AlerteModel.marquerEmailEnvoye(nouvelleAlerte.id);
        }
        console.log(`[CRON] Alerte péremption créée pour lot ${lot.id_unique}`);
      }
    }
  } catch (err) {
    console.error('[CRON] Erreur vérification péremption :', err.message);
  }
});

// ============================================================
// Démarrage
// ============================================================
app.listen(PORT, () => {
  console.log(`[APP] Backend ${country.pays} démarré sur le port ${PORT}`);
  console.log(`[APP] Routes disponibles :`);
  console.log(`      GET  /api/health`);
  console.log(`      GET  /api/lots`);
  console.log(`      POST /api/lots`);
  console.log(`      GET  /api/mesures`);
  console.log(`      POST /api/mesures`);
  console.log(`      GET  /api/alertes`);
  console.log(`      GET  /api/alertes/ouvertes`);

  // Connexion MQTT
  connecterMQTT();
});