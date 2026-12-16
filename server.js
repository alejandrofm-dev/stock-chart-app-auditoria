import express from 'express';
import YahooFinance from 'yahoo-finance2';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Instanciar YahooFinance (requerido en v2)
const yahooFinance = new YahooFinance();

const app = express();
const PORT = process.env.PORT || 3000;
const API_PORT = process.env.API_PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// Middleware
// CORS configurado restrictivamente
const allowedOrigin = process.env.ALLOWED_ORIGIN || (isProduction ? `http://localhost:${PORT}` : `http://localhost:${PORT}`);
app.use(cors({
  origin: function(origin, callback) {
    // Permitir requests sin origin (curl, Postman, apps nativas)
    if (!origin) return callback(null, true);
    if (origin === allowedOrigin || origin === `http://localhost:${PORT}` || origin === `http://localhost:${API_PORT}`) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// ===== HELMET: Security Headers (AUD-010) =====
const cspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://unpkg.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  imgSrc: ["'self'", 'data:', 'https:'],
  connectSrc: ["'self'", 'https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'],
  frameAncestors: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  upgradeInsecureRequests: isProduction ? [] : null,
};

app.use(helmet({
  contentSecurityPolicy: isProduction ? {
    directives: cspDirectives
  } : false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: isProduction ? { maxAge: 15552000, includeSubDomains: true, preload: true } : false,
  ieNoOpen: true,
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true,
}));

// Rate limiting para API Yahoo Finance (60 req/min por IP)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 60,
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api/health', // Health check sin rate limit
});

app.use('/api/stocks/', apiLimiter);
app.use(express.json());

// Empresas populares con sus símbolos de Yahoo Finance
const POPULAR_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corporation' },
  { symbol: 'GOOGL', name: 'Alphabet Inc. (Google)' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.' },
  { symbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'META', name: 'Meta Platforms Inc.' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', name: 'Visa Inc.' },
  { symbol: 'WMT', name: 'Walmart Inc.' },
  { symbol: 'JNJ', name: 'Johnson & Johnson' },
  { symbol: 'PG', name: 'Procter & Gamble Co.' },
  { symbol: 'MA', name: 'Mastercard Inc.' },
  { symbol: 'UNH', name: 'UnitedHealth Group' },
  { symbol: 'HD', name: 'Home Depot Inc.' },
  { symbol: 'BAC', name: 'Bank of America Corp.' },
  { symbol: 'XOM', name: 'Exxon Mobil Corporation' },
  { symbol: 'CVX', name: 'Chevron Corporation' },
  { symbol: 'KO', name: 'Coca-Cola Company' },
];

// API: Obtener lista de empresas populares
app.get('/api/stocks', (req, res) => {
  res.json(POPULAR_STOCKS);
});

// API: Buscar símbolo por nombre (autocompletado)
app.get('/api/stocks/search', async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 1) {
    return res.json(POPULAR_STOCKS.slice(0, 10));
  }
  
  const query = q.toUpperCase();
  const results = POPULAR_STOCKS.filter(stock => 
    stock.symbol.includes(query) || stock.name.toUpperCase().includes(query)
  );
  res.json(results.slice(0, 10));
});

