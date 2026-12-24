// The two fights of the Dragon Palace: the Crab General in front of the Coral Gate (quest 11) and the sea serpent in the
// treasury (quest 13). Every move is a small script (function*), as in snow-guards.js, which lends its tools (SnowGuards.kit).
// The quests around them are in palace-quests.js. Art: art/mob-crab-general.webp, and art/mob-sea-serpent.webp from tools/cut-palace.py.
const SeaFights=(()=>{
 // ===== CRAB GENERAL TUNING (seconds, game units, damage multipliers) =====
 const CRAB={hp:520,tall:112,speed:[105,135],pause:[.75,.5],hits:26}             // hits: he takes at least this many plain hits
 const GLAIVE={warn:.56,again:.36,size:116,step:34,power:.9}
 const CLAW={warn:.66,reach:58,size:62,power:1.15,wave:[36,205],time:.62,ring:.6} // the claw, then a ring of water that runs outwards
 const DASH={warn:.6,speed:470,time:.75,size:50,power:1.05,stuck:1.35}           // stuck: his legs tangle and he can be hit hard
 const FOAM={warn:.55,count:[3,5],spread:.3,speed:165,size:15,life:2.6,power:.5}
 const SHELL={time:1.15,keep:.25}                                               // behind his claw he takes only this share of the damage
 // ===== SEA SERPENT TUNING =====
 const SNAKE={hp:760,tall:176,speed:[120,155],pause:[.7,.42],hits:36}
 const BITE={warn:.62,again:.42,far:290,time:.27,size:62,power:1.1,open:1.35}
 const TAIL={warn:.6,size:138,power:.95}
 const JET={warn:[.45,.38],reach:270,half:.33,time:.75,power:.9,shove:60}
 const WHIRL={warn:.5,time:1.7,pull:118,size:96,power:1.25,tired:1.2}           // she pulls him in, then snaps shut: run or dodge out
 const SECOND=.5,OPEN=1.5                                                       // health left when a second phase starts; damage taken while worn out
 const FINISH={rise:.55,drop:.2,hold:1.6,done:2.7},DEFEAT=1.5                   // the pillar comes down on her; how long the crab kneels
 const FEET=30
 // ==============================
 const K=SnowGuards.kit,{away,angle,look,wait,hit,shake,warn,windup,strike,rest,tired,settle}=K
 MobAnim.FILES.seaSerpent={src:'art/mob-sea-serpent.webp',biome:'any',rows:2,anchorX:.5,anchorY:396/420}
 MobAnim.MOB_SHEETS.SeaSerpent={file:'seaSerpent',body:372,tall:SNAKE.tall,boss:true}
 MobAnim.MOB_SHEETS.CrabBoss={file:'crab',body:248,tall:CRAB.tall,boss:true}
 const KIND={crab:{...CRAB,skin:'CrabBoss',file:'crab',idle:[0,0],hurt:[3,0]},serpent:{...SNAKE,skin:'SeaSerpent',file:'seaSerpent',idle:[0,0],hurt:[1,2]}}
 const prepare=k=>MobAnim.load(KIND[k].file).ready
 const foe=(k,x,y)=>({region:0,slot:3,featured:false,kind:0,role:'punch',seed:0,boss:true,sea:k,skin:KIND[k].skin,homeX:x,homeY:y,x,y,hp:KIND[k].hp,max:KIND[k].hp,plainHits:KIND[k].hits,t:1,cycle:0})
 const mind=(f,r)=>f.gv||(f.gv={r,f,row:0,frame:0,face:r.x<f.x?-1:1,dx:0,up:0,alpha:1,walk:0,script:null,label:null,soon:false,open:false,safe:false,shell:false,
  shots:[],spikes:[],prints:[],puffs:[],hook:null,shade:null,stop:0,last:null,vx:0,vy:0,stage:0,k:KIND[f.sea],foam:[],wave:null,jet:null,whirl:null,tail:null,arc:null})
 function within(g,x,y){const o=getCampArena(g.r),m=o.r*ARENA_CLAMP_RATIO,d=Math.hypot(x-o.x,y-o.y);return d>m?{x:o.x+(x-o.x)*m/d,y:o.y+(y-o.y)*m/d}:{x,y}}
 function go(g,a,d){const x=g.f.x+Math.cos(a)*d,y=g.f.y+Math.sin(a)*d,p=within(g,x,y);g.f.x=p.x;g.f.y=p.y;return Math.hypot(p.x-x,p.y-y)>.5}   // true at the edge
 const show=(g,p)=>K.show(g,p[0],p[1])
 const off=(g,a=g.a)=>Math.abs(Math.atan2(Math.sin(angle(g)-a),Math.cos(angle(g)-a)))
 function*march(g,time,until){
  yield*wait(time,(q,dt)=>{look(g);if(away(g)>until){go(g,angle(g),g.k.speed[g.stage]*dt);g.walk+=dt*7}
   show(g,g.f.sea==='crab'?[0,Math.floor(g.walk)%4]:[0,0]);g.up=g.f.sea==='crab'&&away(g)>until?Math.abs(Math.sin(g.walk*1.6))*3:0})
  g.up=0
 }
 const aim=(g,label,p,time,...more)=>warn(g,label,p[0],p[1],time,...more)
 const spray=(g,n,size=26)=>{for(let i=0;i<n;i++)g.puffs.push({x:g.f.x+(i-n/2)*16,y:g.f.y+FEET,t:-i*.01,size,vx:(i-n/2)*18,vy:-14})}

 // ---- The Crab General ----
 function*glaive(g){
  for(let n=0;n<=g.stage;n++){
   yield*aim(g,'Great glaive',n?[1,3]:[1,0],n?GLAIVE.again:GLAIVE.warn,.1);strike(g);show(g,[1,2]);let landed=false;g.arc={a:g.a,t:0}
   yield*wait(.18,(q,dt)=>{g.arc.t=q;if(away(g)>44)go(g,g.a,GLAIVE.step/.18*dt);if(!landed&&away(g)<GLAIVE.size&&off(g)<1.75)landed=hit(g,GLAIVE.power,true)})
   g.arc=null;yield*wait(.12)
  }
  yield*rest(g,1,3,.55)
 }
 function*claw(g){
  yield*aim(g,'Claw hammer',[2,0],CLAW.warn,.14,.1);strike(g);show(g,[2,1]);yield*wait(.07);show(g,[2,2])
  const x=g.f.x+Math.cos(g.a)*CLAW.reach,y=g.f.y+Math.sin(g.a)*CLAW.reach;shake(g,7)
  let landed=hit(g,CLAW.power,Math.hypot(g.r.x-x,g.r.y-y)<CLAW.size);g.wave={x,y,d:CLAW.wave[0],a:1}
  yield*wait(CLAW.time,q=>{
   const d=CLAW.wave[0]+(CLAW.wave[1]-CLAW.wave[0])*q,to=Math.hypot(g.r.x-x,g.r.y-y);g.wave.d=d;g.wave.a=1-q*q
   g.soon=!landed&&to>d&&to-d<46;if(!landed&&Math.abs(to-d)<13)landed=hit(g,CLAW.ring,true)
  })
  g.wave=null;g.soon=false;yield*rest(g,2,3,.5)
 }
 // Sideways, like a crab. If he misses, his legs tangle.
 function*dash(g){
  yield*aim(g,'Side rush',[3,1],DASH.warn,.12,.15);strike(g);let landed=false,edge=false,t=0
  while(!edge&&t<DASH.time){const dt=yield;t+=dt;edge=go(g,g.a,DASH.speed*dt);show(g,[0,Math.floor(t*16)%4]);g.up=Math.abs(Math.sin(t*26))*5;if(t%.08<dt)g.puffs.push({x:g.f.x,y:g.f.y+FEET,t:0,size:30});g.soon=!landed&&away(g)<DASH.size+60;if(!landed&&away(g)<DASH.size)landed=hit(g,DASH.power,true)}
  g.up=0;g.soon=false;shake(g,edge?6:3)
  if(landed){yield*rest(g,0,0,.5);return}
  tired(g,'LEGS TANGLED!');yield*rest(g,3,2,DASH.stuck,true)
 }
 function*foam(g){
  yield*aim(g,'Foam',[2,0],FOAM.warn,.1);strike(g);show(g,[2,3]);const n=FOAM.count[g.stage]
  for(let i=0;i<n;i++){const a=g.a+(i-(n-1)/2)*FOAM.spread;g.foam.push({x:g.f.x+Math.cos(a)*30,y:g.f.y-6+Math.sin(a)*30,a,t:0})}
  yield*rest(g,2,3,.6)
 }
 function*shell(g){g.shell=true;g.label={label:'Behind his claw'};look(g);show(g,[3,1]);yield*wait(SHELL.time,()=>look(g));g.shell=false;g.label=null;yield*glaive(g)}

 // ---- The sea serpent ----
 function*bite(g){
  let landed=false
  for(let n=0;n<=g.stage&&!landed;n++){
   yield*aim(g,'Lunge',[0,1],n?BITE.again:BITE.warn,.12,.18);strike(g);show(g,[0,2]);const d=Math.min(BITE.far,away(g)+70)
   yield*wait(BITE.time,(q,dt)=>{go(g,g.a,d/BITE.time*dt);g.soon=!landed&&away(g)<BITE.size+90;if(!landed&&away(g)<BITE.size)landed=hit(g,BITE.power,true)})
   g.soon=false;spray(g,5);yield*wait(.16)
  }
  if(landed){yield*rest(g,0,0,.55);return}
  tired(g,'DIZZY!');yield*rest(g,1,2,BITE.open,true)
 }
 function*tail(g){
  yield*aim(g,'Tail',[1,0],TAIL.warn,.08);strike(g);show(g,[1,1]);let landed=false;g.tail=0;spray(g,8,34);shake(g,4)
  yield*wait(.3,q=>{g.tail=q;g.face=Math.floor(q*4)%2?-1:1;if(!landed&&away(g)<TAIL.size)landed=hit(g,TAIL.power,true)})
  g.tail=null;look(g);yield*rest(g,1,0,.5)
 }
 function*jet(g){
  yield*windup(g,'Water jet',0,1,JET.warn[0]);yield*aim(g,'Water jet',[0,1],JET.warn[1],.12);strike(g);show(g,[0,3]);g.jet=0;let landed=false
  yield*wait(JET.time,(q,dt)=>{
   g.jet=q;const turn=Math.atan2(Math.sin(angle(g)-g.a),Math.cos(angle(g)-g.a));g.a+=Math.max(-.7*dt,Math.min(.7*dt,turn))
   if(!landed&&away(g)<JET.reach*Math.min(1,q*2.6)&&off(g)<JET.half&&hit(g,JET.power,true)){landed=true;const p=within(g,g.r.x+Math.cos(g.a)*JET.shove,g.r.y+Math.sin(g.a)*JET.shove);g.r.x=p.x;g.r.y=p.y}
  })
  g.jet=null;yield*rest(g,0,0,.55)
 }
 function*whirl(g){
  yield*windup(g,'Whirlpool',1,1,WHIRL.warn);g.label={label:'Whirlpool'};g.whirl=0
  yield*wait(WHIRL.time,(q,dt)=>{
   g.whirl=q;g.walk+=dt*9;show(g,[1,1]);g.face=Math.floor(g.walk)%2?1:-1;const a=angle(g),d=away(g)
   if(d>34){const p=within(g,g.r.x-Math.cos(a)*WHIRL.pull*dt,g.r.y-Math.sin(a)*WHIRL.pull*dt);g.r.x=p.x;g.r.y=p.y}
   g.soon=(1-q)*WHIRL.time<PERFECT_WINDOW
  })
  strike(g);shake(g,7);spray(g,10,38);look(g);const got=hit(g,WHIRL.power,away(g)<WHIRL.size);g.whirl=null
  if(got){yield*rest(g,1,1,.5);return}
  tired(g,'WORN OUT!');yield*rest(g,1,2,WHIRL.tired,true)
 }
 // ===== WHAT THEY CHOOSE: [move, weight] close to Wukong, and further away; first and second phase =====
 const PLANS={
  crab:[{close:[[glaive,45],[claw,40],[shell,15]],far:[[dash,45],[foam,35],['march',20]]},{close:[[glaive,40],[claw,40],[shell,20]],far:[[dash,50],[foam,40],['march',10]]}],
  serpent:[{close:[[tail,45],[bite,35],[jet,20]],far:[[bite,55],[jet,45]]},{close:[[tail,30],[bite,25],[whirl,30],[jet,15]],far:[[bite,45],[jet,25],[whirl,30]]}]}
 function choose(g){
  const list=PLANS[g.f.sea][g.stage][away(g)<125?'close':'far'].filter(([m])=>m!==g.last);let k=Math.random()*list.reduce((s,[,w])=>s+w,0)
  for(const [m,w] of list)if((k-=w)<0)return g.last=m
  return g.last=list[0][0]
 }
 const clean=g=>{settle(g);g.shell=false;g.wave=g.jet=g.whirl=g.tail=g.arc=null;g.soon=false}
 function*brain(g){
  yield*wait(.9,()=>{look(g);show(g,g.k.idle)})
  while(true){const m=choose(g);if(m==='march')yield*march(g,1,86);else yield*m(g);clean(g);yield*march(g,g.k.pause[g.stage],84)}
 }
 const WORDS={crab:'“Enough! Nobody gets past me twice!”',serpent:'The water starts to turn. Don’t let her pull you in.'}
 function tick(f,r,dt,hurt){
  const g=mind(f,r);g.r=r;g.hurt=hurt
  if(g.stop>0){g.stop-=dt;return}
  if(dt>0&&g.sx!=null){const vx=(r.x-g.sx)/dt,vy=(r.y-g.sy)/dt;if(Math.hypot(vx,vy)<280){g.vx=g.vx*.85+vx*.15;g.vy=g.vy*.85+vy*.15}}
  g.sx=r.x;g.sy=r.y
  for(const b of g.foam){b.t+=dt;b.x+=Math.cos(b.a)*FOAM.speed*dt;b.y+=Math.sin(b.a)*FOAM.speed*dt+Math.sin(b.t*6)*.5;if(b.t<FOAM.life&&Math.hypot(b.x-r.x,b.y-r.y)<FOAM.size+15&&hit(g,FOAM.power,true))b.t=9}
  g.foam=g.foam.filter(b=>b.t<FOAM.life)
  if(!g.stage&&f.hp<=f.max*SECOND&&!g.up){
   clean(g);g.stage=1;f.phase2=true;g.last=null
   g.script=(function*(){g.safe=true;look(g);show(g,f.sea==='crab'?[2,0]:[0,1]);shake(g,5);yield*wait(.8);clean(g);g.safe=false;yield*(f.sea==='crab'?dash:whirl)(g);clean(g);yield*brain(g)})();g.script.next()
   r.message=WORDS[f.sea];r.notice=(r.time||0)+2.8
  }
  if(!g.script){g.script=brain(g);g.script.next()}
  g.script.next(dt)
 }
 function fall(f,r){const g=mind(f,r);clean(g);Object.assign(g,{script:null,foam:[],spikes:[],down:0,face:r.x<f.x?-1:1});f.trap=f.stunned=0;f.venom=null;r.fallen=f;shake(g,6)}
 function falling(r,dt){
  const f=r.fallen,g=f?.gv;if(!g)return false
  const before=g.down;f.flash=0;g.down+=dt;if(r.pop)r.pop.life-=dt
  r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));r.hurt=Math.max(0,(r.hurt||0)-dt)
  if(g.down>.2){r.punch=null;r.pending=false;r.walk=0}
  if(f.sea==='serpent'){const land=FINISH.rise+FINISH.drop;if(before<land&&g.down>=land){shake(g,13);spray(g,14,46);try{FightSounds.hit?.()}catch{}}}
  if(g.down<(f.sea==='serpent'?FINISH.done:DEFEAT))return true
  r.fallen=null;return false
 }
 const taken=f=>{const g=f.gv;return !g?1:g.safe?0:g.shell?SHELL.keep:g.open?OPEN:1},seen=()=>1,imminent=f=>!!f.gv?.soon
 function pose(f,r,P){
  const g=f.gv,k=KIND[f.sea];P.file=k.file;P.lean=P.dx=0;P.up=0;P.alpha=1;P.still=true;P.flash=f.flash>.04?1:0
  if(!g||r.travel){[P.row,P.frame]=k.idle;P.face=f.heading||1;P.still=false;return}
  P.face=g.face
  if(g.down!=null){const land=FINISH.rise+FINISH.drop;[P.row,P.frame]=f.sea==='crab'?g.down<.5?[3,0]:[3,2]:g.down<land?[1,2]:[1,3];P.up=f.sea==='crab'&&g.down<.5?Math.sin(g.down/.5*Math.PI)*14:0;if(f.sea==='crab')P.lean=-.24*Math.min(1,g.down/.6);P.flash=g.down<.09?1:0;return}
  P.row=g.row;P.frame=g.frame;P.dx=g.dx;P.up=g.up
  if((f.trap>0||f.stunned>0)&&!g.up)[P.row,P.frame]=k.hurt
  if(!g.label&&g.row===0&&g.frame===0)P.still=false
 }
 // Water in front of the fighters: the arc of the glaive, the ring of the claw, foam, the jet, the whirlpool, the pillar.
 function air(g,r){
  const f=r.foes?.find(o=>o.sea)||(r.fallen?.sea?r.fallen:null),b=f?.gv,t=r.fxTime||0;if(!b||r.travel)return
  g.save();g.lineCap='round'
  if(b.arc){const q=b.arc.t;g.globalAlpha=1-q*.7;for(const [w,col] of [[15,'#35c9c580'],[6,'#eafffa']]){g.lineWidth=w*(1-q*.5);g.strokeStyle=col;g.beginPath();g.ellipse(f.x,f.y+4,GLAIVE.size*.86,GLAIVE.size*.62,0,b.arc.a-1.5+q*1.2,b.arc.a-1.1+q*2.6);g.stroke()}}
  if(b.wave){g.globalAlpha=Math.max(0,b.wave.a);for(const [w,col,d] of [[16,'#2fa9b870',0],[5,'#eafffa',5],[3,'#9ff0ee',-9]]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.ellipse(b.wave.x,b.wave.y+18,Math.max(4,b.wave.d+d),Math.max(3,(b.wave.d+d)*.94),0,0,7);g.stroke()}}
  if(b.tail!=null){g.globalAlpha=1-b.tail*.6;const a=b.tail*6.6;for(const [w,col] of [[20,'#2b7f9470'],[6,'#e6fbff']]){g.lineWidth=w*(1-b.tail*.6);g.strokeStyle=col;g.beginPath();g.ellipse(f.x,f.y+14,TAIL.size*.88,TAIL.size*.6,0,a-1.7,a);g.stroke()}}
  g.globalAlpha=1;for(const o of b.foam){const s=FOAM.size*(1+Math.sin(o.t*7)*.06);g.globalAlpha=Math.min(1,(FOAM.life-o.t)*3);DragonSea.bubble(g,o.x,o.y,s);DragonSea.bubble(g,o.x-s*.9,o.y+s*.5,s*.4);DragonSea.bubble(g,o.x+s*.8,o.y-s*.6,s*.32)}
  if(b.jet!=null){
   const reach=JET.reach*Math.min(1,b.jet*2.6),fade=b.jet>.8?(1-b.jet)/.2:1,x=f.x+b.face*44,y=f.y-86
   for(let i=0;i<46;i++){const u=(i*.618+t*3.4)%1,a=b.a+(((i*7)%23)/11-1)*JET.half*(.25+u*.75),px=x+(f.x-x)*u+Math.cos(a)*reach*u,py=y+(f.y-y)*Math.min(1,u*1.5)+Math.sin(a)*reach*u;g.globalAlpha=(1-u*.6)*.75*fade;g.fillStyle=i%3?'#bff3f6':'#f4ffff';g.beginPath();g.arc(px,py,4+u*11,0,7);g.fill()}
  }
  if(b.whirl!=null){for(let i=0;i<5;i++){const q=(i/5+t*.7)%1,d=250*(1-q)+34;g.globalAlpha=Math.sin(q*Math.PI)*.6;g.lineWidth=5-q*2;g.strokeStyle=i%2?'#e2fbff':'#5fc7d4';const a=t*5+i*1.7;g.beginPath();for(let s=0;s<=20;s++){const v=a+s*.17,e=d*(1-s*.014);g.lineTo(f.x+Math.cos(v)*e,f.y+14+Math.sin(v)*e*.72)}g.stroke()}}
  if(f.sea==='serpent'&&b.down!=null){
   const q=b.down,x=f.x,y=f.y+FEET+6,big=.86
   g.globalAlpha=1
   if(q<FINISH.rise){const u=q/FINISH.rise;DragonSea.light(g,r.x,r.y-40-u*150,40+u*90,.9);DragonSea.thing(g,'pillar',r.x+(x-r.x)*u*u,r.y-30-u*230,.05+u*(big-.05))}
   else{const u=Math.min(1,(q-FINISH.rise)/FINISH.drop),end=FINISH.rise+FINISH.drop+FINISH.hold,left=q>end?Math.min(1,(q-end)/(FINISH.done-end)):0;if(left<1){const s=big*(1-left);DragonSea.light(g,x,y-150*s,240*s,.5);DragonSea.thing(g,'pillar',x+(r.x-x)*left,y-(1-u*u)*260+(r.y-y)*left,s)}
    if(u>=1){const d=q-FINISH.rise-FINISH.drop;if(d<.6){g.globalAlpha=1-d/.6;g.lineWidth=12*(1-d);g.strokeStyle='#ffeeb8';g.beginPath();g.ellipse(x,y-6,60+d*360,30+d*200,0,0,7);g.stroke()}}}
  }
  g.restore()
 }
 // The game asks HavocBoss about bosses in a dozen places. These two answer through the same door, as the wolves do.
 const was={...HavocBoss},mine=f=>!!f?.sea
 for(const [name,own] of Object.entries({tick,taken,seen,imminent,pose,fall}))HavocBoss[name]=function(f){return mine(f)?own.apply(null,arguments):was[name].apply(HavocBoss,arguments)}
 HavocBoss.tell=f=>mine(f)?f.gv?.label||null:was.tell(f)
 HavocBoss.falling=(r,dt)=>mine(r.fallen)?falling(r,dt):was.falling(r,dt)
 HavocBoss.air=(g,r)=>{was.air(g,r);air(g,r)}
 // Outside a fight: one picture with the feet at x, y.
 function stand(g,x,y,kind,[row,col]=KIND[kind].idle,flip=false,size=1){
  const s=MobAnim.load(KIND[kind].file);if(!s.ready)return
  const k=KIND[kind].tall/MobAnim.MOB_SHEETS[KIND[kind].skin].body*size
  g.fillStyle='#0c2a3458';g.beginPath();g.ellipse(x,y-3,(kind==='crab'?46:92)*size,(kind==='crab'?11:20)*size,0,0,7);g.fill()
  g.save();g.translate(x,y);g.scale(flip?-k:k,k);g.drawImage(s.tile,col*s.frameW,row*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore()
 }
 return {KIND,foe,prepare,stand,mind,moves:{glaive,claw,dash,foam,shell,bite,tail,jet,whirl},PLANS,CRAB,SNAKE}
})()
window.SeaFights=SeaFights
