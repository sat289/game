/**
 * Audio Engine — 19 Separate WAV SFX Files with Pooling for Ultra-Smooth Mobile Play.
 */
window.HDAudio = (function () {
  const sfxNames = [
    "coin", "power", "build", "upgrade",
    "turret_shoot", "gun_cannon", "gun_laser",
    "hunter_slash", "door_break", "repair", "shield",
    "countdown", "hunter_enter", "hunter_escape", "hunter_levelup",
    "button_click", "victory", "defeat"
  ];

  const pools = {};
  let bgm = null;
  let sfxEnabled = true;
  let bgmEnabled = true;
  let unlocked = false;
  const lastPlay = {};

  function init() {
    sfxNames.forEach((name) => {
      pools[name] = [];
      const count = name.includes("gun") || name === "turret_shoot" || name === "coin" ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const a = new Audio(`sfx/${name}.wav`);
        a.preload = "auto";
        a.volume = name.includes("gun") || name === "turret_shoot" ? 0.34 : 0.62;
        pools[name].push(a);
      }
    });
    bgm = new Audio("sfx/bgm_spooky.wav");
    bgm.loop = true;
    bgm.volume = 0.28;
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (bgmEnabled && bgm) bgm.play().catch(() => {});
  }

  function play(name, minGapMs = 45) {
    if (!sfxEnabled || !pools[name]) return;
    const now = performance.now();
    if (lastPlay[name] && now - lastPlay[name] < minGapMs) return;
    lastPlay[name] = now;
    const list = pools[name];
    const audio = list.find((a) => a.paused || a.ended) || list[0];
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch (_) {}
  }

  function setSfx(v) { sfxEnabled = v; }
  function setBgm(v) {
    bgmEnabled = v;
    if (!bgm) return;
    if (v) bgm.play().catch(() => {});
    else bgm.pause();
  }
  function isMuted() { return !sfxEnabled && !bgmEnabled; }
  function toggleAll() {
    const next = isMuted();
    setSfx(next);
    setBgm(next);
    return next;
  }

  return { init, unlock, play, setSfx, setBgm, toggleAll, isMuted };
})();
