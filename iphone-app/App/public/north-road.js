// Quest 9, "The road north": Havoc's guard post across the north road.
// Follow the drag marks, slip past the guards (or knock them out from behind), open two cages and leave by the east gate.
// Drawn with the snow camp's art (SnowCamp.kit). Loaded after snow-camp.js. Test: tools/north-road-test.js
const NorthRoad=(()=>{
 // ===== NORTH ROAD TUNING (game units, seconds) =====
 const SIGHT=190,HALF=.5                   // how far a guard sees, and half the width of his view (radians)
 const NOTICE=[.3,.75]                       // time to be noticed: right in front of him, and at the edge of his sight
 const STRIDE=34                            // ground covered by one full walk of eight pictures; higher is slower legs
 const PACE=50,PAUSE=1.7                   // guards' walking speed, and how long they look round at each end
 const REACH=52                            // how close you must be to knock a guard out
 const BEHIND=1.75                         // angle from his face that counts as behind (radians, 3.14 = straight behind)
 const HIDE=37                             // size of a hiding spot
 const OPEN_TIME=1.3                       // time to break a lock; moving away stops it
 const PEBBLE_TIME=5,PEBBLE_REACH=330      // how long a pebble holds a guard's eye, and how far away he hears it
 const HEAR=150,EAR=.1,SPIN=8            // how far running carries (walking is silent), how long until he reacts, how fast he spins round
 const CATCH=70                            // once he stares at you, this close he keeps noticing even if you slip round him
 const LISTEN=1.6,ALERT=.6                 // how long he keeps looking where the noise came from, and how long after it nobody can knock him out
 const WALK=100,LOUD=150                   // walking speed inside the post, and the speed that counts as running (a full run is 210)
 const STICK={walk:34,max:52}              // the thumb inside this ring walks, outside it runs
 const HELPERS=1                           // guards who come running when one rings his bell (an imp always comes)
 // Ids kept in the save's collected list
 const DOWN=[183,184,185,186,189],FREED=[187,188]
 // ===== THE POST (measured from its north-west corner) =====
 const W=940,H=700
 const roadAt=u=>230+u*.2776               // the road runs straight through it
 const WEST=roadAt(0),EAST=roadAt(W),GAP=44
 const SHRINE={x:-265,y:365,name:'the North Road Shrine'}
 const GUARDS=[[[200,roadAt(200)],[420,roadAt(420)]],[[370,172],[650,172]],[[450,630],[850,630]],[[835,235],[835,415]],[[730,roadAt(730)+8],[540,roadAt(540)+8]]]
 const CAGES=[{x:470,y:98,who:['brown','pale']},{x:690,y:574,who:['elder']}]
 const HIDES=[[118,352],[300,150],[395,452],[668,300],[520,592],[760,345],[868,585]]
 const PEBBLES=[[70,165],[330,560]]
 const FENCES=[[395,620,262],[555,780,520]] // [from, to, y]: loose fences inside, which also block the guards' view
 const PIECES=[['tentSmall',165,108],['crates',285,232],['rack',215,505],['tent',150,610],['crates',800,130],['tentSmall',690,120],['banner',-46,150],['banner',-46,322],['brazier',58,96],['brazier',884,414],['banner',900,590],['bones',340,668],['sled',-330,96]]
 const BLOCK={brazier:13,rack:26,cage:34,tent:56,tentSmall:46,crates:32,banner:8}
 const TALL={tent:1,tentSmall:1,crates:1}   // too tall for a guard to see over
 const FACE_X=.35                          // he turns left or right once he looks this far to a side
 // ========================
 let O=null,land=null,list=[],floorArt=null,field=null
 const K=()=>SnowCamp.kit
 const here=r=>!!(r?.land?.id===0&&r.land.wild&&r.land.route&&r.land.nodes?.[8]&&!r.ravine&&!r.subzone&&!r.hall)
 const stage=r=>r.travel?r.wave:r.wave-1                  // a fight counts one ahead
 const stands=r=>here(r)&&!r.fighter&&(db.wins>0&&!freeMode||stage(r)>=8)
 const on=r=>stands(r)&&stage(r)===8&&!(db.wins>0&&!freeMode)&&r.collected.includes(108)   // the quest is running
 const freed=(r,i)=>stage(r)>8||db.wins>0&&!freeMode||r.collected.includes(FREED[i])
 const left=r=>FREED.filter((_,i)=>!freed(r,i)).length
 const eastOpen=r=>stage(r)>8||!left(r)
 const near=(r,d)=>O&&r.px>O.x-d&&r.px<O.x+W+d&&r.py>O.y-d&&r.py<O.y+H+d
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const corner=nodes=>({x:nodes[8].x+534,y:nodes[8].y-82})

 // ---- Walls ----
 function setup(m){
  if(land===m)return
  land=m;O=corner(m.nodes);list=[];field=null
  if(m.campShrines&&!m.campShrines.some(s=>s.name===SHRINE.name))m.campShrines.push({x:O.x+SHRINE.x,y:O.y+SHRINE.y,name:SHRINE.name})
  const add=(kind,x,y,more)=>list.push({kind,x:O.x+x,y:O.y+y,...more})
  const row=(a,b,y)=>{const n=Math.max(1,Math.round((b-a)/108)),w=(b-a)/n;for(let i=0;i<n;i++)add('panel',a+w*(i+.5),y,{w})}
  row(0,W,0);row(0,W,H)
  for(const f of FENCES)row(...f)
  for(const [x,gate,i] of [[0,WEST,0],[W,EAST,1]]){
   for(let y=20;y<H;y+=55)if(!(y>gate-GAP-26&&y<gate+GAP+26))add('stakes',x,y+27,{seed:Math.round(y)})
   for(const half of [0,1])add('door',x,gate+(half?-36:40),{gate:i,half,mid:gate})
  }
  PIECES.forEach(([kind,x,y],i)=>add(kind,x,y,{seed:i}))
  CAGES.forEach((q,i)=>add('cage',q.x,q.y,{who:q.who,cage:i,seed:i*3}))
  HIDES.forEach(([x,y],i)=>add('pine',x,y,{seed:i}))
  for(const [x,y] of PEBBLES)add('pebbles',x,y)
  list.sort((a,b)=>a.y-b.y)
  if(m.wild.life)m.wild.life=m.wild.life.filter(o=>!(o.x>O.x-30&&o.x<O.x+W+30&&o.y>O.y-30&&o.y<O.y+H+30))
 }
 const block=(u,v,pad)=>{
  for(const [a,b,y] of FENCES)if(u>a-6-pad&&u<b+6+pad&&v>y-14-pad&&v<y+6+pad)return true
  for(const [kind,a,b] of PIECES){const w=BLOCK[kind];if(w&&Math.abs(u-a)<w+pad&&v>b-w*.55-pad*.6&&v<b+3+pad)return true}
  for(const q of CAGES)if(Math.abs(u-q.x)<BLOCK.cage+pad&&v>q.y-20-pad*.6&&v<q.y+3+pad)return true
  return false
 }
 function solid(x,y){
  if(!O||!run||run.land!==land||!stands(run))return false
  const u=x-O.x,v=y-O.y
  if(u<-20||u>W+70||v<-20||v>H+20)return false
  if(u>W+20&&!eastOpen(run))return false
  if(u<=W+20&&(v<14||v>H-16))return true
  if(Math.abs(u)<18&&Math.abs(v-WEST)>GAP-4)return true
  if(Math.abs(u-W)<18&&(Math.abs(v-EAST)>GAP-4||!eastOpen(run)))return true
  if((u>6&&u<66&&Math.abs(v-WEST+GAP+4)<7)||(eastOpen(run)&&u>W+6&&u<W+66&&Math.abs(v-EAST+GAP+4)<7))return true   // the open door leaves
  return block(u,v,9)
 }
 // Trees and rocks inside the post, or hiding its south wall, are left out for good.
 function clear(X,Y,out,nodes){
  if(!nodes[8])return
  const o=corner(nodes)
  if(X+512<o.x-430||X>o.x+W+100||Y+512<o.y-60||Y>o.y+H+200)return
  for(let i=out.length-1;i>=0;i--){
   const q=out[i],u=q.x-o.x,v=q.y-o.y,s=q.size||40,side=s*.4+22
   if(u>-side&&u<W+side&&v>-24&&v<H+s*.9+18||Math.hypot(u-SHRINE.x,v-SHRINE.y-30)<110+s*.4||Math.hypot(u+330,v-80)<70+s*.4)out.splice(i,1)
  }
 }

 // ---- Guards ----
 function fresh(i){const [a]=GUARDS[i];return {i,x:a[0],y:a[1],look:0,to:1,wait:PAUSE*(i%2),seen:0,mood:'walk',t:0,foe:{region:0,slot:2,hp:1,max:1,seed:4+i,moving:0,heading:1}}}
 function crew(r){
  if(r.post?.land!==land)r.post={land,guards:GUARDS.map((_,i)=>fresh(i)),grace:1.5,fell:[],freedAt:[]}
  return r.post
 }
 const standing=(r,g)=>!r.collected.includes(DOWN[g.i])
 const hideAt=(u,v)=>HIDES.find(q=>Math.hypot(q[0]-u,q[1]-v)<=HIDE)
 // Fences, tents, crates and the post's walls block the view.
 function clearLine(x,y,a,d){
  for(let s=14;s<d;s+=11){const u=x+Math.cos(a)*s,v=y+Math.sin(a)*s;if(u<8||u>W-8||v<8||v>H-8||wallAt(u,v))return s}
  return d
 }
 const wallAt=(u,v)=>{
  for(const [a,b,y] of FENCES)if(u>a&&u<b&&v>y-12&&v<y+4)return true
  for(const [kind,a,b] of PIECES)if(TALL[kind]&&Math.abs(u-a)<BLOCK[kind]&&v>b-BLOCK[kind]*.55&&v<b+3)return true
  return false
 }
 function sees(g,u,v){
  const dx=u-g.x,dy=v-g.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),off=Math.abs(wrap(a-g.look))
  if(d>=SIGHT||off>(d<34?BEHIND:HALF))return false
  return clearLine(g.x,g.y,a,d)>=d
 }
 const behind=(g,u,v)=>{const dx=u-g.x,dy=v-g.y;return Math.hypot(dx,dy)<REACH&&Math.abs(wrap(Math.atan2(dy,dx)-g.look))>BEHIND&&!(g.mood==='stare'&&g.seen>.3)&&!(g.mood==='heard'&&g.t>LISTEN-ALERT)}
 function turn(g,a,dt,speed=4.5){const d=wrap(a-g.look);g.look=wrap(g.look+Math.sign(d)*Math.min(Math.abs(d),speed*dt))}
 function guardTick(g,u,v,hidden,dt,grace){
  const route=GUARDS[g.i],goal=route[g.to],close=g.mood==='stare'&&g.seen>.3&&Math.hypot(u-g.x,v-g.y)<CATCH   // no running past him once he is staring
  const seen=!grace&&!hidden&&(close||sees(g,u,v))
  if(seen){
   const d=Math.hypot(u-g.x,v-g.y)/SIGHT
   g.seen+=dt/(NOTICE[0]+(NOTICE[1]-NOTICE[0])*d)/RoadLife.sharp(run);g.last=[u,v];g.mood='stare';g.t=1.3
  }else g.seen=Math.max(0,g.seen-dt*.55)
  g.foe.moving=Math.max(0,g.foe.moving-8*dt)
  if(g.mood==='stare'||g.mood==='pebble'||g.mood==='heard'){
   turn(g,Math.atan2(g.last[1]-g.y,g.last[0]-g.x),dt,g.mood==='heard'?SPIN:4.5)
   if(!seen&&(g.t-=dt)<=0)g.mood='walk'
  }else if(g.wait>0){
   g.wait-=dt;const other=route[1-g.to]
   // At the end of his walk he looks to both sides, then turns back.
   const back=Math.atan2(route[g.to][1]-other[1],route[g.to][0]-other[0])
   turn(g,g.wait>.5?back+Math.sin((PAUSE-g.wait)*4)*1:back+Math.PI,dt)
   if(g.wait<=0)g.to=1-g.to
  }else{
   const dx=goal[0]-g.x,dy=goal[1]-g.y,d=Math.hypot(dx,dy),s=Math.min(d,PACE*dt)
   if(d<2){g.wait=PAUSE}
   else{g.x+=dx/d*s;g.y+=dy/d*s;turn(g,Math.atan2(dy,dx),dt);stride(g.foe,dx/d*s,dy/d*s,dt)}
  }
  const c=Math.cos(g.look);if(Math.abs(c)>FACE_X)g.foe.heading=Math.sign(c)
  return g.seen>=1
 }
 function knock(r,g){
  const p=crew(r)
  g.foe.moving=0;p.fell[g.i]=r.time
  r.collected.push(DOWN[g.i]);r.message='Guard down · He never saw you';r.notice=r.time+1.8
  try{ArenaMist.playSFX('hit')}catch{}
  saveQuest(r)
 }
 // The bell: he and the nearest guard fight, and an imp comes running.
 function alarm(r,g){
  const p=crew(r),others=p.guards.filter(o=>o!==g&&standing(r,o)).sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y)).slice(0,HELPERS),men=[g,...others]
  const spare=roamFoes(2*(men.length+1),28),foes=[...men.map((_,i)=>spare[i*2+1]),spare[0]]
  const R=ARENA_LOCK_R,cx=Math.max(R+14,Math.min(W-R-14,(g.x+r.px-O.x)/2)),cy=Math.max(R+14,Math.min(H-R-14,(g.y+r.py-O.y)/2))
  foes.forEach((f,i)=>{
   const m=men[i],a=i*2.3+1
   f.x=O.x+(m&&Math.hypot(m.x-cx,m.y-cy)<R*.8?m.x:cx+Math.cos(a)*190);f.y=O.y+(m&&Math.hypot(m.x-cx,m.y-cy)<R*.8?m.y:cy+Math.sin(a)*170)
  })
  // Nobody starts the fight inside a rack, crates or a tent.
  for(const f of foes)for(const [k,x,y] of PIECES){const dx=f.x-O.x-x,dy=f.y-O.y-y+12,d=Math.hypot(dx,dy)||1,room=(BLOCK[k]||0)+26;if(BLOCK[k]&&d<room){f.x+=dx/d*(room-d);f.y+=dy/d*(room-d)}}
  men.forEach((m,i)=>foes[i].skin='Watchman')
  r.action='';p.pick=null
  engageRoam(r,{cx:O.x+cx,cy:O.y+cy,arenaX:O.x+cx,arenaY:O.y+cy,northRoad:men.map(m=>m.i),foes})
  gameHUD.banner?.('The bell!','Guards are coming')
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const men=r.roam?.pack?.northRoad
  if(!men)return doneWas.apply(this,arguments)
  const had=r.collected.length,power=r.power
  doneWas.apply(this,arguments)
  r.collected.length=had;r.power=power                     // no lucky charm here: guards can be called again and again
  const p=crew(r)
  if(won){
   // The fight ignores fences, so step out of one if it ended there.
   for(let d=0;d<160&&solid(r.px,r.py);d+=8)for(let a=0;a<6.3;a+=.5){const x=r.x+Math.cos(a)*d,y=r.y+Math.sin(a)*d;if(x>O.x+20&&x<O.x+W-20&&y>O.y+20&&y<O.y+H-20&&!solid(x,y)){r.px=x;r.py=y;break}}
   for(const i of men){r.collected.push(DOWN[i]);p.fell[i]=r.time}r.message='The bell falls silent · +35 HP'
  }else{r.px=r.x=O.x-70;r.py=r.y=O.y+WEST;r.cam=null;r.message='You slip back out through the west gate'}
  for(const g of p.guards){if(standing(r,g))Object.assign(g,fresh(g.i))}
  p.grace=2;r.notice=r.time+2.6;saveQuest(r)
 }

 // ---- Every moment of the quest (called from missionTick) ----
 function tick(r,dt){
  setup(r.land)
  if(!near(r,700))return
  load()
  const p=crew(r),u=r.px-O.x,v=r.py-O.y,hidden=!!hideAt(u,v)
  if(solid(r.px,r.py)&&u>18&&u<W-18){r.px=O.x-70;r.py=O.y+WEST;return}   // a save from before the post stood here
  p.grace=Math.max(0,p.grace-dt);p.hidden=hidden
  const inside=u>-120&&u<W+60&&v>0&&v<H
  if(inside){r.travel.auto=false;r.travel.path=null}
  // A swing next to a guard counts too: from behind he drops, from the front he rings.
  const swing=r.punch&&r.punch!==p.swung||r.swing>.9&&!p.swung
  if(r.punch||r.swing>0)p.swung=r.punch||true;else p.swung=null
  // Running feet and rolls are loud: guards close by spin round to look. Fences don't stop the sound.
  const pace=p.step&&dt>0?Math.hypot(u-p.step[0],v-p.step[1])/dt:0,loud=inside&&!p.grace&&(!!r.dodge||pace>LOUD&&pace<900)
  p.step=[u,v];p.loud=loud
  for(const g of p.guards){
   if(!standing(r,g)||g.mood==='stare')continue
   if(loud&&Math.hypot(u-g.x,v-g.y)<HEAR){if((g.ear=(g.ear||0)+dt)>=EAR){g.last=[u,v];g.mood='heard';g.t=LISTEN}}
   else g.ear=Math.max(0,(g.ear||0)-dt)
  }
  if(inside&&u>-20&&!p.told&&left(r)===2){p.told=1;r.message=matchMedia('(pointer:coarse)').matches?'Small push: walk · Big push: run · They hear you run':'Hold C to walk · They hear you run';r.notice=r.time+4.5}
  let mark=null
  for(const g of p.guards){
   if(!standing(r,g))continue
   if(inside&&behind(g,u,v)){if(swing){knock(r,g);continue}mark=g}
   else if(swing&&inside&&Math.hypot(u-g.x,v-g.y)<REACH)return alarm(r,g)
   if(guardTick(g,u,v,hidden,dt,p.grace>0||!inside))return alarm(r,g)
  }
  p.mark=mark
  const cage=CAGES.findIndex((q,i)=>!freed(r,i)&&Math.hypot(u-q.x,v-q.y-16)<58)
  if(p.pick){
   if(cage!==p.pick.i||Math.hypot(u-p.pick.u,v-p.pick.v)>14)p.pick=null
   else if((p.pick.t+=dt)>=OPEN_TIME)return free(r,p)
   r.action='Breaking the lock…'
   if(p.pick)return
  }
  const pile=PEBBLES.find(q=>Math.hypot(u-q[0],v-q[1])<46)
  r.action=mark?'Knock him out':cage>=0?'Break the lock':pile&&!(p.thrown>r.time)?'Toss pebble':hidden?'Hidden · wait or move':''
  if(!left(r)&&u>W+34&&u<W+170&&v>EAST-130&&v<EAST+160)completeStory(r)
 }
 function free(r,p){
  const i=p.pick.i;p.pick=null;p.freedAt[i]=r.time;r.action=''
  r.collected.push(FREED[i])
  const more=left(r)
  r.message=(i?'“You came back, Wukong.”':'“You came! Elder is locked up too!”')+(more?'':' · The east gate is open')
  r.notice=r.time+3.2;field=null;saveQuest(r)
 }
 // The action button. True when it did something.
 function act(r){
  if(!on(r)||!r.travel||!r.post)return false
  const p=crew(r),u=r.px-O.x,v=r.py-O.y
  if(r.action==='Knock him out'){
   const g=p.mark;if(g&&standing(r,g)&&behind(g,u,v)){r.face=g.x<u?-1:1;knock(r,g);p.mark=null;r.action=''}
   return true
  }
  if(r.action==='Break the lock'){
   const i=CAGES.findIndex((q,i)=>!freed(r,i)&&Math.hypot(u-q.x,v-q.y-16)<58)
   if(i>=0)p.pick={i,t:0,u,v}
   return true
  }
  if(r.action==='Toss pebble'&&near(r,0)){
   const g=p.guards.filter(g=>standing(r,g)&&Math.hypot(g.x-u,g.y-v)<PEBBLE_REACH).sort((a,b)=>Math.hypot(a.x-u,a.y-v)-Math.hypot(b.x-u,b.y-v))[0]
   p.thrown=r.time+PEBBLE_TIME
   // It lands beyond him, so he looks the other way.
   if(g){const d=Math.hypot(g.x-u,g.y-v)||1;g.last=[g.x+(g.x-u)/d*120,g.y+(g.y-v)/d*120];g.mood='pebble';g.t=PEBBLE_TIME;p.stone={from:[u,v],to:g.last,t:r.time}}
   r.message=g?'The guard turns to look':'Nobody near enough to hear it';r.notice=r.time+1.8;r.action=''
   return true
  }
  return r.action.startsWith('Hidden')||r.action.startsWith('Breaking')
 }

 // Walking and running inside the post. explore asks for the speed; the stick is drawn and held wider here.
 const creeping=r=>on(r)&&!!r.travel&&!!O&&r.px>O.x-120&&r.px<O.x+W+60&&r.py>O.y&&r.py<O.y+H
 const school=r=>!!window.LingtaiQuests?.sneaking(r)||RoadLife.sneaking(r)   // the night walk of quest 8 and the lookout by the path use the same wide stick
 const stick=r=>creeping(r)||school(r)?STICK:null
 const speed=(r,d,touch)=>creeping(r)||school(r)?(touch?d<=STICK.walk:keys.has('creep'))?creeping(r)?WALK:MAP_WALK:210:0

 // ---- Where to go ----
 const outside=()=>({x:O.x-85,y:O.y+WEST}),wayOut=()=>({x:O.x+W+92,y:O.y+EAST+6})
 function objective(r){
  setup(r.land)
  const u=r.px-O.x,v=r.py-O.y,n=left(r),title=''
  if(!n)return {point:wayOut(),label:'Leave by the east gate',detail:'Both cages are open and so is the east gate. Go through it and find Elder Gibbon outside.'}
  if(n===2&&!(u>-135&&u<W+20&&v>0&&v<H))return {point:outside(),label:'Follow the drag marks',detail:'Cages were dragged up the north road. Follow the marks to the guard post.'}
  const i=freed(r,0)?1:0,q=CAGES[i]
  return {point:{x:O.x+q.x,y:O.y+q.y+22},label:'Open the cages · '+(2-n)+'/2',detail:'Hide in the low pines and stay out of the guards’ light. Walk up behind them to knock them out: running makes noise and they turn round. If one sees you, he rings his bell and you fight.'}
 }
 // Distances to the goal over a grid, round every fence and tent, so the wind leads through the gates.
 const CELL=22,GX=-9,GY=-7,NX=62,NY=46
 function flow(to){
  const id=Math.round(to.x)+','+Math.round(to.y)+','+eastOpen(run)
  if(field?.id===id)return field
  const d=new Int16Array(NX*NY).fill(-1),at=(i,j)=>[O.x+(GX+i)*CELL,O.y+(GY+j)*CELL]
  const bad=new Uint8Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)bad[j*NX+i]=solid(...at(i,j))?1:0
  const s=Math.max(0,Math.min(NX-1,Math.round((to.x-O.x)/CELL-GX))),t=Math.max(0,Math.min(NY-1,Math.round((to.y-O.y)/CELL-GY)))
  const queue=[t*NX+s];d[queue[0]]=0
  for(const n of queue){const i=n%NX,j=n/NX|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b,m=y*NX+x;if(x<0||y<0||x>=NX||y>=NY||d[m]>=0||bad[m])continue;d[m]=d[n]+1;queue.push(m)}}
  return field={id,d,at}
 }
 function guide(r,to){
  const f=flow(to);let i=Math.round((r.px-O.x)/CELL-GX),j=Math.round((r.py-O.y)/CELL-GY)
  i=Math.max(0,Math.min(NX-1,i));j=Math.max(0,Math.min(NY-1,j))
  // Never point across the corner of a fence: the straight line has to be free too.
  const plain=n=>{const [x,y]=f.at(n%NX,n/NX|0),d=Math.hypot(x-r.px,y-r.py),k=Math.ceil(d/6);for(let q=1;q<=k;q++)if(solid(r.px+(x-r.px)*q/k,r.py+(y-r.py)*q/k))return false;return true}
  const pick=clear=>{let n0=-1;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const x=i+a,y=j+b,n=y*NX+x;if(x<0||y<0||x>=NX||y>=NY||f.d[n]<0||n0>=0&&f.d[n]>=f.d[n0]||clear&&!plain(n))continue;n0=n}return n0}
  let best=pick(true);if(best<0)best=pick(false)
  if(best<0)return null
  for(let k=0;k<2&&f.d[best]>0;k++){const x=best%NX,y=best/NX|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+b,n=v*NX+u;if(u>=0&&v>=0&&u<NX&&v<NY&&f.d[n]>=0&&f.d[n]<f.d[best]&&plain(n)){best=n;break}}}
  if(f.d[best]<=1)return [to.x-r.px,to.y-r.py]
  const [x,y]=f.at(best%NX,best/NX|0);return [x-r.px,y-r.py]
 }
 const aimWas=routeAim
 routeAim=function(r){
  if(!stands(r)||r.wave<8||db.wins>0||!O)return aimWas.apply(this,arguments)
  setup(r.land)
  const inBox=r.px>O.x+GX*CELL+20&&r.px<O.x+(GX+NX-1)*CELL-20&&r.py>O.y+GY*CELL+20&&r.py<O.y+(GY+NY-1)*CELL-20
  if(on(r)){
   const q=objective(r).point
   if(inBox)return guide(r,q)||aimWas.apply(this,arguments)
   if(left(r)<2&&Math.hypot(r.px-O.x-W/2,r.py-O.y-H/2)<1400)return [outside().x-r.px,outside().y-r.py]
  }else if(r.wave===9&&inBox&&r.px<O.x+W+40&&!window.WolfCave?.past(r))return guide(r,wayOut())||aimWas.apply(this,arguments)
  return aimWas.apply(this,arguments)
 }

 // ---- Drawing ----
 // Marks of the dragged cages: two grooves and small prints, from the scout to the cages.
 let marks=null
 function trail(m){
  if(marks?.land===m)return marks.pts
  const a=m.route.scout,n=m.nodes[8],pts=[]
  const line=[[a.x+30,a.y-6],[n.x,n.y+20],[O.x-60,O.y+WEST+2],[O.x+40,O.y+roadAt(40)],[O.x+230,O.y+roadAt(230)+4]]
  // A smooth curve through the points that wanders a little, as a heavy sled does.
  const at=i=>line[Math.max(0,Math.min(line.length-1,i))]
  for(let i=0;i<line.length-1;i++){
   const [p0,p1,p2,p3]=[at(i-1),at(i),at(i+1),at(i+2)],steps=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/12)
   for(let k=0;k<steps;k++){
    const t=k/steps,c=j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t*t*t),n=pts.length
    pts.push([c(0),c(1)+Math.sin(n*.11)*6+Math.sin(n*.043)*8,0])
   }
  }
  pts.forEach((q,i)=>{const n=pts[i+1]||q,l=pts[i-1]||q;q[2]=Math.atan2(n[1]-l[1],n[0]-l[0])})
  marks={land:m,pts};return pts
 }
 function floor(g,r){
  if(!stands(r))return
  setup(r.land)
  const x0=r.px-gameHUD.width,xEnd=r.px+gameHUD.width
  if(stage(r)===8){
   const pts=trail(r.land).filter(([x,y])=>x>x0-40&&x<xEnd+40&&Math.abs(y-r.py)<gameHUD.height)
   g.save();g.lineCap='round';g.lineJoin='round'
   const tint=window.PaintedGround?.ready()?'#6f6156':'#4f7392'   // brown on the trodden road
   // Two soft grooves with a bright lower lip, blown over here and there.
   for(const side of [-13,13]){
    const line=(dy)=>{g.beginPath();pts.forEach(([x,y,a],i)=>{const u=x-Math.sin(a)*side,v=y+Math.cos(a)*side*.7+dy;i?g.lineTo(u,v):g.moveTo(u,v)})}
    g.setLineDash([95,13,150,17,60,11]);g.lineDashOffset=(pts[0]?.[0]||0)+side*5
    line(0);g.strokeStyle=tint+'38';g.lineWidth=8;g.stroke();g.strokeStyle=tint+'55';g.lineWidth=4;g.stroke()
    line(4);g.strokeStyle='#ffffff9c';g.lineWidth=1.4;g.stroke()
   }
   g.setLineDash([]);g.fillStyle=tint+'59'
   pts.forEach(([x,y,a])=>{const n=Math.round(x/12);if(n%3)return;const w=n%2?5:-5;g.beginPath();g.ellipse(x-Math.sin(a)*w,y+Math.cos(a)*w*.7,4,2.4,a,0,7);g.fill()})
   g.restore()
  }
  if(!near(r,520)||!K().ready())return
  if(!floorArt?.width){
   floorArt=SeaMemory.canvas();floorArt.width=(W+80)/2;floorArt.height=(H+80)/2
   const f=floorArt.getContext('2d');f.scale(.5,.5);f.translate(40,40)
   const blot=(x,y,w,h,col)=>{f.save();f.translate(x,y);f.scale(1,h/w);const l=f.createRadialGradient(0,0,0,0,0,w);l.addColorStop(0,col);l.addColorStop(.6,col);l.addColorStop(1,col.slice(0,7)+'00');f.fillStyle=l;f.fillRect(-w,-w,w*2,w*2);f.restore()}
   // Where the guards walk the snow is trodden to mud.
   for(const [a,b] of GUARDS){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=-14;s<=d+14;s+=22)blot(a[0]+(b[0]-a[0])*s/d,a[1]+(b[1]-a[1])*s/d+16+Math.sin(s)*4,30,13,'#8675661c')}
   for(const x of [0,W])for(let y=8;y<H;y+=22)if(Math.abs(y-(x?EAST:WEST))>GAP)blot(x+9,y+4,28,14,'#51677c44')
   for(const y of [12,H+6])for(let x=0;x<W;x+=30)blot(x,y,34,14,'#51677c44')
   for(const [a,b,y] of FENCES)for(let x=a;x<=b;x+=28)blot(x,y+6,30,10,'#51677c44')
   for(const [kind,x,y] of PIECES)if(x>0)blot(x+5,y+1,(BLOCK[kind]||30)*1.35,(BLOCK[kind]||30)*.5,'#41566b60')
   for(const [x,y] of HIDES)blot(x+4,y+18,62,17,'#41566b55')
   for(const q of CAGES)blot(q.x+5,q.y+1,48,18,'#41566b60')
  }
  g.drawImage(floorArt,O.x-40,O.y-40,W+80,H+80)
  if(on(r)&&r.travel){
   for(const n of crew(r).guards)if(standing(r,n))cone(g,n)
   // The noise of his running, as far as it carries, when a guard is near enough for it to matter.
   const p=r.post,u=r.px-O.x,v=r.py-O.y
   p.noise=Math.max(0,Math.min(1,(p.noise||0)+(p.loud&&p.guards.some(n=>standing(r,n)&&Math.hypot(n.x-u,n.y-v)<HEAR*1.9)?.15:-.08)))
   if(p.noise>0){g.save();g.strokeStyle='#5b7f9c';g.lineWidth=2;for(let i=0;i<3;i++){const q=((r.fxTime||r.time)*1.3+i/3)%1;g.globalAlpha=p.noise*(1-q)*.75;g.beginPath();g.ellipse(r.px,r.py+12,HEAR*q,HEAR*q*.8,0,0,7);g.stroke()}g.restore()}
  }
 }
 // The part of the snow he can really see: it stops at fences and tents.
 function cone(g,n){
  const x=O.x+n.x,y=O.y+n.y+8,hot=Math.min(1,n.seen)
  g.save();g.beginPath();g.moveTo(x,y)
  for(let i=0;i<=16;i++){const a=n.look-HALF+HALF*i/8,d=clearLine(n.x,n.y,a,SIGHT);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}
  g.closePath()
  const l=g.createRadialGradient(x,y,10,x,y,SIGHT),col=hot>.02?'255,'+Math.round(120-90*hot)+',40':'255,170,60'
  l.addColorStop(0,'rgba('+col+',.5)');l.addColorStop(1,'rgba('+col+',.2)');g.fillStyle=l;g.fill();g.strokeStyle='rgba('+col+',.6)';g.lineWidth=1.5;g.stroke();g.restore()
 }
 // ---- Art made for this quest (tools/cut-north-road.py) ----
 const ART={}
 function load(){
  K().load();MobAnim.load('watch')
  for(const n of ['elder','bush1','bush2','stones','sled'])if(!ART[n]){ART[n]=SeaMemory.image();ART[n].src='art/north-'+n+'.webp'}
 }
 const has=n=>ART[n]?.naturalWidth>0
 // One picture standing on the point (x, y), h units tall.
 const put=(g,n,x,y,h)=>{const i=ART[n],w=h*i.naturalWidth/i.naturalHeight;g.drawImage(i,x-w/2,y-h,w,h)}
 const BUSH=82                             // drawn height of a hiding bush
 const cover={}
 // Wukong crouches in the middle: the whole bush is drawn before him, then its front over his body.
 function pine(g,o,front){
  const n=o.seed%2?'bush2':'bush1';if(!has(n))return
  if(!front)return put(g,n,o.x,o.y+27,BUSH)
  if(!cover[n]?.width){
   const i=ART[n],q=cover[n]=SeaMemory.canvas();q.width=i.naturalWidth;q.height=i.naturalHeight
   const b=q.getContext('2d');b.drawImage(i,0,0);b.globalCompositeOperation='destination-out'
   // The top edge of the front is uneven and soft, like the boughs themselves.
   for(let x=0;x<q.width;x+=9){const y=q.height*.66+Math.sin(x*.075)*9+Math.sin(x*.19)*6,l=b.createLinearGradient(0,y-9,0,y+9);l.addColorStop(0,'#000');l.addColorStop(1,'#0000');b.fillStyle=l;b.fillRect(x,0,9,y+9)}
  }
  const h=BUSH,w=h*cover[n].width/cover[n].height;g.drawImage(cover[n],o.x-w/2,o.y+27-h,w,h)
 }
 function cage(g,o,r,t){
  const open=freed(r,o.cage),at=r.post?.freedAt[o.cage],since=at===undefined?99:r.time-at
  K().cage(g,o,open,since,t,(who,x,y,i)=>who==='elder'?open?folkBody('elder',x,y,t,true,false):has('elder')&&put(g,'elder',x,y+3+Math.sin(t*1.7)*.5,50):Troop.draw(g,who,x,y,{face:i?-1:1,special:!open,time:t+o.seed}),open&&since>6)
  const p=r.post?.pick
  if(p&&p.i===o.cage){g.save();g.lineCap='round';g.lineWidth=5;g.strokeStyle='#14231fcc';g.beginPath();g.arc(o.x,o.y-42,17,0,7);g.stroke();g.strokeStyle='#ffe08a';g.beginPath();g.arc(o.x,o.y-42,17,-Math.PI/2,-Math.PI/2+Math.PI*2*p.t/OPEN_TIME);g.stroke();g.restore()}
 }
 // One pose from art/mob-watchman.webp. Rows: fight, running, eight steps front (2, 3), eight steps back (4, 5), then bell, knocked out, standing front and back (6).
 const MAN=57/194
 function pose(g,x,y,row,col,face){
  const s=MobAnim.load('watch');if(!s.ready)return
  g.fillStyle='#21112852';g.beginPath();g.ellipse(x,y,row===6&&col===1?30:20,row===6&&col===1?6:4.5,0,0,7);g.fill()
  g.save();g.translate(x,y);g.scale(face*MAN,MAN);g.drawImage(s.tile,col*s.frameW,row*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore()
 }
 function guard(g,n,r){
  const x=O.x+n.x,y=O.y+n.y,foot=y+5,up=standing(r,n)
  if(!up){
   // Out cold in the snow until he is out of mind.
   const since=r.time-(r.post.fell[n.i]??-99);if(since>25)return
   g.save();g.globalAlpha=Math.min(1,(25-since)/2)
   if(since<.22)pose(g,x,foot,0,3,n.foe.heading)
   else{
    pose(g,x,foot+6,6,1,n.foe.heading)
    g.font='bold 13px system-ui';g.textAlign='center';g.fillStyle='#fff2b0';g.strokeStyle='#4a3a18';g.lineWidth=3
    for(let i=0;i<3;i++){const a=r.time*3+i*2.1,sx=x+n.foe.heading*20+Math.cos(a)*14,sy=y-32+Math.sin(a)*5;g.strokeText('✦',sx,sy);g.fillText('✦',sx,sy)}
   }
   g.restore();return
  }
  const walking=n.foe.moving>.25,step=Math.floor((n.foe.gait||0)*5/STRIDE*8)%8,away=Math.sin(n.look)<-.6,face=away?1:n.foe.heading
  if(n.seen>.55)pose(g,x,foot,6,0,n.foe.heading)
  else if(walking)pose(g,x,foot,(away?4:2)+(step>>2),step&3,face)
  else pose(g,x,foot,6,away?3:2,face)
  if(n.seen>.03){
   g.save();g.translate(x,y-76);g.fillStyle='#1b1410d8';g.beginPath();g.arc(0,0,12,0,7);g.fill();g.lineWidth=3.5;g.strokeStyle=n.seen>.6?'#ff5136':'#ffc04a';g.beginPath();g.arc(0,0,12,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,n.seen));g.stroke()
   g.fillStyle='#fff4d0';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('!',0,6);g.restore()
  }else if(n.mood==='heard'){
   g.save();g.translate(x,y-76);g.fillStyle='#1b1410d8';g.beginPath();g.arc(0,0,12,0,7);g.fill();g.strokeStyle='#9ec7e8';g.lineWidth=2.5;g.stroke();g.fillStyle='#e8f4ff';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('?',0,6);g.restore()
  }else if(r.post.mark===n){g.save();g.strokeStyle='#9ef6ff';g.lineWidth=2;g.beginPath();g.ellipse(x,foot,26,8,0,0,7);g.stroke();g.restore()}
 }
 function drawOne(g,o,r,t){
  const {x,y,kind}=o
  if(kind==='panel')K().panel(g,x,y,o.w)
  else if(kind==='stakes')K().stakes(g,x,y,o.seed)
  else if(kind==='door')K().door(g,x,O.y+o.mid,o.half,o.gate?eastOpen(r):true)
  else if(kind==='cage')cage(g,o,r,t)
  else if(kind==='brazier')K().brazier(g,x,y,t,o.seed)
  else if(kind==='pebbles'){
   if(stage(r)!==8)return
   if(has('stones'))put(g,'stones',x,y+6,28)
   if(r.travel&&!(r.post?.thrown>r.time)){g.save();g.lineWidth=1.5;g.strokeStyle='#9ef6ff';g.beginPath();g.ellipse(x,y-2,22+2*Math.sin(t*5),12,0,0,7);g.stroke();g.restore()}
  }else if(kind==='sled'){if(stage(r)===8&&has('sled'))put(g,'sled',x,y+8,62)}
  else K().piece(g,kind,x,y)
 }
 // Called from propsView: what stands behind Wukong (front false), then what stands in front. In a fight, all at once.
 function draw(g,r,cy,h,front){
  if(!stands(r)||!near(r,560))return
  setup(r.land);load();if(!K().ready())return
  const z=r.cam?Math.max(.45,r.cam.zoom):1,cx=r.cam?.x??r.px,yy=r.cam?.y??r.py,wide=gameHUD.width/2/z+120,tall=h/z,t=r.fxTime||r.time||0
  const all=[...list];if(on(r)&&r.travel)for(const n of crew(r).guards)all.push({kind:'guard',n,x:O.x+n.x,y:O.y+n.y+(standing(r,n)?6:-4)})
  all.sort((a,b)=>a.y-b.y)
  g.save();g.translate(200-r.px,cy-r.py)
  for(const o of all){
   if(Math.abs(o.x-cx)>wide||o.y<yy-tall||o.y>yy+tall)continue
   if(o.kind==='pine'){
    const deep=r.travel&&Math.hypot(o.x-r.px,o.y-r.py)<=HIDE      // he is in it: half behind him, half in front
    if(front===undefined||deep){if(front!==true)pine(g,o,false);if(front!==false)pine(g,o,true)}
    else if((o.y>r.py+14)===front)pine(g,o,false)
    continue
   }
   if(front!==undefined&&(o.y>r.py+14)!==front)continue
   if(o.kind==='guard'){guard(g,o.n,r);continue}
   const hides=front&&o.y-r.py<88&&Math.abs(o.x-r.px)<(o.w||92)/2
   if(hides){g.save();g.globalAlpha=PROP_FADE;drawOne(g,o,r,t);g.restore()}else drawOne(g,o,r,t)
  }
  const s=r.post?.stone,q=s?(r.time-s.t)/.5:1
  if(front!==false&&q<1){g.fillStyle='#4d565c';g.beginPath();g.arc(O.x+s.from[0]+(s.to[0]-s.from[0])*q,O.y+s.from[1]+(s.to[1]-s.from[1])*q-Math.sin(q*Math.PI)*70-10*(1-q),4,0,7);g.fill()}
  g.restore()
 }
 const offer=nodes=>{const o=corner(nodes);return {x:o.x+W+112,y:o.y+EAST-46}}   // where Elder Gibbon waits with quest 10
 run?.land?.relayout?.()
 return {setup,solid,clear,floor,draw,pose,tick,act,objective,offer,on,stands,crew,sees,hideAt,stick,speed,HEAR,GUARDS,CAGES,HIDES,PEBBLES,DOWN,FREED,W,H,SHRINE,WEST,EAST,get at(){return O}}
})()
window.NorthRoad=NorthRoad
if(run?.land?.route&&run.land.nodes?.[8]&&run.land.route.offers)run.land.route.offers[9]=NorthRoad.offer(run.land.nodes)
