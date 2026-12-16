import request from 'supertest';
import { app } from '../server.js';

describe('GET /api/health', () => {
  it('debe responder 200 con status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('no debe tener rate limiting', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
    }
  });
});
