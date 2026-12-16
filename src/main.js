import './styles/main.css';
import { api } from './services/api.js';
import { formatPrice, formatNumber } from './utils/formatters.js';
import { StockSelector } from './components/StockSelector.js';
import { Chart } from './components/Chart.js';
import { StatsPanel } from './components/StatsPanel.js';
import { Toolbar } from './components/Toolbar.js';

const state = {
  currentSymbol: null,
  currentData: null,
  chart: null,
  stockInfoBar: null,
  statsPanel: null,
  toolbar: null,
  stockSelector: null,
  loadingOverlay: null,
  errorState: null,
  emptyState: null,
  companyName: null,
  companySymbol: null,
  currentPrice: null,
  priceChange: null,
  currency: null,
  dataPoints: null,
};

function showLoading(text = 'Cargando datos...') {
  state.loadingText.textContent = text;
  state.loadingOverlay.classList.remove('hidden');
  state.errorState.classList.remove('visible');
  state.emptyState.style.display = 'none';
}

function hideLoading() {
  state.loadingOverlay.classList.add('hidden');
}

function showError(title, message) {
  hideLoading();
  state.errorTitle.textContent = title;
  state.errorMessage.textContent = message;
  state.errorState.classList.add('visible');
  state.emptyState.style.display = 'none';
}

function updateStockInfo(result) {
  const { meta } = result;
  state.companyName.textContent = meta.longName || meta.shortName || meta.symbol;
  state.companySymbol.textContent = meta.symbol;
  state.currency.textContent = meta.currency || 'USD';
  state.dataPoints.textContent = meta.dataPoints?.toLocaleString() || '—';

  if (meta.currentPrice !== undefined) {
    state.currentPrice.textContent = formatPrice(meta.currentPrice, meta.currency);
  }

  if (meta.change !== undefined && meta.changePercent !== undefined) {
    const isPositive = meta.change >= 0;
    const sign = isPositive ? '+' : '';
    state.priceChange.textContent = `${sign}${formatPrice(meta.change, meta.currency)} (${sign}${meta.changePercent.toFixed(2)}%)`;
    state.priceChange.className = 'info-value ' + (isPositive ? 'positive' : 'negative');
  }
}

async function loadStockData(symbol, fromDate, toDate) {
  if (!symbol) return;
  showLoading(`Cargando ${symbol.toUpperCase()}...`);

  try {
    const result = await api.getHistory(symbol, { period1: fromDate, period2: toDate, interval: '1d' });

    if (result.error) {
      throw new Error(result.error);
    }

    hideLoading();
    state.errorState.classList.remove('visible');
    state.emptyState.style.display = 'none';

    state.currentSymbol = symbol.toUpperCase();
    state.currentData = result.data;

    updateStockInfo(result);
    state.statsPanel.update(result);
    state.chart.setData(result.data);
    state.toolbar.setTitle(`${result.meta.shortName || result.meta.longName || symbol.toUpperCase()} (${symbol.toUpperCase()})`);

    state.stockInfoBar.style.display = 'grid';
    state.statsPanel.container.style.display = 'grid';
    state.toolbar.setSymbol(symbol);

  } catch (error) {
    console.error('Error loading stock data:', error);
    showError('Error al cargar datos', error.message);
    state.stockInfoBar.style.display = 'none';
    state.statsPanel.container.style.display = 'none';
  }
}

function init() {
  state.loadingOverlay = document.getElementById('loadingOverlay');
  state.loadingText = document.getElementById('loadingText');
  state.errorState = document.getElementById('errorState');
  state.errorTitle = document.getElementById('errorTitle');
  state.errorMessage = document.getElementById('errorMessage');
  state.emptyState = document.getElementById('emptyState');
  state.stockInfoBar = document.getElementById('stockInfoBar');
  state.companyName = document.getElementById('companyName');
  state.companySymbol = document.getElementById('companySymbol');
  state.currentPrice = document.getElementById('currentPrice');
  state.priceChange = document.getElementById('priceChange');
  state.currency = document.getElementById('currency');
  state.dataPoints = document.getElementById('dataPoints');

  const chartContainer = document.getElementById('chart');
  const statsContainer = document.getElementById('statsPanel');
  const toolbarContainer = document.getElementById('toolbar');
  const selectorContainer = document.getElementById('stockSelector');

  state.chart = new Chart(chartContainer);
  state.statsPanel = new StatsPanel(statsContainer);
  state.toolbar = new Toolbar(toolbarContainer, {
    onTypeChange: (type) => state.chart.setType(type),
    onLoad: (symbol, from, to) => loadStockData(symbol, from, to),
  });
  state.stockSelector = new StockSelector(selectorContainer, (symbol) => {
    const from = state.toolbar.dateFrom.value;
    const to = state.toolbar.dateTo.value;
    loadStockData(symbol, from, to);
  });

  // Set default dates
  const today = new Date();
  const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
  state.toolbar.dateFrom.value = yearAgo.toISOString().split('T')[0];
  state.toolbar.dateTo.value = today.toISOString().split('T')[0];
}

document.addEventListener('DOMContentLoaded', init);
