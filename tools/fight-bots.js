// Simulated players for Map 1 fights: how often they win, how much health a fight costs, how long it lasts.
// Needs a server (BASE_URL) and CHROME. RUNS = tries each (default 12), ONLY = part of a fight's name, HABITS = fixed number of habits,
// NO_VOWS_TODAY=1 = nothing kept yet today (no Qi, headband at rest).
// PLAYERS = masher,casual,good. The numbers compare one build with another; no bot plays like a person.
const {chromium}=require('playwright')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/',RUNS=+process.env.RUNS||12
const FIGHTS=[   // name, habits a player has by then, kind, extra
 ['camp1',1,'camp',0],['camp2',5,'camp',1],['camp3',9,'camp',2],['camp4 Havoc',16,'camp',3],
 ['hill patrol',20,'patrol',2],['bridge ambush',20,'bridge',2],['bandits',20,'thieves',2],['robbers',20,'robbers',2],
 ['peach C1',22,'peach','C1'],['peach C2',22,'peach','C2'],['peach C3',22,'peach','C3'],['peach C4',22,'peach','C4'],
 ['gorge 1',24,'gorge',5],['gorge 2',24,'gorge',6],['gorge 3',24,'gorge',7],['gorge 4',24,'gorge',8],
 ['jade lion',24,'lion',3],['forest ambush',26,'quest',4],['forest patrol',26,'patrol',4],['pine warden',26,'warden',4],['top pupil',29,'pupil',5]]
