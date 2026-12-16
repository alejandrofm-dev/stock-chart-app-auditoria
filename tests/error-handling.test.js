import request from 'supertest';
import { app } from '../server.js';

describe('Manejo de errores (AUD-009)', () => {
  it('validación de símbolo inválido no expone details', async () => {
    const res = await request(app).get('/api/stocks/INVALID/history');
    expect(res.status).toBe(400);
    expect(res.body).not.toHaveProperty('details');
    expect(res.body).toHaveProperty('error');
  });

  it('validación de fecha inválida no expone details', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period1=invalid');
    expect(res.status).toBe(400);
    expect(res.body).not.toHaveProperty('details');
    expect(res.body).toHaveProperty('error');
  });
});
