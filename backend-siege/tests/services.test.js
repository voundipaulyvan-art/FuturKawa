import request from 'supertest';
import app from '../src/app.js';

describe('Routes services et paramètres', () => {
  it('retourne les services', async () => {
    const response = await request(app).get('/api/services/status');
    expect(response.status).toBe(200);
    expect(response.body.services).toHaveLength(8);
  });

  it('retourne les seuils des trois pays', async () => {
    const response = await request(app).get('/api/settings/thresholds');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data[0].temperatureRange).toBeDefined();
  });

  it('retourne la configuration email', async () => {
    const response = await request(app).get('/api/settings/email');
    expect(response.status).toBe(200);
    expect(response.body.smtpServer).toBe('smtp.futurekawa.com');
    expect(response.body.tls).toBe(true);
  });
});
