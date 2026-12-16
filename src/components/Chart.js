import { createChart } from 'lightweight-charts';

export class Chart {
  constructor(container) {
    this.container = container;
    this.chart = null;
    this.candleSeries = null;
    this.lineSeries = null;
    this.areaSeries = null;
    this.volumeSeries = null;
    this.currentType = 'candlestick';
    this.currentData = null;
    this.init();
  }

  init() {
    const chartOptions = {
      layout: {
        background: { color: '#0e1117' },
        textColor: '#e6edf3',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(48, 54, 61, 0.5)' },
        horzLines: { color: 'rgba(48, 54, 61, 0.5)' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: '#58a6ff', width: 1, style: 2 },
        horzLine: { color: '#58a6ff', width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: '#30363d',
        scaleMargins: { top: 0.1, bottom: 0.15 },
        autoScale: true,
      },
      timeScale: {
        borderColor: '#30363d',
        timeVisible: true,
        secondsVisible: false,
        borderVisible: true,
        tickMarkFormatter: (time) => {
          const date = new Date(time * 1000);
          return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
        },
      },
      localization: {
        locale: 'es-ES',
        dateFormat: 'dd/MM/yyyy',
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { mouseWheel: true, pinch: true, axisDoubleClickReset: true, axisPressedMouseMove: { time: true, price: true } },
    };

    this.chart = createChart(this.container, chartOptions);

    this.candleSeries = this.chart.addCandlestickSeries({
      upColor: '#3fb950',
      downColor: '#f85149',
      borderUpColor: '#3fb950',
      borderDownColor: '#f85149',
      wickUpColor: '#3fb950',
      wickDownColor: '#f85149',
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
      visible: true,
    });

    this.lineSeries = this.chart.addLineSeries({
      color: '#58a6ff',
      lineWidth: 2,
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
      visible: false,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: '#58a6ff',
      crosshairMarkerBackgroundColor: '#0e1117',
    });

    this.areaSeries = this.chart.addAreaSeries({
      topColor: 'rgba(88, 166, 255, 0.4)',
      bottomColor: 'rgba(88, 166, 255, 0.05)',
      lineColor: '#58a6ff',
      lineWidth: 2,
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
      visible: false,
      crosshairMarkerVisible: true,
    });

    this.volumeSeries = this.chart.addHistogramSeries({
      color: '#58a6ff',
      priceFormat: { type: 'volume', precision: 0 },
      priceScaleId: 'volume',
      visible: false,
    });

    this.chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
      borderVisible: false,
      borderColor: '#30363d',
    });

    this.chart.subscribeCrosshairMove((param) => {
      if (param.time && param.seriesData) {
        this.updateTooltip(param);
      }
    });

    window.addEventListener('resize', () => {
      this.chart.resize(window.innerWidth, window.innerHeight - 200);
    });
  }

  setType(type) {
    this.currentType = type;
    this.candleSeries.applyOptions({ visible: false });
    this.lineSeries.applyOptions({ visible: false });
    this.areaSeries.applyOptions({ visible: false });
    this.volumeSeries.applyOptions({ visible: false });

    switch (type) {
      case 'candlestick':
        this.candleSeries.applyOptions({ visible: true });
        this.volumeSeries.applyOptions({ visible: true });
        break;
      case 'line':
        this.lineSeries.applyOptions({ visible: true });
        break;
      case 'area':
        this.areaSeries.applyOptions({ visible: true });
        break;
    }

    if (this.currentData) {
      this.setData(this.currentData);
    }
  }

  setData(data) {
    if (!data || data.length === 0) return;

    this.currentData = data;

    const candleData = data.map(d => ({
      time: d.time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    const lineData = data.map(d => ({
      time: d.time,
      value: d.close,
    }));

    const volumeData = data.map(d => ({
      time: d.time,
      value: d.volume,
      color: d.close >= d.open ? 'rgba(63, 185, 80, 0.7)' : 'rgba(248, 81, 73, 0.7)',
    }));

    this.candleSeries.setData(candleData);
    this.lineSeries.setData(lineData);
    this.areaSeries.setData(lineData);
    this.volumeSeries.setData(volumeData);

    this.chart.timeScale().fitContent();
  }

  updateTooltip(param) {
    // Custom tooltip logic can be added here
  }

  destroy() {
    if (this.chart) {
      this.chart.remove();
      this.chart = null;
    }
  }
}
