// Offline support. Code files load from the network first so updates arrive
// straight away; artwork loads from the cache first. Bump VERSION when
// artwork files change so players download the new versions.
// Code is fetched with cache:'no-cache' so the phone always checks GitHub for a
// newer copy instead of reusing one from its 10-minute browser cache.
const prefix='wukong-'+self.registration.scope+'-'
const VERSION=prefix+'v35'
const FILES=['./loading-screen.js','./art/loading/foothills.webp','./art/loading/foothills-bar.webp','./art/loading/peach.webp','./art/loading/peach-bar.webp','./art/loading/bamboo.webp','./art/loading/bamboo-bar.webp','./art/loading/frost.webp','./art/loading/frost-bar.webp','./art/loading/lingtai.webp','./art/loading/lingtai-bar.webp','./onboarding.js','./today-feedback.js','./splash-screen.js','./icons/crown-mark.png','./profile-button-addon.js','./mountain-render.js','./mob-animator.js','./bird-map.js','./art/foothills-map.jpg','./art/mountain-map.jpg','./fort-art.js','./art/forts.png','./art/fort-details.png','./art/foes-foothills.png','./fighter.js','./peach-valley-addon.js','./art/peach-valley-landmarks.png','./art/peach-valley-camps.png','./art/peach-valley-cast.png','./art/peach-valley-foes.png','./game-hud.js','./art/today-bg.png','./art/foothill-camp.png','./art/satchel.png','./art/peak.webp','./art/water.webp','./art/jade-lion.webp','./art/shore.webp','./art/ridge.webp','./art/stone-hall.webp','./','./index.html','./style.css','./habit-progression-addon.js','./art/lingtai.png','./lingtai-interlude-spec.js','./lingtai.js','./habits-first-w25-addon.js','./app.js','./manifest.webmanifest','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png',  "./art/0.gif",  "./art/1.gif",  "./art/2.gif",  "./art/3.gif",  "./art/4.gif",  "./art/arms.webp",  "./art/beasts.webp",  "./art/bodies.webp",  "./art/cast1.webp",  "./art/cast2.webp",  "./art/courts.webp",  "./art/demons.webp",  "./art/east.webp",  "./art/faces.webp",  "./art/grove.webp",  "./art/landmarks.webp",  "./art/lineup.webp",  "./art/awakening.webp",  "./art/valleys.webp",  "./art/west.webp","./art/props2.webp","./art/tex-grass.webp","./art/tex-sand.webp","./art/tex-water.webp","./art/biome-flora.webp","./art/biome-env.webp","./art/tex-foothills.webp","./art/tex-river.webp","./art/tex-bamboo.webp","./art/tex-pine.webp","./art/tex-ravine.webp","./art/tex-snow.webp"]
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin)return
 const code=req.mode==='navigate'||/\.(html|js|css|webmanifest)$/.test(url.pathname)||url.pathname.endsWith('/')
 if(code){
  e.respondWith(fetch(req,{cache:'no-cache'}).then(res=>{if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy))}return res}).catch(()=>caches.match(req,{cacheName:VERSION,ignoreSearch:true}).then(hit=>hit||caches.match('./index.html',{cacheName:VERSION}))))
 }else{
  e.respondWith(caches.match(req,{cacheName:VERSION}).then(hit=>hit||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy))}return res})))
 }
})
