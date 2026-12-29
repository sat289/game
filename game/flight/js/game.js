(() => {
  'use strict';

  const T = THREE;
  const $ = id => document.getElementById(id);
  const R = Math.random;

  // ==================== SAFE-GRAPHICS & ERROR GUARD ====================
  const seenNotes = new Set();
  function note(m){
    if(seenNotes.has(m)) return;
    seenNotes.add(m);
    const box = $('note');
    if(box){ box.style.display = 'block'; $('nt').textContent += '⚠ ' + m + ' '; }
  }
  window.addEventListener('error', e => note(e.target && e.target.src ? 'Could not load ' + e.target.src.split('/').pop() : 'Game error: ' + e.message), true);
  window.addEventListener('unhandledrejection', e => note('Game error: ' + e.reason));
  setTimeout(() => {
    const ld = $('load');
    if(ld && ld.style.display !== 'none') note('Loading paused at: ' + $('pt').textContent);
  }, 18000);

  // ==================== 16:9 AUTO-ROTATE FULLSCREEN STAGE ====================
  const stage = $('stage');
  const canvas = $('game-canvas');
  let rot = false, stageW = 1280, stageH = 720;

  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  let qualityHigh = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x8ec5e8, 0.00032);
  const camera = new T.PerspectiveCamera(60, 16/9, 0.4, 7000);

  function resizeStage(){
    rot = window.innerHeight > window.innerWidth;
    const availW = rot ? window.innerHeight : window.innerWidth;
    const availH = rot ? window.innerWidth : window.innerHeight;
    stageW = Math.min(availW, availH * 16 / 9);
    stageH = stageW * 9 / 16;
    Object.assign(stage.style, {
      width: stageW + 'px',
      height: stageH + 'px',
      transform: `translate(-50%, -50%) rotate(${rot ? 90 : 0}deg)`
    });
    renderer.setSize(stageW, stageH, false);
    camera.aspect = 16 / 9;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resizeStage);
  window.addEventListener('orientationchange', () => setTimeout(resizeStage, 120));
  resizeStage();

  // Convert viewport pointer (clientX, clientY) into unrotated stage-local coordinates (0..stageW, 0..stageH)
  function clientToStage(clientX, clientY){
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    if(rot){
      // Stage is rotated +90deg clockwise, so inverse is -90deg: (lx = dy, ly = -dx)
      return { x: dy + stageW * 0.5, y: -dx + stageH * 0.5 };
    }
    return { x: dx + stageW * 0.5, y: dy + stageH * 0.5 };
  }

  // ==================== SEEDED NOISE & PROCEDURAL PBR TEXTURES ====================
  function mulberry32(seed){
    let a = seed >>> 0;
    return function(){
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20261229);
  function tex(w, h, draw){
    const c = document.createElement('canvas'); c.width=w; c.height=h;
    draw(c.getContext('2d'));
    return new T.CanvasTexture(c);
  }
  function makeWaterNormals(){
    const t = tex(256, 256, g => {
      const d = g.createImageData(256, 256), k = Math.PI/128;
      for(let y=0;y<256;y++) for(let x=0;x<256;x++){
        const i = (y*256+x)*4;
        d.data[i]   = 128 + 24*Math.sin(k*(3*x+2*y)) + 14*Math.sin(k*(9*x-5*y));
        d.data[i+1] = 128 + 24*Math.cos(k*(2*x-4*y)) + 14*Math.sin(k*(7*x+11*y));
        d.data[i+2] = 245; d.data[i+3] = 255;
      }
      g.putImageData(d, 0, 0);
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  function makeNoise2D(n){
    const G = [...Array(n*n)].map(() => rng());
    const f = (x,y) => {
      const X = Math.floor(x), Y = Math.floor(y), a = x-X, b = y-Y;
      const v = (i,j) => G[(((j%n)+n)%n)*n + (((i%n)+n)%n)];
      const u = a*a*(3-2*a), w = b*b*(3-2*b);
      return (v(X,Y)*(1-u)+v(X+1,Y)*u)*(1-w)+(v(X,Y+1)*(1-u)+v(X+1,Y+1)*u)*w;
    };
    return (x,y) => (f(x*n,y*n) + 0.5*f(x*n*2,y*n*2) + 0.25*f(x*n*4,y*n*4)) / 1.75;
  }
  function makePBRSurface(rgb, rx, ry, bump){
    const f = makeNoise2D(16), N = 256;
    const mk = fn => {
      const t = tex(N, N, g => {
        const d = g.createImageData(N, N);
        for(let y=0;y<N;y++) for(let x=0;x<N;x++) d.data.set([...fn(x/N, y/N), 255], (y*N+x)*4);
        g.putImageData(d, 0, 0);
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
      return t;
    };
    const map = mk((x,y) => { const k = 0.62 + 0.76*f(x,y); return rgb.map(c => Math.min(255, c*k)); });
    map.encoding = T.sRGBEncoding;
    const normalMap = mk((x,y) => [128+(f(x,y)-f(x+1/N,y))*bump, 128+(f(x,y)-f(x,y+1/N))*bump, 255]);
    const roughnessMap = mk((x,y) => { const v = 155 + 95*f(y,x); return [v,v,v]; });
    return {map, normalMap, roughnessMap};
  }
  function makeSkyscraperPBR(style){
    const w = 256, h = 512;
    const cD = document.createElement('canvas'), cR = document.createElement('canvas'),
          cN = document.createElement('canvas'), cE = document.createElement('canvas');
    [cD,cR,cN,cE].forEach(c => { c.width=w; c.height=h; });
    const d=cD.getContext('2d'), r=cR.getContext('2d'), n=cN.getContext('2d'), e=cE.getContext('2d');
    const pals = {
      emeraldGlass: {frame:'#12353b', winA:'#1d7874', winB:'#38b2ac', rF:170, rW:30, metal:0.78, cols:8, rows:22},
      steelGlass:   {frame:'#1e2d3d', winA:'#3b6f9c', winB:'#7eb2db', rF:150, rW:26, metal:0.82, cols:10, rows:24},
      limestone:    {frame:'#cfc3ae', winA:'#283747', winB:'#4a6073', rF:225, rW:60, metal:0.18, cols:8, rows:20},
      darkGranite:  {frame:'#242930', winA:'#394b5e', winB:'#617a94', rF:200, rW:44, metal:0.42, cols:9, rows:22},
      terracotta:   {frame:'#a66a53', winA:'#24313f', winB:'#40556b', rF:232, rW:66, metal:0.12, cols:7, rows:18}
    };
    const p = pals[style];
    d.fillStyle=p.frame; d.fillRect(0,0,w,h);
    r.fillStyle=`rgb(${p.rF},${p.rF},${p.rF})`; r.fillRect(0,0,w,h);
    n.fillStyle='rgb(128,128,255)'; n.fillRect(0,0,w,h);
    e.fillStyle='#000'; e.fillRect(0,0,w,h);
    const cw = w/p.cols, rh = h/p.rows, px = style.includes('Glass') ? 2.5 : 5, py = style.includes('Glass') ? 3.5 : 6;
    for(let row=0;row<p.rows;row++){
      n.fillStyle='rgb(128,162,245)'; n.fillRect(0,row*rh,w,2);
      for(let col=0;col<p.cols;col++){
        const x=col*cw+px, y=row*rh+py, ww=cw-px*2, wh=rh-py*2, rnd=rng();
        const gr = d.createLinearGradient(x,y,x,y+wh);
        gr.addColorStop(0, rnd>0.5?p.winB:p.winA); gr.addColorStop(1, p.winA);
        d.fillStyle=gr; d.fillRect(x,y,ww,wh);
        r.fillStyle=`rgb(${p.rW},${p.rW},${p.rW})`; r.fillRect(x,y,ww,wh);
        n.fillStyle='rgb(112,128,250)'; n.fillRect(x,y,2,wh);
        n.fillStyle='rgb(144,128,250)'; n.fillRect(x+ww-2,y,2,wh);
        if(rnd>0.64){ e.fillStyle = rnd>0.85 ? '#ffe8b6' : '#8ecae6'; e.fillRect(x+1,y+1,ww-2,wh-2); }
      }
    }
    const map = new T.CanvasTexture(cD); map.encoding = T.sRGBEncoding;
    const roughnessMap = new T.CanvasTexture(cR), normalMap = new T.CanvasTexture(cN);
    const emissiveMap = new T.CanvasTexture(cE); emissiveMap.encoding = T.sRGBEncoding;
    [map,roughnessMap,normalMap,emissiveMap].forEach(t => { t.wrapS=t.wrapT=T.RepeatWrapping; });
    return new T.MeshStandardMaterial({
      map, roughnessMap, normalMap, normalScale:new T.Vector2(0.75,0.75),
      roughness:1.0, metalness:p.metal, emissive:new T.Color(0xfff1d6), emissiveMap, emissiveIntensity:0.25
    });
  }
  function makeSoftGlow(r,g,b,a=1){
    const t = tex(128,128,ctx => {
      const gr = ctx.createRadialGradient(64,64,2,64,64,62);
      gr.addColorStop(0,`rgba(${r},${g},${b},${a})`);
      gr.addColorStop(0.45,`rgba(${r},${g},${b},${a*0.4})`);
      gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
      ctx.fillStyle=gr; ctx.fillRect(0,0,128,128);
    });
    t.encoding = T.sRGBEncoding;
    return t;
  }
  function makeSunbeamTex(){
    const t = tex(128,512,ctx => {
      const gr = ctx.createLinearGradient(0,0,0,512);
      gr.addColorStop(0,'rgba(255,244,214,0)');
      gr.addColorStop(0.2,'rgba(255,244,214,0.24)');
      gr.addColorStop(0.7,'rgba(255,232,190,0.08)');
      gr.addColorStop(1,'rgba(255,232,190,0)');
      ctx.fillStyle=gr; ctx.fillRect(0,0,128,512);
      ctx.globalCompositeOperation='destination-in';
      const hgr = ctx.createLinearGradient(0,0,128,0);
      hgr.addColorStop(0,'rgba(0,0,0,0)'); hgr.addColorStop(0.5,'rgba(0,0,0,1)'); hgr.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=hgr; ctx.fillRect(0,0,128,512);
    });
    t.encoding = T.sRGBEncoding;
    return t;
  }

  // ==================== SKY, HDRI PMREM, SUN, VOLUMETRICS, RAINBOW, RAIN ====================
  const skyT = tex(2048, 1024, g => {
    const l = g.createLinearGradient(0,0,0,1024);
    [[0,'#1f5fb0'],[0.32,'#82b8ea'],[0.48,'#f6dcb4'],[0.52,'#aebfcd'],[1,'#224052']].forEach(s => l.addColorStop(...s));
    g.fillStyle=l; g.fillRect(0,0,2048,1024);
    for(let i=0;i<72;i++){
      const x=rng()*2048, y=170+rng()*260;
      for(let k=0;k<24;k++){
        const rad=14+rng()*46, px=x+rng()*260-130, py=y+rng()*40-20;
        const q=g.createRadialGradient(px,py,0,px,py,rad);
        q.addColorStop(0,'rgba(255,248,238,0.18)'); q.addColorStop(1,'rgba(255,248,238,0)');
        g.fillStyle=q; g.fillRect(px-rad,py-rad,rad*2,rad*2);
      }
    }
  });
  skyT.encoding = T.sRGBEncoding;
  const skyBase = document.createElement('canvas');
  skyBase.width=2048; skyBase.height=1024; skyBase.getContext('2d').drawImage(skyT.image,0,0);

  const skyMesh = new T.Mesh(new T.SphereGeometry(6200, 28, 18), new T.MeshBasicMaterial({map:skyT, side:T.BackSide, fog:false}));
  scene.add(skyMesh);

  const envScene = new T.Scene();
  const envSphere = skyMesh.clone(); envSphere.scale.setScalar(0.01); envScene.add(envSphere);
  const pmrem = new T.PMREMGenerator(renderer);
  let envRT = null;

  const hemiLight = new T.HemisphereLight(0xcbe8ff, 0x264440, 0.72);
  scene.add(hemiLight);

  const sunLight = new T.DirectionalLight(0xfff1d6, 1.85);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, {left:-120, right:120, top:120, bottom:-120, near:10, far:520});
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight, sunLight.target);

  const rimLight = new T.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-180, 120, 220);
  scene.add(rimLight);

  // Sun Lens Flare + Rainbow + Volumetric God Rays + 3D Rain Streaks (from Claude + pro-visuals)
  const flareTex = tex(256,256,g => {
    g.translate(128,128);
    const q = g.createRadialGradient(0,0,0,0,0,128);
    q.addColorStop(0,'#ffffff'); q.addColorStop(0.14,'rgba(255,255,255,0.65)'); q.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=q; g.fillRect(-128,-128,256,256);
    for(let i=0;i<18;i++){
      g.rotate(0.35 + rng()*0.1);
      g.fillStyle='rgba(255,255,255,0.12)';
      g.beginPath(); g.moveTo(0,0); g.lineTo(126,-6-rng()*6); g.lineTo(126,6); g.fill();
    }
  });
  const flare = new T.Sprite(new T.SpriteMaterial({map:flareTex, blending:T.AdditiveBlending, depthWrite:false, fog:false}));
  flare.scale.setScalar(2200); scene.add(flare);

  const rainbowTex = tex(512,256,g => {
    ['#f33','#f92','#fe3','#3c5','#39f','#54c','#93c'].forEach((c,i) => {
      g.strokeStyle=c; g.lineWidth=5; g.beginPath(); g.arc(256,256,240-i*5,Math.PI,0); g.stroke();
    });
  });
  const rainbow = new T.Mesh(new T.PlaneGeometry(2400,1200), new T.MeshBasicMaterial({map:rainbowTex, transparent:true, opacity:0.46, depthWrite:false, fog:false}));
  scene.add(rainbow);

  const sunbeamMat = new T.MeshBasicMaterial({map:makeSunbeamTex(), transparent:true, opacity:0.36, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide});
  const sunbeamGroup = new T.Group();
  for(let i=0;i<10;i++){
    const b = new T.Mesh(new T.PlaneGeometry(160+rng()*140, 860), sunbeamMat);
    b.position.set((i-4.5)*220, 260, -450 - (i%3)*260);
    b.rotation.z = -0.34;
    sunbeamGroup.add(b);
  }
  scene.add(sunbeamGroup);

  // Volumetric clouds
  const cloudMat = new T.SpriteMaterial({map:makeSoftGlow(255,255,255,0.82), color:0xf6fbff, transparent:true, opacity:0.72, depthWrite:false});
  const cloudGroup = new T.Group();
  for(let i=0;i<22;i++){
    const sp = new T.Sprite(cloudMat);
    sp.position.set((rng()-0.5)*3400, 220 + rng()*180, (rng()-0.5)*3400);
    const s = 180 + rng()*180;
    sp.scale.set(s*1.6, s*0.68, 1);
    cloudGroup.add(sp);
  }
  scene.add(cloudGroup);

  // 3D Rain Streaks
  const RAIN_N = 900, rainPos = new Float32Array(RAIN_N * 6);
  for(let i=0;i<RAIN_N;i++){
    const x=rng()*90-45, y=rng()*54-22, z=rng()*90-45;
    rainPos.set([x,y,z, x+0.18,y-1.6,z], i*6);
  }
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
  const rainLines = new T.LineSegments(rainGeo, new T.LineBasicMaterial({color:0xcfe4ff, transparent:true, opacity:0.55}));
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // Planar-Reflective Turquoise Fjord Water
  let water = new T.Water(new T.PlaneGeometry(12000, 12000), {
    textureWidth: 512, textureHeight: 512,
    waterNormals: makeWaterNormals(),
    sunDirection: new T.Vector3(60, 90, 40).normalize(),
    sunColor: 0xffe8c2,
    waterColor: 0x058b9e,
    distortionScale: 2.5,
    fog: true
  });
  water.rotation.x = -Math.PI/2;
  water.position.y = -2;
  water.material.uniforms.size.value = 4;
  scene.add(water);

  // ==================== WEATHER SYSTEM (4 PRESETS + AUTO 60s CYCLE) ====================
  const WX = {
    Day:     {c0:'#1a5bb0', c1:'#7ec0ee', c2:'#e8f4fc', sun:0xfff2da, int:1.95, fog:0.00024, water:0x058b9e, emis:0.18, beam:0.36, filt:'saturate(1.15) contrast(1.06)'},
    Sunrise: {c0:'#4664a8', c1:'#ef9d96', c2:'#ffd79e', sun:0xffc08a, int:1.75, fog:0.00034, water:0x096274, emis:0.45, beam:0.52, filt:'saturate(1.18) contrast(1.08) sepia(0.1)'},
    Sunset:  {c0:'#292662', c1:'#d95c78', c2:'#ffb056', sun:0xff8a3c, int:1.65, fog:0.00036, water:0x08384d, emis:0.88, beam:0.48, filt:'saturate(1.24) contrast(1.1) sepia(0.15)'},
    Rain:    {c0:'#2e3844', c1:'#5d6978', c2:'#93a0ad', sun:0x9eb2c8, int:0.75, fog:0.00078, water:0x0b3944, emis:0.95, beam:0.08, filt:'saturate(0.75) brightness(0.88)'}
  };
  const WX_KEYS = Object.keys(WX);
  let wxIdx = 0, wxTimer = 0, safeModeActive = false;

  const cityMats = [
    makeSkyscraperPBR('emeraldGlass'),
    makeSkyscraperPBR('steelGlass'),
    makeSkyscraperPBR('limestone'),
    makeSkyscraperPBR('darkGranite'),
    makeSkyscraperPBR('terracotta')
  ];

  function applyWeather(i){
    wxIdx = i % WX_KEYS.length; wxTimer = 0;
    const name = WX_KEYS[wxIdx], w = WX[name];
    if(!safeModeActive){
      const g = skyT.image.getContext('2d');
      const l = g.createLinearGradient(0,0,0,1024);
      [[0,w.c0],[0.33,w.c1],[0.48,w.c2],[1,'#243d4d']].forEach(a => l.addColorStop(...a));
      g.globalAlpha = 1; g.fillStyle = l; g.fillRect(0,0,2048,1024);
      g.globalAlpha = name==='Rain' ? 0.2 : 0.36; g.drawImage(skyBase,0,0);
      skyT.needsUpdate = true;
      envSphere.material.map = skyT;
      if(envRT) envRT.dispose();
      envRT = pmrem.fromScene(envScene);
      scene.environment = envRT.texture;
      if(water.material.uniforms){
        water.material.uniforms.sunColor.value.setHex(w.sun);
        water.material.uniforms.waterColor.value.setHex(w.water);
      }
      $('webgl-wrap').style.filter = w.filt;
    }
    scene.fog.color.set(w.c2);
    scene.fog.density = safeModeActive ? 0.00014 : w.fog;
    sunLight.color.setHex(w.sun);
    sunLight.intensity = w.int;
    cityMats.forEach(m => { m.emissiveIntensity = w.emis; });
    sunbeamMat.opacity = safeModeActive ? 0 : w.beam;
    rainLines.visible = (name === 'Rain');
    flare.visible = (!safeModeActive && name !== 'Rain');
    flare.material.color.setHex(w.sun);
    rainbow.visible = (!safeModeActive && (name === 'Day' || name === 'Sunrise'));
    $('btn-weather-lobby').textContent = 'Sky: ' + name;
  }
  applyWeather(0);

  // ==================== ENDLESS CHUNK WORLD WITH 100% SOLID BUILDINGS & MOUNTAINS ====================
  const S = 2400;
  const AIRPORT_NAMES = ['STGames','Palm Bay','North Fjord','Sunset Valley','Eagle Peak','River Town','Silver Hills','Green Lake','Blue Ridge'];
  const cells = new Map();

  const M = (c, r=0.5, m=0.1, o={}) => new T.MeshStandardMaterial(Object.assign({color:c, roughness:r, metalness:m}, o));
  const box = (a,b,c) => new T.BoxGeometry(a,b,c);
  const cyl = (a,b,h,s=14) => new T.CylinderGeometry(a,b,h,s);
  function addM(p, geo, mat, x=0,y=0,z=0, rx=0,ry=0,rz=0){
    const o = new T.Mesh(geo, mat);
    o.position.set(x,y,z); o.rotation.set(rx,ry,rz);
    o.castShadow = true; o.receiveShadow = true;
    p.add(o); return o;
  }
  function mergeParts(list){
    const P=[], N=[], C=[];
    for(const [g0,x,y,z,c] of list){
      const g = g0.toNonIndexed(); g.translate(x,y,z);
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      const k = new T.Color(c);
      for(let i=0;i<g.attributes.position.count;i++) C.push(k.r,k.g,k.b);
    }
    const o = new T.BufferGeometry();
    [['position',P],['normal',N],['color',C]].forEach(a => o.setAttribute(a[0], new T.Float32BufferAttribute(a[1],3)));
    return o;
  }

  const grassPBR = makePBRSurface([78,124,56], 8, 32, 850);
  const roadPBR  = makePBRSurface([56,60,68], 2, 40, 680);
  const rockPBR  = makePBRSurface([210,214,222], 6, 4, 1400);

  const grassMat = M(0xffffff, 0.96, 0.0, grassPBR);
  const roadMat  = M(0xffffff, 0.92, 0.04, roadPBR);
  const whiteMat = M(0xf8fafc, 0.55, 0.1);
  const spireMat = M(0xdbe7f3, 0.25, 0.88);
  const parkMat  = M(0x2d7a36, 0.92, 0.0);
  const vmMat    = M(0xffffff, 0.55, 0.2, {vertexColors:true});
  const mtnMat   = M(0xffffff, 0.94, 0.02, {vertexColors:true, map:rockPBR.map, normalMap:rockPBR.normalMap, roughnessMap:rockPBR.roughnessMap});

  const whl = (x,z) => [box(0.5,1,1), x, 0.5, z, 0x111111];
  const GEO = {
    box: box(1,1,1),
    tree: mergeParts([
      [cyl(0.45,0.75,4,6), 0, 2, 0, 0x4f341d],
      [new T.ConeGeometry(4.2,7,7), 0, 6.5, 0, 0x174224],
      [new T.ConeGeometry(3.0,6,7), 0, 10.5, 0, 0x245e32]
    ]),
    car: mergeParts([
      [box(2.4,1,4.6), 0, 1.2, 0, 0xffffff],
      [box(2.2,0.9,2.4), 0, 2.1, 0.2, 0x4b7296],
      whl(-1.2,1.5), whl(1.2,1.5), whl(-1.2,-1.5), whl(1.2,-1.5)
    ]),
    bus: mergeParts([
      [box(3,3,11), 0, 2.4, 0, 0xf2b90c],
      [box(3.1,1,10), 0, 3, 0, 0x223b55],
      whl(-1.5,3.5), whl(1.5,3.5), whl(-1.5,-3.5), whl(1.5,-3.5)
    ]),
    man: mergeParts([
      [box(0.3,1,0.3), -0.22, 0.5, 0, 0x222a44],
      [box(0.3,1,0.3),  0.22, 0.5, 0, 0x222a44],
      [box(0.9,1.1,0.5), 0, 1.55, 0, 0xffffff],
      [new T.SphereGeometry(0.35,8,6), 0, 2.45, 0, 0xd9a47a]
    ])
  };

  // Craggy snow-capped alpine mountain geometries (Moraine Lake / 21516.jpg palette with AO crevice shading)
  const mtnGeos = [0,1,2,3].map(v => {
    const g = new T.ConeGeometry(1, 1, 44, 22);
    const p = g.attributes.position, cols = [];
    for(let j=0;j<p.count;j++){
      const a = p.getX(j), b = p.getY(j), z = p.getZ(j);
      const ridge = 1 + 0.18*Math.sin(a*9+b*13+v) + 0.11*Math.sin(z*21-b*17) + 0.05*Math.sin(a*47+z*39);
      p.setX(j, a*ridge); p.setZ(j, z*ridge);
      const ao = Math.min(1, 0.58 + (b + 0.5) * 0.58) * (0.85 + 0.25*Math.abs(Math.sin(a*18+z*14)));
      const isSnow = b > 0.16 + 0.07*Math.sin(a*24 + z*19);
      const isForest = b < -0.18;
      const k = new T.Color(isSnow ? 0xf2f7fd : isForest ? 0x264d2b : 0x566070).multiplyScalar(isSnow ? Math.min(1, ao+0.15) : ao);
      cols.push(k.r, k.g, k.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  });

  const dummyObj = new T.Object3D(), tmpCol = new T.Color();
  const CAR_TINTS = [0xd8262f, 0x1f7bff, 0xf4f6fa, 0x22a06b, 0xf2b90c, 0x8a5bd1, 0xe2c9a6];
  function buildInstanced(grp, geo, mat, list, tint){
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((q, idx) => {
      dummyObj.position.set(q[0], q[1], q[2]);
      dummyObj.scale.set(q[3]||1, q[4]||1, q[5]||1);
      dummyObj.rotation.set(0, q[6]||0, 0);
      dummyObj.updateMatrix();
      m.setMatrixAt(idx, dummyObj.matrix);
      if(tint) m.setColorAt(idx, tmpCol.setHex(CAR_TINTS[(idx*3)%CAR_TINTS.length]));
    });
    m.frustumCulled = false;
    grp.add(m);
    return m;
  }

  function buildChunk(ci, cj){
    const g = new T.Group();
    const ox = ci * S, oz = cj * S;
    g.position.set(ox, 0, oz);
    scene.add(g);

    let seed = (ci * 7349 + cj * 9151 + 99991) >>> 0;
    const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const name = (ci || cj) ? AIRPORT_NAMES[1 + (Math.abs(ci*3 + cj*5) % (AIRPORT_NAMES.length - 1))] : 'STGames';

    const slab = (w, hh, d, mat, x, y, z) => {
      const o = addM(g, box(w, hh, d), mat, x, y, z);
      o.castShadow = false; o.receiveShadow = true;
      return o;
    };

    // Landmasses separated by the turquoise fjord channel (-700..-560)
    slab(500, 4, S, grassMat, -950, -2.1, 0);
    slab(1760, 4, S, grassMat, 320, -2.1, 0);

    // Airport Runway + Center Dashes
    slab(32, 0.22, 620, roadMat, 0, -0.04, 0);
    for(let z=-290; z<295; z+=30) slab(1.2, 0.12, 14, whiteMat, 0, 0.08, z);

    // Solid Collider Lists for this chunk (WORLD coordinates!)
    const solidBoxes = [];
    const solidPeaks = [];

    // Control Tower (Solid)
    addM(g, cyl(4.2, 5.2, 30), whiteMat, -70, 15, 100);
    addM(g, cyl(9.2, 7.2, 8, 8), M(0x224970, 0.08, 0.88), -70, 34, 100);
    solidBoxes.push({x:ox - 70, z:oz + 100, hw:9.5, hd:9.5, h:39});

    // Airport Hangars with Custom Signage (Solid)
    const signTex = tex(512, 128, c => {
      c.fillStyle='#07163a'; c.fillRect(0,0,512,128);
      c.font='900 46px Outfit, Arial, sans-serif'; c.textAlign='center';
      c.fillStyle='#ffffff'; c.fillText(name + ' Airport', 256, 80);
    });
    signTex.encoding = T.sRGBEncoding;
    for(const z of [150, 60]){
      addM(g, box(26, 13, 36), M(0xc9d2dc, 0.38, 0.42), -55, 6.5, z);
      const sp = addM(g, new T.PlaneGeometry(30, 8), new T.MeshBasicMaterial({map:signTex}), -41.8, 9.2, z, 0, Math.PI/2);
      sp.castShadow = false;
      solidBoxes.push({x:ox - 55, z:oz + z, hw:13.5, hd:18.5, h:13.5});
    }

    // City Roads & Fjord Bridge
    for(const z of [-360, 0, 360, 800, -800]) slab(1680, 0.2, 14, roadMat, 310, -0.07, z);
    for(let x=110; x<700; x+=100) slab(12, 0.25, 1000, roadMat, x, -0.05, 0);
    slab(160, 1.2, 16, roadMat, -630, 0.1, 360);

    // Emerald Park inside Manhattan District (like 21515.jpg)
    slab(90, 0.5, 160, parkMat, 360, 0.12, 0);

    // Dense Manhattan PBR Skyscrapers grouped by material (5 PBR styles + Setbacks + Spires + SOLID COLLIDERS!)
    const styleBuckets = [[],[],[],[],[]];
    for(let x=160; x<660; x+=100){
      for(let z=-460; z<480; z+=64){
        if([-360, 0, 360].some(a => Math.abs(z - a) < 32)) continue;
        if(Math.abs(x - 360) < 55 && Math.abs(z) < 95) continue; // Keep park open

        const bx = x + (r() - 0.5)*14;
        const bw = 30 + r()*26;
        const bd = 28 + r()*18;
        const isSupertall = (x === 360 && z === -192) || (x === 460 && z === 192);
        const bh = isSupertall ? (185 + r()*55) : (26 + r()*r()*135);
        const stIdx = Math.floor(r() * cityMats.length);
        styleBuckets[stIdx].push([bx, bh*0.5, z, bw, bh, bd]);

        let totalH = bh;
        if(bh > 85){
          const th = 16 + r()*26;
          styleBuckets[stIdx].push([bx, bh + th*0.5, z, bw*0.64, th, bd*0.64]);
          totalH += th;
          if(bh > 125 || isSupertall){
            const spireH = isSupertall ? 46 : 22;
            addM(g, cyl(0.35, 1.8, spireH, 6), spireMat, bx, totalH + spireH*0.5, z).castShadow = false;
            totalH += spireH;
          }
        }
        solidBoxes.push({x: ox + bx, z: oz + z, hw: bw*0.52, hd: bd*0.52, h: totalH});
      }
    }
    styleBuckets.forEach((list, idx) => {
      if(list.length){
        const im = buildInstanced(g, GEO.box, cityMats[idx], list, false);
        im.castShadow = true; im.receiveShadow = true;
      }
    });

    // Living City Traffic & Airport Pedestrians (from Claude game)
    const cars=[], buses=[], men=[];
    for(let k=0;k<34;k++){
      const big = (k % 6 === 0);
      const v = {x: 110 + (k%6)*100 + (k%2 ? 3 : -3), z: r()*1000 - 500, s: (k%2 ? 1 : -1) * (big ? 14 : 22 + r()*14)};
      (big ? buses : cars).push(v);
    }
    for(let k=0;k<80;k++){
      const air = k < 18;
      men.push({x: air ? -40 + r()*14 : 117 + (k%5)*100, z: air ? 30 + r()*150 : r()*960 - 480, s: (r()<0.5?-1:1)*(1+r())});
    }
    const carM = buildInstanced(g, GEO.car, vmMat.clone(), cars.map(v=>[v.x,0,v.z]), true);
    const busM = buildInstanced(g, GEO.bus, vmMat, buses.map(v=>[v.x,0,v.z]), false);
    const manM = buildInstanced(g, GEO.man, vmMat, men.map(v=>[v.x,0,v.z]), true);
    const movers = [[carM, cars, 500], [busM, buses, 500], [manM, men, 480]];

    // Alpine Snow-Capped Mountains (100% SOLID COLLIDERS!)
    for(let k=0;k<24;k++){
      const a = (k / 24) * Math.PI * 2;
      const mx = Math.cos(a) * (940 + r()*160);
      const mz = Math.sin(a) * (940 + r()*160);
      if(Math.abs(Math.cos(a)) < 0.36 || (mx > 0 && Math.abs(mz) < 560) || (mx > -840 && mx < -420)) continue;
      const rr = 195 + r()*155;
      const hh = 170 + r()*250;
      const msh = addM(g, mtnGeos[k % 4], mtnMat, mx, hh*0.5 - 8, mz);
      msh.scale.set(rr, hh, rr);
      msh.castShadow = false;
      solidPeaks.push({x: ox + mx, z: oz + mz, r: rr * 1.08, h: hh - 4});
    }

    // Dense Evergreen Conifer Forest
    const trees = [];
    for(let k=0;k<520;k++){
      const tx = r()*S - S*0.5, tz = r()*S - S*0.5;
      if((tx > -725 && tx < -535) || (tx > -110 && tx < 720 && Math.abs(tz) < 520) || Math.abs(tx) < 62) continue;
      const q = 0.7 + r()*0.95;
      trees.push([tx, 0, tz, q, q, q]);
    }
    buildInstanced(g, GEO.tree, vmMat, trees, false).castShadow = true;

    return {g, name, x:ox, z:oz, solidBoxes, solidPeaks, movers, signTex};
  }

  let here = buildChunk(0, 0);
  cells.set('0,0', here);

  function updateChunks(x, z){
    const ci = Math.round(x / S), cj = Math.round(z / S);
    for(let a=-1; a<=1; a++){
      for(let b=-1; b<=1; b++){
        const k = (ci+a) + ',' + (cj+b);
        if(!cells.has(k)){ cells.set(k, buildChunk(ci+a, cj+b)); break; }
      }
    }
    for(const [k, c] of cells){
      const [a, b] = k.split(',').map(Number);
      if(Math.abs(a - ci) > 1 || Math.abs(b - cj) > 1){
        scene.remove(c.g);
        c.g.traverse(o => {
          if(o.isInstancedMesh) o.dispose();
          else if(o.isMesh && !mtnGeos.includes(o.geometry)) o.geometry.dispose();
        });
        c.signTex.dispose();
        cells.delete(k);
      }
    }
    here = cells.get(ci + ',' + cj) || here;
  }

  function updateWorldLife(dt){
    for(const c of cells.values()){
      for(const [m, list, lim] of c.movers){
        list.forEach((v, idx) => {
          v.z += v.s * dt;
          if(v.z > lim) v.z = -lim;
          if(v.z < -lim) v.z = lim;
          dummyObj.position.set(v.x, 0, v.z);
          dummyObj.scale.set(1,1,1);
          dummyObj.rotation.set(0, v.s > 0 ? 0 : Math.PI, 0);
          dummyObj.updateMatrix();
          m.setMatrixAt(idx, dummyObj.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }
    }
  }

  // ==================== SEAPLANE .GLB LOADER + ANIMATED CONTROL SURFACES ====================
  const playerRoot = new T.Group();
  playerRoot.rotation.order = 'YXZ';
  scene.add(playerRoot);

  const planeHolder = new T.Group();
  playerRoot.add(planeHolder);

  const shieldMesh = new T.Mesh(
    new T.SphereGeometry(7.8, 22, 16),
    new T.MeshBasicMaterial({color:0x38bdf8, transparent:true, opacity:0.24, wireframe:true})
  );
  shieldMesh.visible = false;
  playerRoot.add(shieldMesh);

  let planeParts = {propeller:null, aileronL:null, aileronR:null, elevator:null, rudder:null, paintMats:[]};
  const gltfLoader = new T.GLTFLoader();

  function makeWingDecal(){
    const t = tex(512, 128, g => {
      g.font = '900 78px Outfit, Arial, sans-serif';
      g.textBaseline = 'middle';
      g.fillStyle = '#0a68d8'; g.fillText('ST', 24, 66);
      g.fillStyle = '#111827'; g.fillText('Games', 124, 66);
    });
    t.encoding = T.sRGBEncoding;
    return t;
  }

  function attachPlane(gltfScene){
    while(planeHolder.children.length) planeHolder.remove(planeHolder.children[0]);
    planeParts = {propeller:null, aileronL:null, aileronR:null, elevator:null, rudder:null, paintMats:[]};

    const box0 = new T.Box3().setFromObject(gltfScene);
    const sz = new T.Vector3(); box0.getSize(sz);
    const scale = 11.2 / (Math.max(sz.x, sz.y, sz.z) || 1);
    gltfScene.scale.setScalar(scale);

    const box1 = new T.Box3().setFromObject(gltfScene);
    const center = new T.Vector3(); box1.getCenter(center);
    gltfScene.position.set(-center.x, -box1.min.y, -center.z);

    gltfScene.traverse(obj => {
      if(obj.isMesh){
        obj.castShadow = true; obj.receiveShadow = true;
        if(obj.material){
          obj.material.envMapIntensity = 1.25;
          if(obj.material.name === 'PaintRed' || obj.material.name === 'PaintBlue') planeParts.paintMats.push(obj.material);
        }
      }
      const n = (obj.name || '').toLowerCase();
      if(n.includes('propeller') || n.includes('prop')) planeParts.propeller = obj;
      if(n.includes('aileron_left')) planeParts.aileronL = obj;
      if(n.includes('aileron_right')) planeParts.aileronR = obj;
      if(n.includes('elevator')) planeParts.elevator = obj;
      if(n.includes('rudder')) planeParts.rudder = obj;
    });

    const decalMat = new T.MeshBasicMaterial({map:makeWingDecal(), transparent:true, depthWrite:false});
    const dL = new T.Mesh(new T.PlaneGeometry(2.5, 0.62), decalMat);
    dL.rotation.x = -Math.PI/2; dL.position.set(-3.0, 3.25, -0.35);
    const dR = dL.clone(); dR.position.x = 3.0;
    planeHolder.add(gltfScene, dL, dR);
    window.modelOK = true;
  }

  // Load either embedded base64 (Canvas single-file mode) OR assets/stgames_seaplane.glb (GitHub website mode)
  if(window.__EMBEDDED_GLB_B64__){
    const bin = atob(window.__EMBEDDED_GLB_B64__);
    const bytes = new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
    gltfLoader.parse(bytes.buffer, '', gltf => attachPlane(gltf.scene), err => note('GLB parse failed: ' + err));
  } else {
    gltfLoader.load('assets/stgames_seaplane.glb', gltf => attachPlane(gltf.scene), undefined, err => note('Could not load assets/stgames_seaplane.glb'));
  }

  // Custom .glb uploader
  $('glb-upload').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if(!file) return;
    const rd = new FileReader();
    rd.onload = ev => gltfLoader.parse(ev.target.result, '', gltf => {
      attachPlane(gltf.scene);
      showAlert('CUSTOM .GLB AIRCRAFT LOADED!', true);
    });
    rd.readAsArrayBuffer(file);
  });

  // Livery switcher
  const LIVERIES = {
    classic: {p:0xd91f26, s:0x0a68d8},
    arctic:  {p:0x06b6d4, s:0x0f172a},
    sunset:  {p:0xf59e0b, s:0x9f1239},
    stealth: {p:0x334155, s:0x22c55e}
  };
  document.querySelectorAll('.swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.swatch').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const liv = LIVERIES[btn.dataset.livery] || LIVERIES.classic;
      planeParts.paintMats.forEach(m => {
        if(m.name === 'PaintRed') m.color.setHex(liv.p);
        if(m.name === 'PaintBlue') m.color.setHex(liv.s);
      });
    });
  });

  // ==================== STRIPED ARCHES (RINGS) & COINS (ENDLESS SPAWNING) ====================
  const stripeTex = tex(64, 8, g => {
    for(let i=0;i<8;i++){ g.fillStyle = i%2 ? '#ffffff' : '#e0242e'; g.fillRect(i*8, 0, 8, 8); }
  });
  stripeTex.wrapS = T.RepeatWrapping; stripeTex.repeat.x = 4; stripeTex.encoding = T.sRGBEncoding;

  const rings = [0,1,2,3,4].map(() => {
    const o = addM(scene, new T.TorusGeometry(18, 1.8, 12, 40), M(0xffffff, 0.35, 0.2, {map:stripeTex, emissive:0xff3b3b, emissiveIntensity:0.22}));
    o.castShadow = false; return o;
  });
  const coins = [];
  for(let i=0;i<8;i++){
    const o = addM(scene, cyl(2.6, 2.6, 0.55, 16), M(0xffc61a, 0.2, 0.9, {emissive:0x6a4500}), 0,0,0, Math.PI/2);
    o.castShadow = false; coins.push(o);
  }

  // ==================== AI AIR TRAFFIC (LANDING, TAKING OFF & ORBITING) ====================
  const aiPlanes = [0,1,2,3,4].map(() => {
    const g = new T.Group(); g.rotation.order = 'YXZ';
    const f = addM(g, cyl(1.0,1.2,10,8), M(0xf8fafc,0.35,0.4), 0,0,0, Math.PI/2); f.castShadow=false;
    const w = addM(g, box(14,0.3,2.2), M(0x0284c7,0.3,0.5)); w.castShadow=false;
    const t = addM(g, box(0.3,2.8,2.0), M(0xd8262f,0.3,0.4), 0,1.4,4.4); t.castShadow=false;
    scene.add(g);
    return g;
  });
  let trafficClock = 0, lastTrafficAnnouncement = '';

  // ==================== WATER SPRAY & IMPACT SPARK PARTICLES ====================
  const PART_N = 180;
  const partPos = new Float32Array(PART_N * 3).fill(-999);
  const partVel = [...Array(PART_N)].map(() => new T.Vector3());
  const partLife = new Float32Array(PART_N);
  const partGeo = new T.BufferGeometry();
  partGeo.setAttribute('position', new T.BufferAttribute(partPos, 3));
  const partPoints = new T.Points(partGeo, new T.PointsMaterial({map:makeSoftGlow(230,248,255,0.9), size:3.8, transparent:true, opacity:0.82, depthWrite:false}));
  partPoints.frustumCulled = false; scene.add(partPoints);
  let partIdx = 0;

  function emitParticle(x,y,z, vx,vy,vz, life=0.9){
    const i = partIdx; partIdx = (partIdx + 1) % PART_N;
    partPos[i*3]=x; partPos[i*3+1]=y; partPos[i*3+2]=z;
    partVel[i].set(vx,vy,vz); partLife[i] = life;
  }

  // ==================== VOICE & PROCEDURAL WEB AUDIO ====================
  let audioCtx = null, soundOn = true, engOsc = null, engGain = null, windGain = null;
  let lastStallBeep = 0;
  function initAudio(){
    if(audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    audioCtx = new AC();
    engOsc = audioCtx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 50;
    const filt = audioCtx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 240;
    engGain = audioCtx.createGain(); engGain.gain.value = 0;
    engOsc.connect(filt).connect(engGain).connect(audioCtx.destination);
    engOsc.start();

    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate*2, audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for(let i=0;i<ch.length;i++) ch[i] = Math.random()*2 - 1;
    const ns = audioCtx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    const wf = audioCtx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 520;
    windGain = audioCtx.createGain(); windGain.gain.value = 0;
    ns.connect(wf).connect(windGain).connect(audioCtx.destination);
    ns.start();
  }
  function playTone(freq, dur=0.14, type='sine', vol=0.12){
    if(!soundOn || !audioCtx) return;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  }
  function tell(text, good=true){
    showAlert(text, good, 3.0);
    if(soundOn && window.speechSynthesis){
      try{
        speechSynthesis.cancel();
        speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      }catch(e){}
    }
  }

  // ==================== FLIGHT STATE ====================
  const CAM_NAMES = ['Chase','Cockpit','Wing','Top','Front'];
  const state = {
    mode: 'lobby', // lobby | playing | paused
    x: 0, y: 0.2, z: 240,
    yaw: 0, pitch: 0, roll: 0,
    speed: 0, vy: 0,
    throttle: 0, speedMult: 1,
    yokeX: 0, yokeY: 0,
    braking: false, boostTimer: 0, boostCharges: 3,
    shieldActive: false, autoLevel: false,
    fuel: 100, coins: 0, stars: 0, best: 0,
    camMode: 0, stalling: false, onSurface: true,
    nearAirport: '', visitedAirports: new Set(['0,0']),
    shake: 0
  };
  try{ state.best = Number(localStorage.sfbest) || 0; }catch(e){}

  function spawnNextRing(){
    const q = rings[state.stars % 5];
    const a = state.yaw + (rng() - 0.5) * 1.0;
    rings.forEach(o => { o.visible = (o === q); });
    const dist = 560;
    const rx = state.x - Math.sin(a) * dist;
    const rz = state.z - Math.cos(a) * dist;
    const ry = 46 + rng() * 82;
    q.position.set(rx, ry, rz);
    q.rotation.y = a;
    const startP = new T.Vector3(state.x, Math.max(12, state.y + 4), state.z);
    coins.forEach((c, i) => {
      c.visible = true;
      c.position.lerpVectors(startP, q.position, (i + 2) / 11);
    });
  }

  const alertEl = $('center-alert');
  let alertTimer = 0;
  function showAlert(msg, good=false, dur=2.2){
    alertEl.textContent = msg;
    alertEl.className = 'show' + (good ? ' good' : '');
    alertTimer = dur;
  }

  // ==================== BUILD 16-SEGMENT LED THROTTLE SLIDER (GO/STOP) ====================
  const ledStack = $('led-stack');
  const LED_N = 16, ledEls = [];
  for(let i=LED_N-1; i>=0; i--){
    const d = document.createElement('div');
    d.className = 'led-seg';
    ledStack.appendChild(d);
    ledEls.push({el:d, idx:i});
  }
  const throttleHousing = $('throttle-housing');
  const throttleKnob = $('throttle-knob');
  const throttlePct = $('throttle-pct');

  function setThrottle(val){
    state.throttle = Math.max(0, Math.min(1, val));
    const pct = Math.round(state.throttle * 100);
    throttleKnob.style.bottom = (4 + state.throttle * 86) + '%';
    throttlePct.textContent = pct + '%';
    const lit = Math.round(state.throttle * LED_N);
    ledEls.forEach(item => {
      if(item.idx < lit){
        const col = item.idx >= 13 ? '#ef4444' : item.idx >= 10 ? '#f97316' : item.idx >= 6 ? '#facc15' : '#22c55e';
        item.el.style.background = col;
        item.el.style.boxShadow = `0 0 8px ${col}`;
      } else {
        item.el.style.background = 'rgba(255,255,255,0.08)';
        item.el.style.boxShadow = 'none';
      }
    });
  }
  setThrottle(0);

  let thrDrag = false;
  function updateThrottlePointer(clientX, clientY){
    const pt = clientToStage(clientX, clientY);
    const barTop = stageH - (stageH * 0.035) - 176;
    const norm = 1 - ((pt.y - barTop - 8) / (176 - 16));
    setThrottle(norm);
  }
  throttleHousing.addEventListener('pointerdown', e => {
    thrDrag = true; throttleHousing.setPointerCapture(e.pointerId);
    updateThrottlePointer(e.clientX, e.clientY);
  });
  throttleHousing.addEventListener('pointermove', e => { if(thrDrag) updateThrottlePointer(e.clientX, e.clientY); });
  throttleHousing.addEventListener('pointerup', () => { thrDrag = false; });
  throttleHousing.addEventListener('pointercancel', () => { thrDrag = false; });

  const btnBrake = $('btn-brake');
  btnBrake.addEventListener('pointerdown', () => { state.braking = true; setThrottle(0); btnBrake.classList.add('braking'); });
  const endBrake = () => { state.braking = false; btnBrake.classList.remove('braking'); };
  btnBrake.addEventListener('pointerup', endBrake);
  btnBrake.addEventListener('pointerleave', endBrake);
  btnBrake.addEventListener('pointercancel', endBrake);

  // ==================== ANIMATED ROTATING YOKE ("AIRPLANE'S HANDS") ====================
  const yokePad = $('yoke-pad');
  const yokeVisual = $('yoke-visual');
  let yokeDrag = false, yokeVisX = 0, yokeVisY = 0;

  function updateYokePointer(clientX, clientY){
    const pt = clientToStage(clientX, clientY);
    // Pad center in stage-local coordinates
    const padCx = stageW - (stageW * 0.02) - 66;
    const padCy = stageH - (stageH * 0.03) - 15 - 66;
    const maxR = 54;
    let dx = (pt.x - padCx) / maxR;
    let dy = (pt.y - padCy) / maxR;
    const len = Math.hypot(dx, dy);
    if(len > 1){ dx /= len; dy /= len; }
    state.yokeX = dx;
    state.yokeY = dy;
  }
  yokePad.addEventListener('pointerdown', e => {
    yokeDrag = true; yokePad.setPointerCapture(e.pointerId);
    updateYokePointer(e.clientX, e.clientY);
  });
  yokePad.addEventListener('pointermove', e => { if(yokeDrag) updateYokePointer(e.clientX, e.clientY); });
  const endYoke = () => { yokeDrag = false; state.yokeX = 0; state.yokeY = 0; };
  yokePad.addEventListener('pointerup', endYoke);
  yokePad.addEventListener('pointercancel', endYoke);

  // Keyboard Controls
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if(e.code === 'KeyC' && state.mode === 'playing') cycleCamera();
    if(e.code === 'KeyP' && state.mode !== 'lobby') togglePause();
    if(e.code === 'Space' && state.mode === 'playing'){ e.preventDefault(); triggerBoost(); }
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  // ==================== HUD BUTTON HANDLERS ====================
  document.querySelectorAll('.mult-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = Number(btn.dataset.mult);
      state.speedMult = m;
      document.querySelectorAll('.mult-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.mult)===m));
      document.querySelectorAll('.mult-dot').forEach(d => d.classList.toggle('active', Number(d.dataset.dot)===m));
      playTone(420 + m*110, 0.1, 'triangle', 0.08);
    });
  });

  function cycleCamera(){
    state.camMode = (state.camMode + 1) % CAM_NAMES.length;
    $('cock').style.display = (state.camMode === 1) ? 'block' : 'none';
    planeHolder.visible = (state.camMode !== 1);
    showAlert('CAMERA: ' + CAM_NAMES[state.camMode].toUpperCase(), true, 1.3);
  }
  $('btn-cam').addEventListener('click', cycleCamera);

  function togglePause(){
    if(state.mode === 'playing'){
      state.mode = 'paused';
      $('pause-modal').classList.add('show');
    } else if(state.mode === 'paused'){
      state.mode = 'playing';
      $('pause-modal').classList.remove('show');
    }
  }
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-resume').addEventListener('click', togglePause);
  $('btn-back-lobby').addEventListener('click', () => {
    $('pause-modal').classList.remove('show');
    state.mode = 'lobby';
    $('hud').classList.remove('active');
    $('lobby').classList.remove('hidden');
    $('cock').style.display = 'none';
    planeHolder.visible = true;
    resetFlight(true);
  });

  $('act-level').addEventListener('click', () => {
    state.autoLevel = !state.autoLevel;
    $('act-level').classList.toggle('on', state.autoLevel);
    showAlert(state.autoLevel ? 'AUTO-LEVEL ON' : 'MANUAL ROLL', true, 1.3);
  });

  function triggerBoost(){
    if(state.boostCharges <= 0 || state.boostTimer > 0) return;
    state.boostCharges--;
    state.boostTimer = 4.0;
    $('badge-boost').textContent = String(state.boostCharges);
    if(state.throttle < 0.75) setThrottle(0.95);
    playTone(260, 0.25, 'sawtooth', 0.14);
    showAlert('NITRO BOOST ENGAGED!', true, 1.6);
  }
  $('act-boost').addEventListener('click', triggerBoost);

  $('act-weather').addEventListener('click', () => {
    applyWeather(wxIdx + 1);
    showAlert('SKY: ' + WX_KEYS[wxIdx].toUpperCase(), true, 1.4);
  });
  $('btn-weather-lobby').addEventListener('click', () => applyWeather(wxIdx + 1));

  $('act-shield').addEventListener('click', () => {
    state.shieldActive = !state.shieldActive;
    shieldMesh.visible = state.shieldActive;
    $('act-shield').classList.toggle('on', state.shieldActive);
    showAlert(state.shieldActive ? 'SHIELD ON (BOUNCE OFF SOLIDS)' : 'SHIELD OFF', true, 1.5);
  });

  $('act-sound').addEventListener('click', () => {
    soundOn = !soundOn;
    $('act-sound').classList.toggle('on', soundOn);
    $('badge-sound').textContent = soundOn ? 'ON' : 'OFF';
  });

  $('btn-quality').addEventListener('click', e => {
    qualityHigh = !qualityHigh;
    renderer.setPixelRatio(qualityHigh ? Math.min(window.devicePixelRatio||1, 1.6) : 1.0);
    renderer.shadowMap.enabled = qualityHigh && !safeModeActive;
    e.currentTarget.textContent = qualityHigh ? 'Graphics: Ultra PBR' : 'Graphics: Fast Mode';
  });

  function resetFlight(silent=false){
    state.x = here.x; state.y = 0.2; state.z = here.z + 240;
    state.yaw = 0; state.pitch = 0; state.roll = 0;
    state.speed = 0; state.vy = 0;
    state.fuel = 100; state.boostCharges = 3; state.boostTimer = 0;
    state.stalling = false; state.onSurface = true;
    $('badge-boost').textContent = '3';
    setThrottle(0);
    spawnNextRing();
    updateChunks(state.x, state.z);
    if(!silent) showAlert('READY ON ' + here.name.toUpperCase() + ' RUNWAY — DRAG THROTTLE UP!', true, 2.2);
  }
  $('act-reset').addEventListener('click', () => resetFlight(false));

  $('btn-takeoff').addEventListener('click', () => {
    // Request Fullscreen + Landscape Orientation Lock on mobile
    if(document.documentElement.requestFullscreen){
      document.documentElement.requestFullscreen()
        .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
        .catch(() => {});
    }
    initAudio();
    if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    state.mode = 'playing';
    $('lobby').classList.add('hidden');
    $('hud').classList.add('active');
    resetFlight(true);
    tell('Welcome to S T Games. Drag the green throttle up to take off.');
  });

  // ==================== SOLID COLLISION ENGINE (BUILDINGS & MOUNTAINS) ====================
  function triggerCrash(reason){
    const flash = $('impact-flash');
    flash.style.opacity = '0.95';
    setTimeout(() => { flash.style.opacity = '0'; }, 260);
    state.shake = 0.9;
    playTone(85, 0.38, 'sawtooth', 0.22);
    for(let k=0;k<28;k++){
      emitParticle(state.x, state.y + 2, state.z, (rng()-0.5)*28, 6+rng()*16, (rng()-0.5)*28, 1.1);
    }
    showAlert(reason + ' — RETURNING TO AIRPORT!', false, 2.4);
    resetFlight(true);
  }

  function resolveSolidCollisions(){
    const px = state.x, py = state.y + 1.8, pz = state.z;
    const planeR = 4.6; // wingspan/fuselage collision radius

    for(const c of cells.values()){
      // 1. SOLID BUILDINGS, HANGARS & CONTROL TOWERS
      for(let i=0; i<c.solidBoxes.length; i++){
        const b = c.solidBoxes[i];
        const dx = px - b.x, dz = pz - b.z;
        const penX = (b.hw + planeR) - Math.abs(dx);
        const penZ = (b.hd + planeR) - Math.abs(dz);
        if(penX > 0 && penZ > 0 && py < b.h + 2.2){
          if(state.shieldActive){
            // Physically push airplane out of the solid building!
            if(py > b.h - 2.5){
              state.y = b.h + 1.4;
              state.vy = Math.max(8, Math.abs(state.vy));
            } else if(penX < penZ){
              state.x += Math.sign(dx || 1) * (penX + 1.5);
            } else {
              state.z += Math.sign(dz || 1) * (penZ + 1.5);
            }
            state.speed *= 0.65;
            state.shake = 0.45;
            playTone(320, 0.14, 'triangle', 0.15);
            showAlert('SHIELD DEFLECTED OFF SOLID BUILDING!', true, 1.2);
            return;
          } else {
            triggerCrash('SOLID BUILDING IMPACT');
            return;
          }
        }
      }

      // 2. SOLID ALPINE MOUNTAINS (CONICAL SLOPE + PEAK CHECK)
      for(let i=0; i<c.solidPeaks.length; i++){
        const p = c.solidPeaks[i];
        const dx = px - p.x, dz = pz - p.z;
        const dist = Math.hypot(dx, dz);
        if(dist < p.r + planeR){
          const slopeH = p.h * Math.max(0, 1 - dist / (p.r + planeR));
          if(py < slopeH + 3.0){
            if(state.shieldActive){
              // Physically push airplane outward & upward above the solid mountain slope!
              const nx = dx / (dist || 1), nz = dz / (dist || 1);
              state.x += nx * 12;
              state.z += nz * 12;
              state.y = Math.max(state.y, slopeH + 4.5);
              state.vy = Math.max(10, state.vy);
              state.speed *= 0.72;
              state.shake = 0.45;
              playTone(320, 0.14, 'triangle', 0.15);
              showAlert('SHIELD DEFLECTED OFF SOLID MOUNTAIN!', true, 1.2);
              return;
            } else {
              triggerCrash('MOUNTAIN COLLISION');
              return;
            }
          }
        }
      }
    }
  }

  // ==================== SAFE GRAPHICS MODE (FROM CLAUDE GAME) ====================
  function enableSafeMode(){
    if(safeModeActive) return;
    safeModeActive = true;
    scene.remove(water);
    water = new T.Mesh(new T.PlaneGeometry(12000, 12000), new T.MeshLambertMaterial({color:0x0a788c}));
    water.rotation.x = -Math.PI/2; water.position.y = -2;
    scene.add(water);
    scene.environment = null;
    renderer.shadowMap.enabled = false;
    sunLight.castShadow = false;
    renderer.toneMapping = T.NoToneMapping;
    flare.visible = false; rainbow.visible = false;
    sunbeamMat.opacity = 0;
    scene.fog.density = 0.00014;
    $('motion-blur').style.display = 'none';
    scene.traverse(o => { if(o.material){ o.material.needsUpdate = true; if(o.material.metalness > 0.2) o.material.metalness = 0.2; } });
  }
  $('sf').addEventListener('click', () => { enableSafeMode(); $('note').style.display = 'none'; });

  function isScreenBlank(){
    const gl = renderer.getContext();
    const W = gl.drawingBufferWidth, H2 = gl.drawingBufferHeight;
    if(!W || !H2) return false;
    const px = new Uint8Array(4), vals = [];
    for(const x of [0.2,0.4,0.5,0.6,0.8]) for(const y of [0.15,0.35,0.5,0.7]){
      gl.readPixels((W*x)|0, (H2*y)|0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      vals.push(px[0] + px[1] + px[2]);
    }
    return (Math.max(...vals) - Math.min(...vals)) < 22;
  }

  // ==================== RADAR ====================
  const rctx = $('radar-canvas').getContext('2d');
  function drawRadar(){
    rctx.clearRect(0,0,128,128);
    rctx.fillStyle = '#031a12'; rctx.fillRect(0,0,128,128);
    rctx.strokeStyle = 'rgba(52,232,76,0.35)'; rctx.lineWidth = 1.5;
    [22,42,60].forEach(rad => { rctx.beginPath(); rctx.arc(64,64,rad,0,Math.PI*2); rctx.stroke(); });
    const c = Math.cos(state.yaw), n = Math.sin(state.yaw);
    const activeRing = rings[state.stars % 5];
    if(activeRing){
      const dx = activeRing.position.x - state.x, dz = activeRing.position.z - state.z;
      const rx = dx*c - dz*n, ry = dx*n + dz*c;
      const k = Math.min(54 / (Math.hypot(rx,ry) || 1), 0.085);
      rctx.fillStyle = '#ff4a4a';
      rctx.beginPath(); rctx.arc(64 + rx*k, 64 + ry*k, 6, 0, Math.PI*2); rctx.fill();
    }
    rctx.fillStyle = '#34e84c';
    rctx.beginPath(); rctx.moveTo(64,54); rctx.lineTo(58,70); rctx.lineTo(70,70); rctx.closePath(); rctx.fill();
  }

  // ==================== MAIN SIMULATION & RENDER LOOP ====================
  const clock = new T.Clock();
  const camOff = [[0,7.5,22],[0,2.8,-0.6],[11,4.2,3.5],[0,62,10],[7,4.0,-17]];
  const camTarget = new T.Vector3(), camLook = new T.Vector3();
  let lastCamMode = -1, lobbyAngle = 0, bootFrames = 0, bootReady = false;

  const pilotCard = $('pilot-card'), pilotMsg = $('pilot-msg'), fuelFill = $('fuel-fill');
  const valSpd = $('val-spd'), valAlt = $('val-alt'), valHdg = $('val-hdg'), valRings = $('val-rings'), valCoins = $('val-coins');
  const routePill = $('route-pill'), motionBlur = $('motion-blur'), speedLines = $('speed-lines');
  const stallVig = $('stall-vignette'), splashFlash = $('splash-flash');

  function stepPhysics(dt){
    // Merge keyboard inputs
    if(keys['KeyW'] || keys['ArrowUp']) setThrottle(state.throttle + dt*0.65);
    if(keys['KeyS'] || keys['ArrowDown']) setThrottle(state.throttle - dt*0.75);
    let ctrlX = state.yokeX, ctrlY = state.yokeY;
    if(keys['KeyA'] || keys['ArrowLeft'])  ctrlX = -1;
    if(keys['KeyD'] || keys['ArrowRight']) ctrlX = 1;
    if(keys['KeyQ']) ctrlY = -0.85;
    if(keys['KeyE']) ctrlY = 0.85;

    // Smooth animated yoke ("airplane's hands") + Cockpit SVG yoke + 3D GLB control surfaces
    yokeVisX += (ctrlX - yokeVisX) * Math.min(1, dt * 12);
    yokeVisY += (ctrlY - yokeVisY) * Math.min(1, dt * 12);
    yokeVisual.style.transform = `translateY(${(yokeVisY*13).toFixed(1)}px) rotate(${(yokeVisX*56).toFixed(1)}deg) scale(${(1 - yokeVisY*0.07).toFixed(3)})`;
    $('cy').setAttribute('transform', `rotate(${(yokeVisX*52).toFixed(1)} 320 335)`);

    if(planeParts.propeller){
      const rpm = 4 + state.throttle * 46 * state.speedMult + (state.boostTimer > 0 ? 28 : 0);
      planeParts.propeller.rotation.z += dt * rpm;
    }
    if(planeParts.aileronL) planeParts.aileronL.rotation.x += (-yokeVisX*0.45 - planeParts.aileronL.rotation.x) * dt*10;
    if(planeParts.aileronR) planeParts.aileronR.rotation.x += ( yokeVisX*0.45 - planeParts.aileronR.rotation.x) * dt*10;
    if(planeParts.elevator) planeParts.elevator.rotation.x += ( yokeVisY*0.42 - planeParts.elevator.rotation.x) * dt*10;
    if(planeParts.rudder)   planeParts.rudder.rotation.y   += (-yokeVisX*0.38 - planeParts.rudder.rotation.y) * dt*10;

    // Surface detection (Land vs Turquoise Fjord Water)
    const lx = state.x - Math.round(state.x / S) * S;
    const onWaterZone = (lx > -700 && lx < -560);
    const floorY = onWaterZone ? -1.85 : 0.15;
    const isAirborne = state.y > floorY + 0.65;

    // Fuel & Boost
    if(state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
    if(state.throttle > 0.05) state.fuel = Math.max(0, state.fuel - dt * (0.4 + state.throttle * 0.75));
    const effThrottle = state.fuel > 0 ? state.throttle : 0;

    // Thrust vs Drag
    const mult = 1 + (state.speedMult - 1) * 0.38;
    const maxV = 84 * mult + (state.boostTimer > 0 ? 44 : 0);
    const thrust = effThrottle * (54 * mult) + (state.boostTimer > 0 ? 58 : 0);
    const drag = (state.onSurface ? 13.5 : 8.5) + state.speed * 0.25 + (state.braking ? 38 : 0);
    const gravSlope = -Math.sin(state.pitch) * 16;
    state.speed = Math.max(0, Math.min(maxV, state.speed + (thrust - drag + gravSlope) * dt));

    // Roll & Yaw
    const targetRoll = -yokeVisX * (isAirborne ? 0.84 : 0.08);
    if(Math.abs(yokeVisX) > 0.04) state.roll += (targetRoll - state.roll) * dt * 5.2;
    else state.roll += (0 - state.roll) * dt * (state.autoLevel || !isAirborne ? 4.5 : 1.5);
    const turnAuth = Math.min(1, state.speed / 18);
    state.yaw += (state.roll * 0.95 - yokeVisX * 0.38) * turnAuth * dt;

    // REALISTIC STALL & GRAVITY PHYSICS (Airplane falls down when not accelerating!)
    const STALL_SPEED = 32;
    if(isAirborne && state.speed < STALL_SPEED){
      state.stalling = true;
      const sev = 1 - (state.speed / STALL_SPEED);
      state.pitch += ((-0.32 - sev * 0.46) - state.pitch) * dt * 2.5;
      const liftRatio = Math.pow(state.speed / STALL_SPEED, 1.85);
      state.vy = Math.max(-44, state.vy - 22 * (1 - liftRatio * 0.78) * dt);
    } else {
      state.stalling = false;
      const wantPitch = Math.max(-0.52, Math.min(0.52, -yokeVisY * 0.5 + (effThrottle > 0.55 && state.speed > 30 && Math.abs(yokeVisY) < 0.08 ? 0.08 : 0)));
      const pitchAuth = Math.min(1, state.speed / 26);
      state.pitch += (wantPitch * pitchAuth - state.pitch) * dt * 4.4;
      if(state.speed >= 26){
        state.vy += (Math.sin(state.pitch) * state.speed * 0.9 - state.vy) * dt * 4.2;
      } else {
        state.vy += ((isAirborne ? -11 : 0) - state.vy) * dt * 3.0;
      }
    }

    // Integrate Position
    state.x -= Math.sin(state.yaw) * state.speed * dt;
    state.z -= Math.cos(state.yaw) * state.speed * dt;
    state.y += state.vy * dt;

    // Ground & Water Surface Contact
    if(state.y <= floorY){
      if(isAirborne && state.vy < -15){
        if(onWaterZone){
          splashFlash.style.opacity = '0.9'; setTimeout(() => { splashFlash.style.opacity = '0'; }, 240);
          playTone(110, 0.25, 'triangle', 0.16);
          for(let k=0;k<18;k++) emitParticle(state.x, -1.5, state.z, (rng()-0.5)*14, 5+rng()*10, (rng()-0.5)*14, 0.9);
        } else {
          triggerCrash('HARD LANDING');
          return;
        }
      }
      state.y = floorY;
      state.vy = Math.max(0, state.vy);
      state.pitch = Math.max(0, state.pitch);
      state.onSurface = true;
      if(onWaterZone && state.speed > 7){
        const side = Math.cos(state.yaw) * 2.1, sideZ = -Math.sin(state.yaw) * 2.1;
        emitParticle(state.x + side, -1.5, state.z + sideZ, (rng()-0.5)*5, 3+rng()*5, (rng()-0.5)*5, 0.75);
        emitParticle(state.x - side, -1.5, state.z - sideZ, (rng()-0.5)*5, 3+rng()*5, (rng()-0.5)*5, 0.75);
      }
    } else {
      state.onSurface = false;
    }

    // SOLID BUILDINGS & MOUNTAINS COLLISION CHECK
    resolveSolidCollisions();

    // Airport Discovery, Refueling & Voice Announcements
    const c = here;
    const distAir = Math.hypot(state.x - c.x, state.z - c.z);
    const aKey = c.x + ',' + c.z;
    if(distAir < 700 && state.nearAirport !== aKey){
      state.nearAirport = aKey;
      tell(`You are near ${c.name} airport.`);
    }
    if(distAir < 330 && !onWaterZone && state.y < 0.6 && state.speed < 22){
      state.fuel = 100;
      if(!state.visitedAirports.has(aKey)){
        state.visitedAirports.add(aKey);
        state.coins += 500;
        tell(`Welcome to ${c.name}. Fuel filled. Plus 500 coins!`);
      }
    }

    // Arches & Coins Collection
    const pVec = new T.Vector3(state.x, state.y + 2.2, state.z);
    coins.forEach(coin => {
      if(coin.visible && pVec.distanceTo(coin.position) < 9.5){
        coin.visible = false;
        state.coins += 50;
        playTone(960, 0.09, 'triangle', 0.1);
      }
    });
    const activeRing = rings[state.stars % 5];
    if(activeRing && pVec.distanceTo(activeRing.position) < 20){
      state.stars++;
      state.coins += 200;
      state.fuel = Math.min(100, state.fuel + 25);
      playTone(660, 0.15, 'sine', 0.14);
      setTimeout(() => playTone(880, 0.22, 'sine', 0.14), 100);
      showAlert(state.stars % 5 ? 'ARCH CLEARED! +200 COINS' : 'LAP COMPLETE! +200 COINS', true, 1.8);
      spawnNextRing();
    }
    if(state.coins > state.best){
      state.best = state.coins;
      try{ localStorage.sfbest = state.best; }catch(e){}
    }
  }

  function updateTraffic(dt){
    trafficClock += dt;
    const c = here, u = (trafficClock % 40) / 40;
    const L = Math.min(1, u / 0.7), T0 = Math.max(0, (u - 0.2) / 0.8);
    aiPlanes[0].position.set(c.x + 12, Math.max(1, 220*(1 - L/0.75)), c.z + 1500 - 1750*L);
    aiPlanes[0].rotation.set(L < 0.75 ? -0.07 : 0, 0, 0);
    aiPlanes[1].position.set(c.x - 12, Math.max(1, (T0 - 0.3)*400), c.z + 270 - T0*T0*2200);
    aiPlanes[1].rotation.set(T0 > 0.3 ? 0.18 : 0, 0, 0);
    for(let k=2; k<5; k++){
      const a = trafficClock*0.09 + k*2.1, rad = 460 + k*130;
      aiPlanes[k].position.set(c.x + Math.cos(a)*rad, 125 + k*45, c.z + Math.sin(a)*rad);
      aiPlanes[k].rotation.set(0, -a + Math.PI, 0.24);
    }
    if(state.mode === 'playing' && Math.hypot(state.x - c.x, state.z - c.z) < 850){
      const ev = u < 0.18 ? 'landing' : (u > 0.35 && u < 0.52) ? 'taking off' : '';
      const key = ev && (c.name + ev + Math.floor(trafficClock / 40));
      if(ev && key !== lastTrafficAnnouncement){
        lastTrafficAnnouncement = key;
        tell(`Attention. An airplane is ${ev} at ${c.name} airport.`);
      }
    }
  }

  function stepLoadBar(pct, txt){
    const pg = $('pg'), pt = $('pt');
    if(pg) pg.style.width = pct + '%';
    if(pt) pt.textContent = txt;
  }

  function loop(){
    requestAnimationFrame(loop);
    try{
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if(!bootReady){
        bootFrames++;
        if(bootFrames < 8){
          updateChunks(0, 240);
          stepLoadBar(15 + bootFrames * 8, 'Building PBR Manhattan cities & alpine fjord…');
        } else {
          stepLoadBar(82, window.modelOK ? 'Checking 3D graphics…' : 'Loading STGames Seaplane…');
        }
      }

      // Particles update
      for(let i=0;i<PART_N;i++){
        if(partLife[i] > 0){
          partLife[i] -= dt * 1.3;
          partPos[i*3]   += partVel[i].x * dt;
          partPos[i*3+1] += partVel[i].y * dt;
          partPos[i*3+2] += partVel[i].z * dt;
          partVel[i].y -= 16 * dt;
          if(partLife[i] <= 0) partPos[i*3+1] = -999;
        }
      }
      partGeo.attributes.position.needsUpdate = true;

      if(alertTimer > 0){ alertTimer -= dt; if(alertTimer <= 0) alertEl.className = ''; }
      if(state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);

      if(state.mode === 'playing'){
        stepPhysics(dt);
        updateChunks(state.x, state.z);
        updateWorldLife(dt);
        updateTraffic(dt);
        if((wxTimer += dt) > 60) applyWeather(wxIdx + 1);
      } else if(state.mode === 'lobby'){
        lobbyAngle += dt * 0.24;
        if(planeParts.propeller) planeParts.propeller.rotation.z += dt * 14;
        updateTraffic(dt);
      }

      // Sync aircraft transform
      playerRoot.position.set(state.x, state.y, state.z);
      playerRoot.rotation.set(state.pitch, state.yaw, state.roll);
      playerRoot.updateMatrixWorld();

      coins.forEach(c => { if(c.visible) c.rotation.z = elapsed * 2.6; });
      rings.forEach((r, i) => { if(r.visible) r.scale.setScalar(1 + 0.05*Math.sin(elapsed*4.5)); });

      // Camera positioning
      if(state.mode === 'lobby'){
        camera.position.set(state.x + Math.sin(lobbyAngle)*22, state.y + 7.5 + Math.sin(elapsed*0.7)*1.2, state.z + Math.cos(lobbyAngle)*22);
        camera.lookAt(state.x, state.y + 2.4, state.z - 8);
      } else {
        const off = camOff[state.camMode];
        const cs = Math.cos(state.yaw), sn = Math.sin(state.yaw);
        if(state.camMode === 1){
          playerRoot.localToWorld(camera.position.set(off[0], off[1], off[2]));
          camera.quaternion.copy(playerRoot.quaternion);
        } else {
          camTarget.set(state.x + off[0]*cs + off[2]*sn, state.y + off[1], state.z - off[0]*sn + off[2]*cs);
          if(state.camMode === lastCamMode) camera.position.lerp(camTarget, 1 - Math.exp(-dt * 8));
          else camera.position.copy(camTarget);
          camera.lookAt(camLook.set(state.x, state.y + 2.4, state.z));
        }
        lastCamMode = state.camMode;
        const targetFov = 58 + (state.speed / 120) * 16 + (state.boostTimer > 0 ? 7 : 0);
        camera.fov += (targetFov - camera.fov) * dt * 4.5;
        if(state.shake > 0 || (state.speed > 20 && state.onSurface)){
          const mag = state.shake * 0.65 + (state.onSurface ? 0.07 : 0);
          camera.position.x += (R()-0.5) * mag;
          camera.position.y += (R()-0.5) * mag;
        }
        camera.updateProjectionMatrix();
      }

      // World-following sky, water, sun, volumetrics & rain
      skyMesh.position.copy(camera.position);
      water.position.set(state.x, -2, state.z);
      if(water.material.uniforms && water.material.uniforms.time) water.material.uniforms.time.value = elapsed * 0.65;
      sunLight.position.set(state.x + 120, state.y + 180, state.z + 80);
      sunLight.target.position.copy(playerRoot.position);
      flare.position.set(camera.position.x + 1500, camera.position.y + 720, camera.position.z - 3800);
      rainbow.position.set(camera.position.x - 520, 85, camera.position.z - 3400);
      sunbeamGroup.position.set(state.x, 0, state.z);
      cloudGroup.position.set(state.x, 0, state.z);
      rainLines.position.set(camera.position.x, camera.position.y - ((elapsed*28) % 20) + 10, camera.position.z);

      // Post FX & Audio
      if(!safeModeActive){
        const blurPx = Math.max(0, (state.speed - 48) / 26);
        motionBlur.style.backdropFilter = motionBlur.style.webkitBackdropFilter = blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      }
      speedLines.style.opacity = Math.min(0.75, Math.max(0, (state.speed - 52)/70) + (state.boostTimer>0 ? 0.35 : 0)).toFixed(2);
      stallVig.style.opacity = state.stalling ? (0.45 + Math.abs(Math.sin(elapsed*7))*0.45).toFixed(2) : '0';

      if(audioCtx && soundOn && state.mode === 'playing'){
        engGain.gain.setTargetAtTime(0.02 + state.throttle*0.08, audioCtx.currentTime, 0.08);
        engOsc.frequency.setTargetAtTime(48 + state.speed*1.35 + (state.boostTimer>0?45:0), audioCtx.currentTime, 0.08);
        windGain.gain.setTargetAtTime(Math.min(0.1, state.speed*0.0011), audioCtx.currentTime, 0.1);
        if(state.stalling && elapsed - lastStallBeep > 0.55){
          lastStallBeep = elapsed; playTone(820, 0.12, 'square', 0.08);
        }
      } else if(audioCtx && engGain){
        engGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
        windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
      }

      // HUD Updates
      if(state.mode === 'playing'){
        const kmh = Math.round(state.speed * 3.6);
        const alt = Math.max(0, Math.round(state.y + 2));
        const hdg = (((-state.yaw * 57.2958) % 360) + 360) % 360 | 0;
        valSpd.textContent = kmh + ' KM/H';
        valSpd.className = 't-val ' + (state.stalling ? 'danger' : 'cyan');
        valAlt.textContent = alt + ' M';
        valHdg.textContent = hdg + '°';
        valRings.textContent = (state.stars % 5) + '/5';
        valCoins.textContent = String(state.coins);

        const distKm = (Math.hypot(state.x - here.x, state.z - here.z) / 1000).toFixed(1);
        routePill.textContent = `✈ ${here.name} Airport · ${distKm} km · Best 💵 ${state.best}`;
        fuelFill.style.width = Math.max(0, state.fuel).toFixed(1) + '%';
        $('n1').setAttribute('transform', `rotate(${Math.min(140, kmh - 140)} 230 285)`);
        $('n2').setAttribute('transform', `rotate(${Math.min(140, alt - 140)} 410 285)`);

        if(state.stalling){
          pilotCard.classList.add('warn');
          pilotMsg.textContent = 'STALLING! PLANE IS FALLING — DRAG GREEN THROTTLE UP!';
          if(alertTimer <= 0) showAlert('STALL WARNING — DRAG THROTTLE UP!', false, 0.4);
        } else {
          pilotCard.classList.remove('warn');
          if(state.onSurface && state.throttle < 0.25) pilotMsg.textContent = 'DRAG THE GREEN THROTTLE UP (GO) TO TAKE OFF!';
          else if(state.onSurface) pilotMsg.textContent = 'SPEEDING UP — PULL YOKE DOWN TO CLIMB INTO THE SKY!';
          else if(state.throttle < 0.35) pilotMsg.textContent = 'LOW THRUST — KEEP SPEED UP OR THE AIRPLANE WILL FALL!';
          else pilotMsg.textContent = 'FLY THROUGH ARCHES & DISCOVER AIRPORTS — BUILDINGS & MOUNTAINS ARE SOLID!';
        }
        drawRadar();
      }

      renderer.render(scene, camera);

      if(!bootReady && bootFrames > 18 && (window.modelOK || bootFrames > 260)){
        if(!window.modelOK) note('Seaplane model took too long to load.');
        if(isScreenBlank()){
          if(!safeModeActive){
            enableSafeMode(); bootFrames = 14;
            note('Blank GPU frame detected — switched to safe graphics automatically.');
            return;
          }
        }
        bootReady = true;
        stepLoadBar(100, 'Ready');
        $('load').style.display = 'none';
      }
    }catch(e){
      note('Game error: ' + e.message);
      if(!safeModeActive) enableSafeMode();
    }
  }

  if(!renderer.capabilities.isWebGL2) note('Older WebGL detected — some reflections may simplify.');
  spawnNextRing();
  requestAnimationFrame(loop);
})();
