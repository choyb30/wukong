// Quests 11 to 13 under the East Sea: the end of the first map. The map is dragon-sea.js, the fights sea-fights.js.
// 11 The gate: no weapon suits a king, so he dives under the waterfall. The Crab General bars the Coral Gate.
// 12 Too light: Ao Guang lets him try a sword, a fork and a halberd. All too light, and something in the treasury starts to glow.
// 13 The iron pillar: he shrinks it and takes it. It was standing on a sea serpent. Then the four dragon kings hand over armour.
// Saved in db.palace: step (below), tried (weapons lifted), in and at (he is down there, and where). The story's own
// checkpoint stays at the waterfall. A test link or a practice visit keeps its steps in r.seaTest and saves nothing.
const PalaceQuests=(()=>{
 // ===== PALACE QUEST TUNING =====
 const REACH=74,ARENA=225                                   // how near he must be to use something; size of both fight rings
 const LIFT=1.7                                            // seconds he spins a weapon before he puts it back
 const SIZES=[1,.62,.34,.12]                                // the pillar after each "Smaller!"
 const POWER=1.02,PEARL=25                                  // the reward for all three quests; health from a pearl
 // ================================
 const STEP={none:0,gate:1,king:2,weapons:3,pillar:4,serpent:5,armour:6,home:7,done:8}
 const Q=['','The gate','Too light','Too light','The iron pillar','The iron pillar','The iron pillar','The iron pillar','']
 const D=DragonSea,on=r=>r?.subzone===D.ID,pt=(x,y)=>({x,y})
 const S=r=>r?.seaTest||(freeMode&&!mountainReplay?.home?(r?r.seaTest={step:0}:{step:0}):db.palace||(db.palace={step:0}))
 const step=r=>S(r).step
 const upTop=r=>!!window.WolfCave&&WolfCave.quest(r)         // on the mountain, with Havoc dead
 const first=r=>upTop(r)&&step(r)>0&&step(r)<STEP.home       // the palace is what he is doing now
 const barred=r=>on(r)&&step(r)===STEP.gate,taken=r=>on(r)&&step(r)>=STEP.serpent
 const spots={}
 const spot=(k,x,y)=>spots[k]||(spots[k]=pt(x,y))            // the same object every time, so the way there is worked out once
 const say=(r,text,s=3.4)=>{r.message=text;r.notice=r.time+s}
 function save(r){if(r.seaTest)return;const s=S(r);if(on(r)){s.in=!freeMode;s.at=r.room?{x:r.room.out.x,y:r.room.out.y}:{x:Math.round(r.px),y:Math.round(r.py)}}persist()}
 function go(r,n){S(r).step=n;r.travel&&(r.travel.path=null);save(r)}
 // Scenes are part of these quests, so they play in every mode. Only automated tests skip them.
 const quiet=navigator.webdriver&&!/[?&]scenes\b/.test(location.search)
 const scene=(id,then)=>{if(quiet||!StoryScenes.play(id,then,true))then()}
 const card=(small,h,p,buttons=again())=>{active=false;drag=null;keys.clear();deck();paint();panel.innerHTML='<div class="journeyCard"><small>'+small+'</small><h2>'+h+'</h2><p>'+p+'</p>'+buttons+'</div>'}
 const again=(text='Continue')=>'<button class="gold" onclick="startFight()">'+text+'</button>'
 const note=(small,h,p)=>card(small.toUpperCase(),h,p)

 // ---- What to do next ----
 const task=(r,point,label,detail,more)=>({type:'palace',title:Q[step(r)]||D.NAME,point,label,detail,via:[],route:null,number:[0,11,12,12,13,13,13,13][step(r)]?[0,11,12,12,13,13,13,13][step(r)]+'/13':' ',...more})
 function objective(r){
  const s=S(r),T=(...a)=>task(r,...a),yard=D.STANDS.findIndex((_,i)=>!s.tried?.includes(i))
  switch(s.step){
  case STEP.gate:return T(spot('crab',D.RING.x,D.RING.y+34),'Get past the Crab General','He guards the Coral Gate. Walk up to him and tap Fight.',{tall:166})
  case STEP.king:return T(D.DOOR,'Find the Dragon King','Go through the Coral Gate, over the bridge and up the stairs. Ao Guang sits in the throne hall, behind the gold doors at the far end of the courtyard.')
  case STEP.weapons:{const w=D.STANDS[Math.max(0,yard)];return T(spot('w'+yard,w.x,w.y+34),'Try the king’s weapons · '+(s.tried?.length||0)+'/3','They stand in the weapons yard below the palace. Pick up each one.')}
  case STEP.pillar:return T(spot('pillar',D.PILLAR.x,D.PILLAR.y+44),'Follow the glow','Something in the treasury behind the palace lights up the water. Take the stairs behind the palace.')
  case STEP.serpent:return T(spot('snake',D.TREASURE.x,D.TREASURE.y+110),'Beat the sea serpent','The pillar was holding it down. Now it is awake.',{tall:270})
  case STEP.armour:return T(spot('kings',D.TREASURE.x,D.TREASURE.y+110),'Talk to the dragon kings','They are waiting in the treasury.')
  case STEP.home:return T(spot('up',D.CURRENT.x-26,D.CURRENT.y+8),'Ride the current home','The rising water east of the treasury carries you back up to the waterfall.')
  }
  return T(spot('pool',D.POOL.x,D.POOL.y-6),'Swim home when you like','The bright pool in the south leads back up to the waterfall.')
 }
 const missionWas=mission
 mission=function(r){
  if(on(r))return r.travel?objective(r):null
  if(first(r)&&r.travel&&!r.den){const f=r.land.wild.falls;return {type:'den',title:'The Dragon Palace',via:[],route:null,point:north?spot('west',r.land.wild.village.x,r.land.wild.village.y):spot('falls',f.x+32,f.y+174),label:'Dive under the waterfall',detail:'The water under the falls runs all the way to the East Sea. Go to the upper pool, open the dragon seal and dive.'}}
  return missionWas.apply(this,arguments)
 }

 // From the snow camp the way to the falls leads round the west end of the high cliff and up to the water from the south.
 // The road to the village does just that, so he follows it until he is south of the falls.
 let north=false
 const aimWas=routeAim
 routeAim=function(r){
  if(!first(r)||r.den)return aimWas.apply(this,arguments)
  const f=r.land.wild.falls;if(r.py>f.y+1400||r.px<f.x+400)r.roundCliff=false;else if(r.py<f.y-500)r.roundCliff=true
  north=!!r.roundCliff;try{return aimWas.apply(this,arguments)}finally{north=false}
 }

 // ---- Every step while walking down there ----
 const talkers=r=>{
  const n=step(r)
  return [
   {who:'queen',x:D.QUEEN.x-88,y:D.QUEEN.y+34,name:'Dragon Queen',say:n===STEP.weapons?'“He makes everyone start with the sword. Humour him.”':n===STEP.pillar?'“You see the light too, don’t you? It has been like that for days.”':n>=STEP.armour?'“The house is so quiet without the glowing. Come again. Bring less noise.”':'“A visitor with dry fur. We don’t get many of those.”'},
   {who:'turtle',x:D.LIBRARY.x+96,y:D.LIBRARY.y+30,flip:true,name:'Turtle Minister',say:n===STEP.pillar||n===STEP.weapons?'“When the Great Flood was measured, one iron pillar marked how deep the sea is. We kept the pillar. We lost the instructions.”':n>=STEP.serpent?'“I have written it down. Pillar: gone. Serpent: also gone. Monkey: going, I hope.”':'“Seven thousand years of notes, and nobody returns the scrolls.”'},
   {who:'guard',x:D.GUARDS.x-86,y:D.GUARDS.y+34,name:'Prawn guard',say:n>=STEP.king?'“You cracked the General’s shell. We are not allowed to laugh. We laughed.”':'“The General does the fighting. We hold the spears.”'},
   ...(n!==STEP.gate?[{crab:true,x:D.GATE.x+104,y:D.GATE.y+44,name:'Crab General',say:n===STEP.none?'“Visiting hours. Don’t touch anything. Don’t open anything.”':n>=STEP.home?'“You carried off the pillar AND the hat? Go on. Keep swimming.”':'“Pass, pass. Mind the shell.”'}]:[])]
 }
 const near=(r,p,d=REACH)=>Math.hypot(r.px-p.x,r.py-p.y)<d
 function tick(r,dt){
  const n=step(r),a=r.travel,g=r.sea||(r.sea={clams:[]})
  r.action='';r.who=null
  if(g.lift){a.auto=false;if((g.lift.t+=dt)>=LIFT)putBack(r);return}
  const at=(p,label,d)=>{if(!near(r,p,d))return false;a.auto=false;a.path=null;r.action=label;return true}
  if(n===STEP.gate&&at(D.RING,'Fight',122))return
  if(n===STEP.weapons){const i=D.STANDS.findIndex((w,i)=>!S(r).tried?.includes(i)&&near(r,pt(w.x,w.y+24),52));if(i>=0){g.i=i;return void at(D.STANDS[i],['Lift the sword','Lift the fork','Lift the halberd'][i],90)}}
  if(n===STEP.pillar&&at(D.PILLAR,g.size?'Smaller!':'Touch the pillar',92))return
  if(n===STEP.serpent&&at(D.TREASURE,'Fight',165))return
  if(n===STEP.armour&&at(D.TREASURE,'Talk',165))return
  if(n>=STEP.serpent&&at(D.CURRENT,'Ride the current home',62))return
  if(at(D.POOL,'Swim home',50)||at(D.DOOR,'Enter the palace',50))return
  const t=talkers(r).find(t=>near(r,t,62));if(t){r.who=t;return void at(t,'Talk',62)}
  g.clam=D.clams.find(o=>o.key==='shut'&&!g.clams.includes(o)&&near(r,o,58));if(g.clam)at(g.clam,'Open the clam',58)
 }
 const tickWas=missionTick
 missionTick=function(r,dt){
  if(on(r))return r.travel&&tick(r,dt)
  if(first(r)&&spots.falls&&near(r,spots.falls,40)){r.travel.auto=false;r.travel.path=null}   // at the falls: the button does the rest
  return tickWas.apply(this,arguments)
 }

 // ---- The button ----
 function act(r){
  const what=r.action,g=r.sea;if(r.room)return D.roomAct(r);if(!what)return false
  const n=step(r);r.action=''
  if(what==='Fight')fight(r,n===STEP.gate?'crab':'serpent')
  else if(what==='Swim home'||what==='Ride the current home')surface(r)
  else if(what==='Enter the palace')D.room(r,0)
  else if(what.startsWith('Lift ')){g.lift={i:g.i,t:0};r.travel.path=null}
  else if(what==='Touch the pillar')scene('pillar',()=>{if(run!==r)return;g.size=1;r.travel.path=null;startFight();say(r,'“I wish it were a little smaller.”',4)})
  else if(what==='Smaller!'){
   g.size++;r.shook=.35
   if(g.size<SIZES.length)say(r,['','','It shrinks! Still too long.','Shorter. Thinner. Once more.'][g.size])
   else{go(r,STEP.serpent);if(!r.seaTest&&!freeMode)Gear.dress('weapon');g.size=0;fight(r,'serpent')}
  }
  else if(what==='Open the clam'){g.clams.push(g.clam);r.hp=Math.min(stats.hp,r.hp+PEARL);say(r,'A pearl as big as a peach · +'+PEARL+' HP')}
  else if(what==='Talk'){if(n===STEP.armour)armour(r);else if(r.who)note(r.who.name,r.who.name,r.who.say);else return false}
  else return false
  return true
 }
 const actWas=missionAction
 missionAction=function(r){return on(r)?act(r):actWas.apply(this,arguments)}
 function putBack(r){
  const g=r.sea,s=S(r),i=g.lift.i;g.lift=null;s.tried=[...new Set([...(s.tried||[]),i])];r.travel.path=null;save(r)
  if(s.tried.length<3)return say(r,['“I’m no good with swords. Too light anyway.”','“3,600 pounds? Too light. Far too light.”','“7,200 pounds, and it bends. Too light!”'][i],4)
  scene('light',()=>{if(run!==r)return;go(r,STEP.pillar);startFight();say(r,'Follow the glow · Stairs behind the palace',5)})
 }
 // In the throne hall.
 function king(r){
  const n=step(r)
  if(n===STEP.king)return scene('throne',()=>{if(run!==r)return;go(r,STEP.weapons);S(r).tried=[];startFight();say(r,'Go out to the weapons yard, below the palace',5)})
  note('Throne hall','Ao Guang',n===STEP.weapons?'“The yard is down the stairs in front of the palace. Take what you can lift.”':n===STEP.pillar?'“If you can carry that old iron, you may keep it.”':n>=STEP.serpent?'“You again. I have nothing left. Look around you. Nothing!”':'“A guest! Sit. Drink something. Please don’t ask for presents.”')
 }
 const roomGoal=r=>{const id=r.room.id;return step(r)===STEP.king?(id===1?D.SEE[1]:id===0?D.DOORS[0]:D.BACK):D.BACK}

 // ---- The fights ----
 const RINGS={crab:D.RING,serpent:D.TREASURE},NAMES={crab:['Crab General','Keeper of the Coral Gate'],serpent:['Sea Serpent','It slept under the pillar']}
 function fight(r,kind){
  if(!SeaFights.prepare(kind)){say(r,kind==='crab'?'He is polishing his claw…':'Something moves under the floor…',1.5);return}
  const o=RINGS[kind]
  scene(kind,()=>{
   if(run!==r||!r.travel)return
   active=true;panel.innerHTML='';r.px=r.x=o.x-(kind==='crab'?20:90);r.py=r.y=o.y+(kind==='crab'?110:96)
   const f=SeaFights.foe(kind,o.x+(kind==='crab'?0:40),o.y-(kind==='crab'?30:40))
   engageRoam(r,{sea:kind,name:NAMES[kind][0],foes:[f],arenaX:o.x,arenaY:o.y,arenaR:ARENA,wide:false})
   const least=Math.ceil(stats.atk*(r.power||1)*strikePower()*f.plainHits);f.hits=f.plainHits;f.hp=f.max=Math.max(least,Math.min(f.max,least*1.6))
   gameHUD.banner?.(...NAMES[kind]);last=performance.now();focusHUD()
  })
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const kind=r.roam?.pack?.sea;if(!kind)return doneWas.apply(this,arguments)
  const o=RINGS[kind];r.combat=null;ArenaMist.leave(r);r.wave--;r.roam=null
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],drum:0,haze:0,foes:[],fallen:null,cam:null,px:r.x,py:r.y})
  r.buff.fill(0);r.hp=stats.hp
  if(!won){Object.assign(r,{px:o.x,py:o.y+(kind==='crab'?170:200),x:o.x,y:o.y+(kind==='crab'?170:200)});say(r,kind==='crab'?'“Ha! Go and dry off, monkey.”':'The current pulls you clear. Catch your breath and go again.',4);save(r);deck();return}
  if(kind==='crab'){
   go(r,STEP.king)
   scene('crabdone',()=>{if(run===r)card('THE GATE · COMPLETE','The Coral Gate is open','He steps aside, one leg at a time. Over the bridge, up the stairs, through the big gate and the gold doors behind it: that is where the Dragon King sits.',again('Go in'))})
  }else{go(r,STEP.armour);armour(r)}
 }
 function armour(r){
  scene('armour',()=>{
   if(run!==r)return
   go(r,STEP.home);if(!r.seaTest&&!freeMode)Gear.dress('shoes','chest','head')
   card('THE IRON PILLAR · COMPLETE','The As-You-Will Gold-Banded Staff','Thirteen thousand five hundred pounds, and it shrinks to a needle behind his ear. The dragon kings gave him cloud-walking boots, golden dragon mail and a phoenix helmet, mostly so that he would leave.<br><br><b>New gear, already on</b><br>Boots: '+Gear.perk('shoes',4).toLowerCase().replace(':',',')+'<br>Mail: '+Gear.perk('chest',4).toLowerCase()+'<br>Helmet: '+Gear.perk('head',4).toLowerCase()+'<br><br><b>Dragon blessing · +2% power when you get home</b>',Abilities.card(10)+again('Take the current home'))
  })
 }

 // ---- Going down and coming back ----
 function arrive(r,at){
  if(!r.seaTest&&step(r)===0&&r.collected.includes(190))S(r).step=STEP.gate
  D.enter(r,at);r.sea=null;save(r);deck();paint();SeaFights.prepare('crab')
  if(step(r)>=STEP.pillar)SeaFights.prepare('serpent')
 }
 function surface(r){
  const s=S(r),won=s.step===STEP.home;if(!on(r)||!r.travel)return
  if(r.room)D.leaveRoom(r)
  D.home(r);r.sea=null
  if(won){s.step=STEP.done;r.power*=POWER}
  if(!r.seaTest){s.in=false;delete s.at;persist();if(!freeMode)saveQuest(r)}
  deck();paint()
  if(!won)return void startFight()
  card('THE FIRST MAP · COMPLETE','Home, with the staff','He comes up through the waterfall and the whole troop is on the bank. There will be a feast tonight, and far too much peach wine. At the edge of the crowd stand two strangers in tall hats, one white, one black. Nobody else seems to see them.<br><br><b>Dragon blessing · +2% power</b>',again('Walk the mountain')+(r.seaTest||mountainReplay&&!mountainReplay.own?'':'<button onclick="'+(mountainReplay?'exitMountainReplay();playStory()':'WolfCave.moveOn()')+'">Go on to the next map</button>'))
 }
 // The story's checkpoint is the one made at the waterfall. Down here only db.palace is written.
 const saveWas=saveQuest
 saveQuest=function(r){return on(r)?void(freeMode&&!mountainReplay?.home||save(r)):saveWas.apply(this,arguments)}
 const startWas=startFight
 startFight=function(){
  const had=!!run,out=startWas.apply(this,arguments),r=run
  if(!had&&r&&!freeMode&&db.palace?.in&&r.travel&&!r.fighter?.locked&&!r.subzone&&r.land.id===0&&r.land.wild?.falls&&!r.ravine)arrive(r,db.palace.at)
  return out
 }
 const exploreWas=explore
 explore=function(r,dt,x,y){
  if(r.room){D.roomWalk(r,dt,x,y);const t=r.action||(r.travel.auto?'Stop walking':GuidingWind.LABEL);if($('attack').textContent!==t)$('attack').textContent=t;return}
  if(r.shook>0)r.shook-=dt
  const out=exploreWas.apply(this,arguments)
  if(run===r&&r.travel&&!r.den&&upTop(r)&&!step(r)&&has(192)&&!r.mini&&!r.nearNpc&&active&&!(r.notice>r.time)&&!StoryScenes.busy)begin()
  return out
 }
 // Dying in a palace fight never leads to a shrine on the mountain.
 const riseWas=riseAtShrine
 riseAtShrine=function(r){return on(r)&&r.roam?roamDone(r,false):riseWas.apply(this,arguments)}
 // The start of quest 11: once the wolf is home, or from the pause menu.
 function begin(){
  const r=run;if(!upTop(r)||!r.travel||step(r))return
  panel.innerHTML='';go(r,STEP.gate)
  scene('arms',()=>{if(run!==r)return;startFight();say(r,'Go to the waterfall and dive',5);saveQuest(r)})
 }
 const menuWas=menu
 menu=function(){
  menuWas.apply(this,arguments);const r=run;if(!r)return
  if(on(r)){
   const h=panel.querySelector('h2');if(h)h.textContent=D.NAME+' · Paused'
   // The mountain's chapter and its ten stages say nothing about the palace.
   const q=Q[step(r)],n=objective(r).number.trim();for(const e of panel.querySelectorAll('small'))if(/^Ch\. /.test(e.textContent))e.textContent=q&&n?'Quest '+n+' · '+q:D.NAME
   for(const e of panel.querySelectorAll('p'))if(/^10 stages/.test(e.textContent))e.remove()
   if(mountainReplay?.home)for(const b of panel.querySelectorAll('button'))if(/exitMountainReplay/.test(b.getAttribute('onclick')||''))b.textContent='Leave the mountain'
   if(r.travel)panel.insertAdjacentHTML('beforeend','<button onclick="PalaceQuests.swimUp()">Swim back to the mountain</button>')
  }else if(upTop(r)&&r.travel&&!step(r))panel.insertAdjacentHTML('beforeend','<button onclick="PalaceQuests.begin()">Go to the Dragon Palace first</button>')
 }
 function swimUp(){const r=run;if(!on(r))return;panel.innerHTML='';if(step(r)===STEP.home)return startFight();surface(r)}

 // ---- Who stands where ----
 const folk=(who,x,y,flip)=>({who,x,y,flip})
 const weapon=['sword','fork','halberd']
 function cast(r){
  const n=step(r),g=r.sea,scene=StoryScenes.busy?StoryScenes.id:'',list=[],t=r.fxTime||0
  for(const p of talkers(r)){
   if(p.crab){if(scene!=='crabdone')list.push({x:p.x,y:p.y,w:130,h:112,draw:(c,x,y)=>SeaFights.stand(c,x,y,'crab',[0,Math.floor(t*1.4)%2],true,.86)})}
   else if(!(p.who==='queen'&&['light','pillar'].includes(scene)))list.push(folk(p.who,p.x,p.y,p.flip))
  }
  list.push(folk('guard',D.GUARDS.x-176,D.GUARDS.y+34),folk('servants',D.DOOR.x+168,D.DOOR.y+54),folk('eel',1180,3180,true),folk('fish',640,3150))
  if(n===STEP.gate&&r.travel&&scene!=='crab')list.push({x:D.RING.x,y:D.RING.y+4,w:140,h:120,draw:(c,x,y)=>SeaFights.stand(c,x,y,'crab',[0,Math.floor(t*1.4)%2],r.px>D.RING.x)})
  D.STANDS.forEach((w,i)=>list.push({x:w.x,y:w.y,w:80,h:130,draw(c,x,y){D.thing(c,'stand',x,y);if(g?.lift?.i!==i)D.thing(c,weapon[i],x,y-22)}}))
  if(n<STEP.serpent){const k=SIZES[Math.max(0,(g?.size||1)-1)];list.push({x:D.PILLAR.x,y:D.PILLAR.y,w:170,h:330,draw:(c,x,y)=>D.pillar(c,x,y,k,n>=STEP.pillar?1:.25,t)})}
  if(n===STEP.serpent&&r.travel&&!scene)list.push({x:D.TREASURE.x,y:D.TREASURE.y,w:250,h:180,draw:(c,x,y)=>SeaFights.stand(c,x,y,'serpent',[0,Math.floor(t)%2],r.px<D.TREASURE.x===false)})
  if(n===STEP.armour&&r.travel&&!scene)kings.forEach(([who,x,y,flip])=>list.push(folk(who,D.TREASURE.x+x,D.TREASURE.y+y,flip)))
  return list
 }
 const kings=[['aoguang',-36,-34,false],['aoshun',-118,-4,false],['aorun',44,-24,true],['aoqin',118,8,true]]
 // Light over the picture: the weapon he spins, and the glow from the treasury.
 function glow(c,r){
  const n=step(r),t=r.fxTime||0,l=r.sea?.lift
  if(n===STEP.pillar&&r.py>560){const a=Math.min(.55,(2300-r.py)/1500);if(a>0)for(const [x,s] of [[900,260],[900,150]])D.light(c,x,Math.max(700,r.py-430),s,a*(.8+.2*Math.sin(t*2)),'#ffd878')}
  if(l){const q=Math.min(1,l.t/.35),e=Math.min(1,(LIFT-l.t)/.3),up=Math.min(q,e);c.save();c.translate(r.px,r.py-46*up-10);c.rotate(l.t*11*up);D.thing(c,weapon[l.i],0,46);c.restore()}
 }
 const roomCast=r=>r.room.id===1?[{who:'aoguang',x:200,y:254}]:[]
 const opened=(r,o)=>!!r.sea?.clams.includes(o)

 // ---- Scenes ----
 const actor=(who,x,y,flip)=>({x,y,who,draw(g,u,v){D.person(g,this.who,u,v-(this.hop||0),this.flip??flip)}})
 const beast=(kind,x,y,flip,cell)=>({x,y,cell,draw(g,u,v){SeaFights.stand(g,u,v-(this.hop||0),kind,this.cell,flip)}})
 const base={red:0,seal:0,shake:0},mix=(a,b,k)=>a+(b-a)*k,ease=k=>k<.5?2*k*k:1-(2-2*k)**2/2
 const at=(o,hero,actors)=>()=>({x:o.x,y:o.y,hero:{x:hero[0],y:hero[1]},...base,actors:actors()})
 const here=r=>({x:r.px,y:r.py,hero:{x:0,y:0},...base,actors:{}})
 Object.assign(StoryScenes.SCENES,{
  arms:{title:'A king without a weapon',stage:r=>({...here(r),actors:{elder:{art:'elder',x:r.land.solid(r.px+82,r.py)?-82:82,y:14,flip:!r.land.solid(r.px+82,r.py)}}}),steps:[
   ['act',.5,()=>{}],
   ['say','elder','elder','Havoc is gone. The mountain has a king again. And the king has nothing in his hands.'],
   ['say','hero','hero','I’ve tried every blade we own. They snap like twigs.'],
   ['say','elder','elder_talk','The water under our falls runs down to the East Sea. Ao Guang, the Dragon King, has more weapons than he can count.'],
   ['say','hero','hero','Then he won’t miss one.']]},
  crab:{title:'The Coral Gate',zone:D.ID,stage:at(D.RING,[-20,110],()=>({crab:beast('crab',0,0,true,[0,0])})),steps:[
   ['act',.5,()=>{}],
   ['say','crab','crab','Halt! The East Sea is closed. No beggars, no peddlers, and no monkeys.'],
   ['say','hero','hero','I’m a king. I live upstairs.'],
   ['say','crab','crab','Then go back upstairs.'],
   ['say','hero','hero','Is there a bell I should ring, or do I just knock on you?'],
   ['act',.6,(k,s)=>{s.actors.crab.cell=k>.4?[2,0]:[3,1];s.shake=k>.4&&k<.9?4:0}]]},
  crabdone:{title:'A cracked shell',zone:D.ID,stage:at(D.RING,[-64,40],()=>({crab:beast('crab',44,20,true,[3,2])})),steps:[
   ['act',.6,()=>{}],
   ['say','crab','crab','My shell. You cracked my shell.'],
   ['say','hero','hero','You’ll grow another one. Where is your king?'],
   ['act',.6,(k,s)=>{if(k>.5)s.actors.crab.cell=[0,0]}],
   ['say','crab','crab','Over the bridge, up the stairs, big gate, gold doors. Wipe your feet.']]},
  throne:{title:'The Dragon King',zone:D.ID,stage:here,steps:[
   ['act',.4,()=>{}],
   ['say','king','king','My general is cracked, my gate is open, and there is a monkey on my carpet. Well?'],
   ['say','hero','hero','We’re neighbours. I came to borrow a weapon.'],
   ['say','king','king','Borrow. Of course. There is a fine big sword outside in the yard.'],
   ['say','hero','hero','I never learned swords. What else?'],
   ['say','king','king','A fork of 3,600 pounds. A halberd of 7,200. If you can lift one, it’s yours.']]},
  light:{title:'Too light',zone:D.ID,stage:at(D.YARD,[0,110],()=>({king:{...actor('aoguang',-250,30),a:0},queen:{...actor('queen',-300,50),a:0}})),steps:[
   ['act',1.6,(k,s)=>{const q=ease(k);s.actors.king.a=s.actors.queen.a=Math.min(1,k*3);s.actors.king.x=mix(-250,-92,q);s.actors.queen.x=mix(-310,-158,q);s.actors.king.y=mix(30,104,q);s.actors.queen.y=mix(50,126,q)}],
   ['say','king','king','That halberd weighs as much as forty men. You spun it like a chopstick!'],
   ['say','hero','hero','Too light. Is there really nothing heavier?'],
   ['act',1.4,(k,s)=>{s.shake=k<1?5:0;s.glow=Math.sin(k*Math.PI)*.8}],
   ['say','queen','queen','Husband. The old iron in the treasury has been glowing for days. Perhaps it was waiting for him.'],
   ['say','king','king','That? It’s a measuring stick. It marks how deep the sea is. What would he do with it?'],
   ['say','queen','queen','Who cares? Give it to him, and he leaves.']]},
  pillar:{title:'The iron pillar',zone:D.ID,stage:at(D.PILLAR,[0,46],()=>({king:actor('aoguang',118,52,true)})),steps:[
   ['act',.7,(k,s)=>{s.glow=k}],
   ['say','king','king','There. Black iron, two gold bands, 13,500 pounds. Nobody has ever moved it.'],
   ['say','hero','hero','Now that’s a staff! A bit long. A bit thick.'],
   ['say','king','king','It holds up … well, I forget what it holds up. Or down.'],
   ['act',.4,(k,s)=>{s.glow=1-k}]]},
  serpent:{title:'What was underneath',zone:D.ID,stage:at(D.TREASURE,[-90,96],()=>({snake:{...beast('serpent',-6,-30,true,[1,1]),a:0}})),steps:[
   ['say','hero','hero','The As-You-Will Gold-Banded Staff. It might as well have my name on it!'],
   ['act',1.2,(k,s)=>{s.shake=k<1?3+k*5:0}],
   ['say','king','king','Wukong. I remember now. It was holding something down.'],
   ['act',1.5,(k,s)=>{const a=s.actors.snake;a.a=Math.min(1,k*2.2);a.cell=k<.55?[1,1]:[0,1];s.shake=k<.8?8:0}],
   ['say','hero','hero','You might have said that first.']]},
  armour:{title:'Four dragon kings',zone:D.ID,stage:at(D.TREASURE,[0,110],()=>{const a={};for(const [who,x,y,flip] of kings)a[who]={...actor(who,x,y,flip),a:who==='aoguang'?1:0};return a}),steps:[
   ['act',.5,()=>{}],
   ['say','king','king','The pillar is gone. The serpent is flat. Is there anything else, neighbour?'],
   ['say','hero','hero','Something to wear would be nice. I’d feel silly holding this in bare fur.'],
   ['say','king','king','I have no armour! Ring the bell. Beat the drum. Fetch my brothers.'],
   ['act',1.8,(k,s)=>{kings.slice(1).forEach(([who,x,y],i)=>{const a=s.actors[who],q=ease(Math.max(0,Math.min(1,k*1.6-i*.25)));a.a=Math.min(1,q*3);a.x=x+(x<0?-140:140)*(1-q);a.y=y+30*(1-q)})}],
   ['say','king','king','Ao Shun has cloud-walking boots. Ao Run, a mail of golden dragons. Ao Qin, a helmet with phoenix feathers. Take it all.'],
   ['act',1.8,(k,s)=>{s.glow=Math.sin(k*Math.PI)}],
   ['say','hero','hero','It’s all miles too big. I could camp in this coat.'],
   ['say','king','king','Then fold it up small and wear it underneath. You’ll grow into it. Somewhere else.'],
   ['say','hero','hero','You are too kind. Sorry to have bothered you!'],
   ['say','king','king','Which way is out? Up. Straight up. Goodbye.']]}
 })

 // ---- Unsaved test links: #palace, #palace-crab, -king, -yard, -pillar, -serpent, -armour, -home, -visit ----
 const LINKS={'':[1,()=>null],crab:[1,()=>pt(900,3180)],king:[2,()=>pt(900,2740)],yard:[3,()=>pt(900,2080)],pillar:[4,()=>pt(900,560)],serpent:[5,()=>pt(900,560)],armour:[6,()=>pt(900,560)],home:[7,()=>pt(1200,390)],visit:[0,()=>null]}
 function preview(kind=''){
  const link=LINKS[kind];if(!link)return
  if(run){if(!freeMode&&run.travel)saveQuest(run);active=false;run=null}
  if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route();startMountainReplay()
  const r=run;r.seaTest={step:link[0]};r.wave=9;for(const n of r.land.nodes)n.pack=[]
  r.collected=[...new Set([...r.collected,...Array.from({length:10},(_,i)=>100+i),45,110,190,191,192])];r.message='';r.notice=0
  arrive(r,link[1]());active=true;return r
 }
 const hash=()=>{const m=location.hash.match(/^#palace(?:-([a-z]+))?$/);if(m)setTimeout(()=>preview(m[1]||''),0)}
 addEventListener('hashchange',hash);setTimeout(hash,50)
 return {STEP,S,step,first,barred,taken,opened,objective,cast,floor(){},glow,roomGoal,roomCast,king,note,fight,arrive,surface,begin,swimUp,preview,on}
})()
window.PalaceQuests=PalaceQuests
