const API_BASE = '/api';

export const api = {
  async health() {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
  },

  async getStocks() {
    const res = await fetch(`${API_BASE}/stocks`);
    return res.json();
  },

  async searchStocks(query) {
    const res = await fetch(`${API_BASE}/stocks/search?q=${encodeURIComponent(query)}`);
    return res.json();
  },

  async getHistory(symbol, { period1, period2, interval = '1d' } = {}) {
    const params = new URLSearchParams();
    if (period1) params.append('period1', period1);
    if (period2) params.append('period2', period2);
    params.append('interval', interval);
    const res = await fetch(`${API_BASE}/stocks/${symbol}/history?${params}`);
    return res.json();
  },

  async getQuote(symbol) {
    const res = await fetch(`${API_BASE}/stocks/${symbol}/quote`);
    return res.json();
  },
};

export default api;
