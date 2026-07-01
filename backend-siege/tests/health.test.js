import request from 'supertest';
import app from '../src/app.js';

describe('GET /api/health', () => {
  it('retourne 200 et le statut du backend siège', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'backend-siege' });
    expect(response.body.timestamp).toBeDefined();
  });
});

describe('GET /', () => {
  it('retourne les liens utiles de l’API', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      service: 'FutureKawa Backend Siège',
      status: 'online',
      documentation: '/api-docs',
      health: '/api/health'
    });
  });
});
