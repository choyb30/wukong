// Painted enemy sprite sheets. One small renderer for every mob, mini-boss and boss.
// It only draws: attack timing, hits and damage stay in fighter.js, app.js and havoc-boss.js.
// To add a mob, put its sheet in art/, add it to FILES and give it a line in MOB_SHEETS.
const MobAnim=(()=>{
 // ===== LOOK TUNING (heights are in game units; Wukong is about 55 tall) =====
 const HIT_HOLD=.2        // seconds an enemy stays in its recoil frame
 const STRIKE_HOLD=.16    // seconds the strike frame is held before the follow-through
 const KEEP_SECONDS=12    // unused art outside the current area is freed after this long

 // Cell grid, foot position inside a cell, and the area that preloads each file ('every' = all areas).
 const FILES={
  ravine:  {src:'art/mob-ravine.webp',biome:'every',rows:3,anchorX:.51,anchorY:.914}, // holds the bell sentry, who walks with the imps
  lion:    {src:'art/mob-jade-lion.webp',biome:'hall',rows:6,anchorX:.5,anchorY:344/366},
  crab:    {src:'art/mob-crab-general.webp',biome:'ravine',rows:4,anchorX:.506,anchorY:.914},
  raiders: {src:'art/mob-foothill-raiders.webp',biome:'foothills',rows:4,anchorX:.417,anchorY:.913},
  elites:  {src:'art/mob-foothill-elites.webp',biome:'foothills',rows:4,anchorX:.411,anchorY:.913},
  chief:   {src:'art/mob-camp-chieftain.webp',biome:'foothills',rows:4,anchorX:.457,anchorY:.913},
  peach:   {src:'art/mob-peach-raiders.webp',biome:'peach',rows:3,anchorX:.475,anchorY:.914},
  blossom: {src:'art/mob-peach-elites.webp',biome:'peach',rows:3,anchorX:.538,anchorY:.817},
  boar:    {src:'art/mob-bamboo-warlord.webp',biome:'bamboo',rows:4,anchorX:.477,anchorY:.911},
  briar:   {src:'art/mob-briar-stalker.webp',biome:'bamboo',rows:4,anchorX:.489,anchorY:.913},
  frost:   {src:'art/mob-frost-spirit.webp',biome:'ridge',rows:4,anchorX:.45,anchorY:.911},
  havoc1:  {src:'art/mob-havoc-phase1.webp',biome:'ridge',rows:4,anchorX:.42,anchorY:.913},
  havoc2:  {src:'art/mob-havoc-phase2.webp',biome:'ridge',rows:4,anchorX:.409,anchorY:.915},
  havoc3:  {src:'art/mob-havoc-fall.webp',biome:'ridge',rows:4,anchorX:.378,anchorY:.914}, // throw, bare hands and catch, hurt, dying
  imp:     {src:'art/mob-imp.webp',biome:'every',rows:6,anchorX:146/300,anchorY:236/256}, // imps turn up in every area; last row: the bell sentry running
  foothillRun:{src:'art/mob-foothill-run.webp',biome:'foothills',rows:4,anchorX:146/300,anchorY:236/256},
  peachRun:{src:'art/mob-peach-run.webp',biome:'peach',rows:3,anchorX:146/300,anchorY:236/256},
  watch:   {src:'art/mob-watchman.webp',biome:'any',rows:7,anchorX:146/300,anchorY:236/256}, // quest 9's guards; north-road.js draws the patrol, bell and knocked-out rows
  props:   {src:'art/mob-props.webp',biome:'any',rows:1,cols:5,anchorX:.5,anchorY:.5},
  gale:    {src:'art/havoc-gale-slash.webp',biome:'ridge',rows:1,cols:1,anchorX:.5,anchorY:.5},
  blade:   {src:'art/havoc-blade.webp',biome:'ridge',rows:1,cols:1,anchorX:.5,anchorY:.5}
 }
 // strip(): one row of 4 frames = idle, wind-up, strike, recover/hit.
 // sheet(): four rows; alt is a second attack row, charge is used for dashes.
 const strip=(file,row,body,tall,more)=>({file,row,body,tall,strip:true,idle:row,attack:row,hit:row,fps:0,...more})
 const sheet=(file,body,tall,more)=>({file,body,tall,strip:false,idle:0,attack:1,hit:3,fps:4,...more})
 // run = [file, row, body] of four running frames, for sheets that have none of their own.
 // body = height of the standing figure in sheet pixels, tall = height in the game.
 const MOB_SHEETS={
  Scout:strip('raiders',0,176,54,{run:['foothillRun',0,200]}),Raider:strip('raiders',1,167,54,{run:['foothillRun',1,200]}),Slinger:strip('raiders',2,178,52,{run:['foothillRun',2,206]}),Brute:strip('raiders',3,204,70,{run:['foothillRun',3,222]}),
  Vanguard:strip('elites',0,202,61),Warlord:strip('elites',1,229,76),Shaman:strip('elites',2,232,68),DemonBrute:strip('elites',3,238,80),
  Chieftain:sheet('chief',226,80,{alt:2}),
  PV_Raider:strip('peach',0,192,59,{run:['peachRun',0,212]}),PV_Slinger:strip('peach',1,178,54,{run:['peachRun',1,206]}),PV_Smuggler:strip('peach',2,174,58,{run:['peachRun',2,210]}),
  PV_Brute:strip('blossom',0,223,76),PV_Commander:strip('blossom',1,258,86,{rage:2}),
  BambooWarlord:sheet('boar',242,86,{charge:2}),
  JadeLion:sheet('lion',287,100,{fps:0,move:4,hit:5,stun:2,rows:{charge:1,pit:2,paw:3}}),RavineGatekeeper:strip('ravine',1,270,86),BellBearer:strip('ravine',2,190,56,{run:['imp',5,210]}),
  Watchman:strip('watch',0,194,57,{run:['watch',1,194]}),
  CrabGeneral:sheet('crab',248,84,{alt:2}),FrostSpirit:sheet('frost',234,82,{alt:2}),
  BriarStalker:sheet('briar',220,76,{move:1,attack:2,fps:5,stun:2}),
  Imp:sheet('imp',222,54,{move:1,attack:2,alt:3,hit:4,stun:2}),
  Havoc:{file:'havoc1',body:291,tall:102,boss:true}
 }
 const HAVOC2=291 // both boss sheets were cut at the same scale

 const live=new Map()
 const now=()=>performance.now()/1000
 function load(name){
  let s=live.get(name)
  if(s){s.used=now();return s}
  const def=FILES[name],cols=def.cols||4
  s={def,cols,ready:false,failed:false,tile:null,frameW:0,frameH:0,ax:0,ay:0,used:now()}
  live.set(name,s)
  const img=SeaMemory.image()
  img.onload=()=>{
   if(live.get(name)!==s)return
   // A canvas copy keeps Safari from decoding the picture again mid-fight.
   const tile=SeaMemory.canvas()
   tile.width=img.naturalWidth;tile.height=img.naturalHeight
   tile.getContext('2d').drawImage(img,0,0)
   s.tile=tile;s.frameW=img.naturalWidth/cols;s.frameH=img.naturalHeight/def.rows
   s.ax=s.frameW*def.anchorX;s.ay=s.frameH*def.anchorY;s.ready=true
  }
  img.onerror=()=>{s.failed=true}
  img.src=def.src
  return s
 }
 function release(name){
  const s=live.get(name)
  if(!s)return
  if(s.tile)s.tile.width=s.tile.height=0
  live.delete(name)
 }

 // Which sheet an enemy uses. null keeps the older drawing.
 function key(f){
  if(f.skin)return f.skin
  if(f.gorgeUnit)return f.boss?'BambooWarlord':null
  if(f.unit)return f.unit
  if(f.jade)return 'JadeLion'
  if(f.region!==0)return null
  if(f.featured&&f.boss)return 'Havoc'
  return f.slot===2?'BellBearer':f.slot===1?'Imp':null
 }
 const entry=f=>{const k=key(f);return k?MOB_SHEETS[k]:null}

 // Current area, checked about once a second.
 const areas={'Southern Foothills':'foothills','Peach Blossom Valley':'peach','Jade River Basin':'ravine','Bamboo Gorge':'bamboo','Pine Terrace':'lingtai','Northern Ravine':'ridge'}
 let area=null,checked=0
 function tick(r){
  const t=now()
  if(t-checked<1)return
  checked=t
  const place=r?.land?.wild&&r.land.biomeOf?areas[r.land.biomeOf(r.px,r.py)?.name]:null
  area=r?.subzone==='palace'?'ravine':r?.subzone?'lingtai':r?.hall?'hall':place
  for(const name in FILES)if(area&&(FILES[name].biome===area||FILES[name].biome==='every'))load(name)
  for(const [name,s] of live)if(FILES[name].biome!==area&&FILES[name].biome!=='every'&&t-s.used>KEEP_SECONDS)release(name)
 }

 // Shared result of pose(), reused so drawing allocates nothing.
 const P={file:'',body:0,legs:false,row:0,frame:0,face:1,lean:0,dx:0,flash:0,still:false}
 function memory(f){return f.ma||(f.ma={plan:null,count:0,row:0,hp:f.hp,hitAt:-9,strikeAt:-9,struck:false})}
 function attackRow(m,f,p,n){
  if(m.rows)return m.rows[p.type]??m.attack
  if(m.charge!=null&&p.lane)return m.charge
  if(m.rage!=null&&f.phase2)return m.rage
  return m.alt!=null&&n%2===0?m.alt:m.attack
 }
 function pose(m,f,r){
  const ma=memory(f),t=r.fxTime||0,p=f.plan,anim=r.mobFX&&!r.travel?f.anim:null
  if(ma.hitAt>t)ma.hitAt=ma.strikeAt=-9
  if(p&&p!==ma.plan){ma.count++;ma.row=attackRow(m,f,p,ma.count)}
  if(!p&&ma.plan&&(f.release>0||f.dash))ma.strikeAt=t
  ma.plan=p||null
  if(f.hp<ma.hp-.01)ma.hitAt=t
  ma.hp=f.hp
  P.file=m.file;P.body=m.body;P.lean=P.dx=0;P.still=P.legs=false
  P.flash=anim?(anim.flash?1:0):f.flash>.04?1:0
  if(anim)anim.flash=false
  P.face=anim?anim.face||1:p?Math.sign(Math.cos(p.a))||1:f.dash?Math.sign(Math.cos(f.dash.a))||1:f.returning||!r.foes||r.travel?f.heading||1:Math.sign(r.x-f.x)||1
  const hit=t-ma.hitAt,since=t-ma.strikeAt,blocked=anim&&anim.state==='BLOCKED'
  if(!r.travel&&(f.stunned>0||f.trap>0)){
   P.row=m.hit;P.frame=m.strip?3:m.stun??1;P.still=true;return
  }
  if(blocked||hit<HIT_HOLD&&(!p||hit<.1)&&since>STRIKE_HOLD){
   P.row=m.hit;P.frame=m.strip?3:hit<.1?0:1
   P.dx=-5*(1-Math.min(1,hit/HIT_HOLD));P.still=true;return
  }
  if(p){
   const q=Math.max(0,Math.min(1,1-p.left/p.duration))
   P.row=ma.row
   P.frame=m.strip?(q<.12?0:1):q<.45?0:1
   P.lean=-.05*q;P.dx=-4*q;P.still=true
   // The last moment before the hit trembles, so the strike can be read.
   if(p.left<.16)P.dx+=Math.sin(t*90)*1.2
   return
  }
  if(f.dash||since<STRIKE_HOLD){P.row=ma.row;P.frame=2;P.dx=f.dash?0:7*(1-since/STRIKE_HOLD);P.lean=.04;P.still=true;return}
  if(since<STRIKE_HOLD+.2){P.row=ma.row;P.frame=3;P.still=true;return}
  const moving=f.moving||0
  if(m.move!=null&&moving>.25){P.legs=true;P.row=m.move;P.frame=Math.floor((f.gait||0)*.7)%4;return}
  if(m.run&&moving>.25&&load(m.run[0]).ready){P.legs=true;[P.file,P.row,P.body]=m.run;P.frame=Math.floor((f.gait||0)*.7)%4;return}
  P.row=m.idle
  P.frame=m.fps?Math.floor((t+(f.seed||0)*.37)*m.fps)%4:0
 }

 function shadow(g,foot,w){
  g.fillStyle='#21112852';g.beginPath();g.ellipse(0,foot,w,w*.2,0,0,7);g.fill()
 }
 // Draws one frame. While a dodge would be perfect the enemy himself lights up jade, the colour of the PERFECT DODGE words (gold was lost on the sand);
 // a hit is a plain white blink, so the two never look alike. No marks on the ground (Hayden's rule).
 const GLOW='#12f0c0',GLOW_FILL=.11,GLOW_RIM=.05,GLOW_EDGE=.016   // colour, how strongly it covers him, how strong the edge is, its width as a share of the picture. Keep it faint: Hayden found .7 far too obvious
 let veil=null,veiled=''
 function lit(g,on,img,sx,sy,sw,sh,dx,dy,dw,dh){
  if(!on)return g.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh)
  const w=Math.ceil(sw),h=Math.ceil(sh)
  veil??=SeaMemory.canvas()
  if(veil.width<w||veil.height<h){veil.width=Math.max(veil.width,w);veil.height=Math.max(veil.height,h);veiled=''}
  const key=(img.src||img.width+'x'+img.height)+sx+','+sy
  if(key!==veiled||veil.of!==img){
   veiled=key;veil.of=img
   const v=veil.getContext('2d');v.globalCompositeOperation='source-over';v.clearRect(0,0,veil.width,veil.height)
   v.drawImage(img,sx,sy,sw,sh,0,0,w,h);v.globalCompositeOperation='source-in';v.fillStyle=GLOW;v.fillRect(0,0,veil.width,veil.height)
  }
  const e=dh*GLOW_EDGE
  g.save();g.globalAlpha*=GLOW_RIM
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])g.drawImage(veil,0,0,w,h,dx+u*e,dy+v*e,dw,dh)
  g.restore()
  g.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh)
  g.save();g.globalAlpha*=GLOW_FILL;g.drawImage(veil,0,0,w,h,dx,dy,dw,dh);g.restore()
 }
 // g is already moved to the enemy's position. Returns false when art is not ready.
 function draw(g,f,r,size){
  const m=entry(f)
  if(!m)return false
  P.alpha=1;P.up=0
  if(m.boss){P.body=m.body;P.legs=false;HavocBoss.pose(f,r,P);if(f.anim)f.anim.flash=false}
  else pose(m,f,r)
  const s=load(P.file)
  if(!s.ready){
   // The boss can stand in with his other sheet while one is loading.
   return false
  }
  const foot=size*.4,scale=m.tall/P.body,t=r.fxTime||0
  const moving=P.still?0:f.moving||0,seed=f.seed||0
  const breath=P.still?0:Math.sin(t*2.6+seed)*.016
  const bob=!P.legs&&m.move==null&&!m.boss?Math.abs(Math.sin(f.gait||0))*moving*2.6:0
  g.save();g.globalAlpha*=P.alpha
  if(P.up<120)shadow(g,foot,m.tall*.36*(1-P.up/240))
  g.translate(P.face*P.dx,foot-bob-P.up)
  g.scale(P.face*scale*(1-breath*.6),scale*(1+breath))
  g.rotate(P.lean+(!P.legs&&m.move==null&&!m.boss?Math.sin(f.gait||0)*moving*.035:0))
  const x=P.frame*s.frameW,y=P.row*s.frameH
  lit(g,!!r.foes&&!r.travel&&dodgeOpens(f,r),s.tile,x,y,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH)
  if(P.flash){
   g.globalCompositeOperation='lighter';g.globalAlpha*=.75
   g.drawImage(s.tile,x,y,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH)
  }
  g.restore()
  return true
 }
 // One picture standing still on x, y (his feet). stone = not awake yet: grey, no breath.
 function still(g,name,row,frame,x,y,face=1,stone){
  const m=MOB_SHEETS[name],s=load(m.file);if(!s.ready)return false
  const k=m.tall/m.body,b=stone?0:Math.sin(now()*2.2)*.012
  g.save();g.translate(x,y);shadow(g,0,m.tall*.36);g.scale(face*k,k*(1+b))
  g.drawImage(s.tile,frame*s.frameW,row*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore();return true
 }
 // Height of the health bar above the enemy's centre, or null for old art.
 function top(f,size){
  const m=entry(f)
  return m&&live.get(m.file)?.ready?size*.4-m.tall-9:null
 }

 const painted=f=>{const m=entry(f);return !!m&&!!live.get(m.file)?.ready}
 // Thrown weapons and ground effects from the props sheet.
 const PROPS={dart:0,pit:1,net:2,pool:3,fire:4}
 function prop(g,name,x,y,size,angle=0,alpha=1){
  const s=load('props')
  if(!s.ready)return false
  g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=alpha
  g.drawImage(s.tile,PROPS[name]*s.frameW,0,s.frameW,s.frameH,-size/2,-size/2,size,size)
  g.restore()
  return true
 }
 const shotFor=f=>f.skill==='Venom dart'?'dart':f.skill==='Root snare'?'net':f.unit==='PV_Slinger'?'pit':null
 // The flight of a slinger's shot. u is 0 at the hand and 1 on landing.
 function shot(g,f,x,y,u){
  const name=shotFor(f)
  if(!name)return false
  const X=x*(1-u),Y=y*(1-u)-Math.sin(Math.PI*u)*47
  const aim=Math.atan2(-y-Math.PI*Math.cos(Math.PI*u)*47,-x)
  // The dart and pit are painted pointing about 28 degrees upward.
  return name==='net'?prop(g,name,X,Y,26+30*u,u*5):prop(g,name,X,Y,name==='dart'?50:54,aim+.49)
 }
 function gale(g,x,y,size,angle,alpha=1){
  const s=load('gale')
  if(!s.ready)return false
  g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=alpha
  g.drawImage(s.tile,0,0,s.frameW,s.frameH,-size/2,-size/2,size,size)
  g.restore()
  return true
 }
 return {MOB_SHEETS,FILES,key,draw,still,lit,painted,top,tick,load,release,prop,shot,gale,live,get area(){return area}}
})()
window.MobAnim=MobAnim
