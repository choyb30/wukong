// Story level 1 only. Positions use the same top-left origin as the atlas.
const Fighter=(()=>{
 // BOSS PHASE TUNING · below half health (camp chiefs, the Peach Valley commander, the gorge warlord).
 // The Demon King of Havoc has his own numbers in havoc-boss.js.
 const STAGGER_REST=4      // seconds before the same mob can be staggered again
 const LEAVE_AT=300         // how far from the middle of a camp Retreat puts Wukong down
 const PHASE2_SPEED=1.42    // how much faster they move, think and strike (keeps telegraphs reactable)
 const PHASE2_CHAIN=3       // blows in a row before they leave an opening
 const PHASE2_WARNING=.62   // warning before each chained blow, in seconds before the speed-up
 const camps=[
  ['Smoldering Foothill',.295,.895,1,3,'Hemp Rope & Bindings','Hemp Rope'],
  ['The Hollow Grove',.130,.910,4,5,'Waterproof Pitch & Resin','Waterproof Pitch'],
  ['The Timber Quarry',.125,.820,6,7,'Heavy Lashed Timber Logs','Lashed Logs'],
  ['Red Ridge Stronghold',.195,.765,8,10,"Chieftain's Iron Cleats","Chieftain's Cleats"]
 ].map(([name,u,v,first,last,item,short],id)=>({id,name,u,v,first,last,item,short}))
 const waves=[
  ['Scout'],['Scout','Scout'],['Scout','Scout','Scout'],
  ['Raider','Slinger'],['Raider','Raider','Slinger'],
  ['Brute','Vanguard'],['Vanguard','Brute','Vanguard'],
  ['Chieftain','Shaman'],['Shaman','Chieftain','Shaman'],['Havoc']
 ]
 const titles={Scout:'Red Sash Scout',Raider:'Red Sash Raider',Slinger:'Mountain Slinger',Brute:'Foothill Brute',Vanguard:'Timber Vanguard',Chieftain:'Camp Chieftain',Shaman:'Cinder Shaman',Havoc:'Demon King of Havoc',
  PV_Raider:'Red-Sash Raider',PV_Slinger:'Orchard Slinger',PV_Smuggler:'River Smuggler',PV_Brute:'Arbor Brute',PV_Commander:'Blossom-Bane Commander'}
 function normalize(f={}){
  let cleared=0
  while(cleared<4&&f.cleared?.[cleared]===true&&f.materials?.includes(camps[cleared].item))cleared++
  return {cleared:camps.map(o=>o.id<cleared),materials:camps.slice(0,cleared).map(o=>o.item),
   drinks:Math.min((typeof brewLimit==='function'?brewLimit():2),Math.max(0,Math.floor(+f.drinks||0))),wait:Math.min(8,Math.max(0,+f.wait||0)),
   fighting:!!f.fighting,taste:!!f.taste,built:cleared===4&&!!f.built,
   locked:Array.isArray(f.locked)&&f.locked.length===5&&f.locked.some(k=>Number.isInteger(k)&&k>=0&&k<5)&&
    f.locked.every(k=>k===null||(Number.isInteger(k)&&k>=0&&k<18))?f.locked:null}
 }
 const index=f=>f.cleared.filter(Boolean).length
 const ready=f=>camps.every(o=>f.cleared[o.id]&&f.materials.includes(o.item))
 const checklist=f=>'Raft Materials: '+camps.map(o=>(f.materials.includes(o.item)?'[✓] ':'[ ] ')+o.short).join(', ')
 function install(w,nodes){
  const sites=camps.map(o=>({...o,x:o.u*edge,y:o.v*edge,region:0,pack:[]}))
  const [a,b,d,e]=sites
  const stone=w.spurs.find(s=>s.to==='stone').pts
  const shrine=w.spurs.find(s=>s.to==='shrine').pts
  const point=(x,y)=>({x,y})
  const start=point(nodes[0].x,nodes[0].y+178)
  const fire=point(w.local.pot.x-96,w.local.pot.y-46)   // where he wakes up: in the yard, in front of the Camp Shrine
  function spur(...pts){
   const path=new Path2D()
   pts.forEach(p=>path.lineTo(p.x,p.y))
   w.spurs.push({pts,path,to:'fighter'})
   return pts
  }
  // Join the southern trail, Birth Stone spur and shrine trail into a loop.
  const south=spur(start,point(10500,23250),point(9450,23280),a)
  const cross=spur(a,point(6800,23700),stone[36],point(4610,24260),b)
  const west=spur(b,point(3100,23380),d,point(4040,21130),point(4560,21040),point(4870,20985),point(4960,20930),point(5005,20860),point(5040,20789),e)   // in through the camp's gate, not over its wall
  spur(d,point(4700,22350),stone[25])
  const north=spur(e,point(6180,20300),stone[10])
  w.forts=sites
  w.fortRoad=[...south,...cross.slice(1),...west.slice(1)]
  w.returnRoad=[...north,...stone.slice(0,10).reverse(),...shrine.slice(0,-1).reverse(),nodes[1]]
  w.safeFire=fire
  for(const o of sites){
   w.clearings.push({...o,r:396});w.keep.push({...o,r:388})
   FortArt.place(w,o)
  }
 }
 function enemy(kind,o,j){
  const hp={Scout:34,Raider:54,Slinger:36,Brute:86,Vanguard:67,Chieftain:142,Shaman:60,Havoc:430}[kind]
  const x=o.x+[0,-86,86][j],y=o.y+[0,-52,-57][j],boss=kind==='Havoc'
  return {x,y,homeX:x,homeY:y,region:0,featured:boss,boss,slot:boss?3:['Slinger','Shaman','Vanguard'].includes(kind)?2:1,
   seed:j*2,kind:boss?1:0,role:'punch',unit:kind,hp,max:hp,cycle:0,t:.45+j*.38,faceAngle:Math.PI/2}
 }
 function target(r){return r.land.wild.forts[Math.min(3,index(r.fighter))]}
 function prepare(r){
  const f=r.fighter,w=r.land.wild,o=target(r)
  r.healsUsed=f.drinks;r.action=""
  if(ready(f)){
   r.wave=9;o.pack=[]
   r.fortPath=[...w.returnRoad,r.land.route.raftLanding]
  }else{
   r.wave=Math.max(o.first-1,Math.min(o.last-1,r.wave))
   o.pack=waves[r.wave].map((k,j)=>enemy(k,o,j))
   // Elite looks: a demon brute at stage 7 and the Warlord at stage 8, before the Chieftain himself.
   for(const f of o.pack)f.skin=r.wave===6&&f.unit==='Brute'?'DemonBrute':r.wave===7&&f.unit==='Chieftain'?'Warlord':null
   r.fortPath=w.fortRoad.slice(0,w.fortRoad.indexOf(o)+1)
  }
 }
 function questReturn(){
  const cp=db.alternateStory
  return cp&&!cp.fighter&&(cp.wave>0||cp.collected?.includes(100))?cp:null
 }
 function resumeAtBank(){
  const cp=questReturn()
  return cp&&!(cp.wave===1&&[80,81,82,101].every(id=>cp.collected?.includes(id)))
 }
 function objective(r){
  const o=target(r),f=r.fighter,done=ready(f)
  return {type:done?'launch':'fight',point:done?r.land.route.raftLanding:o,via:[],route:r.fortPath,
   title:done?(resumeAtBank()?'Resume mountain quests':'Build the raft'):o.name+' · '+(r.wave+1)+'/10',label:done?'South bank landing':o.name,
   detail:(done?'Follow the trail to the south bank. ':[...new Set(waves[r.wave])].map(k=>titles[k]).join(' + ')+' · '+Math.max(0,(typeof brewLimit==='function'?brewLimit():2)-f.drinks)+' heals left. ')+checklist(f)}
 }
 // Both objective lists run in the same story world. A checkpoint keeps
 // the other list's wave and surviving foes while position and inventory travel.
 function canTrack(r){
  return !!(r?.travel&&r.land.wild?.forts&&!freeMode&&!r.subzone&&!r.trial&&!r.hall&&
   !r.fighter?.locked&&!r.companion&&!r.blessing&&!db.alternateStory?.subzone&&
   !db.alternateStory?.blessing)
 }
 function track(r){
  if(!canTrack(r))return false
  if(r.travel.full)toggleMap()
  saveQuest(r)
  const cp=db.checkpoint,next=db.alternateStory||{level:0,world:4,wave:0,fighter:!r.fighter}
  // Never revive consumed items or issue a shrine bonus twice.
  db.alternateStory=cp
  db.checkpoint={...next,world:4,level:0,hp:r.hp,px:r.px,py:r.py,speed:r.speed,power:r.power,
   collected:[...new Set([...(next.collected||[]),...r.collected])]}
  run=null;keys.clear();drag=null
  cultivationView();startFight();saveQuest(run)
  return true
 }
 function enterNearby(r){
  if(r.fighter||!r.land.wild?.forts||r.travel.auto||r.localGoal||!canTrack(r))return false
  const next=r.land.wild.forts[db.fighter?index(db.fighter):0]
  return !!(next&&inReach(r,next,146)&&track(r))
 }
 // Preserve the original idle-menu shortcut, including remote Lingtai saves.
 function alternate(){
  if(run||freeMode||db.wins!==0||!db.checkpoint||db.fighter?.locked||db.fighter?.fighting)return
  const cp=db.checkpoint
  if(cp.fighter&&!db.alternateStory)return
  if(!cp.subzone&&!cp.blessing&&!db.alternateStory?.subzone&&!db.alternateStory?.blessing){
   startFight()
   if(canTrack(run))track(run)
   return
  }
  db.checkpoint=db.alternateStory||null
  db.alternateStory=cp
  cultivationView();startFight()
 }
 function offerSwitch(){
  if(run||freeMode||db.wins!==0||!db.checkpoint||db.fighter?.locked||db.fighter?.fighting)return
  if(db.checkpoint.fighter&&!db.alternateStory||!db.checkpoint.fighter&&db.fighter?.built)return
  const label=db.checkpoint.fighter?'Resume mountain quests':db.alternateStory?'Resume foothill camps':'Track foothill camps'
  panel.insertAdjacentHTML('beforeend','<button id="changeStory" onclick="Fighter.alternate()">'+label+'</button>')
 }
 function launch(r){
  if(freeMode)return false
  if(!ready(r.fighter)||!inReach(r,r.land.route.raftLanding,68))return false
  // A new story has only the camps so far. They stand in for quest 1 and gathering the raft's
  // materials, so the mountain quests pick up at the raft and carry on with quest 3.
  if(!questReturn()&&canTrack(r))db.alternateStory={world:4,level:0,wave:1,collected:[...new Set([...(db.alternateStory?.collected||[]),99,100,110,111,80,81,82,101])]}
  // A quest already in progress continues after the gauntlet at the landing.
  if(questReturn()){
   if(!canTrack(r)){
    // Older saves can have a suspended lesson in a different coordinate space.
    if(!db.alternateStory.subzone&&!db.alternateStory.blessing)return false
    checkpoint(r);run=null;alternate();return true
   }
   if(!track(r))return false
   if(run.wave===1&&[80,81,82,101].every(has))return buildRaftComplete(run)
   if(has(112)){db.fighter.built=true;persist()}
   run.message='All four camps cleared · Mountain quests resumed';run.notice=run.time+4
   return true
  }
  return false
 }
 function checkpoint(r){
  if(freeMode)return   // a replay or practice never touches the player's own quest
  const f=r.fighter
  f.fighting=!r.travel
  db.checkpoint={world:4,level:0,fighter:true,wave:r.wave-(r.travel?0:1),px:r.px,py:r.py,
   hp:r.hp,collected:r.collected,power:r.power,speed:r.speed,subzone:null}
  db.fighter=f
  persist()
 }
 function reset(r){
  const f=r.fighter,home=nearestShrine(r)
  Object.assign(f,{wait:0,locked:null,fighting:false})   // used brews stay used
  Object.assign(r,{wave:target(r).first-1,hp:shaken()?Math.max(r.hp,Math.ceil(stats.hp*WAKE_HEALTH)):stats.hp,travel:{},fallen:null,px:home.x,py:home.y,arenaFX:null,cam:null})
  if(typeof ArenaMist!=='undefined')ArenaMist.playSFX('exit')
  checkpoint(r)
  active=false;drag=null;keys.clear();run=null;deck();paint()
  panel.innerHTML='<small>DEFEAT</small><h2>Fallen in the Foothills.</h2><p>Awake at '+home.name+'.</p><button class="gold" onclick="startFight()">Continue</button>'
  const overlay=panel.lastChild
  setTimeout(()=>{if(!run&&overlay.isConnected&&!freeMode&&location.hash==='#game'&&!modal.open)startFight()},2400)
 }
 // Between two waves: has he really left the ring? It must be measured from the ring itself. With a fixed distance
 // smaller than the ring, winning a wave near its edge counted as leaving and the camp started again (up to v152).
 const walkedOut=r=>{const a=getCampArena(r);return Math.hypot(r.px-a.x,r.py-a.y)>a.r}
 // Leaving a camp alive (Retreat, walking out between waves, or closing the game mid-fight). He keeps the health
 // he had and stands on the road outside. The camp starts again from its first wave and used brews stay used,
 // so leaving never heals him or wears a camp down.
 function leave(r,walked){
  if(r.gorgeBattle||r.ravine)return Fighter.reset(r)
  const f=r.fighter,o=target(r)
  if(!r.travel){r.px=r.x;r.py=r.y}
  Object.assign(f,{locked:null,fighting:false})
  Object.assign(r,{wave:o.first-1,travel:{},combat:null,mobFX:null,foes:[],fallen:null,stone:0,animal:null,cloudTarget:null,haste:0,bubble:0,punch:null,pending:false,
   swing:0,hazards:[],bursts:[],drum:0,haze:0,bound:0,hurt:0,pop:null,callout:null,slashFX:null,dodge:null,dodgeTrail:null,qiCast:null,qiPillar:null,qiDecoy:null,action:'',regroup:0,
   message:'You left the camp · Its fighters are back at full strength',notice:(r.time||0)+4})
  r.buff.fill(0);drag=null;keys.clear()
  prepare(r)
  if(!walked){
   const spot=outside(r,o)
   Object.assign(r,{px:spot.x,py:spot.y,x:spot.x,y:spot.y,arenaFX:null,cam:null})
  }
  if(typeof ArenaMist!=='undefined')ArenaMist.playSFX('exit')
  checkpoint(r);deck()
 }
 // The defeat of the story at the first camp (story-scenes.js): he lies outside in full health with every brew back,
 // and only the group that beat him still stands.
 function beaten(r){
  const at=r.wave-1
  Object.assign(r,{dying:null,hitAnim:null,legs:0});leave(r)
  Object.assign(r,{wave:at,hp:stats.hp,face:1,message:'',notice:0});setBrewsUsed(r,0);prepare(r)
  const p=outside(r,target(r),70);Object.assign(r,{px:p.x,py:p.y,x:p.x,y:p.y});checkpoint(r)
 }
 const group=(r,n)=>waves[n].map((k,j)=>enemy(k,target(r),j))
 // Red Ridge is meant for a player who has kept some habits. Say so, instead of letting him wonder why he loses.
 function tooEarly(r){
  const n=habitsDone()
  return r?.fighter&&!r.roam&&onFirstMap()&&index(r.fighter)===3&&n<HAVOC_HABITS?'You have kept '+many(n,'habit','habits')+'. About '+HAVOC_HABITS+' makes it a fair fight.':''
 }
 const quiet=navigator.webdriver&&!/[?&]tips\b/.test(location.search)   // tests walk straight in
 function warn(r){
  const why=tooEarly(r)
  if(!why||quiet||r.fighter.locked||r.wave!==camps[3].first-1||db.havocTold===key())return false
  if(r.travel)r.travel.auto=false
  active=false;dropTouches();deck();paint()
  panel.innerHTML='<div class="journeyCard"><small>RED RIDGE</small><h2>Havoc is too strong for now</h2><p>'+why+' Every habit you keep makes Wukong stronger.</p><button class="gold" onclick="Fighter.later()">Come back stronger</button><button onclick="Fighter.anyway()">Fight anyway</button></div>'
  return true
 }
 function later(){const r=run;panel.innerHTML='';leave(r);r.message='Red Ridge can wait · Keep a habit today';startFight()}
 function anyway(){db.havocTold=key();persist();startFight()}   // not again today
 // The nearest open spot back along the road that leads to the camp.
 function outside(r,o,more=0){
  const path=r.fortPath,open=p=>dist(p,o)>=LEAVE_AT+more&&!r.land.solid(p.x,p.y)
  for(let i=path.length-1;i>0;i--){
   const a=path[i],b=path[i-1],n=Math.max(1,Math.ceil(dist(a,b)/20))
   for(let k=0;k<=n;k++){const p={x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n};if(open(p))return p}
  }
  for(let k=0;k<32;k++){const p={x:o.x+Math.sin(k*Math.PI/16)*LEAVE_AT*1.05,y:o.y+Math.cos(k*Math.PI/16)*LEAVE_AT*1.05};if(open(p))return p}
  return {x:r.px,y:r.py}
 }
 function cleared(r){
  const o=target(r),f=r.fighter,dealt=Math.round(r.damage||0)
  o.pack=[]
  Object.assign(r,{travel:{},px:r.x,py:r.y,combat:null,mobFX:null,foes:[],stone:0,animal:null,cloudTarget:null,haste:0,punch:null,pending:false,hazards:[],swing:0,action:'',pop:null})
  r.buff.fill(0);drag=null;keys.clear()
  if(r.wave===o.last){
   f.cleared[o.id]=true;f.materials.push(o.item)
   f.drinks=0;f.locked=null
   if(typeof ArenaMist!=='undefined')ArenaMist.leave(r)
   r.message='Recovered · '+o.item;r.notice=r.time+4
   if(typeof gameHUD!=='undefined'&&gameHUD.receipt)gameHUD.receipt(o.name+' Cleared',o.short+(dealt?' · '+dealt+' dmg':''))
  }else{
   r.regroup=2
   r.message='Next wave · Stage '+(r.wave+1);r.notice=r.time+1.9
  }
  prepare(r);checkpoint(r);deck()
  if(r.wave===o.last&&satchel.got('fort'+o.id))r.notice=0
 }
 // Nutrition, sleep and earlier region rewards do not count as completed habits.
 function habitXP(){
  return Object.values(db.days).reduce((sum,d)=>sum+rewards(d)[0]+comebackXP(d)+(fullDay(d)?d.bonus+(d.focusBonus||0):0),0)
 }
 function rank(){
  const king=habitXP()>=100,n=habitsDone()
  // Attack and defence follow the headband. 100 Habit XP pierces armour and staggers harder.
  const h=WukongHabitProgression.getDailyAura(db.days,key)
  return {king,playerAtkMult:h.atkMult,playerDmgTakenMult:h.dmgTakenMult,stagger:king?3:n?2:1}
 }
 function begin(r){
  const f=r.fighter
  r.combat=Object.assign(r.combat||{},rank())
  r.healsUsed=f.drinks;r.battleTime=0
  MobAnimator.begin(r)
  if(!r.roam){
   if(HabitQi.free(r,'sunder'))gameHUD.lend(15)   // the free Sunder Slam goes into an empty slot
   f.locked??=gameHUD.loadout()
   if(!f.locked.includes(selected))selected=f.locked.find(k=>k!==null&&k<5)??0
  }
  checkpoint(r)
 }
 const blocked=r=>!!r.fighter&&(r.fighter.drinks>=(typeof brewLimit==='function'?brewLimit():2)||r.fighter.wait>0)
 function drink(r){
  r.fighter.wait=8;setBrewsUsed(r,r.fighter.drinks+1)
  const home=r.gorgeBattle?.parent;if(home)setBrewsUsed(home,brewsUsed(home)+1)
 }
 const sturdy=f=>f.unit==='Havoc'||f.unit==='PV_Commander'||((f.unit==='Brute'||f.unit==='PV_Brute')&&f.plan)
 function hit(r,f,raw,basic){
  if(!HavocBoss.taken(f)){MobAnimator.hit(r,f,true,true);return 0}
  if(!r.roam&&r.fighter)FortArt.impact(r,f,basic?65:92)
  const critical=r.buff[3]>0
  const shield=f.unit==='Vanguard'&&!(f.broken>0)
  if(shield&&basic&&Math.cos(Math.atan2(r.y-f.y,r.x-f.x)-f.faceAngle)>.15){
   MobAnimator.hit(r,f,true,true)
   return 0
  }
  MobAnimator.hit(r,f,basic,!!sturdy(f))
  if(shield&&!basic)f.broken=3
  const pvArmor=f.pvArmor||0
  const armor=r.combat?.king?0:pvArmor?pvArmor:r.fighter?(r.wave>=8?12:r.wave>=6?8:0):0
  const chip=armor&&basic&&raw<=11&&!stats.n&&!equipped(0)[2]
  const dealt=Math.max(critical?2:1,raw-armor)
  if(!sturdy(f)&&!f.dash){
   f.stress=(f.stress||0)+(r.combat?.stagger||2)*(basic?1:2)
   // On the first map a mob that was just staggered shrugs off blows for a while, so mashing can't lock it down.
   const firm=onFirstMap()&&(r.fxTime||0)-(f.staggerAt??-99)<STAGGER_REST
   // Nor does a tap stop a swing that has begun: only a Heavy does.
   const set=onFirstMap()&&basic&&f.plan
   if(f.stress>=7&&!firm&&!set){f.stress=0;f.plan=null;f.t=onFirstMap()?.4:.75;f.stunned=.34;f.staggerAt=r.fxTime||0}
  }
  return chip?Math.min(2,dealt):dealt
 }
 function clock(r,dt){
  const f=r.fighter
  if(f)f.wait=Math.max(0,f.wait-dt)
  if(r.travel)return
  chiefs(r)
  r.battleTime=(r.battleTime||0)+dt
  const king=r.foes.find(e=>e.unit==='Havoc'||e.unit==='PV_Commander')
  if(!king||king.hp<=0)return
  if(!king.called&&king.hp<=king.max*.8){
   king.called=true;MobAnimator.summon(r,king)
   if(king.unit==='PV_Commander'&&r.roam?.pack?.pvCamp){
    const camp=r.roam.pack.pvCamp
    for(const j of [1,2])r.foes.push(scaleFoe(r,{x:camp.x+(j===1?-82:82),y:camp.y-48,homeX:camp.x+(j===1?-82:82),homeY:camp.y-48,region:0,featured:false,boss:false,slot:1,seed:j*3,kind:0,role:'punch',unit:'PV_Raider',hp:46,max:46,cycle:0,t:.55+j*.3,faceAngle:Math.PI/2,pvArmor:4}))
   }else{
    for(const j of [1,2])r.foes.push(scaleFoe(r,enemy('Scout',target(r),j)))
   }
  }
  if(king.hp<king.max*.5)king.phase2=true
 }
 // Camp chiefs have a second phase too: below half health they speed up and chain three blows.
 function chiefs(r){
  if(r.travel)return
  for(const f of r.foes)if(!f.phase2&&!f.captain&&f.hp>0&&f.hp<f.max*.5&&(f.unit==='Chieftain'||f.gorgeUnit&&f.boss)){
   f.phase2=true;f.stunned=0;f.t=.7
   r.callout={text:(f.name||titles[f.unit]).toUpperCase()+' ENRAGED!',col:'#ff7a5c',t:1.1,x:f.x,y:f.y-70}
  }
 }
 function tick(f,r,dt,hurt){
  if(f.unit==='Havoc'&&!r.preview)return HavocBoss.tick(f,r,dt,hurt)
  const kind=f.unit,king=kind==='Havoc'||kind==='PV_Commander',ranged=kind==='Slinger'||kind==='Shaman'||kind==='PV_Slinger'
  const brute=kind==='Brute'||kind==='PV_Brute',raider=kind==='Raider'&&!f.faker||kind==='PV_Raider',
   trick=f.captain?['Cleave','Feint','Lunge'][(f.cycle||0)%3]:'',charger=kind==='Scout'||kind==='PV_Smuggler'||trick==='Lunge'
  const pv=String(kind).startsWith('PV_')
  const rate=f.phase2?PHASE2_SPEED:kind==='Chieftain'&&r.battleTime>=25?1.5:1
  f.broken=Math.max(0,(f.broken||0)-dt)
  if(f.stunned>0){f.stunned-=dt;return}
  dt*=rate
  if(f.dash){
   const p=f.dash,q=Math.min(1,(p.t+=dt)/.24)
   f.x=p.ox+(p.x-p.ox)*q;f.y=p.oy+(p.y-p.oy)*q
   if(!p.hit&&dist(f,r)<p.width){const hp=r.hp;hurt(p.power);if(r.hp<hp)MobAnimator.contact(r,f);p.hit=true}
   if(q===1){f.dash=null;f.release=.26}
   return
  }
  if(f.plan){
   const p=f.plan
   if((p.left-=dt)>0)return
   f.plan=null;f.release=.26;f.lastMove=p.type
   f.t=f.combo?.12:king?1.1:raider?.91:1.32
   MobAnimator.strike(r,f,p)
   if(p.lane){f.dash={...p,t:0};return}
   if(r.fighter&&(brute||kind==='Chieftain'||king))FortArt.impact(r,f,p.radius)
   if(!r.mobFX)r.bursts.push({...p,t:.32})
   if(kind==='Shaman'||king)r.hazards.push({x:p.x,y:p.y,radius:king?26:49,life:king?2.2:3.5,effect:'ember',blossom:king,flat:!king})
   if((p.ground?Math.hypot(r.x-p.x,(r.y-p.y)/MobAnimator.GROUND_FLAT):dist(r,f))<=p.radius&&(p.ground||Math.cos(Math.atan2(r.y-f.y,r.x-f.x)-p.a)>=Math.cos(p.arc))){
    const hp=r.hp
    hurt(p.power*(king&&r.battleTime>=45?2.5:1),king&&f.phase2,king&&r.battleTime>=45)
    if(r.hp<hp)MobAnimator.contact(r,f)
   }
   return
  }
  const d=dist(f,r)||1,a=Math.atan2(r.y-f.y,r.x-f.x)
  if(f.unit!=='Vanguard'||d>96)f.faceAngle=a
  const reach=ranged?230:charger?154:king?(pv?138:135):brute?(pv?106:104):(pv?88:87)
  const pace={Scout:153,Raider:142,Brute:66,Vanguard:83,Chieftain:101,Havoc:112,PV_Raider:138,PV_Slinger:84,PV_Smuggler:132,PV_Brute:70,PV_Commander:108}[kind]||79
  const dir=d>reach*.81?1:ranged&&d<115?-1:0
  f.x+=Math.cos(a)*pace*dt*dir;f.y+=Math.sin(a)*pace*dt*dir
  for(const e of r.foes)if(e!==f){
   const gap=dist(e,f)||1,push=Math.max(0,42-gap)*dt*4/gap
   f.x+=(f.x-e.x)*push;f.y+=(f.y-e.y)*push
  }
  if(d<28){
   const sep=(28-d)*dt*6/d
   f.x+=(f.x-r.x)*sep;f.y+=(f.y-r.y)*sep
  }
  if((f.t-=dt)>0||d>reach)return
  const follow=f.combo
  if(!follow&&!mayStrike(f,r))return circle4turn(f,r,dt)
  // A faker, and a captain every third blow, holds the blow for a beat so an early roll is punished (foeTick in app.js).
  if(f.faker||f.captain){f.cycle=(f.cycle||0)+1;f.hold=f.faker&&f.cycle%3||trick==='Feint'?FEINT_HOLD:0}
  f.chain=follow?(f.chain||1)+1:1
  f.combo=f.phase2?f.chain<PHASE2_CHAIN:!follow&&raider
  const lane=charger,laneLen=pv?175:180,duration=lane?.6:follow?(f.phase2?PHASE2_WARNING:.38):king?(pv?.92:.94):brute?(pv?1.05:1.1):raider?(pv?.42:.39):.72
  const radius=ranged?(kind==='Shaman'?53:32):lane?laneLen:reach+14
  const power={Havoc:1.4,Brute:1.55,Chieftain:1.2,Scout:.84,Raider:.65,Shaman:.51,PV_Raider:.66,PV_Slinger:.58,PV_Smuggler:.82,PV_Brute:1.38,PV_Commander:1.35}[kind]||.78
  f.plan={a,duration,left:duration,follow:!!follow,lane,ground:ranged,radius,width:26,power:f.faker?1.05:power,arc:king?(pv?1.95:1.98):brute?1.4:.94,
   ox:f.x,oy:f.y,x:lane?f.x+laneLen*Math.cos(a):r.x,y:lane?f.y+laneLen*Math.sin(a):r.y,
   type:lane?'charge':ranged?'pit':king?'chop':'punch',
   label:trick||(f.faker?'Feint':0)||({Scout:'Lunge',Raider:follow?'Slice II':'Slice I',Shaman:'Ash',Slinger:'Rock',Brute:'Crush',Vanguard:'Bash',Chieftain:'Cleave',Havoc:'Havoc',
    PV_Raider:follow?'Club II':'Club I',PV_Slinger:'Pit Shot',PV_Smuggler:'Hook',PV_Brute:'Cleaver',PV_Commander:'Guandao'})[kind]}
 }
 function cue(f){
  if(f.phase2){circle(0,0,58,'#ed202446');circle(0,0,54,'#ec3629',true)}
  if(f.unit==='Vanguard'&&!f.broken){
   c.strokeStyle='#ffdc88';c.lineWidth=4;c.beginPath();c.arc(0,0,34,f.faceAngle-1.39,f.faceAngle+1.39);c.stroke()
  }
 }
 return {camps,titles,canTrack,track,enterNearby,habitXP,alternate,offerSwitch,normalize,index,ready,checklist,tooEarly,warn,later,anyway,install,prepare,target,objective,launch,checkpoint,reset,leave,beaten,group,outside,walkedOut,cleared,rank,begin,blocked,drink,sturdy,hit,clock,tick,cue}
})()
