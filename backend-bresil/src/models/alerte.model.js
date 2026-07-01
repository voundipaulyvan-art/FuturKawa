// src/models/alerte.model.js
const db = require('../config/db');

const AlerteModel = {

  // Créer une alerte
  async create({ type, message, niveau = 'warning', lot_id, entrepot_id, email_envoye = false }) {
    const result = await db.query(`
      INSERT INTO alertes 
        (type, message, niveau, lot_id, entrepot_id, email_envoye)
      VALUES 
        ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [type, message, niveau, lot_id || null, entrepot_id || null, email_envoye]);
    return result.rows[0];
  },

  // Toutes les alertes ouvertes
  async getOuvertes() {
    const result = await db.query(`
      SELECT 
        a.*,
        l.id_unique AS lot_ref
      FROM alertes a
      LEFT JOIN lots l ON a.lot_id = l.id
      WHERE a.statut = 'ouverte'
      ORDER BY a.created_at DESC
    `);
    return result.rows;
  },

  // Toutes les alertes (historique complet)
  async getAll() {
    const result = await db.query(`
      SELECT 
        a.*,
        l.id_unique AS lot_ref
      FROM alertes a
      LEFT JOIN lots l ON a.lot_id = l.id
      ORDER BY a.created_at DESC
    `);
    return result.rows;
  },

  // Alertes par lot
  async getByLot(lot_id) {
    const result = await db.query(`
      SELECT * FROM alertes
      WHERE lot_id = $1
      ORDER BY created_at DESC
    `, [lot_id]);
    return result.rows;
  },

  // Résoudre une alerte
  async resoudre(id) {
    const result = await db.query(`
      UPDATE alertes
      SET statut = 'resolue', resolved_at = NOW()
      WHERE id = $1
      RETURNING *
    `, [id]);
    return result.rows[0];
  },

  // Marquer email comme envoyé
  async marquerEmailEnvoye(id) {
    await db.query(`
      UPDATE alertes SET email_envoye = TRUE 
      WHERE id = $1
    `, [id]);
  },
};

module.exports = AlerteModel;