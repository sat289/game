// STGAMES Rally Mobile Edition — touch controls for the original rally engine.
(() => {
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!coarse) return;
  const css = document.createElement('style');
  css.textContent = `
  .stc{position:fixed;z-index:9999;display:grid;place-items:center;
    color:#fff;font:800 clamp(11px,2.5vw,15px) system-ui,sans-serif;
    border:2px solid #ffffffa8;background:#07131dcc;box-shadow:0 3px 14px #0008;
    user-select:none;-webkit-user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent}
  .stc.drive{width:clamp(54px,11vw,76px);height:clamp(54px,11vw,76px);border-radius:50%}
  .stc.action{height:clamp(38px,7vw,48px);min-width:clamp(52px,9vw,72px);padding:0 9px;border-radius:12px;font-size:clamp(10px,1.8vw,13px)}
  .stc.active{background:#32ffdc;color:#06202a;border-color:#fff}
  #stc-brand{position:fixed;z-index:9999;top:calc(7px + env(safe-area-inset-top));left:calc(9px + env(safe-area-inset-left));font:700 11px system-ui;color:#fff9;pointer-events:none}
  #stc-hint{position:fixed;z-index:9999;top:calc(28px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:7px 12px;border-radius:9px;background:#0009;color:#fff;font:600 11px system-ui;pointer-events:none;white-space:nowrap}
  `;
  document.head.append(css);
  const brand=document.createElement('div'); brand.id='stc-brand'; brand.textContent='STGAMES · RALLY MOBILE'; document.body.append(brand);
  const hint=document.createElement('div'); hint.id='stc-hint'; hint.textContent='Touch controls · Landscape mode'; document.body.append(hint);
  setTimeout(()=>hint.remove(),6500);
  const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));
  let hornAudio;
  const horn=()=>{
    try {
      hornAudio ||= new AudioContext(); hornAudio.resume();
      const t=hornAudio.currentTime, g=hornAudio.createGain();
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.14,t+.025);
      g.gain.setValueAtTime(.14,t+.38); g.gain.linearRampToValueAtTime(0,t+.48); g.connect(hornAudio.destination);
      for(const f of [415,520]){const o=hornAudio.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(g);o.start(t);o.stop(t+.49);}
    } catch {}
  };
  const add=(label,code,style,cls='drive')=>{
    const b=document.createElement('button'); b.type='button'; b.className='stc '+cls; b.textContent=label;
    Object.assign(b.style,style); document.body.append(b);
    let held=false;
    const release=()=>{if(!held)return;held=false;b.classList.remove('active');key('keyup',code)};
    b.addEventListener('pointerdown',e=>{e.preventDefault();if(held)return;held=true;b.classList.add('active');b.setPointerCapture?.(e.pointerId);key('keydown',code);if(code==='KeyG')horn();});
    b.addEventListener('pointerup',release); b.addEventListener('pointercancel',release); b.addEventListener('lostpointercapture',release);
    b.addEventListener('contextmenu',e=>e.preventDefault());
    return b;
  };
  const left='calc(12px + env(safe-area-inset-left))', right='calc(12px + env(safe-area-inset-right))', bottom='calc(12px + env(safe-area-inset-bottom))';
  add('◀','ArrowLeft',{left,bottom});
  add('▶','ArrowRight',{left:'calc(78px + env(safe-area-inset-left))',bottom});
  add('GAS','ArrowUp',{right,bottom});
  add('BRAKE','ArrowDown',{right:'calc(78px + env(safe-area-inset-right))',bottom});
  add('DRIFT','Space',{right,bottom:'calc(88px + env(safe-area-inset-bottom))'},'action');
  add('HORN','KeyG',{left,bottom:'calc(88px + env(safe-area-inset-bottom))'},'action');
  add('PAUSE','Escape',{right:'calc(12px + env(safe-area-inset-right))',top:'calc(8px + env(safe-area-inset-top))'},'action');
  add('CAM','KeyC',{right:'calc(82px + env(safe-area-inset-right))',top:'calc(8px + env(safe-area-inset-top))'},'action');
  add('RESET','KeyR',{right:'calc(152px + env(safe-area-inset-right))',top:'calc(8px + env(safe-area-inset-top))'},'action');
  document.addEventListener('visibilitychange',()=>{if(document.hidden){document.querySelectorAll('.stc.active').forEach(b=>b.classList.remove('active'));}});
})();