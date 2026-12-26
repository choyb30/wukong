// The fights of Yellow Springs: patrols of ghost soldiers, the White and the Black Summoner as a pair, Horse-Face on
// the road (two phases), and Ox-Head, the boss at the Ghost Gate, in three phases. They stand on the map (POSTS); coming near starts the fight in a ring of mist, like the
// mountain's patrols. Every move is a small script (function*) that runs once a frame, as in snow-guards.js: warning pictures,
// the blow, then an opening. Pictures and how they flow: underworld-mobs.js. The quests around them: underworld-quests.js.
const UnderworldFights=(()=>{
 // ===== YELLOW SPRINGS FIGHT TUNING (seconds, map steps) =====
 const WHO={   // hits: plain hits to beat one; speed per phase; near: how far beside Wukong he stands to strike; pause: between two moves, per phase
  ghost:{hits:9,speed:[92],near:74,pause:[.8]},
  white:{hits:38,speed:[88,118],near:88,pause:[.8,.4]},
  black:{hits:38,speed:[88,118],near:88,pause:[.8,.4]},
  horse:{hits:74,speed:[112,142],near:128,pause:[.5,.26]},
  ox:{hits:95,speed:[82,102,122],near:118,pause:[.6,.4,.22]}}
 const BLOW={   // share of Wukong's full health a blow costs, before his armour
  thrust:.13,chop:.17,rope:.07,grab:.2,stab:.18,slam:.24,ring:.13,charge:.24,hand:.12,spear:.19,sweep:.2,leap:.25}
 const LANE=27,TRACK=78,LOCK=.17                 // blows go sideways in a lane this wide (half); he shifts up and down with Wukong this fast, until this long before the blow
 const HURRY=1.7                                 // how much faster they close in from far away
 const BACKING=.3                                 // and how much slower they step back from him, so a fight stays in the middle
 const OPEN=1.5                                  // damage he takes while dizzy or worn out
 const POISE=2.4                                 // a ghost flinches when hit, but not again within this time
 const THRUST={warn:.55,reach:100,lunge:30,rest:.75},CHOP={warn:.66,at:58,size:50,rest:.85}
 const FADE={out:.3,gone:.75,warn:.6}             // a ghost melts away and comes back on the other side
 const ROPE={warn:[.8,.6],reach:265,pull:.4,bound:.75,rest:.9},GRAB={warn:[.56,.44],reach:112,lunge:38,rest:.8}
 const STAB={warn:[.62,.54,.46],again:.34,reach:172,lunge:34,rest:.75},SLAM={warn:[.85,.74,.62],at:84,size:66,rest:.95,ring:[40,230],time:.75}
 const CHARGE={warn:.62,again:.36,speed:470,size:50,runs:[1,2,3],dizzy:1.9}
 // Horse-Face: quick, with a long spear. The sweep reaches behind him too, so step away or dodge; after a missed leap his spear is stuck.
 const SPEAR={warn:[.58,.46],again:.32,more:[1,2],reach:196,lunge:40,rest:.6},SWEEP={warn:[.74,.6],reach:138,back:56,lane:62,rest:.8}
 const LEAP={warn:[.6,.5],again:.26,time:.44,at:72,size:60,jumps:[1,3],stuck:1.7}
 const HANDS={count:[0,3,5],gap:.42,warn:.72,up:.8,size:34,bound:.6,tall:62}   // the dead reach up under Wukong's feet
 const PHASE={ox:[.68,.35],horse:[.5]},ROAR=1.2   // health left when the next phase starts
 const CALLED=[2,4]                              // ghosts he calls up for phase two, and how many hits each takes
 const TURNS=[2,.75]                             // how many may strike at once, and the least time between two blows of a group
 const RING=300,ROOM=.8,NOTICE=165,GRACE=4,BACK=150      // size of the ring, and how much of it can be walked (its rim is thick mist); how near starts a fight; seconds of peace after leaving; seconds until a beaten patrol is back
 const HEAL=.35,FEET=22                          // health won back after a fight; from a fighter's middle down to his feet
 const GLOW={ghost:[95,'#78ffb0'],white:[120,'#cfd8ff'],black:[120,'#cfd8ff'],ox:[190,'#ffb27a'],horse:[190,'#ffb27a']}   // the light round each in a fight, so nobody is lost in the dark
 const LOAD=1500                                 // their pictures are loaded when he is this near
 // Where they stand, in metres, and the way a patrol walks.
 const POSTS=[
  {id:'ghosts',name:'Ghost patrol',sub:'Soldiers of the Ghost Gate',at:[1532,1552],again:true,who:[['ghost',-7,-3],['ghost',7,3]],walk:[-9,-7]},
  {id:'summoners',name:'White and Black Summoners',sub:'They came to fetch you',at:[1395,1500],who:[['white',-6,-3],['black',6,-3]],walk:[0,0]},
  {id:'guard',name:'Gate patrol',sub:'Soldiers of the Ghost Gate',at:[1338,1490],again:true,who:[['ghost',-8,0],['ghost',2,-4],['ghost',9,3]],walk:[8,0]},
  {id:'horse',name:'Horse-Face',sub:'Spear of the Ghost Gate',at:[1262,1489],who:[['horse',0,-6]],walk:[0,0]},
  {id:'ox',name:'Ox-Head',sub:'Keeper of the Ghost Gate',at:[1190,1452],who:[['ox',0,-7]],walk:[0,0]},
  // Only there when quest 3 puts them there (old-monkey.js)
  {id:'graveguard',quest:true,name:'The Registrar’s soldiers',sub:'They write, and these fetch',at:[540,1434],who:[['ghost',8,-4],['ghost',11,2],['ghost',-9,1]],walk:[0,0]},
  {id:'cartguard',quest:true,name:'Black Summoner',sub:'On cart duty',at:[1333,1049],who:[['black',6,-2],['ghost',-8,3],['ghost',10,4]],walk:[0,0]}]
 // =======================================
 const K=SnowGuards.kit,{wait,shake}=K,M=UnderworldMobs,KINDS=M.KINDS,U=unitsPerMetre
 let posts=null,fell=[],turn=-9,guests=[]          // guests: people a quest has brought along (underworld-quests.js)
 const hooks={before:null}                         // before(r,post): true when a quest has something to say first
 const on=r=>r?.subzone==='underworld'
 const alive=r=>r.foes||[],own=f=>!!f?.uw,big=f=>f.uw==='ox'||f.uw==='horse'   // big: the generals of the gate, who fight alone
 const far=(g,x=g.r.x,y=g.r.y)=>Math.hypot(x-g.f.x,y-g.f.y)
 const kindsOf=o=>[...new Set(o.who.map(w=>w[0]).concat(o.id==='ox'?['ghost']:[]))]

 // ---------- One fighter ----------
 function foe(kind,x,y,hits=WHO[kind].hits){
  const r=run,hp=Math.max(1,Math.ceil(stats.atk*(r.power||1)*strikePower()*hits)),boss=kind!=='ghost'
  return {region:0,slot:3,featured:false,kind:0,role:'punch',seed:Math.floor(Math.random()*9),boss,uw:kind,homeX:x,homeY:y,x,y,hp,max:hp,plainHits:hits,t:1,cycle:0}
 }
 function mind(f,r){
  if(f.gv)return f.gv
  const m=M.mob(f.uw,f.x,f.y+FEET,[]);m.face=r.x<f.x?-1:1
  return f.gv={f,r,m,k:WHO[f.uw],stage:0,script:null,label:null,soon:false,open:false,safe:false,busy:false,poise:0,hp:f.hp,stop:0,last:null,ring:null,hands:[]}
 }
 const pose=(g,name,list)=>{g.m.clip=name;g.m.list=list;g.m.at=0}
 const still=g=>{g.m.clip=null;g.m.list=null}
 const look=g=>{g.m.face=g.r.x<g.f.x?-1:1}
 function shift(g,x,y){   // moves him, inside the ring; true when the ring stopped him
  const o=getCampArena(g.r),far=o.r*ROOM+(big(g.f)?-32:6),d=Math.hypot(x-o.x,y-o.y),k=d>far?far/d:1
  g.f.x=o.x+(x-o.x)*k;g.f.y=o.y+(y-o.y)*k;return k<1
 }
 function hurt(g,what,near){
  const r=g.r;if(!near||r.dying)return false
  const hp=r.hp;g.hurt(BLOW[what]*stats.hp/(8+r.wave+Math.min(15,arenaWins())))
  if(r.hp<hp){g.stop=.07;return true}
  return false
 }
 const lane=(g,reach)=>{const d=(g.r.x-g.f.x)*g.m.face;return d>-14&&d<reach&&Math.abs(g.r.y-g.f.y)<LANE}
 const say=(g,text)=>{g.r.callout={text,col:'#8dffd6',t:1.1,x:g.f.x,y:g.f.y-KINDS[g.f.uw].tall+10}}
 const walkFeet=(g,go,a)=>{const m=g.m,s=KINDS[m.kind];m.moving=1;m.gait=s.stride?(m.gait+(Math.cos(a)*m.face<-.3?-1:1)*go/(s.stride*s.tall/s.body)+1)%1:(m.gait+go*.012)%1}
 // One blow. `cut` = the picture of the clip where it lands; the pictures before it are stretched to the length of the warning.
 function*blow(g,clip,cut,o){
  const all=M.CLIPS[g.m.kind][clip],before=all.slice(0,cut).reduce((s,f)=>s+f[1],0),k=o.warn/before
  look(g);pose(g,clip,all.map((f,i)=>i<cut?[f[0],f[1]*k,...f.slice(2)]:f));g.label={label:o.label};g.busy=true;o.start?.()
  yield*wait(o.warn,(q,dt)=>{
   const left=o.warn*(1-q)
   if(left>LOCK){look(g);const d=g.r.y-g.f.y;shift(g,g.f.x,g.f.y+Math.sign(d)*Math.min(Math.abs(d),TRACK*dt))}
   g.soon=left<PERFECT_WINDOW
  })
  g.label=null;g.soon=false;let landed=false;o.strike?.()
  yield*wait(o.time||.14,(q,dt)=>{if(o.lunge&&!landed)shift(g,g.f.x+g.m.face*o.lunge/(o.time||.14)*dt,g.f.y);if(!landed)landed=hurt(g,o.what,o.hit(q))})
  o.after?.(landed)
  const left=all.slice(cut).reduce((s,f)=>s+f[1],0)-(o.time||.14);if(left>0)yield*wait(left)
  still(g);g.busy=false
  return landed
 }
 function*rest(g,time,open){g.open=!!open;yield*wait(time);g.open=false}
 // Beside Wukong, on the side he is on, waiting for his turn. Those who wait keep a little further off.
 function*stalk(g,time,near=g.k.near){
  const o=getCampArena(g.r);let side=Math.sign(g.f.x-g.r.x)||1,t=0
  while(true){
   const dt=yield;t+=dt;look(g)
   if(Math.hypot(g.r.x+side*near-o.x,g.r.y-o.y)>o.r*ROOM+16&&Math.hypot(g.r.x-side*near-o.x,g.r.y-o.y)<o.r*ROOM)side=-side   // no room between Wukong and the mist: he goes round
   const mine=t>=time&&myTurn(g),gap=mine||big(g.f)?near:near+34,want=crowd(g,{x:g.r.x+side*gap,y:g.r.y+(mine?0:(g.slot||0)*46)}),dx=want.x-g.f.x,dy=want.y-g.f.y,d=Math.hypot(dx,dy)
   if(d>5){const a=Math.atan2(dy,dx),go=Math.min(d,g.k.speed[g.stage]*(d>150?HURRY:(g.f.x-g.r.x)*dx+(g.f.y-g.r.y)*dy>0?BACKING:1)*dt);shift(g,g.f.x+Math.cos(a)*go,g.f.y+Math.sin(a)*go);walkFeet(g,go,a)}else g.m.moving=0
   if(mine&&(d<9||t>time+.9||far(g)<near+14&&Math.abs(g.r.y-g.f.y)<26)){g.m.moving=0;turn=g.r.fxTime||0;return}
  }
 }
 // Two of them never stand in each other.
 function crowd(g,p){for(const f of alive(g.r))if(f!==g.f&&own(f)&&Math.hypot(f.x-p.x,f.y-p.y)<44)p.y+=(g.f.y<f.y?-1:1)*30;return p}
 const myTurn=g=>big(g.f)||(g.r.fxTime||0)-turn>=TURNS[1]&&alive(g.r).filter(f=>f!==g.f&&f.gv?.busy).length<TURNS[0]

 // ---------- Ghost soldiers ----------
 const thrust=g=>blow(g,'thrust',4,{label:'Thrust',what:'thrust',warn:THRUST.warn,lunge:THRUST.lunge,hit:()=>lane(g,THRUST.reach)})
 const chop=g=>blow(g,'slam',4,{label:'Chop',what:'chop',warn:CHOP.warn,strike:()=>shake(g,3),hit:()=>far(g,g.r.x-g.m.face*CHOP.at)<CHOP.size})
 function*fade(g){   // gone, and suddenly on the other side of him
  g.busy=true;yield*wait(FADE.out,q=>{g.m.alpha=1-q})
  g.safe=true;yield*wait(FADE.gone);const side=-(Math.sign(g.f.x-g.r.x)||1)
  const o=getCampArena(g.r),out=s=>Math.hypot(g.r.x+s*g.k.near-o.x,g.r.y-o.y)>o.r*ROOM+16
  shift(g,g.r.x+(out(side)&&!out(-side)?-side:side)*g.k.near,g.r.y);look(g);g.safe=false;yield*wait(.22,q=>{g.m.alpha=q});g.m.alpha=1
  return yield*blow(g,'thrust',4,{label:'Behind you',what:'thrust',warn:FADE.warn,lunge:THRUST.lunge,hit:()=>lane(g,THRUST.reach)})
 }
 function*ghost(g,angry){   // angry: he has just been hit and strikes back
  if(!angry)yield*wait(.35+Math.random()*.4)
  while(true){
   yield*stalk(g,angry?0:g.k.pause[0]*(.7+Math.random()*.7));angry=false;const q=Math.random(),m=q<.48?thrust:q<.8||g.last===fade?chop:fade;g.last=m
   const hit=yield*m(g);yield*rest(g,(m===chop?CHOP:THRUST).rest*(hit?.6:1),!hit)
  }
 }
 // ---------- The two Summoners ----------
 function*rope(g){
  const r=g.r;let caught=false
  const warn=ROPE.warn[g.stage]
  caught=yield*blow(g,'throw',3,{label:'Soul rope',what:'rope',warn,time:.2,start:()=>{g.m.hero={x:r.x,y:r.y}},strike:()=>{g.m.hero={x:r.x,y:r.y}},hit:q=>q>.45&&lane(g,ROPE.reach),after:hit=>{if(hit){g.pull=ROPE.pull;r.bound=Math.max(r.bound||0,ROPE.bound)}}})
  if(caught)for(const f of alive(r))if(f!==g.f&&f.gv&&['white','black'].includes(f.uw)&&!f.gv.busy)f.gv.eager=true   // the other one is on him at once
  return caught
 }
 const grab=g=>blow(g,'reach',3,{label:'Seize',what:'grab',warn:GRAB.warn[g.stage],lunge:GRAB.lunge,hit:()=>lane(g,GRAB.reach)})
 function*summoner(g){
  yield*wait(.5+(g.slot?.6:0))
  while(true){
   const far=g.eager?false:g.last!==rope||Math.random()<.35
   yield*stalk(g,g.eager?0:g.k.pause[g.stage]*(.8+Math.random()*.5),far?165:g.k.near);g.eager=false
   const m=far?rope:grab;g.last=m;let hit=yield*m(g)
   if(g.stage&&Math.random()<.65){look(g);if(hit||m===grab){yield*wait(.1);hit=yield*grab(g)}else hit=yield*rope(g)}   // alone, he no longer stops after one
   yield*rest(g,(m===rope?ROPE:GRAB).rest*(hit?.5:1),!hit)
  }
 }
 // ---------- Ox-Head ----------
 function*stab(g){
  let hit=false
  for(let n=0;n<=g.stage;n++){
   hit=yield*blow(g,'stab',3,{label:n?'Again':'Trident',what:'stab',warn:n?STAB.again:STAB.warn[g.stage],lunge:STAB.lunge,hit:()=>lane(g,STAB.reach)});if(hit)break
  }
  yield*rest(g,STAB.rest*(hit?.6:1))
 }
 function*slam(g){
  const at={};let hit=yield*blow(g,'slam',3,{label:'Ground breaker',what:'slam',warn:SLAM.warn[g.stage],
   strike:()=>{shake(g,9);at.x=g.f.x+g.m.face*SLAM.at;at.y=g.f.y;if(g.stage)g.ring={...at,d:SLAM.ring[0],t:0,done:false}},hit:()=>Math.hypot(g.r.x-at.x,g.r.y-at.y)<SLAM.size})
  if(hit&&g.ring)g.ring.done=true
  yield*rest(g,SLAM.rest,!hit)
 }
 function*charge(g){
  let hit=false
  for(let n=0;n<CHARGE.runs[g.stage];n++){
   const warn=n?CHARGE.again:CHARGE.warn;let a=0;g.busy=true;pose(g,'charge',[[12,.1],[16,9,-14]]);g.label={label:'Charge'}
   yield*wait(warn,q=>{if(warn*(1-q)>LOCK){look(g);a=Math.atan2(g.r.y-g.f.y,g.r.x-g.f.x)}g.soon=warn*(1-q)<PERFECT_WINDOW&&far(g)<150})
   g.label=null;let t=0,wall=false;hit=false;const run=[6,17,18,17]
   while(!wall&&t<1.5){
    const dt=yield;t+=dt;wall=shift(g,g.f.x+Math.cos(a)*CHARGE.speed*dt,g.f.y+Math.sin(a)*CHARGE.speed*dt);pose(g,'charge',[[run[Math.floor(t*11)%4],9]]);g.m.at=.3
    g.soon=!hit&&far(g)<CHARGE.size+CHARGE.speed*PERFECT_WINDOW;if(!hit)hit=hurt(g,'charge',far(g)<CHARGE.size)
   }
   g.soon=false;shake(g,7);pose(g,'charge',[[16,.3,0,'dust']]);yield*wait(.26)
  }
  g.busy=false
  if(hit){still(g);yield*rest(g,.5);return}
  say(g,'DIZZY!');pose(g,'hit',[[15,.3],[7,9]]);yield*rest(g,CHARGE.dizzy,true);still(g)
 }
 function*hands(g){
  g.busy=true;pose(g,'slam',[[12,.12],[4,.2],[13,9,-8]]);g.label={label:'The dead rise'};yield*wait(.4)
  for(let n=0;n<HANDS.count[g.stage];n++){g.hands.push({x:g.r.x,y:g.r.y,t:0,hit:false,flip:n%2});yield*wait(HANDS.gap)}
  g.label=null;pose(g,'slam',[[14,.08],[5,.4],[12,.2]]);yield*wait(.65);still(g);g.busy=false;yield*rest(g,.7,true)
 }
 const PLANS=[[[stab,45],[slam,35],[charge,20]],[[stab,30],[slam,25],[charge,20],[hands,25]],[[stab,28],[slam,22],[charge,28],[hands,22]]]
 function*ox(g){
  yield*wait(.6);yield*choose(g,PLANS)
 }
 function*choose(g,plans){   // never the same move twice in a row
  while(true){
   yield*stalk(g,g.k.pause[g.stage]);const list=plans[g.stage].filter(([m])=>m!==g.last);let k=Math.random()*list.reduce((s,[,w])=>s+w,0);g.last=list.find(([,w])=>(k-=w)<0)[0];yield*g.last(g)
  }
 }
 // ---------- Horse-Face ----------
 function*spear(g){
  let hit=false
  for(let n=0;n<=SPEAR.more[g.stage];n++){
   hit=yield*blow(g,'stab',2,{label:n?'Again':'Spear',what:'spear',warn:n?SPEAR.again:SPEAR.warn[g.stage],lunge:SPEAR.lunge,hit:()=>lane(g,SPEAR.reach)});if(hit)break
  }
  yield*rest(g,SPEAR.rest*(hit?.6:1))
 }
 function*sweep(g){
  const hit=yield*blow(g,'slam',2,{label:'Low sweep',what:'sweep',warn:SWEEP.warn[g.stage],strike:()=>shake(g,4),
   hit:()=>{const d=(g.r.x-g.f.x)*g.m.face;return d>-SWEEP.back&&d<SWEEP.reach&&Math.abs(g.r.y-g.f.y)<SWEEP.lane}})
  yield*rest(g,SWEEP.rest,!hit)
 }
 function*leap(g){   // he jumps to where Wukong was, spear first
  let hit=false;g.busy=true
  for(let n=0;n<LEAP.jumps[g.stage]&&!hit;n++){
   const warn=n?LEAP.again:LEAP.warn[g.stage],from={},to={};pose(g,'charge',[[8,.08],[1,9,-20]]);g.label={label:n?'Again':'Leap'}
   yield*wait(warn,q=>{if(warn*(1-q)>LOCK||to.x==null){look(g);to.x=g.r.x-g.m.face*LEAP.at;to.y=g.r.y}})
   from.x=g.f.x;from.y=g.f.y;pose(g,'charge',[[6,LEAP.time,0,'leap']])
   yield*wait(LEAP.time,q=>{shift(g,from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q);g.soon=LEAP.time*(1-q)<PERFECT_WINDOW&&far(g,g.r.x-g.m.face*LEAP.at)<LEAP.size+20})
   g.label=null;g.soon=false;shake(g,6);pose(g,'charge',[[2,9,0,'dust']]);yield*wait(.12,()=>{if(!hit)hit=hurt(g,'leap',far(g,g.r.x-g.m.face*LEAP.at)<LEAP.size)});yield*wait(.16)
  }
  g.busy=false
  if(hit){still(g);yield*rest(g,.5);return}
  say(g,'SPEAR STUCK!');pose(g,'slam',[[5,9]]);yield*rest(g,LEAP.stuck,true);still(g)
 }
 const RIDES=[[[spear,45],[sweep,30],[leap,25]],[[spear,36],[sweep,28],[leap,36]]]
 function*horse(g){yield*wait(.5);yield*choose(g,RIDES)}
 function*bolt(g){   // phase two: he throws his head back, then comes leaping
  g.safe=true;g.busy=true;look(g);pose(g,'notice',[[3,.3],[0,.3],[8,9]]);shake(g,7);yield*wait(ROAR*.8);clean(g);yield*leap(g);yield*choose(g,RIDES)
 }
 const clean=g=>{still(g);Object.assign(g,{label:null,soon:false,open:false,busy:false,safe:false,ring:null,hands:[]});g.m.moving=0;g.m.alpha=1}
 function*rage(g){   // a new phase: he cannot be hurt while he roars
  g.safe=true;g.busy=true;look(g);pose(g,'notice',[[12,.2],[4,.25],[13,9]]);shake(g,9);const o=getCampArena(g.r),r=g.r
  if(g.stage===1)for(let i=0;i<CALLED[0];i++){const f=foe('ghost',o.x+(i?1:-1)*190,o.y+40,CALLED[1]);r.foes.push(f);const n=mind(f,r);n.m.alpha=0;n.slot=i?1:-1;n.rise=.8}
  yield*wait(ROAR);clean(g);yield*(g.stage===1?hands:charge)(g);yield*ox(g)
 }
 const BRAIN={ghost,white:summoner,black:summoner,ox,horse}
 function start(g,script){clean(g);g.script=script;script.next()}

 // ---------- A step of one fighter ----------
 function tick(f,r,dt,hurtHim){
  const g=mind(f,r);g.r=r;g.hurt=hurtHim
  if(f.open>0&&!onFirstMap())f.open-=dt
  if(g.stop>0){g.stop-=dt;return}
  if(g.rise>0){g.rise-=dt;g.m.alpha=1-Math.max(0,g.rise)/.8}
  if(!g.script)start(g,BRAIN[f.uw](g))
  g.poise-=dt;g.m.at+=dt
  if(f.uw==='horse'&&!g.stage&&f.hp<=f.max*PHASE.horse[0]){g.stage=1;f.phase2=true;g.last=null;start(g,bolt(g));r.message='“Hold still, little monkey!”';r.notice=(r.time||0)+2.8}
  if(f.uw==='ox'&&g.stage<2&&f.hp<=f.max*PHASE.ox[g.stage]){
   g.stage++;f.phase2=true;g.last=null;start(g,rage(g));r.message=g.stage===1?'“You lot! Up! Hold him down!”':'“Nobody leaves the Underworld!”';r.notice=(r.time||0)+2.8
  }
  if(f.hp<g.hp-.5&&f.uw==='ghost'&&g.poise<=0&&!g.busy&&!g.safe){g.poise=POISE;start(g,(function*(){pose(g,'hit');yield*wait(.36);still(g);yield*ghost(g,true)})())}
  g.hp=f.hp
  g.script.next(dt)
  if(g.pull>0){   // the rope drags him in
   g.pull-=dt;const d=far(g);if(d>62){const v=Math.min(d-60,340*dt),a=Math.atan2(f.y-r.y,f.x-r.x);r.x+=Math.cos(a)*v;r.y+=Math.sin(a)*v}
  }
  if(g.ring){
   const o=g.ring;o.t+=dt/SLAM.time;o.d=SLAM.ring[0]+(SLAM.ring[1]-SLAM.ring[0])*o.t;const d=Math.hypot(r.x-o.x,(r.y-o.y)*1.25)
   if(!o.done){if(d>o.d&&d-o.d<48)g.soon=true;else if(!g.label)g.soon=false;if(Math.abs(d-o.d)<14)o.done=hurt(g,'ring',true)}
   if(o.t>=1){g.ring=null;g.soon=false}
  }
  let near=false
  for(const h of g.hands){
   h.t+=dt;const d=Math.hypot(r.x-h.x,r.y-h.y);if(h.t<HANDS.warn&&HANDS.warn-h.t<PERFECT_WINDOW&&d<HANDS.size+12)near=true
   if(!h.hit&&h.t>=HANDS.warn&&h.t<HANDS.warn+.16&&d<HANDS.size&&hurt(g,'hand',true)){h.hit=true;r.bound=Math.max(r.bound||0,HANDS.bound)}
  }
  if(g.hands.length){g.soon=near;g.hands=g.hands.filter(h=>h.t<HANDS.warn+HANDS.up)}
 }
 function fall(f,r){
  for(const o of alive(r).filter(o=>own(o)&&o.hp<=0).concat(f))if(!fell.includes(o)){
   const g=mind(o,r);clean(g);o.flash=0;g.down=0;look(g);M.play(g.m,'fall');fell.push(o)
   if(o.uw==='white'||o.uw==='black')for(const e of alive(r))if(e!==o&&e.hp>0&&['white','black'].includes(e.uw)&&e.gv){e.gv.stage=1;e.phase2=true;r.message=e.uw==='white'?'“Brother! You will pay for that!”':'“He was the nice one.”';r.notice=(r.time||0)+2.8}
   if(o.uw==='ox')for(const e of alive(r))if(e.uw==='ghost')e.hp=0   // those he called go with him
  }
  r.fallen=f;shake(mind(f,r),big(f)?9:4)
 }
 function falling(r,dt){
  if(!r.foes.length){r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32));if(r.pop)r.pop.life-=dt;r.hurt=Math.max(0,(r.hurt||0)-dt);r.punch=null;r.walk=0;r.fxTime+=0}
  for(const f of fell){const g=f.gv,all=M.CLIPS[f.uw].fall.reduce((s,q)=>s+q[1],0);g.down+=dt;g.m.at=Math.min(all-.001,g.down);g.m.alpha=Math.max(0,1-Math.max(0,g.down-all)*2)}
  fell=fell.filter(f=>f.gv.m.alpha>0);if(fell.length){r.fallen=fell.at(-1);return true}
  r.fallen=null;return false
 }

 // ---------- The game asks HavocBoss about bosses in a dozen places. These answer through the same door. ----------
 const was={...HavocBoss}
 const mineOf={tick,fall,taken:f=>{const g=f.gv;return !g?1:g.safe?0:g.open?OPEN:1},seen:()=>1,imminent:f=>!!f.gv?.soon&&!f.gv.safe}
 for(const name in mineOf)HavocBoss[name]=function(f){return own(f)?mineOf[name].apply(null,arguments):was[name].apply(HavocBoss,arguments)}
 for(const name of ['ground','air','flight'])HavocBoss[name]=function(a,b){const r=name==='flight'?a:b;return r.roam?.pack?.uw?undefined:was[name].apply(HavocBoss,arguments)}
 HavocBoss.tell=f=>own(f)?f.gv?.label||null:was.tell(f)
 HavocBoss.falling=(r,dt)=>own(r.fallen)?falling(r,dt):was.falling(r,dt)
 const foeWas=drawFoe
 drawFoe=function(f,r,quiet){   // Underworld.view has drawn him already, among the props; here only his bar and his warning
  if(!own(f))return foeWas.apply(this,arguments)
  if(f.hp>0&&!quiet&&!f.gv?.safe){c.save();c.translate(f.x,f.y);foeInfo(f,f.boss?88:58);c.restore()}
 }
 const topWas=MobAnim.top
 MobAnim.top=function(f){return own(f)?FEET-KINDS[f.uw].tall-(f.uw==='ghost'?14:8):topWas.apply(this,arguments)}

 // ---------- Drawing, called by Underworld.view ----------
 let sheet=null
 function body(g,x,y,t,r){
  const f=g.f,m=g.m,flash=f.flash>.09?.32:0,lit=!flash&&dodgeOpens(f,r)?(big(f)?.04:.06):0
  if(f.stunned>0||f.trap>0){const keep=[m.clip,m.list,m.at];m.clip='hit';m.list=null;m.at=.05;M.draw(c,m,x,y,t);[m.clip,m.list,m.at]=keep;return}
  M.draw(c,m,x,y,t);if(!flash&&!lit||m.alpha<.5)return
  // The same picture once more as one flat colour: white when he is hit, a faint jade while a dodge is perfect.
  sheet??=SeaMemory.canvas();if(!sheet.width||sheet.width!==420){sheet.width=420;sheet.height=230}
  const s=sheet.getContext('2d');s.globalCompositeOperation='source-over';s.clearRect(0,0,420,230);M.draw(s,m,210,205,t);s.globalCompositeOperation='source-in';s.fillStyle=flash?'#fff3d8':'#12f0c0';s.fillRect(0,0,420,230)
  c.save();c.globalAlpha*=flash||lit;c.drawImage(sheet,x-210,y-205);c.restore()
 }
 const everyone=r=>r.travel?[]:[...fell,...alive(r).filter(own)]
 function paint(r,ox,oy,t,hero){
  const list=everyone(r).map(f=>mind(f,r)).sort((a,b)=>a.f.y-b.f.y);let done=false
  for(const g of list)if(g.ring||g.hands.length)ground(g,ox,oy,t)
  for(const g of list){if(!done&&g.f.y>r.y){hero();done=true}body(g,g.f.x+ox,g.f.y+FEET+oy,t,r)}
  if(!done)hero()
 }
 function ground(g,ox,oy,t){
  c.save()
  if(g.ring){   // a wave of pale ghost fire with dust in it
   const o=g.ring,wide=30,out=o.d+wide*.35,q=c.createRadialGradient(0,0,Math.max(0,out-wide),0,0,out);q.addColorStop(0,'#6fcf9a00');q.addColorStop(.62,'#86dcae88');q.addColorStop(.86,'#dcf7e4cc');q.addColorStop(1,'#9fe3bb00')
   c.save();c.globalAlpha=.85*(1-o.t*o.t);c.translate(o.x+ox,o.y+FEET+oy);c.scale(1,.8);c.fillStyle=q;c.beginPath();c.arc(0,0,out,0,7);c.fill()
   for(let i=0;i<26;i++){const a=i*.2417+o.x,s=9+i%4*4+o.t*10;c.globalAlpha=.2*(1-o.t);c.fillStyle='#cfc8b8';c.beginPath();c.arc(Math.cos(a)*(out-8),Math.sin(a)*(out-8)-6,s,0,7);c.fill()}
   c.restore()
  }
  for(const h of g.hands){
   const x=h.x+ox,y=h.y+FEET+oy,q=h.t/HANDS.warn;c.globalAlpha=1
   if(q<1){Underworld.piece(c,'claw',x,y+10,HANDS.tall*.62*Math.min(1,.45+q*.6),h.flip,Math.min(1,q*2.5))}
   else{const u=(h.t-HANDS.warn)/HANDS.up,up=Math.min(1,u*8)*(u>.75?(1-u)/.25:1);Underworld.piece(c,h.flip?'hand':'hands',x,y+12,HANDS.tall,h.flip,1,Math.max(.08,up))}
  }
  c.restore()
 }
 const lights=r=>everyone(r).filter(f=>f.gv?.m.alpha>.3).map(f=>{const [size,col]=GLOW[f.uw];return {x:f.x,y:f.y-12,size:size*f.gv.m.alpha,col}})

 // ---------- On the map ----------
 function enter(){fell=[];guests=[];posts=POSTS.map(o=>({...o,x:o.at[0]*U,y:o.at[1]*U,gone:!!o.quest,back:0,crew:null}));M.post([])}
 function leave(){posts=null;fell=[];if(sheet)sheet.width=0;sheet=null}
 function people(o){
  return o.crew=o.who.map(([k,x,y])=>{const a={x:o.x+x*U,y:o.y+y*U},w=o.walk,far=w[0]||w[1];return M.mob(k,a.x,a.y,far?[a,{x:a.x+w[0]*U,y:a.y+w[1]*U}]:[a])})
 }
 let checked=0
 function sync(r){   // who is about, and whose pictures are needed
  if(!posts)return
  const need=new Set;for(const o of posts){
   const d=Math.hypot(o.x-r.px,o.y-r.py);if(o.gone&&o.again&&o.back<(r.time||0)&&d>900)o.gone=false
   if(d<LOAD&&!o.gone||r.roam?.pack?.uw===o.id)for(const k of kindsOf(o))need.add(k)
  }
  for(const m of guests)need.add(m.kind)
  M.keep(need);M.post(r.travel?guests.concat(posts.filter(o=>!o.gone&&Math.hypot(o.x-r.px,o.y-r.py)<LOAD).flatMap(o=>o.crew||people(o))):[])
 }
 function near(r){
  if((r.time||0)<(r.uwGrace||0)||r.travel.full||window.StoryScenes?.busy)return
  for(const o of posts)if(!o.gone&&o.crew?.some(m=>Math.hypot(m.x-r.px,m.y-r.py)<NOTICE)&&kindsOf(o).every(M.ready))return hooks.before?.(r,o)||fight(r,o)
 }
 function fight(r,o){
  fell=[];turn=-9;const crew=o.crew||people(o),keep=r.travel&&Math.hypot(o.x-r.px,o.y-r.py)
  const n=crew.length,foes=crew.map((m,i)=>{const f=foe(m.kind,m.x,m.y-FEET);mind(f,r).slot=n<2?0:i-(n-1)/2;return f})
  if(keep>RING*.85){const k=RING*.8/keep;r.px=o.x+(r.px-o.x)*k;r.py=o.y+(r.py-o.y)*k}
  engageRoam(r,{uw:o.id,name:o.name,foes,cx:o.x,cy:o.y,arenaX:o.x,arenaY:o.y,arenaR:RING,room:ROOM,wide:false})
  // Health goes by his plain hits, whatever map numbers say.
  for(const f of foes)f.hp=f.max=Math.max(1,Math.ceil(stats.atk*(r.power||1)*strikePower()*f.plainHits)),f.gv.hp=f.hp
  if(foes.length>1&&foes[0].boss)r.roam.pack.together=foes.reduce((s,f)=>s+f.max,0)
  M.post([]);gameHUD.banner?.(o.name,o.sub);last=performance.now()
 }
 const engageWas=engageRoam
 engageRoam=function(r,p){   // "Retry" on the defeat card comes this way with the old, beaten pack
  if(p.uw&&p.used){const o=posts.find(o=>o.id===p.uw);o.crew=null;people(o);return fight(r,o)}
  p.used=true;return engageWas.apply(this,arguments)
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const id=r.roam?.pack?.uw;if(!id)return doneWas.apply(this,arguments)
  const o=posts.find(o=>o.id===id);r.combat=null;ArenaMist.leave(r);r.wave--;r.roam=null;fell=[]
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],drum:0,haze:0,foes:[],fallen:null,cam:null,px:r.x,py:r.y})
  r.buff.fill(0);o.crew=null
  if(won){o.gone=true;o.back=(r.time||0)+BACK;r.hp=Math.min(stats.hp,Math.ceil(r.hp+stats.hp*HEAL));r.message=o.name+' beaten · +'+Math.round(HEAL*100)+'% health'}
  else{   // back on the road, out of their sight
   const a=Math.atan2(r.y-o.y,r.x-o.x)
   search:for(let d=RING+110;d<RING+500;d+=30)for(let k=0;k<13;k++){const b=a+(k%2?1:-1)*Math.ceil(k/2)*.25,x=o.x+Math.cos(b)*d,y=o.y+Math.sin(b)*d;if(!Underworld.solid(x,y)){r.px=r.x=x;r.py=r.y=y;break search}}
   if(r.hp<=0)r.hp=stats.hp
   r.uwGrace=(r.time||0)+GRACE;r.message='They lose sight of you in the fog'
  }
  if(solidHere(r))free(r)
  r.notice=(r.time||0)+3;deck()
 }
 // The ring lets him stand where a rock is: he steps out of it afterwards.
 const solidHere=r=>Underworld.solid(r.px,r.py)
 function free(r){for(let d=12;d<400;d+=12)for(let k=0;k<16;k++){const x=r.px+Math.cos(k*.3927)*d,y=r.py+Math.sin(k*.3927)*d;if(!Underworld.solid(x,y)){r.px=r.x=x;r.py=r.y=y;return}}}
 const exploreWas=explore
 explore=function(r){
  const out=exploreWas.apply(this,arguments)
  if(run===r&&on(r)&&r.travel&&posts){if((r.time||0)-checked>.25||r.time<checked){checked=r.time;sync(r)}near(r)}
  return out
 }
 const cardWas=showDefeatCard
 showDefeatCard=function(r){
  cardWas.apply(this,arguments);if(!r?.roam?.pack?.uw)return
  const p=panel.querySelector('.defeatBox p'),b=panel.querySelector('.defeatBtn.primary span'),a=panel.querySelector('.defeatBtn.secondary span')
  if(p)p.textContent='The dead do not stay down, and neither do you';if(b)b.textContent='Back to the road';if(a)a.textContent='Fight again'
 }
 const restWas=defeatRestAtShrine
 window.defeatRestAtShrine=function(){const r=run,uw=r?.roam?.pack?.uw;restWas.apply(this,arguments);if(uw&&run===r)r.message='You come round beside the road'}
 // Test links: straight into one fight.
 function preview(r,id){const o=posts.find(o=>o.id===id);people(o);Underworld.place(r,{x:o.x,y:o.y+190});sync(r);(function go(){if(run!==r||!r.travel)return;if(!kindsOf(o).every(M.ready)||!Underworld.ready())return void setTimeout(go,60);fight(r,o)})()}
 return {hooks,bring:list=>{guests=list},POSTS,WHO,enter,leave,paint,lights,fight,preview,sync,inRing:(r,x,y)=>!r.travel&&r.roam?.pack?.uw&&Math.hypot(x-r.roam.x,y-r.roam.y)<r.roam.r,get posts(){return posts},moves:{thrust,chop,fade,rope,grab,stab,slam,charge,hands,spear,sweep,leap},start,mind}
})()
window.UnderworldFights=UnderworldFights
