// Quest 4: Water Curtain Cave, the monkeys' home behind the falls, and the fight with the Jade Lion.
// One painted picture (art/lion-hall.webp) with its own small world: 1000 wide, r.x = r.px and r.y = r.py inside it.
// The place outside is kept in r.hall.out; the story is always saved there, never inside.
// ===== HALL TUNING (places as they lie in the picture, 1194 x 1599; people are given by their feet) =====
const HALL_SIZE=.8375                 // picture to world: bigger = a bigger cave
const HALL_FEET=20                    // his feet are this far below his middle
const HALL_PACE=.85                   // walking speed inside, share of the usual indoor speed
const HALL_ARENA={at:[592,806],r:300,flat:.74}   // where they fight: middle, half the width, height against width
const HALL_LION={at:[762,628],health:[180,7,175]}   // where he sits; health = first + second for every habit, at most third more
const HALL_IN=[600,1480],HALL_BOTTOM=1572         // where he comes in; walking past the bottom leads out
const hallAt=(x,y,lift=HALL_FEET)=>({x:x*HALL_SIZE,y:y*HALL_SIZE-lift})
const hallStops=[
 {id:117,...hallAt(598,1262),name:'Stone bridge',action:'Inspect bridge'},
 {id:118,...hallAt(292,640),name:'Hearth',action:'Inspect hearth'},
 {id:114,...hallAt(600,392),name:'Stone throne',action:'Claim the throne',tall:112},
 {...hallAt(600,1560),name:'Water curtain',action:'Leave cave'}
]
BOSS_SHRINES.hall=[{...hallAt(790,1452,0),name:'the Cave Shrine'}]

