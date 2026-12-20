/* LIGHT WARS AR — spatial scene director
   Honest capability model: camera-space anchors are estimates, not true depth meshes.
   Optional WebXR hit-test is capability-detected; the legacy game remains available. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = { cameraYaw: 0, fov: 1.18, anchors: [], effects: [], active: false, mode: 'camera-estimate', lastFrame: 0 };
  const canvas = document.createElement('canvas');
  canvas.id = 'spatial-fx-canvas';
  Object.assign(canvas.style, {position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'2.6',pointerEvents:'none'});
  document.addEventListener('DOMContentLoaded', () => {
    document.body.appendChild(canvas);
    buildPanel();
    resize();
    requestAnimationFrame(render);
  });
  function resize(){ const dpr=Math.min(devicePixelRatio||1,2); canvas.width=Math.round(innerWidth*dpr); canvas.height=Math.round(innerHeight*dpr); }
  addEventListener('resize',resize);
  function buildPanel(){
    const panel=document.createElement('section');
    panel.id='spatial-panel';
    panel.innerHTML=`<div class="sp-head"><b>SPATIAL AI</b><span id="sp-mode">CAMERA ESTIMATE</span></div>
      <p id="sp-status">Mark a doorway and cover point to guide virtual drone entrances.</p>
      <div class="sp-actions"><button data-mark="door">＋ MARK DOOR</button><button data-mark="cover">＋ MARK COVER</button><button id="sp-clear">CLEAR</button></div>
      <div class="sp-foot">Tap a visible doorway/cover in the camera view. Estimates only; depth occlusion depends on device support.</div>`;
    document.body.appendChild(panel);
    document.querySelectorAll('[data-mark]').forEach(b=>b.addEventListener('click',()=>armMark(b.dataset.mark)));
    $('sp-clear').addEventListener('click',()=>{state.anchors=[];status('Spatial markers cleared.');});
    const gameCanvas=$('game-canvas');
    if(gameCanvas) gameCanvas.addEventListener('pointerdown', onPlace, {passive:true});
  }
  let pending=null;
  function armMark(kind){ pending=kind; status(kind==='door'?'Tap the centre of a visible doorway.':'Tap a visible safe cover landmark.'); }
  function onPlace(e){
    if(!pending || (window.LWAR_APP_STATE && window.LWAR_APP_STATE.screen==='home')) return;
    const rect=canvas.getBoundingClientRect();
    const nx=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
    const ny=Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));
    const yaw=state.cameraYaw+(nx-.5)*state.fov;
    const dist=pending==='door'?5.5:6.5;
    const a={id:'a'+Date.now(),kind:pending,x:nx,y:ny,yaw,dist,label:pending==='door'?'ENTRY GATE':'COVER'};
    state.anchors=state.anchors.filter(x=>x.kind!==pending); state.anchors.push(a);
    if(pending==='door') state.effects.push({kind:'door-open',anchor:a,t:0,duration:2.8});
    status((pending==='door'?'Doorway':'Cover')+' marker saved. It is a camera-space estimate.');
    pending=null;
  }
  function status(s){ const el=$('sp-status'); if(el)el.textContent=s; }
  function project(a){
    let rel=((a.yaw-state.cameraYaw+Math.PI*3)%(Math.PI*2))-Math.PI;
    if(Math.abs(rel)>state.fov*.62) return null;
    return {x:canvas.width*(.5+rel/state.fov),y:canvas.height*a.y,scale:Math.max(.55,Math.min(1.35,7.5/a.dist))};
  }
  function render(now){
    const ctx=canvas.getContext('2d'); const dt=Math.min(.05,(now-state.lastFrame)/1000||0); state.lastFrame=now;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const sx=canvas.width/innerWidth, sy=canvas.height/innerHeight; ctx.save();ctx.scale(sx,sy);
    state.anchors.forEach(a=>{
      const p=project(a);if(!p)return;
      const x=p.x/sx,y=p.y/sy;
      ctx.save();ctx.translate(x,y);ctx.strokeStyle=a.kind==='door'?'#38e8ff':'#fbbf24';ctx.lineWidth=2;
      if(a.kind==='door'){
        const w=44*p.scale,h=82*p.scale;
        ctx.shadowColor='#22d3ee';ctx.shadowBlur=16;
        ctx.strokeRect(-w/2,-h/2,w,h);ctx.beginPath();ctx.moveTo(-w/2,-h/2);ctx.lineTo(-w/2+8*p.scale,-h/2+8*p.scale);ctx.lineTo(w/2-8*p.scale,-h/2+8*p.scale);ctx.lineTo(w/2,-h/2);ctx.stroke();
      } else {ctx.beginPath();ctx.arc(0,0,16*p.scale,0,Math.PI*2);ctx.moveTo(-24*p.scale,0);ctx.lineTo(24*p.scale,0);ctx.moveTo(0,-24*p.scale);ctx.lineTo(0,24*p.scale);ctx.stroke();}
      ctx.shadowBlur=0;ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(a.label,0,54*p.scale);ctx.restore();
    });
    for(let i=state.effects.length-1;i>=0;i--){
      const fx=state.effects[i];fx.t+=dt;const p=project(fx.anchor);
      if(fx.t>fx.duration){state.effects.splice(i,1);continue;}if(!p)continue;
      const x=p.x/sx,y=p.y/sy,pr=fx.t/fx.duration;
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=Math.sin(Math.PI*pr);
      ctx.strokeStyle='#67e8f9';ctx.lineWidth=3;ctx.shadowColor='#22d3ee';ctx.shadowBlur=22;
      const w=(30+Math.sin(pr*Math.PI)*24),h=60+Math.sin(pr*Math.PI)*35;
      ctx.strokeRect(-w,-h,w*2,h*2);ctx.beginPath();ctx.arc(0,0,15+pr*45,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    ctx.restore();requestAnimationFrame(render);
  }
  function addDoorEffect(anchor){if(anchor)state.effects.push({kind:'door-open',anchor,t:0,duration:2.8});}
  function install(){
    const R=window.LWAR_RULES, C=window.LWAR_AI_COVER;
    if(!R||!C||C.__spatialWrapped)return false;
    C.__spatialWrapped=true;
    const originalSpawn=R.spawnWaveDrones.bind(R);
    R.spawnWaveDrones=function(wave,yaw){
      state.cameraYaw=yaw;
      const drones=originalSpawn(wave,yaw);
      const door=state.anchors.find(a=>a.kind==='door');
      if(door) drones.forEach((d,i)=>{d.aiState='SPATIAL_ENTER';d.entryYaw=door.yaw;d.entryDist=door.dist;d.entryT=-(i*.28);d.entryAnchor=door;});
      return drones;
    };
    const originalUpdate=C.updateDroneAI.bind(C);
    C.updateDroneAI=function(d,dt,yaw,pitch,fov,aiming,reloading,all,onFire){
      state.cameraYaw=yaw;state.fov=fov||state.fov;
      if(d.aiState==='SPATIAL_ENTER'){
        d.entryT=(d.entryT||0)+dt;
        const t=Math.max(0,Math.min(1,d.entryT/2.1)),ease=t*t*(3-2*t);
        d.worldYaw=d.entryYaw+(d.anchorYaw-d.entryYaw)*ease;
        d.dist=d.entryDist+(d.dist-d.entryDist)*ease;
        d.worldPitch=(d.worldPitch||0)+Math.sin(t*Math.PI)*.025;
        if(d.entryT>=2.1){d.aiState='PATROL';d.anchorYaw=d.worldYaw;d.patrolPhase=0;}
        return;
      }
      const before=d.aiState;
      originalUpdate(d,dt,yaw,pitch,fov,aiming,reloading,all,onFire);
      if(d.aiState==='MOVE_TO_COVER'){
        const covers=state.anchors.filter(a=>a.kind==='cover');
        if(covers.length){
          let nearest=covers[0],best=Infinity;
          covers.forEach(a=>{const delta=Math.abs(((a.yaw-yaw+Math.PI*3)%(Math.PI*2))-Math.PI);if(delta<best){best=delta;nearest=a;}});
          d.coverTargetYaw=nearest.yaw;d.coverTargetDist=nearest.dist;d.coverLabel='MARKED COVER';
        }
      }
      if(before==='HIDING'&&d.aiState==='RELOCATE'){
        const door=state.anchors.find(a=>a.kind==='door');if(door)addDoorEffect(door);
      }
    };
    return true;
  }
  const wait=setInterval(()=>{if(install())clearInterval(wait);},100);
  // Capability detection only; no claim that camera permission equals spatial tracking.
  async function detectXR(){
    if(navigator.xr && navigator.xr.isSessionSupported){
      try{if(await navigator.xr.isSessionSupported('immersive-ar')){state.mode='webxr-available';const m=$('sp-mode');if(m)m.textContent='WEBXR AVAILABLE';status('WebXR AR is available. The current 2D renderer uses manual camera-space anchors; full XR rendering needs a WebGL XR renderer.');return;}}catch(_){}
    }
  }
  detectXR();
  window.LWAR_SPATIAL={state,markDoor:()=>armMark('door'),markCover:()=>armMark('cover'),addDoorEffect};
})();