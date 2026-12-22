// Demon King of Havoc: a two-phase boss brain. Used at foothill stage 10 and in quest 10.
// Loop: idle or march, pick an attack, telegraph (frames 1-2), strike (3), recover (4).
const HavocBoss=(()=>{
 // ===== HAVOC TUNING (seconds, game units, damage multipliers) =====
 const PAUSE=.6            // rest between attacks in phase 1
 const PHASE2_PAUSE=.8     // phase 2 rests are this fraction of phase 1 (20% shorter)
 const WALK_SPEED=112
 const CLOSE=118,MID=205   // distance bands for choosing an attack
 const FURY=60             // seconds before his damage rises to x2.5
 const STAGGER_TIME=2.5,STAGGER_DAMAGE=1.5
 const ROAR_TIME=1.15,ROAR_RADIUS=150,ROAR_PUSH=95
 const GALE_SPEED=330,GALE_REACH=520,GALE_RADIUS=27
 // tell = [frame 1, frame 2] seconds, hit = how long the blow can land.
 const MOVES={
  BACKHAND:  {label:'Backhand',  file:'havoc1',row:2,tell:[.2,.24], hit:.12,rest:.42,shape:'arc',radius:122,arc:1.2,power:1},
  CLEAVE:    {label:'Cleave',    file:'havoc1',row:2,tell:[.4,.32], hit:.14,rest:.6, shape:'arc',radius:138,arc:1.5,power:1.35},
  SLAM:      {label:'Slam',      file:'havoc1',row:1,tell:[.45,.4], hit:.14,rest:.62,shape:'circle',radius:72,reach:190,power:1.4},
  GUILLOTINE:{label:'Guillotine',file:'havoc1',row:1,tell:[.32,.65],hit:.15,rest:.9, shape:'line',radius:205,width:27,power:1.8},
  WIND_RUSH: {label:'Wind rush', file:'havoc1',row:3,tell:[.4,.24], hit:.28,rest:.5, shape:'line',radius:270,width:30,power:1.3,dash:true},
  GALE_SLASH:{label:'Gale slash',file:'havoc2',row:1,tell:[.32,.3], hit:.14,rest:.48,shape:'line',radius:300,width:24,power:1.15,shot:true},
  TEMPEST:   {label:'Tempest',   file:'havoc2',row:2,tell:[.6,0],   hit:.15,rest:.55,shape:'circle',radius:122,power:.95,gap:.35}
 }
 const PLANS={
  1:{close:[['BACKHAND',40],['CLEAVE',35],['GUILLOTINE',25]],
     mid:[['MARCH',50],['SLAM',30],['GUILLOTINE',20]],
     far:[['WIND_RUSH',70],['MARCH',30]]},
  2:{close:[['TEMPEST',30],['GUILLOTINE',30],['BACKHAND',25],['CLEAVE',15]],
     mid:[['GALE_SLASH',45],['WIND_RUSH',35],['SLAM',20]],
     far:[['GALE_SLASH',45],['WIND_RUSH',35],['SLAM',20]]}
 }
 const ROAR_TELL={label:'Roar'}
 function mind(f,r){
  if(!f.hv){
   f.hv={state:'idle',t:0,time:.9,move:null,name:'',a:0,face:f.x<r.x?1:-1,x:f.x,y:f.y,ox:f.x,oy:f.y,last:'',before:'',
    landed:false,stop:0,roared:!!f.phase2&&!f.unit,clones:r.buff?.[1]||0,decoy:r.qiDecoy||null,
    shot:{on:false,x:0,y:0,a:0,far:0,power:1}}
   MobAnim.load('havoc1');MobAnim.load('havoc2');MobAnim.load('gale')
  }
  return f.hv
 }
 function to(h,state,time){h.state=state;h.t=0;h.time=time}
 // Weighted choice that never repeats the last attack, or marches twice running.
 function pick(h,phase,d,roll=Math.random()){
  const list=PLANS[phase][d<CLOSE?'close':d<MID?'mid':'far']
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
  const m=h.move,dx=r.x-f.x,dy=r.y-f.y,d=Math.hypot(dx,dy)||1
  h.a=Math.atan2(dy,dx);h.face=dx<0?-1:1
  const reach=m.reach?Math.min(m.reach,d):m.radius
  h.x=f.x+Math.cos(h.a)*reach;h.y=f.y+Math.sin(h.a)*reach
 }
 const rest=(f)=>PAUSE*(f.phase2?PHASE2_PAUSE:1)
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
  if(r.fighter&&!r.roam&&!m.shot)FortArt.impact(r,f,m.shape==='line'?70:m.radius)
  if(m.shot){
   const s=h.shot
   s.on=true;s.a=h.a;s.far=0;s.power=m.power;s.x=f.x+Math.cos(h.a)*34;s.y=f.y+Math.sin(h.a)*34
  }
  if(h.name==='SLAM')r.hazards.push({x:h.x,y:h.y,radius:26,life:2.2,effect:'ember',flat:true})
 }
 function roar(h,f){h.roared=true;f.phase2=true;h.last=h.before='';h.move=null;h.landed=false;to(h,'roar',ROAR_TIME+.35)}
 function tick(f,r,dt,hurt){
  const h=mind(f,r)
  // A new Hair Clones cast or Stone Decoy during the blade glint breaks the Guillotine.
  const clones=r.buff?.[1]||0,trick=clones>h.clones||!!r.qiDecoy&&r.qiDecoy!==h.decoy
  h.clones=clones;h.decoy=r.qiDecoy||null
  if(trick&&h.state==='tell'&&h.name==='GUILLOTINE'&&h.t>=h.move.tell[0]){
   to(h,'stagger',STAGGER_TIME);h.move=null
   r.callout={text:'STAGGERED!',col:'#8dffd6',t:1.1,x:f.x,y:f.y-76}
   return
  }
  if(!h.roared&&(f.phase2||f.hp<=f.max/2)){roar(h,f);return}
  if(h.stop>0){h.stop-=dt;return}
  h.t+=dt
  const dx=r.x-f.x,dy=r.y-f.y,d=Math.hypot(dx,dy)||1,m=h.move
  if(h.state==='idle'){
   h.face=dx<0?-1:1
   if(h.t>=h.time)begin(h,f,r,pick(h,f.phase2?2:1,d))
  }else if(h.state==='march'){
   h.face=dx<0?-1:1
   if(d>62){f.x=clampX(f.x+dx/d*WALK_SPEED*dt);f.y=clampY(f.y+dy/d*WALK_SPEED*dt)}
   if(h.t>=h.time||d<92)to(h,'idle',.12)
  }else if(h.state==='tell'){
   // He follows the player during the first frame, then the danger zone is locked.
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
   }else if(!m.shot&&!h.landed&&inside(h,f,r)){h.landed=true;hurtHero(f,r,h,hurt,m.power)}
   if(h.t>=h.time)to(h,m.gap?'gap':'rest',m.gap||m.rest)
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
  }else if(h.t>=h.time)to(h,'idle',h.state==='stagger'?.35:rest(f))
 }
 // The crescent keeps flying even while the King himself is stunned.
 function flight(r,dt,hurt){
  for(const f of r.foes){
   const s=f.hv?.shot
   if(!s?.on)continue
   const step=GALE_SPEED*dt
   s.x+=Math.cos(s.a)*step;s.y+=Math.sin(s.a)*step;s.far+=step
   const wall=r.qiPillar&&!r.qiPillar.shatter&&dist(s,r.qiPillar)<(r.qiPillar.r||32)+12
   const dec=r.qiDecoy&&!r.qiDecoy.shatter?r.qiDecoy:null
   if(wall||s.far>GALE_REACH)s.on=false
   else if(dec&&dist(s,dec)<GALE_RADIUS+8){dec.hp=Math.max(0,dec.hp-1);s.on=false}
   else if(dist(s,r)<GALE_RADIUS){
    // A dodge or Stone lets it pass through.
    if(!r.stone&&!(r.inv>0)&&!r.dodge){hurtHero(f,r,f.hv,hurt,s.power);s.on=false}
   }
  }
 }
 const taken=f=>f.hv?f.hv.state==='stagger'?STAGGER_DAMAGE:f.hv.state==='roar'?0:1:1
 const tell=f=>f.hv?f.hv.state==='tell'||f.hv.state==='gap'?f.hv.move:f.hv.state==='roar'&&!f.hv.landed?ROAR_TELL:null:null
 // Used by the perfect-dodge bonus.
 const imminent=f=>{const h=f.hv;return !!h&&((h.state==='tell'||h.state==='gap')&&h.time-h.t<=.42||h.state==='strike'&&!!h.move.dash||h.shot.on)}

 function pose(f,r,P){
  const h=f.hv,t=r.fxTime||0,flash=f.flash>.04||f.anim?.flash
  P.lean=P.dx=0;P.still=true;P.flash=flash?1:0
  if(!h||r.travel){
   P.file='havoc1';P.row=0;P.face=f.returning||r.travel?f.heading||1:Math.sign(r.x-f.x)||1
   P.frame=(f.moving||0)>.25?1+Math.floor((f.gait||0)*.6)%3:1;P.still=false;return
  }
  const m=h.move,s=h.state
  P.face=h.face
  // Phase 2 borrows the wide burning slash for his Cleave.
  const cleave2=h.name==='CLEAVE'&&f.phase2
  if(m){P.file=cleave2?'havoc2':m.file;P.row=cleave2?1:m.row}
  if(s==='tell'){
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
   const other=P.file==='havoc1'?'havoc2':'havoc1'
   if(MobAnim.load(other).ready){P.file=other;P.row=0;P.frame=1}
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
  for(const f of r.foes){
   const h=f.hv
   if(!h)continue
   const m=h.move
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
 // The flying crescent and the Guillotine's blade glint, above everyone.
 function air(g,r){
  if(!r.foes)return
  for(const f of r.foes){
   const h=f.hv
   if(!h)continue
   const s=h.shot
   if(s.on){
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
 return {MOVES,PLANS,FURY,tick,flight,taken,tell,imminent,pose,ground,air,pick,begin,mind}
})()
window.HavocBoss=HavocBoss
