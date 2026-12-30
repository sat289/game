// STGAMES additions to RallyBench (MIT, by Matthew Abides): phone buttons, horn, alerts
(() => {
const touch = matchMedia('(pointer: coarse)').matches;
const css = document.createElement('style');
css.textContent = `.st{position:fixed;z-index:9999;font:700 15px system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
button.st{width:68px;height:68px;border-radius:50%;border:2px solid #fff8;background:#0007}button.st.small{width:52px;height:42px;border-radius:10px;font-size:12px}
button.st.on{background:#e8b400;color:#000}#st-msg{left:50%;top:18%;transform:translateX(-50%);background:#000c;padding:10px 16px;border-left:4px solid #e8b400;pointer-events:none;text-align:center}
#st-brand{left:8px;top:calc(4px + env(safe-area-inset-top));font-size:11px;opacity:.7;pointer-events:none}`;
document.head.append(css);
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = 'st ' + cls; e.textContent = text; document.body.append(e); return e; };
el('div', '', 'STGAMES.online · game by @matthewabides (MIT / CC BY 4.0), modified').id = 'st-brand';
const msg = el('div', '', ''); msg.id = 'st-msg'; msg.hidden = true;
let timer;
const say = (t, ms = 3000) => { msg.textContent = t; msg.hidden = false; clearTimeout(timer); timer = setTimeout(() => msg.hidden = true, ms); };
let audio, last = 0;
const horn = () => {
  if (performance.now() - last < 600) return; last = performance.now();
  audio ??= new AudioContext(); audio.resume();
  const t = audio.currentTime, g = audio.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.setValueAtTime(.18, t + .45); g.gain.linearRampToValueAtTime(0, t + .55); g.connect(audio.destination);
  for (const f of [415, 520]) { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + .56); }
};
addEventListener('keydown', e => { if (e.code === 'KeyG' && !/INPUT|TEXTAREA/.test(e.target.tagName)) horn(); });
addEventListener('offline', () => say('You are offline'));
addEventListener('online', () => say('Back online'));
addEventListener('load', () => say(touch ? 'Turn your phone sideways. Use the buttons to drive.' : 'Arrows or WASD to drive. G is the horn.', 5000));
if (!touch) return;
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
const button = (label, code, pos, small) => {
  const b = el('button', small ? 'small' : '', label); Object.assign(b.style, pos);
  const up = () => { if (b.classList.contains('on')) { b.classList.remove('on'); key('keyup', code); } };
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); navigator.vibrate?.(15); if (code === 'KeyG') horn(); key('keydown', code); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = up;
  b.oncontextmenu = e => e.preventDefault();
};
const low = n => `calc(${n}px + env(safe-area-inset-bottom))`, side = (s, n) => `calc(${n}px + env(safe-area-inset-${s}))`;
button('◀', 'ArrowLeft', { left: side('left', 14), bottom: low(20) });
button('▶', 'ArrowRight', { left: side('left', 96), bottom: low(20) });
button('GAS', 'ArrowUp', { right: side('right', 14), bottom: low(20) });
button('BRAKE', 'ArrowDown', { right: side('right', 96), bottom: low(20) });
button('DRIFT', 'Space', { right: side('right', 14), bottom: low(100) });
button('HORN', 'KeyG', { left: side('left', 14), bottom: low(100) });
[['PAUSE', 'Escape'], ['CAM', 'KeyC'], ['RESET', 'KeyR']].forEach(([l, c], i) => button(l, c, { right: side('right', 8 + i * 58), top: 'calc(6px + env(safe-area-inset-top))' }, true));
})();
