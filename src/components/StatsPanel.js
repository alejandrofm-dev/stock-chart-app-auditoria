import { formatPrice, formatNumber } from '../utils/formatters.js';

export class StatsPanel {
  constructor(container) {
    this.container = container;
    this.render();
  }

  render() {
    this.container.innerHTML = `
      <div class="stats-panel">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Apertura</span>
            <span class="stat-value" id="statOpen">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Máximo</span>
            <span class="stat-value" id="statHigh">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Mínimo</span>
            <span class="stat-value" id="statLow">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Cierre</span>
            <span class="stat-value" id="statClose">—</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Volumen</span>
            <span class="stat-value" id="statVolume">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Vol. Promedio</span>
            <span class="stat-value" id="statAvgVolume">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Máx. 52 sem</span>
            <span class="stat-value" id="statHigh52">—</span>
          </div>
          <div class="stat-header">
            <span class="stat-label">Mín. 52 sem</span>
            <span class="stat-value" id="statLow52">—</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Rango Período</span>
            <span class="stat-value" id="statRange">—</span>
          </div>
        </div>
      </div>
    `;
    this.elements = {
      statOpen: this.container.querySelector('#statOpen'),
      statHigh: this.container.querySelector('#statHigh'),
      statLow: this.container.querySelector('#statLow'),
      statClose: this.container.querySelector('#statClose'),
      statVolume: this.container.querySelector('#statVolume'),
      statAvgVolume: this.container.querySelector('#statAvgVolume'),
      statHigh52: this.container.querySelector('#statHigh52'),
      statLow52: this.container.querySelector('#statLow52'),
      statRange: this.container.querySelector('#statRange'),
    };
  }

  update(result) {
    const data = result.data;
    if (!data || data.length === 0) return;

    const last = data[data.length - 1];
    const first = data[0];

    let high = -Infinity, low = Infinity, totalVolume = 0;
    data.forEach(d => {
      if (d.high > high) high = d.high;
      if (d.low < low) low = d.low;
      totalVolume += d.volume;
    });
    const avgVolume = totalVolume / data.length;
    const range = high - low;
    const rangePct = ((range / low) * 100).toFixed(2);

    this.elements.statOpen.textContent = formatPrice(last.open, result.meta.currency);
    this.elements.statHigh.textContent = formatPrice(high, result.meta.currency);
    this.elements.statLow.textContent = formatPrice(low, result.meta.currency);
    this.elements.statClose.textContent = formatPrice(last.close, result.meta.currency);
    this.elements.statVolume.textContent = formatNumber(last.volume, 0);
    this.elements.statAvgVolume.textContent = formatNumber(avgVolume, 0);
    this.elements.statHigh52.textContent = formatPrice(high, result.meta.currency);
    this.elements.statLow52.textContent = formatPrice(low, result.meta.currency);
    this.elements.statRange.textContent = `${formatPrice(range, result.meta.currency)} (${rangePct}%)`;
  }
}
