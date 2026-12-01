const AdManager = {
  inPageLoaded: false,
  lastVignetteTime: 0,
  vignetteCooldownMs: 45000, // 45s minimum gap for natural transitions

  // Load Monetag In-Page Push (Zone 12261580) once on Lobby/Map
  initInPagePush() {
    if (this.inPageLoaded) return;
    if (location.protocol === 'file:') return; // Skip on local file:// preview
    this.inPageLoaded = true;
    try {
      (function(s) {
        s.dataset.zone = '12261580';
        s.src = 'https://nap5k.com/tag.min.js';
      })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));
    } catch {}
  },

  // Trigger Monetag Vignette Banner (Zone 12261606) at natural breakpoints or reward clicks
  triggerVignette(force = false) {
    if (location.protocol === 'file:') return;
    const now = Date.now();
    if (!force && (now - this.lastVignetteTime < this.vignetteCooldownMs)) return;
    this.lastVignetteTime = now;
    try {
      (function(s) {
        s.dataset.zone = '12261606';
        s.src = 'https://n6wxm.com/vignette.min.js';
      })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));
    } catch {}
  }
};
