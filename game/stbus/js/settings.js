export class SettingsManager {
  constructor(saveSystem) {
    this.saveSystem = saveSystem;
    this.data = Object.assign({
      quality: 'auto',
      compactDash: 'full',
      lang: 'en',
      volMusic: 0.35,
      volEngine: 0.45,
      volHorn: 0.75,
      volEnv: 0.40,
      volUi: 0.65,
      steerMode: 'wheel',
      transmission: 'auto',
    }, saveSystem.loadSettings());
  }

  detectQuality() {
    const mem = navigator.deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;
    const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    if (mem <= 2 || cores <= 4) return 'low';
    if (isMobile && mem <= 4) return 'medium';
    return isMobile ? 'medium' : 'high';
  }

  getResolvedQuality() {
    return this.data.quality === 'auto' ? this.detectQuality() : this.data.quality;
  }

  getQualityProfile() {
    const q = this.getResolvedQuality();
    const dpr = window.devicePixelRatio || 1;
    const map = {
      low: { tier: 'low', pixelRatio: Math.min(dpr, 1.0), shadows: false, shadowSize: 512, trafficScale: 0.55, rainCount: 120, drawDist: 260, antialias: false },
      medium: { tier: 'medium', pixelRatio: Math.min(dpr, 1.25), shadows: true, shadowSize: 1024, trafficScale: 0.9, rainCount: 300, drawDist: 380, antialias: false },
      high: { tier: 'high', pixelRatio: Math.min(dpr, 1.6), shadows: true, shadowSize: 2048, trafficScale: 1.2, rainCount: 550, drawDist: 520, antialias: true },
      ultra: { tier: 'ultra', pixelRatio: Math.min(dpr, 2.0), shadows: true, shadowSize: 2048, trafficScale: 1.5, rainCount: 800, drawDist: 660, antialias: true },
    };
    return map[q] || map.medium;
  }

  update(partial) {
    Object.assign(this.data, partial);
    this.saveSystem.saveSettings(this.data);
  }
}
