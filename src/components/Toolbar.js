export class Toolbar {
  constructor(container, { onTypeChange, onLoad, onDateChange }) {
    this.container = container;
    this.onTypeChange = onTypeChange;
    this.onLoad = onLoad;
    this.onDateChange = onDateChange;
    this.currentType = 'candlestick';
    this.render();
    this.bindEvents();
  }

  render() {
    const today = new Date();
    const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
    
    this.container.innerHTML = `
      <div class="chart-header">
        <h2 class="chart-title" id="chartTitle">Selecciona una acción</h2>
        <div class="chart-actions">
          <button class="chart-type-btn active" data-type="candlestick">Velas</button>
          <button class="chart-type-btn" data-type="line">Línea</button>
          <button class="chart-type-btn" data-type="area">Área</button>
        </div>
      </div>
      <div class="date-range">
        <div class="date-input-group">
          <label for="dateFrom">Desde</label>
          <input type="date" id="dateFrom" class="date-input" value="${yearAgo.toISOString().split('T')[0]}">
        </div>
        <span class="date-separator">—</span>
        <div class="date-input-group">
          <label for="dateTo">Hasta</label>
          <input type="date" id="dateTo" class="date-input" value="${today.toISOString().split('T')[0]}">
        </div>
        <button class="btn btn-primary" id="loadBtn">Cargar</button>
      </div>
    `;
    this.typeBtns = this.container.querySelectorAll('.chart-type-btn');
    this.dateFrom = this.container.querySelector('#dateFrom');
    this.dateTo = this.container.querySelector('#dateTo');
    this.loadBtn = this.container.querySelector('#loadBtn');
    this.titleEl = this.container.querySelector('#chartTitle');
  }

  bindEvents() {
    this.typeBtns.forEach(btn => {
      btn.addEventListener('click', () => this.setType(btn.dataset.type));
    });

    this.loadBtn.addEventListener('click', () => {
      const symbol = this.getSymbol();
      const from = this.dateFrom.value;
      const to = this.dateTo.value;
      if (symbol && this.onLoad) this.onLoad(symbol, from, to);
    });

    this.dateFrom.addEventListener('change', () => {
      if (this.onDateChange) this.onDateChange(this.dateFrom.value, this.dateTo.value);
    });
    this.dateTo.addEventListener('change', () => {
      if (this.onDateChange) this.onDateChange(this.dateFrom.value, this.dateTo.value);
    });
  }

  setType(type) {
    this.currentType = type;
    this.typeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.type === type));
    if (this.onTypeChange) this.onTypeChange(type);
  }

  setTitle(title) {
    this.titleEl.textContent = title;
  }

  getSymbol() {
    // This will be set by the main app via the stock selector
    return this.container.dataset.symbol || '';
  }

  setSymbol(symbol) {
    this.container.dataset.symbol = symbol;
  }
}
