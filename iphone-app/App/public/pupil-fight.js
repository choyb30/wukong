// Quest 6: the fight with Subhuti's top pupil in the ring of the training yard. Bare hands, no weapons, nobody dies.
// Every move is a small script (function*), as in snow-guards.js, which lends its tools (SnowGuards.kit).
// The quest around it is in lingtai-quests.js. Art: art/lingtai-pupil.webp (4 x 3), cut by tools/cut-lingtai.py.
const PupilFight=(()=>{
 // ===== TOP PUPIL TUNING (seconds, game units, damage multipliers) =====
 const PUPIL={hp:300,tall:80,speed:[135,165],pause:[.6,.35]},HITS=44   // he takes at least this many plain hits
 const SECOND=.5                                                       // health left when he stops holding back
 const PALM={warn:[.46,.26],lunge:52,time:.12,size:76,power:.75,times:[2,4]}
 const KICK={warn:.6,again:.4,air:.4,high:52,size:52,far:260,lead:.25,power:.95,open:1.3}   // open: he lands badly and can be hit hard
 const SWEEP={warn:.5,size:98,power:.95}
 const PUSH={warn:[.42,.28],reach:200,half:.42,time:.34,power:.75,shove:70}   // a wind from both palms, only in the second half
 const OPEN=1.5                                                        // damage he takes while off balance
 const PARRY={hits:4,rest:2.6,warn:.4}                                 // this many blows in a row while he is not striking, and he sweeps your legs
 const DEFEAT=[.5,.9]                                                  // knocked back, then on one knee
 const FEET=30
 // ======================================================================
 const K=SnowGuards.kit,{away,angle,look,wait,hit,shake,warn,windup,strike,rest,tired,settle,snow}=K
 MobAnim.FILES.lingPupil={src:'art/lingtai-pupil.webp',biome:'any',rows:3,anchorX:.5,anchorY:240/256}
 MobAnim.MOB_SHEETS.TopPupil={file:'lingPupil',body:236,tall:PUPIL.tall,boss:true}
 // Pictures on the sheet, [row, column]
 const STAND=[0,0],LOW=[0,1],STEP=[0,2],BACK=[0,3],HAND=[1,0],CROUCH=[1,1],FLY=[1,2],LEG=[1,3],HURT=[2,0],KNEEL=[2,1]
 const show=(g,p)=>K.show(g,p[0],p[1])
 const prepare=()=>MobAnim.load('lingPupil').ready
 const foe=(x,y)=>({region:0,slot:3,featured:false,kind:0,role:'punch',seed:0,boss:true,pupil:true,skin:'TopPupil',homeX:x,homeY:y,x,y,hp:PUPIL.hp,max:PUPIL.hp,plainHits:HITS,t:1,cycle:0})
 const mind=(f,r)=>f.gv||(f.gv={r,f,row:0,frame:0,face:r.x<f.x?-1:1,dx:0,up:0,alpha:1,walk:0,script:null,label:null,soon:false,open:false,safe:false,
  shots:[],spikes:[],prints:[],puffs:[],hook:null,shade:null,stop:0,last:null,vx:0,vy:0,stage:0,k:PUPIL})
 function within(g,x,y){const o=getCampArena(g.r),m=o.r*ARENA_CLAMP_RATIO,d=Math.hypot(x-o.x,y-o.y);return d>m?{x:o.x+(x-o.x)*m/d,y:o.y+(y-o.y)*m/d}:{x,y}}
 function go(g,a,d){const p=within(g,g.f.x+Math.cos(a)*d,g.f.y+Math.sin(a)*d);g.f.x=p.x;g.f.y=p.y}
 function*march(g,time,until){
  yield*wait(time,(q,dt)=>{
   look(g)
   if(away(g)>until){const v=PUPIL.speed[g.stage];go(g,angle(g),v*dt);g.walk+=dt*v/26;show(g,[STEP,LOW][Math.floor(g.walk)%2])}else show(g,STAND)
  })
 }
 const dust=(g,n=5)=>{for(let i=0;i<n;i++)g.puffs.push({x:g.f.x+(i-n/2)*13,y:g.f.y+FEET,t:-i*.01,size:28,vx:(i-n/2)*16,vy:-10})}
 const aim=(g,label,p,time,...more)=>warn(g,label,p[0],p[1],time,...more)

 // ---- His moves ----
 function*palms(g){
  for(let n=0;n<PALM.times[g.stage];n++){
   yield*aim(g,'Open palm',BACK,PALM.warn[n?1:0],.08);strike(g);show(g,HAND);let landed=false
   yield*wait(PALM.time,(q,dt)=>{if(away(g)>34)go(g,g.a,PALM.lunge/PALM.time*dt);if(!landed&&q>.3&&away(g)<PALM.size&&(away(g)<32||Math.cos(angle(g)-g.a)>.1))landed=hit(g,PALM.power,true)})
   yield*wait(.1)
  }
  yield*rest(g,...LOW,.5)
 }
 function*kick(g){
  for(let n=0;n<=g.stage;n++){
   yield*aim(g,'Flying kick',CROUCH,n?KICK.again:KICK.warn,.1,KICK.lead);strike(g)
   const to=within(g,g.r.x+g.vx*KICK.lead,g.r.y+g.vy*KICK.lead),x=g.f.x,y=g.f.y,d=Math.min(KICK.far,Math.hypot(to.x-x,to.y-y)),a=Math.atan2(to.y-y,to.x-x)
   show(g,FLY);if(Math.abs(Math.cos(a))>.1)g.face=Math.cos(a)<0?-1:1
   yield*wait(KICK.air,q=>{g.f.x=x+Math.cos(a)*d*q;g.f.y=y+Math.sin(a)*d*q;g.up=Math.sin(q*Math.PI)*KICK.high;g.soon=(1-q)*KICK.air<PERFECT_WINDOW})
   g.up=0;g.soon=false;show(g,CROUCH);dust(g);shake(g,3)
   if(hit(g,KICK.power,away(g)<KICK.size)){yield*rest(g,...LOW,.4);return}
   yield*wait(.14)
  }
  tired(g,'OFF BALANCE!');yield*rest(g,...CROUCH,KICK.open,true)
 }
 function*sweep(g,time=SWEEP.warn){
  yield*aim(g,'Low sweep',CROUCH,time,.06);strike(g);show(g,LEG);g.sweep=0;dust(g,7);let landed=false
  yield*wait(.24,q=>{g.sweep=q;if(!landed&&away(g)<SWEEP.size)landed=hit(g,SWEEP.power,true)})
  g.sweep=null;yield*rest(g,...LEG,.38)
 }
 function*push(g){
  yield*windup(g,'Wind palm',...BACK,PUSH.warn[0]);yield*aim(g,'Wind palm',BACK,PUSH.warn[1],.12);strike(g);show(g,HAND);g.gust=0;let landed=false
  yield*wait(PUSH.time,q=>{
   g.gust=q;const off=Math.abs(Math.atan2(Math.sin(angle(g)-g.a),Math.cos(angle(g)-g.a)))
   if(!landed&&away(g)<PUSH.reach*Math.min(1,q*2.4)&&off<PUSH.half&&hit(g,PUSH.power,true)){landed=true;const p=within(g,g.r.x+Math.cos(g.a)*PUSH.shove,g.r.y+Math.sin(g.a)*PUSH.shove);g.r.x=p.x;g.r.y=p.y}
  })
  g.gust=null;yield*rest(g,...HAND,.55)
 }
 // ===== WHAT HE CHOOSES: [move, weight] close to Wukong, and further away =====
 const PLANS=[{close:[[palms,52],[sweep,48]],far:[[kick,70],['march',30]]},{close:[[palms,40],[sweep,30],[push,30]],far:[[kick,55],[push,35],['march',10]]}]
 function choose(g){
  const list=PLANS[g.stage][away(g)<108?'close':'far'].filter(([m])=>m!==g.last);let k=Math.random()*list.reduce((s,[,w])=>s+w,0)
  for(const [m,w] of list)if((k-=w)<0)return g.last=m
  return g.last=list[0][0]
 }
 const clean=g=>{settle(g);g.sweep=g.gust=null}
 function*brain(g){
  yield*wait(.8,()=>{look(g);show(g,STAND)})
  while(true){const m=choose(g);if(m==='march')yield*march(g,1,74);else yield*m(g);clean(g);yield*march(g,PUPIL.pause[g.stage],72)}
 }
 function tick(f,r,dt,hurt){
  const g=mind(f,r);g.r=r;g.hurt=hurt
  if(g.stop>0){g.stop-=dt;return}
  if(dt>0&&g.sx!=null){const vx=(r.x-g.sx)/dt,vy=(r.y-g.sy)/dt;if(Math.hypot(vx,vy)<280){g.vx=g.vx*.85+vx*.15;g.vy=g.vy*.85+vy*.15}}
  g.sx=r.x;g.sy=r.y
  if(!g.stage&&f.hp<=f.max*SECOND&&!g.up){
   clean(g);g.stage=1;f.phase2=true;g.last=null;g.script=(function*(){g.safe=true;look(g);show(g,LOW);yield*wait(.7);clean(g);yield*push(g);clean(g);yield*brain(g)})();g.script.next()
   r.message='“Not bad for a stone. Now I will stop holding back.”';r.notice=(r.time||0)+2.6
  }
  // Mashing him is answered.
  const lost=(g.hp??f.hp)-f.hp;g.hp=f.hp;g.calm=Math.max(0,(g.calm||0)-dt);g.since=(g.since||0)+dt
  if(lost>0){g.blows=g.since<1?(g.blows||0)+1:1;g.since=0}
  if(g.label||g.open||g.up||g.safe)g.blows=0
  else if(g.blows>=PARRY.hits&&!g.calm){g.blows=0;g.calm=PARRY.rest;clean(g);g.script=(function*(){yield*sweep(g,PARRY.warn);clean(g);yield*brain(g)})();g.script.next()}
  if(!g.script){g.script=brain(g);g.script.next()}
  g.script.next(dt)
 }
 function fall(f,r){const g=mind(f,r);clean(g);Object.assign(g,{script:null,shots:[],spikes:[],down:0,face:r.x<f.x?-1:1});f.trap=f.stunned=0;f.venom=null;r.fallen=f;shake(g,5)}
 function falling(r,dt){
  const f=r.fallen,g=f?.gv;if(!g)return false
  f.flash=0;g.down+=dt;if(r.pop)r.pop.life-=dt
  r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));r.hurt=Math.max(0,(r.hurt||0)-dt)
  if(g.down>.2){r.punch=null;r.pending=false;r.walk=0}
  if(g.down<DEFEAT[0]+DEFEAT[1])return true
  r.fallen=null;return false
 }
 const taken=f=>{const g=f.gv;return !g?1:g.safe?0:g.open?OPEN:1},seen=()=>1,imminent=f=>!!f.gv?.soon
 function pose(f,r,P){
  const g=f.gv;P.file='lingPupil';P.lean=P.dx=0;P.up=0;P.alpha=1;P.still=true;P.flash=f.flash>.04?1:0
  if(!g||r.travel){[P.row,P.frame]=STAND;P.face=f.heading||1;P.still=false;return}
  P.face=g.face
  if(g.down!=null){const flying=g.down<DEFEAT[0];[P.row,P.frame]=flying?HURT:KNEEL;P.up=flying?Math.sin(g.down/DEFEAT[0]*Math.PI)*16:0;P.flash=g.down<.09?1:0;return}
  P.row=g.row;P.frame=g.frame;P.dx=g.dx;P.up=g.up
  if((f.trap>0||f.stunned>0)&&!g.up)[P.row,P.frame]=HURT
  if(g.row===0&&g.frame===0&&!g.label)P.still=false
 }
 function air(g,r){
  const f=r.foes?.find(o=>o.pupil),b=f?.gv;if(!b||r.travel)return
  if(b.sweep!=null){const a=b.face<0?Math.PI:0;g.save();g.strokeStyle='#f6ecd0b0';g.lineWidth=8*(1-b.sweep)+1;g.lineCap='round';g.beginPath();g.ellipse(f.x,f.y+16,SWEEP.size*.86,SWEEP.size*.46,0,a+b.sweep*5-1.4,a+b.sweep*5);g.stroke();g.restore()}
  if(b.gust!=null){
   const reach=PUSH.reach*Math.min(1,b.gust*2.4),t=r.fxTime||0
   for(let i=0;i<26;i++){const u=(i*.618+t*3)%1,a=b.a+(((i*7)%25)/12-1)*PUSH.half;snow(g,f.x+b.face*24+Math.cos(a)*(16+reach*u),f.y-14+Math.sin(a)*(16+reach*u),16+u*46,(1-u*.7)*.7*(b.gust>.7?(1-b.gust)/.3:1))}
  }
 }
 // The game asks HavocBoss about bosses in a dozen places. He answers through the same door, as the wolves do.
 const was={...HavocBoss},mine=f=>!!f?.pupil
 for(const [name,own] of Object.entries({tick,taken,seen,imminent,pose,fall}))HavocBoss[name]=function(f){return mine(f)?own.apply(null,arguments):was[name].apply(HavocBoss,arguments)}
 HavocBoss.tell=f=>mine(f)?f.gv?.label||null:was.tell(f)
 HavocBoss.falling=(r,dt)=>mine(r.fallen)?falling(r,dt):was.falling(r,dt)
 HavocBoss.air=(g,r)=>{was.air(g,r);air(g,r)}
 // Outside the fight: one picture of him with his feet at x, y.
 function stand(g,x,y,pose='STAND',flip=false){
  const s=MobAnim.load('lingPupil');if(!s.ready)return
  const [row,col]={STAND,LOW,STEP,HURT,KNEEL}[pose],k=PUPIL.tall/236
  g.fillStyle='#1c2a2440';g.beginPath();g.ellipse(x,y-2,26,7,0,0,7);g.fill()
  g.save();g.translate(x,y);g.scale(flip?-k:k,k);g.drawImage(s.tile,col*s.frameW,row*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore()
 }
 return {HITS,PUPIL,foe,prepare,stand,moves:{palms,kick,sweep,push},PLANS}
})()
window.PupilFight=PupilFight
