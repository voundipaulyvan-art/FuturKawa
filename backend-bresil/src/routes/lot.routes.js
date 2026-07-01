// src/routes/lot.routes.js
const express       = require('express');
const router        = express.Router();
const LotController = require('../controllers/lot.controller');

/**
 * @swagger
 * /api/lots:
 *   get:
 *     summary: Liste tous les lots triés FIFO
 *     tags: [Lots]
 *     responses:
 *       200:
 *         description: Liste des lots de l'Équateur
 */
router.get('/', LotController.getAll);

/**
 * @swagger
 * /api/lots/statut/{statut}:
 *   get:
 *     summary: Lots filtrés par statut
 *     tags: [Lots]
 *     parameters:
 *       - in: path
 *         name: statut
 *         required: true
 *         schema:
 *           type: string
 *           enum: [conforme, en_alerte, perime]
 *     responses:
 *       200:
 *         description: Liste des lots filtrés
 */
router.get('/statut/:statut', LotController.getByStatut);

/**
 * @swagger
 * /api/lots/{id}:
 *   get:
 *     summary: Récupère un lot par ID
 *     tags: [Lots]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail du lot
 *       404:
 *         description: Lot introuvable
 */
router.get('/:id', LotController.getById);

/**
 * @swagger
 * /api/lots:
 *   post:
 *     summary: Créer un nouveau lot
 *     tags: [Lots]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id_unique:
 *                 type: string
 *               pays:
 *                 type: string
 *               farm:
 *                 type: string
 *               warehouse:
 *                 type: string
 *               storageDate:
 *                 type: string
 *               quality:
 *                 type: string
 *               quantityKg:
 *                 type: number
 *     responses:
 *       201:
 *         description: Lot créé avec succès
 */
router.post('/', LotController.create);

/**
 * @swagger
 * /api/lots/{id}/statut:
 *   patch:
 *     summary: Mettre à jour le statut d'un lot
 *     tags: [Lots]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               statut:
 *                 type: string
 *                 enum: [conforme, en_alerte, perime]
 *     responses:
 *       200:
 *         description: Statut mis à jour
 */
router.patch('/:id/statut', LotController.updateStatut);

module.exports = router;