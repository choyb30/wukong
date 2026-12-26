// Small things that happen on the long roads of Map 1 (Hayden's pick, 2026-12-26: the walks felt empty).
// Four events, each once, each beside the road and free to walk past:
//  robbers  the raft road: two raiders rob a peach cart             ball    village road: two children lost their ball
//  lookout  the path north (quest 9): two guards and a stolen chest scout   the snow (quest 9): a scout who got away
// The two paths themselves are 'crossing' and 'northpath' in PATHS (map-match.js); `follow` keeps the guiding wind on them.
// Save: ids 136 to 139 in the checkpoint's collected list. Art: tools/pack-road-life.py. Test: tools/road-life-test.js.
const RoadLife=(()=>{
 // ===== ROAD LIFE TUNING (map steps, seconds) =====
 const ID={robbers:136,ball:137,lookout:138,scout:139}
 // Where each one is: beside which road, near which point of it, and how far off it (x, y).
 const AT={robbers:['shrine',10051,22710,0,-84],ball:['map-crossing',16700,16800,70,-85],lookout:['map-northpath',14570,12250,255,20],scout:['map-northpath',15070,6400,-112,0]}
 const ROOM={robbers:120,ball:130,lookout:175,scout:105}  // trees and rocks stay this far away
 const COPPER=15,LOOT=20                                  // from the cart's owner, and in the chest
 const HP=26                                              // a robber's or guard's health before it follows your strength
 const START=96                                           // the robbers turn on him from this close
 // The ball
 const BALL_AT=[-330,150],KICK=1.55,DRAG=1.5,CAUGHT=74,LOST=950,HELP=.75   // where it lies, how hard he kicks, how fast it slows, how close to the children counts, HELP = a kick roughly their way goes to them (radians)
 // The lookout: he looks at the road, then away, and hears running feet
 const SIGHT=175,HALF=.5,NOTICE=.75,HEAR=165,LOUD=165,LOOK=2.4,AWAY=3.4,QUIET=250,BEHIND=50   // QUIET = the careful wide stick starts this close
 const CHEST=[96,-52],SLEEPER=[88,46],WATCH=[-72,-14]     // measured from the fire
 const SHARP=1.35                                         // what the scout tells him: guards of quest 9 need this much longer to notice
 // ================================
 const RECT={cart:[0,0,96,130],chest:[100,0,118,110],camp:[222,0,200,180],ball:[426,0,60,60],peach:[490,0,42,40],sled:[536,0,229,150]}
 const art=SeaMemory.image(),load=()=>{if(!art.src)art.src='art/road-life.webp'}
 let places=null
 const gap=(a,x,y)=>Math.hypot(a.x-x,a.y-y)
 // Before the scenery grows (mapBuild): each event gets its clearing.
 function setup(w){
  places={w}
  for(const [k,[road,x,y,dx,dy]] of Object.entries(AT)){
   const pts=w.spurs.filter(s=>s.to===road).flatMap(s=>s.pts);if(!pts.length)continue
   const p=pts.reduce((m,q)=>gap(q,x,y)<gap(m,x,y)?q:m)
   places[k]={x:p.x+dx,y:p.y+dy,road:p};w.clearings.push({x:p.x+dx,y:p.y+dy,r:ROOM[k]})
  }
 }
 const here=r=>!!(places&&r?.land?.wild===places.w&&r.land.route&&!r.ravine&&!r.subzone&&!r.hall&&!r.den&&!r.mini)
 const done=(r,k)=>r.collected.includes(ID[k])
 const wave=r=>r.travel?r.wave:r.wave-1                   // a fight counts one ahead
 // When each one can be met.
 const due={
  robbers:r=>r.fighter?Fighter.ready(r.fighter):true,
  ball:r=>!r.fighter&&wave(r)>=2,
  lookout:r=>!r.fighter&&wave(r)===8,
  scout:r=>!r.fighter&&wave(r)===8
 }
 // After the raid the village is empty: only the ball still lies there.
 const raided=r=>MonkeyVillage.stage(r)===3&&wave(r)<10&&!(db.wins>0)
 const state=r=>r.roadLife||(r.roadLife={live:{}})
 // Shown until it is over, and afterwards until he has walked away from it.
 const shown=(r,k)=>places[k]&&(done(r,k)?!!state(r).live[k]:due[k](r))
 const near=(r,k,d)=>gap(places[k],r.px,r.py)<d
 function finish(r,k,text,gain){
  r.collected.push(ID[k]);state(r).live[k]=true
  if(gain&&!freeMode&&!mountainReplay){for(const [n,v] of Object.entries(gain))db.satchel[n]=(db.satchel[n]||0)+v;persist()}
  r.message=text;r.notice=r.time+4.2;saveQuest(r)
 }
 const say=(r,text,s=3.6)=>{r.message=text;r.notice=r.time+s}
 const fighters=(units,spots,o,skin)=>{const f=roamFoes(2,HP);f.forEach((m,i)=>Object.assign(m,{x:o.x+spots[i][0],y:o.y+spots[i][1],faceAngle:Math.PI/2},skin?{skin}:{unit:units[i]}));return f}

 // ---- Every step on the map (from explore). True when a fight has started. ----
 function tick(r,dt){
  if(!here(r)||!r.travel)return false
  const s=state(r)
  for(const k in ID){
   if(!places[k])continue
   if(s.live[k]&&!near(r,k,900))delete s.live[k]
   if(shown(r,k)&&near(r,k,k==='ball'?1500:760)){load();if(does[k](r,s,dt))return true}
  }
  return false
 }
 const does={
  robbers(r,s){
   if(done(r,'robbers'))return
   const o=places.robbers
   s.men||=fighters(['Raider','Raider'],[[-62,14],[64,20]],o)
   if(near(r,'robbers',330)&&!s.cried){s.cried=1;say(r,'“Help! They are taking the troop’s peaches!”')}
   if(r.time>(s.wait||0)&&s.men.some(f=>gap(f,r.px,r.py)<START)){
    const foes=s.men;s.men=null
    engageRoam(r,{cx:o.x,cy:o.y+40,road:'robbers',foes});return true
   }
  },
  ball(r,s,dt){
   const o=places.ball
   s.ball||={x:o.x+BALL_AT[0],y:o.y+BALL_AT[1],vx:0,vy:0,turn:0}
   const b=s.ball
   if(raided(r)){if(gap(b,r.px,r.py)<150&&!s.sad&&!done(r,'ball')){s.sad=1;say(r,'The children’s ball. Nobody is here to play with it.')}}
   else if(!done(r,'ball')){
    if(near(r,'ball',240)&&!s.asked){s.asked=1;say(r,'“Our ball rolled down past the path! Can you kick it back to us?”',4.6)}
    const d=gap(b,r.px,r.py)
    if(d<27&&r.time>(b.wait||0)){
     // Away from his feet, mostly the way he runs. Roughly towards the children is good enough.
     const h=r.walk?r.heading??0:Math.atan2(b.y-r.py,b.x-r.px),k=Math.atan2(b.y-r.py,b.x-r.px)
     let a=Math.atan2(Math.sin(h)*1.4+Math.sin(k),Math.cos(h)*1.4+Math.cos(k))
     const home=Math.atan2(o.y+18-b.y,o.x-b.x),off=Math.atan2(Math.sin(home-a),Math.cos(home-a))
     if(Math.abs(off)<HELP)a=home
     const v=MAP_RUN*KICK*(r.dodge?1.35:1);b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.wait=r.time+.3
     try{ArenaMist.playSFX('hit')}catch{}
    }
    if(gap(b,o.x,o.y+10)<CAUGHT){b.vx=b.vy=0;s.happy=r.time;finish(r,'ball','“You got it! Thank you!” · +2 berries',{berries:2})}
    else if(gap(b,o.x,o.y)>LOST){Object.assign(b,{x:o.x+BALL_AT[0],y:o.y+BALL_AT[1],vx:0,vy:0})}
   }
   const step=Math.min(dt,.05),x=b.x+b.vx*step,y=b.y+b.vy*step
   if(b.vx||b.vy){
    if(r.land.solid(x,b.y))b.vx*=-.6;else b.x=x
    if(r.land.solid(b.x,y))b.vy*=-.6;else b.y=y
    b.turn+=Math.hypot(b.vx,b.vy)*step/12*(Math.sign(b.vx)||1)
    const k=Math.exp(-DRAG*step);b.vx*=k;b.vy*=k;if(Math.hypot(b.vx,b.vy)<14)b.vx=b.vy=0
   }
  },
  lookout(r,s,dt){
   if(done(r,'lookout'))return
   const o=places.lookout,g=s.guard||={seen:0,t:0,grace:1.2,down:0,look:Math.PI,out:0}
   if(g.down>1)return                                   // both beaten: only the chest is left
   const u=r.px-o.x,v=r.py-o.y,d=Math.hypot(u-WATCH[0],v-WATCH[1])
   if(Math.hypot(u,v)<400&&!s.warned){s.warned=1;say(r,'Two of Havoc’s guards, and a chest from the village. They have not seen you.',4.6)}
   const pace=g.at&&dt>0?Math.hypot(u-g.at[0],v-g.at[1])/dt:0;g.at=[u,v];g.grace=Math.max(0,g.grace-dt)
   const loud=!g.grace&&(r.dodge||pace>LOUD&&pace<900)&&Math.hypot(u,v)<HEAR
   if(!g.down){
    // He watches the road for a while, then turns south, past the fire. The chest is behind his back.
    g.t=(g.t+dt)%(LOOK+AWAY);const to=g.seen>.4?Math.atan2(v-WATCH[1],u-WATCH[0]):g.t<LOOK?Math.PI+Math.sin(g.t*2.6)*.5:1.1
    let turn=to-g.look;turn=Math.atan2(Math.sin(turn),Math.cos(turn));g.look+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4)
    let off=Math.atan2(v-WATCH[1],u-WATCH[0])-g.look;off=Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))
    const sees=!g.grace&&d<SIGHT&&off<HALF
    g.seen=sees?g.seen+dt/(NOTICE*(.5+.5*d/SIGHT)):Math.max(0,g.seen-dt*.6)
    g.back=d<BEHIND&&!sees&&g.seen<.3
    if(g.back&&(r.punch||r.swing>.9)){knock(r,g);return}
   }
   g.ear=loud?(g.ear||0)+dt:Math.max(0,(g.ear||0)-dt)
   if(g.seen>=1||g.ear>.22||(r.punch&&Math.hypot(u-SLEEPER[0],v-SLEEPER[1])<60)){
    const foes=fighters(null,g.down?[SLEEPER,[150,-90]]:[WATCH,SLEEPER],o,'Watchman');if(g.down)foes.length=1
    s.guard=null
    engageRoam(r,{cx:o.x,cy:o.y,road:'lookout',foes});gameHUD.banner?.('Caught!','They guard the chest');return true
   }
  },
  scout(r,s){
   if(!done(r,'scout')&&near(r,'scout',230)&&!s.called){s.called=1;say(r,'“Psst! Over here. Keep your head down.”')}
  }
 }
 function knock(r,g){g.down=1;g.fell=r.time;g.seen=0;g.back=false;say(r,'Guard down · He never saw you',2);try{ArenaMist.playSFX('hit')}catch{}}

 // ---- The big button ----
 const chest=r=>shown(r,'lookout')&&!done(r,'lookout')&&Math.hypot(r.px-places.lookout.x-CHEST[0],r.py-places.lookout.y-CHEST[1])<58
 const scout=r=>shown(r,'scout')&&!done(r,'scout')&&near(r,'scout',84)
 function prompt(r){
  if(!here(r)||!r.travel||r.travel.full)return ''
  return shown(r,'lookout')&&!done(r,'lookout')&&r.roadLife?.guard?.back?'Knock him out':chest(r)?'Open chest':scout(r)?'Talk · Scout':''
 }
 function act(r){
  const p=prompt(r)
  if(p==='Knock him out')knock(r,r.roadLife.guard)
  else if(p==='Open chest')finish(r,'lookout','The village’s own chest · +'+LOOT+' copper',{copper:LOOT})
  else if(p)talkScout(r)
  else return false
  return true
 }
 function talkScout(r){
  trailPause()
  const n=brewsLeft(r),line='“I broke loose from their sled, but my leg is no good. I watched those guards all night. I can tell you how they look round.”'
  const give=()=>{
   if(run===r&&!done(r,'scout')&&brewsLeft(r)>0){setBrewsUsed(r,brewsUsed(r)+1);finish(r,'scout','“Go when they turn, and walk, never run.” · Guards notice you later')}
   trailResume()
  }
  trailCard('ON THE ROAD','The hurt scout',line+(n?'':'<br>You have no brew left. Keep a vow and come back.'),[...(n?[['Give him a brew',give,true]]:[]),['Leave',trailResume]])
 }

 // ---- After a fight (from roamDone in app.js). Beaten in the foothills he wakes at a shrine instead, and the robbers are back. ----
 function fought(r,won,k){
  const s=state(r)
  if(k==='robbers'){
   if(won)finish(r,k,'“For you, with thanks from the troop!” · +'+COPPER+' copper · +35 HP',{copper:COPPER})
   else{s.men=null;s.wait=r.time+3}
  }else if(won){s.guard={down:2};say(r,'The guards are beaten · The chest is yours')}
  else{s.guard=null;s.warned=0;r.px=places.lookout.road.x;r.py=places.lookout.road.y}
 }

 // ---- Quiet walking near the lookout (north-road.js draws the wide stick) ----
 const sneaking=r=>here(r)&&!!r.travel&&shown(r,'lookout')&&!done(r,'lookout')&&(r.roadLife?.guard?.down||0)<2&&near(r,'lookout',QUIET)
 const sharp=r=>r.collected.includes(ID.scout)?SHARP:1

 // ---- The guiding wind keeps to the two new paths when they lead the right way ----
 const nearest=(P,x,y)=>{let k=0,d=1e9;for(let i=0;i<P.length;i++){const q=Math.hypot(P[i].x-x,P[i].y-y);if(q<d){d=q;k=i}}return [k,d]}
 function follow(r,x,y){
  const w=r.land?.wild;if(!w||places?.w!==w||r.fighter)return null
  const far=Math.hypot(x-r.px,y-r.py);if(far<350)return null
  for(const to of ['map-crossing','map-northpath']){
   const P=w.spurs.find(s=>s.to===to)?.pts;if(!P)continue
   const [i,off]=nearest(P,r.px,r.py),[j,end]=nearest(P,x,y);if(off>700||i===j)continue
   const way=Math.sign(j-i);let len=0;for(let k=i;k!==j;k+=way)len+=Math.hypot(P[k+way].x-P[k].x,P[k+way].y-P[k].y)
   if(len<300||off+len+end>far*1.18+120||far-end<(off+len)*.6)continue   // it has to bring him nearer
   // A point on the path a little ahead of him.
   let k=i,go=Math.max(60,190-off);while(k!==j&&go>0){go-=Math.hypot(P[k+way].x-P[k].x,P[k+way].y-P[k].y);k+=way}
   return P[k]
  }
  return null
 }

 // ---- Drawing: called from propsView, behind Wukong (front false), before him (true), or all at once in a fight ----
 function thing(g,n,x,y,size,shadow=.42){
  const [sx,sy,w,h]=RECT[n],k=size/h
  if(shadow){g.fillStyle='#21182a3c';g.beginPath();g.ellipse(x,y-2,w*k*shadow,Math.max(3,size*.1),0,0,7);g.fill()}
  g.drawImage(art,sx,sy,w,h,x-w*k/2,y-size,w*k,size)
 }
 let glow=null
 function fire(g,x,y,t){
  if(!glow){glow=SeaMemory.canvas();glow.width=glow.height=128;const b=glow.getContext('2d'),l=b.createRadialGradient(64,64,0,64,64,64);l.addColorStop(0,'#ffd27acc');l.addColorStop(.35,'#ff9a3c66');l.addColorStop(1,'#ff8a2000');b.fillStyle=l;b.fillRect(0,0,128,128)}
  const k=1+Math.sin(t*9)*.05+Math.sin(t*23)*.03
  g.drawImage(glow,x-85*k,y-62*k,170*k,124*k);g.drawImage(glow,x-17,y-26*k,34,36*k)
  for(let i=0;i<4;i++){const q=(t*.5+i*.27)%1;g.globalAlpha=1-q;g.fillStyle='#ffc46b';g.beginPath();g.arc(x+Math.sin(q*6+i*2)*7,y-8-q*44,1.5,0,7);g.fill()}
  g.globalAlpha=1
 }
 function bubble(g,x,y,text,k){
  g.fillStyle='#1b1410d8';g.beginPath();g.arc(x,y,12,0,7);g.fill();g.lineWidth=3.5;g.strokeStyle=k>.6?'#ff5136':'#ffc04a';g.beginPath();g.arc(x,y,12,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,k));g.stroke()
  g.fillStyle='#fff4d0';g.font='bold 16px system-ui';g.textAlign='center';g.fillText(text,x,y+6)
 }
 function items(r,t){
  const s=state(r),list=[],put=(x,y,f)=>list.push([y,g=>f(g,x,y)]),fight=r.roam?.pack.road
  const seen=k=>shown(r,k)&&gap(places[k],r.cam?.x??r.px,r.cam?.y??r.py)<gameHUD.height/2+gameHUD.wing+(k==='ball'?560:260)
  if(seen('robbers')){
   const {x,y}=places.robbers,ok=done(r,'robbers')
   put(x,y,(g,x,y)=>thing(g,'cart',x,y,54))
   put(x-26,y+26,(g,x,y)=>{if(!ok)thing(g,'peach',x,y,15)});put(x+20,y+32,(g,x,y)=>{if(!ok)thing(g,'peach',x,y,15)})
   put(x+2,y-52,(g,x,y)=>Troop.draw(g,'keeper',x+34,y+26,{face:r.px<x?-1:1,special:ok,time:t}))
   if(r.travel&&!ok&&s.men){const viewer={x:r.px,fxTime:r.fxTime,buff:r.buff};for(const f of s.men)put(f.x,f.y,()=>drawFoe(f,viewer))}
  }
  if(seen('ball')){
   const {x,y}=places.ball,ok=done(r,'ball'),hop=i=>ok&&t-(s.happy||0)<30?Math.abs(Math.sin(t*6+i))*7:0
   if(s.ball)put(s.ball.x,s.ball.y,(g,x,y)=>{g.fillStyle='#21182a3c';g.beginPath();g.ellipse(x,y,9,3.4,0,0,7);g.fill();g.save();g.translate(x,y-9);g.rotate(s.ball.turn);g.drawImage(art,...RECT.ball,-10,-10,20,20);g.restore()})
   if(!raided(r)||ok)for(const [who,dx,dy,i] of [['pale',-24,0,0],['brown',26,8,2]])put(x+dx,y+dy,(g,x,y)=>Troop.draw(g,who,x,y-hop(i),{face:(s.ball?.x??r.px)<x?-1:1,time:t+i}))
  }
  if(seen('lookout')){
   const {x,y}=places.lookout,g0=s.guard,open=done(r,'lookout')
   put(x,y-20,(g)=>{thing(g,'camp',x,y+34,82,0);fire(g,x,y-6,t)})
   if(!open)put(x+CHEST[0],y+CHEST[1],(g,x,y)=>{thing(g,'chest',x,y,36);if(r.travel)glint(r,{x,y},x-r.px+200+10,0)})
   if(!fight&&g0?.down!==2&&!open){
    const pose=NorthRoad.pose,w=[x+WATCH[0],y+WATCH[1]],z=[x+SLEEPER[0],y+SLEEPER[1]]
    put(...z,(g,x,y)=>{pose(g,x,y,6,1,1);for(let i=0;i<3;i++){const q=(t*.35+i/3)%1;g.globalAlpha=(1-q)*.9;g.fillStyle='#fff6d8';g.strokeStyle='#3a2a1a';g.lineWidth=2.5;g.font='bold '+(9+q*7)+'px system-ui';g.textAlign='center';g.strokeText('z',x+8+q*16,y-22-q*30);g.fillText('z',x+8+q*16,y-22-q*30)}g.globalAlpha=1})
    put(...w,(g,x,y)=>{
     if(g0?.down)return pose(g,x,y+4,6,1,-1)
     const look=g0?.look??Math.PI,k=g0?.seen||0
     if(!open)cone(g,x,y+6,look,k)
     pose(g,x,y,6,k>.55?0:2,Math.cos(look)<0?-1:1);if(k>.03)bubble(g,x,y-76,'!',k)
     if(g0?.back){g.strokeStyle='#9ef6ff';g.lineWidth=2;g.beginPath();g.ellipse(x,y+4,26,8,0,0,7);g.stroke()}
    })
   }
  }
  if(seen('scout')){
   const {x,y}=places.scout
   put(x-66,y+34,(g,x,y)=>thing(g,'sled',x,y,56,0))
   put(x,y,(g,x,y)=>Troop.draw(g,'scout',x,y,{face:r.px<x?-1:1,special:true,time:t}))
  }
  return list.sort((a,b)=>a[0]-b[0])
 }
 function cone(g,x,y,look,k){
  const l=g.createRadialGradient(x,y,10,x,y,SIGHT),col=k>.02?'255,'+Math.round(120-90*Math.min(1,k))+',40':'255,170,60'
  l.addColorStop(0,'rgba('+col+',.5)');l.addColorStop(1,'rgba('+col+',.16)')
  g.save();g.beginPath();g.moveTo(x,y);g.arc(x,y,SIGHT,look-HALF,look+HALF);g.closePath();g.fillStyle=l;g.fill();g.restore()
 }
 function draw(g,r,cy,front){
  if(!here(r))return
  if(!art.naturalWidth)return
  g.save();g.translate(200-r.px,cy-r.py)
  for(const [y,f] of items(r,r.fxTime||r.time||0))if(front===undefined||(y>r.py)===front){g.save();f(g);g.restore()}
  g.restore()
 }
 // The cart, the fire, the chest and the sled are solid.
 function solid(x,y){
  const r=run;if(!here(r)||!r.travel)return false
  const box=(k,dx,dy,w,h)=>{const o=places[k];return o&&Math.abs(x-o.x-dx)<w&&y<o.y+dy+4&&y>o.y+dy-h&&shown(r,k)}
  return box('robbers',0,0,26,22)||box('lookout',0,14,34,40)||!done(r,'lookout')&&box('lookout',CHEST[0],CHEST[1],24,18)||box('scout',-66,30,40,22)
 }
 return {setup,tick,fought,prompt,act,draw,solid,follow,sneaking,sharp,ID,at:k=>places?.[k],shown,get done(){return k=>done(run,k)}}
})()
window.RoadLife=RoadLife
