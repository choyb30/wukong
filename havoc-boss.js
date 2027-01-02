// Demon King of Havoc: a two-phase boss brain. Used at foothill stage 10 and in quest 10.
// Two different fights. Red Ridge (f.unit==='Havoc') is the first meeting: blade and brute force.
// Quest 10 in the north (no f.unit) is the hard one: black wind, a thrown blade and chained attacks.
// Loop: idle or march, pick an attack, telegraph (frames 1-2), strike (3), recover (4).
const HavocBoss=(()=>{
 // ===== HAVOC TUNING (seconds, game units, damage multipliers) =====
 const PAUSE=.6            // rest between attacks in phase 1
 const PHASE2_PAUSE=.8     // phase 2 rests are this fraction of phase 1 (20% shorter)
 const RIDGE_PAUSE2=.5     // Red Ridge below half health: his rests are this fraction of phase 1
 const RIDGE_TELL2=.82     // and his warnings this fraction of normal
 const RIDGE_CHAIN=.45     // and this is the chance that one attack runs straight into the next
 const WALK_SPEED=112
 const CLOSE=118,MID=205   // distance bands for choosing an attack
 const FURY=60             // seconds before his damage rises to x2.5
 const STAGGER_TIME=2.5,STAGGER_DAMAGE=1.5
 const ROAR_TIME=1.15,ROAR_RADIUS=150,ROAR_PUSH=95
 const GALE_SPEED=330,GALE_REACH=520,GALE_RADIUS=27
 // ===== NORTHERN FIGHT ONLY (quest 10) =====
 const NORTH_PAUSE=.5              // rest between attacks
 const CHAIN_CHANCE=.6             // below half health: chance that one attack runs straight into the next
 const CHAIN_GAP=.2,CHAIN_REST=1   // pause inside a chain, and the opening he leaves after it
 const STEP_FADE=.3,STEP_GONE=.45,STEP_WIND=.36 // black wind: fade out, unseen, blade raised behind you
 const STEP_BEHIND=62              // how far behind the player he appears
 const LEAD=.55                    // seconds he aims ahead of a running player with the blade and the gales
 const FAN_SPREAD=.4               // angle between the three crescents
 const BLADE_OUT=350,BLADE_BACK=300,BLADE_HANG=.22,BLADE_REACH=300,BLADE_RADIUS=25
 const BARE_DAMAGE=1.5             // he takes this much more while his hands are empty
 const TURNED_SPEED=520,TURNED_DAMAGE=.05 // clones throw the blade back: share of his full health
 // ===== HIS DEFEAT (seconds each picture is held: knocked back, stagger, one knee, sword down, then only in the north: both knees, falling, lying) =====
 const FALL=[.28,.34,.45,.5]
 const FALL_NORTH=[.28,.34,.4,.4,.5,.3,1]
 // tell = [frame 1, frame 2] seconds, hit = how long the blow can land.
 const MOVES={
  BACKHAND:  {label:'Backhand',  file:'havoc1',row:2,tell:[.2,.24], hit:.12,rest:.42,shape:'arc',radius:122,arc:1.2,power:1},
  CLEAVE:    {label:'Cleave',    file:'havoc1',row:2,tell:[.4,.32], hit:.14,rest:.6, shape:'arc',radius:138,arc:1.5,power:1.35},
  SLAM:      {label:'Slam',      file:'havoc1',row:1,tell:[.45,.4], hit:.14,rest:.62,shape:'circle',radius:72,reach:190,power:1.4},
  GUILLOTINE:{label:'Guillotine',file:'havoc1',row:1,tell:[.32,.65],hit:.15,rest:.9, shape:'line',radius:205,width:27,power:1.8},
  WIND_RUSH: {label:'Wind rush', file:'havoc1',row:3,tell:[.4,.24], hit:.28,rest:.5, shape:'line',radius:270,width:30,power:1.3,dash:true},
  GALE_SLASH:{label:'Gale slash',file:'havoc2',row:1,tell:[.32,.3], hit:.14,rest:.48,shape:'line',radius:300,width:24,power:1.15,shot:true},
  TEMPEST:   {label:'Tempest',   file:'havoc2',row:2,tell:[.6,0],   hit:.15,rest:.55,shape:'circle',radius:122,power:.95,gap:.35},
  // The north only.
  WIND_STEP: {label:'Black wind', file:'havoc2',row:1,tell:[STEP_FADE+STEP_GONE,STEP_WIND],hit:.14,rest:.6,shape:'arc',radius:112,arc:1.35,power:1.3},
  GALE_FAN:  {label:'Three gales',file:'havoc2',row:1,tell:[.42,.34],hit:.14,rest:.6, shape:'line',radius:300,width:24,power:1.15,shot:true,fan:true},
  BLADE_THROW:{label:'Blade throw',file:'havoc3',row:0,tell:[.4,.32],hit:.12,rest:.45,shape:'line',radius:300,width:24,power:1.4,blade:true}
 }
 const PLANS={
  1:{close:[['BACKHAND',40],['CLEAVE',35],['GUILLOTINE',25]],
     mid:[['MARCH',50],['SLAM',30],['GUILLOTINE',20]],
     far:[['WIND_RUSH',70],['MARCH',30]]},
  2:{close:[['TEMPEST',30],['GUILLOTINE',30],['BACKHAND',25],['CLEAVE',15]],
     mid:[['GALE_SLASH',45],['WIND_RUSH',35],['SLAM',20]],
     far:[['GALE_SLASH',45],['WIND_RUSH',35],['SLAM',20]]}
 }
 const NORTH_PLANS={
  1:{close:[['WIND_STEP',30],['CLEAVE',25],['GUILLOTINE',25],['BACKHAND',20]],
     mid:[['BLADE_THROW',40],['WIND_STEP',35],['SLAM',25]],
     far:[['BLADE_THROW',40],['WIND_STEP',35],['WIND_RUSH',25]]},
  2:{close:[['WIND_STEP',30],['TEMPEST',25],['GUILLOTINE',25],['CLEAVE',20]],
     mid:[['GALE_FAN',35],['BLADE_THROW',30],['WIND_STEP',35]],
     far:[['GALE_FAN',40],['BLADE_THROW',30],['WIND_RUSH',30]]}
 }
 // What an attack can run into when he chains.
 const CHAINS={WIND_STEP:['TEMPEST','WIND_STEP'],WIND_RUSH:['CLEAVE','WIND_STEP'],GALE_FAN:['WIND_RUSH','WIND_STEP'],CLEAVE:['WIND_STEP'],TEMPEST:['GALE_FAN']}
 const RIDGE_CHAINS={BACKHAND:['CLEAVE','TEMPEST'],CLEAVE:['BACKHAND','GALE_SLASH'],WIND_RUSH:['CLEAVE','TEMPEST'],TEMPEST:['GALE_SLASH','WIND_RUSH'],GALE_SLASH:['WIND_RUSH']}
 const north=f=>!f.unit,chains=f=>north(f)?CHAINS:RIDGE_CHAINS
 const ROAR_TELL={label:'Roar'}
 function mind(f,r){
  if(!f.hv){
   f.hv={state:'idle',t:0,time:.9,move:null,name:'',a:0,face:f.x<r.x?1:-1,x:f.x,y:f.y,ox:f.x,oy:f.y,last:'',before:'',
    landed:false,stop:0,roared:!!f.phase2&&!f.unit,clones:r.buff?.[1]||0,decoy:r.qiDecoy||null,
    shots:[0,1,2].map(()=>({on:false,x:0,y:0,a:0,far:0,power:1})),
    blade:{on:false,x:0,y:0,a:0,far:0,reach:0,hang:0,spin:0,leg:0,hit:-1,turned:false},
    chained:false,puff:null}
   f.hv.shot=f.hv.shots[0]
   // In the north he opens with the black wind, so the fight looks different from the first second.
   if(north(f)){MobAnim.load('blade');if(f.hp>=f.max)f.hv.next='WIND_STEP'}
   MobAnim.load('havoc1');MobAnim.load('havoc2');MobAnim.load('havoc3');MobAnim.load('gale')
  }
  return f.hv
 }
 function to(h,state,time){h.state=state;h.t=0;h.time=time}
 // Weighted choice that never repeats the last attack, or marches twice running.
 function pick(h,phase,d,roll=Math.random(),plans=PLANS){
  const list=plans[phase][d<CLOSE?'close':d<MID?'mid':'far']
  let sum=0,last=h.last
  for(const [n,w] of list)if(n!==last&&n!==h.before)sum+=w
  // At long range a march is enough of a break to allow a second Wind Rush.
  if(!sum){last='';for(const [n,w] of list)if(n!==h.before)sum+=w}
  let k=roll*sum
  for(const [n,w] of list)if(n!==last&&n!==h.before&&(k-=w)<0)return n
  return 'MARCH'
 }
 function begin(h,f,r,name){
  h.before=name
  if(name==='MARCH'){to(h,'march',1);return}
  h.last=name;h.name=name;h.move=MOVES[name];h.landed=false
  aim(h,f,r);to(h,'tell',h.move.tell[0]+h.move.tell[1])
 }
 function aim(h,f,r){
  const m=h.move,lead=m.blade||m.fan?LEAD:0
  const dx=r.x+(h.vx||0)*lead-f.x,dy=r.y+(h.vy||0)*lead-f.y,d=Math.hypot(dx,dy)||1
  h.a=Math.atan2(dy,dx);h.face=dx<0?-1:1
  const reach=m.reach?Math.min(m.reach,d):m.radius
  h.x=f.x+Math.cos(h.a)*reach;h.y=f.y+Math.sin(h.a)*reach
 }
 const rest=f=>(north(f)?NORTH_PAUSE:PAUSE)*(f.phase2?north(f)?PHASE2_PAUSE:RIDGE_PAUSE2:1)
 function hurtHero(f,r,h,hurt,power){
  const fury=r.fighter&&(r.battleTime||0)>=FURY,hp=r.hp
  hurt(power*(fury?2.5:1),!!fury,!!fury)
  if(r.hp<hp){h.stop=.07;if(f.unit)MobAnimator.contact(r,f)}
 }
 function inside(h,f,r){
  const m=h.move,dx=r.x-f.x,dy=r.y-f.y,d=Math.hypot(dx,dy)
  if(m.shape==='arc')return d<=m.radius&&(d<30||Math.cos(Math.atan2(dy,dx)-h.a)>=Math.cos(m.arc))
  if(m.shape==='circle')return Math.hypot(r.x-(m.reach?h.x:f.x),r.y-(m.reach?h.y:f.y))<=m.radius
  const along=dx*Math.cos(h.a)+dy*Math.sin(h.a),side=Math.abs(dy*Math.cos(h.a)-dx*Math.sin(h.a))
  return along>-14&&along<=m.radius&&side<=m.width
 }
 function strike(h,f,r){
  const m=h.move
  to(h,'strike',m.hit);h.landed=false;h.ox=f.x;h.oy=f.y
  if(r.fighter&&!r.roam&&!m.shot&&!m.blade)FortArt.impact(r,f,m.shape==='line'?70:m.radius)
  if(m.shot)for(let i=0;i<(m.fan?3:1);i++){
   const s=h.shots[i],a=h.a+[0,-FAN_SPREAD,FAN_SPREAD][i]
   s.on=true;s.a=a;s.far=0;s.power=m.power;s.x=f.x+Math.cos(a)*34;s.y=f.y+Math.sin(a)*34
  }
  if(m.blade)Object.assign(h.blade,{on:true,x:f.x+Math.cos(h.a)*36,y:f.y+Math.sin(h.a)*36,a:h.a,far:0,
   reach:Math.max(150,Math.min(BLADE_REACH,dist(f,r)+80)),hang:0,leg:0,hit:-1,turned:false})
  if(h.name==='SLAM')r.hazards.push({x:h.x,y:h.y,radius:26,life:2.2,effect:'ember',flat:true})
 }
 // Black wind: he picks a spot behind the player, or the nearest side that is still inside the ring.
 function stepBehind(h,f,r,dt){
  const ring=getCampArena(r)
  // First call: leave a puff behind and remember which side he is heading for. The smoke then
  // follows the player until he appears, so walking away is not enough: dodge the swing.
  if(h.t-dt<STEP_FADE){h.puff={x:f.x,y:f.y,t:0};h.side=Math.atan2(r.y-f.y,r.x-f.x)}
  const a=h.side;let x=f.x,y=f.y
  for(const turn of [0,.8,-.8,1.6,-1.6,2.4,-2.4]){
   x=clampX(r.x+Math.cos(a+turn)*STEP_BEHIND);y=clampY(r.y+Math.sin(a+turn)*STEP_BEHIND)
   if(!ring||Math.hypot(x-ring.x,y-ring.y)<ring.r*ARENA_CLAMP_RATIO-6)break
  }
  f.x=x;f.y=y
 }
 // 1 = fully visible, 0 = gone in the wind.
 function seen(f){
  const h=f.hv
  if(!h||h.state!=='tell'||h.name!=='WIND_STEP')return 1
  if(h.t<STEP_FADE)return 1-h.t/STEP_FADE
  return Math.max(0,Math.min(1,(h.t-STEP_FADE-STEP_GONE)/.16))
 }
 // ---- Defeat ----
 // He has left r.foes, so nothing can hit him or be hit by him. The battle ends when the fall does.
 const KNEES=FALL_NORTH.slice(0,4).reduce((a,b)=>a+b,.01)   // from here he is on both knees
 const falls=f=>north(f)?FALL_NORTH:FALL
 function fall(f,r){
  const h=mind(f,r)
  h.spoke=false;h.taken=false;h.blade.on=false;h.puff=null;h.move=null;h.name='';h.face=r.x<f.x?-1:1
  for(const s of h.shots)s.on=false
  f.trap=f.stunned=0;f.venom=null
  to(h,'fallen',falls(f).reduce((a,b)=>a+b,0))
  r.fallen=f
  if(r.mobFX){r.mobFX.shake=.16;r.mobFX.strength=5}
 }
 // Called while no enemies are left. True until he has finished falling.
 function falling(r,dt){
  const f=r.fallen
  if(!f)return false
  const h=f.hv
  f.flash=0
  if(!r.foes.length){
   // The rest of the fight has stopped, so finish the player's last blow here.
   if(r.pop)r.pop.life-=dt
   r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));r.hurt=Math.max(0,(r.hurt||0)-dt)
   if(h.t>.2){r.punch=null;r.pending=false;r.walk=0}
  }
  h.t+=dt
  // The northern death scene plays on his knees, once his guards are beaten too.
  if(north(f)&&h.t>=KNEES&&!h.spoke&&window.StoryScenes?.wants('fall',r)){
   h.t=KNEES
   if(!r.foes.length){h.spoke=true;StoryScenes.fight('fall',r,f)}
   return true
  }
  if(h.t<h.time||r.foes.length)return true
  r.fallen=null
  return false
 }
 function roar(h,f){h.chained=false;h.roared=true;f.phase2=true;h.last=h.before='';h.move=null;h.landed=false;to(h,'roar',ROAR_TIME+.35)}
 function tick(f,r,dt,hurt){
  const h=mind(f,r)
  // A new Hair Clones cast or Stone Decoy during the blade glint breaks the Guillotine.
  const clones=r.buff?.[1]||0,trick=clones>h.clones||!!r.qiDecoy&&r.qiDecoy!==h.decoy
  h.clones=clones;h.decoy=r.qiDecoy||null
  if(trick&&h.blade.on&&!h.blade.turned){
   h.blade.turned=true
   r.callout={text:'BLADE CAUGHT!',col:'#8dffd6',t:1.1,x:r.x,y:r.y-48}
  }
  if(trick&&h.state==='tell'&&h.name==='GUILLOTINE'&&h.t>=h.move.tell[0]){
   to(h,'stagger',STAGGER_TIME);h.move=null
   r.callout={text:'STAGGERED!',col:'#8dffd6',t:1.1,x:f.x,y:f.y-76}
   return
  }
  if(!h.roared&&!h.blade.on&&(f.phase2||f.hp<=f.max/2)){
   if(!h.spoke&&f.hp>0){h.spoke=true;if(window.StoryScenes?.fight(north(f)?'rage':'ridgerage',r,f)){h.move=null;h.name='';return}}
   roar(h,f);return
  }
  if(h.stop>0){h.stop-=dt;return}
  h.t+=h.state==='tell'&&f.phase2&&!north(f)?dt/RIDGE_TELL2:dt
  // The player's running speed, for aiming ahead. A dodge or a jump does not count.
  if(dt>0&&h.seenX!=null){
   const vx=(r.x-h.seenX)/dt,vy=(r.y-h.seenY)/dt
   if(Math.hypot(vx,vy)<280){const k=1-Math.exp(-dt*9.75);h.vx=(h.vx||0)+(vx-(h.vx||0))*k;h.vy=(h.vy||0)+(vy-(h.vy||0))*k}
  }
  h.seenX=r.x;h.seenY=r.y
  const dx=r.x-f.x,dy=r.y-f.y,d=Math.hypot(dx,dy)||1,m=h.move
  if(h.state==='idle'){
   h.face=dx<0?-1:1
   if(h.t>=h.time){const n=h.next;h.next=null;h.chained=false;begin(h,f,r,n||pick(h,f.phase2?2:1,d,Math.random(),north(f)?NORTH_PLANS:PLANS))}
  }else if(h.state==='march'){
   h.face=dx<0?-1:1
   if(d>62){f.x=clampX(f.x+dx/d*WALK_SPEED*dt);f.y=clampY(f.y+dy/d*WALK_SPEED*dt)}
   if(h.t>=h.time||d<92)to(h,'idle',.12)
  }else if(h.state==='tell'){
   // He follows the player during the first frame, then the danger zone is locked.
   if(h.name==='WIND_STEP'&&h.t>=STEP_FADE&&h.t<h.move.tell[0])stepBehind(h,f,r,dt)
   if(h.t<m.tell[0])aim(h,f,r)
   if(h.t>=h.time)strike(h,f,r)
  }else if(h.state==='strike'){
   if(m.dash){
    const q=Math.min(1,h.t/h.time)
    f.x=clampX(h.ox+(h.x-h.ox)*q);f.y=clampY(h.oy+(h.y-h.oy)*q)
    if(!h.landed&&dist(f,r)<=m.width+8){h.landed=true;hurtHero(f,r,h,hurt,m.power)}
   }else if(h.name==='SLAM'){
    // He leaps at the marked spot, so the blow can be read from his body.
    const q=Math.min(1,h.t/h.time),d=Math.max(0,Math.hypot(h.x-h.ox,h.y-h.oy)-44)
    f.x=clampX(h.ox+Math.cos(h.a)*d*q);f.y=clampY(h.oy+Math.sin(h.a)*d*q)
    if(q===1&&!h.landed&&inside(h,f,r)){h.landed=true;hurtHero(f,r,h,hurt,m.power)}
   }else if(!m.shot&&!m.blade&&!h.landed&&inside(h,f,r)){h.landed=true;hurtHero(f,r,h,hurt,m.power)}
   if(h.t>=h.time){if(m.blade)to(h,'bare',9);else to(h,m.gap?'gap':'rest',m.gap||m.rest)}
  }else if(h.state==='gap'){
   if(h.t>=h.time){to(h,'second',m.hit);h.landed=false;if(r.fighter&&!r.roam)FortArt.impact(r,f,m.radius)}
  }else if(h.state==='second'){
   if(!h.landed&&inside(h,f,r)){h.landed=true;hurtHero(f,r,h,hurt,m.power)}
   if(h.t>=h.time)to(h,'rest',m.rest)
  }else if(h.state==='roar'){
   if(!h.landed&&h.t>=ROAR_TIME){
    h.landed=true
    if(r.mobFX){r.mobFX.shake=.12;r.mobFX.strength=4}
    if(d<=ROAR_RADIUS){
     hurt(.6)
     if(!r.stone){r.x=clampX(r.x+dx/d*ROAR_PUSH);r.y=clampY(r.y+dy/d*ROAR_PUSH)}
    }
   }
   if(h.t>=h.time)to(h,'idle',.3)
  }else if(h.state==='bare'){
   // Hands empty until the blade is back: the player's opening.
   h.face=dx<0?-1:1
   if(!h.blade.on||h.t>=h.time)to(h,'rest',m.rest)
  }else if(h.state==='rest'&&f.phase2&&chains(f)[h.name]&&!h.chained&&h.t>=CHAIN_GAP&&h.t-dt<CHAIN_GAP&&Math.random()<(north(f)?CHAIN_CHANCE:RIDGE_CHAIN)){
   const list=chains(f)[h.name],next=list[Math.random()*list.length|0]
   h.chained=true;begin(h,f,r,next)
  }else if(h.t>=h.time+(h.state==='rest'&&h.chained?CHAIN_REST:0))to(h,'idle',h.state==='stagger'?.35:rest(f))
 }
 // The crescent keeps flying even while the King himself is stunned.
 function flight(r,dt,hurt){
  for(const f of r.foes){
   const h=f.hv
   if(!h)continue
   if(h.puff&&(h.puff.t+=dt)>.6)h.puff=null
   // Frozen or trapped in mid step: he is blown back into view, never stuck unseen.
   if(seen(f)<1&&(f.trap>0||f.stunned>0||r.buff?.[2]>0))to(h,'idle',.3)
   if(h.blade.on)bladeFlight(h.blade,h,f,r,dt,hurt)
   for(const s of h.shots){
   if(!s.on)continue
   const step=GALE_SPEED*dt
   s.x+=Math.cos(s.a)*step;s.y+=Math.sin(s.a)*step;s.far+=step
   const wall=r.qiPillar&&!r.qiPillar.shatter&&dist(s,r.qiPillar)<(r.qiPillar.r||32)+12
   const dec=r.qiDecoy&&!r.qiDecoy.shatter?r.qiDecoy:null
   if(wall||s.far>GALE_REACH)s.on=false
   else if(dec&&dist(s,dec)<GALE_RADIUS+8){dec.hp=Math.max(0,dec.hp-1);s.on=false}
   else if(dist(s,r)<GALE_RADIUS){
    // A dodge or Stone lets it pass through.
    if(!r.stone&&!(r.inv>0)&&!(r.dodge&&!r.dodge.tired)){hurtHero(f,r,h,hurt,s.power);s.on=false}
   }
   }
  }
 }
 // The thrown blade: out, a short hang, then home to his hand. It can hit once each way.
 // Hair Clones or a new Stone Decoy catch it and throw it back at him (his own blade beats him in the novel).
 function bladeFlight(b,h,f,r,dt,hurt){
  b.spin+=dt*(b.turned?26:19)
  if(b.turned||b.leg===2){
   const dx=f.x-b.x,dy=f.y-b.y,d=Math.hypot(dx,dy)||1,step=(b.turned?TURNED_SPEED:BLADE_BACK)*dt
   if(d<=step+22){
    b.on=false
    if(b.turned){
     to(h,'stagger',STAGGER_TIME);h.move=null;magicHit(f,f.max*TURNED_DAMAGE)
     if(r.mobFX){r.mobFX.shake=.12;r.mobFX.strength=4}
     r.callout={text:'HIS OWN BLADE!',col:'#8dffd6',t:1.3,x:f.x,y:f.y-76}
    }
    return
   }
   b.x+=dx/d*step;b.y+=dy/d*step
   if(b.turned)return
  }else if(b.leg===1){if((b.hang-=dt)<=0)b.leg=2}
  else{
   const step=BLADE_OUT*dt,ring=getCampArena(r)
   b.x+=Math.cos(b.a)*step;b.y+=Math.sin(b.a)*step;b.far+=step
   const wall=r.qiPillar&&!r.qiPillar.shatter&&dist(b,r.qiPillar)<(r.qiPillar.r||32)+12
   if(wall||b.far>=b.reach||ring&&Math.hypot(b.x-ring.x,b.y-ring.y)>ring.r){b.leg=1;b.hang=BLADE_HANG}
  }
  const leg=b.leg===2?1:0,dec=r.qiDecoy&&!r.qiDecoy.shatter?r.qiDecoy:null
  if(b.hit===leg)return
  if(dec&&dist(b,dec)<BLADE_RADIUS+8){dec.hp=Math.max(0,dec.hp-1);b.hit=leg}
  else if(dist(b,r)<BLADE_RADIUS&&!r.stone&&!(r.inv>0)&&!(r.dodge&&!r.dodge.tired)){hurtHero(f,r,h,hurt,MOVES.BLADE_THROW.power);b.hit=leg}
 }
 const taken=f=>f.hv?f.hv.state==='stagger'?STAGGER_DAMAGE:f.hv.state==='roar'||seen(f)<=.05?0:f.hv.state==='bare'?BARE_DAMAGE:1:1
 const tell=f=>f.hv?f.hv.state==='tell'||f.hv.state==='gap'?f.hv.move:f.hv.state==='roar'&&!f.hv.landed?ROAR_TELL:null:null
 // Used by the perfect-dodge bonus.
 // Gales and the thrown blade count when they are that close to Wukong, not for their whole flight.
 const imminent=f=>{
  const h=f.hv,near=onFirstMap()?PERFECT_WINDOW:.42,b=h?.blade
  if(!h||!run)return false
  const thrown=h.move?.shot?GALE_SPEED:h.move?.blade?BLADE_OUT:0,flight=thrown?Math.max(0,dist(f,run)-60)/thrown:0
  if((h.state==='tell'||h.state==='gap')&&h.time-h.t+flight<=near||h.state==='strike'&&!!h.move?.dash&&!h.landed)return true
  return h.shots.some(s=>s.on&&(run.x-s.x)*Math.cos(s.a)+(run.y-s.y)*Math.sin(s.a)>0&&dist(s,run)<GALE_RADIUS+GALE_SPEED*near)||
   b.on&&!b.turned&&b.hit!==(b.leg===2?1:0)&&dist(b,run)<BLADE_RADIUS+BLADE_OUT*near
 }

 function pose(f,r,P){
  const h=f.hv,t=r.fxTime||0,flash=f.flash>.04||f.anim?.flash
  P.lean=P.dx=0;P.still=true;P.flash=flash?1:0;P.alpha=r.travel?1:seen(f)
  if(!h||r.travel){
   P.file='havoc1';P.row=0;P.face=f.returning||r.travel?f.heading||1:Math.sign(r.x-f.x)||1
   P.frame=(f.moving||0)>.25?1+Math.floor((f.gait||0)*.6)%3:1;P.still=false;return
  }
  const m=h.move,s=h.state
  P.face=h.face
  // Phase 2 borrows the wide burning slash for his Cleave.
  const cleave2=h.name==='CLEAVE'&&f.phase2
  if(m){P.file=cleave2?'havoc2':m.file;P.row=cleave2?1:m.row}
  if(s==='tell'&&h.name==='WIND_STEP'){
   if(h.t<STEP_FADE){P.row=0;P.frame=1}
   else{P.frame=h.time-h.t>.16?0:1;P.dx=-5}
  }else if(s==='bare'){
   // Follow through, fists up while the blade is away, then a hand out to catch it.
   const home=h.blade.leg===2&&dist(h.blade,f)<120
   P.row=h.t<.22?0:1;P.frame=h.t<.22?3:home?1:0
  }else if(s==='fallen'){
   let i=0,left=h.t;const list=falls(f)
   while(i<list.length-1&&left>=list[i])left-=list[i++]
   P.file='havoc3';P.row=i<4?2:3;P.frame=i%4;P.flash=h.t<.09?1:0
   P.dx=i?-12:-12*Math.min(1,h.t/.2)
  }else if(s==='rest'&&m?.blade){P.row=1;P.frame=h.t<.2?2:3}
  else if(s==='tell'){
   P.frame=h.t<m.tell[0]?0:1;P.dx=-5*h.t/h.time
   if(h.time-h.t<.14)P.dx+=Math.sin(t*95)*1.5
  }else if(s==='strike'){P.frame=m.gap?1:2;P.dx=m.dash?0:8}
  else if(s==='gap')P.frame=2
  else if(s==='second')P.frame=3
  else if(s==='rest')P.frame=3
  else if(s==='roar'){P.file='havoc2';P.row=0;P.frame=h.t<.35?0:h.t<.75?1:h.t<ROAR_TIME+.15?2:3;if(P.frame===2)P.dx=Math.sin(t*80)*2}
  else if(s==='stagger'){P.file='havoc2';P.row=3;P.frame=h.t<.18?0:h.t<.42?1:h.t<STAGGER_TIME-.3?2:3}
  else if(s==='march'){P.file='havoc1';P.row=0;P.frame=1+Math.floor(h.t*6)%3;P.still=false}
  else if(flash){P.file='havoc2';P.row=3;P.frame=0}
  else if(f.phase2){P.file='havoc2';P.row=0;P.frame=Math.floor(t*3)%2;P.still=false}
  else{P.file='havoc1';P.row=0;P.frame=1+Math.floor(t*2.5)%2;P.still=false}
  // Until both sheets are in, use whichever one is.
  const need=MobAnim.load(P.file)
  if(!need.ready){
   const other=P.file==='havoc1'?'havoc2':'havoc1',down=s==='fallen'||s==='stagger'
   if(MobAnim.load(other).ready){P.file=other;P.row=down&&other==='havoc2'?3:0;P.frame=down&&other==='havoc2'?2:1}
  }
 }
 // Optional danger zones (DANGER_ZONES in app.js) and the roar's shockwave, under everyone's feet.
 function shape(g,m,h,f,k){
  g.beginPath()
  if(m.shape==='arc'){g.moveTo(f.x,f.y);g.arc(f.x,f.y,m.radius*k,h.a-m.arc,h.a+m.arc);g.closePath()}
  else if(m.shape==='circle')g.arc(m.reach?h.x:f.x,m.reach?h.y:f.y,m.radius*k,0,7)
  else{
   const u=Math.cos(h.a),v=Math.sin(h.a),w=m.width,l=m.radius*k
   g.moveTo(f.x-v*w,f.y+u*w);g.lineTo(f.x+u*l-v*w,f.y+v*l+u*w)
   g.lineTo(f.x+u*(l+w*.8),f.y+v*(l+w*.8))
   g.lineTo(f.x+u*l+v*w,f.y+v*l-u*w);g.lineTo(f.x+v*w,f.y-u*w);g.closePath()
  }
 }
 function ground(g,r){
  if(!r.foes)return
  // Once he is on both knees his broadsword lies beside him.
  if(r.fallen?.hv&&north(r.fallen)&&!r.fallen.hv.taken&&r.fallen.hv.t>=KNEES){
   const f=r.fallen,s=MobAnim.load('blade'),k=.36
   if(s.ready){g.save();g.translate(f.x+f.hv.face*34,f.y+40);g.scale(-f.hv.face,.62);g.rotate(.12);g.drawImage(s.tile,-s.frameW*k/2,-s.frameH*k/2,s.frameW*k,s.frameH*k);g.restore()}
  }
  for(const f of r.foes){
   const h=f.hv
   if(!h)continue
   const m=h.move
   if(north(f)&&!r.travel)wind(g,f,r)
   if(h.blade.on){g.fillStyle='#21112850';g.beginPath();g.ellipse(h.blade.x,h.blade.y+22,30,8,0,0,7);g.fill()}
   if(!DANGER_ZONES&&!(h.state==='roar'&&h.landed))continue
   if(h.state==='tell'||h.state==='gap'||h.state==='strike'||h.state==='second'){
    const q=h.state==='tell'||h.state==='gap'?Math.min(1,h.t/h.time):1,hot=h.state==='strike'||h.state==='second'
    if(m.dash&&hot)continue
    g.save()
    shape(g,m,h,f,1)
    g.fillStyle=hot?'#ff4a2c80':'#c4122a40';g.fill()
    g.strokeStyle=hot?'#ffd9a0':'#e8283cd0';g.lineWidth=hot?4:2.5;g.stroke()
    if(!hot){shape(g,m,h,f,Math.max(.05,q));g.fillStyle='#d3162e55';g.fill()}
    g.restore()
   }else if(h.state==='roar'){
    const q=Math.min(1,h.t/ROAR_TIME)
    g.save()
    if(DANGER_ZONES){g.beginPath();g.arc(f.x,f.y,ROAR_RADIUS,0,7);g.fillStyle='#c4122a36';g.fill();g.strokeStyle='#e8283cb0';g.lineWidth=2.5;g.stroke()}
    else g.globalAlpha=Math.max(0,1-(h.t-ROAR_TIME)/.4)
    g.beginPath();g.arc(f.x,f.y,ROAR_RADIUS*(h.landed?.25+(h.t-ROAR_TIME)*2.4:q),0,7)
    g.strokeStyle=h.landed?'#ffd9a0':'#ff5b3e';g.lineWidth=h.landed?6:5;g.stroke();g.restore()
   }
  }
 }
 // One soft painted puff, made once and reused for all of his smoke.
 let puffArt=null
 function puff(){
  if(puffArt?.width)return puffArt
  puffArt=SeaMemory.canvas();puffArt.width=puffArt.height=72
  const g=puffArt.getContext('2d')
  for(let i=0;i<16;i++){
   const a=i*2.4,d=i?5+(i*7%17):0,R=11+(i*5%9),x=36+Math.cos(a)*d,y=36+Math.sin(a)*d,k=g.createRadialGradient(x-2,y-3,1,x,y,R)
   k.addColorStop(0,i%4===1?'#5a3a3f70':'#2a1a2470');k.addColorStop(.6,'#1c111b48');k.addColorStop(1,'#1c111b00')
   g.fillStyle=k;g.fillRect(0,0,72,72)
  }
  return puffArt
 }
 function cloud(g,x,y,size,alpha){
  if(alpha<=.02)return
  const old=g.globalAlpha
  g.globalAlpha=old*Math.min(1,alpha);g.drawImage(puff(),x-size/2,y-size/2,size,size);g.globalAlpha=old
 }
 // Black wind around his feet, all through the northern fight.
 function wind(g,f,r){
  const t=r.fxTime||0,k=seen(f)*(f.phase2?1:.75)
  for(let i=0;i<7;i++){
   const a=t*1.9+i*.9
   cloud(g,f.x+Math.cos(a)*(34+i%3*6),f.y+30+Math.sin(a)*11,30+i%3*8,k*.75)
  }
 }
 // The column he leaves from, then the one that gathers where he will appear.
 function smoke(g,f,h){
  const column=(x,y,wide,alpha,turn)=>{
   if(alpha<=.02)return
   for(let i=0;i<18;i++){
    // Every third puff sits in the middle, so the column is solid; it leans and narrows as it rises.
    const u=i/17,a=turn+i*2.4,reach=i%3?wide*(1-.45*u)*(.6+.4*(i%4)/3):wide*.12
    cloud(g,x+Math.cos(a)*reach+Math.sin(u*3+turn*.4)*7,y+34-u*104+Math.sin(a)*7,(58-u*20)+i%4*7,alpha*(1-.35*u))
   }
   // Ribbons of wind and a few embers show the spin.
   g.save();g.lineCap='round'
   for(let i=0;i<5;i++){
    const a=turn*1.5+i*1.9,w=wide*(1.25-i*.14)
    g.globalAlpha=alpha*.55;g.strokeStyle=i%2?'#c8b7bd':'#1d1018';g.lineWidth=i%2?1.6:3.2
    g.beginPath();g.ellipse(x,y+28-i*21,w,w*.3,0,a,a+2.1);g.stroke()
   }
   g.fillStyle='#ff8a4a'
   for(let i=0;i<7;i++){
    const a=turn*1.7+i*.9;g.globalAlpha=alpha*(.5+.5*Math.sin(a*2))
    g.beginPath();g.arc(x+Math.cos(a)*wide*1.15,y+26-(i*17+turn*14)%100,1.7,0,7);g.fill()
   }
   g.restore()
  }
  if(h.state==='tell'&&h.name==='WIND_STEP'){
   if(h.t<STEP_FADE)column(f.x,f.y,34,h.t/STEP_FADE,h.t*9)
   else{
    const q=(h.t-STEP_FADE)/STEP_GONE,out=Math.max(0,h.t-STEP_FADE-STEP_GONE)/.26
    column(f.x,f.y,58-34*Math.min(1,q)+out*26,Math.min(1,.25+q*.8)*Math.max(0,1-out),h.t*9)
   }
  }
  if(h.puff){const q=h.puff.t/.6;column(h.puff.x,h.puff.y-q*16,34+q*40,1-q,2.7+q*2)}
 }
 function drawBlade(g,b){
  const s=MobAnim.load('blade'),k=.36
  g.save();g.translate(b.x,b.y-10)
  // Two fading copies behind it read as spin.
  for(let i=2;i>=0;i--){
   g.save();g.rotate(b.spin-i*.42);g.globalAlpha=[1,.34,.16][i]
   if(s.ready)g.drawImage(s.tile,-s.frameW*k/2,-s.frameH*k/2,s.frameW*k,s.frameH*k)
   else{g.fillStyle='#8b8580';g.fillRect(-38,-6,58,12);g.fillStyle='#4a2c22';g.fillRect(20,-3,18,6)}
   g.restore()
  }
  g.strokeStyle=b.turned?'#8dffd6aa':'#ffb27a88';g.lineWidth=2.5;g.lineCap='round'
  for(let i=0;i<2;i++){g.beginPath();g.arc(0,0,40,b.spin+i*Math.PI+.3,b.spin+i*Math.PI+1.5);g.stroke()}
  g.restore()
 }
 // The flying crescent and the Guillotine's blade glint, above everyone.
 function air(g,r){
  if(!r.foes)return
  for(const f of r.foes){
   const h=f.hv
   if(!h)continue
   smoke(g,f,h)
   if(h.blade.on)drawBlade(g,h.blade)
   for(const s of h.shots)if(s.on){
    const alpha=Math.min(1,(GALE_REACH-s.far)/90),pulse=78+4*Math.sin(s.far*.09)
    if(!MobAnim.gale(g,s.x,s.y,pulse,s.a,Math.max(.1,alpha))){
     g.save();g.translate(s.x,s.y);g.rotate(s.a);g.strokeStyle='#ff5b2e';g.lineWidth=9;g.beginPath();g.arc(-20,0,34,-1.1,1.1);g.stroke();g.restore()
    }
   }
   if(h.state==='tell'&&h.name==='GUILLOTINE'&&h.t>h.move.tell[0]){
    const u=(h.t-h.move.tell[0])/h.move.tell[1],d=5+15*Math.sin(Math.PI*Math.min(1,u*1.15))
    g.save();g.translate(f.x-h.face*30,f.y-63);g.rotate(u*1.4);g.fillStyle='#fff7d8';g.beginPath()
    for(let i=0;i<4;i++){g.lineTo(d,0);g.lineTo(d*.15,d*.15);g.rotate(Math.PI/2)}
    g.fill();g.restore()
   }
  }
 }
 return {MOVES,PLANS,NORTH_PLANS,seen,FURY,tick,flight,taken,tell,imminent,pose,ground,air,pick,begin,mind,fall,falling,KNEES}
})()
window.HavocBoss=HavocBoss
