export class SettingsManager {
  constructor(saveSystem) {
    this.saveSystem = saveSystem;
    this.data = saveSystem.loadSettings();
  }

  getQualityProfile() {
    const map = {
      low: { pixelRatio: 1.0, shadows: false, shadowSize: 512, trafficScale: 0.5, rainCount: 150, drawDist: 280 },
      medium: { pixelRatio: Math.min(window.devicePixelRatio || 1, 1.4), shadows: true, shadowSize: 1024, trafficScale: 1.0, rainCount: 400, drawDist: 420 },
      high: { pixelRatio: Math.min(window.devicePixelRatio || 1, 1.8), shadows: true, shadowSize: 2048, trafficScale: 1.3, rainCount: 700, drawDist: 560 },
      ultra: { pixelRatio: Math.min(window.devicePixelRatio || 1, 2.0), shadows: true, shadowSize: 2048, trafficScale: 1.6, rainCount: 1000, drawDist: 700 },
    };
    return map[this.data.quality] || map.medium;
  }

  update(partial) {
    Object.assign(this.data, partial);
    this.saveSystem.saveSettings(this.data);
  }
}
