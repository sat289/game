import { STBusSimulatorGame } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const game = new STBusSimulatorGame();
  window.stBusGame = game;
  game.init().catch(err => {
    console.error('ST Indian Bus Simulator init error:', err);
    const el = document.getElementById('load-status');
    if (el) el.textContent = 'Run via local HTTP server (python3 -m http.server) to load 3D GLB & JSON assets.';
  });
});
