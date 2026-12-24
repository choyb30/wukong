// The Frost Wolf King's fight in the ice cave (the bonus quest after Havoc). Three phases:
// 1 hunter: bites, tail sweeps, long leaps. 2 pack: he howls, two wolves join, he leaps twice in a row.
// 3 dark: the light goes out and he strikes from the dark. Bait a leap into one of the four ice pillars and he is dazed.
// Special moves: Frost Breath, Antler Quake, Moon Howl, Black Hunt. Every move is a small script (function*), as in
// snow-guards.js, which lends its tools (SnowGuards.kit). The cave and the quest are in wolf-cave.js.
// Art: art/wolf-king.webp (4 x 12), art/wolf-pack.webp, art/wolf-props.webp, cut by tools/cut-wolf-cave.py.
const WolfFight=(()=>{
 // ===== WOLF TUNING (seconds, game units, damage multipliers) =====
 const KING={hp:760,tall:122,speed:[150,170,190],pause:[.55,.4,.3]},HITS=34      // he takes at least this many plain hits, however strong Wukong is
 const PHASE=[.667,.333]                                                      // health left when phases two and three start
 const OPEN=1.5                                                               // damage he takes while dazed: the reward
 const BITE={warn:[.38,.28],lunge:86,time:.13,size:88,power:.85}
 const TAIL={warn:.44,size:112,power:.95}
 const LEAP={warn:.56,again:.36,air:.44,high:64,size:56,far:300,lead:.3,power:1.25,times:[1,2,3],dazed:2.3}
 const BREATH={warn:[.5,.24],time:1.05,sweep:.8,reach:225,half:.3,power:.95,slow:2.4}   // slow: seconds Wukong is slowed
 const QUAKE={warn:[.42,.34],lines:[5,6,7],gap:43,step:.055,size:30,power:1.15}
 const HOWL={warn:.45,time:1.25,speed:250,thick:15,power:1,wait:16}            // wait: seconds before he may call the pack again
 const HUNT={gone:.55,eyes:.5,flash:.42,ring:172,air:.26,size:54,power:1.35,times:2}
 const PACK={count:2,hits:4,tall:68,speed:150,circle:138,turn:[1.5,2.6],warn:.52,lunge:128,time:.24,size:36,power:.6}
 const PILLARS=[[-165,-105],[165,-105],[-165,120],[165,120]],THICK=27,PILLAR=128          // where they stand, how thick and how tall
 const DARK={fade:1.3,light:118,edge:80,deep:.93}                              // how fast it gets dark, how far Wukong sees
 const DEFEAT=[.4,.7,.9,.7]                                                    // hurt, staggers, stands spent, his front leg gives
 const FOOT=30
 // =====================================================================
 const K=SnowGuards.kit,{away,angle,look,show,wait,hit,shake,warn,windup,strike,rest,tired,settle,snow}=K
 MobAnim.FILES.wolfKing={src:'art/wolf-king.webp',biome:'den',rows:12,anchorX:.5,anchorY:276/304}
 MobAnim.FILES.wolfFree={src:'art/wolf-free.webp',biome:'den',rows:3,anchorX:.5,anchorY:276/304}
 MobAnim.FILES.wolfPack={src:'art/wolf-pack.webp',biome:'den',rows:3,anchorX:.5,anchorY:276/304}
 MobAnim.MOB_SHEETS.FrostWolf={file:'wolfKing',body:229,tall:KING.tall,boss:true}
 MobAnim.MOB_SHEETS.PackWolf={file:'wolfPack',body:152,tall:PACK.tall,boss:true}
 const props=SeaMemory.image(),PW=272,PH=330,PX=136,PY=316
 const prepare=()=>{if(!props.src)props.src='art/wolf-props.webp';K.load();const a=MobAnim.load('wolfKing'),b=MobAnim.load('wolfPack');return a.ready&&b.ready&&props.complete&&props.naturalWidth>0}
 // One picture of the props sheet: 0-3 pillar, 4-6 spikes, 7 shards, 8-11 pups. x, y is where it stands, tall is in picture units.
 function prop(g,i,x,y,k,flip=false){if(!props.naturalWidth)return;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(props,i%4*PW,(i>>2)*PH,PW,PH,-PX*k,-PY*k,PW*k,PH*k);g.restore()}

 const foe=(x,y)=>({region:0,slot:3,featured:false,kind:0,role:'punch',seed:0,boss:true,den:'king',skin:'FrostWolf',homeX:x,homeY:y,x,y,hp:KING.hp,max:KING.hp,plainHits:HITS,t:1,cycle:0})
 const pillars=o=>PILLARS.map(([x,y],i)=>({x:o.x+x,y:o.y+y,state:0,t:9,flip:i%2>0}))
 function mind(f,r){
  return f.gv||(f.gv={r,f,row:0,frame:0,face:r.x<f.x?-1:1,dx:0,up:0,alpha:1,walk:0,script:null,label:null,soon:false,open:false,safe:false,
   shots:[],spikes:[],prints:[],puffs:[],hook:null,shade:null,stop:0,last:'',vx:0,vy:0,stage:0,dark:0,ring:null,cone:null,eyes:null,called:-99,k:KING})
 }
 const field=g=>g.r.roam?.pack?.pillars||[]
 const king=r=>r.foes?.find(f=>f.den==='king')||(r.fallen?.den==='king'?r.fallen:null)
 const pack=r=>r.foes.filter(f=>f.den==='pack')
 // Keep a spot on the lake.
 function onIce(g,x,y,pad=0){const o=getCampArena(g.r),m=o.r*ARENA_CLAMP_RATIO-pad,d=Math.hypot(x-o.x,y-o.y);return d>m?{x:o.x+(x-o.x)*m/d,y:o.y+(y-o.y)*m/d}:{x,y}}
 function go(g,a,d){const p=onIce(g,g.f.x+Math.cos(a)*d,g.f.y+Math.sin(a)*d);g.f.x=p.x;g.f.y=p.y}
 // His body for a direction: from the side, or walking towards the viewer or away.
 function gait(g,a,run){
  const s=Math.sin(a),c=Math.cos(a);if(Math.abs(c)>.12)g.face=c<0?-1:1
  show(g,run?1:Math.abs(s)>.8?(s>0?9:10):0,Math.floor(g.walk)%4)
 }
 function*march(g,time,until,speed=KING.speed[g.stage]){
  yield*wait(time,(q,dt)=>{
   const far=away(g)>until,a=angle(g)
   if(far){go(g,a,speed*dt);g.walk+=dt*speed/24;gait(g,a,speed>200)}else{look(g);show(g,0,0)}
  })
 }
 // ---- Ice pillars ----
 function crack(g,p,force){
  if(p.state>1)return
  p.state=force||p.state?2:1;p.t=0;shake(g,p.state>1?7:3)
  for(let i=0;i<(p.state>1?9:4);i++)g.puffs.push({x:p.x+(i*37%50)-25,y:p.y+10-i*9,t:-i*.012,ice:7})
 }
 // The first whole pillar on a straight line, and how far along it is.
 function blocked(g,x,y,u,v){
  const d=Math.hypot(u-x,v-y)||1;let best=null
  for(const p of field(g)){
   if(p.state>1)continue
   const t=((p.x-x)*(u-x)+(p.y-y)*(v-y))/d;if(t<18||t>d+THICK)continue
   if(Math.abs((p.x-x)*(v-y)-(p.y-y)*(u-x))/d<THICK+12&&(!best||t<best.t))best={p,t}
  }
  return best
 }
 const dust=(g,n=6,size=34)=>{for(let i=0;i<n;i++)g.puffs.push({x:g.f.x+(i-n/2)*13,y:g.f.y+FOOT,t:-i*.01,size,vx:(i-n/2)*16,vy:-12})}

 // ---- His moves ----
 function*bite(g,times=2){
  for(let n=0;n<times;n++){
   yield*warn(g,'Bite',3,0,BITE.warn[n?1:0],.08);strike(g);show(g,3,1);let landed=false
   yield*wait(BITE.time,(q,dt)=>{if(away(g)>36)go(g,g.a,BITE.lunge/BITE.time*dt);if(!landed&&q>.3&&away(g)<BITE.size&&(away(g)<32||Math.cos(angle(g)-g.a)>.1))landed=hit(g,BITE.power,true)})
   show(g,3,2);yield*wait(.1)
  }
  yield*rest(g,3,3,.42)
 }
 function*tail(g){
  yield*warn(g,'Tail sweep',4,2,TAIL.warn,.06);strike(g);show(g,4,3);g.sweep=0;let landed=false;dust(g,7)
  yield*wait(.24,q=>{g.sweep=q;if(!landed&&away(g)<TAIL.size)landed=hit(g,TAIL.power,true)})
  g.sweep=null;yield*rest(g,4,3,.36)
 }
 // One long leap. A pillar in the way stops him cold: true means he is dazed.
 function*spring(g,size,power,air,high){
  const to=onIce(g,g.r.x+g.vx*LEAP.lead,g.r.y+g.vy*LEAP.lead),x=g.f.x,y=g.f.y,d=Math.min(LEAP.far,Math.hypot(to.x-x,to.y-y)),a=Math.atan2(to.y-y,to.x-x)
  const wall=blocked(g,x,y,x+Math.cos(a)*d,y+Math.sin(a)*d),end=wall?Math.max(12,wall.t-THICK):d,time=air*Math.max(.55,end/Math.max(d,1)),s=Math.sin(a)
  if(Math.abs(Math.cos(a))>.12)g.face=Math.cos(a)<0?-1:1
  yield*wait(time,q=>{
   g.f.x=x+Math.cos(a)*end*q;g.f.y=y+Math.sin(a)*end*q;g.up=(wall?Math.sin(q*Math.PI*.6):Math.sin(q*Math.PI))*high;g.soon=!wall&&(1-q)*time<PERFECT_WINDOW
   if(Math.abs(s)>.86)show(g,11,s>0?1:3);else show(g,2,q<.25?1:2)
  })
  g.up=0;g.soon=false
  if(wall){
   crack(g,wall.p,true);g.f.phase2=g.stage>0;tired(g,'DAZED!');dust(g,8,40)
   show(g,7,1);yield*wait(.22);yield*rest(g,7,2,LEAP.dazed,true);show(g,7,3);yield*wait(.3);return true
  }
  show(g,2,3);shake(g,4);dust(g);hit(g,power,away(g)<size);return false
 }
 function*leap(g,times=LEAP.times[g.stage]){
  for(let n=0;n<times;n++){
   const low=()=>Math.sin(g.a)>.86?show(g,11,0):show(g,2,0)
   yield*warn(g,'Leap',2,0,n?LEAP.again:LEAP.warn,.12,LEAP.lead);low();strike(g)
   if(yield*spring(g,LEAP.size,LEAP.power,LEAP.air,LEAP.high))return
   yield*wait(.16)
  }
  yield*rest(g,2,3,.5)
 }
 // A cone of frost swept across the lake. Behind him is safe.
 function*breath(g){
  yield*windup(g,'Frost Breath',4,0,BREATH.warn[0]);yield*warn(g,'Frost Breath',4,0,BREATH.warn[1],.1);strike(g)
  const way=Math.random()<.5?1:-1,mid=g.a;let landed=false;show(g,4,1)
  yield*wait(BREATH.time,q=>{
   const a=mid+way*BREATH.sweep*(2*q-1),d=away(g),off=Math.abs(Math.atan2(Math.sin(angle(g)-a),Math.cos(angle(g)-a)));g.cone={a,q}
   g.soon=!landed&&d<BREATH.reach&&off<BREATH.half+.35
   if(!landed&&d<BREATH.reach*Math.min(1,q*7)&&off<BREATH.half&&hit(g,BREATH.power,true)){landed=true;g.r.bound=Math.max(g.r.bound||0,BREATH.slow*.5);g.r.chill=BREATH.slow}
  })
  g.cone=null;yield*rest(g,4,0,.5)
 }
 // He slams his antlers down and lines of ice run out over the floor. Stand between two lines. They crack pillars.
 function*quake(g){
  yield*windup(g,'Antler Quake',5,0,QUAKE.warn[0]);yield*warn(g,'Antler Quake',5,1,QUAKE.warn[1],.1);strike(g)
  show(g,5,2);shake(g,8);dust(g,9,42)
  const n=QUAKE.lines[g.stage],o=getCampArena(g.r),turn=Math.random()<.65?0:Math.PI/n
  for(let i=0;i<n;i++)for(let k=1;k<16;k++){
   const a=g.a+turn+i*2*Math.PI/n,x=g.f.x+Math.cos(a)*(30+k*QUAKE.gap),y=g.f.y+Math.sin(a)*(30+k*QUAKE.gap)
   if(Math.hypot(x-o.x,y-o.y)>o.r*ARENA_CLAMP_RATIO+12)break
   g.spikes.push({x,y,t:-(.2+k*QUAKE.step),size:QUAKE.size,power:QUAKE.power,hit:false,turn:i+k,quake:true})
  }
  yield*wait(.5);show(g,5,3);yield*rest(g,5,3,.5)
 }
 // A ring of cold bursts out of the howl: dodge through it. The pack answers.
 function*howl(g){
  g.called=g.r.time||0;settle(g);yield*warn(g,'Moon Howl',6,0,HOWL.warn);strike(g);g.ring={x:g.f.x,y:g.f.y,d:20,hit:false};shake(g,6);WolfCave.sound?.()
  yield*wait(HOWL.time,q=>show(g,6,q<.15?1:q<.85?2+Math.floor(q*12)%2:1))
  call(g);yield*rest(g,0,0,.35)
 }
 function call(g){
  const r=g.r,o=getCampArena(r),n=PACK.count-pack(r).length,hp=Math.ceil(g.f.max/(g.f.hits||HITS)*PACK.hits)
  for(let i=0;i<n;i++){
   const a=i?.25:Math.PI-.25,x=o.x+Math.cos(a)*o.r*.9,y=o.y-20+Math.sin(a)*60
   r.foes.push({region:0,slot:1,featured:false,kind:0,role:'punch',seed:2+i*2,boss:false,den:'pack',skin:'PackWolf',homeX:x,homeY:y,x,y,hp,max:hp,baseMax:hp,t:1,cycle:0,way:i?1:-1})
  }
 }
 // Gone in the dark. Three pairs of eyes open round Wukong, and only the real pair flashes before he leaps.
 function*hunt(g){
  settle(g);g.safe=true;g.label={label:'Black Hunt'};show(g,2,0);yield*wait(.28,q=>{g.alpha=1-q});g.label=null
  for(let n=0;n<HUNT.times;n++){
   g.alpha=0;g.safe=true;yield*wait(HUNT.gone*(n?.6:1))
   const from=Math.random()*6.28,real=Math.random()*3|0
   g.eyes=[0,1,2].map(i=>({...onIce(g,g.r.x+Math.cos(from+i*2.094)*HUNT.ring,g.r.y+Math.sin(from+i*2.094)*HUNT.ring,6),k:0,flash:0,real:i===real}))
   const e=g.eyes[real]
   yield*wait(HUNT.eyes,q=>{for(const o of g.eyes)o.k=q})
   g.f.x=e.x;g.f.y=e.y
   yield*wait(HUNT.flash,q=>{e.flash=Math.sin(Math.min(1,q*1.3)*Math.PI*.5);g.soon=HUNT.flash*(1-q)+HUNT.air<PERFECT_WINDOW})
   look(g);g.safe=false;for(const o of g.eyes)if(!o.real)o.out=true
   yield*wait(.05,q=>{g.alpha=q});g.alpha=1;g.eyes=null
   if(yield*spring(g,HUNT.size,HUNT.power,HUNT.air,46))return
   yield*wait(.28)
   if(n<HUNT.times-1)yield*wait(.16,q=>{g.alpha=1-q})
  }
  yield*rest(g,2,3,.7)
 }
 // ===== WHAT HE CHOOSES: [move, weight] when Wukong is close, and when he is further away =====
 const PLANS=[
  {close:[[bite,36],[tail,24],[breath,22],[quake,18]],far:[[leap,46],[quake,22],[breath,18],['march',14]]},
  {close:[[bite,28],[tail,20],[leap,20],[quake,18],[breath,14]],far:[[leap,50],[quake,28],[breath,22]]},
  {close:[[hunt,34],[bite,20],[tail,16],[leap,16],[quake,14]],far:[[hunt,44],[leap,32],[breath,14],[quake,10]]}
 ]
 function choose(g){
  if(g.stage===1&&!pack(g.r).length&&(g.r.time||0)-g.called>HOWL.wait)return g.last=howl
  const list=PLANS[g.stage][away(g)<118?'close':'far'].filter(([m])=>m!==g.last)
  let k=Math.random()*list.reduce((s,[,w])=>s+w,0)
  for(const [m,w] of list)if((k-=w)<0)return g.last=m
  return g.last=list[0][0]
 }
 function*brain(g){
  yield*wait(.6,()=>{look(g);show(g,0,0)})
  while(true){
   const m=choose(g)
   if(m==='march')yield*march(g,1.1,80);else yield*m(g)
   clean(g);yield*march(g,KING.pause[g.stage],78)
  }
 }
 function clean(g){settle(g);g.cone=null;g.eyes=null;g.sweep=null}
 // Phase two opens with the howl. In phase three he throws his head back and the light dies.
 function*turn(g){
  clean(g);g.safe=true;look(g);show(g,7,0);yield*wait(.3)
  if(g.stage===1){g.safe=false;yield*howl(g)}
  else{
   g.label={label:'Darkness'};show(g,6,0);yield*wait(.3);g.dim=true;show(g,6,2);WolfCave.sound?.();yield*wait(DARK.fade);clean(g)
   for(const f of pack(g.r))f.leave=true
   yield*hunt(g)
  }
  clean(g)
 }
 function push(g,b,extra=0){
  for(const p of field(g)){
   if(p.state>1)continue
   const dx=b.x-p.x,dy=(b.y-p.y)*1.25,d=Math.hypot(dx,dy)||1,m=THICK+extra;if(d<m){b.x=p.x+dx/d*m;b.y=p.y+dy/d*m/1.25}
  }
 }
 function tick(f,r,dt,hurt){
  if(f.den==='pack')return packTick(f,r,dt,hurt)
  const g=mind(f,r);g.r=r;g.hurt=hurt
  if(g.stop>0){g.stop-=dt;return}
  if(dt>0&&g.sx!=null){const vx=(r.x-g.sx)/dt,vy=(r.y-g.sy)/dt;if(Math.hypot(vx,vy)<280){g.vx=g.vx*.85+vx*.15;g.vy=g.vy*.85+vy*.15}}
  g.sx=r.x;g.sy=r.y
  if(g.stage<2&&f.hp<=f.max*PHASE[g.stage]&&!g.up&&g.alpha>.9){
   g.stage++;f.phase2=true;g.last='';g.script=(function*(){yield*turn(g);yield*brain(g)})();g.script.next()
   r.message=g.stage===1?'Frost Wolf King · He calls his pack!':'Frost Wolf King · The light goes out. Watch for the eyes that flash!';r.notice=(r.time||0)+3
  }
  if(!g.script){g.script=brain(g);g.script.next()}
  g.script.next(dt)
  if(!g.up&&g.alpha>.5)push(g,f,8)
 }
 // The pack wolves circle and take turns, never both at once and never while he strikes.
 function packTick(f,r,dt,hurt){
  const g=f.gv||(f.gv=mind(f,r)),boss=king(r)?.gv;g.r=r;g.hurt=hurt;g.k=PACK
  if(!g.script){g.script=packBrain(g,f,boss);g.script.next()}
  g.script.next(dt)
  if(!g.up)push(g,f,2)
  for(const e of pack(r))if(e!==f&&dist(e,f)<54){const a=Math.atan2(f.y-e.y,f.x-e.x);go(g,a,70*dt)}
 }
 function*packBrain(g,f,boss){
  let a=Math.atan2(f.y-g.r.y,f.x-g.r.x),next=PACK.turn[0]+Math.random()*PACK.turn[1]
  while(true){
   const dt=yield;next-=dt
   if(f.leave){const o=getCampArena(g.r),b=Math.atan2(f.y-o.y,f.x-o.x);f.x+=Math.cos(b)*230*dt;f.y+=Math.sin(b)*230*dt;g.face=Math.cos(b)<0?-1:1;g.walk+=dt*11;show(g,1,Math.floor(g.walk)%4);g.alpha=Math.max(0,g.alpha-dt*1.4);g.safe=true;if(g.alpha<=0)f.hp=0;continue}
   a+=f.way*1.05*dt
   const to=onIce(g,g.r.x+Math.cos(a)*PACK.circle,g.r.y+Math.sin(a)*PACK.circle*.85),d=Math.hypot(to.x-f.x,to.y-f.y),b=Math.atan2(to.y-f.y,to.x-f.x)
   if(d>6){go(g,b,Math.min(d,PACK.speed*(d>120?1.5:1)*dt));g.walk+=dt*(d>120?11:7);g.face=Math.cos(b)<0?-1:1;show(g,d>120?1:0,Math.floor(g.walk)%4)}else look(g)
   if(next>0||boss?.label||boss?.ring||pack(g.r).some(e=>e!==f&&e.gv?.label)||away(g)>190)continue
   next=PACK.turn[0]+Math.random()*PACK.turn[1]
   yield*warn(g,'Snap',2,0,PACK.warn,.1,.1);strike(g);show(g,2,1);let landed=false
   yield*wait(PACK.time,(q,dt)=>{go(g,g.a,PACK.lunge/PACK.time*dt);g.up=Math.sin(q*Math.PI)*18;if(!landed&&away(g)<PACK.size)landed=hit(g,PACK.power,true)})
   g.up=0;yield*rest(g,0,0,.55);a=Math.atan2(f.y-g.r.y,f.x-g.r.x)
  }
 }
 // What keeps moving whatever he does: the ring, the dark, the pillars, bodies on the ice.
 function flight(r,dt,hurt){
  const f=king(r),p=r.roam?.pack;if(!p?.pillars)return
  for(const q of p.pillars){q.t+=dt;if(q.state===2&&q.t>.45)q.state=3}
  if(!r.dodge)push({r},r,-4)
  if(r.chill>0){r.chill-=dt;r.bound=Math.max(r.bound||0,Math.min(.05,r.chill))}
  for(const b of p.bodies)b.t+=dt;p.bodies=p.bodies.filter(b=>b.t<2)
  const g=f?.gv;if(!g)return
  g.dark=Math.max(0,Math.min(1,g.dark+(g.dim?dt/DARK.fade:-dt*1.5)))
  if(g.ring){
   const w=g.ring;w.d+=HOWL.speed*dt;const d=Math.hypot(r.x-w.x,r.y-w.y);g.soon=!w.hit&&d>w.d&&d-w.d<HOWL.speed*PERFECT_WINDOW
   if(!w.hit&&Math.abs(d-w.d)<HOWL.thick){w.hit=true;if(!r.stone&&!(r.dodge&&!r.dodge.tired))hurt(HOWL.power)}
   if(w.d>640){g.ring=null;g.soon=false}
  }
  for(const s of g.spikes)if(s.quake&&s.t>=0&&!s.struck){s.struck=true;for(const q of p.pillars)if(q.state<2&&q.t>.6&&Math.hypot(q.x-s.x,q.y-s.y)<THICK+14)crack(g,q)}
 }
 // ---- Defeat: he is spared. A pack wolf lies down and fades. ----
 function fall(f,r){
  const p=r.roam?.pack
  if(f.den==='pack'){p?.bodies.push({x:f.x,y:f.y,face:f.gv?.face||1,t:0});return}
  const g=mind(f,r);clean(g);Object.assign(g,{script:null,shots:[],spikes:[],prints:[],ring:null,down:0,dim:false,face:r.x<f.x?-1:1});f.trap=f.stunned=0;f.venom=null;r.fallen=f;shake(g,6)
  for(const e of pack(r)){e.hp=0;p?.bodies.push({x:e.x,y:e.y,face:e.x<f.x?-1:1,t:0,flee:true})}
 }
 function falling(r,dt){
  const f=r.fallen,g=f?.gv;if(!g)return false
  f.flash=0;g.down+=dt;if(r.pop)r.pop.life-=dt
  r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));r.hurt=Math.max(0,(r.hurt||0)-dt)
  if(g.down>.2){r.punch=null;r.pending=false;r.walk=0}
  flight(r,dt,()=>{});for(const p of g.puffs)p.t+=dt;g.puffs=g.puffs.filter(p=>p.t<.6)
  if(g.down<DEFEAT.reduce((a,b)=>a+b))return true
  r.fallen=null;return false
 }
 const taken=f=>{const g=f.gv;return !g?1:g.safe||g.alpha<.1?0:g.open?OPEN:1}
 // In the dark his health bar would give him away, so it goes too.
 const seen=f=>{const g=f.gv;if(!g)return 1;const b=king(g.r)?.gv;return b?.dark>.6&&dist(f,g.r)>DARK.light+20?Math.min(.4,g.alpha):g.alpha}
 const imminent=f=>{const g=f.gv,r=g?.r;return !!g&&(g.soon||g.spikes.some(s=>s.t>-PERFECT_WINDOW&&s.t<.1&&Math.hypot(s.x-r.x,s.y-r.y)<s.size+20))}
 function pose(f,r,P){
  const g=f.gv;P.file=f.den==='pack'?'wolfPack':'wolfKing';P.lean=P.dx=0;P.up=0;P.alpha=1;P.still=true;P.flash=f.flash>.04?1:0
  if(!g||r.travel){P.row=f.den==='pack'?0:11;P.frame=f.den==='pack'?0:2;P.face=f.heading||1;P.still=false;return}
  P.face=g.face
  if(g.down!=null){
   const [a,b,c]=DEFEAT,q=g.down;[P.row,P.frame]=q<a?[7,0]:q<a+b?[7,1]:q<a+b+c?[8,0]:[8,1];P.flash=q<.09?1:0;return
  }
  P.row=g.row;P.frame=g.frame;P.dx=g.dx;P.up=g.up;P.alpha=g.alpha
  if(!g.label&&!g.soon&&!g.open&&g.row===0)P.still=false
  if((f.trap>0||f.stunned>0)&&!g.up&&g.alpha>.9){[P.row,P.frame]=f.den==='pack'?[2,2]:[7,g.open?2:1]}
 }
 // ---- Drawing ----
 function pillar(g,p,r){
  const k=PILLAR/306,y=p.y+FOOT-2,hide=r&&p.y>r.y&&p.y-r.y<92&&Math.abs(p.x-r.x)<44;g.save();if(hide)g.globalAlpha*=PROP_FADE
  g.fillStyle='#12384a40';g.beginPath();g.ellipse(p.x+4,y-3,44,13,0,0,7);g.fill()
  if(p.state===2)g.translate(Math.sin(p.t*70)*2,0)
  prop(g,p.state,p.x,y,k,p.flip);g.restore()
 }
 const pillarsIn=(g,list,r,front)=>{for(const p of list)if(front===undefined||(p.y>r.y)===front)pillar(g,p,r)}
 function cone(g,f,b){
  const {a,q}=b.cone,reach=BREATH.reach*Math.min(1,q*7),fade=q>.85?(1-q)/.15:1,x=f.x+b.face*44,y=f.y-26,t=(b.r.fxTime||0)
  for(let i=0;i<34;i++){const u=(i*.618+t*2.9)%1,w=a+(((i*37)%23)/11-1)*BREATH.half*.95,d=12+reach*u;snow(g,x+(f.x-x)*Math.min(1,u*1.3)+Math.cos(w)*d,y+(f.y+6-y)*Math.min(1,u*1.3)+Math.sin(w)*d,18+u*58,(1-u*.7)*.9*fade)}
 }
 function ground(g,r){
  const p=r.roam?.pack;if(!p?.pillars||r.travel)return
  for(const b of p.bodies){
   const s=MobAnim.load('wolfPack');if(!s.ready)continue
   const k=PACK.tall/152,run=b.flee,x=b.x+(run?b.face*b.t*260:0);g.save();g.globalAlpha=Math.max(0,Math.min(1,(run?1-b.t:2-b.t)*1.2));g.translate(x,b.y+23);g.scale(b.face*k,k)
   g.drawImage(s.tile,(run?Math.floor(b.t*11)%4:3)*s.frameW,(run?1:2)*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore()
  }
  const b=king(r)?.gv
  if(b?.ring){
   const w=b.ring,fade=Math.min(1,(640-w.d)/200);g.save();g.lineCap='round'
   for(const [d,l,c] of [[-26,30,'#bfeaff2e'],[-10,16,'#d8f5ff66'],[0,5,'#ffffffd0']]){if(w.d+d<4)continue;g.globalAlpha=fade;g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.ellipse(w.x,w.y+18,w.d+d,w.d+d,0,0,7);g.stroke()}
   g.restore();for(let i=0;i<26;i++){const a=i*.2417+w.d*.002;snow(g,w.x+Math.cos(a)*w.d,w.y+16+Math.sin(a)*w.d,30+i%4*8,.55*fade)}
  }
  pillarsIn(g,p.pillars,r,false)
 }
 function eyes(g,x,y,k,flash,face=0){
  g.save();g.globalCompositeOperation='lighter'
  for(const s of [-1,1]){
   const u=x+s*8+face*6,R=9+flash*20,l=g.createRadialGradient(u,y,.5,u,y,R);l.addColorStop(0,flash>.3?'#ffffff':'#c8f6ff');l.addColorStop(.25,flash>.3?'#aef0ff':'#58c4e8c0');l.addColorStop(1,'#1a78b000')
   g.globalAlpha=k;g.fillStyle=l;g.fillRect(u-R,y-R,R*2,R*2);g.fillStyle='#fff';g.beginPath();g.ellipse(u,y,3.4+flash*1.6,1.7+flash,s*.35,0,7);g.fill()
  }
  if(flash>.3){g.globalAlpha=k*flash;g.strokeStyle='#e8fdff';g.lineWidth=1.6;g.beginPath();g.moveTo(x-34*flash,y);g.lineTo(x+34*flash,y);g.moveTo(x,y-20*flash);g.lineTo(x,y+20*flash);g.stroke()}
  g.restore()
 }
 function air(g,r){
  const p=r.roam?.pack;if(!p?.pillars||r.travel)return
  const f=king(r),b=f?.gv
  if(b?.sweep!=null){g.save();g.strokeStyle='#e8f8ffb0';g.lineWidth=9*(1-b.sweep)+1;g.lineCap='round';g.beginPath();const a=b.face<0?0:Math.PI;g.ellipse(f.x,f.y+12,TAIL.size*.86,TAIL.size*.5,0,a-b.face*.6+b.face*b.sweep*3.4-1,a-b.face*.6+b.face*b.sweep*3.4);g.stroke();g.restore()}
  if(b?.cone)cone(g,f,b)
  pillarsIn(g,p.pillars,r,true)
  if(!(b?.dark>0))return
  // The dark: only the ice around Wukong still shows.
  const R=DARK.light+DARK.edge,l=g.createRadialGradient(r.x,r.y,DARK.light*.45,r.x,r.y,R),deep=DARK.deep*b.dark
  l.addColorStop(0,'rgba(4,11,24,0)');l.addColorStop(.55,'rgba(4,11,24,'+deep*.42+')');l.addColorStop(1,'rgba(4,11,24,'+deep+')');g.fillStyle=l;g.fillRect(r.x-1600,r.y-2000,3200,4000)
  if(b.eyes)for(const e of b.eyes)eyes(g,e.x,e.y-26,e.k*(e.out?0:1)*b.dark,e.flash)
  else for(const o of r.foes)if(o.gv&&o.gv.alpha>.3&&dist(o,r)>DARK.light*.8)eyes(g,o.x+o.gv.face*(o.den==='king'?38:20),o.y-(o.den==='king'?48:16)-o.gv.up,b.dark*Math.min(1,(dist(o,r)-DARK.light*.8)/40),o.gv.label?.25:0)
 }
 // The game already asks HavocBoss about bosses in a dozen places. The wolves answer through the same door.
 const was={...HavocBoss},mine=f=>!!f?.den
 for(const [name,own] of Object.entries({tick,taken,seen,imminent,pose,fall}))HavocBoss[name]=function(f){return mine(f)?own.apply(null,arguments):was[name].apply(HavocBoss,arguments)}
 HavocBoss.tell=f=>mine(f)?f.gv?.label||null:was.tell(f)
 HavocBoss.flight=(r,dt,hurt)=>{was.flight(r,dt,hurt);flight(r,dt,hurt)}
 HavocBoss.falling=(r,dt)=>mine(r.fallen)?falling(r,dt):was.falling(r,dt)
 HavocBoss.ground=(g,r)=>{was.ground(g,r);ground(g,r)}
 HavocBoss.air=(g,r)=>{was.air(g,r);air(g,r)}
 // A pillar in front of a wolf is drawn again over him, or he would seem to stand on it.
 const foeWas=drawFoe
 drawFoe=function(f,r){
  foeWas.apply(this,arguments)
  if(f.den&&!r.travel&&r.roam?.pack?.pillars)for(const p of r.roam.pack.pillars)if(p.y<=r.y&&p.y>f.y&&p.y-f.y<110&&Math.abs(p.x-f.x)<95)pillar(c,p)
 }
 return {HITS,KING,foe,pillars,prepare,prop,pillar,king,mind,crack,moves:{bite,tail,leap,breath,quake,howl,hunt},PLANS,get props(){return props}}
})()
window.WolfFight=WolfFight
