# StockChart - Visualizador de Gráficos de Acciones

Aplicación web completa para visualizar gráficos de acciones estilo TradingView usando:
- **Backend**: Node.js + Express
- **Datos**: Yahoo Finance (gratis, sin API key)
- **Gráficos**: Lightweight Charts (librería oficial de TradingView)

## 🚀 Inicio Rápido

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo (con auto-reload)
npm run dev

# O iniciar en producción
npm start
```

La aplicación estará disponible en **http://localhost:3000**

## 📊 Características

### Gráficos Profesionales (Lightweight Charts)
- **Velas japonesas** (Candlestick) - Vista por defecto
- **Línea** - Gráfico de línea simple
- **Área** - Gráfico de área rellena
- **Volumen** - Histograma de volumen sincronizado
- Zoom y pan interactivo (rueda del ratón, arrastre)
- Crosshair con tooltip preciso
- Responsive y optimizado para móvil

### Selección de Acciones
- Autocompletado con 18 acciones populares preconfiguradas
- Búsqueda por símbolo o nombre (ej: "AAPL", "Apple", "Tesla")
- Navegación por teclado (↑↓ Enter Esc)

### Rango de Fechas
- Selector de fecha "Desde" y "Hasta"
- Por defecto: último año
- Validación de fechas

### Panel de Información
- Precio actual con cambio y porcentaje
- Estadísticas del período: Open, High, Low, Close
- Volumen y volumen promedio
- Rango de precios del período
- 252 puntos de datos máximo (1 año diario)

## 🛠 API Endpoints

| Endpoint | Descripción |
|----------|-------------|
| `GET /api/stocks` | Lista de acciones populares |
| `GET /api/stocks/search?q=QUERY` | Buscar acciones (autocompletado) |
| `GET /api/stocks/:symbol/history?period1=YYYY-MM-DD&period2=YYYY-MM-DD&interval=1d` | Datos históricos |
| `GET /api/stocks/:symbol/quote` | Cotización en tiempo real |
| `GET /api/health` | Health check |

### Parámetros de `/history`
- `period1` (opcional): Fecha inicio YYYY-MM-DD (default: 1 año atrás)
- `period2` (opcional): Fecha fin YYYY-MM-DD (default: hoy)
- `interval` (opcional): `1d` | `1wk` | `1mo` (default: `1d`)

## 📁 Estructura del Proyecto

```
stock-chart-app/
├── server.js          # Backend Express + API Yahoo Finance
├── package.json       # Dependencias y scripts
├── public/
│   └── index.html     # Frontend completo (HTML + CSS + JS)
└── README.md
```

## 🎨 Personalización

### Añadir más acciones populares
Edita el array `POPULAR_STOCKS` en `server.js`:

```javascript
const POPULAR_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  // Añade más aquí...
  { symbol: 'NUEVO', name: 'Empresa Nueva S.A.' },
];
```

### Cambiar tema del gráfico
En `index.html`, modifica las opciones del chart en `initChart()`:

```javascript
const chartOptions = {
  layout: {
    background: { color: '#0e1117' },  // Color de fondo
    textColor: '#e6edf3',               // Color de texto
  },
  // ... más opciones
};
```

### Colores de velas
```javascript
state.candleSeries = state.chart.addCandlestickSeries({
  upColor: '#3fb950',      // Verde para subidas
  downColor: '#f85149',    // Rojo para bajadas
  // ...
});
```

## 🔧 Tecnologías

- **Express 4.19** - Framework web minimalista
- **yahoo-finance2 2.13** - Cliente Yahoo Finance (sin API key)
- **Lightweight Charts 4.2** - Gráficos financieros de TradingView
- **CORS** - Para desarrollo frontend/backend separado

## 📝 Notas

- **Sin API Key**: Yahoo Finance es gratuito pero tiene rate limits
- **Datos retrasados**: Los datos gratuitos tienen ~15 min de retraso
- **Intervalos**: `1d` (diario), `1wk` (semanal), `1mo` (mensual)
- **Máx ~2 años** de datos diarios en una sola request

## 🐛 Solución de Problemas

### Error "Call YahooFinance() first"
Asegúrate de instanciar correctamente en `server.js`:
```javascript
const YahooFinance = require('yahoo-finance2').default;
const yahooFinance = new YahooFinance();
```

### Puerto 3000 ocupado
```bash
PORT=3001 npm start
```

### No hay datos para un símbolo
- Verifica que el símbolo sea válido en Yahoo Finance
- Algunos símbolos internacionales requieren sufijo (ej: `SAN.MC` para Santander España)

## 📄 Licencia

MIT - Libre para uso personal y comercial.