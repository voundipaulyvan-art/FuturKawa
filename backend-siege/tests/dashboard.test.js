import request from 'supertest';
import app from '../src/app.js';

describe('GET /api/dashboard', () => {
  it('retourne les statistiques consolidées', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(200);
    expect(response.body.totalLots).toBeGreaterThan(0);
    expect(response.body.activeAlerts).toBeGreaterThanOrEqual(0);
    expect(response.body.connectedCountries).toBe(3);
    expect(response.body.countryStatus).toHaveLength(3);
  });
});