const run1=async(b,job)=>{
 const p=await b.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(1200)
 const out=await p.evaluate(async job=>{
  const H=WukongHabitProgression,[name,habit0,kind,arg]=job.fight,n=job.habits??habit0,sleep=ms=>new Promise(r=>setTimeout(r,ms))
  window.paint=()=>{};window.deck=()=>{};const DT=1/60
  // Building the map takes seconds, so every try on this page shares one. Fights only use up the enemies on it.
  const build=mapBuild,kept={};window.mapBuild=(...a)=>{const k=a.join(),o=kept[k]??=(m=>({m:{...m},packs:JSON.stringify(m.nodes.map(n=>n.pack))}))(build(...a));JSON.parse(o.packs).forEach((v,i)=>o.m.nodes[i].pack=v);return {...o.m}}
  // One player: how he sees a blow coming. late/early = his timing, sees = share of blows he reacts to
  const rest=job.rest?1:0
  const P={masher:{sees:0,heavy:.35,skills:.5,brewAt:.35},casual:{sees:.45,off:.16,heavy:.5,skills:.7,brewAt:.4},good:{sees:.88,off:.07,heavy:.9,skills:1,brewAt:.45}}[job.player]
  const setup=()=>{
   run=null;panel.innerHTML='';db.days={};for(let i=0;i*4<n;i++)db.days[key(i+rest)]={...day,log:[0,0,0,0,0],done:['a','b','c','d'].slice(0,n-i*4)}
   db.wins=0;db.shaken=undefined;db.brewsUsed=0;db.bridges=true;db.alternateStory=null;db.habitQi=0;db.satchel=freshSave().satchel
   for(const s of H.LOADOUT_SLOTS)db.loadout={...db.loadout,[s]:4}
   const w=kind==='camp'?[0,3,5,7][arg]:typeof arg==='number'&&arg<5||kind==='pupil'?arg:2,ids=[...Array(kind==='pupil'||w>=4?20:13).keys()].map(i=>100+i).concat(30,45,50,51,40,41)
   db.learned=[...(w>=0&&(kind!=='camp'||arg>1)?[16]:[]),...(kind!=='camp'?[17]:[]),...(kind!=='camp'&&w>3?[14]:[])]
   db.fighter=kind==='camp'?{cleared:[0,1,2,3].map(i=>i<arg),materials:Fighter.camps.slice(0,arg).map(o=>o.item),drinks:0,wait:0,taste:true}:{cleared:[1,1,1,1].map(Boolean),materials:Fighter.camps.map(o=>o.item),drinks:0,wait:0,built:true,taste:true}
   db.checkpoint={world:4,level:0,...(kind==='camp'?{fighter:true}:{}),wave:w,collected:kind==='camp'?[]:ids,hp:9999,power:kind==='camp'?1+.05*arg:kind==='pupil'?1.45:1.2+.05*(w-2),speed:1,px:0,py:0}
   refreshStats();startFight();const r=run;r.hp=stats.hp;if(!r.roamers&&!r.subzone)roamTick(r,.01);active=true
   const pack=(foes,o)=>{foes.forEach((f,j)=>{f.x=o.x+(j%2?42:-42);f.y=o.y-18+(j>1?40:0)});r.px=o.x;r.py=o.y+80;engageRoam(r,{cx:o.x,cy:o.y,name:'x',stop:{id:1},foes})},spot=r.land.route?.bridgeAmbush
   if(kind==='camp'){const o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false)}
   if(kind==='patrol'){const pk=r.roamers.find(p=>p.name);r.px=pk.cx;r.py=pk.cy+90;areaPatrol(pk,r,.01);engageRoam(r,pk)}
   if(kind==='bridge'){r.px=spot.x;r.py=spot.y+80;startCrossingAmbush(r)}
   if(kind==='thieves')pack(roamFoes(2,36),spot)
   if(kind==='warden'){const f=roamFoes(1,165);Object.assign(f[0],{slot:3,boss:true,featured:true,kind:1,t:1.25});pack(f,spot)}
   if(kind==='robbers'){const f=roamFoes(2,24);f.forEach(e=>Object.assign(e,{unit:'Raider',kindOf:'Raider',tough:1,faceAngle:0}));pack(f,spot)}
   if(kind==='peach'){const c=r.land.wild.peachValley.byId[arg];r.px=c.x;r.py=c.y+80;PeachValley.startCampBattle(r,c)}
   if(kind==='gorge'){const o=BambooGorge.sites?.find(s=>s.i===arg)||r.land.wild.gorge?.sites?.find(s=>s.i===arg);r.px=o.x;r.py=o.y+60;BambooGorge.fight(r,o)}
   if(kind==='lion'){r.wave=3;r.hall={auto:false};r.travel={};wakeLion(r)}
   if(kind==='quest'){const o=goal(r);r.px=o.x;r.py=o.y+90;engage(r,o,false)}
   if(kind==='pupil'){r.px=r.x=PupilRing.x-70;r.py=r.y=PupilRing.y+30;const f=PupilFight.foe(PupilRing.x+52,PupilRing.y-8);engageRoam(r,{topPupil:true,name:'Top pupil',foes:[f],arenaX:PupilRing.x,arenaY:PupilRing.y,arenaR:278,wide:false});f.hits=PupilFight.HITS;const least=Math.ceil(stats.atk*r.power*strikePower()*PupilFight.HITS);f.hp=f.max=Math.max(least,Math.min(f.max,least*1.6))}
  }
  window.PupilRing={x:742,y:1750}
  const res={name,player:job.player,n,wins:0,hp:0,time:0,blows:0,brews:0,down:0,hits:[]}
  for(let k=0;k<job.runs;k++){
   setup();let t=0,plans=new WeakMap(),tapAt=0,charge=0,won=false,lost=false,blows=0,last=run.hp,brews=0,skillAt=1,strafe=1,soonWas=false,rollAt=null,lap=0
   const from=run;let wave0=run.wave
   if(k===0){res.foes=run.foes.map(f=>[f.unit||f.skin||'mob',+(f.max/(plainHit(run)*(run.combat?.playerAtkMult||1))).toFixed(1)]);res.blow=+((8+run.wave)*damageKept()*(run.combat?.enemyDmgMult||1)*(run.combat?.playerDmgTakenMult||1)/stats.hp).toFixed(3);res.max=stats.hp}
   for(;t<240;t+=DT){
    const r=run;if(!r){lost=true;break}
    if(r.dying||r.hp<=0){lost=true;break}
    if(r.travel){                                               // between two waves of a camp, or it is over
     if(kind==='camp'&&r.regroup>0&&Fighter.index(r.fighter)===arg){drag=null;step(DT);continue}
     if(kind==='camp'&&Fighter.index(r.fighter)===arg){const o=Fighter.target(r);r.px=o.x;r.py=o.y+70;active=true;engage(r,o,false);continue}
     won=true;break}
    active=true;const f=r.foes.slice().sort((a,b)=>dist(a,r)-dist(b,r))[0]
    if(r.hp<last-.5&&!r.shotLast){blows++}last=r.hp
    if(f){
     const d=dist(f,r),a=Math.atan2(f.y-r.y,f.x-r.x)
     // Does he see it coming? Decided once for each blow.
     for(const e of r.foes){
      const pl=e.plan||e.dash;let due=null
      if(e.plan&&dist(e,r)<e.plan.radius+70)due=e.plan.left+(e.hold>0?e.hold*(P.sees>.8?1:.2):0)
      const soon=HavocBoss.imminent(e)
      if(soon&&!e.botSoon)due=.2
      e.botSoon=soon
      const id=e.plan||(due!=null?{}:null)
      if(id&&due!=null&&!plans.has(id)){plans.set(id,Math.random()<P.sees?Math.max(0,.13+(Math.random()+Math.random()-1)*P.off):-1);if(!e.plan&&plans.get(id)>=0)rollAt=t+Math.max(0,.13-plans.get(id)+.03)}
      if(e.plan&&plans.get(e.plan)>=0&&due<=plans.get(e.plan)){plans.set(e.plan,-1);rollAt=t}
     }
     if(rollAt!=null&&t>=rollAt){rollAt=null;const s=Math.random()<.5?1:-1;r.charging=0;charge=0;dodgeNow(Math.cos(a+s*2),Math.sin(a+s*2))}
     if(r.hp<stats.hp*P.brewAt&&drinkBrewNow())brews++
     if(t>skillAt&&!r.punch&&!r.dodge){
      skillAt=t+1.2/P.skills
      if(d<120&&HabitQi.cast(r,Abilities.knows(16)&&Math.random()<.4?'pillar':'sunder')){}
      else if(Abilities.knows(17)&&r.hp<stats.hp*.5)HabitQi.cast(r,'decoy')
     }
     const open=f.open>0||f.stuck>0||f.stunned>0||HavocBoss.taken(f)>1
     if(charge){charge+=DT;r.charging=Math.min(1,charge/.52);if(charge>.52){const c=1;charge=0;triggerHeavyRelease(r,c)}}
     else if(!r.punch&&!r.dodge&&d<74&&!(r.heavyWait>0)&&Math.random()<P.heavy*(open?.25:.03)&&!(P.sees>.8&&swinging(f))){charge=DT}
     else if(t>=tapAt){tapAt=t+.16+Math.random()*.08;if(d<120)triggerBasicTap(r)}
     drag=d>62?{a:0,b:0,x:Math.cos(a)*36,y:Math.sin(a)*36}:null
     if(charge)drag=null
    }else drag=null
    step(DT)
   }
   const r=run;if(won)res.wins++;else if(!lost)res.down++
   res.hp+=won&&r?Math.max(0,Math.min(1,last/stats.hp)):0;res.time+=t;res.blows+=blows;res.brews+=brews
   r&&(r.dying=null);await sleep(0)
  }
  const m=job.runs;return {...res,hp:res.wins?+(res.hp/res.wins).toFixed(2):0,time:+(res.time/m).toFixed(1),blows:+(res.blows/m).toFixed(1),brews:+(res.brews/m).toFixed(1)}
 },job).catch(e=>({name:job.fight[0],player:job.player,error:String(e).slice(0,300)}))
 await p.close();if(errors.length)out.errors=errors.slice(0,2);return out
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 const list=FIGHTS.filter(f=>!process.env.ONLY||process.env.ONLY.split(',').some(o=>f[0].includes(o))),players=(process.env.PLAYERS||'masher,casual,good').split(',')
 const jobs=list.flatMap(fight=>players.map(player=>({fight,player,runs:RUNS,rest:!!process.env.NO_VOWS_TODAY,habits:process.env.HABITS?+process.env.HABITS:undefined}))),out=[]
 await Promise.all([0,1,2,3].map(async()=>{while(jobs.length){const j=jobs.shift();out.push(await run1(b,j))}}))
 for(const f of list)for(const p of players){const o=out.find(o=>o.name===f[0]&&o.player===p);if(o.error){console.log(f[0],p,'ERROR',o.error);continue}
  if(p===players[0])console.log('\n'+f[0].toUpperCase()+' · '+o.n+' habits · '+o.max+' HP · blow '+Math.round(o.blow*100)+'% · hits to beat: '+o.foes.map(x=>x.join(' ')).join(', '))
  console.log('  '+p.padEnd(7),'won',String(Math.round(o.wins/RUNS*100)).padStart(3)+'%','· health left',String(Math.round(o.hp*100)).padStart(3)+'%','·',o.time+'s','·',o.blows,'blows taken ·',o.brews,'brews'+(o.down?' · timed out '+o.down:'')+(o.errors?' '+o.errors:''))}
 await b.close()
})()