const LionHall=(()=>{
 const art=SeaMemory.image(),load=()=>{if(!art.src)art.src='art/lion-hall.webp'}
 const W=1194*HALL_SIZE,H=1599*HALL_SIZE,DARK='#1a140e'
 const ring={x:hallAt(...HALL_ARENA.at).x,y:hallAt(...HALL_ARENA.at).y,r:HALL_ARENA.r,flat:HALL_ARENA.flat,wide:false}
 // Where his feet may stand, in the picture.
 function floor(x,y){
  if(y>1345)return y<1599&&x>352+Math.max(0,y-1500)*.4&&x<845-Math.max(0,y-1440)*.3&&!shrineFoot('hall',x*HALL_SIZE,y*HALL_SIZE)   // the landing
  if(y>1140)return x>546&&x<650                                                              // the bridge
  if(y<545)return y>388?x>(y<410?470:506)&&x<(y<410?735:692):y>368&&(x>468&&x<518||x>682&&x<738)   // steps, and beside the throne
  if(x<300&&y<648||x>945&&y<935)return false                                                 // stove; table, stools and jars
  return ((x-590)/470)**2+((y-815)/(y>815?345:290))**2<1
 }
 const free=(x,y)=>floor(x/HALL_SIZE,(y+HALL_FEET)/HALL_SIZE)
 const say=(r,words,time=3)=>{r.message=words;r.notice=(r.time||0)+time}
 const lionAt=()=>{const p=hallAt(...HALL_LION.at,0);return {x:p.x,y:p.y-88*.4}}   // enemies are drawn from a point 88 x .4 above their feet
 const still=(g,name,row,frame,x,y,face,sleep)=>MobAnim.still(g,name,row,frame,x,y,face,sleep)

 // ---- What moves in the picture ----
 function alive(g,X,Y,t){
  const at=(x,y)=>[X+x*HALL_SIZE,Y+y*HALL_SIZE]
  g.save()
  // The stream: pale streaks drifting to the right, under the bridge.
  g.strokeStyle='#dcefe2';g.lineCap='round'
  for(let i=0;i<34;i++){
   const u=(i*.618+t*(.018+i%4*.005))%1,x=66+u*1050,edge=1-Math.abs(u-.5)*2,low=1212+Math.sin(u*Math.PI)*16
   if(x>494&&x<690)continue
   const y=low+(i*37%84)-(u>.8?(u-.8)*160:0),[a,b]=at(x,y),l=(16+i%5*9)*HALL_SIZE
   g.globalAlpha=.34*Math.min(1,edge*4)*(.6+.4*Math.sin(t*1.3+i*2));g.lineWidth=1.1+i%3*.5
   g.beginPath();g.moveTo(a-l,b);g.quadraticCurveTo(a,b+2.4*Math.sin(t+i),a+l,b-1);g.stroke()
  }
  // The fire in the stove, its light on the floor, sparks, and steam over the pots.
  g.globalCompositeOperation='lighter'
  const flick=.75+.15*Math.sin(t*7.3)+.1*Math.sin(t*12.1)
  for(const [x,y,R,a] of [[196,590,150,.34],[196,582,34,.62],[148,520,30,.35]]){const [q,m]=at(x,y),l=g.createRadialGradient(q,m,1,q,m,R*HALL_SIZE);l.addColorStop(0,'#ff9b38');l.addColorStop(1,'#ff7a1800');g.globalAlpha=a*flick;g.fillStyle=l;g.fillRect(q-R,m-R,R*2,R*2)}
  g.fillStyle='#ffc46a'
  for(let i=0;i<9;i++){const k=(i*.37+t*.33)%1,[q,m]=at(200+Math.sin(i*5+t*1.4)*(8+k*22),588-k*110);g.globalAlpha=.8*Math.sin(k*Math.PI);g.beginPath();g.arc(q,m,1.2,0,7);g.fill()}
  // Daylight from the way out, and dust in it.
  {const [q,m]=at(600,1640),l=g.createRadialGradient(q,m,10,q,m,430);l.addColorStop(0,'#ffe9b84d');l.addColorStop(1,'#ffe0a000');g.globalAlpha=.85+.15*Math.sin(t*.8);g.fillStyle=l;g.fillRect(q-430,m-430,860,860)}
  g.fillStyle='#fff2cf'
  for(let i=0;i<26;i++){const k=(i*.291+t*.028)%1,[q,m]=at(190+i*173%820+Math.sin(t*.5+i)*20,1480-k*1050);g.globalAlpha=.42*Math.sin(k*Math.PI);g.beginPath();g.arc(q,m,.9+i%3*.35,0,7);g.fill()}
  g.restore()
  g.save();g.fillStyle='#f3efe4'
  for(const [x,y] of [[148,496],[212,456]])for(let i=0;i<4;i++){const k=(i/4+t*.16)%1,[q,m]=at(x+Math.sin(t*.9+i*2+x)*9*k,y-k*66);g.globalAlpha=.2*Math.sin(k*Math.PI);g.beginPath();g.arc(q,m,3+k*8,0,7);g.fill()}
  g.restore()
 }
 // The picture with rock going on into the dark round it, put together once: its own edges mirrored, then darkened.
 const SIDE=250,TOP=150,END=170
 let stage=null
 function build(){
  const w=art.naturalWidth,h=art.naturalHeight-4,s=SeaMemory.canvas();s.width=w+SIDE*2;s.height=h+TOP+END;const g=s.getContext('2d')
  g.fillStyle=DARK;g.fillRect(0,0,s.width,s.height);g.translate(SIDE,TOP)
  const flip=(sx,sy,dx,dy)=>{g.save();g.translate(dx,dy);g.scale(sx,sy);g.drawImage(art,0,0,w,h,0,0,w,h);g.restore()}   // without its last rows, a dark line
  flip(-1,1,1,0);flip(-1,1,w*2-1,0);flip(1,-1,0,1);flip(-1,-1,1,1);flip(-1,-1,w*2-1,1);flip(1,1,0,0)
  const fade=(x0,y0,x1,y1,...box)=>{const l=g.createLinearGradient(x0,y0,x1,y1);l.addColorStop(0,DARK);l.addColorStop(.42,DARK+'f0');l.addColorStop(.76,DARK+'8c');l.addColorStop(1,DARK+'00');g.fillStyle=l;g.fillRect(...box)}
  // The way out: the back of the falls, daylight behind the water, between dark rock.
  // Rock below the picture is its own bottom turned over; the bright water lies on it, soft on every side.
  g.save();g.beginPath();g.rect(-SIDE,h,w+SIDE*2,END);g.clip();for(const [sx,dx] of [[1,0],[-1,1],[-1,w*2-1]]){g.save();g.translate(dx,h*2);g.scale(sx,-1);g.drawImage(art,0,0,w,h,0,0,w,h);g.restore()}g.restore()
  const UP=110,falls=SeaMemory.canvas();falls.width=w;falls.height=END+UP;const q=falls.getContext('2d')
  const v=q.createLinearGradient(0,0,0,END+UP);v.addColorStop(0,'#f4e6c300');v.addColorStop(.42,'#eeead2');v.addColorStop(.7,'#a9cfcc');v.addColorStop(1,'#5b9094')
  q.fillStyle=v;q.fillRect(0,0,w,END+UP);q.globalCompositeOperation='destination-in'
  const m=q.createLinearGradient(240,0,922,0);for(const [s,c] of [[0,'#0000'],[.12,'#0004'],[.3,'#000'],[.7,'#000'],[.88,'#0004'],[1,'#0000']])m.addColorStop(s,c)
  q.fillStyle=m;q.fillRect(0,0,w,END+UP);g.drawImage(falls,0,h-UP);falls.width=falls.height=0
  {const l=g.createLinearGradient(0,h,0,h+END);l.addColorStop(0,DARK+'00');l.addColorStop(1,DARK+'b0');g.fillStyle=l;g.fillRect(-SIDE,h,w+SIDE*2,END)}
  fade(-SIDE,0,60,0,-SIDE,-TOP,SIDE+60,h+TOP+END);fade(w+SIDE,0,w-60,0,w-60,-TOP,SIDE+60,h+TOP+END);fade(0,-TOP,0,60,-SIDE,-TOP,w+SIDE*2,TOP+60)
  return s
 }
 function ground(g,r,ox,oy){
  load();g.fillStyle=DARK;g.fillRect(-2600,-2600,5600,6400)
  if(!art.naturalWidth)return
  stage||=build();const k=HALL_SIZE,t=r.fxTime||0
  g.drawImage(stage,ox-SIDE*k,oy-TOP*k,stage.width*k,stage.height*k);alive(g,ox,oy,t)
  // The falls run down.
  g.save();g.lineCap='round';g.strokeStyle='#fbfffa'
  for(let i=0;i<30;i++){const q=(i*.618+t*(.7+i%5*.09))%1,x=ox+(352+i*61%450)*k,y=oy+H+4+q*(END-40)*k;g.globalAlpha=.55*Math.sin(q*Math.PI);g.lineWidth=1.2+i%3*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(i)*1.5,y+(20+i%4*9)*k);g.stroke()}
  g.restore()
 }
 // Sideways the screen is wider than the cave: hold the picture in the middle instead of him.
 function shift(r){
  const left=r.px-200-gameHUD.wing,width=400+gameHUD.wing*2,spare=60
  if(width>=W+spare*2)return left+width/2-W/2
  return left<-spare?left+spare:left+width>W+spare?left+width-W-spare:0
 }
 function view(r){
  const g=c,h=gameHUD.height,mid=gameHUD.center(),low=H-r.py,cy=r.travel?Math.max(mid,Math.min(h-215,h-95-low)):mid,ox=200-r.px,oy=cy-r.py
  if(!r.travel){ground(g,r,ox,oy);return LoadoutSheet.standing(r).forEach(s=>s.draw(g,s.x+ox,s.y+oy))}
  g.save();g.translate(shift(r),0)
  ground(g,r,ox,oy)
  LoadoutSheet.drawWorld(r,cy,false)
  const list=LoadoutSheet.standing(r).map(s=>[s.y,()=>s.draw(g,s.x+ox,s.y+oy)]),q=mission(r)
  const him=r.hall.bow||lionAt(),X=him.x+ox,Y=him.y+oy+88*.4
  if(has(119))list.push([him.y+35,()=>still(g,'JadeLion',0,2,X,Y,him.face||-1)])
  else list.push([him.y+35,()=>still(g,'JadeLion',0,1,X,Y,-1,!has(118))])
  list.push([r.py+HALL_FEET,()=>heroSprite({...r,x:200,y:cy})])
  if(dist(r,q.point)>=30){g.save();g.strokeStyle='#5b3714a0';g.lineWidth=6;g.beginPath();g.arc(q.point.x+ox,q.point.y+oy,22+3*Math.sin(r.time*4),0,7);g.stroke();g.restore()}   // the gold ring is hard to see on this pale floor
  list.sort((a,b)=>a[0]-b[0]);for(const o of list)o[1]()
  const held=drag;drag=null;travelHUD(r,r.land,goal(r),h,cy,dist(r,q.point)<30?null:q);drag=held   // standing on it: the button says the rest
  g.restore()
  if(drag){circle(drag.a,drag.b,30,'#14221b66');circle(drag.x,drag.y,14,'#ffefc8aa')}
 }
 const dispose=()=>{if(stage){stage.width=stage.height=0;stage=null}}
 // The quest card and the marker while he is inside.
 const words={117:'Cross the stone bridge over the stream.',118:'A fire burns in the hearth on the left. Someone has kept it going.',114:'The Jade Lion bows. Climb the steps to the stone throne.'}
 const missionWas=mission
 mission=function(r){
  if(!r?.hall)return missionWas.apply(this,arguments)
  if(!r.travel)return null
  const p=hallGoal();return {type:'hall',title:'Water Curtain Cave',via:[],point:p,label:p.name,detail:words[p.id],tall:p.tall}
 }
 const saveWas=saveQuest
 saveQuest=function(r){
  const out=r.hall?.out;if(!out)return saveWas.apply(this,arguments)
  const at=[r.px,r.py];[r.px,r.py]=[out.x,out.y];try{return saveWas.apply(this,arguments)}finally{[r.px,r.py]=at}
 }
 // The mountain's daylight and the wall of mist stay outside.
 const lightWas=mountainLight
 mountainLight=function(m,r){if(r?.hall)return;return lightWas.apply(this,arguments)}
 const mistWas=ArenaMist.draw
 ArenaMist.draw=function(g,r){if(r?.hall)return;return mistWas.apply(this,arguments)}
 const put=(r,p)=>Object.assign(r,{x:p.x,y:p.y,px:p.x,py:p.y,cam:null,lastStepX:null,lastStepY:null,stepPrints:[],walk:0})

 // ---- Unsaved test links: #lion (coming in), #lion-hearth, #lion-fight, #lion-throne ----
 function preview(kind){
  if(run){if(!freeMode&&run.travel)saveQuest(run);active=false;run=null}
  if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route()
  startMountainReplay(false);const r=run,s=r.land.wild.secrets[0]
  r.wave=3;r.collected=[...new Set([...r.collected.filter(i=>i<114||i>119),30,45,103,110,111,112,113,...({hearth:[117],fight:[117,118],throne:[117,118,119]}[kind]||[])])]
  r.px=r.x=s.x;r.py=r.y=s.y;r.travel={};enterHall(r)
  if(kind==='hearth')put(r,hallAt(400,700));if(kind==='throne')put(r,hallAt(560,720))
  if(kind==='fight'){put(r,hallStops[1]);wakeLion(r)}
  active=true;deck();return r
 }
 const hash=()=>{const m=location.hash.match(/^#lion(?:-(hearth|fight|throne))?$/);if(m)setTimeout(()=>preview(m[1]||''),0)}
 addEventListener('hashchange',hash);setTimeout(hash,50)
 return {load,view,free,dispose,say,put,ring,lionAt,preview}
})()
window.LionHall=LionHall

function enterHall(r){
 if(!r.land.route||r.wave!==3||!has(30)||!has(45)||!has(103)||!inReach(r,r.land.wild.secrets[0],63))return false
 const f=r.land.wild.falls
 LionHall.load();MobAnim.load('lion')
 r.hall={out:{x:f.x,y:f.y-40},auto:false}
 LionHall.put(r,hallAt(...HALL_IN));r.travel={};r.action='';r.nearNpc=null;r.wind=null
 LionHall.say(r,'A dry cave behind the falls, big enough for the whole troop.',3.2)
 drag=null;keys.clear();saveQuest(r);deck();return true
}
function leaveHall(r,won=false){
 const f=r.land.wild.falls
 r.hall=null;LionHall.dispose();LionHall.put(r,{x:f.x,y:f.y+54});r.travel={};r.action='';r.wind=null
 r.notice=0;keys.clear();drag=null
 if(!won){saveQuest(r);deck();return}
 if(!has(114))r.collected.push(114)
 const healed=Math.min(20,Math.max(0,stats.hp-r.hp))
 r.hp+=healed;completeStory(r)
 active=false;deck();paint()
 panel.innerHTML='<div class="journeyCard"><small>WATER CURTAIN CAVE · COMPLETE</small><h2>Handsome Monkey King</h2><p>The Jade Lion bows. Your troop has its home behind the falls again, and the stone throne is yours.</p>'+Abilities.card(14)+'<p>Cave sanctuary · '+(healed?'+'+healed+' HP':'Full health')+'</p><button class="gold" onclick="startFight()">Continue journey</button></div>'
}
function hallGoal(){
 return hallStops[!has(117)?0:!has(119)?1:2]
}
function hallNearby(r){
 const goal=hallGoal()
 if(dist(r,goal)<48)return goal
 if(dist(r,hallStops[3])<34&&!r.hall.auto)return hallStops[3]
}
function hallLabel(r){
 const spot=hallNearby(r)
 const label=spot?spot.action:GuidingWind.LABEL
 if($('attack').textContent!==label)$('attack').textContent=label
}
function hallAction(r){
 const spot=hallNearby(r)
 if(!spot){GuidingWind.blow(r);return}
 r.hall.auto=false
 if(!spot.id)return leaveHall(r)
 if(spot.id===114){if(has(119))leaveHall(r,true);return}
 if(spot.id===117){
  markStory(r,117)
  LionHall.say(r,'Dry stone above a stream. A fire still burns to the west.')
 }else{
  markStory(r,118)
  wakeLion(r)
 }
 if(r.travel)hallLabel(r)
}
function wakeLion(r){
 const [first,each,most]=HALL_LION.health,hp=first+Math.min(most,stats.n*each),{ring}=LionHall
 if(!r.hall.out){r.hall.out={x:r.px,y:r.py};LionHall.put(r,hallStops[1])}   // put straight into the cave by a test
 const lion={jade:true,region:0,slot:1,boss:true,featured:false,cycle:0,role:'charge',seed:0,...LionHall.lionAt(),t:1.3,max:hp,hp,release:0}
 r.hall.auto=false;r.hall.bow=null
 engageRoam(r,{name:'Jade Lion',foes:[lion],arenaX:ring.x,arenaY:ring.y,arenaR:ring.r})
 gameHUD.banner?.('Jade Lion','A bell rings. The statue stands up.')
 drag=null;keys.clear();deck()
}
function settleLion(r,won){
 const lion=r.roam.pack.foes[0]
 ArenaMist.leave(r);r.arenaFX=null
 r.wave--;r.roam=null;r.travel={}
 Object.assign(r,{stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,
  bursts:[],bound:0,hurt:0,hazards:[],foes:[],chase:false,cloudTarget:null,sweep:false,pending:false})
 r.buff.fill(0);drag=null;keys.clear()
 if(won){
  LionHall.put(r,r)
  r.hall.bow={x:lion.x,y:lion.y,face:r.x<lion.x?-1:1}
  markStory(r,119)
  LionHall.say(r,'The Jade Lion bows. The stone throne is yours.',4)
 }else{
  LionHall.put(r,hallAt(600,1440));r.hp=Math.max(r.hp,Math.ceil(stats.hp*.65))
  LionHall.say(r,'The lion threw you out. Go back to the hearth to try again.',4)
 }
 saveQuest(r);deck()
}
// The next spot to walk to: over the bridge, round the stove and the table, and up the steps in the middle.
function hallAim(r,goal){
 const bridge=hallAt(598,1100),stairs=hallAt(600,585)
 if(r.y>bridge.y+6&&goal.y<r.y)return {x:bridge.x,y:Math.abs(r.x-bridge.x)>26&&r.y>hallAt(0,1345).y?Math.max(r.y,hallAt(0,1395).y):bridge.y}
 if(goal.id===114&&r.y>stairs.y+6)return stairs
 if(r.y<stairs.y-6&&goal.y>r.y)return stairs
 return goal
}
function hallWalk(r,dt,x,y){
 r.time+=dt;r.fxTime+=dt;ArenaMist.tick(r,dt)
 const h=r.hall,goal=hallGoal()
 if(drag||keys.size)h.auto=false
 if(h.auto){
  if(dist(r,goal)<37)h.auto=false
  else{const next=hallAim(r,goal);x=next.x-r.x;y=next.y-r.y}
 }
 const d=Math.hypot(x,y)
 if(d>(drag?6:0)){
  const speed=mapSpeed(r,d,!!drag)*HALL_PACE,step=Math.min(h.auto?d:Infinity,dt*speed),base=Math.atan2(y,x)
  for(const turn of [0,.4,-.4,.8,-.8,1.2,-1.2]){const nx=r.x+Math.cos(base+turn)*step,ny=r.y+Math.sin(base+turn)*step;if(LionHall.free(nx,ny)||!LionHall.free(r.x,r.y)){r.x=nx;r.y=ny;break}}
  if(Math.abs(x)>.05)r.face=Math.sign(x)
  r.heading=base;r.walk+=dt*13*(.4+.6*speed/210)
 }else r.walk=0
 r.px=r.x;r.py=r.y
 if(dist(r,goal)<37)h.auto=false
 if(r.y+HALL_FEET>HALL_BOTTOM*HALL_SIZE)return leaveHall(r)
 hallLabel(r)
}
function confineDuel(body){leash(body,LionHall.ring,LionHall.ring.r*ARENA_CLAMP_RATIO)}
// Also the elder's memory of him in a story scene (story-scenes.js).
function drawJadeLion(f,r){c.save();c.translate(f.x,f.y);MobAnim.draw(c,f,r,48);c.restore()}
