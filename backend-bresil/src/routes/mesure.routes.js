// src/routes/mesure.routes.js
const express          = require('express');
const router           = express.Router();
const MesureController = require('../controllers/mesure.controller');

/**
 * @swagger
 * /api/mesures:
 *   get:
 *     summary: Liste toutes les mesures capteurs
 *     tags: [Mesures]
 *     responses:
 *       200:
 *         description: Liste des mesures
 */
router.get('/', MesureController.getAll);

/**
 * @swagger
 * /api/mesures/entrepot/{entrepot_id}:
 *   get:
 *     summary: Mesures par entrepôt
 *     tags: [Mesures]
 *     parameters:
 *       - in: path
 *         name: entrepot_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mesures de l'entrepôt
 */
router.get('/entrepot/:entrepot_id', MesureController.getByEntrepot);

/**
 * @swagger
 * /api/mesures/lot/{lot_id}:
 *   get:
 *     summary: Mesures par lot
 *     tags: [Mesures]
 *     parameters:
 *       - in: path
 *         name: lot_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mesures du lot
 */
router.get('/lot/:lot_id', MesureController.getByLot);

/**
 * @swagger
 * /api/mesures:
 *   post:
 *     summary: Enregistrer une mesure capteur
 *     tags: [Mesures]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               entrepot_id:
 *                 type: integer
 *               lot_id:
 *                 type: integer
 *               temperature:
 *                 type: number
 *               humidite:
 *                 type: number
 *     responses:
 *       201:
 *         description: Mesure enregistrée
 */
router.post('/', MesureController.create);

module.exports = router;