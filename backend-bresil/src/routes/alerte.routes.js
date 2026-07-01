// src/routes/alerte.routes.js
const express           = require('express');
const router            = express.Router();
const AlerteController  = require('../controllers/alerte.controller');

/**
 * @swagger
 * /api/alertes:
 *   get:
 *     summary: Liste toutes les alertes
 *     tags: [Alertes]
 *     responses:
 *       200:
 *         description: Historique complet des alertes
 */
router.get('/', AlerteController.getAll);

/**
 * @swagger
 * /api/alertes/ouvertes:
 *   get:
 *     summary: Liste les alertes non résolues
 *     tags: [Alertes]
 *     responses:
 *       200:
 *         description: Alertes ouvertes uniquement
 */
router.get('/ouvertes', AlerteController.getOuvertes);

/**
 * @swagger
 * /api/alertes/{id}/resoudre:
 *   patch:
 *     summary: Résoudre une alerte
 *     tags: [Alertes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Alerte résolue
 *       404:
 *         description: Alerte introuvable
 */
router.patch('/:id/resoudre', AlerteController.resoudre);

/**
 * @swagger
 * /api/alertes/verifier-peremption:
 *   post:
 *     summary: Vérifier la péremption de tous les lots
 *     tags: [Alertes]
 *     responses:
 *       200:
 *         description: Alertes de péremption créées
 */
router.post('/verifier-peremption', AlerteController.verifierPeremption);

module.exports = router;