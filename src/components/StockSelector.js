import { api } from '../services/api.js';

export class StockSelector {
  constructor(container, onSelect) {
    this.container = container;
    this.onSelect = onSelect;
    this.suggestions = [];
    this.selectedIndex = -1;
    this.debounceTimer = null;
    this.render();
    this.bindEvents();
    this.loadPopularStocks();
  }

  render() {
    this.container.innerHTML = `
      <div class="stock-selector">
        <span class="search-icon">🔍</span>
        <input type="text" class="search-input" placeholder="Buscar acción (ej: AAPL, Tesla)..." autocomplete="off">
        <div class="suggestions"></div>
      </div>
    `;
    this.input = this.container.querySelector('.search-input');
    this.suggestionsEl = this.container.querySelector('.suggestions');
  }

  bindEvents() {
    this.input.addEventListener('input', (e) => this.onInput(e.target.value.trim()));
    this.input.addEventListener('focus', () => this.onInput(this.input.value.trim()));
    this.input.addEventListener('keydown', (e) => this.onKeydown(e));
    document.addEventListener('click', (e) => {
      if (!this.container.contains(e.target)) this.closeSuggestions();
    });
  }

  async loadPopularStocks() {
    try {
      const stocks = await api.getStocks();
      this.suggestions = stocks;
    } catch (error) {
      console.error('Error loading popular stocks:', error);
    }
  }

  onInput(query) {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.fetchSuggestions(query), 200);
  }

  async fetchSuggestions(query) {
    if (!query || query.length < 1) {
      this.renderSuggestions(this.suggestions.slice(0, 10));
      return;
    }
    try {
      const data = await api.searchStocks(query);
      this.renderSuggestions(data);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  }

  renderSuggestions(suggestions) {
    if (suggestions.length === 0) {
      this.suggestionsEl.innerHTML = '<div class="suggestion-item" style="justify-content:center;color:var(--text-muted);">No se encontraron resultados</div>';
      this.suggestionsEl.classList.add('open');
      return;
    }
    this.suggestionsEl.innerHTML = suggestions.map((stock, index) => `
      <div class="suggestion-item" data-index="${index}" data-symbol="${stock.symbol}">
        <span class="suggestion-symbol">${stock.symbol}</span>
        <span class="suggestion-name">${stock.name}</span>
      </div>
    `).join('');
    this.suggestionsEl.classList.add('open');
    this.selectedIndex = -1;

    this.suggestionsEl.querySelectorAll('.suggestion-item').forEach(item => {
      item.addEventListener('click', () => this.selectSuggestion(item.dataset.symbol));
      item.addEventListener('mouseenter', () => this.highlightSuggestion(parseInt(item.dataset.index)));
    });
  }

  highlightSuggestion(index) {
    const items = this.suggestionsEl.querySelectorAll('.suggestion-item');
    items.forEach((item, i) => item.classList.toggle('highlighted', i === index));
    this.selectedIndex = index;
  }

  onKeydown(e) {
    const items = this.suggestionsEl.querySelectorAll('.suggestion-item');
    if (!this.suggestionsEl.classList.contains('open') || items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(this.selectedIndex + 1, items.length - 1);
      this.highlightSuggestion(next);
      items[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(this.selectedIndex - 1, 0);
      this.highlightSuggestion(prev);
      items[prev]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (this.selectedIndex >= 0) {
        this.selectSuggestion(items[this.selectedIndex].dataset.symbol);
      } else if (this.input.value.trim()) {
        this.handleEnter();
      }
    } else if (e.key === 'Escape') {
      this.closeSuggestions();
    }
  }

  selectSuggestion(symbol) {
    this.input.value = symbol;
    this.closeSuggestions();
    this.input.focus();
    if (this.onSelect) this.onSelect(symbol);
  }

  handleEnter() {
    const symbol = this.input.value.trim().toUpperCase();
    if (symbol && this.onSelect) this.onSelect(symbol);
  }

  closeSuggestions() {
    this.suggestionsEl.classList.remove('open');
    this.selectedIndex = -1;
  }

  getValue() {
    return this.input.value.trim().toUpperCase();
  }
}
