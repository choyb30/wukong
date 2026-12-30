// Area loading screens (2026-12-19). Hayden's painted screens, one per area.
// While a screen shows, the game is paused and the ground tiles around Wukong and
// along the trail ahead are painted, so walking afterwards doesn't stop to paint them.
// A screen shows when the game opens, on the first visit to each area, when entering
// or leaving Mount Lingtai, and after a long jump (shrine return, cloud travel), but
// only if enough ground is missing. Add ?noloading to the address to turn it off,
// or call LoadingScreen.show('peach') from the console to preview one.
const LoadingScreen=(()=>{
 // ---- Tuning ----
 const MIN_SHOW_MS=1100      // the screen stays at least this long so the art can be seen
 const FADE_MS=300           // fade out
 const PAINT_BUDGET_MS=28    // ground painting per animation frame while the screen shows
 const AHEAD=2400            // also paint tiles along the trail this far from Wukong
 const MAX_TILES=48          // most tiles painted per screen
 const TILE_BONUS=36         // extra ground tiles kept in memory (about 1 MB each)
 const ART_WAIT_MS=9000      // the longest it waits for pictures of the map that are still loading
 const MIN_MISSING=3         // don't show a screen if fewer tiles than this are missing
 const JUMP=1500             // a move this long in one frame counts as a jump
 // Which painted screen each first-map biome uses.
 const BIOME_AREA={
  'Southern Foothills':'foothills','Peach Blossom Valley':'peach','Jade River Basin':'bamboo',
  'Bamboo Gorge':'bamboo','Pine Terrace':'frost','Northern Ravine':'frost'
 }
 // Bar positions inside each 1512×2688 painting (made by the bake step; see CLAUDE.md).
 const BAR={
  ravine:{x0:242,x1:1273,y:2332,fill:[0,0,600,50],orn:[0,52,60,60],oy:2327,left:150,right:1365},
  bamboo:{x0:279,x1:1239,y:2440,fill:[0,0,601,60],orn:[0,62,126,70],oy:2436,left:93,right:1420},
  foothills:{x0:289,x1:1231,y:2370,fill:[0,0,589,62],orn:[0,64,126,66],oy:2369,left:85,right:1408},
  lingtai:{x0:314,x1:1201,y:2522,fill:[0,0,554,58],orn:[0,60,118,62],oy:2521,left:112,right:1365},
  frost:{x0:299,x1:1219,y:2327,fill:[0,0,611,63],orn:[0,65,109,156],oy:2294,left:88,right:1392},
  peach:{x0:319,x1:1201,y:2437,fill:[0,0,586,63],orn:[0,65,102,99],oy:2412,left:145,right:1368}
 }
 // Off with ?noloading. Automated tests (navigator.webdriver) drive the game directly,
 // so it stays off for them unless the address has ?loading.
 const off=/[?&]noloading\b/.test(location.search)||(navigator.webdriver&&!/[?&]loading\b/.test(location.search))
 const art={}
 function load(key){
  if(!art[key]){
   const base=SeaMemory.image(),bar=SeaMemory.image()
   base.src='art/loading/'+key+'-2.webp';bar.src='art/loading/'+key+'-bar.webp'
   art[key]={base,bar}
  }
  return art[key]
 }
 // Fetch the paintings once the page is idle so the first screen has its art.
 addEventListener('load',()=>setTimeout(()=>{if(!off)for(const k in BAR)if(k!=='ravine'||window.Ravine?.wanted)load(k)},1500))

 // ---- Overlay ----
 let el,cv,blur,job=null
 function build(){
  if(el)return
  el=document.createElement('div');el.id='loadScreen'
  el.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#0b1611;opacity:1;transition:opacity '+FADE_MS+'ms;touch-action:none'
  blur=document.createElement('div')
  blur.style.cssText='position:absolute;inset:-24px;background:center/cover no-repeat;filter:blur(14px) brightness(.72)'
  cv=SeaMemory.canvas();cv.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  el.append(blur,cv)
  for(const t of ['pointerdown','pointermove','pointerup','touchstart','touchmove','click'])el.addEventListener(t,e=>{e.preventDefault();e.stopPropagation()},{passive:false})
 }
 function draw(p){
  const key=job.key,b=BAR[key],a=load(key)
  const dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H)
  if(!a.base.complete||!a.base.naturalWidth){
   // Art still downloading: a plain bar.
   const w=Math.min(W*.7,420),x=(W-w)/2,y=H*.82
   g.fillStyle='#3a3022';g.fillRect(x,y,w,10);g.fillStyle='#e8c56a';g.fillRect(x,y,w*p,10)
   return
  }
  if(!blur.style.backgroundImage)blur.style.backgroundImage='url("'+a.base.src+'")'
  const iw=a.base.naturalWidth,ih=a.base.naturalHeight
  // Fill the height, but never crop the progress bar off the sides.
  const s=Math.min(H/ih,W/(b.right-b.left+40)),ox=W/2-(b.left+b.right)/2*s,oy=(H-ih*s)/2
  g.save();g.translate(ox,oy);g.scale(s,s)
  // Taller phones: the painting's own edge, mirrored, fills what is left above and below.
  const gap=Math.min(ih,Math.ceil(oy/s)+1)
  if(oy>0){
   g.save();g.scale(1,-1);g.drawImage(a.base,0,0,iw,gap,0,0,iw,gap);g.drawImage(a.base,0,ih-gap,iw,gap,0,-ih-gap,iw,gap);g.restore()
  }
  g.drawImage(a.base,0,0)
  if(a.bar.complete&&a.bar.naturalWidth){
   const [fx,fy,fw,fh]=b.fill,[rx,ry,rw,rh]=b.orn
   const lo=b.x0+rw*.7,edge=lo+(b.x1-lo)*p,w=edge-b.x0-rw/2
   if(w>1)g.drawImage(a.bar,fx,fy,fw,fh,b.x0,b.y,w,fh)
   g.drawImage(a.bar,rx,ry,rw,rh,edge-rw,b.oy,rw,rh)
  }
  g.restore()
 }

 // ---- Which ground to paint ----
 function area(r){
  if(r.ravine)return 'ravine'
  if(r.subzone==='lingtai')return 'lingtai'
  if(r.subzone)return null   // the Dragon Palace has its own curtain (dragon-sea.js)
  const m=r.land
  if(!m?.wild||!m.biomeOf)return null
  return BIOME_AREA[m.biomeOf(r.px,r.py)?.name]||null
 }
 function wanted(r){
  const m=r.land,h=gameHUD.height,wing=gameHUD.wing,cy=gameHUD.center()
  const out=new Map(),px=r.px,py=r.py
  function windowAt(x,y,ring){
   const left=x-200,top=y-cy
   for(let j=Math.floor((top-ring)/512);j*512<top+h+ring;j++)
   for(let i=Math.floor((left-wing-ring)/512);i*512<left+400+wing+ring;i++){
    const k=i+','+j
    if(!out.has(k))out.set(k,{i,j,d:Math.hypot(i*512+256-px,j*512+256-py)})
   }
  }
  windowAt(px,py,512)
  // The trail ahead and behind: main route and side paths.
  const routes=[m.nodes||[],...(m.wild?.spurs||[]).map(s=>s.pts)]
  for(const pts of routes)for(let n=1;n<pts.length;n++){
   const a=pts[n-1],b=pts[n],L=Math.hypot(b.x-a.x,b.y-a.y)||1
   for(let t=0;t<=L;t+=160){
    const x=a.x+(b.x-a.x)*t/L,y=a.y+(b.y-a.y)*t/L
    if(Math.hypot(x-px,y-py)<AHEAD)windowAt(x,y,0)
   }
  }
  return [...out.values()].sort((a,b)=>a.d-b.d).slice(0,MAX_TILES)
 }
 function missing(r,list){return list.filter(t=>!r.land.tiles.has(t.i+','+t.j)).length}

 // ---- Show, paint, hide ----
 function show(key,r=run){
  if(!BAR[key])return false
  build()
  const m=r?.land
  const list=m?.render&&m.tiles?wanted(r).filter(t=>!m.tiles.has(t.i+','+t.j)):[]
  if(m)m.tileBonus=TILE_BONUS
  job={key,r,m,tiles:m?.tiles,list,total:Math.max(1,list.length),done:0,start:performance.now(),shown:0}
  try{keys.clear();drag=null}catch{}
  el.style.opacity='1';blur.style.backgroundImage='';document.body.append(el)
  requestAnimationFrame(tick)
  return true
 }
 function tick(){
  if(!job)return
  const now=performance.now()
  // He has already been taken to another map (the Underworld, Lingtai): show that place's screen, or none.
  if(job.m&&job.m===job.r.land&&job.m.tiles!==job.tiles&&area(job.r)!==job.key){
   const r=job.r,key=area(r);job=null;el.remove()
   if(key)show(key,r)
   return
  }
  // Stop if the map changed under us (e.g. Lingtai swap).
  if(job.m&&job.r.land.tiles!==job.tiles)job.list.length=job.done
  let waiting=job.m?.ready&&!job.m.ready()   // a painted map waits for its pictures (lingtai.js)
  // The mountain waits for its pictures too: ground painted without them would only be painted again.
  if(!waiting&&!job.m?.ready&&job.m?.wild&&!job.done&&now-job.start<ART_WAIT_MS&&(asset.wait?.size||!window.PaintedGround?.ready())){waiting=true;job.art=true}
  while(!waiting&&job.done<job.list.length&&performance.now()-now<PAINT_BUDGET_MS){
   const {i,j}=job.list[job.done++],k=i+','+j,m=job.m
   if(m.tiles.has(k)&&!m.tiles.get(k).old)continue
   const limit=(m.cacheLimit||20)
   if(m.tiles.size>=limit){const first=m.tiles.keys().next().value;m.tiles.get(first).width=0;m.tiles.delete(first)}
   const old=m.tiles.get(k);if(old){old.width=0;m.tiles.delete(k)}
   try{m.tiles.set(k,m.render(i*512,j*512))}catch(err){console.error('Loading screen paint',err);job.list.length=job.done}
  }
  const elapsed=now-job.start,most=job.art?.3:0   // the first part of the bar is the pictures, when it had to wait for them
  const real=waiting&&job.art?Math.min(most,elapsed/10000):most+(1-most)*job.done/job.total
  // The bar follows the real work, but eases so short loads still read as a fill.
  const p=Math.min(real,elapsed/MIN_SHOW_MS)
  job.shown+=(p-job.shown)*.35
  const whole=job.done>=job.list.length&&!waiting
  draw(whole&&elapsed>=MIN_SHOW_MS?1:job.shown)
  if(whole&&elapsed>=MIN_SHOW_MS)return finish()
  requestAnimationFrame(tick)
 }
 function finish(){
  const done=job;job=null
  el.style.opacity='0'
  setTimeout(()=>{if(!job)el.remove()},FADE_MS)
  try{last=performance.now()}catch{}
  return done
 }

 // ---- Triggers ----
 const seen=new WeakMap()
 let lastPos=null
 function check(r){
  if(off||job||!active||!r?.land?.tiles||!r.land.render)return
  try{if(modal.open)return}catch{}
  if(r.hall||r.vista)return
  const key=area(r);if(!key)return
  const m=r.land
  let areas=seen.get(m.tiles),why=''
  if(!areas){areas=new Set();seen.set(m.tiles,areas);why='enter'}
  else if(!areas.has(key))why='area'
  else if(lastPos&&Math.hypot(r.px-lastPos.x,r.py-lastPos.y)>JUMP)why='jump'
  lastPos={x:r.px,y:r.py}
  areas.add(key)
  if(!why)return
  if(missing(r,wanted(r))<MIN_MISSING)return
  show(key,r)
 }
 const walk=walkView
 walkView=function(r){check(r);if(job)return;return walk.apply(this,arguments)}   // nobody sees the map under the screen that just went up
 const stepWas=step
 step=function(){if(job)return;return stepWas.apply(this,arguments)}
 const paintWas=paint
 paint=function(){if(job)return;return paintWas.apply(this,arguments)}
 return {show,get busy(){return !!job},area,wanted,tuning:{MIN_SHOW_MS,MAX_TILES,TILE_BONUS}}
})()
