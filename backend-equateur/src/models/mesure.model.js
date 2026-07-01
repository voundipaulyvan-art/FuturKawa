// src/models/mesure.model.js
const db = require('../config/db');

const MesureModel = {

  // Créer une mesure
  async create({ entrepot_id, lot_id, temperature, humidite }) {
    const result = await db.query(`
      INSERT INTO mesures 
        (entrepot_id, lot_id, temperature, humidite)
      VALUES 
        ($1, $2, $3, $4)
      RETURNING *
    `, [entrepot_id, lot_id || null, temperature, humidite]);
    return result.rows[0];
  },

  // Historique des mesures par entrepôt
  async getByEntrepot(entrepot_id, limit = 100) {
    const result = await db.query(`
      SELECT * FROM mesures
      WHERE entrepot_id = $1
      ORDER BY date_mesure DESC
      LIMIT $2
    `, [entrepot_id, limit]);
    return result.rows;
  },

  // Historique des mesures par lot
  async getByLot(lot_id) {
    const result = await db.query(`
      SELECT * FROM mesures
      WHERE lot_id = $1
      ORDER BY date_mesure ASC
    `, [lot_id]);
    return result.rows;
  },

  // Dernière mesure d'un entrepôt
  async getDerniereMesure(entrepot_id) {
    const result = await db.query(`
      SELECT * FROM mesures
      WHERE entrepot_id = $1
      ORDER BY date_mesure DESC
      LIMIT 1
    `, [entrepot_id]);
    return result.rows[0];
  },

  // Toutes les mesures (pour le siège)
  async getAll(limit = 200) {
    const result = await db.query(`
      SELECT 
        m.*,
        ent.nom AS entrepot_nom
      FROM mesures m
      JOIN entrepots ent ON m.entrepot_id = ent.id
      ORDER BY m.date_mesure DESC
      LIMIT $1
    `, [limit]);
    return result.rows;
  },
};

module.exports = MesureModel;