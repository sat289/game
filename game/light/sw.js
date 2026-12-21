const CACHE='st-games-real-ar-v4';
const CORE=["./", "./index.html", "./style.css", "./main.js", "./manifest.json", "./ar-studio.html", "./solo/ar-studio.js", "./multiple/index.html", "./multiple/style.css", "./multiple/main.js", "./solo/ai_cover.js", "./solo/animations.css", "./solo/dialogues.js", "./solo/drone_assault.png", "./solo/drone_boss.png", "./solo/drone_scout.png", "./solo/ffa_card.png", "./solo/firing.js", "./solo/gun_fp_viper.png", "./solo/guns.html", "./solo/guns.js", "./solo/index.html", "./solo/lobby_bg.png", "./solo/main.js", "./solo/policies.html", "./solo/policies.js", "./solo/rules.js", "./solo/sfx.js", "./solo/shaka_crest.png", "./solo/solo_drone_card.png", "./solo/style.css", "./solo/supply_crate.png", "./solo/teams_card.png", "./solo/vfx.js", "./solo/viper_pistol.png", "./solo/spatial-director.js", "./solo/spatial-director.css", "./solo/xr-ar.js", "./solo/config/drones.json", "./solo/config/rules.json", "./solo/config/waves.json", "./solo/config/settings.json", "./solo/config/dialogues.json"];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request; if(req.method!=='GET')return;
 const url=new URL(req.url); if(url.origin!==location.origin)return;
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));} return res;
 }).catch(()=>caches.match('./offline.html'))));
});
