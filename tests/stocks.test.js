import request from 'supertest';
import { app } from '../server.js';

describe('GET /api/stocks', () => {
  it('debe responder 200 con array de >=18 acciones', async () => {
    const res = await request(app).get('/api/stocks');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(18);
    expect(res.body[0]).toHaveProperty('symbol');
    expect(res.body[0]).toHaveProperty('name');
  });

  it('cada acción debe tener symbol y name', async () => {
    const res = await request(app).get('/api/stocks');
    res.body.forEach(stock => {
      expect(stock).toHaveProperty('symbol');
      expect(stock).toHaveProperty('name');
      expect(typeof stock.symbol).toBe('string');
      expect(typeof stock.name).toBe('string');
    });
  });
});

describe('GET /api/stocks/search', () => {
  it('sin query debe devolver primeras 10', async () => {
    const res = await request(app).get('/api/stocks/search');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeLessThanOrEqual(10);
  });

  it('con query válida debe filtrar', async () => {
    const res = await request(app).get('/api/stocks/search?q=appl');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    res.body.forEach(stock => {
      expect(stock.symbol.toUpperCase()).toContain('AAPL');
    });
  });

  it('con query que no coincide debe devolver array vacío', async () => {
    const res = await request(app).get('/api/stocks/search?q=xyzxyz');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(0);
  });
});

describe('GET /api/stocks/:symbol/history - Validación (AUD-008)', () => {
  it('símbolo inválido debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/INVALID_SYMBOL/history');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toContain('inválido');
  });

  it('símbolo con caracteres especiales debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL;DROP/history');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('inválido');
  });

  it('símbolo válido (AAPL) debe devolver 200 o 404/500', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period1=2024-01-01&period2=2024-01-10');
    expect([200, 404, 500]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body).toHaveProperty('symbol', 'AAPL');
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    }
  });

  it('period1 inválido debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period1=invalid-date');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('inválido');
  });

  it('period2 inválido debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period2=not-a-date');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('inválido');
  });

  it('interval inválido debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?interval=5m');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('inválido');
  });

  it('interval válido (1d, 1wk, 1mo) debe ser aceptado', async () => {
    for (const interval of ['1d', '1wk', '1mo']) {
      const res = await request(app).get(`/api/stocks/AAPL/history?period1=2024-01-01&period2=2024-01-10&interval=${interval}`);
      expect([200, 404, 500]).toContain(res.status);
    }
  });

  it('fecha inicio posterior a fin debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period1=2024-12-31&period2=2024-01-01');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('anterior');
  });

  it('rango > 2 años debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/AAPL/history?period1=2020-01-01&period2=2024-01-01');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('2 años');
  });
});

describe('GET /api/stocks/:symbol/quote - Validación (AUD-008)', () => {
  it('símbolo inválido debe devolver 400', async () => {
    const res = await request(app).get('/api/stocks/INVALID/quote');
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('inválido');
  });

  it('símbolo válido debe devolver 200 o 404/500', async () => {
    const res = await request(app).get('/api/stocks/AAPL/quote');
    expect([200, 404, 500]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body).toHaveProperty('symbol');
    }
  });
});

describe('CORS (AUD-006)', () => {
  it('origen permitido debe tener headers CORS', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000');
    expect(res.status).toBe(200);
    expect(res.headers).toHaveProperty('access-control-allow-origin', 'http://localhost:3000');
    expect(res.headers).toHaveProperty('access-control-allow-credentials', 'true');
  });

  it('origen no permitido NO debe tener headers CORS', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.com');
    expect([200, 403, 500]).toContain(res.status);
    if (res.status === 200) {
      expect(res.headers['access-control-allow-origin']).not.toBe('https://evil.com');
    }
  });

  it('request sin origin (curl) debe funcionar', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });
});

describe('Rate Limiting (AUD-007)', () => {
  it('health check no debe tener rate limit', async () => {
    for (let i = 0; i < 70; i++) {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
    }
  });

  it('endpoint /api/stocks debe tener rate limit', async () => {
    let limited = false;
    for (let i = 0; i < 70; i++) {
      const res = await request(app).get('/api/stocks/AAPL/history?period1=2024-01-01&period2=2024-01-02');
      if (res.status === 429) {
        limited = true;
        expect(res.body).toHaveProperty('error', 'Too many requests, please try again later');
        break;
      }
    }
    expect(limited).toBe(true);
  });
});
