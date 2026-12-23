(() => {
    'use strict';

    // =========================================================
    // 1. REAL FRUITS & CHOCOLATES PNG SPRITE LOADER
    // =========================================================
    const SPRITE_URLS = {
      0: "./assets/sprite_red.png",
      1: "./assets/sprite_orange.png",
      2: "./assets/sprite_yellow.png",
      3: "./assets/sprite_green.png",
      4: "./assets/sprite_blue.png",
      5: "./assets/sprite_purple.png",
      bomb: "./assets/sprite_bomb.png"
    };

    const SPRITES = {};
    Object.keys(SPRITE_URLS).forEach(k => {
      const img = new Image();
      img.src = SPRITE_URLS[k];
      SPRITES[k] = img;
    });

    // =========================================================
    // 2. AMBIENT BACKGROUND BUBBLES
    // =========================================================
    const bgBubbles = document.getElementById('bgBubbles');
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('div');
      b.className = 'bubble';
      const size = 24 + Math.random() * 64;
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = (Math.random() * 100) + '%';
      b.style.animationDuration = (10 + Math.random() * 14) + 's';
      b.style.animationDelay = (-Math.random() * 18) + 's';
      bgBubbles.appendChild(b);
    }

    // =========================================================
    // 3. WEB AUDIO API SYNTHESIZED SFX & MUSIC ENGINE
    // =========================================================
    class CandyAudio {
      constructor() {
        this.ctx = null;
        this.sfxOn = true;
        this.musicOn = false;
        this.musicTimer = null;
        this.musicStep = 0;
        this.cascadeNotes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98];
      }

      unlock() {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }

      tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slideTo = null) {
        if (!this.sfxOn) return;
        this.unlock();
        if (!this.ctx) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      noiseBurst(dur, vol = 0.12, delay = 0, highpass = 1200) {
        if (!this.sfxOn) return;
        this.unlock();
        if (!this.ctx) return;
        const now = this.ctx.currentTime + delay;
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(highpass, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
      }

      playSelect() { this.tone(540, 0.07, 'sine', 0.11, 0, 720); }
      playSwap() { this.tone(360, 0.09, 'triangle', 0.12, 0, 560); }
      playInvalid() {
        this.tone(210, 0.11, 'sawtooth', 0.09, 0, 140);
        this.tone(175, 0.12, 'triangle', 0.1, 0.09, 120);
      }
      playMatch(comboIdx) {
        const idx = Math.min(comboIdx, this.cascadeNotes.length - 1);
        const base = this.cascadeNotes[idx];
        this.tone(base, 0.18, 'sine', 0.16, 0);
        this.tone(base * 1.5, 0.14, 'triangle', 0.09, 0.03);
        this.noiseBurst(0.06, 0.06, 0, 2400);
      }
      playSpecialCreate(kind) {
        if (kind === 'bomb') {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
            this.tone(n, 0.24, 'triangle', 0.13, i * 0.045);
          });
        } else {
          this.tone(660, 0.14, 'triangle', 0.14, 0, 990);
          this.tone(990, 0.2, 'sine', 0.12, 0.06, 1320);
        }
      }
      playStripedBlast() {
        this.tone(980, 0.26, 'sawtooth', 0.1, 0, 220);
        this.tone(1400, 0.2, 'sine', 0.12, 0.02, 420);
        this.noiseBurst(0.18, 0.11, 0, 1600);
      }
      playWrappedBlast() {
        this.tone(150, 0.3, 'sine', 0.22, 0, 48);
        this.tone(280, 0.22, 'triangle', 0.14, 0.02, 85);
        this.noiseBurst(0.24, 0.16, 0, 500);
      }
      playColorBombZap() {
        this.tone(320, 0.35, 'sawtooth', 0.1, 0, 1280);
        this.tone(880, 0.28, 'sine', 0.13, 0.05, 1760);
        this.noiseBurst(0.28, 0.11, 0.04, 2800);
      }
      playBlockerBreak() {
        this.tone(420, 0.09, 'square', 0.07, 0, 240);
        this.noiseBurst(0.1, 0.1, 0, 1800);
      }
      playCallout(level) {
        const chords = [
          [523.25, 659.25, 783.99],
          [587.33, 739.99, 880.0],
          [659.25, 830.61, 987.77, 1318.5],
          [523.25, 659.25, 783.99, 1046.5, 1567.98]
        ];
        const ch = chords[Math.min(level, chords.length - 1)];
        ch.forEach((f, i) => this.tone(f, 0.38, 'triangle', 0.11, i * 0.05));
      }
      playStar(num) {
        const f = [783.99, 987.77, 1174.66][Math.min(num - 1, 2)];
        this.tone(f, 0.28, 'sine', 0.16, 0);
        this.tone(f * 1.5, 0.26, 'triangle', 0.1, 0.05);
      }
      playWin() {
        const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
        seq.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.14, times[i]));
      }
      playLose() {
        [392, 349.23, 329.63, 261.63].forEach((f, i) => {
          this.tone(f, 0.28, 'triangle', 0.12, i * 0.16, f * 0.94);
        });
      }
      toggleMusic() {
        this.musicOn = !this.musicOn;
        if (this.musicOn) { this.unlock(); this.startMusicLoop(); }
        else this.stopMusicLoop();
        return this.musicOn;
      }
      startMusicLoop() {
        this.stopMusicLoop();
        const melody = [
          523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
          523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0,
          659.25, 783.99, 880.0, 783.99, 1046.5, 880.0, 783.99, 659.25,
          587.33, 659.25, 783.99, 587.33, 523.25, 0, 0, 0
        ];
        this.musicTimer = setInterval(() => {
          if (!this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
          const note = melody[this.musicStep % melody.length];
          this.musicStep++;
          if (note > 0) {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(note, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.28);
          }
        }, 280);
      }
      stopMusicLoop() {
        if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
      }
    }

    const audio = new CandyAudio();

    // =========================================================
    // 3B. VAST VIDEO AD MANAGER (REWARDED & INTERSTITIAL)
    // =========================================================
    const VAST_TAG_URL = 'https://enchantingboss.com/dCm.FZzcdqGmNnvJZcGqUZ/Ie/m/9Eu/ZVUKltk/PYTXcZ2/MPjacO0GMiDOUPtXN/zwYbyhNCzzQfw/OxStZ_suamW_1Tp/dCDF0vxi';

    class VastAdManager {
      constructor(tagUrl) {
        this.tagUrl = tagUrl;
        this.modal = document.getElementById('modalVastAd');
        this.video = document.getElementById('vastVideo');
        this.fallbackEl = document.getElementById('adFallbackMsg');
        this.closeBtn = document.getElementById('btnAdClose');
        this.titleEl = document.getElementById('adTitleLabel');
        this.subEl = document.getElementById('adSubLabel');
        this.ctaLink = document.getElementById('adCtaLink');
        this.levelsWonSinceAd = 0;
        this.lastAdTime = 0;
        this.active = false;
        this.timerId = null;
        this.onFinish = null;
        this.rewardGranted = false;
        this.trackers = {};
        this.firedEvents = new Set();

        this.closeBtn.addEventListener('click', () => {
          if (this.closeBtn.disabled) return;
          this.fireTrack('skip');
          this.close(this.rewardGranted);
        });
      }

      ping(url) {
        if (!url || !url.startsWith('http')) return;
        try {
          const img = new Image();
          img.referrerPolicy = 'no-referrer';
          img.src = url;
        } catch (_) {}
      }

      fireTrack(evt) {
        if (this.firedEvents.has(evt)) return;
        this.firedEvents.add(evt);
        (this.trackers[evt] || []).forEach(u => this.ping(u));
      }

      async fetchVastXml(url, depth = 0) {
        if (depth > 3) return null;
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 5500);
        try {
          const res = await fetch(url, { mode: 'cors', signal: ctrl.signal });
          clearTimeout(to);
          if (!res.ok) return null;
          const xmlText = await res.text();
          const doc = new DOMParser().parseFromString(xmlText, 'text/xml');

          // Collect impressions & tracking events at this hop
          const impressions = Array.from(doc.querySelectorAll('Impression')).map(n => n.textContent.trim()).filter(Boolean);
          const trackers = {};
          doc.querySelectorAll('Tracking').forEach(n => {
            const ev = n.getAttribute('event');
            const u = n.textContent.trim();
            if (ev && u) (trackers[ev] = trackers[ev] || []).push(u);
          });

          // Handle VAST Wrapper redirect
          const wrapperUri = doc.querySelector('VASTAdTagURI')?.textContent?.trim();
          if (wrapperUri) {
            const child = await this.fetchVastXml(wrapperUri, depth + 1);
            if (!child) return null;
            child.impressions = [...impressions, ...child.impressions];
            Object.keys(trackers).forEach(k => {
              child.trackers[k] = [...(trackers[k] || []), ...(child.trackers[k] || [])];
            });
            return child;
          }

          // Extract playable MediaFile (prefer mp4/webm)
          const mediaNodes = Array.from(doc.querySelectorAll('MediaFile'));
          let bestMedia = null;
          for (const m of mediaNodes) {
            const type = (m.getAttribute('type') || '').toLowerCase();
            const src = m.textContent.trim();
            if (!src.startsWith('http')) continue;
            if (type.includes('mp4')) { bestMedia = src; break; }
            if (type.includes('webm') && !bestMedia) bestMedia = src;
          }
          if (!bestMedia && mediaNodes.length) {
            const raw = mediaNodes[0].textContent.trim();
            if (raw.startsWith('http')) bestMedia = raw;
          }

          const clickThrough = doc.querySelector('ClickThrough')?.textContent?.trim() || '';
          return { mediaUrl: bestMedia, clickThrough, impressions, trackers };
        } catch (_) {
          clearTimeout(to);
          return null;
        }
      }

      async show({ mode = 'interstitial', rewardLabel = 'Reward', onComplete = () => {} }) {
        if (this.active) return;
        this.active = true;
        this.onFinish = onComplete;
        this.rewardGranted = false;
        this.firedEvents = new Set();
        this.trackers = {};
        this.lastAdTime = Date.now();

        // Pause background music cleanly while ad plays
        this.wasMusicOn = audio.musicOn;
        if (this.wasMusicOn) audio.stopMusicLoop();

        this.titleEl.textContent = mode === 'rewarded' ? `🎁 ${rewardLabel}` : 'Sponsored Break';
        this.subEl.textContent = mode === 'rewarded' ? 'Watch to claim your reward!' : 'Candy Blast – STGames';
        this.ctaLink.style.display = 'none';
        this.video.style.display = 'none';
        this.video.pause();
        this.video.removeAttribute('src');
        this.fallbackEl.style.display = 'block';
        this.fallbackEl.textContent = 'Loading sponsored video...';

        let waitSecs = mode === 'rewarded' ? 6 : 5;
        this.closeBtn.disabled = true;
        this.closeBtn.textContent = mode === 'rewarded' ? `Reward in ${waitSecs}s` : `Skip in ${waitSecs}s`;
        this.modal.classList.add('open');

        // Start safe countdown so user is NEVER stuck even if network/CORS blocks VAST
        const startCountdown = (secs, isFallback = false) => {
          clearInterval(this.timerId);
          let rem = secs;
          this.closeBtn.disabled = true;
          this.closeBtn.textContent = mode === 'rewarded' ? `Reward in ${rem}s` : `Skip in ${rem}s`;
          this.timerId = setInterval(() => {
            rem--;
            if (rem <= 0) {
              clearInterval(this.timerId);
              this.rewardGranted = true;
              this.closeBtn.disabled = false;
              this.closeBtn.textContent = mode === 'rewarded' ? 'Claim Reward ✓' : 'Skip Ad ✕';
              if (isFallback && mode === 'interstitial') {
                this.close(true);
              }
            } else {
              this.closeBtn.textContent = mode === 'rewarded' ? `Reward in ${rem}s` : `Skip in ${rem}s`;
            }
          }, 1000);
        };

        const vast = await this.fetchVastXml(this.tagUrl);
        if (!this.active) return;

        if (vast && vast.mediaUrl) {
          this.trackers = vast.trackers || {};
          (vast.impressions || []).forEach(u => this.ping(u));

          if (vast.clickThrough && vast.clickThrough.startsWith('http')) {
            this.ctaLink.href = vast.clickThrough;
            this.ctaLink.style.display = 'inline-flex';
          }

          this.fallbackEl.style.display = 'none';
          this.video.style.display = 'block';
          this.video.src = vast.mediaUrl;
          this.video.muted = false;

          this.video.ontimeupdate = () => {
            const d = this.video.duration || 0;
            const t = this.video.currentTime || 0;
            if (d > 0) {
              if (t > 0.2) this.fireTrack('start');
              if (t >= d * 0.25) this.fireTrack('firstQuartile');
              if (t >= d * 0.5) this.fireTrack('midpoint');
              if (t >= d * 0.75) this.fireTrack('thirdQuartile');
            }
          };

          this.video.onended = () => {
            this.fireTrack('complete');
            this.rewardGranted = true;
            this.close(true);
          };

          this.video.onerror = () => {
            this.video.style.display = 'none';
            this.fallbackEl.style.display = 'block';
            this.fallbackEl.textContent = mode === 'rewarded'
              ? '✨ Sponsor bonus unlocked! Tap Claim Reward.'
              : '🍬 Returning to Candy Blast – STGames...';
            startCountdown(2, true);
          };

          startCountdown(waitSecs, false);
          this.video.play().catch(() => {
            // Retry muted if browser blocks unmuted autoplay
            this.video.muted = true;
            this.video.play().catch(() => {
              this.video.onerror();
            });
          });
        } else {
          // Graceful fallback when offline / ad-blocked / no-fill
          this.fallbackEl.textContent = mode === 'rewarded'
            ? '🍬 Sponsor preview — your reward unlocks in a moment!'
            : '🍬 Candy Blast – STGames • Loading next stage...';
          startCountdown(mode === 'rewarded' ? 3 : 2, true);
        }
      }

      shouldShowInterstitial() {
        this.levelsWonSinceAd++;
        const cooldownOk = (Date.now() - this.lastAdTime) > 45000;
        if (this.levelsWonSinceAd >= 2 && cooldownOk) {
          this.levelsWonSinceAd = 0;
          return true;
        }
        return false;
      }

      close(rewarded) {
        if (!this.active) return;
        this.active = false;
        clearInterval(this.timerId);
        this.video.pause();
        this.video.ontimeupdate = null;
        this.video.onended = null;
        this.video.onerror = null;
        this.video.removeAttribute('src');
        this.modal.classList.remove('open');
        if (this.wasMusicOn && audio.musicOn) audio.startMusicLoop();
        const cb = this.onFinish;
        this.onFinish = null;
        if (cb) cb(rewarded);
      }
    }

    const vastAds = new VastAdManager(VAST_TAG_URL);

    // =========================================================
    // 4. FRUIT PALETTE & 15 HANDCRAFTED LEVELS
    // =========================================================
    const CANDY_COLORS = [
      { id: 0, name: 'Strawberry', main: '#ff2e55', light: '#ff8da3', dark: '#a80929' },
      { id: 1, name: 'Orange',     main: '#ff8c1a', light: '#ffd08a', dark: '#b34700' },
      { id: 2, name: 'Lemon',      main: '#ffd60a', light: '#fff6a6', dark: '#b58900' },
      { id: 3, name: 'Green Apple',main: '#22c55e', light: '#99f6b8', dark: '#117a37' },
      { id: 4, name: 'Blueberry',  main: '#0ea5e9', light: '#93e2ff', dark: '#035a8c' },
      { id: 5, name: 'Grapes',     main: '#a855f7', light: '#e2b8ff', dark: '#5e17a6' }
    ];

    const LEVELS = [
      { id: 1, name: 'Strawberry Meadow', type: 'score', moves: 18, colors: 5, targetScore: 1500, stars: [1500, 3200, 5200] },
      { id: 2, name: 'Jelly Garden', type: 'jelly', moves: 22, colors: 5, stars: [2200, 4200, 6500],
        jellyCoords: [[2,2],[2,3],[2,4],[2,5],[3,2],[3,3],[3,4],[3,5],[4,2],[4,3],[4,4],[4,5],[5,2],[5,3],[5,4],[5,5]] },
      { id: 3, name: 'Berry Harvest', type: 'order', moves: 22, colors: 5, stars: [2500, 4800, 7200], orders: { 0: 18, 4: 18 } },
      { id: 4, name: 'Frosting Wall', type: 'jelly', moves: 25, colors: 5, stars: [2800, 5400, 8000],
        frosting: [[3,1,1],[3,2,1],[3,3,1],[3,4,1],[3,5,1],[3,6,1]],
        jellyCoords: [[4,1],[4,2],[4,3],[4,4],[4,5],[4,6],[5,1],[5,2],[5,3],[5,4],[5,5],[5,6]] },
      { id: 5, name: 'Diamond Orchard', type: 'score', moves: 22, colors: 6, targetScore: 4500, stars: [4500, 7500, 11000],
        holes: [[0,0],[0,1],[1,0],[0,6],[0,7],[1,7],[6,0],[7,0],[7,1],[6,7],[7,6],[7,7]] },
      { id: 6, name: 'Double Jelly', type: 'jelly', moves: 26, colors: 5, stars: [3500, 6500, 9500],
        doubleJelly: [[2,2],[2,5],[3,3],[3,4],[4,3],[4,4],[5,2],[5,5]],
        jellyCoords: [[2,3],[2,4],[3,2],[3,5],[4,2],[4,5],[5,3],[5,4]] },
      { id: 7, name: 'Sugar Locks', type: 'order', moves: 25, colors: 6, stars: [3800, 6800, 10000],
        orders: { 2: 20, 3: 20, 5: 15 },
        locks: [[2,2],[2,5],[3,3],[3,4],[4,3],[4,4],[5,2],[5,5]] },
      { id: 8, name: 'Chocolate Fortress', type: 'jelly', moves: 28, colors: 6, stars: [4200, 7600, 11500],
        frosting: [[2,2,2],[2,5,2],[5,2,2],[5,5,2],[3,3,1],[3,4,1],[4,3,1],[4,4,1]],
        jellyCoords: [[1,1],[1,2],[1,5],[1,6],[6,1],[6,2],[6,5],[6,6],[3,1],[4,1],[3,6],[4,6]] },
      { id: 9, name: 'Rainbow Orchard', type: 'order', moves: 26, colors: 6, stars: [4800, 8200, 12000],
        orders: { 0: 22, 1: 22, 4: 22 }, holes: [[3,3],[3,4],[4,3],[4,4]] },
      { id: 10, name: 'Wafer Crossroads', type: 'jelly', moves: 28, colors: 6, stars: [5000, 8600, 12800],
        holes: [[0,0],[0,1],[1,0],[1,1],[0,6],[0,7],[1,6],[1,7],[6,0],[6,1],[7,0],[7,1],[6,6],[6,7],[7,6],[7,7]],
        doubleJelly: [[3,3],[3,4],[4,3],[4,4]],
        jellyCoords: [[2,3],[2,4],[5,3],[5,4],[3,2],[4,2],[3,5],[4,5]] },
      { id: 11, name: 'Caged Fruits', type: 'jelly', moves: 28, colors: 6, stars: [5200, 9000, 13500],
        locks: [[1,3],[1,4],[3,1],[4,1],[3,6],[4,6],[6,3],[6,4]],
        doubleJelly: [[2,2],[2,3],[2,4],[2,5],[5,2],[5,3],[5,4],[5,5]] },
      { id: 12, name: 'Caramel Cascade', type: 'score', moves: 24, colors: 6, targetScore: 8500, stars: [8500, 13000, 18000],
        frosting: [[0,3,2],[0,4,2],[7,3,2],[7,4,2],[3,0,1],[4,0,1],[3,7,1],[4,7,1]] },
      { id: 13, name: 'Citrus Storm', type: 'order', moves: 28, colors: 6, stars: [6000, 10000, 15000],
        orders: { 1: 26, 2: 26, 3: 26 },
        frosting: [[2,3,2],[2,4,2],[5,3,2],[5,4,2]], locks: [[3,2],[4,2],[3,5],[4,5]] },
      { id: 14, name: 'Frozen Kingdom', type: 'jelly', moves: 30, colors: 6, stars: [6500, 11000, 16500],
        frosting: [[1,1,2],[1,6,2],[6,1,2],[6,6,2],[3,3,2],[3,4,2],[4,3,2],[4,4,2]],
        doubleJelly: [[2,2],[2,3],[2,4],[2,5],[3,2],[3,5],[4,2],[4,5],[5,2],[5,3],[5,4],[5,5]] },
      { id: 15, name: 'Sugar Crown Finale', type: 'jelly', moves: 32, colors: 6, stars: [8000, 13500, 20000],
        holes: [[0,0],[0,7],[7,0],[7,7]],
        frosting: [[2,2,2],[2,5,2],[5,2,2],[5,5,2]],
        locks: [[3,3],[3,4],[4,3],[4,4]],
        doubleJelly: [[1,2],[1,3],[1,4],[1,5],[2,1],[2,6],[3,1],[3,6],[4,1],[4,6],[5,1],[5,6],[6,2],[6,3],[6,4],[6,5]] }
    ];

    // Winding Saga Map node positions (x in %, y in px from top; Level 1 at bottom -> Level 15 at Castle top!)
    const SAGA_POS = [
      { x: 26, y: 1460 }, // Lv 1
      { x: 58, y: 1375 }, // Lv 2
      { x: 76, y: 1275 }, // Lv 3
      { x: 46, y: 1185 }, // Lv 4
      { x: 24, y: 1090 }, // Lv 5
      { x: 56, y: 945  }, // Lv 6
      { x: 78, y: 845  }, // Lv 7
      { x: 48, y: 750  }, // Lv 8
      { x: 24, y: 655  }, // Lv 9
      { x: 52, y: 560  }, // Lv 10
      { x: 76, y: 415  }, // Lv 11
      { x: 46, y: 325  }, // Lv 12
      { x: 25, y: 235  }, // Lv 13
      { x: 58, y: 155  }, // Lv 14
      { x: 50, y: 72   }  // Lv 15 (Castle!)
    ];

    // =========================================================
    // 5. STORAGE & PROGRESS STATE
    // =========================================================
    const STORAGE_KEY = 'stgames_candy_blast_v1';
    let saveData = {
      unlocked: 1,
      stars: {},
      best: {},
      boosters: { hammer: 3, switch: 3, bomb: 2 }
    };

    function loadSave() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          saveData = {
            unlocked: Math.max(1, Math.min(LEVELS.length, parsed.unlocked || 1)),
            stars: parsed.stars || {},
            best: parsed.best || {},
            boosters: {
              hammer: parsed.boosters?.hammer ?? 3,
              switch: parsed.boosters?.switch ?? 3,
              bomb: parsed.boosters?.bomb ?? 2
            }
          };
        }
      } catch (_) {}
    }

    function persistSave() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getTotalStars() {
      return Object.values(saveData.stars).reduce((a, b) => a + b, 0);
    }

    loadSave();

    // =========================================================
    // 6. SCREEN ROUTING & SAGA MAP RENDERER
    // =========================================================
    const homeScreen = document.getElementById('homeScreen');
    const sagaScreen = document.getElementById('sagaScreen');
    const gameScreen = document.getElementById('gameScreen');
    const sagaScroll = document.getElementById('sagaScroll');
    const sagaRoadSvg = document.getElementById('sagaRoadSvg');
    const sagaNodesLayer = document.getElementById('sagaNodesLayer');
    const sagaAvatar = document.getElementById('sagaAvatar');

    let prePlayLevelIdx = 0;

    function updateStarPills() {
      const txt = `⭐ ${getTotalStars()} / ${LEVELS.length * 3}`;
      document.getElementById('homeStarsPill').textContent = txt;
      document.getElementById('sagaStarsPill').textContent = txt;
    }

    function showScreen(name, focusLevelId = null) {
      closeAllModals();
      homeScreen.classList.toggle('active', name === 'home');
      sagaScreen.classList.toggle('active', name === 'saga');
      gameScreen.classList.toggle('active', name === 'game');
      updateStarPills();

      if (name === 'saga') {
        renderSagaMap(focusLevelId || saveData.unlocked);
      } else if (name === 'game') {
        resizeBoard();
      }
    }

    function renderSagaMap(avatarTargetLevel = saveData.unlocked, animateFromLevel = null) {
      // Build SVG winding road path
      let fullPath = `M ${SAGA_POS[0].x} ${SAGA_POS[0].y}`;
      let litPath = `M ${SAGA_POS[0].x} ${SAGA_POS[0].y}`;

      for (let i = 1; i < SAGA_POS.length; i++) {
        const p0 = SAGA_POS[i - 1];
        const p1 = SAGA_POS[i];
        const cy = (p0.y + p1.y) / 2;
        const seg = ` C ${p0.x} ${cy}, ${p1.x} ${cy}, ${p1.x} ${p1.y}`;
        fullPath += seg;
        if (i < saveData.unlocked) litPath += seg;
      }

      sagaRoadSvg.innerHTML = `
        <path d="${fullPath}" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="5.2" stroke-linecap="round" />
        <path d="${fullPath}" fill="none" stroke="rgba(124,58,237,0.45)" stroke-width="3.2" stroke-dasharray="2.4 2.4" stroke-linecap="round" />
        <path d="${litPath}" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" />
      `;

      // Render 15 Level Nodes along the winding road
      sagaNodesLayer.innerHTML = '';
      LEVELS.forEach((lv, idx) => {
        const pos = SAGA_POS[idx];
        const locked = lv.id > saveData.unlocked;
        const cleared = (saveData.stars[lv.id] || 0) > 0;
        const isCurrent = lv.id === saveData.unlocked;

        const btn = document.createElement('button');
        btn.className = 'saga-node'
          + (locked ? ' locked' : '')
          + (cleared && !isCurrent ? ' cleared' : '')
          + (isCurrent ? ' current' : '');
        btn.style.left = pos.x + '%';
        btn.style.top = pos.y + 'px';
        btn.title = `Level ${lv.id}: ${lv.name}`;

        const st = saveData.stars[lv.id] || 0;
        btn.innerHTML = locked
          ? `<span class="saga-node-num">🔒</span><span class="saga-node-stars">${lv.id}</span>`
          : `<span class="saga-node-num">${lv.id}</span><span class="saga-node-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</span>`;

        if (!locked) {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playSelect();
            openPrePlayModal(idx);
          });
        }
        sagaNodesLayer.appendChild(btn);
      });

      // Position moving player avatar pin
      const targetIdx = Math.max(0, Math.min(LEVELS.length - 1, avatarTargetLevel - 1));
      const targetPos = SAGA_POS[targetIdx];

      if (animateFromLevel && animateFromLevel !== avatarTargetLevel) {
        const fromIdx = Math.max(0, Math.min(LEVELS.length - 1, animateFromLevel - 1));
        const fromPos = SAGA_POS[fromIdx];
        sagaAvatar.style.transition = 'none';
        sagaAvatar.style.left = fromPos.x + '%';
        sagaAvatar.style.top = fromPos.y + 'px';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            sagaAvatar.style.transition = '';
            sagaAvatar.style.left = targetPos.x + '%';
            sagaAvatar.style.top = targetPos.y + 'px';
          });
        });
      } else {
        sagaAvatar.style.left = targetPos.x + '%';
        sagaAvatar.style.top = targetPos.y + 'px';
      }

      // Smoothly scroll Saga Map to center current level
      setTimeout(() => {
        const viewH = sagaScroll.clientHeight || 520;
        sagaScroll.scrollTo({
          top: Math.max(0, targetPos.y - viewH * 0.56),
          behavior: 'smooth'
        });
      }, 60);
    }

    function openPrePlayModal(idx) {
      prePlayLevelIdx = idx;
      const lv = LEVELS[idx];
      const st = saveData.stars[lv.id] || 0;
      document.getElementById('preTitle').textContent = `Level ${lv.id}`;
      document.getElementById('preSub').textContent = lv.name;
      document.getElementById('preStars').textContent = '⭐'.repeat(st) + '☆'.repeat(3 - st);

      const info = document.getElementById('preInfo');
      info.innerHTML = '';
      const row1 = document.createElement('div');
      row1.style.cssText = 'font-family:Fredoka,sans-serif; font-size:15px; color:#4c1d95; font-weight:700;';
      if (lv.type === 'score') row1.textContent = `🎯 Reach ${lv.targetScore.toLocaleString()} pts in ${lv.moves} moves`;
      else if (lv.type === 'jelly') {
        const jCount = (lv.jellyCoords?.length || 0) + (lv.doubleJelly?.length || 0);
        row1.textContent = `🧊 Clear all ${jCount} Jelly tiles in ${lv.moves} moves`;
      } else if (lv.type === 'order') {
        row1.textContent = `🧺 Collect the Fruit Order in ${lv.moves} moves`;
      }
      info.appendChild(row1);

      if (lv.type === 'order' && lv.orders) {
        const fruitsRow = document.createElement('div');
        fruitsRow.style.cssText = 'display:flex; gap:12px; align-items:center; justify-content:center; margin-top:4px;';
        Object.keys(lv.orders).forEach(cid => {
          const span = document.createElement('span');
          span.className = 'obj-pill';
          const img = document.createElement('img');
          img.className = 'obj-fruit-icon';
          img.src = SPRITE_URLS[cid];
          img.alt = CANDY_COLORS[cid].name;
          span.appendChild(img);
          span.appendChild(document.createTextNode('×' + lv.orders[cid]));
          fruitsRow.appendChild(span);
        });
        info.appendChild(fruitsRow);
      }

      if (saveData.best[lv.id]) {
        const best = document.createElement('div');
        best.style.cssText = 'font-size:12px; color:#15803d; font-weight:700;';
        best.textContent = `🏆 Best Score: ${saveData.best[lv.id].toLocaleString()}`;
        info.appendChild(best);
      }

      document.getElementById('modalPrePlay').classList.add('open');
    }

    // =========================================================
    // 7. GAME ENGINE STATE
    // =========================================================
    const GRID = 8;
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const boardStage = document.getElementById('boardStage');
    const calloutLayer = document.getElementById('calloutLayer');

    let boardPx = 440;
    let cellSize = 55;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let currentLevelIdx = 0;
    let levelCfg = LEVELS[0];

    let holes = [];
    let jelly = [];
    let frosting = [];
    let locks = [];
    let grid = [];

    let nextCandyUid = 1;
    let score = 0;
    let movesLeft = 20;
    let ordersLeft = {};
    let comboCount = 0;
    let starsEarned = 0;

    let busy = false;
    let gameOver = false;

    let selectedCell = null;
    let dragStart = null;
    let activeBooster = null;
    let switchFirstCell = null;

    let hintCells = null;
    let idleTime = 0;
    let shakeTime = 0;
    let shakeMag = 0;

    let particles = [];
    let lasers = [];
    let lightnings = [];
    let shockwaves = [];
    let floatingTexts = [];

    let animFrameId = null;
    let lastTs = 0;
    let globalTime = 0;

    // =========================================================
    // 8. HUD & UI HELPERS
    // =========================================================
    const elMovesVal = document.getElementById('movesVal');
    const elMovesBox = document.getElementById('movesBox');
    const elScoreVal = document.getElementById('scoreVal');
    const elLevelTitle = document.getElementById('levelTitle');
    const elObjectiveItems = document.getElementById('objectiveItems');
    const elProgressFill = document.getElementById('progressFill');
    const elStarMarks = [
      document.getElementById('starMark1'),
      document.getElementById('starMark2'),
      document.getElementById('starMark3')
    ];
    const elBoosterBanner = document.getElementById('boosterBanner');
    const elToast = document.getElementById('toast');

    let toastTimer = null;
    function showToast(msg) {
      elToast.textContent = msg;
      elToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => elToast.classList.remove('show'), 2000);
    }

    function showCallout(text, audioTier = 0) {
      calloutLayer.innerHTML = '';
      const div = document.createElement('div');
      div.className = 'callout-text';
      div.textContent = text;
      calloutLayer.appendChild(div);
      audio.playCallout(audioTier);
    }

    function triggerShake(mag = 6, dur = 0.24) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, dur);
    }

    function syncAudioButtons() {
      ['btnSfx', 'btnHomeSfx'].forEach(id => {
        const el = document.getElementById(id);
        el.textContent = audio.sfxOn ? '🔊' : '🔇';
        el.classList.toggle('muted', !audio.sfxOn);
      });
      ['btnMusic', 'btnHomeMusic'].forEach(id => {
        const el = document.getElementById(id);
        el.classList.toggle('muted', !audio.musicOn);
      });
    }

    function updateBoosterUI() {
      document.getElementById('cntHammer').textContent = saveData.boosters.hammer;
      document.getElementById('cntSwitch').textContent = saveData.boosters.switch;
      document.getElementById('cntBomb').textContent = saveData.boosters.bomb;

      [['boostHammer', 'hammer'], ['boostSwitch', 'switch'], ['boostBomb', 'bomb']].forEach(([id, key]) => {
        const btn = document.getElementById(id);
        btn.classList.toggle('active', activeBooster === key);
        btn.classList.toggle('empty', saveData.boosters[key] <= 0);
      });

      if (activeBooster === 'hammer') {
        elBoosterBanner.textContent = '🔨 Tap any fruit or blocker to smash!';
        elBoosterBanner.classList.add('show');
      } else if (activeBooster === 'switch') {
        elBoosterBanner.textContent = switchFirstCell
          ? '🔀 Now tap an adjacent fruit to swap!'
          : '🔀 Tap two adjacent fruits to swap freely!';
        elBoosterBanner.classList.add('show');
      } else if (activeBooster === 'bomb') {
        elBoosterBanner.textContent = '🍫 Tap any fruit to turn into a Chocolate Bomb!';
        elBoosterBanner.classList.add('show');
      } else {
        elBoosterBanner.classList.remove('show');
      }
    }

    function countRemainingJelly() {
      let total = 0;
      for (let r = 0; r < GRID; r++)
        for (let c = 0; c < GRID; c++)
          if (jelly[r][c] > 0) total++;
      return total;
    }

    function updateHUD() {
      elMovesVal.textContent = movesLeft;
      elMovesBox.classList.toggle('moves-low', movesLeft <= 5 && !gameOver);
      elScoreVal.textContent = score.toLocaleString();

      const typeLabels = { score: 'Target Score', jelly: 'Clear Jelly', order: 'Fruit Order' };
      elLevelTitle.textContent = `Lv.${levelCfg.id} • ${levelCfg.name} (${typeLabels[levelCfg.type]})`;

      elObjectiveItems.innerHTML = '';
      if (levelCfg.type === 'score') {
        const done = score >= levelCfg.targetScore;
        const pill = document.createElement('span');
        pill.className = 'obj-pill' + (done ? ' done' : '');
        pill.textContent = done ? `✅ ${levelCfg.targetScore.toLocaleString()}` : `🎯 ${levelCfg.targetScore.toLocaleString()}`;
        elObjectiveItems.appendChild(pill);
      } else if (levelCfg.type === 'jelly') {
        const rem = countRemainingJelly();
        const pill = document.createElement('span');
        pill.className = 'obj-pill' + (rem === 0 ? ' done' : '');
        pill.textContent = rem === 0 ? '✅ Jelly Clear!' : `🧊 Jelly: ${rem}`;
        elObjectiveItems.appendChild(pill);
      } else if (levelCfg.type === 'order') {
        Object.keys(ordersLeft).forEach(k => {
          const cid = Number(k);
          const rem = Math.max(0, ordersLeft[cid]);
          const pill = document.createElement('span');
          pill.className = 'obj-pill' + (rem === 0 ? ' done' : '');
          const img = document.createElement('img');
          img.className = 'obj-fruit-icon';
          img.src = SPRITE_URLS[cid];
          img.alt = CANDY_COLORS[cid].name;
          pill.appendChild(img);
          pill.appendChild(document.createTextNode(rem === 0 ? '✓' : String(rem)));
          elObjectiveItems.appendChild(pill);
        });
      }

      const maxStar = levelCfg.stars[2];
      elProgressFill.style.width = Math.min(100, (score / maxStar) * 100) + '%';

      const s1Pos = Math.min(88, Math.max(18, (levelCfg.stars[0] / maxStar) * 100));
      const s2Pos = Math.min(92, Math.max(s1Pos + 12, (levelCfg.stars[1] / maxStar) * 100));
      elStarMarks[0].style.left = s1Pos + '%';
      elStarMarks[1].style.left = s2Pos + '%';
      elStarMarks[2].style.left = '96%';

      let newStars = 0;
      if (score >= levelCfg.stars[0]) newStars = 1;
      if (score >= levelCfg.stars[1]) newStars = 2;
      if (score >= levelCfg.stars[2]) newStars = 3;

      if (newStars > starsEarned) {
        starsEarned = newStars;
        audio.playStar(starsEarned);
      }

      for (let i = 0; i < 3; i++) {
        elStarMarks[i].classList.toggle('earned', i < starsEarned);
      }
    }

    function isObjectiveComplete() {
      if (levelCfg.type === 'score') return score >= levelCfg.targetScore;
      if (levelCfg.type === 'jelly') return countRemainingJelly() === 0;
      if (levelCfg.type === 'order') return Object.values(ordersLeft).every(v => v <= 0);
      return false;
    }

    // =========================================================
    // 9. BOARD INITIALIZATION & SHUFFLE
    // =========================================================
    function makeCandy(color, r, c, special = null, startRowOffset = 0) {
      return {
        id: nextCandyUid++,
        color,
        special,
        x: c * cellSize,
        y: (r + startRowOffset) * cellSize,
        tx: c * cellSize,
        ty: r * cellSize,
        scale: 1,
        wrappedPrimed: false
      };
    }

    function randColor() { return Math.floor(Math.random() * levelCfg.colors); }

    function startLevel(idx) {
      currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      levelCfg = LEVELS[currentLevelIdx];

      score = 0;
      movesLeft = levelCfg.moves;
      comboCount = 0;
      starsEarned = 0;
      busy = false;
      gameOver = false;
      selectedCell = null;
      dragStart = null;
      activeBooster = null;
      switchFirstCell = null;
      hintCells = null;
      idleTime = 0;

      particles = [];
      lasers = [];
      lightnings = [];
      shockwaves = [];
      floatingTexts = [];
      calloutLayer.innerHTML = '';

      ordersLeft = {};
      if (levelCfg.orders) {
        Object.keys(levelCfg.orders).forEach(k => { ordersLeft[Number(k)] = levelCfg.orders[k]; });
      }

      holes = Array.from({ length: GRID }, () => Array(GRID).fill(false));
      jelly = Array.from({ length: GRID }, () => Array(GRID).fill(0));
      frosting = Array.from({ length: GRID }, () => Array(GRID).fill(0));
      locks = Array.from({ length: GRID }, () => Array(GRID).fill(false));
      grid = Array.from({ length: GRID }, () => Array(GRID).fill(null));

      (levelCfg.holes || []).forEach(([r, c]) => { holes[r][c] = true; });
      (levelCfg.jellyCoords || []).forEach(([r, c]) => { if (!holes[r][c]) jelly[r][c] = 1; });
      (levelCfg.doubleJelly || []).forEach(([r, c]) => { if (!holes[r][c]) jelly[r][c] = 2; });
      (levelCfg.frosting || []).forEach(([r, c, hp]) => { if (!holes[r][c]) frosting[r][c] = hp; });
      (levelCfg.locks || []).forEach(([r, c]) => { if (!holes[r][c] && !frosting[r][c]) locks[r][c] = true; });

      showScreen('game');

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (holes[r][c] || frosting[r][c] > 0) continue;
          let color, tries = 0;
          do {
            color = randColor();
            tries++;
          } while (
            tries < 25 && (
              (c >= 2 && grid[r][c - 1]?.color === color && grid[r][c - 2]?.color === color) ||
              (r >= 2 && grid[r - 1][c]?.color === color && grid[r - 2][c]?.color === color)
            )
          );
          grid[r][c] = makeCandy(color, r, c, null, -(GRID - r) * 0.45);
        }
      }

      if (!findHintMove()) shuffleBoardImmediate();

      updateHUD();
      updateBoosterUI();
    }

    function shuffleBoardImmediate() {
      const slots = [], colors = [];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const item = grid[r][c];
          if (item && !item.special && !locks[r][c]) {
            slots.push([r, c]);
            colors.push(item.color);
          }
        }
      }
      for (let attempt = 0; attempt < 25; attempt++) {
        for (let i = colors.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [colors[i], colors[j]] = [colors[j], colors[i]];
        }
        slots.forEach(([r, c], idx) => { grid[r][c].color = colors[idx]; });
        if (findMatchGroups().length === 0 && findHintMove()) return;
      }
    }

    // =========================================================
    // 10. MATCH DETECTION & HINTS
    // =========================================================
    function inBounds(r, c) { return r >= 0 && r < GRID && c >= 0 && c < GRID; }

    function canSwapCell(r, c) {
      if (!inBounds(r, c)) return false;
      if (holes[r][c] || frosting[r][c] > 0 || locks[r][c]) return false;
      return !!grid[r][c];
    }

    function findMatchGroups() {
      const horizRuns = [], vertRuns = [];

      for (let r = 0; r < GRID; r++) {
        let c = 0;
        while (c < GRID) {
          const item = grid[r][c];
          if (!item || item.special === 'bomb') { c++; continue; }
          let end = c + 1;
          while (end < GRID && grid[r][end] && grid[r][end].special !== 'bomb' && grid[r][end].color === item.color) end++;
          if (end - c >= 3) {
            const cells = [];
            for (let k = c; k < end; k++) cells.push({ r, c: k });
            horizRuns.push({ color: item.color, dir: 'h', cells });
          }
          c = end;
        }
      }

      for (let c = 0; c < GRID; c++) {
        let r = 0;
        while (r < GRID) {
          const item = grid[r][c];
          if (!item || item.special === 'bomb') { r++; continue; }
          let end = r + 1;
          while (end < GRID && grid[end][c] && grid[end][c].special !== 'bomb' && grid[end][c].color === item.color) end++;
          if (end - r >= 3) {
            const cells = [];
            for (let k = r; k < end; k++) cells.push({ r: k, c });
            vertRuns.push({ color: item.color, dir: 'v', cells });
          }
          r = end;
        }
      }

      const allRuns = [...horizRuns, ...vertRuns];
      const used = new Array(allRuns.length).fill(false);
      const groups = [];

      for (let i = 0; i < allRuns.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        const queue = [allRuns[i]];
        const cellMap = new Map();
        let hasH = false, hasV = false, maxRunLen = 0;
        const color = allRuns[i].color;

        while (queue.length) {
          const cur = queue.shift();
          if (cur.dir === 'h') hasH = true;
          if (cur.dir === 'v') hasV = true;
          if (cur.cells.length > maxRunLen) maxRunLen = cur.cells.length;
          cur.cells.forEach(pt => cellMap.set(`${pt.r},${pt.c}`, pt));

          for (let j = 0; j < allRuns.length; j++) {
            if (used[j] || allRuns[j].color !== color) continue;
            if (allRuns[j].cells.some(pt => cellMap.has(`${pt.r},${pt.c}`))) {
              used[j] = true;
              queue.push(allRuns[j]);
            }
          }
        }

        groups.push({
          color,
          cells: Array.from(cellMap.values()),
          isLT: hasH && hasV,
          maxRunLen,
          primaryDir: hasH && !hasV ? 'h' : 'v'
        });
      }

      return groups;
    }

    function findHintMove() {
      const dirs = [[0, 1], [1, 0]];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (!canSwapCell(r, c)) continue;
          for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            if (!canSwapCell(nr, nc)) continue;
            const a = grid[r][c], b = grid[nr][nc];
            if (a.special === 'bomb' || b.special === 'bomb' || (a.special && b.special)) {
              return [{ r, c }, { r: nr, c: nc }];
            }
            grid[r][c] = b; grid[nr][nc] = a;
            const hasMatch = findMatchGroups().length > 0;
            grid[r][c] = a; grid[nr][nc] = b;
            if (hasMatch) return [{ r, c }, { r: nr, c: nc }];
          }
        }
      }
      return null;
    }

    // =========================================================
    // 11. FX SPAWNERS & RESOLUTION PIPELINE
    // =========================================================
    function cellCenter(r, c) { return { x: (c + 0.5) * cellSize, y: (r + 0.5) * cellSize }; }

    function spawnBurst(r, c, colorHex, count = 12, speed = 170) {
      const { x, y } = cellCenter(r, c);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.85);
        particles.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 45,
          r: 2.5 + Math.random() * 4.5, color: colorHex,
          life: 0.45 + Math.random() * 0.35, maxLife: 0.8
        });
      }
    }
    function spawnLaser(r, c, dir, colorHex) {
      const { x, y } = cellCenter(r, c);
      lasers.push({ x, y, dir, color: colorHex, life: 0.34, maxLife: 0.34 });
    }
    function spawnLightning(r1, c1, r2, c2, colorHex) {
      const p1 = cellCenter(r1, c1), p2 = cellCenter(r2, c2);
      lightnings.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, color: colorHex, life: 0.36, maxLife: 0.36 });
    }
    function spawnShockwave(r, c, maxRadius, colorHex) {
      const { x, y } = cellCenter(r, c);
      shockwaves.push({ x, y, maxRadius, color: colorHex, life: 0.42, maxLife: 0.42 });
    }
    function spawnFloatText(r, c, text, color = '#fff') {
      const { x, y } = cellCenter(r, c);
      floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }
    function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

    function addScore(pts, r, c) {
      score += pts;
      if (r !== undefined && c !== undefined) {
        spawnFloatText(r, c, `+${pts}`, pts >= 300 ? '#fde047' : '#ffffff');
      }
      updateHUD();
    }

    function damageJelly(r, c) {
      if (jelly[r][c] > 0) {
        jelly[r][c]--;
        audio.playBlockerBreak();
        spawnBurst(r, c, '#67e8f9', 8, 120);
        addScore(150);
      }
    }

    function damageFrostingCell(r, c) {
      if (frosting[r][c] > 0) {
        frosting[r][c]--;
        audio.playBlockerBreak();
        spawnBurst(r, c, '#f8fafc', 12, 150);
        addScore(100, r, c);
      }
    }

    function damageAdjacentFrosting(matchedCells) {
      const hit = new Set();
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      matchedCells.forEach(({ r, c }) => {
        dirs.forEach(([dr, dc]) => {
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && frosting[nr][nc] > 0) hit.add(`${nr},${nc}`);
        });
      });
      hit.forEach(key => {
        const [r, c] = key.split(',').map(Number);
        damageFrostingCell(r, c);
      });
    }

    function recordColorOrder(colorId) {
      if (levelCfg.type === 'order' && ordersLeft[colorId] > 0) ordersLeft[colorId]--;
    }

    function collectBlastCells(startCells, preserveMap = new Map()) {
      const toClear = new Map();
      const queue = [];

      const enqueue = (r, c, reason = 'normal') => {
        if (!inBounds(r, c) || holes[r][c]) return;
        if (frosting[r][c] > 0) {
          if (reason !== 'normal') damageFrostingCell(r, c);
          return;
        }
        const key = `${r},${c}`;
        if (preserveMap.has(key) || toClear.has(key)) return;

        if (locks[r][c]) {
          locks[r][c] = false;
          audio.playBlockerBreak();
          spawnBurst(r, c, '#cbd5e1', 10, 140);
          addScore(100, r, c);
          return;
        }

        const item = grid[r][c];
        if (!item) return;
        toClear.set(key, { r, c, item });
        queue.push({ r, c, item });
      };

      startCells.forEach(pt => enqueue(pt.r, pt.c, pt.reason || 'normal'));

      while (queue.length) {
        const { r, c, item } = queue.shift();
        const colHex = item.special === 'bomb' ? '#fde047' : CANDY_COLORS[item.color].main;

        if (item.special === 'h') {
          audio.playStripedBlast();
          spawnLaser(r, c, 'h', colHex);
          triggerShake(5, 0.18);
          for (let nc = 0; nc < GRID; nc++) enqueue(r, nc, 'blast');
        } else if (item.special === 'v') {
          audio.playStripedBlast();
          spawnLaser(r, c, 'v', colHex);
          triggerShake(5, 0.18);
          for (let nr = 0; nr < GRID; nr++) enqueue(nr, c, 'blast');
        } else if (item.special === 'wrap') {
          audio.playWrappedBlast();
          spawnShockwave(r, c, cellSize * 2.2, colHex);
          triggerShake(8, 0.24);
          for (let dr = -1; dr <= 1; dr++)
            for (let dc = -1; dc <= 1; dc++)
              enqueue(r + dr, c + dc, 'blast');
        } else if (item.special === 'bomb') {
          const counts = new Array(levelCfg.colors).fill(0);
          for (let rr = 0; rr < GRID; rr++)
            for (let cc = 0; cc < GRID; cc++)
              if (grid[rr][cc] && grid[rr][cc].special !== 'bomb') counts[grid[rr][cc].color]++;
          let bestColor = 0;
          for (let i = 1; i < counts.length; i++) if (counts[i] > counts[bestColor]) bestColor = i;
          audio.playColorBombZap();
          triggerShake(7, 0.25);
          for (let rr = 0; rr < GRID; rr++) {
            for (let cc = 0; cc < GRID; cc++) {
              if (grid[rr][cc] && grid[rr][cc].color === bestColor) {
                spawnLightning(r, c, rr, cc, CANDY_COLORS[bestColor].main);
                enqueue(rr, cc, 'blast');
              }
            }
          }
        }
      }

      return Array.from(toClear.values());
    }

    async function executeClearList(clearList, multiplier = 1) {
      if (!clearList.length) return;
      const wrappedFollowups = [];

      clearList.forEach(({ r, c, item }) => {
        const hex = item.special === 'bomb' ? '#f472b6' : CANDY_COLORS[item.color].main;
        spawnBurst(r, c, hex, item.special ? 16 : 9, item.special ? 200 : 145);
        damageJelly(r, c);
        if (item.special !== 'bomb') recordColorOrder(item.color);
        if (item.special === 'wrap' && !item.wrappedPrimed) {
          wrappedFollowups.push({ r, c, color: item.color });
        }
        grid[r][c] = null;
      });

      const basePts = clearList.length * 60 * multiplier;
      const mid = clearList[Math.floor(clearList.length / 2)];
      addScore(basePts, mid.r, mid.c);

      await sleep(160);

      if (wrappedFollowups.length) {
        await sleep(120);
        const secondSeeds = [];
        wrappedFollowups.forEach(({ r, c, color }) => {
          audio.playWrappedBlast();
          spawnShockwave(r, c, cellSize * 2.3, CANDY_COLORS[color].main);
          triggerShake(8, 0.25);
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (inBounds(r + dr, c + dc)) {
                damageJelly(r + dr, c + dc);
                secondSeeds.push({ r: r + dr, c: c + dc, reason: 'blast' });
              }
            }
          }
        });
        const extra = collectBlastCells(secondSeeds);
        if (extra.length) {
          extra.forEach(e => { if (e.item.special === 'wrap') e.item.wrappedPrimed = true; });
          await executeClearList(extra, multiplier + 1);
        }
      }
    }

    async function handleSpecialCombo(r1, c1, r2, c2) {
      const a = grid[r1][c1], b = grid[r2][c2];
      const sA = a.special, sB = b.special;

      if (sA === 'bomb' && sB === 'bomb') {
        showCallout('🌈 MEGA WIPE! 🌈', 3);
        audio.playColorBombZap();
        spawnShockwave(r2, c2, boardPx * 0.9, '#fde047');
        triggerShake(14, 0.45);
        grid[r1][c1] = null; grid[r2][c2] = null;
        const all = [];
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (!holes[r][c]) {
              if (frosting[r][c] > 0) damageFrostingCell(r, c);
              else if (grid[r][c]) all.push({ r, c, reason: 'blast' });
              damageJelly(r, c);
            }
          }
        }
        await executeClearList(collectBlastCells(all), 3);
        addScore(1500, r2, c2);
        return true;
      }

      if (sA === 'bomb' || sB === 'bomb') {
        const bombPos = sA === 'bomb' ? { r: r1, c: c1 } : { r: r2, c: c2 };
        const other = sA === 'bomb' ? b : a;
        const otherPos = sA === 'bomb' ? { r: r2, c: c2 } : { r: r1, c: c1 };
        const targetColor = other.color;
        const targetHex = CANDY_COLORS[targetColor].main;

        grid[bombPos.r][bombPos.c] = null;
        damageJelly(bombPos.r, bombPos.c);
        audio.playColorBombZap();
        triggerShake(9, 0.35);

        const targets = [];
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (grid[r][c] && grid[r][c].color === targetColor) {
              targets.push({ r, c });
              spawnLightning(bombPos.r, bombPos.c, r, c, targetHex);
            }
          }
        }

        if (other.special === 'h' || other.special === 'v') {
          showCallout('⚡ STRIPED STORM! ⚡', 3);
          targets.forEach(({ r, c }) => { grid[r][c].special = Math.random() < 0.5 ? 'h' : 'v'; });
          await sleep(360);
        } else if (other.special === 'wrap') {
          showCallout('💥 WRAPPED STORM! 💥', 3);
          targets.forEach(({ r, c }) => { grid[r][c].special = 'wrap'; });
          await sleep(360);
        } else {
          showCallout('🍫 CHOCO BLAST! 🍫', 2);
          await sleep(240);
        }

        const seeds = targets.map(t => ({ r: t.r, c: t.c, reason: 'blast' }));
        seeds.push({ r: otherPos.r, c: otherPos.c, reason: 'blast' });
        await executeClearList(collectBlastCells(seeds), 2);
        return true;
      }

      if ((sA === 'h' || sA === 'v') && (sB === 'h' || sB === 'v')) {
        showCallout('✨ CROSS BLAST! ✨', 1);
        audio.playStripedBlast();
        spawnLaser(r2, c2, 'h', '#f472b6');
        spawnLaser(r2, c2, 'v', '#38bdf8');
        triggerShake(8, 0.25);
        grid[r1][c1].special = null; grid[r2][c2].special = null;
        const seeds = [{ r: r1, c: c1, reason: 'blast' }, { r: r2, c: c2, reason: 'blast' }];
        for (let i = 0; i < GRID; i++) {
          seeds.push({ r: r2, c: i, reason: 'blast' });
          seeds.push({ r: i, c: c2, reason: 'blast' });
        }
        await executeClearList(collectBlastCells(seeds), 2);
        return true;
      }

      if (((sA === 'h' || sA === 'v') && sB === 'wrap') || (sA === 'wrap' && (sB === 'h' || sB === 'v'))) {
        showCallout('🔥 GIANT CROSS! 🔥', 3);
        audio.playStripedBlast();
        audio.playWrappedBlast();
        triggerShake(13, 0.4);
        grid[r1][c1].special = null; grid[r2][c2].special = null;
        const seeds = [];
        for (let d = -1; d <= 1; d++) {
          if (inBounds(r2 + d, c2)) {
            spawnLaser(r2 + d, c2, 'h', '#fb923c');
            for (let c = 0; c < GRID; c++) seeds.push({ r: r2 + d, c, reason: 'blast' });
          }
          if (inBounds(r2, c2 + d)) {
            spawnLaser(r2, c2 + d, 'v', '#facc15');
            for (let r = 0; r < GRID; r++) seeds.push({ r, c: c2 + d, reason: 'blast' });
          }
        }
        await executeClearList(collectBlastCells(seeds), 3);
        return true;
      }

      if (sA === 'wrap' && sB === 'wrap') {
        showCallout('💥 MEGA BOOM! 💥', 3);
        audio.playWrappedBlast();
        spawnShockwave(r2, c2, cellSize * 3.4, '#f43f5e');
        triggerShake(13, 0.38);
        grid[r1][c1].special = null; grid[r2][c2].special = null;
        const seeds = [];
        for (let dr = -2; dr <= 2; dr++)
          for (let dc = -2; dc <= 2; dc++)
            if (inBounds(r2 + dr, c2 + dc)) seeds.push({ r: r2 + dr, c: c2 + dc, reason: 'blast' });
        await executeClearList(collectBlastCells(seeds), 3);
        return true;
      }

      return false;
    }

    async function applyGravityAndRefill() {
      let moved = false;
      for (let c = 0; c < GRID; c++) {
        let writeR = GRID - 1;
        for (let r = GRID - 1; r >= 0; r--) {
          if (holes[r][c] || frosting[r][c] > 0) { writeR = r - 1; continue; }
          while (writeR > r && (holes[writeR][c] || frosting[writeR][c] > 0)) writeR--;
          if (grid[r][c]) {
            if (r !== writeR) {
              grid[writeR][c] = grid[r][c];
              grid[r][c] = null;
              grid[writeR][c].tx = c * cellSize;
              grid[writeR][c].ty = writeR * cellSize;
              moved = true;
            }
            writeR--;
          }
        }
        let spawnOffset = 1;
        for (let r = GRID - 1; r >= 0; r--) {
          if (!holes[r][c] && frosting[r][c] === 0 && !grid[r][c]) {
            grid[r][c] = makeCandy(randColor(), r, c, null, -(spawnOffset + 1.2));
            spawnOffset++;
            moved = true;
          }
        }
      }
      if (moved) await sleep(240);
    }

    async function resolveCascade(swapPivot = null, swapDir = 'h') {
      while (true) {
        const groups = findMatchGroups();
        if (!groups.length) break;

        comboCount++;
        audio.playMatch(comboCount - 1);

        const preserveMap = new Map();
        const seedCells = [];

        groups.forEach(g => {
          let newSpecial = null;
          if (g.maxRunLen >= 5) newSpecial = 'bomb';
          else if (g.isLT) newSpecial = 'wrap';
          else if (g.maxRunLen === 4) {
            newSpecial = (swapPivot && g.cells.some(p => p.r === swapPivot.r && p.c === swapPivot.c)) ? swapDir : g.primaryDir;
          }

          if (newSpecial) {
            const spawnPt = (swapPivot && g.cells.some(p => p.r === swapPivot.r && p.c === swapPivot.c))
              ? swapPivot : g.cells[Math.floor(g.cells.length / 2)];
            preserveMap.set(`${spawnPt.r},${spawnPt.c}`, { r: spawnPt.r, c: spawnPt.c, color: g.color, special: newSpecial });
            audio.playSpecialCreate(newSpecial);
          }

          g.cells.forEach(pt => seedCells.push({ r: pt.r, c: pt.c, reason: 'normal' }));
        });

        damageAdjacentFrosting(seedCells);
        await executeClearList(collectBlastCells(seedCells, preserveMap), comboCount);

        preserveMap.forEach(({ r, c, color, special }) => {
          damageJelly(r, c);
          if (locks[r][c]) locks[r][c] = false;
          grid[r][c] = makeCandy(color, r, c, special, 0);
          grid[r][c].scale = 1.35;
          spawnBurst(r, c, '#fde047', 14, 160);
        });

        if (comboCount === 2) showCallout('Sweet!', 0);
        else if (comboCount === 3) showCallout('Tasty!', 1);
        else if (comboCount === 4) showCallout('Delicious!', 2);
        else if (comboCount >= 5) showCallout('Divine!', 3);

        swapPivot = null;
        await applyGravityAndRefill();
      }
    }

    async function runSugarCrushFinale() {
      showCallout('🎉 SUGAR CRUSH! 🎉', 3);
      await sleep(750);

      while (movesLeft > 0) {
        movesLeft--;
        updateHUD();
        const candidates = [];
        for (let r = 0; r < GRID; r++)
          for (let c = 0; c < GRID; c++)
            if (grid[r][c] && !grid[r][c].special && !locks[r][c]) candidates.push({ r, c });

        if (candidates.length) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          grid[pick.r][pick.c].special = Math.random() < 0.5 ? 'h' : 'v';
          grid[pick.r][pick.c].scale = 1.35;
          audio.playSpecialCreate('h');
          spawnBurst(pick.r, pick.c, '#fde047', 10, 140);
          addScore(250, pick.r, pick.c);
          await sleep(160);
        } else {
          addScore(300);
          await sleep(100);
        }
      }

      const specials = [];
      for (let r = 0; r < GRID; r++)
        for (let c = 0; c < GRID; c++)
          if (grid[r][c] && grid[r][c].special) specials.push({ r, c, reason: 'blast' });

      if (specials.length) {
        await executeClearList(collectBlastCells(specials), 2);
        await applyGravityAndRefill();
        await resolveCascade();
      }
    }

    async function checkPostTurnState() {
      updateHUD();
      if (isObjectiveComplete()) {
        gameOver = true;
        if (movesLeft > 0) await runSugarCrushFinale();
        onLevelWin();
        return;
      }
      if (movesLeft <= 0) {
        gameOver = true;
        onLevelLose();
        return;
      }
      if (!findHintMove()) {
        showCallout('🔀 Shuffling!', 0);
        await sleep(550);
        shuffleBoardImmediate();
      }
    }

    async function attemptSwap(r1, c1, r2, c2, isFreeSwitch = false) {
      if (busy || gameOver) return;
      if (!canSwapCell(r1, c1) || !canSwapCell(r2, c2)) return;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

      busy = true;
      selectedCell = null;
      hintCells = null;
      idleTime = 0;

      const a = grid[r1][c1], b = grid[r2][c2];
      audio.playSwap();

      grid[r1][c1] = b; grid[r2][c2] = a;
      a.tx = c2 * cellSize; a.ty = r2 * cellSize;
      b.tx = c1 * cellSize; b.ty = r1 * cellSize;

      await sleep(175);

      const isSpecialPair = (a.special && b.special) || a.special === 'bomb' || b.special === 'bomb';
      const matches = findMatchGroups();

      if (!isSpecialPair && matches.length === 0 && !isFreeSwitch) {
        audio.playInvalid();
        grid[r1][c1] = a; grid[r2][c2] = b;
        a.tx = c1 * cellSize; a.ty = r1 * cellSize;
        b.tx = c2 * cellSize; b.ty = r2 * cellSize;
        await sleep(175);
        busy = false;
        return;
      }

      if (!isFreeSwitch) {
        movesLeft = Math.max(0, movesLeft - 1);
      } else {
        saveData.boosters.switch = Math.max(0, saveData.boosters.switch - 1);
        persistSave();
        activeBooster = null;
        switchFirstCell = null;
        updateBoosterUI();
      }

      comboCount = 0;
      updateHUD();

      const swapDir = r1 === r2 ? 'h' : 'v';
      if (isSpecialPair) {
        await handleSpecialCombo(r1, c1, r2, c2);
        await applyGravityAndRefill();
        await resolveCascade();
      } else if (matches.length > 0) {
        await resolveCascade({ r: r2, c: c2 }, swapDir);
      }

      await checkPostTurnState();
      busy = false;
    }

    // =========================================================
    // 12. BOOSTER ACTIONS
    // =========================================================
    async function applyBoosterAt(r, c) {
      if (busy || gameOver || !inBounds(r, c) || holes[r][c]) return;

      if (activeBooster === 'hammer') {
        if (!grid[r][c] && frosting[r][c] <= 0) return;
        busy = true;
        saveData.boosters.hammer = Math.max(0, saveData.boosters.hammer - 1);
        persistSave();
        activeBooster = null;
        updateBoosterUI();

        audio.playWrappedBlast();
        triggerShake(7, 0.22);

        if (frosting[r][c] > 0) damageFrostingCell(r, c);
        else await executeClearList(collectBlastCells([{ r, c, reason: 'blast' }]), 1);

        await applyGravityAndRefill();
        await resolveCascade();
        await checkPostTurnState();
        busy = false;
        return;
      }

      if (activeBooster === 'bomb') {
        const item = grid[r][c];
        if (!item || item.special === 'bomb' || locks[r][c]) {
          showToast('Tap a regular unlocked fruit!');
          return;
        }
        saveData.boosters.bomb = Math.max(0, saveData.boosters.bomb - 1);
        persistSave();
        activeBooster = null;
        updateBoosterUI();

        item.special = 'bomb';
        item.scale = 1.4;
        audio.playSpecialCreate('bomb');
        spawnBurst(r, c, '#fde047', 18, 180);
        showToast('🍫 Chocolate Color Bomb Ready!');
        return;
      }

      if (activeBooster === 'switch') {
        if (!canSwapCell(r, c)) { showToast('Pick an unlocked fruit!'); return; }
        if (!switchFirstCell) {
          switchFirstCell = { r, c };
          selectedCell = { r, c };
          audio.playSelect();
          updateBoosterUI();
        } else if (switchFirstCell.r === r && switchFirstCell.c === c) {
          switchFirstCell = null; selectedCell = null; updateBoosterUI();
        } else if (Math.abs(switchFirstCell.r - r) + Math.abs(switchFirstCell.c - c) === 1) {
          const prev = switchFirstCell;
          await attemptSwap(prev.r, prev.c, r, c, true);
        } else {
          switchFirstCell = { r, c };
          selectedCell = { r, c };
          audio.playSelect();
        }
      }
    }

    // =========================================================
    // 13. WIN / LOSE & MODALS
    // =========================================================
    let lastWinFromLevel = null;

    function closeAllModals() {
      document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
    }

    function onLevelWin() {
      audio.playWin();
      const earned = Math.max(1, starsEarned);
      const prevStars = saveData.stars[levelCfg.id] || 0;
      if (earned > prevStars) saveData.stars[levelCfg.id] = earned;
      if (score > (saveData.best[levelCfg.id] || 0)) saveData.best[levelCfg.id] = score;

      lastWinFromLevel = levelCfg.id;
      if (levelCfg.id >= saveData.unlocked && levelCfg.id < LEVELS.length) {
        saveData.unlocked = levelCfg.id + 1;
      }

      const rewardKeys = ['hammer', 'switch', 'bomb'];
      const rewardKey = rewardKeys[levelCfg.id % rewardKeys.length];
      saveData.boosters[rewardKey]++;
      persistSave();
      updateBoosterUI();
      updateStarPills();

      const rewardNames = { hammer: '🔨 +1 Lollipop Hammer', switch: '🔀 +1 Free Switch', bomb: '🍫 +1 Choco Bomb' };
      document.getElementById('winLevelLabel').textContent = `Level ${levelCfg.id} • ${levelCfg.name}`;
      document.getElementById('winStars').textContent = '⭐'.repeat(earned) + '☆'.repeat(3 - earned);
      document.getElementById('winScore').textContent = score.toLocaleString();
      document.getElementById('winReward').textContent = `Bonus Reward: ${rewardNames[rewardKey]}!`;
      document.getElementById('btnWinNext').style.display = currentLevelIdx < LEVELS.length - 1 ? 'inline-flex' : 'none';
      document.getElementById('modalWin').classList.add('open');
    }

    function onLevelLose() {
      audio.playLose();
      document.getElementById('loseScore').textContent = score.toLocaleString();
      let reason = 'Try creating Striped + Wrapped combos!';
      if (levelCfg.type === 'jelly') reason = `${countRemainingJelly()} jelly tile(s) left — so close!`;
      else if (levelCfg.type === 'score') reason = `Needed ${levelCfg.targetScore.toLocaleString()} points.`;
      document.getElementById('loseReason').textContent = reason;
      document.getElementById('modalLose').classList.add('open');
    }

    // =========================================================
    // 14. CANVAS RENDERER (REAL FRUIT & CHOCO PNG SPRITES + FX)
    // =========================================================
    function resizeBoard() {
      const rect = boardStage.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const maxDim = Math.floor(Math.min(rect.width - 16, rect.height - 16, 480));
      boardPx = Math.max(240, maxDim);
      cellSize = boardPx / GRID;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.style.width = boardPx + 'px';
      canvas.style.height = boardPx + 'px';
      canvas.width = Math.round(boardPx * dpr);
      canvas.height = Math.round(boardPx * dpr);

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (grid[r]?.[c]) {
            grid[r][c].x = c * cellSize;
            grid[r][c].y = r * cellSize;
            grid[r][c].tx = c * cellSize;
            grid[r][c].ty = r * cellSize;
          }
        }
      }
    }

    function drawRoundedRect(x, y, w, h, rad) {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }

    function drawFruitSprite(cx, cy, rad, candy) {
      const key = candy.special === 'bomb' ? 'bomb' : candy.color;
      const sprite = SPRITES[key];
      const pal = candy.special === 'bomb' ? { main: '#facc15' } : CANDY_COLORS[candy.color];

      // 1. Special Background Aura (Wrapped Packet or Rainbow Color Bomb Halo)
      if (candy.special === 'wrap') {
        ctx.save();
        const pulse = 1 + Math.sin(globalTime * 7) * 0.06;
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        drawRoundedRect(-rad * 1.12, -rad * 1.12, rad * 2.24, rad * 2.24, rad * 0.36);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = pal.main;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      } else if (candy.special === 'bomb') {
        ctx.save();
        ctx.strokeStyle = `hsla(${(globalTime * 180) % 360}, 95%, 65%, 0.9)`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 1.04, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw Real Fruit / Chocolate PNG Sprite
      const drawSize = rad * 2.18;
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = 'rgba(20, 5, 40, 0.42)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(sprite, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
        ctx.restore();
      } else {
        // Fallback circle during instant preload
        ctx.fillStyle = pal.main;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Striped Candy Glossy Glow Bands + Directional Arrows
      if (candy.special === 'h' || candy.special === 'v') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.95, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.lineWidth = rad * 0.2;
        if (candy.special === 'h') {
          [-0.44, 0, 0.44].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(cx - rad, cy + off * rad);
            ctx.lineTo(cx + rad, cy + off * rad);
            ctx.stroke();
          });
        } else {
          [-0.44, 0, 0.44].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(cx + off * rad, cy - rad);
            ctx.lineTo(cx + off * rad, cy + rad);
            ctx.stroke();
          });
        }
        ctx.restore();

        // Crisp arrow tips indicating blast axis
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#9d174d';
        ctx.lineWidth = 1.6;
        const a = rad * 0.26;
        if (candy.special === 'h') {
          // Left & Right triangles
          [[-1, cx - rad * 0.96], [1, cx + rad * 0.96]].forEach(([dir, x]) => {
            ctx.beginPath();
            ctx.moveTo(x + dir * a, cy);
            ctx.lineTo(x - dir * a * 0.4, cy - a * 0.75);
            ctx.lineTo(x - dir * a * 0.4, cy + a * 0.75);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          });
        } else {
          // Up & Down triangles
          [[-1, cy - rad * 0.96], [1, cy + rad * 0.96]].forEach(([dir, y]) => {
            ctx.beginPath();
            ctx.moveTo(cx, y + dir * a);
            ctx.lineTo(cx - a * 0.75, y - dir * a * 0.4);
            ctx.lineTo(cx + a * 0.75, y - dir * a * 0.4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          });
        }
        ctx.restore();
      }
    }

    function render(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;
      globalTime += dt;

      if (gameScreen.classList.contains('active')) {
        if (!busy && !gameOver && !activeBooster) {
          idleTime += dt;
          if (idleTime > 4.2 && !hintCells) hintCells = findHintMove();
        } else {
          idleTime = 0;
        }

        let sx = 0, sy = 0;
        if (shakeTime > 0) {
          shakeTime -= dt;
          sx = (Math.random() * 2 - 1) * shakeMag;
          sy = (Math.random() * 2 - 1) * shakeMag;
          if (shakeTime <= 0) shakeMag = 0;
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, boardPx, boardPx);
        ctx.translate(sx, sy);

        // 1. Grid Tiles & Jelly
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (holes[r][c]) continue;
            const x = c * cellSize, y = r * cellSize;
            ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.06)';
            drawRoundedRect(x + 2, y + 2, cellSize - 4, cellSize - 4, 8);
            ctx.fill();

            if (jelly[r][c] > 0) {
              ctx.fillStyle = jelly[r][c] === 2 ? 'rgba(56, 189, 248, 0.62)' : 'rgba(103, 232, 249, 0.38)';
              drawRoundedRect(x + 3, y + 3, cellSize - 6, cellSize - 6, 9);
              ctx.fill();
              ctx.strokeStyle = jelly[r][c] === 2 ? 'rgba(255,255,255,0.92)' : 'rgba(224,242,254,0.7)';
              ctx.lineWidth = jelly[r][c] === 2 ? 2.5 : 1.5;
              ctx.stroke();
            }

            if (hintCells && hintCells.some(h => h.r === r && h.c === c)) {
              const glow = 0.38 + Math.sin(globalTime * 7) * 0.28;
              ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
              drawRoundedRect(x + 2, y + 2, cellSize - 4, cellSize - 4, 10);
              ctx.fill();
            }

            if (selectedCell && selectedCell.r === r && selectedCell.c === c) {
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 3;
              drawRoundedRect(x + 3, y + 3, cellSize - 6, cellSize - 6, 10);
              ctx.stroke();
            }
          }
        }

        // 2. Fruits, Chocolates, Frosting & Locks
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (holes[r][c]) continue;

            if (frosting[r][c] > 0) {
              const x = c * cellSize + 4, y = r * cellSize + 4, s = cellSize - 8;
              const fg = ctx.createLinearGradient(x, y, x, y + s);
              fg.addColorStop(0, '#ffffff');
              fg.addColorStop(1, frosting[r][c] === 2 ? '#e2e8f0' : '#f1f5f9');
              ctx.fillStyle = fg;
              drawRoundedRect(x, y, s, s, 10);
              ctx.fill();
              ctx.strokeStyle = frosting[r][c] === 2 ? '#f472b6' : '#cbd5e1';
              ctx.lineWidth = frosting[r][c] === 2 ? 3 : 2;
              ctx.stroke();
              ctx.fillStyle = frosting[r][c] === 2 ? '#ec4899' : '#94a3b8';
              ctx.beginPath();
              ctx.arc(x + s * 0.5, y + s * 0.5, s * (frosting[r][c] === 2 ? 0.22 : 0.12), 0, Math.PI * 2);
              ctx.fill();
              continue;
            }

            const item = grid[r][c];
            if (!item) continue;

            const lerpSpd = Math.min(1, dt * 18);
            item.x += (item.tx - item.x) * lerpSpd;
            item.y += (item.ty - item.y) * lerpSpd;
            item.scale += (1 - item.scale) * Math.min(1, dt * 10);

            const isSelected = selectedCell && selectedCell.r === r && selectedCell.c === c;
            const isHint = hintCells && hintCells.some(h => h.r === r && h.c === c);
            const extraScale = isSelected
              ? 1.1 + Math.sin(globalTime * 9) * 0.05
              : isHint ? 1 + Math.sin(globalTime * 8) * 0.07 : 1;

            const cx = item.x + cellSize * 0.5;
            const cy = item.y + cellSize * 0.5;
            const rad = cellSize * 0.42 * item.scale * extraScale;

            drawFruitSprite(cx, cy, rad, item);

            if (locks[r][c]) {
              const lx = c * cellSize + 5, ly = r * cellSize + 5, ls = cellSize - 10;
              ctx.save();
              ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
              ctx.lineWidth = 3;
              drawRoundedRect(lx, ly, ls, ls, 8);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(lx + 4, ly + 4); ctx.lineTo(lx + ls - 4, ly + ls - 4);
              ctx.moveTo(lx + ls - 4, ly + 4); ctx.lineTo(lx + 4, ly + ls - 4);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // 3. Lasers
        for (let i = lasers.length - 1; i >= 0; i--) {
          const l = lasers[i];
          l.life -= dt;
          if (l.life <= 0) { lasers.splice(i, 1); continue; }
          const t = l.life / l.maxLife;
          ctx.save();
          ctx.globalAlpha = t;
          ctx.fillStyle = l.color;
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 16;
          const thick = cellSize * 0.55 * t;
          if (l.dir === 'h') {
            ctx.fillRect(0, l.y - thick / 2, boardPx, thick);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, l.y - thick * 0.22, boardPx, thick * 0.44);
          } else {
            ctx.fillRect(l.x - thick / 2, 0, thick, boardPx);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(l.x - thick * 0.22, 0, thick * 0.44, boardPx);
          }
          ctx.restore();
        }

        // 4. Lightning Arcs
        for (let i = lightnings.length - 1; i >= 0; i--) {
          const lt = lightnings[i];
          lt.life -= dt;
          if (lt.life <= 0) { lightnings.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = lt.life / lt.maxLife;
          ctx.strokeStyle = lt.color;
          ctx.lineWidth = 4;
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(lt.x1, lt.y1);
          ctx.lineTo((lt.x1 + lt.x2) / 2 + (Math.random() - 0.5) * 24, (lt.y1 + lt.y2) / 2 + (Math.random() - 0.5) * 24);
          ctx.lineTo(lt.x2, lt.y2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }

        // 5. Shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
          const progress = 1 - sw.life / sw.maxLife;
          ctx.save();
          ctx.globalAlpha = (1 - progress) * 0.85;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 7 * (1 - progress);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.maxRadius * progress, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 6. Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) { particles.splice(i, 1); continue; }
          p.vy += 380 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 7. Floating Texts
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.life -= dt;
          if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
          ft.y -= 36 * dt;
          ctx.save();
          ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
          ctx.font = `700 ${Math.round(cellSize * 0.34)}px Fredoka, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(59, 7, 100, 0.85)';
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }

        ctx.restore();
      }

      animFrameId = requestAnimationFrame(render);
    }

    // =========================================================
    // 15. POINTER / TOUCH INPUT
    // =========================================================
    function getCellFromPointer(ev) {
      const rect = canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const c = Math.floor(x / cellSize);
      const r = Math.floor(y / cellSize);
      if (!inBounds(r, c)) return null;
      return { r, c, x, y };
    }

    canvas.addEventListener('pointerdown', (ev) => {
      audio.unlock();
      if (busy || gameOver) return;
      const pt = getCellFromPointer(ev);
      if (!pt) return;

      if (activeBooster) { applyBoosterAt(pt.r, pt.c); return; }
      if (!canSwapCell(pt.r, pt.c)) return;
      dragStart = pt;

      if (selectedCell) {
        if (selectedCell.r === pt.r && selectedCell.c === pt.c) selectedCell = null;
        else if (Math.abs(selectedCell.r - pt.r) + Math.abs(selectedCell.c - pt.c) === 1) {
          attemptSwap(selectedCell.r, selectedCell.c, pt.r, pt.c);
          dragStart = null;
        } else {
          selectedCell = { r: pt.r, c: pt.c };
          audio.playSelect();
        }
      } else {
        selectedCell = { r: pt.r, c: pt.c };
        audio.playSelect();
      }
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!dragStart || busy || gameOver || activeBooster) return;
      const rect = canvas.getBoundingClientRect();
      const dx = (ev.clientX - rect.left) - dragStart.x;
      const dy = (ev.clientY - rect.top) - dragStart.y;
      const threshold = cellSize * 0.34;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

      let tr = dragStart.r, tc = dragStart.c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
      else tr += dy > 0 ? 1 : -1;

      const sr = dragStart.r, sc = dragStart.c;
      dragStart = null;
      attemptSwap(sr, sc, tr, tc);
    });

    window.addEventListener('pointerup', () => { dragStart = null; });

    // =========================================================
    // 16. BUTTON WIRING
    // =========================================================
    // Home Screen buttons
    document.getElementById('btnHomePlay').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      showScreen('saga');
    });
    document.getElementById('btnHomeSaga').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      showScreen('saga');
    });
    document.getElementById('btnHomeGuide').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      document.getElementById('modalGuide').classList.add('open');
    });

    // Saga Screen buttons
    document.getElementById('btnSagaHome').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      showScreen('home');
    });
    document.getElementById('btnSagaRewardAd').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      vastAds.show({
        mode: 'rewarded',
        rewardLabel: 'Free Booster Reward',
        onComplete: (ok) => {
          if (!ok) return;
          const keys = ['hammer', 'switch', 'bomb'];
          const pick = keys[Math.floor(Math.random() * keys.length)];
          saveData.boosters[pick]++;
          persistSave();
          updateBoosterUI();
          const names = { hammer: '🔨 +1 Lollipop Hammer', switch: '🔀 +1 Free Switch', bomb: '🍫 +1 Choco Bomb' };
          audio.playStar(3);
          showToast(`Reward Claimed: ${names[pick]}!`);
        }
      });
    });

    // Pre-Play modal buttons
    document.getElementById('btnPreCancel').addEventListener('click', () => {
      audio.playSelect();
      closeAllModals();
    });
    document.getElementById('btnPreStart').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      startLevel(prePlayLevelIdx);
    });

    // Game Screen buttons
    document.getElementById('btnBrandHome').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      showScreen('home');
    });
    document.getElementById('btnMap').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      showScreen('saga');
    });
    document.getElementById('btnGuide').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      document.getElementById('modalGuide').classList.add('open');
    });
    document.getElementById('btnCloseGuide').addEventListener('click', () => {
      audio.playSelect();
      document.getElementById('modalGuide').classList.remove('open');
    });

    function toggleSfxHandler() {
      audio.unlock();
      audio.sfxOn = !audio.sfxOn;
      syncAudioButtons();
      if (audio.sfxOn) audio.playSelect();
    }
    function toggleMusicHandler() {
      audio.unlock();
      const on = audio.toggleMusic();
      syncAudioButtons();
      showToast(on ? '🎵 Candy Blast Music ON' : '🎵 Music OFF');
    }

    document.getElementById('btnSfx').addEventListener('click', toggleSfxHandler);
    document.getElementById('btnHomeSfx').addEventListener('click', toggleSfxHandler);
    document.getElementById('btnMusic').addEventListener('click', toggleMusicHandler);
    document.getElementById('btnHomeMusic').addEventListener('click', toggleMusicHandler);

    document.getElementById('btnRestart').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      startLevel(currentLevelIdx);
      showToast(`Level ${levelCfg.id} Restarted`);
    });

    document.getElementById('btnWinReplay').addEventListener('click', () => {
      audio.playSelect();
      startLevel(currentLevelIdx);
    });
    document.getElementById('btnWinNext').addEventListener('click', () => {
      audio.playSelect();
      const goNext = () => startLevel(currentLevelIdx + 1);
      if (vastAds.shouldShowInterstitial()) {
        closeAllModals();
        vastAds.show({ mode: 'interstitial', onComplete: goNext });
      } else {
        goNext();
      }
    });
    document.getElementById('btnWinMap').addEventListener('click', () => {
      audio.playSelect();
      closeAllModals();
      homeScreen.classList.remove('active');
      gameScreen.classList.remove('active');
      sagaScreen.classList.add('active');
      updateStarPills();
      renderSagaMap(saveData.unlocked, lastWinFromLevel);
    });

    document.getElementById('btnLoseExtraMoves').addEventListener('click', () => {
      audio.unlock(); audio.playSelect();
      closeAllModals();
      vastAds.show({
        mode: 'rewarded',
        rewardLabel: '+5 Extra Moves',
        onComplete: (ok) => {
          if (ok) {
            movesLeft += 5;
            gameOver = false;
            busy = false;
            updateHUD();
            audio.playStar(3);
            showCallout('+5 MOVES!', 2);
            showToast('🎬 +5 Extra Moves Added!');
          } else {
            document.getElementById('modalLose').classList.add('open');
          }
        }
      });
    });
    document.getElementById('btnLoseRetry').addEventListener('click', () => {
      audio.playSelect();
      startLevel(currentLevelIdx);
    });
    document.getElementById('btnLoseMap').addEventListener('click', () => {
      audio.playSelect();
      showScreen('saga');
    });

    ['boostHammer', 'boostSwitch', 'boostBomb'].forEach(id => {
      document.getElementById(id).addEventListener('click', (e) => {
        audio.unlock();
        if (busy || gameOver) return;
        const key = e.currentTarget.dataset.booster;
        if (saveData.boosters[key] <= 0) {
          const names = { hammer: 'Lollipop Hammer', switch: 'Free Switch', bomb: 'Choco Bomb' };
          vastAds.show({
            mode: 'rewarded',
            rewardLabel: `+1 ${names[key]}`,
            onComplete: (ok) => {
              if (!ok) return;
              saveData.boosters[key]++;
              persistSave();
              updateBoosterUI();
              audio.playStar(3);
              showToast(`🎁 +1 ${names[key]} Unlocked!`);
            }
          });
          return;
        }
        activeBooster = activeBooster === key ? null : key;
        switchFirstCell = null;
        selectedCell = null;
        audio.playSelect();
        updateBoosterUI();
      });
    });

    document.getElementById('btnHint').addEventListener('click', () => {
      audio.unlock();
      if (busy || gameOver) return;
      audio.playSelect();
      vastAds.show({
        mode: 'rewarded',
        rewardLabel: 'Reveal Best Move Hint',
        onComplete: (ok) => {
          if (!ok || gameOver) return;
          hintCells = findHintMove();
          if (hintCells) {
            audio.playStar(2);
            showToast('💡 Best move highlighted!');
          } else {
            showToast('No moves — shuffling!');
            shuffleBoardImmediate();
          }
        }
      });
    });

    // =========================================================
    // 17. BOOTSTRAP
    // =========================================================
    window.addEventListener('resize', resizeBoard);

    function runSplashLoader() {
      const screen = document.getElementById('loadingScreen');
      const fill = document.getElementById('loadBarFill');
      const status = document.getElementById('loadStatus');
      if (!screen || !fill || !status) return;
      let pct = 0;
      const messages = [
        'Polishing Fresh Fruits...',
        'Melting Rich Chocolates...',
        'Building Candy Kingdom...',
        'Ready to Blast!'
      ];
      const timer = setInterval(() => {
        pct = Math.min(100, pct + 8 + Math.floor(Math.random() * 10));
        fill.style.width = pct + '%';
        const msgIdx = Math.min(messages.length - 1, Math.floor((pct / 100) * messages.length));
        status.textContent = `${messages[msgIdx]} ${pct}%`;
        if (pct >= 100) {
          clearInterval(timer);
          setTimeout(() => screen.classList.add('hidden'), 260);
        }
      }, 95);
    }

    window.onload = () => {
      syncAudioButtons();
      updateStarPills();
      showScreen('home');
      runSplashLoader();
      if (animFrameId) cancelAnimationFrame(animFrameId);
      animFrameId = requestAnimationFrame(render);
    };
  })();
