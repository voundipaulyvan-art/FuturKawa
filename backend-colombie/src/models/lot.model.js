// src/models/lot.model.js
const db = require('../config/db');

const LotModel = {

  // Tous les lots triés par date (FIFO)
  async getAll() {
    const result = await db.query(`
      SELECT 
        l.*,
        e.nom  AS exploitation_nom,
        ent.nom AS entrepot_nom
      FROM lots l
      JOIN exploitations e   ON l.exploitation_id = e.id
      JOIN entrepots     ent ON l.entrepot_id      = ent.id
      ORDER BY l.date_stockage ASC
    `);
    return result.rows;
  },

  // Un lot par ID
  async getById(id) {
    const result = await db.query(`
      SELECT 
        l.*,
        e.nom  AS exploitation_nom,
        ent.nom AS entrepot_nom
      FROM lots l
      JOIN exploitations e   ON l.exploitation_id = e.id
      JOIN entrepots     ent ON l.entrepot_id      = ent.id
      WHERE l.id = $1
    `, [id]);
    return result.rows[0];
  },

  // Lots par statut
  async getByStatut(statut) {
    const result = await db.query(`
      SELECT * FROM lots 
      WHERE statut = $1 
      ORDER BY date_stockage ASC
    `, [statut]);
    return result.rows;
  },

  // Créer un lot
  async create({ id_unique, pays, exploitation_id, entrepot_id, date_stockage, qualite, quantite_kg }) {
    const result = await db.query(`
      INSERT INTO lots
        (id_unique, pays, exploitation_id, entrepot_id, date_stockage, qualite, quantite_kg)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7)
      RETURNING 
        id, id_unique, pays, exploitation_id, entrepot_id, date_stockage, statut, qualite, quantite_kg, created_at,
        (SELECT nom FROM exploitations WHERE id = $3) AS exploitation_nom,
        (SELECT nom FROM entrepots WHERE id = $4) AS entrepot_nom
    `, [id_unique, pays, exploitation_id, entrepot_id, date_stockage || new Date(), qualite, quantite_kg || 0]);
    return result.rows[0];
},
  // Mettre à jour le statut d'un lot
  async updateStatut(id, statut) {
    const result = await db.query(`
      UPDATE lots SET statut = $1 
      WHERE id = $2 
      RETURNING *
    `, [statut, id]);
    return result.rows[0];
  },
  // Mettre à jour un lot complet (modification)
  async update(id, { exploitation_id, entrepot_id, date_stockage, qualite, quantite_kg, statut }) {
    const result = await db.query(`
      UPDATE lots SET
        exploitation_id = COALESCE($1, exploitation_id),
        entrepot_id     = COALESCE($2, entrepot_id),
        date_stockage   = COALESCE($3, date_stockage),
        qualite         = COALESCE($4, qualite),
        quantite_kg     = COALESCE($5, quantite_kg),
        statut          = COALESCE($6, statut)
      WHERE id = $7
      RETURNING
        id, id_unique, pays, exploitation_id, entrepot_id, date_stockage, statut, qualite, quantite_kg, created_at,
        (SELECT nom FROM exploitations WHERE id = lots.exploitation_id) AS exploitation_nom,
        (SELECT nom FROM entrepots WHERE id = lots.entrepot_id) AS entrepot_nom
    `, [exploitation_id, entrepot_id, date_stockage, qualite, quantite_kg, statut, id]);
    return result.rows[0];
  },

  // Supprimer un lot
  async delete(id) {
    const result = await db.query(`
      DELETE FROM lots WHERE id = $1 RETURNING id
    `, [id]);
    return result.rows[0];
  },
  
  // Lots non périmés (pour vérification quotidienne)
  async getLotsPourVerification() {
    const result = await db.query(`
      SELECT * FROM lots 
      WHERE statut != 'perime' 
      ORDER BY date_stockage ASC
    `);
    return result.rows;
  },
};

module.exports = LotModel;