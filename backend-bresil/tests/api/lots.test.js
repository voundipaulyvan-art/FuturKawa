// tests/api/lots.test.js
process.env.NODE_ENV = 'test';
require('dotenv').config({ path: '.env.test' });

const request = require('supertest');
const app     = require('../../src/app');

// ID unique généré à chaque exécution pour éviter les conflits entre runs successifs
const LOT_TEST_ID = `LOT-BR-TEST-${Date.now()}`;

describe('API /api/lots', () => {

  test('GET /api/lots — doit retourner la liste des lots', async () => {
    const res = await request(app).get('/api/lots');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/lots/1 — doit retourner un lot par ID', async () => {
    const res = await request(app).get('/api/lots/1');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id_unique');
  });

  test('GET /api/lots/9999 — doit retourner 404 si lot inexistant', async () => {
    const res = await request(app).get('/api/lots/9999');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/lots/statut/conforme — doit retourner les lots conformes', async () => {
    const res = await request(app).get('/api/lots/statut/conforme');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/lots/statut/invalide — doit retourner 400', async () => {
    const res = await request(app).get('/api/lots/statut/invalide');
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/lots — doit créer un nouveau lot', async () => {
    const res = await request(app)
      .post('/api/lots')
      .send({
        id_unique:       LOT_TEST_ID,
        exploitation_id: 1,
        entrepot_id:     1,
        qualite:         'Standard',
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id_unique).toBe(LOT_TEST_ID);
  });

  test('POST /api/lots — doit retourner 400 si champs manquants', async () => {
    const res = await request(app)
      .post('/api/lots')
      .send({ qualite: 'Standard' });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/lots — doit retourner 409 si lot déjà existant', async () => {
    const res = await request(app)
      .post('/api/lots')
      .send({
        id_unique:       LOT_TEST_ID,
        exploitation_id: 1,
        entrepot_id:     1,
        qualite:         'Standard',
      });
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

});