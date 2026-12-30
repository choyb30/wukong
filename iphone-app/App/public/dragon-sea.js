// The Dragon Palace under the East Sea (quests 11 to 13). A map of its own, painted, 1800 by 3860 steps, south to north:
// landing pool, guard camp, Coral Gate, bridge over the trench, weapons yard, palace, treasury with the iron pillar.
// This file is the ground, buildings, walls, people, the six palace rooms, the map screen and finding the way.
// The quests are in palace-quests.js, the two fights in sea-fights.js. Art: tools/cut-palace.py (same numbers as here).
// It works like Mount Lingtai (lingtai.js): the active map and route objects stay, so the HUD, the wind and the fights keep working.
const DragonSea=(()=>{
 const ID='palace',NAME='Dragon Palace',W=1800,H=3860
 // ===== PALACE PLACES (map steps; x, y is the middle of the foot of a thing) =====
 const PATH=900
 const POOL={x:900,y:3606},RING={x:900,y:3045},GATE={x:900,y:2806},YARD={x:900,y:1890}    // where he lands; the dragon stone; the Coral Gate; the weapons yard
 const DOOR={x:900,y:1412},LIBRARY={x:250,y:1404},QUEEN={x:1572,y:1404},GUARDS={x:1612,y:1860}   // the way in; where the turtle, the queen and the guard stand
 const PILLAR={x:900,y:390},TREASURE={x:898,y:372},CURRENT={x:1424,y:392}                 // the pillar's foot; middle of the round floor; the current that carries him home
 const STANDS=[{x:740,y:1950,art:'sword'},{x:900,y:1950,art:'fork'},{x:1060,y:1950,art:'halberd'}]
 const LEDGES=[[762,878,62],[1540,1656,62]],TRENCH=[2276,2632],BRIDGE=50      // top, foot and half width of the stairs; the trench; half width of the bridge
 const DEEP='#163e50',FADE=.42                    // the dark water round the map; how solid a building is with Wukong behind it
 const SHARP=1.5,PIECE=600                        // picture dots per step, size of one piece of floor
 // Things that stand here: art, x, y, how deep its solid foot is (0 = you can walk through it), size (1 = as painted), 1 = mirrored
 const THINGS=[
  ['front',900,1398,110],['clam',250,1386,20,1.2],['fan',176,1372,12],['coral',322,1366,12],['clam',1572,1386,20,1.2],['reef',1500,1366,14],['fan',1650,1372,12],['tent',1612,1848,40],['gate',GATE.x,GATE.y,0],
  ['lion',760,1444,24,.8],['lion',1040,1444,24,.8,1],['lamp',662,1512,12],['lamp',1138,1512,12],
  ['lamp',470,1492,12],['lamp',1330,1492,12],
  ['rack',560,1748,18],['rack',1240,1748,18],['lamp',490,1700,12],['lamp',1310,1700,12],['lamp',490,2084,12],['lamp',1310,2084,12],['banner',700,1730,10],['banner',1100,1730,10],
  ['clam',120,1850,20],['shut',300,1840,20],['clam',140,1990,20],['shut',330,2010,20],['fan',215,1800,12],['kelp',60,1900,0],['weed',400,2040,0],
  ['tent',330,2990,40],['tent',150,3060,40],['tent',1480,2990,40,1,1],['rack',1620,3040,18],['banner',600,2880,10],['banner',1200,2880,10],['lamp',586,3240,12],['lamp',1214,3240,12],
  ['ship',390,3500,44],['chest',560,3560,14],['clam',250,3600,20,.8],
  ['bubbles',CURRENT.x,CURRENT.y,0,1.1],
  // Plants and rocks. They keep clear of the paths.
  ['reef',90,1010,14],['kelp',180,960,0],['rocks',330,980,24],['coral',420,1070,12],['weed',120,1180,0],['fan',400,1260,12],['spire',60,1330,20],['kelp',450,1360,0,.8],
  ['kelp',1340,980,0],['coral',1450,960,12],['spire',1640,1010,20],['reef',1720,1120,14],['weed',1380,1200,0],['rocks',1520,1130,24],['fan',1330,1300,12],['coral',1730,1360,12],
  ['kelp',690,1010,0,.8],['coral',640,1290,12],['reef',1160,1290,14],['weed',1130,1000,0],['fan',650,1130,12,.9],['kelp',1170,1150,0,.8],
  ['coral',150,1720,12],['reef',380,1740,14],['kelp',1420,1760,0],['reef',1740,1740,14],['coral',1430,2030,12],['weed',1700,2010,0],['rocks',1560,2040,24],
  ['weed',560,2190,0],['coral',700,2200,12],['kelp',1230,2210,0,.9],
  ['reef',470,2720,14],['weed',250,2720,0],['coral',1330,2720,12],['kelp',1580,2720,0],
  ['coral',80,3180,12],['kelp',240,3230,0],['reef',560,3330,14],['rocks',120,3360,24],['weed',640,3380,0],['coral',700,3530,12],
  ['kelp',1340,3180,0],['spire',1460,3300,20],['reef',1240,3390,14],['fan',1700,3190,12],['weed',1120,3470,0],['coral',1180,3640,12],['rocks',1330,3560,24],['kelp',640,3700,0]]
 // ==================================================================================
 // Boxes from tools/cut-palace.py: x, y, w, h in the sheet, height in map steps
 const BOX={front:[0,0,1200,864,432,'front'],palace:[0,0,797,799,470],pillar:[801,0,179,544,320],ship:[984,0,525,425,250],gate:[0,803,659,377,222],queen:[663,803,513,333,196],library:[1180,803,422,323,190],guards:[0,1184,312,292,172],bubbles:[316,1184,101,289,170],tent:[421,1184,237,224,132],kelp:[662,1184,115,218,128],spire:[781,1184,127,218,128],banner:[912,1184,95,177,104],lion:[1011,1184,117,177,104],halberd:[1132,1184,69,170,100],fork:[1205,1184,63,163,96],wall:[1272,1184,246,156,92],sword:[1522,1184,63,156,92],rack:[1589,1184,138,150,88],weed:[0,1480,123,146,86],fan:[127,1480,143,139,82],lamp:[274,1480,56,133,78],coral:[334,1480,130,133,78],reef:[468,1480,130,129,76],clam:[602,1480,138,126,74],rocks:[744,1480,149,105,62],chest:[897,1480,97,99,58],shut:[998,1480,152,95,56],stand:[1154,1480,59,61,36]}
 const FOLK={aoguang:[0,0,126,202,92],aorun:[130,0,144,198,90],aoqin:[278,0,181,198,90],aoshun:[463,0,144,198,90],guard:[608,0,119,198,90],queen:[731,0,115,185,84],eel:[850,0,124,185,84],fish:[978,0,107,176,80],turtle:[1089,0,106,172,78],servants:[0,206,221,132,60]}
 const pt=(x,y)=>({x,y}),span=(b,size=1)=>b[2]*b[4]/b[3]*size
 const props=[],feet=[],lamps=[]
 function put(key,x,y,deep=0,size=1,flip=0){
  const b=BOX[key],w=span(b,size),o={key,x,y,size,flip,w,h:b[4]*size};props.push(o)
  if(key==='lamp')lamps.push(o)
  if(deep){const half=['coral','fan'].includes(key)?16:key==='tent'?w*.36:key==='front'?w*.49:w*.44;feet.push([x-half,y-deep,x+half,y+2])}
  return o
 }
 for(const t of THINGS)put(...t)
 // The coral wall, from the gate out to both sides, and the feet of the gate itself. It starts behind the gate's outer pillars.
 const PIECE_W=span(BOX.wall)-1
 for(const side of [-1,1])for(let k=0;k<5;k++)put('wall',GATE.x+side*(144+PIECE_W*(k+.5)),GATE.y-4).end=k===4?side:0   // the last piece on each side fades into the dark water
 for(const s of STANDS)feet.push([s.x-20,s.y-16,s.x+20,s.y+2])
 const clams=props.filter(o=>o.key==='shut'||o.key==='clam')
 props.sort((a,b)=>a.y-b.y)
 const quests=()=>window.PalaceQuests

 // ---- What Wukong can't walk through (x, y is the middle of him) ----
 const crab=(x,y)=>Math.abs(x-RING.x)<76&&y>RING.y-112&&y<RING.y+24   // as wide as his claws and blade, and as far back as he is tall
 const guarded=(x,y)=>!!run?.travel&&!!quests()?.barred(run)&&crab(x,y)&&!crab(run.px,run.py)
 function solid(x,y){
  if(x<46||x>W-46||y<70||y>H-90)return true
  if(y<760){   // the treasury: the round floor, the way to the current, and the way down to the stairs
   const floor=Math.hypot(x-TREASURE.x,y-TREASURE.y)<270,east=x>1140&&x<1580&&y>240&&y<500&&!(x<1320&&(y<330||y>440)),down=Math.abs(x-PATH)<46&&y>600
   if(!floor&&!east&&!down)return true
   if(!quests()?.taken(run)&&Math.abs(x-PILLAR.x)<52&&y>PILLAR.y-44&&y<PILLAR.y+6)return true
   return false
  }
  for(const [top,foot,half] of LEDGES)if(y>top-20&&y<foot-8&&Math.abs(x-PATH)>half)return true
  if(y>TRENCH[0]-14&&y<TRENCH[1]-10&&Math.abs(x-PATH)>BRIDGE)return true
  if(y>GATE.y-34&&y<GATE.y+2&&(Math.abs(x-GATE.x)>48||quests()?.barred(run)))return true
  // The Crab General stands in his ring until he is beaten. Nobody walks through him, but whoever is already there can step out.
  if(guarded(x,y))return true
  if(shrineFoot('palace',x,y+12))return true
  for(const f of feet)if(x>f[0]&&x<f[2]&&y>f[1]-16&&y<f[3]-12)return true
  return false
 }

 // ---- Coming and going ----
 function place(r,p){
  r.x=r.px=p.x;r.y=r.py=p.y;r.walk=0;r.face=1;r.travel={}
  r.action='';r.nearNpc=null;r.notice=r.zoneUntil=0;r.offered=null;r.slideSide=0
  r.localGoal=r.localPath=r.localJob=r.trial=r.dummyTarget=null
  r.lastStepX=r.lastStepY=null;r.stepPrints=[];r.stepSparks=[]
  drag=null;keys.clear();if(window.WolfCave)WolfCave.pal=null
 }
 function enter(r,at){
  const m=r.land,k=m.route
  m.job=null;for(const t of m.tiles.values())t.width=0;m.tiles.clear()   // the mountain's ground is painted again on the way home
  r.home={map:{...m},route:{...k},stops:r.stops,pin:r.pin,roamers:r.roamers,fighter:r.fighter}
  r.stops=r.pin=r.roamers=r.fighter=null;r.subzone=ID;   // the foothill camps wait up there while he visits
  r.room=null
  const far=n=>({...n,x:-9000,y:-9000,pack:[]})
  Object.assign(m,{nodes:m.nodes.map(far),shrines:[],peaches:[],tiles:new Map(),render,solid,paintTile:null,warm:null,layout:null,wild:null,folk:null,ready})
  loadArt();curtain()
  place(r,at&&Number.isFinite(at.x)&&!solid(at.x,at.y)?at:pt(POOL.x,POOL.y-70))
  $('arenaTitle').textContent=NAME
 }
 function home(r){
  if(!r.home)return
  for(const t of r.land.tiles.values())t.width=0
  for(const t of r.land.tiles.values())t.width=0;r.land.tiles.clear();freeArt()
  const {map,route,stops,pin,roamers,fighter}=r.home
  Object.assign(map.route,route);Object.assign(r.land,{ready:null},map);Object.assign(r,{stops,pin,roamers,fighter,home:null,subzone:null,room:null})
  const f=r.land.wild.falls;curtain('FLOWER-FRUIT MOUNTAIN',true)
  place(r,pt(f.x+32,f.y+174));$('arenaTitle').textContent=locationName()
 }
 // Dark water over the screen until the pictures are there.
 function curtain(text='THE EAST SEA',quick=false){
  if(navigator.webdriver&&!/[?&]loading\b/.test(location.search))return
  const el=document.createElement('div'),began=performance.now();el.className='seaCurtain';el.textContent=text;document.body.append(el)
  ;(function wait(){if(performance.now()-began<(quick?500:900)||!quick&&!ready()){setTimeout(wait,60);return}el.classList.add('gone');setTimeout(()=>el.remove(),600)})()
 }
 // ---- Finding the way: a grid over the map, made again when a way opens ----
 const CELL=20,GW=W/CELL,GH=H/CELL;let grid=null,gridKey=null
 const ways=()=>(quests()?.barred(run)?1:0)+(quests()?.taken(run)?2:0)
 function cells(){
  if(grid&&gridKey===ways())return grid
  gridKey=ways();grid=new Uint8Array(GW*GH)
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)grid[j*GW+i]=solid((i+.5)*CELL,(j+.5)*CELL)?1:0
  return grid
 }
 function follow(r,q){
  const a=r.travel
  if(a.target!==q.point||!a.path||a.gate!==ways()){
   const g=cells(),at=(x,y)=>Math.max(0,Math.min(GH-1,y/CELL|0))*GW+Math.max(0,Math.min(GW-1,x/CELL|0))
   const from=new Int32Array(GW*GH).fill(-1),start=at(r.px,r.py),goal=q.point,ring=[start];from[start]=start
   let best=start,near=Infinity
   for(let n=0;n<ring.length&&near>CELL*.8;n++){
    const k=ring[n],i=k%GW,j=k/GW|0,d=Math.hypot((i+.5)*CELL-goal.x,(j+.5)*CELL-goal.y)
    if(d<near){near=d;best=k}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
     const x=i+u,y=j+v,t=y*GW+x
     if(x<0||y<0||x>=GW||y>=GH||from[t]>=0||g[t]||u&&v&&(g[j*GW+x]||g[y*GW+i]))continue
     from[t]=k;ring.push(t)
    }
   }
   a.path=[];for(let k=best;k!==start;k=from[k])a.path.push(pt((k%GW+.5)*CELL,((k/GW|0)+.5)*CELL))
   a.path.reverse()
   if(near<CELL*1.5&&!solid(goal.x,goal.y)||!a.path.length)a.path.push(pt(goal.x,goal.y))
   a.target=goal;a.gate=ways()
  }
  while(a.path.length>1&&inReach(r,a.path[0],12))a.path.shift()
  return a.path[0]
 }

 // ---- Art ----
 let pieces=null,sheets=null,began=0
 const cuts=new Map(),loaded=i=>i.complete&&i.naturalWidth>0
 function loadArt(){
  if(pieces)return
  began=performance.now();pieces=[];sheets={}
  for(const n of ['props','people','front']){const i=sheets[n]=SeaMemory.image();i.src='art/palace-'+n+(n==='people'?'2':'')+'.webp'}
  for(let j=0;j*PIECE<H;j++)for(let i=0;i*PIECE<W;i++){
   const im=SeaMemory.image(),p={im,x:i*PIECE,y:j*PIECE};pieces.push(p)
   im.onload=()=>{   // ground painted before this piece arrived is painted again
    if(!pieces?.includes(p)||run?.subzone!==ID)return
    small=null
    for(const [k,t] of run.land.tiles){const [u,v]=k.split(',').map(n=>n*512);if(u<p.x+PIECE&&u+512>p.x&&v<p.y+PIECE&&v+512>p.y){t.width=0;run.land.tiles.delete(k)}}
   }
   im.src='art/palace-ground-'+j+'-'+i+'.webp'
  }
 }
 function freeArt(){
  for(const k of cuts.values())k.width=0
  cuts.clear();for(const p of pieces||[]){p.im.onload=null;p.im.removeAttribute('src')}
  for(const i of Object.values(sheets||{}))i.removeAttribute('src')
  pieces=sheets=null;if(small)small.width=0;small=null;for(const i of rooms.values())i.removeAttribute('src');rooms.clear()
 }
 // The dark water waits for this, but never for long.
 const ready=()=>!pieces||performance.now()-began>9000||pieces.every(p=>loaded(p.im))&&Object.values(sheets).every(loaded)
 function render(X,Y){
  const tile=SeaMemory.canvas();tile.width=tile.height=512*SHARP
  const g=tile.getContext('2d');g.fillStyle=DEEP;g.fillRect(0,0,tile.width,tile.height)
  g.scale(SHARP,SHARP);g.translate(-X,-Y)
  for(const p of pieces||[])if(loaded(p.im)&&p.x<X+512&&p.x+PIECE>X&&p.y<Y+512&&p.y+PIECE>Y)g.drawImage(p.im,p.x,p.y,p.im.naturalWidth/SHARP,p.im.naturalHeight/SHARP)
  return tile
 }
 // Each thing is cut from its sheet once, so the big sheets are not read again on every frame.
 function cutOut(from,name,b){
  const id=from+name;let k=cuts.get(id);if(k)return k
  const im=sheets?.[from];if(!im||!loaded(im))return null
  k=SeaMemory.canvas();k.width=b[2];k.height=b[3];k.getContext('2d').drawImage(im,b[0],b[1],b[2],b[3],0,0,b[2],b[3]);cuts.set(id,k)
  return k
 }
 function thing(g,key,x,y,size=1,flip=0){
  const b=BOX[key],k=cutOut(b[5]||'props',key,b);if(!k)return
  const h=b[4]*size,w=span(b,size)
  if(!flip){g.drawImage(k,x-w/2,y-h,w,h);return}
  g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(k,-w/2,-h,w,h);g.restore()
 }
 // Someone standing with their feet at x, y. flip turns them round.
 function person(g,key,x,y,flip=false,size=1){
  const b=FOLK[key],k=cutOut('people',key,b);if(!k)return
  const h=b[4]*size,w=span(b,size)
  g.fillStyle='#0c2a3450';g.beginPath();g.ellipse(x,y-2,w*.4,6,0,0,7);g.fill()
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(k,-w/2,-h,w,h);g.restore()
 }
 // One soft light, painted once and drawn in any size.
 const lights={}
 function light(g,x,y,size,a,tint='#ffe6a0'){
  let k=lights[tint]
  if(!k){k=lights[tint]=SeaMemory.canvas();k.width=k.height=64;const v=k.getContext('2d'),l=v.createRadialGradient(32,32,1,32,32,32);l.addColorStop(0,tint);l.addColorStop(.35,tint+'88');l.addColorStop(1,tint+'00');v.fillStyle=l;v.fillRect(0,0,64,64)}
  const was=g.globalAlpha,mode=g.globalCompositeOperation;g.globalAlpha=was*a;g.globalCompositeOperation='screen';g.drawImage(k,x-size,y-size,size*2,size*2);g.globalAlpha=was;g.globalCompositeOperation=mode
 }
 function bubble(g,x,y,r){g.fillStyle='#d8fbff30';g.strokeStyle='#dffcffc0';g.lineWidth=1.1;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.fillStyle='#ffffffd0';g.beginPath();g.arc(x-r*.35,y-r*.35,r*.24,0,7);g.fill()}
 function pillar(g,x,y,size,glow,t){
  if(glow){light(g,x,y-160*size,250*size,.55*glow+.08*Math.sin(t*2.2),'#ffd878');light(g,x,y-20*size,170*size,.6*glow,'#ffe9a8')}
  g.fillStyle='#04101c70';g.beginPath();g.ellipse(x,y-3*size,58*size,15*size,0,0,7);g.fill();thing(g,'pillar',x,y+4*size,size)
  if(glow){g.save();g.globalAlpha=.75*glow;g.fillStyle='#fff3c4';for(let i=0;i<14;i++){const q=(t*.32+i*.137)%1,a=i*2.4+t*.4;g.beginPath();g.arc(x+Math.cos(a)*(52+i%3*8)*size,y-q*300*size,(1+i%3*.6)*Math.sin(q*Math.PI),0,7);g.fill()}g.restore()}
 }

 // ---- Map screen ----
 let small=null
 function picture(){
  if(small)return small
  const k=.32,cv=SeaMemory.canvas();cv.width=W*k;cv.height=H*k
  const g=cv.getContext('2d');g.fillStyle=DEEP;g.fillRect(0,0,cv.width,cv.height);g.scale(k,k)
  for(const p of pieces||[])if(loaded(p.im))g.drawImage(p.im,p.x,p.y,p.im.naturalWidth/SHARP,p.im.naturalHeight/SHARP)
  for(const o of props)thing(g,o.key,o.x,o.y,o.size,o.flip)
  return small=cv
 }
 const NAMES=[['Dragon Palace',900,1500],['Coral Gate',900,2700],['Treasury',900,690],['Weapons yard',900,2150],['The way home',1424,520],['Queen’s garden',1572,1500],['Pearl garden',230,2090],['Guards’ tent',1612,1950],['The deep',400,2460],['Guard camp',900,3240],['Sunken ship',390,3590],['Way up',900,3680]]
 function atlasView(r,q,h){
  const top=104,room=h-top-170,k=Math.min((gameHUD.wing>60?380:304)/W,room/H),x=200-W*k/2
  c.save();c.fillStyle='#0b2430f2';c.fillRect(-gameHUD.wing,0,gameHUD.width,h+46)
  c.save();c.beginPath();c.roundRect(x,top,W*k,H*k,12);c.clip();c.drawImage(picture(),x,top,W*k,H*k);c.restore()
  const ax=u=>x+u*k,ay=v=>top+v*k
  c.font='600 10px system-ui';c.textAlign='center';c.lineJoin='round'
  const taken=[];for(const [t,u,v] of NAMES){
   const half=c.measureText(t).width/2+3,o=[ax(u)-half,ay(v)-10,ax(u)+half,ay(v)+3]   // on a small map, names that would run into each other are left out
   if(taken.some(b=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1]))continue
   taken.push(o);c.lineWidth=3;c.strokeStyle='#0c2733e0';c.strokeText(t,ax(u),ay(v));c.fillStyle='#fff1cc';c.fillText(t,ax(u),ay(v))}
  if(q)circle(ax(q.point.x),ay(q.point.y),9,'#ffd161',true)
  circle(ax(r.px),ay(r.py),5,'#50cafa')
  if(q)mapLabel(200,top+H*k+26,q.label)
  mapLabel(200,top+H*k+52,q?'Blue · You     Gold · Quest':'Blue · You','#cdeefa')
  c.restore()
 }

 // ---- The map while walking and fighting ----
 // The outer end of the coral wall, painted once with its far side fading away.
 const ends={}
 function wallEnd(o,x,y){
  const w=Math.ceil(o.w)+4,h=Math.ceil(o.h)+8,k=3
  let e=ends[o.end]
  if(!e){
   if(!cutOut('props','wall',BOX.wall))return
   e=SeaMemory.canvas();e.width=w*k;e.height=h*k
   const g=e.getContext('2d');g.scale(k,k);thing(g,'wall',w/2,h-4,o.size,o.flip)
   const l=g.createLinearGradient(o.end>0?w*.4:w*.6,0,o.end>0?w:0,0);l.addColorStop(0,'#000');l.addColorStop(1,'#0000')
   g.globalCompositeOperation='destination-in';g.fillStyle=l;g.fillRect(0,0,w,h);ends[o.end]=e
  }
  c.drawImage(e,x-w/2,y-h+4,w,h)
 }
 function view(r,q,cy,h){
  if(r.room)return roomView(r,h)
  const m=r.land,ox=200-r.px,oy=cy-r.py,left=-gameHUD.wing,right=400+gameHUD.wing,t=r.fxTime||r.time||0
  terrain(m,-ox,-oy,h)
  const Q=quests(),cast=(Q?.cast(r)||[]).concat(LoadoutSheet.standing(r)),line=r.py+20
  pool(POOL.x+ox,POOL.y+oy,t)
  // Small creatures: a school of fish far below in the trench.
  for(let i=0;i<9;i++){const u=((t*26+i*37+Math.floor(i/3)*430)%(W+200))-100,x=u+ox,y=2480+Math.sin(i*2.1)*26+Math.floor(i/3)*28+Math.sin(t+i)*4+oy;if(x<left-20||x>right+20||y<-10||y>h+10)continue;c.fillStyle='#7fc4dc70';c.beginPath();c.ellipse(x,y,8,2.8,0,0,7);c.moveTo(x-7,y);c.lineTo(x-13,y-4);c.lineTo(x-13,y+4);c.fill()}
  function layer(front){
   const all=props.concat(cast).sort((a,b)=>a.y-b.y)
   for(const o of all){
    const x=o.x+ox,y=o.y+oy,w=o.w||90,tall=o.h||90
    if((o.y>line)!==front||x+w/2<left-10||x-w/2>right+10||y<-10||y-tall>h+10)continue
    if(o.draw){o.draw(c,x,y);continue}
    if(o.who){person(c,o.who,x,y,o.flip);continue}
    if(o.end){wallEnd(o,x,y);continue}
    c.save()
    if(front&&o.y-r.py<tall+18&&Math.abs(o.x-r.px)<w*.5)c.globalAlpha=FADE
    if(o.key==='bubbles'){current(x,y,t);c.restore();continue}
    if(o.key==='kelp'||o.key==='weed'){c.translate(x,y);c.transform(1,0,Math.sin(t*1.1+o.x)*.05,1,0,0);thing(c,o.key,0,0,o.size,o.flip);c.restore();continue}
    if(o.key==='shut'&&Q?.opened(r,o)){thing(c,'clam',x,y+3,.9);c.restore();continue}
    thing(c,o.key,x,y,o.size,o.flip);c.restore()
   }
  }
  c.save();c.translate(ox,oy);Q?.floor(c,r);c.restore()
  const pal=r.travel&&window.WolfCave?.pal,wolf=front=>{if(pal&&(pal.y>r.py)===front&&WolfCave.friend(r)&&!StoryScenes.busy){WolfCave.drawPal(c,ox,oy);air(pal.x+ox,pal.y+oy-18,t,48)}}
  LoadoutSheet.drawWorld(r,cy,false);layer(false);wolf(false)
  if(r.travel)hero(r,cy)
  wolf(true);layer(true)
  for(const o of lamps){const x=o.x+ox,y=o.y+oy-62;if(x>left-60&&x<right+60&&y>-60&&y<h+60)light(c,x,y,58,.5+.06*Math.sin(t*2+o.x),'#a8fff0')}
  if(r.py<1900)light(c,PATH+ox,1330+oy,150,.35,'#ffd98a')
  c.save();c.translate(ox,oy);Q?.glow(c,r);c.restore()
  // Bubbles rise in front of everything.
  for(let i=0;i<16;i++){const q=(t*(.05+i%4*.012)+i*.0817)%1,x=left+((i*137+40)%(right-left))+Math.sin(t*1.3+i)*9-(r.px*.12)%60,y=h*(1.05-q*1.15);c.globalAlpha=Math.sin(q*Math.PI)*.7;bubble(c,x,y,1.6+i%4*1.1)}
  c.globalAlpha=1
  if(!r.travel)hero(r,cy)
 }
 // An air bubble, for those who can't breathe down here.
 function air(x,y,t,s){c.save();c.globalAlpha=.5;c.strokeStyle='#e6ffff';c.lineWidth=1.6;c.beginPath();c.ellipse(x,y,s*(1+.02*Math.sin(t*2)),s*.86,0,0,7);c.stroke();c.fillStyle='#c8f6ff18';c.fill();c.lineWidth=3;c.beginPath();c.ellipse(x,y,s*.84,s*.7,0,3.6,4.4);c.stroke();c.restore()}
 function pool(x,y,t){
  if(y<-160||y>gameHUD.height+160)return
  c.save();light(c,x,y,170,.55,'#c9fff6');c.lineWidth=3
  for(let i=0;i<3;i++){const q=(t*.22+i/3)%1;c.globalAlpha=(1-q)*.6;c.strokeStyle='#efffff';c.beginPath();c.ellipse(x,y,46+q*96,22+q*48,0,0,7);c.stroke()}
  for(let i=0;i<16;i++){const q=(t*.3+i*.0625)%1,a=i*2.4;c.globalAlpha=Math.sin(q*Math.PI)*.85;bubble(c,x+Math.cos(a)*(20+i*4),y+Math.sin(a)*(9+i*2)-q*190,2+i%3*1.5)}
  c.restore()
 }
 function current(x,y,t){
  light(c,x,y-60,130,.5,'#c9fff6');c.save();c.globalAlpha*=.8;thing(c,'bubbles',x+Math.sin(t*1.6)*3,y,1.1);c.restore()
  for(let i=0;i<18;i++){const q=(t*.5+i/18)%1;c.save();c.globalAlpha*=Math.sin(q*Math.PI);bubble(c,x+Math.sin(i*2.4+t)*(18+i%4*6),y-q*290,2+i%4*1.3);c.restore()}
 }
 const hero=(r,cy)=>heroSprite({...r,x:200,y:cy})

 // ---- The six rooms inside (pictures from tools/palace-rooms/) ----
 // x, y in a room of 400 by 800. doors: [x, y, room, name]. see: [x, y, words on the button, what he finds].
 const ROOMS=['Grand Courtyard','Throne Hall','Armory','Tide-Scroll Library','Banquet Hall','Ramparts']
 const DOORS=[[200,274,1],[80,604,2],[79,414,3],[326,414,4],[336,604,5]]
 const SEE=[null,[200,322,'Speak to Ao Guang'],[200,311,'Lift the trident','The bronze shaft rises easily. Three jade blades hum in the water. Too light, like everything else down here.'],
  [200,319,'Sound the chimes','Three pearls answer, one after the other. The turtle minister looks up from his scroll, sighs, and goes back to the top of the page.'],
  [200,279,'Taste the tea','Salt at first. Then, somehow, the peaches above the falls.'],[200,305,'Look over the wall','Carved dragon mouths point down into the deep. Whatever they are meant to stop, it is already inside the walls, asleep.']]
 const TOP=[245,310,292,296,260,286],SIDE=[79,76,98,101,117,90],BACK=[200,663]
 const HOUSES=[[-9,240,166,400],[236,240,409,400],[-9,442,166,590],[266,474,409,592]]   // the four small houses of the courtyard: he walks round them
 const rooms=new Map()
 function room(r,id,from){
  let im=rooms.get(id);if(!im){for(const [k,i] of rooms)if(k!==r.room?.id){i.removeAttribute('src');rooms.delete(k)}im=SeaMemory.image();im.src='art/palace-room-'+id+'.webp';rooms.set(id,im)}
  const door=DOORS.find(d=>d[2]===from)
  r.room={id,im,x:door?door[0]+(door[0]<150?26:door[0]>250?-26:0):200,y:door?door[1]+34:id?560:560,out:r.room?.out||{x:r.px,y:r.py+26},from:r.room&&id&&r.room.id===0?0:r.room?.from??-1}
  r.action='';r.travel.auto=false;r.travel.path=null;drag=null;keys.clear();fadeIn=performance.now()
 }
 function leaveRoom(r){const o=r.room.out;r.room=null;r.px=r.x=o.x;r.py=r.y=o.y;r.face=1;r.action='';drag=null;keys.clear();fadeIn=performance.now()}
 let fadeIn=-1e4                                              // when he last went through a door
 function nodes(r){
  const id=r.room.id,list=id?[[SEE[id][0],SEE[id][1],SEE[id][2],'see']]:DOORS.map(d=>[d[0],d[1],ROOMS[d[2]],d[2]])
  list.push([BACK[0],BACK[1],id>1&&r.room.from===0?'Back to the courtyard':'Go outside','back']);return list
 }
 function roomWalk(r,dt,x,y){
  const p=r.room,want=quests()?.roomGoal(r);r.time+=dt;r.fxTime+=dt
  if(drag||keys.size)r.travel.auto=false
  if(r.travel.auto&&want){x=want[0]-p.x;y=want[1]-p.y}
  const d=Math.hypot(x,y),step=dt*170
  if(d>(drag?6:0)){
   const top=TOP[p.id],ny=Math.max(top,Math.min(690,p.y+Math.min(step,r.travel.auto?d:step)*y/d))
   const margin=v=>Math.max(SIDE[p.id],143-Math.max(0,Math.min(80,(v-300)*1.35)),v>677?122:0)
   const nx=p.x+Math.min(step,r.travel.auto?d:step)*x/d
   let tx=Math.max(margin(ny),Math.min(400-margin(ny),nx)),ty=ny
   if(!p.id)for(const [a,b,e,f] of HOUSES)if(tx>a&&tx<e&&ty>b&&ty<f){if(p.y<=b||p.y>=f)ty=p.y;else tx=p.x<200?e:a}   // from the side he slides along the wall
   if(ty===p.y&&ty!==ny&&r.travel.auto)tx=p.x+Math.sign(200-p.x)*step   // the wind walks him round the corner
   p.y=ty;p.x=tx;if(Math.abs(x)>1)r.face=Math.sign(x);r.heading=Math.atan2(y,x);r.walk+=dt*11
  }else r.walk=0
  const n=nodes(r).find(n=>Math.hypot(n[0]-p.x,n[1]-p.y)<44);r.node=n||null;r.action=n?(typeof n[3]==='number'?'Enter · '+n[2]:n[2]):''
  if(n&&r.travel.auto&&want&&Math.hypot(want[0]-p.x,want[1]-p.y)<30)r.travel.auto=false
 }
 function roomAct(r){
  const n=r.node,p=r.room;if(!n)return false
  if(n[3]==='back'){if(p.id>1&&p.from===0)room(r,0,p.id);else leaveRoom(r)}
  else if(n[3]==='see'){if(p.id===1)quests()?.king(r);else quests()?.note(ROOMS[p.id],n[2],SEE[p.id][3])}
  else room(r,n[3])
  return true
 }
 function roomView(r,h){
  const g=c,p=r.room,left=-gameHUD.wing,w=gameHUD.width,t=r.fxTime||0,k=Math.max(h/800,Math.min(w/400,1.35)),x0=200-200*k,y0=Math.max(h-800*k,Math.min(0,gameHUD.center()-(p.y-40)*k)),X=u=>x0+u*k,Y=v=>y0+v*k
  g.fillStyle='#04202b';g.fillRect(left-4,-4,w+8,h+8)
  if(loaded(p.im)){
   g.drawImage(p.im,x0,y0,400*k,800*k)
   if(x0>left)for(const [a,b] of [[x0-1,x0+44],[x0+400*k+1,x0+400*k-44]]){const l=g.createLinearGradient(a,0,b,0);l.addColorStop(0,'#04202b');l.addColorStop(1,'#04202b00');g.fillStyle=l;g.fillRect(Math.min(a,b),y0,Math.abs(a-b),800*k)}
  }
  const list=[[p.y,()=>heroSprite({...r,x:X(p.x),y:Y(p.y)-21})]]
  for(const o of quests()?.roomCast(r)||[])list.push([o.y,()=>person(g,o.who,X(o.x),Y(o.y),o.flip,o.size||1)])
  for(const [u,v,name] of StoryScenes.busy?[]:nodes(r)){
   const x=X(u),y=Y(v);light(g,x,y,34+3*Math.sin(t*2+u),.6)
   if(Math.hypot(u-p.x,v-p.y)>44){g.font='600 11.5px system-ui';g.textAlign='center';g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#06242ce0';g.fillStyle='#fff2c9';g.strokeText(name,x,y-16);g.fillText(name,x,y-16)}
  }
  list.sort((a,b)=>a[0]-b[0]);for(const o of list)o[1]()
  for(let i=0;i<14;i++){const q=(t*.045+i*.0714)%1;g.globalAlpha=Math.sin(q*Math.PI)*.6;bubble(g,x0+((i*97)%380+10)*k,h*(1.05-q*1.1),1.4+i%3)}
  const dark=1-(performance.now()-fadeIn)/330;g.globalAlpha=1;if(dark>0){g.fillStyle='rgba(4,28,38,'+dark+')';g.fillRect(left-4,-4,w+8,h+8)}
 }
 const inspect=()=>false
 return {ID,NAME,enter,home,follow,view,atlasView,inspect,lamps:[],person,thing,pillar,light,bubble,place,solid,guarded,ready,room,roomWalk,roomAct,leaveRoom,clams,get props(){return props},POOL,RING,GATE,YARD,DOOR,LIBRARY,QUEEN,GUARDS,PILLAR,TREASURE,CURRENT,STANDS,ROOMS,SEE,DOORS,BACK}
})()
window.DragonSea=DragonSea
