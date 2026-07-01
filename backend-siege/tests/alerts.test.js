import request from 'supertest';
import app from '../src/app.js';

describe('Routes alertes', () => {
  it('retourne les alertes', async () => {
    const response = await request(app).get('/api/alerts');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  it('filtre les alertes non résolues', async () => {
    const response = await request(app).get('/api/alerts?status=unresolved');
    expect(response.status).toBe(200);
    expect(response.body.data.every((alert) => alert.status === 'unresolved')).toBe(true);
  });

  it('résout une alerte', async () => {
    const response = await request(app).patch('/api/alerts/ALT-BR-001/resolve');
    expect(response.status).toBe(200);
    expect(response.body.alert.status).toBe('resolved');
    expect(response.body.alert.resolvedAt).toBeDefined();
  });
});
