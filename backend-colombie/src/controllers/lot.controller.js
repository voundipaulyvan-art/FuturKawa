// src/controllers/lot.controller.js
const LotModel    = require('../models/lot.model');
const country     = require('../config/country');
const db          = require('../config/db');

const LotController = {

  // GET /api/lots
  async getAll(req, res) {
    try {
      const lots = await LotModel.getAll();
      res.json({ success: true, pays: country.pays, data: lots });
    } catch (err) {
      console.error('[LOT] Erreur getAll :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/lots/:id
  async getById(req, res) {
    try {
      const lot = await LotModel.getById(req.params.id);
      if (!lot) {
        return res.status(404).json({ success: false, message: 'Lot introuvable' });
      }
      res.json({ success: true, data: lot });
    } catch (err) {
      console.error('[LOT] Erreur getById :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/lots/statut/:statut
  async getByStatut(req, res) {
    try {
      const { statut } = req.params;
      const valides = ['conforme', 'en_alerte', 'perime'];
      if (!valides.includes(statut)) {
        return res.status(400).json({
          success: false,
          message: `Statut invalide. Valeurs acceptées : ${valides.join(', ')}`
        });
      }
      const lots = await LotModel.getByStatut(statut);
      res.json({ success: true, data: lots });
    } catch (err) {
      console.error('[LOT] Erreur getByStatut :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // ============================================================
  // POST /api/lots
  // Version FLEXIBLE : accepte les anciens et nouveaux formats
  // ============================================================
  // 
  // Format ancien (Joyce) :
  //   { id_unique, exploitation_id, entrepot_id, date_stockage, qualite }
  //
  // Format nouveau (depuis le Siège) :
  //   { id, farm, warehouse, storageDate, quality, status, quantityKg }
  //
  // Si farm/warehouse sont fournis en texte, ils sont créés s'ils n'existent pas
  // ============================================================
  async create(req, res) {
    try {
      // Extraire les champs avec support des 2 formats
      const id_unique = req.body.id_unique || req.body.id;
      const date_stockage = req.body.date_stockage || req.body.storageDate;
      const qualite = req.body.qualite || req.body.quality;

      // Validation : id_unique obligatoire
      if (!id_unique) {
        return res.status(400).json({
          success: false,
          message: 'Champ obligatoire manquant : id_unique (ou id)'
        });
      }

      // ============================================
      // Résolution exploitation_id
      // ============================================
      let exploitation_id;

      if (req.body.exploitation_id) {
        // Format ancien : ID fourni directement
        exploitation_id = req.body.exploitation_id;
      } else if (req.body.farm) {
        // Format nouveau : trouver ou créer l'exploitation par nom
        const nom = req.body.farm.trim();
        exploitation_id = await LotController._findOrCreateExploitation(nom);
      } else {
        return res.status(400).json({
          success: false,
          message: 'Champ obligatoire manquant : exploitation_id ou farm'
        });
      }

      // ============================================
      // Résolution entrepot_id
      // ============================================
      let entrepot_id;

      if (req.body.entrepot_id) {
        // Format ancien : ID fourni directement
        entrepot_id = req.body.entrepot_id;
      } else if (req.body.warehouse) {
        // Format nouveau : trouver ou créer l'entrepôt par nom
        const nom = req.body.warehouse.trim();
        entrepot_id = await LotController._findOrCreateEntrepot(nom, exploitation_id);
      } else {
        return res.status(400).json({
          success: false,
          message: 'Champ obligatoire manquant : entrepot_id ou warehouse'
        });
      }

      // ============================================
      // Créer le lot
      // ============================================
      const lot = await LotModel.create({
        id_unique,
        pays: country.pays,
        exploitation_id,
        entrepot_id,
        date_stockage,
        qualite,
        quantite_kg: req.body.quantite_kg || req.body.quantityKg || 0,
      });
      console.log(`[LOT] ✅ Lot créé : ${id_unique} (exploitation=${exploitation_id}, entrepot=${entrepot_id})`);

      res.status(201).json({ success: true, data: lot });

    } catch (err) {
      console.error('[LOT] Erreur create :', err.message);
      
      // Gestion doublon id_unique
      if (err.code === '23505') {
        return res.status(409).json({
          success: false,
          message: `Le lot ${req.body.id_unique || req.body.id} existe déjà`
        });
      }
      
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // ============================================================
  // HELPER : Trouve une exploitation par nom, la crée sinon
  // ============================================================
  async _findOrCreateExploitation(nom) {
    // 1. Chercher par nom (insensible à la casse)
    const existing = await db.query(
      `SELECT id FROM exploitations WHERE LOWER(nom) = LOWER($1) AND pays = $2`,
      [nom, country.pays]
    );

    if (existing.rows.length > 0) {
      console.log(`[LOT] Exploitation trouvée : "${nom}" (id=${existing.rows[0].id})`);
      return existing.rows[0].id;
    }

    // 2. Créer si pas trouvée
    const created = await db.query(
      `INSERT INTO exploitations (nom, pays) VALUES ($1, $2) RETURNING id`,
      [nom, country.pays]
    );

    console.log(`[LOT] 🆕 Exploitation créée : "${nom}" (id=${created.rows[0].id})`);
    return created.rows[0].id;
  },

  // ============================================================
  // HELPER : Trouve un entrepôt par nom, le crée sinon
  // ============================================================
  async _findOrCreateEntrepot(nom, exploitation_id) {
    // 1. Chercher par nom et exploitation
    const existing = await db.query(
      `SELECT id FROM entrepots WHERE LOWER(nom) = LOWER($1) AND exploitation_id = $2`,
      [nom, exploitation_id]
    );

    if (existing.rows.length > 0) {
      console.log(`[LOT] Entrepôt trouvé : "${nom}" (id=${existing.rows[0].id})`);
      return existing.rows[0].id;
    }

    // 2. Créer si pas trouvé
    const created = await db.query(
      `INSERT INTO entrepots (nom, localisation, exploitation_id) VALUES ($1, $2, $3) RETURNING id`,
      [nom, nom, exploitation_id]
    );

    console.log(`[LOT] 🆕 Entrepôt créé : "${nom}" (id=${created.rows[0].id})`);
    return created.rows[0].id;
  },

  // PATCH /api/lots/:id/statut
  async updateStatut(req, res) {
    try {
      const { statut } = req.body;
      const valides = ['conforme', 'en_alerte', 'perime'];
      if (!valides.includes(statut)) {
        return res.status(400).json({
          success: false,
          message: `Statut invalide. Valeurs acceptées : ${valides.join(', ')}`
        });
      }
      const lot = await LotModel.updateStatut(req.params.id, statut);
      if (!lot) {
        return res.status(404).json({ success: false, message: 'Lot introuvable' });
      }
      res.json({ success: true, data: lot });
    } catch (err) {
      console.error('[LOT] Erreur updateStatut :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },
// PATCH /api/lots/:id (modification complète)
  async update(req, res) {
    try {
      const { farm, warehouse, date_stockage, storageDate, qualite, quality, quantite_kg, quantityKg, statut } = req.body;

      let exploitation_id = req.body.exploitation_id;
      let entrepot_id = req.body.entrepot_id;

      if (!exploitation_id && farm) {
        exploitation_id = await LotController._findOrCreateExploitation(farm.trim());
      }
      if (!entrepot_id && warehouse) {
        entrepot_id = await LotController._findOrCreateEntrepot(warehouse.trim(), exploitation_id);
      }

      const lot = await LotModel.update(req.params.id, {
        exploitation_id,
        entrepot_id,
        date_stockage: date_stockage || storageDate,
        qualite: qualite || quality,
        quantite_kg: quantite_kg || quantityKg,
        statut,
      });

      if (!lot) {
        return res.status(404).json({ success: false, message: 'Lot introuvable' });
      }
      console.log(`[LOT] ✏️ Lot modifié : ${lot.id_unique}`);
      res.json({ success: true, data: lot });
    } catch (err) {
      console.error('[LOT] Erreur update :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // DELETE /api/lots/:id
  async delete(req, res) {
    try {
      const deleted = await LotModel.delete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Lot introuvable' });
      }
      console.log(`[LOT] 🗑️ Lot supprimé : id=${deleted.id}`);
      res.json({ success: true, message: 'Lot supprimé avec succès', data: deleted });
    } catch (err) {
      console.error('[LOT] Erreur delete :', err.message);
      res.status(500).json({ success: false, message: err.message });
    }
  },
};

module.exports = LotController;