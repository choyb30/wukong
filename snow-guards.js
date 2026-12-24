// Havoc's three bodyguards in the snow camp (quest 10): the Iron Yak, the Snow Leopard and the Cage Keeper.
// Each has two phases. Every move is a small script (function*) that runs once a frame: it shows the
// warning pictures, strikes, then leaves an opening. Pictures: art/guard-*.webp, 4 x 7 frames
// (rows 0-2 phase one, 3-5 phase two, 6 hurt, rage, kneel, lying). The camp itself is in snow-camp.js.
const SnowGuards=(()=>{
 // ===== GUARD TUNING (seconds, game units, damage multipliers) =====
 // hp = base health before the difficulty table; tall = height in the game (Wukong is about 55)
 const KINDS={
  yak:    {name:'The Iron Yak',    skin:'IronYak',    hp:600,tall:110,body:225,speed:[104,136],pause:[.5,.28]},
  leopard:{name:'The Snow Leopard',skin:'SnowLeopard',hp:600,tall:92, body:215,speed:[215,250],pause:[.42,.24]},
  owl:    {name:'The Cage Keeper', skin:'CageKeeper', hp:680,tall:104,body:232,speed:[112,160],pause:[.34,.18]}
 }
 const PLAIN_HITS=28                                    // a guard always takes at least this many plain hits, however strong Wukong is
 const RAGE_AT=.5,ROAR=1.25,ROAR_REACH=150,ROAR_PUSH=95   // phase two: when it starts, how long the roar is, how far it throws Wukong
 const OPEN=1.5                                         // damage he takes while dizzy or worn out: the reward for dodging
 // The Iron Yak
 const SLAM={warn:[.4,.3],reach:60,size:62,power:1.4},SWEEP={warn:[.36,.44],size:106,step:46,power:1}
 const CHARGE={warn:.52,again:.3,speed:500,size:44,power:1.45,runs:[2,3],dizzy:1.6}
 const SPIN={warn:.55,time:2.5,speed:[120,215],size:84,power:1.05,dizzy:1.5}
 // The Snow Leopard
 const SLASH={warn:.36,again:.33,lunge:78,size:92,power:.85},POUNCE={warn:.42,air:.33,lead:.3,size:54,power:1.3}
 const CROSS={warn:.34,again:.3,dash:245,time:.19,size:32,power:1.25,runs:3},KNIVES={warn:.42,count:5,spread:.24,speed:370,power:.8}
 const VANISH={fade:.24,gone:[.95,1.45],circle:125,behind:92,warn:.33}
 // The Cage Keeper
 const HOOK={warn:[.2,.42],speed:500,reach:320,size:24,lead:.3,power:.65,pull:.26},WHIRL={warn:.36,size:112,power:1.1}
 const BLAST={warn:[.36,.3],time:.5,size:190,arc:.62,power:1.3,slow:1.1},WISPS={count:3,speed:128,turn:1.9,life:4.2,power:.85}
 const DIVE={warn:.32,hang:[.72,.46,.4],drop:.17,size:64,power:1.45,times:3,tired:.95},SPIKES={count:6,gap:.3,warn:.52,size:36,power:1.2,tired:1.25}
 const ICE={spike:98,knife:.24,flame:.27,chain:.3,hook:.25,burst:.3}   // drawn sizes only: a bigger spike number makes smaller spikes
 const DEFEAT=[.38,1,1.5]                               // seconds: knocked back, on one knee, lying in the snow

 for(const k in KINDS){
  MobAnim.FILES['guard-'+k]={src:'art/guard-'+k+'.webp',biome:'camp',rows:7,anchorX:.5,anchorY:262/300}
  MobAnim.MOB_SHEETS[KINDS[k].skin]={file:'guard-'+k,body:KINDS[k].body,tall:KINDS[k].tall,boss:true}
 }
 const iceArt=new Image
 const prepare=k=>{if(!iceArt.src)iceArt.src='art/guard-ice.webp';return MobAnim.load('guard-'+k)}
 const ready=k=>prepare(k).ready
 const foe=(kind,x,y)=>({region:0,slot:3,featured:false,kind:0,role:'punch',seed:0,boss:true,guard:kind,skin:KINDS[kind].skin,homeX:x,homeY:y,x,y,hp:KINDS[kind].hp,max:KINDS[kind].hp,plainHits:PLAIN_HITS,t:1,cycle:0})
 const FEET=30   // from a fighter's middle down to the snow

 function mind(f,r){
  return f.gv||(f.gv={r,f,row:0,frame:0,face:r.x<f.x?-1:1,dx:0,up:0,alpha:1,walk:0,script:null,label:null,soon:false,open:false,safe:false,
   shots:[],spikes:[],prints:[],puffs:[],hook:null,shade:null,stop:0,last:'',vx:0,vy:0,k:KINDS[f.guard]})
 }
 // ---- What the scripts are made of ----
 const away=(g,x=g.r.x,y=g.r.y)=>Math.hypot(x-g.f.x,y-g.f.y)
 const angle=(g,lead=0)=>Math.atan2(g.r.y+g.vy*lead-g.f.y,g.r.x+g.vx*lead-g.f.x)
 const look=g=>{g.face=g.r.x<g.f.x?-1:1}
 const show=(g,row,frame)=>{g.row=row;g.frame=frame}
 function go(g,a,d){
  const o=getCampArena(g.r),h=o.r*ARENA_CLAMP_RATIO,x=g.f.x+Math.cos(a)*d,y=g.f.y+Math.sin(a)*d
  g.f.x=Math.max(o.x-h,Math.min(o.x+h,x));g.f.y=Math.max(o.y-h,Math.min(o.y+h,y))
  return Math.abs(g.f.x-x)+Math.abs(g.f.y-y)>.5   // true when the fence stopped him
 }
 function inYard(g,x,y,pad=0){const o=getCampArena(g.r),h=o.r*ARENA_CLAMP_RATIO-pad;return {x:Math.max(o.x-h,Math.min(o.x+h,x)),y:Math.max(o.y-h,Math.min(o.y+h,y))}}
 function*wait(time,each){let t=0;while(t<time){const dt=yield;t+=dt;each?.(Math.min(1,t/time),dt)}}
 function hit(g,power,near){
  if(!near)return false
  const r=g.r,hp=r.hp;g.hurt(power)
  if(r.hp<hp){g.stop=.07;return true}
  return false
 }
 const shake=(g,s=4)=>{if(g.r.mobFX){g.r.mobFX.shake=.13;g.r.mobFX.strength=s}else if(g.r.cam)g.jolt=s}
 // The warning: he turns with Wukong for a moment, then the direction is locked.
 function*warn(g,label,row,frame,time,lock=.12,lead=0,last=true){
  g.label={label};show(g,row,frame)
  yield*wait(time,(q)=>{
   if(time*(1-q)>lock){g.a=angle(g,lead);look(g)}
   g.soon=last&&time*(1-q)<PERFECT_WINDOW;g.dx=-5*q+(time*(1-q)<.13?Math.sin(q*90)*1.6:0)
  })
 }
 // The first half of a longer warning: no blow follows it yet, so a dodge here is too early.
 const windup=(g,label,row,frame,time,lock,lead)=>warn(g,label,row,frame,time,lock,lead,false)
 const strike=g=>{g.label=null;g.dx=0;g.soon=false}
 function*rest(g,row,frame,time,open=false){show(g,row,frame);g.soon=false;g.label=null;g.dx=0;g.open=open;yield*wait(time);g.open=false}
 function*march(g,row,time,until,speed=g.k.speed[g.f.phase2?1:0]){
  yield*wait(time,(q,dt)=>{
   look(g);if(away(g)>until){go(g,angle(g),speed*dt);g.walk+=dt*speed/22}
   show(g,row,Math.floor(g.walk)%4)
  })
 }
 const tired=(g,text)=>{g.r.callout={text,col:'#8dffd6',t:1.1,x:g.f.x,y:g.f.y-80}}
 const ice=(g,x,y,delay,size=SPIKES.size,power=SPIKES.power)=>{const p=inYard(g,x,y,8);g.spikes.push({x:p.x,y:p.y,t:-delay,size,power,hit:false,turn:g.spikes.length})}

 // ---- The Iron Yak ----
 function*yakSlam(g,quick=1){
  yield*windup(g,'Slam',1,0,SLAM.warn[0]*quick);yield*warn(g,'Slam',1,1,SLAM.warn[1],.16)
  strike(g);show(g,1,2);go(g,g.a,16);shake(g,6)
  const x=g.f.x+Math.cos(g.a)*SLAM.reach,y=g.f.y+Math.sin(g.a)*SLAM.reach
  hit(g,SLAM.power,Math.hypot(g.r.x-x,g.r.y-y)<SLAM.size)
  if(g.f.phase2)for(let i=0;i<10;i++){const a=g.a+i*Math.PI/5;ice(g,x+Math.cos(a)*84,y+Math.sin(a)*70,.3+i%2*.12)}
  yield*wait(.2);yield*rest(g,1,3,.5)
 }
 // A crack of ice runs through the snow at Wukong. Side-step it.
 function*yakQuake(g){
  yield*windup(g,'Ice quake',1,0,.34,0,.2);yield*warn(g,'Ice quake',1,1,.34,.14,.25)
  strike(g);show(g,1,2);shake(g,6)
  for(const turn of g.f.phase2?[0,-.42,.42]:[0])for(let i=0;i<9;i++)ice(g,g.f.x+Math.cos(g.a+turn)*(76+i*46),g.f.y+Math.sin(g.a+turn)*(76+i*46),.2+i*.07,31,1.15)
  yield*wait(.25);yield*rest(g,1,3,.55)
 }
 function*yakSweep(g,again=true){
  yield*windup(g,'Sweep',2,0,SWEEP.warn[0]);yield*warn(g,'Sweep',2,1,SWEEP.warn[1])
  strike(g);show(g,2,2);let landed=false
  yield*wait(.16,(q,dt)=>{go(g,g.a,SWEEP.step/.16*dt);const d=away(g);if(!landed&&d<SWEEP.size&&(d<34||Math.cos(angle(g)-g.a)>-.15))landed=hit(g,SWEEP.power,true)})
  if(again&&Math.random()<(g.f.phase2?.8:.5)){show(g,2,3);yield*wait(.16);yield*(Math.random()<.5?yakSlam(g,.55):yakSweep(g,false));return}
  yield*rest(g,2,3,.42)
 }
 // He runs until the fence stops him. Let him hit it: after the last run he is dizzy.
 function*yakCharge(g){
  const runs=CHARGE.runs[Math.random()*CHARGE.runs.length|0]
  for(let n=0;n<runs;n++){
   yield*warn(g,'Charge',4,0,n?CHARGE.again:CHARGE.warn,.1,.15);strike(g)
   let t=0,landed=false,wall=false
   while(!wall&&t<1.5){const dt=yield;t+=dt;wall=go(g,g.a,CHARGE.speed*dt);g.soon=!landed&&away(g)<CHARGE.size+CHARGE.speed*PERFECT_WINDOW;show(g,4,Math.floor(t*9)%2+1);if(t%.09<dt)g.puffs.push({x:g.f.x,y:g.f.y+FEET,t:0,size:30});if(!landed&&away(g)<CHARGE.size)landed=hit(g,CHARGE.power,true)}
   shake(g,wall?8:3);yield*rest(g,4,3,.24)
  }
  tired(g,'DIZZY!');yield*rest(g,5,3,CHARGE.dizzy,true)
 }
 function*yakSpin(g){
  yield*warn(g,'Hammer spin',5,0,SPIN.warn);strike(g)
  let a=angle(g),last=-1
  yield*wait(SPIN.time,(q,dt)=>{
   const turn=Math.atan2(Math.sin(angle(g)-a),Math.cos(angle(g)-a));a+=Math.max(-2.7*dt,Math.min(2.7*dt,turn))
   go(g,a,(SPIN.speed[0]+(SPIN.speed[1]-SPIN.speed[0])*q)*dt);g.walk+=dt*11;show(g,5,Math.floor(g.walk)%2+1);g.face=Math.floor(g.walk/2)%2?1:-1
   const s=Math.floor(q*9);if(s!==last){last=s;g.puffs.push({x:g.f.x,y:g.f.y+FEET,t:0,size:52})}
   g.soon=away(g)<SPIN.size+45;hit(g,SPIN.power,away(g)<SPIN.size)
  })
  look(g);tired(g,'DIZZY!');yield*rest(g,5,3,SPIN.dizzy,true)
 }
 // ---- The Snow Leopard ----
 function*leoSlash(g,times=g.f.phase2?3:2){
  for(let n=0;n<times;n++){
   yield*warn(g,'Twin knives',1,n?1:0,n?SLASH.again:SLASH.warn,.08);strike(g)
   show(g,1,2);let landed=false
   yield*wait(.13,(q,dt)=>{if(away(g)>34)go(g,g.a,SLASH.lunge/.13*dt);if(!landed&&q>.3&&away(g)<SLASH.size&&(away(g)<30||Math.cos(angle(g)-g.a)>.1))landed=hit(g,SLASH.power,true)})
  }
  yield*rest(g,1,3,.44)
 }
 function*leoPounce(g,again=true){
  yield*warn(g,'Pounce',2,0,POUNCE.warn,.1,POUNCE.lead);strike(g)
  const to=inYard(g,g.r.x+g.vx*POUNCE.lead,g.r.y+g.vy*POUNCE.lead),x=g.f.x,y=g.f.y
  show(g,2,1);g.face=to.x<x?-1:1
  yield*wait(POUNCE.air,q=>{g.f.x=x+(to.x-x)*q;g.f.y=y+(to.y-y)*q;g.up=Math.sin(q*Math.PI)*58;g.soon=(1-q)*POUNCE.air<PERFECT_WINDOW})
  g.up=0;show(g,2,2);shake(g,3);hit(g,POUNCE.power,away(g)<POUNCE.size);g.soon=false;yield*wait(.2)
  if(again&&Math.random()<(g.f.phase2?.65:.4)){yield*(Math.random()<.5?leoPounce(g,false):leoSlash(g));return}
  yield*rest(g,2,3,.45)
 }
 // She runs rings round Wukong, then cuts in.
 function*leoStalk(g){
  const way=Math.random()<.5?1:-1,row=g.f.phase2?3:0;let a=Math.atan2(g.f.y-g.r.y,g.f.x-g.r.x)
  yield*wait(.7+Math.random()*.6,(q,dt)=>{
   a+=way*2.1*dt;const to=inYard(g,g.r.x+Math.cos(a)*150,g.r.y+Math.sin(a)*140),d=Math.hypot(to.x-g.f.x,to.y-g.f.y),b=Math.atan2(to.y-g.f.y,to.x-g.f.x)
   go(g,b,Math.min(d,300*dt));g.face=Math.cos(b)<0?-1:1;g.walk+=dt*12;show(g,row,Math.floor(g.walk)%4)
  })
  yield*(Math.random()<.5?leoPounce(g):leoSlash(g))
 }
 function*leoCross(g,runs=CROSS.runs,label=true){
  for(let n=0;n<runs;n++){
   yield*warn(g,'Frost cross',4,0,n?CROSS.again:label?CROSS.warn:VANISH.warn,.09,.08);strike(g)
   let landed=false;g.face=Math.cos(g.a)<0?-1:1;show(g,4,1);g.soon=true
   g.trail={x:g.f.x,y:g.f.y,t:0}
   yield*wait(CROSS.time,(q,dt)=>{go(g,g.a,CROSS.dash/CROSS.time*dt);if(q>.55)show(g,4,2);if(!landed&&away(g)<CROSS.size+8)landed=hit(g,CROSS.power,true)})
   g.soon=false;yield*wait(.1)
  }
  yield*rest(g,4,3,.55)
 }
 // Gone in the snow. Only her footprints give her away, then she cuts in from behind.
 function*leoVanish(g){
  g.label=null;flurry(g,g.f.x,g.f.y);show(g,4,0)
  yield*wait(VANISH.fade,q=>{g.alpha=1-q})
  const time=VANISH.gone[0]+Math.random()*(VANISH.gone[1]-VANISH.gone[0]),way=Math.random()<.5?1:-1
  let a=Math.atan2(g.f.y-g.r.y,g.f.x-g.r.x),step=0,side=1
  yield*wait(time,(q,dt)=>{
   a+=way*3.1*dt;const to=inYard(g,g.r.x+Math.cos(a)*VANISH.circle,g.r.y+Math.sin(a)*VANISH.circle*.9),x=g.f.x,y=g.f.y
   const d=Math.hypot(to.x-x,to.y-y),b=Math.atan2(to.y-y,to.x-x);go(g,b,Math.min(d,430*dt));step+=Math.hypot(g.f.x-x,g.f.y-y)
   if(step>20){step=0;side=-side;g.prints.push({x:g.f.x-Math.sin(b)*5*side,y:g.f.y+FEET+Math.cos(b)*3*side,a:b,t:0})}
  })
  // She strikes from where the prints stop.
  flurry(g,g.f.x,g.f.y);look(g);show(g,4,0);g.alpha=1
  yield*leoCross(g,1+(Math.random()*2|0),false)
 }
 function*leoKnives(g){
  for(let n=0;n<2;n++){
   if(!n)yield*warn(g,'Ice knives',5,0,KNIVES.warn*.6)
   yield*warn(g,'Ice knives',5,1,KNIVES.warn*(n?.6:.4),.08,.2);strike(g);show(g,5,2)
   const c=KNIVES.count-n
   for(let i=0;i<c;i++)g.shots.push({kind:'knife',x:g.f.x+Math.cos(g.a)*26,y:g.f.y+Math.sin(g.a)*26,a:g.a+(i-(c-1)/2)*KNIVES.spread,v:KNIVES.speed,size:17,power:KNIVES.power,t:0,life:2})
   yield*wait(.2)
  }
  if(Math.random()<.5){yield*leoPounce(g,false);return}
  yield*rest(g,5,3,.42)
 }
 // ---- The Cage Keeper ----
 function*owlBlast(g,quick=1){
  yield*windup(g,'Frost lantern',2,0,BLAST.warn[0]*quick);yield*warn(g,'Frost lantern',2,1,BLAST.warn[1]*quick,.12);strike(g)
  show(g,2,2);let landed=false;g.breath=0
  yield*wait(BLAST.time,q=>{g.breath=q;g.soon=!landed&&q<.7;const d=away(g);if(!landed&&d<BLAST.size*Math.min(1,q*4)&&(d<26||Math.cos(angle(g)-g.a)>Math.cos(BLAST.arc))&&hit(g,BLAST.power,true)){landed=true;g.r.bound=Math.max(g.r.bound||0,BLAST.slow)}})
  g.breath=null;yield*rest(g,2,3,.45)
 }
 function*owlWhirl(g){
  yield*warn(g,'Chain whirl',1,1,WHIRL.warn);strike(g)
  for(let n=0;n<2;n++){show(g,1,n?3:1);g.whirl=0;let landed=false;yield*wait(.26,q=>{g.whirl=q;g.soon=!landed&&(!n||q<.5);if(!landed&&q>.2&&away(g)<WHIRL.size)landed=hit(g,WHIRL.power,true)});g.whirl=null}
  yield*rest(g,1,3,.36)
 }
 // The hook drags Wukong in, straight into the lantern. Miss, and he has to haul it home.
 function*owlHook(g,times=g.f.phase2?2:1){
  for(let n=0;n<times;n++){
   if(!n)yield*windup(g,'Chain hook',1,0,HOOK.warn[0])
   yield*warn(g,'Chain hook',1,1,HOOK.warn[1]*(n?.7:1),.1,HOOK.lead);strike(g);show(g,1,2)
   const h=g.hook={x:g.f.x,y:g.f.y,far:0,back:false,got:false}
   while(!h.back){
    const dt=yield,d=HOOK.speed*dt;h.x+=Math.cos(g.a)*d;h.y+=Math.sin(g.a)*d;h.far+=d;g.soon=Math.hypot(h.x-g.r.x,h.y-g.r.y)<HOOK.size+HOOK.speed*PERFECT_WINDOW
    if(Math.hypot(h.x-g.r.x,h.y-g.r.y)<HOOK.size)h.got=h.back=hit(g,HOOK.power,true)||h.back
    if(h.far>HOOK.reach)h.back=true
   }
   show(g,1,3);g.soon=false
   if(h.got){
    const r=g.r,x=r.x,y=r.y,a=Math.atan2(y-g.f.y,x-g.f.x),d=Math.min(away(g),58)
    yield*wait(HOOK.pull,q=>{r.x=x+(g.f.x+Math.cos(a)*d-x)*q;r.y=y+(g.f.y+Math.sin(a)*d-y)*q;h.x=r.x;h.y=r.y})
    g.hook=null;yield*owlBlast(g,.85);return
   }
   const x=h.x,y=h.y;yield*wait(.3,q=>{h.x=x+(g.f.x-x)*q;h.y=y+(g.f.y-y)*q});g.hook=null
  }
  yield*rest(g,1,3,.45)
 }
 function*owlWisps(g){
  yield*windup(g,'Frost wisps',2,0,.3);yield*warn(g,'Frost wisps',2,1,.36);strike(g)
  for(let i=0;i<WISPS.count+(g.f.phase2?1:0);i++)g.shots.push({kind:'wisp',x:g.f.x+g.face*30,y:g.f.y-20,a:g.a+(i-1)*.9,v:WISPS.speed,size:18,power:WISPS.power,t:0,life:WISPS.life+i*.3,turn:WISPS.turn})
  yield*rest(g,2,3,.4)
 }
 // Up out of sight. His shadow follows Wukong, stops, and he drops on it.
 function*owlDive(g){
  yield*warn(g,'Talon dive',4,0,DIVE.warn);strike(g);g.safe=true
  for(let n=0;n<DIVE.times;n++){
   show(g,4,1);yield*wait(.2,q=>{g.up=q*240;g.alpha=1-q})
   const s=g.shade={x:g.f.x,y:g.f.y,k:0},hang=DIVE.hang[n]
   yield*wait(hang+.2,(q,dt)=>{
    const left=(hang+.2)*(1-q);s.k=q;g.soon=left<PERFECT_WINDOW
    if(left>.2){const k=1-Math.exp(-dt*9),to=inYard(g,g.r.x+g.vx*.12,g.r.y+g.vy*.12);s.x+=(to.x-s.x)*k;s.y+=(to.y-s.y)*k}
    g.f.x=s.x;g.f.y=s.y
   })
   look(g);yield*wait(DIVE.drop,q=>{g.alpha=1;g.up=(1-q)*240})
   g.up=0;g.shade=null;show(g,4,2);shake(g,7);hit(g,DIVE.power,away(g)<DIVE.size);g.soon=false
   g.safe=false;yield*wait(.24);g.safe=n<DIVE.times-1
  }
  g.safe=false;tired(g,'WINDED!');yield*rest(g,4,3,DIVE.tired,true)
 }
 function*owlSpikes(g){
  yield*windup(g,'Ice spikes',5,0,.34);yield*warn(g,'Ice spikes',5,1,.38);strike(g);show(g,5,2);shake(g,5)
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.4;ice(g,g.f.x+Math.cos(a)*74,g.f.y+Math.sin(a)*64,.34)}
  for(let i=0;i<SPIKES.count;i++){ice(g,g.r.x+g.vx*(i%2?.45:0),g.r.y+g.vy*(i%2?.45:0),SPIKES.warn);if(i%3===2){const a=Math.random()*6;for(let j=0;j<3;j++)ice(g,g.r.x+Math.cos(a+j*2.1)*62,g.r.y+Math.sin(a+j*2.1)*56,SPIKES.warn+.1)}yield*wait(SPIKES.gap)}
  tired(g,'WINDED!');yield*rest(g,5,3,SPIKES.tired,true)
 }
 // ===== WHAT THEY CHOOSE: [move, weight] when Wukong is close, and when he is further away =====
 const PLANS={
  yak:[{close:[[yakSweep,50],[yakSlam,50]],far:[[yakQuake,60],['march',40]]},
       {close:[[yakSpin,30],[yakSweep,30],[yakSlam,20],[yakCharge,20]],far:[[yakCharge,45],[yakQuake,30],[yakSpin,25]]}],
  leopard:[{close:[[leoSlash,50],[leoStalk,30],[leoPounce,20]],far:[[leoPounce,50],[leoStalk,50]]},
       {close:[[leoVanish,35],[leoSlash,25],[leoCross,25],[leoKnives,15]],far:[[leoKnives,35],[leoVanish,35],[leoCross,30]]}],
  owl:[{close:[[owlWhirl,40],[owlBlast,40],[owlHook,20]],far:[[owlHook,45],[owlWisps,35],['march',20]]},
       {close:[[owlDive,35],[owlSpikes,30],[owlWhirl,15],[owlBlast,20]],far:[[owlDive,35],[owlHook,30],[owlSpikes,20],[owlWisps,15]]}]
 }
 const CLOSE={yak:118,leopard:110,owl:112}
 function choose(g){
  const list=PLANS[g.f.guard][g.f.phase2?1:0][away(g)<CLOSE[g.f.guard]?'close':'far'].filter(([m])=>m!==g.last)
  let k=Math.random()*list.reduce((s,[,w])=>s+w,0)
  for(const [m,w] of list)if((k-=w)<0)return g.last=m
  return g.last=list[0][0]
 }
 function*brain(g){
  yield*wait(.7,()=>{look(g);show(g,g.f.phase2?3:0,0)})
  while(true){
   const p=g.f.phase2?1:0,m=choose(g),row=p?3:0
   if(m==='march')yield*march(g,row,1.1,CLOSE[g.f.guard]*.7)
   else yield*m(g)
   settle(g)
   // Between moves he closes in on Wukong instead of standing still.
   yield*march(g,row,g.k.pause[p],CLOSE[g.f.guard]*.72)
  }
 }
 function*roar(g){
  Object.assign(g,{label:{label:'Roar'},safe:true});look(g)
  show(g,6,0);yield*wait(.25);show(g,6,1);let done=false
  yield*wait(ROAR-.25,q=>{
   g.dx=Math.sin(q*90)*2
   if(!done&&q>.45){
    done=true;shake(g,8);flurry(g,g.f.x,g.f.y);const r=g.r,d=away(g)||1
    if(d<ROAR_REACH&&!r.stone){const p=inYard(g,r.x+(r.x-g.f.x)/d*ROAR_PUSH,r.y+(r.y-g.f.y)/d*ROAR_PUSH);r.x=p.x;r.y=p.y}
   }
  })
  settle(g)
 }
 function settle(g){Object.assign(g,{label:null,soon:false,open:false,safe:false,dx:0,up:0,alpha:1,hook:null,shade:null,breath:null,whirl:null,trail:null})}
 function flurry(g,x,y){for(let i=0;i<12;i++){const a=i*2.4;g.puffs.push({x:x+Math.cos(a)*(8+i*2.4),y:y+22-i*6,t:-i*.012,size:46+i%4*10,vx:Math.cos(a)*36,vy:Math.sin(a)*20-14})}}

 function tick(f,r,dt,hurt){
  const g=mind(f,r);g.r=r;g.hurt=hurt
  if(g.stop>0){g.stop-=dt;return}
  if(dt>0&&g.sx!=null){const vx=(r.x-g.sx)/dt,vy=(r.y-g.sy)/dt;if(Math.hypot(vx,vy)<280){g.vx=g.vx*.85+vx*.15;g.vy=g.vy*.85+vy*.15}}
  g.sx=r.x;g.sy=r.y
  if(!f.phase2&&f.hp<=f.max*RAGE_AT&&!g.up&&!g.hook){
   f.phase2=true;settle(g);g.last='';g.script=(function*(){yield*roar(g);yield*brain(g)})();g.script.next()
   r.message=g.k.name+' · Phase 2!';r.notice=(r.time||0)+2.6
  }
  if(!g.script){g.script=brain(g);g.script.next()}
  g.script.next(dt)
 }
 // Things already thrown keep moving even while he is stunned or held.
 function flight(r,dt,hurt){
  for(const f of r.foes){
   const g=f.gv;if(!g)continue
   if((g.alpha<1||g.up||g.shade)&&(f.trap>0||f.stunned>0||r.buff?.[2]>0)){settle(g);g.script=null}
   for(const p of g.puffs)p.t+=dt;g.puffs=g.puffs.filter(p=>p.t<.6)
   for(const p of g.prints)p.t+=dt;g.prints=g.prints.filter(p=>p.t<2.4)
   if(g.trail&&(g.trail.t+=dt)>.4)g.trail=null
   const o=getCampArena(r),edge=o.r-6,dec=r.qiDecoy&&!r.qiDecoy.shatter?r.qiDecoy:null
   for(const s of g.shots){
    s.t+=dt
    if(s.turn){const a=Math.atan2(r.y-s.y,r.x-s.x),d=Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a));s.a+=Math.max(-s.turn*dt,Math.min(s.turn*dt,d))}
    s.x+=Math.cos(s.a)*s.v*dt;s.y+=Math.sin(s.a)*s.v*dt
    const wall=r.qiPillar&&!r.qiPillar.shatter&&dist(s,r.qiPillar)<(r.qiPillar.r||32)+10
    if(wall||s.t>s.life||Math.abs(s.x-o.x)>edge||Math.abs(s.y-o.y)>edge){s.gone=true;s.stuck=s.kind==='knife'&&!wall}
    else if(dec&&dist(s,dec)<s.size+8){dec.hp=Math.max(0,dec.hp-1);s.gone=true}
    else if(dist(s,r)<s.size+6&&!r.stone&&!(r.inv>0)&&!(r.dodge&&!r.dodge.tired)){hurt(s.power);s.gone=true;if(s.kind==='wisp')r.bound=Math.max(r.bound||0,.8)}
   }
   // A knife that misses sticks in the snow. Anything that strikes breaks into splinters.
   for(const s of g.shots)if(s.gone)g.puffs.push({x:s.x,y:s.y+(s.stuck?24:0),t:0,ice:s.stuck?6:7})
   g.shots=g.shots.filter(s=>!s.gone)
   for(const s of g.spikes){
    s.t+=dt
    if(s.t>=0&&s.t<.2&&!s.hit&&Math.hypot(s.x-r.x,(s.y-r.y)*1.15)<s.size){s.hit=true;hurt(s.power)}
   }
   g.spikes=g.spikes.filter(s=>s.t<.75)
  }
 }
 // ---- Defeat: the battle ends once he lies in the snow. ----
 function fall(f,r){
  const g=mind(f,r);settle(g);g.script=null;g.shots=[];g.spikes=[];g.prints=[];g.down=0;g.face=r.x<f.x?-1:1
  f.trap=f.stunned=0;f.venom=null;r.fallen=f;shake(g,6)
 }
 function falling(r,dt){
  const f=r.fallen,g=f?.gv;if(!g)return false
  f.flash=0;g.down+=dt
  if(r.pop)r.pop.life-=dt
  r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));r.hurt=Math.max(0,(r.hurt||0)-dt)
  if(g.down>.2){r.punch=null;r.pending=false;r.walk=0}
  for(const p of g.puffs)p.t+=dt;g.puffs=g.puffs.filter(p=>p.t<.6)
  if(g.down<DEFEAT[0]+DEFEAT[1]+DEFEAT[2])return true
  r.fallen=null;return false
 }
 const taken=f=>{const g=f.gv;return !g?1:g.safe||g.alpha<.1?0:g.open?OPEN:1}
 const seen=f=>f.gv?f.gv.alpha:1
 const imminent=f=>{const g=f.gv,r=g?.r;return !!g&&(g.soon||g.shots.some(s=>dist(s,r)<s.size+6+s.v*PERFECT_WINDOW)||g.spikes.some(s=>s.t>-PERFECT_WINDOW&&s.t<.1&&Math.hypot(s.x-r.x,s.y-r.y)<s.size+20))}
 function pose(f,r,P){
  const g=f.gv,t=r.fxTime||0
  P.file='guard-'+f.guard;P.lean=P.dx=0;P.up=0;P.alpha=1;P.still=true;P.flash=f.flash>.04||f.anim?.flash?1:0
  if(!g||r.travel){P.row=f.phase2?3:0;P.frame=f.moving>.25?Math.floor((f.gait||0)*.6)%4:0;P.face=f.heading||Math.sign(r.x-f.x)||1;P.still=false;return}
  P.face=g.face
  if(g.down!=null){
   const q=g.down;P.row=6;P.frame=q<DEFEAT[0]?0:q<DEFEAT[0]+DEFEAT[1]?2:3;P.dx=-14*Math.min(1,q/.2);P.flash=q<.09?1:0
   P.alpha=Math.min(1,Math.max(0,(DEFEAT[0]+DEFEAT[1]+DEFEAT[2]-q)/.45));return
  }
  P.row=g.row;P.frame=g.frame;P.dx=g.dx;P.up=g.up;P.alpha=g.alpha
  if(!g.label&&!g.soon&&!g.open&&(g.row===0||g.row===3))P.still=false
  if((f.trap>0||f.stunned>0)&&!g.up){P.row=6;P.frame=0}
 }
 // ---- Effects. No marked danger areas: the warning is his body, and flat shadows for what comes from above or below. ----
 // art/guard-ice.webp: 4 x 3 cells of 288. Spikes: tips, half, full, broken. Then knife, spinning, stuck, splinters. Then two flames, hook, chain.
 function icy(g,i,x,y,k,ay=144){if(iceArt.complete&&iceArt.naturalWidth)g.drawImage(iceArt,i%4*288,(i>>2)*288,288,288,x-144*k,y-ay*k,288*k,288*k)}
 function crystal(g,s){
  const k=s.size/ICE.spike,old=g.globalAlpha
  if(s.t>.5)g.globalAlpha=old*Math.max(0,1-(s.t-.58)/.17)
  icy(g,s.t<0?0:s.t<.05?1:s.t<.5?2:3,s.x,s.y+22,k,250);g.globalAlpha=old
 }
 const flat=(g,x,y,w,a)=>{g.fillStyle='rgba(20,34,52,'+a+')';g.beginPath();g.ellipse(x,y,w,w*.36,0,0,7);g.fill()}
 function ground(g,r){
  for(const f of [...(r.foes||[]),r.fallen]){
   const b=f?.gv;if(!b||r.travel)continue
   for(const p of b.prints){
    g.save();g.globalAlpha=Math.min(1,(2.4-p.t)/.8);g.translate(p.x,p.y);g.rotate(p.a)
    g.fillStyle='#4f6f8c';g.beginPath();g.ellipse(0,0,5.4,4.2,0,0,7);for(const [x,y] of [[6,-4.4],[8,-1.5],[8,1.7],[6,4.6]]){g.moveTo(x+1.9,y);g.arc(x,y,1.9,0,7)}g.fill();g.restore()
   }
   if(b.shade)flat(g,b.shade.x,b.shade.y+22,20+38*b.shade.k,.16+.42*b.shade.k)
   for(const s of b.spikes)if(s.t<0){
    // The snow darkens and cracks where ice is about to break through.
    const q=Math.max(0,1+s.t/.5);if(!q)continue
    flat(g,s.x,s.y+20,s.size*(.4+.5*q),.1+.3*q);g.strokeStyle='rgba(120,205,235,'+q*.9+')';g.lineWidth=1.5;g.beginPath()
    for(let i=0;i<5;i++){const a=i*1.26+s.turn,d=s.size*.8*q;g.moveTo(s.x,s.y+20);g.lineTo(s.x+Math.cos(a+.2)*d*.5,s.y+20+Math.sin(a+.2)*d*.2);g.lineTo(s.x+Math.cos(a)*d,s.y+20+Math.sin(a)*d*.36)}g.stroke()
   }
   for(const s of b.shots)flat(g,s.x,s.y+24,s.kind==='wisp'?11:9,.3)
   for(const s of b.spikes)if(s.t>-.12&&(s.t<0||s.y<r.y))crystal(g,s)
  }
 }
 function chain(g,x,y,u,v){
  if(!iceArt.naturalWidth)return
  const d=Math.hypot(u-x,v-y),k=ICE.chain,link=58*k,end=Math.max(0,d-70*ICE.hook);g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x))
  for(let i=0;i<end;i+=link){const w=Math.min(1,(end-i)/link);g.drawImage(iceArt,922,680,58*w,72,i,Math.sin(i*.05)*2.5-34*k,link*w+.4,72*k)}
  icy(g,10,d,0,ICE.hook);g.restore()
 }
 let soft=null
 function snow(g,x,y,size,a){
  if(!soft?.width){soft=SeaMemory.canvas();soft.width=soft.height=64;const s=soft.getContext('2d'),l=s.createRadialGradient(32,32,2,32,32,32);l.addColorStop(0,'#fbfeffdd');l.addColorStop(.55,'#e2f0f977');l.addColorStop(1,'#d5e8f400');s.fillStyle=l;s.fillRect(0,0,64,64)}
  const old=g.globalAlpha;g.globalAlpha=old*Math.max(0,Math.min(1,a));g.drawImage(soft,x-size/2,y-size/2,size,size);g.globalAlpha=old
 }
 function air(g,r){
  for(const f of [...(r.foes||[]),r.fallen]){
   const b=f?.gv;if(!b||r.travel)continue
   for(const p of b.puffs)if(p.t>=0){const q=p.t/.6;if(p.ice){const old=g.globalAlpha;g.globalAlpha=old*Math.min(1,(1-q)*2.5);icy(g,p.ice,p.x,p.y,p.ice===7?ICE.burst*(.6+q*.7):ICE.knife,p.ice===6?250:144);g.globalAlpha=old;continue}snow(g,p.x+(p.vx||0)*p.t,p.y+(p.vy||-20)*p.t,p.size*(.7+q*.7),1-q)}
   for(const s of b.spikes)if(s.t>=0&&s.y>=r.y)crystal(g,s)
   if(b.hook)chain(g,f.x+b.face*20,f.y-14,b.hook.x,b.hook.y)
   if(b.whirl!=null){
    const a=b.whirl*Math.PI*2+(b.face<0?Math.PI:0);chain(g,f.x,f.y-22,f.x+Math.cos(a)*86,f.y-12+Math.sin(a)*50)
    g.save();g.strokeStyle='#dff4ff88';g.lineWidth=5;g.lineCap='round';g.beginPath();g.ellipse(f.x,f.y-14,88,52,0,a-1.5,a-.1);g.stroke();g.restore()
   }
   if(b.breath!=null){
    // Frost pours out of the lantern along the locked direction.
    const reach=BLAST.size*Math.min(1,b.breath*4),t=r.fxTime||0
    for(let i=0;i<22;i++){const u=((i*.618+t*2.6)%1),a=b.a+(((i*37)%21)/10-1)*BLAST.arc*.85;snow(g,f.x+b.face*22+Math.cos(a)*(20+reach*u),f.y-6+Math.sin(a)*(20+reach*u),18+u*48,(1-u*.75)*(b.breath>.8?(1-b.breath)*5:1))}
   }
   if(b.trail){
    const q=1-b.trail.t/.4;g.save();g.lineCap='round';g.globalAlpha=q*.8;g.strokeStyle='#e9fbff';g.lineWidth=7*q;g.beginPath();g.moveTo(b.trail.x,b.trail.y-10);g.lineTo(f.x,f.y-10);g.stroke();g.strokeStyle='#76cdea';g.lineWidth=3*q;g.beginPath();g.moveTo(b.trail.x,b.trail.y);g.lineTo(f.x,f.y);g.stroke();g.restore()
   }
   for(const s of b.shots){
    g.save();g.translate(s.x,s.y)
    g.rotate(s.a);if(Math.cos(s.a)<0)g.scale(1,-1)
    if(s.kind==='knife')icy(g,4,0,0,ICE.knife)
    else icy(g,8+Math.floor(s.t*8)%2,-10,0,ICE.flame*(1+Math.sin(s.t*9)*.06))
    g.restore()
   }
  }
 }
 // The game already asks HavocBoss about bosses in a dozen places. Guards answer through the same door.
 const was={...HavocBoss},guard=f=>!!f?.guard
 for(const [name,own] of Object.entries({tick,taken,seen,imminent,pose,fall}))HavocBoss[name]=function(f){return guard(f)?own.apply(null,arguments):was[name].apply(HavocBoss,arguments)}
 HavocBoss.tell=f=>guard(f)?f.gv?.label||null:was.tell(f)
 HavocBoss.flight=(r,dt,hurt)=>{was.flight(r,dt,hurt);flight(r,dt,hurt)}
 HavocBoss.falling=(r,dt)=>guard(r.fallen)?falling(r,dt):was.falling(r,dt)
 HavocBoss.ground=(g,r)=>{was.ground(g,r);ground(g,r)}
 HavocBoss.air=(g,r)=>{was.air(g,r);air(g,r)}
 // Shared with the Frost Wolf King (wolf-fight.js).
 const kit={away,angle,look,show,wait,hit,shake,warn,windup,strike,rest,tired,settle,flurry,snow,flat,crystal,load:()=>{if(!iceArt.src)iceArt.src='art/guard-ice.webp'}}
 return {kit,KINDS,PLANS,foe,prepare,ready,tick,mind,moves:{yakSlam,yakQuake,yakSweep,yakCharge,yakSpin,leoSlash,leoPounce,leoStalk,leoCross,leoVanish,leoKnives,owlBlast,owlWhirl,owlHook,owlWisps,owlDive,owlSpikes}}
})()
window.SnowGuards=SnowGuards
