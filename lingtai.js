// Mount Lingtai Fangcun, home of Subhuti (quests 6 to 8). A map of its own, painted, 1800 by 3380 steps, south to north:
// pine forest, stone bridge, Moon Gate, training yard, teaching hall, back gate, moon shrine court, cloud ledge.
// This file is the ground, buildings, walls, people, clouds, map screen and finding the way. The quests are in lingtai-quests.js,
// the fight with the top pupil in pupil-fight.js. Art: tools/cut-lingtai.py (its places are the same numbers as here).
// The active map and route objects stay the same ones, so the HUD, the guiding wind and the fights keep working.
const lingtai=(()=>{
 const spec=LingtaiInterlude,layout=spec.MAP_LAYOUT,L=layout.landmarks
 const {width:W,height:H}=layout.bounds
 // ===== LINGTAI PLACES (map steps; x, y is the middle of the foot of a thing) =====
 const PATH=902,SIDE=1352                       // middle of the main path and of the right-hand stairs
 const CLIFFS=[[668,796,[PATH]],[1446,1572,[PATH,SIDE]],[2318,2438,[PATH]]]   // top, foot, and the stairs through it
 const STAIR=44,GORGE=[2482,2732],BRIDGE=44     // half width of stairs; the gorge from north to south; half width of the bridge
 const WALL_Y=912,WALL=207                      // the white wall with the back gate, and the length of one piece
 const POND={x:406,y:1158,r:158,cutX:500,cutY:1158,cut:150}
 const MIST='#e9eee8',FADE=.42                  // colour round the mountain; how solid a building is with Wukong behind it
 const SHARP=1.5,PIECE=600                      // picture dots per step, size of one piece of ground
 // Things that stand here: art, x, y, how deep its solid foot is (0 = you can walk through it), size (1 = as painted)
 const THINGS=[
  ['pagoda',900,330,70],['altar',1040,352,20],['house',300,396,60],
  ['lantern',600,360,14],['lantern',1210,360,14],['lantern',620,610,14],['lantern',1190,610,14],
  ['hall',PATH,1262,84],['table',690,1318,26],['clock',1440,1116,34],['gate',1628,1112,24],
  ['herbs',1560,1290,30],['herbs',1700,1290,30],['herbs',1560,1370,30],['herbs',1700,1370,30],
  ['lantern',830,1420,14],['lantern',980,1420,14],
  ['kitchen',384,1866,64],['gate',196,1868,24],['well',300,2030,30],['jars',520,1868,16],['logs',250,1874,14],
  ['sleep',1575,1866,64,.92],['dummy',566,1806,14],['dummy',620,1776,14],['dummy',676,1750,14],['rack',610,2110,18],['pine',1190,1776,24],
  ['lantern',840,2214,14],['lantern',966,2214,14],
  ['hut',400,2866,58],['logs',560,2872,18],
  ['tree',200,760,12,.8],['tree',470,640,12,.75],['tree',1330,640,12,.75],['bamboo',1420,640,12,.7],
  ['bamboo',230,900,0,.7],['tree',170,1330,12,.8],['bamboo',250,1400,14,.8],['tree',545,1448,12,.65],['tree',1560,1010,0,.6],
  ['tree',300,1700,12,.85],['bamboo',190,1690,12,.8],['tree',460,1680,12,.7],['tree',1180,2260,12,.9],['bamboo',1290,2270,12,.8],['tree',1520,2230,12],['tree',1640,2090,12,.9],['bamboo',470,2270,12,.85],['tree',350,2290,12,.95],['tree',180,2210,12],
  ['tree',250,2830,12],['tree',180,3010,12,1.1],['tree',330,3080,12,1.1],['tree',560,3040,12],['tree',700,3140,12,1.05],['tree',450,3230,12,1.1],['tree',770,2850,12,.85],
  ['tree',1040,2850,12,.95],['tree',1200,2810,12,1.05],['tree',1130,3010,12,1.1],['tree',1330,2960,12,1.1],['tree',1500,2850,12,1.05],['tree',1620,3040,12,1.15],['tree',1420,3150,12,1.1],['tree',1210,3200,12,1.05],['tree',1040,3190,12],
  ['bamboo',1300,2820,12,.9],['bamboo',620,2790,12,.8],['bamboo',1560,3210,12,.95]]
 const RED={x:PATH,y:915}                       // the red back gate
 const MOON={x:PATH,y:2447}                     // the Moon Gate, the front gate of the school
 // ==================================================================================
 // Boxes from tools/cut-lingtai.py: x, y, w, h in the sheet, height in map steps
 const BOX={hall:[0,0,879,450,250],pagoda:[883,0,411,450,250],moongate:[1298,0,404,382,212],pine:[0,454,454,369,205],house:[458,454,496,342,190],tree:[958,454,152,342,190],sleep:[1114,454,685,335,186],kitchen:[0,827,447,310,172],hut:[451,827,490,302,168],shut:[945,827,288,284,158],open:[1237,827,289,284,158],bamboo:[1530,827,191,270,150],clock:[0,1141,206,230,128],gate:[210,1141,192,230,128],wall:[406,1141,394,155,86],rack:[804,1141,158,151,84],dummy:[966,1141,74,148,82],well:[1044,1141,113,140,78],table:[1161,1141,284,112,62],lantern:[1449,1141,63,112,62],altar:[1516,1141,146,108,60],herbs:[0,1375,212,94,52],logs:[216,1375,83,79,44],jars:[303,1375,218,72,40]}
 const FOLK={master:[0,0,102,185,84],leaving:[106,0,70,180,82],clap:[180,0,75,176,80],sweep:[259,0,124,176,80],woodcutter:[387,0,104,176,80],cheer:[495,0,102,172,78],teach:[601,0,124,158,72],stand:[729,0,54,150,68],doze:[787,0,145,123,56],bed:[936,0,177,79,36]}
 const pt=(x,y)=>({x,y}),span=(b,size=1)=>b[2]*b[4]/b[3]*size
 const lamps=[],props=[],feet=[]
 function put(key,x,y,deep=0,size=1){
  const b=BOX[key],w=span(b,size),o={key,x,y,size,w,h:b[4]*size}
  props.push(o)
  if(key==='lantern')lamps.push({x,y,size:62})
  if(deep){const half=key==='tree'?9:key==='pine'?44:key==='bamboo'?w*.36:w*.46;feet.push([x-half,y-deep,x+half,y+2])}
  return o
 }
 for(const t of THINGS)put(...t)
 // Doors and windows that glow at night
 lamps.push({x:770,y:1262,size:96},{x:1034,y:1262,size:96},{x:900,y:330,size:90},{x:372,y:396,size:80},{x:1460,y:1866,size:92},{x:1690,y:1866,size:92},{x:560,y:1870,size:0})
 for(const side of [-1,1])for(let k=0;k<4;k++)put('wall',PATH+side*(60+WALL*(k+.5)),WALL_Y)
 for(const [x,y] of [[36,1864],[1467,1106],[1789,1106]])put('wall',x,y,24)   // the west and the east gate stand in a wall too
 // Tree tops out of the cloud below the forest, so the map doesn't end in plain white
 for(let i=0;i<22;i++)put('tree',70+(i*331)%1680,3330+(i%5)*62+(i*17)%30,0,.95+(i%4)*.12)
 const red=put('shut',RED.x,RED.y);red.back=true
 const moon=put('moongate',MOON.x,MOON.y);moon.tunnel=true
 props.sort((a,b)=>a.y-b.y)
 const open=r=>!!window.LingtaiQuests?.open(r)      // is the back gate open?

 // ---- What Wukong can't walk through ----
 function solid(x,y){
  if(x<120||x>W-105||y<292||y>H-140)return true
  if(y<668&&x>1500){   // the edge of the summit: only the cloud ledge sticks out
   const ledge=((x-1600)/86)**2+((y-444)/44)**2<1,road=y>404&&y<474&&x<1560
   if(!ledge&&!road&&(x>1580||y<430||y>640))return true
  }
  for(const [top,foot,ways] of CLIFFS)if(y>top&&y<foot){let way=false;for(const w of ways)if(Math.abs(x-w)<STAIR)way=true;if(!way)return true}
  if(y>GORGE[0]&&y<GORGE[1]&&Math.abs(x-PATH)>BRIDGE)return true
  if(y>WALL_Y-30&&y<WALL_Y+6&&(Math.abs(x-PATH)>30||!open(run)))return true
  if(x<458&&(x-POND.x)**2+(y-POND.y)**2<POND.r**2&&(x-POND.cutX)**2+(y-POND.cutY)**2>POND.cut**2)return true
  for(const f of feet)if(x>f[0]&&x<f[2]&&y>f[1]&&y<f[3])return true
  return false
 }

 // ---- Coming and going ----
 const offers=[pt(975,1650),pt(PATH,1352),pt(1575,1906)]
 function place(r,p){
  r.x=r.px=p.x;r.y=r.py=p.y;r.walk=0;r.face=1;r.travel={}
  r.action='';r.nearNpc=null;r.notice=r.zoneUntil=0;r.offered=null;r.slideSide=0
  r.localGoal=r.localPath=r.localJob=r.trial=r.dummyTarget=null
  r.lastStepX=r.lastStepY=null;r.stepPrints=[];r.stepSparks=[]
  drag=null;keys.clear()
 }
 // Where a save from the old Lingtai map goes on: its places meant other things.
 const restart=r=>r.wave===5?(r.collected.includes(105)?pt(PATH,2140):layout.spawn):r.wave===6?pt(PATH,1640):pt(1480,1906)
 function enter(r,saved){
  const m=r.land,k=m.route
  m.job=null;for(const t of m.tiles.values())t.width=0;m.tiles.clear()   // the mountain's ground is painted again on the way home
  r.home={map:{...m},route:{...k},stops:r.stops,pin:r.pin,roamers:r.roamers}
  r.stops=r.pin=r.roamers=null
  r.subzone=layout.id;r.ling=null
  const nodes=m.nodes.slice(),shrines=m.shrines.slice()
  const shrine={...shrines[2],...L.shrine,title:L.shrine.label}
  shrines[2]=shrine
  const localOffers=k.offers.slice()
  for(const [i,p] of [L.yard,L.hall,shrine].entries()){
   nodes[i+5]={...p,pack:[],region:0};localOffers[i+5]=offers[i]
  }
  Object.assign(k,{offers:localOffers,guide:offers[0],yard:L.yard,dummies:[],gate:L.backGate,training:[],door:[],shrine:[]})
  Object.assign(m,{nodes,shrines,peaches:[],tiles:new Map(),render,solid,paintTile:null,warm:null,layout:null,wild:null,folk:null,ready})
  loadArt()
  const known=saved&&saved.ground===layout.ground&&Number.isFinite(saved.px)&&Number.isFinite(saved.py)&&!solid(saved.px,saved.py)
  place(r,known?pt(saved.px,saved.py):saved?restart(r):layout.spawn)
  $('arenaTitle').textContent=layout.name
 }
 function home(r){
  if(r.home){
   r.returnedFromLingtai=true
   for(const t of r.land.tiles.values())t.width=0
   r.land.tiles.clear();freeArt()
   const {map,route,stops,pin,roamers}=r.home
   Object.assign(map.route,route)
   Object.assign(r.land,{ready:null},map)
   Object.assign(r,{stops,pin,roamers,home:null,subzone:null,ling:null})
   for(const n of r.land.nodes.slice(0,8))n.pack=[]
  }
  // He lands in the village square, where the story goes on. (It used to be beside the scout, far up the snowy north road.)
  const m=r.land,v=m.wild?.village,p=m.route.scout
  const landing=[...(v?[pt(v.x-170,v.y+62),pt(v.x-170,v.y+110),pt(v.x,v.y+140)]:[]),pt(p.x-58,p.y+24),p].find(o=>!m.solid(o.x,o.y))||p
  place(r,landing);meetScout(r);$('arenaTitle').textContent=locationName()
 }
 function transition(r){
  if(!r.land.route||(r.wave!==5&&r.wave!==8))return
  const isReplay=!!mountainReplay||freeMode
  const change=spec.checkTransition(r.wave-1,r.wave,isReplay)
  if(!change.swap)return
  const visited=!!r.home
  if(change.subzone===layout.id)enter(r)
  else if(change.returnPoint==='scout')home(r)
  r.journeyCard=(visited||r.subzone)?change.card:null
 }
 function showCard(r,reward=''){
  const card=r.journeyCard
  if(!card)return false
  r.journeyCard=null;active=false;drag=null;keys.clear();deck();paint()
  const away=card.targetSubzone===layout.id
  panel.innerHTML='<div class="journeyCard"><small>'+(away?'MOUNT LINGTAI FANGCUN':'THE NIGHT WALK · COMPLETE')+'</small><h2>'+esc(card.title)+'</h2><canvas width="600" height="202" aria-hidden="true"></canvas><p>'+esc(card.caption)+'</p>'+(reward?'<b>'+esc(reward)+'</b>':'')+(away?'':Abilities.card(6))+'<button class="gold" onclick="startFight()">'+(away?'Climb the mountain path':'Find Monkey Scout')+'</button></div>'
  // Reuse the living player sprite and raft drawing. The blueprint's two
  // storyboard WebPs are not shipped with Wukong 23.
  const g=panel.querySelector('canvas').getContext('2d')
  g.scale(2,2)
  const sky=g.createLinearGradient(0,0,0,101)
  sky.addColorStop(0,away?'#87c6cc':'#544d82');sky.addColorStop(.72,away?'#ffe4aa':'#ffb583');sky.addColorStop(1,'#96c5bd')
  g.fillStyle=sky;g.fillRect(0,0,300,101)
  g.fillStyle='#fff4c9';g.beginPath();g.arc(218,29,16,0,7);g.fill()
  for(let i=0;i<3;i++){
   g.fillStyle=['#68849377','#455d7177','#274e56bb'][i]
   g.beginPath();g.moveTo(0,102)
   for(let x=0;x<=300;x++)g.lineTo(x,46+i*17+Math.sin(x*.05+i*4)*11+Math.cos(x*.13+i)*4+Math.sin(x*.34)*1.4)
   g.lineTo(300,102);g.fill()
  }
  g.globalAlpha=.6;art(g,1,66,88,135,82);g.globalAlpha=1
  if(away){
   g.fillStyle='#437b85';g.fillRect(0,73,300,28)
   for(let j=0;j<42;j++){g.fillStyle='#ffe6a577';g.fillRect(j*71%300,74+j*13%26,8+j%8,1)}
  }else{
   for(let j=0;j<26;j++){
    g.fillStyle='#fff4cfcc';g.beginPath();g.arc(31+5*j,72+Math.sin(j*.46)*6,3+j*.42,0,7);g.fill()
   }
  }
  // Game sprite helpers use the main canvas. Copy just the vignette and
  // restore the world immediately, without retaining a second animation loop.
  c.save();c.beginPath();c.rect(0,0,128,104);c.clip();c.clearRect(0,0,128,104)
  if(away)drawRaft({...r,px:200,py:0},pt(64,83),0,true)
  heroSprite({...r,x:64,y:away?61:49,face:1,walk:0})
  c.restore();g.drawImage(canvas,0,0,256,208,86,0,128,104);paint()
  return true
 }
 // ---- Finding the way: a grid over the map, made once, and again when the back gate opens ----
 const CELL=18,GW=W/CELL,GH=Math.ceil(H/CELL);let grid=null,gridOpen=null
 function cells(){
  const now=open(run);if(grid&&gridOpen===now)return grid
  gridOpen=now;grid=new Uint8Array(GW*GH)
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)grid[j*GW+i]=solid((i+.5)*CELL,(j+.5)*CELL)?1:0
  return grid
 }
 function follow(r,q){
  const a=r.travel
  if(a.target!==q.point||!a.path||a.gate!==open(run)){
   const g=cells(),at=(x,y)=>Math.max(0,Math.min(GH-1,y/CELL|0))*GW+Math.max(0,Math.min(GW-1,x/CELL|0))
   const from=new Int32Array(GW*GH).fill(-1),start=at(r.px,r.py),goal=q.point,ring=[start];from[start]=start
   let best=start,near=Infinity
   const beds=LingtaiQuests.night(r)?LingtaiQuests.SLEEPERS:[],wakes=(i,j)=>beds.some(([x,y])=>Math.hypot((i+.5)*CELL-x,(j+.5)*CELL-y)<70)   // never lead him into a sleeper
   for(let n=0;n<ring.length&&near>CELL*.8;n++){
    const k=ring[n],i=k%GW,j=k/GW|0,d=Math.hypot((i+.5)*CELL-goal.x,(j+.5)*CELL-goal.y)
    if(d<near){near=d;best=k}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
     const x=i+u,y=j+v,t=y*GW+x
     if(x<0||y<0||x>=GW||y>=GH||from[t]>=0||g[t]||u&&v&&(g[j*GW+x]||g[y*GW+i])||beds.length&&wakes(x,y))continue
     from[t]=k;ring.push(t)
    }
   }
   a.path=[]
   for(let k=best;k!==start;k=from[k])a.path.push(pt((k%GW+.5)*CELL,((k/GW|0)+.5)*CELL))
   a.path.reverse()
   if(near<CELL*1.5&&!solid(goal.x,goal.y)||!a.path.length)a.path.push(pt(goal.x,goal.y))
   a.target=goal;a.gate=open(run)
  }
  while(a.path.length>1&&inReach(r,a.path[0],10))a.path.shift()
  return a.path[0]
 }

 // ---- Art ----
 // The old sheet is only used for the picture on the journey card now.
 const sheet=SeaMemory.image();sheet.src='art/lingtai.webp'
 function art(g,i,x,y,w,h,flip=false){
  if(!sheet.naturalWidth)return
  g.save();g.translate(x,y);if(flip)g.scale(-1,1)
  g.drawImage(sheet,i%2*768,Math.floor(i/2)*512,768,512,-w/2,-h,w,h)
  g.restore()
 }
 let pieces=null,sheets=null,began=0
 const cuts=new Map(),loaded=i=>i.complete&&i.naturalWidth>0
 function loadArt(){
  if(pieces)return
  began=performance.now();pieces=[];sheets={}
  for(const n of ['props','people']){const i=sheets[n]=SeaMemory.image();i.src='art/lingtai-'+n+'.webp'}
  for(let j=0;j*PIECE<H;j++)for(let i=0;i*PIECE<W;i++){
   const im=SeaMemory.image(),p={im,x:i*PIECE,y:j*PIECE};pieces.push(p)
   im.onload=()=>{   // ground painted before this piece arrived is painted again
    if(!pieces?.includes(p)||run?.subzone!==layout.id)return
    small=null
    for(const [k,t] of run.land.tiles){const [u,v]=k.split(',').map(n=>n*512);if(u<p.x+PIECE&&u+512>p.x&&v<p.y+PIECE&&v+512>p.y){t.width=0;run.land.tiles.delete(k)}}
   }
   im.src='art/lingtai-ground-'+j+'-'+i+'.webp'
  }
 }
 function freeArt(){
  for(const k of cuts.values())k.width=0
  cuts.clear();for(const p of pieces||[]){p.im.onload=null;p.im.removeAttribute('src')}
  pieces=sheets=null;if(small)small.width=0;small=null
 }
 // The loading screen waits for this, but never for long.
 const ready=()=>!pieces||performance.now()-began>9000||pieces.every(p=>loaded(p.im))&&Object.values(sheets).every(loaded)
 function render(X,Y){
  const tile=SeaMemory.canvas();tile.width=tile.height=512*SHARP
  const g=tile.getContext('2d');g.fillStyle=MIST;g.fillRect(0,0,tile.width,tile.height)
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
 function thing(g,key,x,y,size=1){
  const b=BOX[key],k=cutOut('props',key,b);if(!k)return
  const h=b[4]*size,w=span(b,size);g.drawImage(k,x-w/2,y-h,w,h)
 }
 // Someone standing with their feet at x, y. flip turns them round.
 function person(g,key,x,y,flip=false,size=1){
  const b=FOLK[key],k=cutOut('people',key,b);if(!k)return
  const h=b[4]*size,w=span(b,size)
  g.fillStyle='#1c2a2440';g.beginPath();g.ellipse(x,y-2,w*.42,6,0,0,7);g.fill()
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(k,-w/2,-h,w,h);g.restore()
 }
 let puff=null
 function cloud(g,x,y,w,a){
  if(!puff){
   puff=SeaMemory.canvas();puff.width=256;puff.height=128;const v=puff.getContext('2d')
   for(const [u,t,s] of [[66,72,44],[112,60,56],[164,66,52],[204,78,38],[38,84,32],[128,76,50]]){const l=v.createRadialGradient(u,t,2,u,t,s);l.addColorStop(0,'rgba(246,248,244,.62)');l.addColorStop(.55,'rgba(240,244,240,.3)');l.addColorStop(1,'rgba(238,242,238,0)');v.fillStyle=l;v.fillRect(0,0,256,128)}
  }
  g.globalAlpha=a;g.drawImage(puff,x-w/2,y-w/4,w,w/2)
 }
 // ===== CLOUDS: [x, y, width, strength, how far it drifts] =====
 const CLOUDS=[]
 for(let i=0;i<16;i++){const x=90+i*112,shrine=Math.abs(x-900)<300;CLOUDS.push([x,(shrine?95:150)+(i*67)%(shrine?50:90),430+(i*53)%160,shrine?.55:.8,26])}   // thick over the peak, thinner round the shrine
 for(let i=0;i<9;i++)CLOUDS.push([150+i*190,300+(i*97)%330,380+(i*71)%140,.3,60])                 // thin, over the summit court
 for(let i=0;i<20;i++)for(const s of [0,1])CLOUDS.push([s?W-20-(i*29)%30:20+(i*31)%30,90+i*168,330+(i*37)%90,.85,10])   // both sides
 for(let i=0;i<24;i++)CLOUDS.push([60+(i*379)%1720,3290+(i%4)*105+(i*23)%40,430+(i*61)%130,.75,24])   // the sea of cloud below the forest
 for(let i=0;i<8;i++)CLOUDS.push([120+i*230,2640+(i*41)%50,330,Math.abs(120+i*230-PATH)<190?.12:.4,45])  // in the gorge

 // ---- Map screen ----
 let small=null
 function picture(r){
  const want=open(r)?'open':'shut'
  if(small?.gate===want)return small
  const k=.36,cv=small||SeaMemory.canvas();cv.width=W*k;cv.height=H*k;cv.gate=want
  const g=cv.getContext('2d');g.fillStyle=MIST;g.fillRect(0,0,cv.width,cv.height);g.scale(k,k)
  for(const p of pieces||[])if(loaded(p.im))g.drawImage(p.im,p.x,p.y,p.im.naturalWidth/SHARP,p.im.naturalHeight/SHARP)
  for(const o of props)thing(g,o.back?want:o.key,o.x,o.y,o.size)
  g.globalAlpha=1;return small=cv
 }
 const NAMES=[['Moon shrine',900,640],['Subhuti’s house',300,440],['Cloud ledge',1560,520],['Back gate',PATH,790],['Teaching hall',PATH,1390],['Water clock',1440,1160],['Moon pond',400,1370],['East gate',1590,980],
  ['Training yard',PATH,2080],['Sleeping hall',1560,1930],['Kitchen',430,1930],['West gate',240,1730],['Front gate',PATH,2500],['Woodcutter',430,2930]]
 function atlasView(r,q,h){
  const top=104,room=h-top-170,k=Math.min((gameHUD.wing>60?380:304)/W,room/H),x=gameHUD.wing>60?200-W*k/2:6
  c.save();c.fillStyle='#101e21f2';c.fillRect(-gameHUD.wing,46,gameHUD.width,h)
  c.save();c.beginPath();c.roundRect(x,top,W*k,H*k,12);c.clip();c.drawImage(picture(r),x,top,W*k,H*k);c.restore()
  const ax=u=>x+u*k,ay=v=>top+v*k
  c.font='600 10px system-ui';c.textAlign='center';c.lineJoin='round'
  for(const [t,u,v] of NAMES){c.lineWidth=3;c.strokeStyle='#14231cd9';c.strokeText(t,ax(u),ay(v));c.fillStyle='#fff1cc';c.fillText(t,ax(u),ay(v))}
  if(q&&!q.quiet)circle(ax(q.point.x),ay(q.point.y),9,'#ffd161',true)
  circle(ax(r.px),ay(r.py),5,'#50cafa')
  if(q)mapLabel(200,top+H*k+26,q.label)
  mapLabel(200,top+H*k+52,q?.quiet?'Blue · You':'Blue · You     Gold · Quest','#cdeefa')
  c.restore()
 }

 // ---- The map while walking and fighting ----
 function view(r,q,cy,h){
  const m=r.land,ox=200-r.px,oy=cy-r.py,left=-gameHUD.wing,right=400+gameHUD.wing
  terrain(m,-ox,-oy,h)
  const folk=window.LingtaiQuests?.cast(r)||[],line=r.py+20
  function layer(front){
   const all=props.concat(folk).sort((a,b)=>a.y-b.y)
   for(const o of all){
    const x=o.x+ox,y=o.y+oy,w=o.w||90,tall=o.h||90
    if((o.y>line)!==front||x+w/2<left-10||x-w/2>right+10||y<-10||y-tall>h+10)continue
    if(o.draw){o.draw(c,x,y);continue}
    if(o.who){person(c,o.who,x,y,o.flip);continue}
    if(o.tunnel){tunnel(o,x,y,r,front);continue}
    c.save()
    if(front&&o.y-r.py<tall+18&&Math.abs(o.x-r.px)<w*.5)c.globalAlpha=FADE
    if(o.key==='tree'||o.key==='dummy'||o.key==='lantern'){c.fillStyle='#1c2a2438';c.beginPath();c.ellipse(x,y-2,w*.36,w*.1,0,0,7);c.fill()}
    thing(c,o.back?(open(r)?'open':'shut'):o.key,x,y,o.size)
    if(o.key==='hall'&&window.LingtaiQuests?.hallShut(r))doors(x,y)
    c.restore()
   }
  }
  c.save();c.translate(ox,oy);window.LingtaiQuests?.floor(c,r);c.restore()
  layer(false)
  if(r.travel)hero(r,cy)
  layer(true)
  mountainLight(m,r,cy,h)
  c.save();c.translate(ox,oy);window.LingtaiQuests?.glow(c,r);c.restore()
  c.save()
  for(const [n,[x,y,w,a,drift]] of CLOUDS.entries()){
   const u=x+Math.sin(r.time*.07+n*1.9)*drift+ox,v=y+Math.sin(r.time*.05+n)*8+oy
   if(u+w/2>left&&u-w/2<right&&v+w/4>0&&v-w/4<h)cloud(c,u,v,w,a*(mountainTime.hour<5||mountainTime.hour>19?.55:1))
  }
  c.restore()
  if(!r.travel)hero(r,cy)
  if(r.travel&&!r.travel.full&&!r.travel.auto&&!r.action){
   const clue=layout.props.find(o=>inReach(r,o,o.near||60))
   if(clue)mapLabel(200,cy-128,'Look · '+clue.title,'#b2f8df')
  }
 }
 const hero=(r,cy)=>heroSprite({...r,x:200,y:cy})
 // The hall's main door, shut: its own lattice windows over the opening.
 function doors(x,y){
  const k=cutOut('props','hall',BOX.hall);if(!k)return
  const s=250/450,l=x-879*s/2,t=y-250
  c.drawImage(k,142,262,156,84,l+338*s,t+262*s,104*s,84*s);c.drawImage(k,142,262,156,84,l+442*s,t+262*s,104*s,84*s)
  c.fillStyle='#6d2f1f';c.fillRect(l+338*s,t+346*s,208*s,34*s);c.fillStyle='#4a1f16';c.fillRect(l+440*s,t+262*s,4*s,118*s);c.fillRect(l+338*s,t+346*s,208*s,3*s)
 }
 // Inside the tunnel of the Moon Gate only the arch in front of him shows, so he is seen walking through it.
 function tunnel(o,x,y,r,front){
  const inside=Math.abs(r.px-o.x)<60&&r.py>o.y-o.h-10&&r.py<o.y-14
  c.save();if(front&&inside)c.globalAlpha=FADE;thing(c,'moongate',x,y,o.size);c.restore()
 }
 function inspect(r,p){
  if(!r.travel||r.travel.full||r.travel.auto||r.action)return false
  const o=layout.props.find(v=>inReach(r,v,v.near||60)),cy=gameHUD.center()
  if(!o||p.y<cy-152||p.y>cy-104||Math.abs(p.x-200)>135)return false
  active=false;drag=null;keys.clear();deck()
  panel.innerHTML='<div class="journeyCard"><small>MOUNT LINGTAI FANGCUN</small><h2>'+esc(o.title)+'</h2>'+(o.picture||'')+'<p>'+esc(o.lore)+'</p><button class="gold" onclick="startFight()">Continue</button></div>'
  return true
 }
 return {enter,transition,showCard,follow,view,atlasView,inspect,lamps,person,thing,place,solid,offers,ready,get props(){return props},WALL_Y,PATH,SIDE}
})()
window.lingtai=lingtai
