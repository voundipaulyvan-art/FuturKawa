// src/controllers/alerte.controller.js
const AlerteModel  = require('../models/alerte.model');
const LotModel     = require('../models/lot.model');
const { verifierPeremption } = require('../alerting/rules');
const { envoyerAlerte }      = require('../alerting/mailer');

const AlerteController = {

  // GET /api/alertes
  async getAll(req, res) {
    try {
      const alertes = await AlerteModel.getAll();
      res.json({ success: true, data: alertes });
    } catch (err) {
      console.error('[ALERTE] Erreur getAll :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/alertes/ouvertes
  async getOuvertes(req, res) {
    try {
      const alertes = await AlerteModel.getOuvertes();
      res.json({ success: true, data: alertes });
    } catch (err) {
      console.error('[ALERTE] Erreur getOuvertes :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // PATCH /api/alertes/:id/resoudre
  async resoudre(req, res) {
    try {
      const alerte = await AlerteModel.resoudre(req.params.id);
      if (!alerte) {
        return res.status(404).json({ 
          success: false, 
          message: 'Alerte introuvable' 
        });
      }
      res.json({ success: true, data: alerte });
    } catch (err) {
      console.error('[ALERTE] Erreur resoudre :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // POST /api/alertes/verifier-peremption
  // Vérifie tous les lots et crée des alertes si périmés
  async verifierPeremption(req, res) {
    try {
      const lots      = await LotModel.getLotsPourVerification();
      const alertes   = [];

      for (const lot of lots) {
        const { alerte, message } = verifierPeremption(lot.date_stockage);

        if (alerte) {
          // Mettre à jour le statut du lot
          await LotModel.updateStatut(lot.id, 'perime');

          // Créer l'alerte
          const nouvelleAlerte = await AlerteModel.create({
            type:         'peremption',
            message,
            niveau:       'critical',
            lot_id:       lot.id,
            entrepot_id:  lot.entrepot_id,
            email_envoye: false,
          });

          // Envoyer l'email
          const emailOk = await envoyerAlerte(
            `Lot périmé – ${lot.id_unique}`,
            message,
            'peremption'
          );

          if (emailOk) {
            await AlerteModel.marquerEmailEnvoye(nouvelleAlerte.id);
          }

          alertes.push(nouvelleAlerte);
        }
      }

      res.json({ 
        success: true, 
        message: `${alertes.length} alerte(s) de péremption créée(s)`,
        data: alertes 
      });
    } catch (err) {
      console.error('[ALERTE] Erreur verifierPeremption :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },
};

module.exports = AlerteController;