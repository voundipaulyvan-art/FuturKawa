import request from 'supertest';
import app from '../src/app.js';

describe('Routes lots', () => {
  it('retourne les lots triés FIFO', async () => {
    const response = await request(app).get('/api/lots');
    expect(response.status).toBe(200);
    const dates = response.body.data.map((lot) => lot.storageDate);
    expect(dates).toEqual([...dates].sort());
  });

  it('filtre les lots brésiliens', async () => {
    const response = await request(app).get('/api/lots?country=brazil');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data.every((lot) => lot.countryKey === 'brazil')).toBe(true);
  });

  it('retourne un lot existant', async () => {
    const response = await request(app).get('/api/lots/FK-BR-001');
    expect(response.status).toBe(200);
    expect(response.body.id).toBe('FK-BR-001');
  });

  it('retourne 404 pour un lot inconnu', async () => {
    const response = await request(app).get('/api/lots/INCONNU');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Lot non trouvé');
  });

  it('retourne les mesures du lot', async () => {
    const response = await request(app).get('/api/lots/FK-BR-001/measures');
    expect(response.status).toBe(200);
    expect(response.body.lotId).toBe('FK-BR-001');
    expect(response.body.data[0]).toEqual(expect.objectContaining({
      timestamp: expect.any(String), temperature: expect.any(Number), humidity: expect.any(Number)
    }));
  });
});