// API: Obtener datos históricos de una acción
app.get('/api/stocks/:symbol/history', async (req, res) => {
  const { symbol } = req.params;
  try {
    const { period1, period2, interval = '1d' } = req.query;

    // ===== VALIDACIÓN DE ENTRADA (AUD-008) =====
    // Validar símbolo: solo letras, opcional punto y sufijo (ej: AAPL, SAN.MC)
    const symbolRegex = /^[A-Z]{1,5}(\.[A-Z]{1,2})?$/;
    if (!symbol || !symbolRegex.test(symbol.toUpperCase())) {
      return res.status(400).json({ error: 'Símbolo inválido. Formato: AAPL o SAN.MC' });
    }

    // Validar interval
    const validIntervals = ['1d', '1wk', '1mo'];
    if (!validIntervals.includes(interval)) {
      return res.status(400).json({ error: 'Intervalo inválido. Use: 1d, 1wk, 1mo' });
    }

    // Validar fechas
    let startDate, endDate;
    if (period1) {
      startDate = new Date(period1);
      if (isNaN(startDate.getTime())) {
        return res.status(400).json({ error: 'period1 inválido. Use YYYY-MM-DD' });
      }
    }
    if (period2) {
      endDate = new Date(period2);
      if (isNaN(endDate.getTime())) {
        return res.status(400).json({ error: 'period2 inválido. Use YYYY-MM-DD' });
      }
    }

    // Fechas por defecto: último año
    endDate = endDate || new Date();
    startDate = startDate || new Date(endDate.getTime() - 365 * 24 * 60 * 60 * 1000);

    if (startDate >= endDate) {
      return res.status(400).json({ error: 'La fecha de inicio debe ser anterior a la de fin' });
    }

    // Limitar rango a 2 años máximo
    const maxRange = 2 * 365 * 24 * 60 * 60 * 1000;
    if (endDate.getTime() - startDate.getTime() > maxRange) {
      return res.status(400).json({ error: 'Rango máximo: 2 años' });
    }
    // ===== FIN VALIDACIÓN =====

    console.log(`Fetching data for ${symbol} from ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

    // Obtener datos de Yahoo Finance
    const quotes = await yahooFinance.chart(symbol, {
      period1: startDate,
      period2: endDate,
      interval: interval,
    });

    if (!quotes || quotes.quotes.length === 0) {
      return res.status(404).json({ error: 'No se encontraron datos para este símbolo en el rango especificado' });
    }

    // Formatear datos para Lightweight Charts
    const chartData = quotes.quotes
      .filter(q => q.open !== null && q.high !== null && q.low !== null && q.close !== null && q.volume !== null)
      .map(q => ({
        time: Math.floor(q.date.getTime() / 1000), // Unix timestamp en segundos
        open: q.open,
        high: q.high,
        low: q.low,
        close: q.close,
        volume: q.volume,
      }));

    // Información adicional de la acción
    const quoteSummary = await yahooFinance.quoteSummary(symbol, { modules: ['price', 'summaryDetail'] });
    const currentPrice = quoteSummary.price?.regularPrice || quoteSummary.price?.regularMarketPrice;
    const change = quoteSummary.price?.regularMarketChange;
    const changePercent = quoteSummary.price?.regularMarketChangePercent;

    res.json({
      symbol: symbol.toUpperCase(),
      data: chartData,
      meta: {
        currency: quoteSummary.price?.currency || 'USD',
        exchangeName: quoteSummary.price?.exchangeName,
        shortName: quoteSummary.price?.shortName,
        longName: quoteSummary.price?.longName,
        currentPrice,
        change,
        changePercent,
        dataPoints: chartData.length,
        dateRange: {
          start: startDate.toISOString().split('T')[0],
          end: endDate.toISOString().split('T')[0],
        }
      }
    });

  } catch (error) {
    console.error('Error fetching stock data:', {
      symbol,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
    
    if (error.message?.includes('Not Found') || error.message?.includes('404')) {
      return res.status(404).json({ error: 'Símbolo no encontrado. Verifique que sea válido (ej: AAPL, MSFT, GOOGL)' });
    }
    
    // AUD-009: No exponer detalles internos en producción
    const isDev = process.env.NODE_ENV === 'development';
    res.status(500).json({ 
      error: 'Error interno del servidor',
      ...(isDev && { details: error.message })
    });
  }
});

// API: Obtener información actual de la acción (cotización en tiempo real)
app.get('/api/stocks/:symbol/quote', async (req, res) => {
  const { symbol } = req.params;
  try {
    
    // Validar símbolo (AUD-008)
    const symbolRegex = /^[A-Z]{1,5}(\.[A-Z]{1,2})?$/;
    if (!symbol || !symbolRegex.test(symbol.toUpperCase())) {
      return res.status(400).json({ error: 'Símbolo inválido. Formato: AAPL o SAN.MC' });
    }
    
    const quote = await yahooFinance.quote(symbol.toUpperCase());
    res.json(quote);
  } catch (error) {
    console.error('Error fetching quote:', {
      symbol,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
    
    // AUD-009: No exponer detalles en producción
    const isDev = process.env.NODE_ENV === 'development';
    res.status(500).json({ 
      error: 'Error interno del servidor',
      ...(isDev && { details: error.message })
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Servir archivos estáticos en producción
if (isProduction) {
  const distPath = path.join(__dirname, 'dist');
  app.use(express.static(distPath));
  
  // Servir el frontend para cualquier ruta no API
  app.get('/{*any}', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  // En desarrollo, servir public/ para assets estáticos (imágenes, etc.)
  // Servir archivos estáticos
const isProduction = process.env.NODE_ENV === 'production';
const staticDir = isProduction ? path.join(__dirname, 'dist') : path.join(__dirname, 'public');
app.use(express.static(staticDir));
  
  // Para rutas no API, dejar que Vite las maneje (el proxy en vite.config.js redirige a este servidor)
  app.get('/{*any}', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
}

// Exportar app para testing (no iniciar servidor si es require)
if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📊 API disponible en http://localhost:${PORT}/api`);
    if (!isProduction) {
      console.log(`🔧 Modo desarrollo: Vite dev server en puerto 3000, API en puerto ${API_PORT}`);
    }
  });
}

export { app, yahooFinance };
