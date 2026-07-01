// src/controllers/mesure.controller.js
const MesureModel  = require('../models/mesure.model');
const AlerteModel  = require('../models/alerte.model');
const LotModel     = require('../models/lot.model');
const { verifierSeuils } = require('../alerting/rules');
const { envoyerAlerte }  = require('../alerting/mailer');

const MesureController = {

  // GET /api/mesures
  async getAll(req, res) {
    try {
      const mesures = await MesureModel.getAll();
      res.json({ success: true, data: mesures });
    } catch (err) {
      console.error('[MESURE] Erreur getAll :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/mesures/entrepot/:entrepot_id
  async getByEntrepot(req, res) {
    try {
      const { entrepot_id } = req.params;
      const limit           = parseInt(req.query.limit) || 100;
      const mesures         = await MesureModel.getByEntrepot(entrepot_id, limit);
      res.json({ success: true, data: mesures });
    } catch (err) {
      console.error('[MESURE] Erreur getByEntrepot :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/mesures/lot/:lot_id
  async getByLot(req, res) {
    try {
      const mesures = await MesureModel.getByLot(req.params.lot_id);
      res.json({ success: true, data: mesures });
    } catch (err) {
      console.error('[MESURE] Erreur getByLot :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // POST /api/mesures
  async create(req, res) {
    try {
      const { entrepot_id, lot_id, temperature, humidite } = req.body;

      // Validation
      if (!entrepot_id || temperature === undefined || humidite === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Champs obligatoires manquants : entrepot_id, temperature, humidite',
        });
      }

      // 1. Enregistrer la mesure
      const mesure = await MesureModel.create({
        entrepot_id,
        lot_id: lot_id || null,
        temperature,
        humidite,
      });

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
      }

      res.status(201).json({ success: true, data: mesure, alerte });
    } catch (err) {
      console.error('[MESURE] Erreur create :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },
};

module.exports = MesureController;