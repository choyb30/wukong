// Mount Lingtai, quests 6 to 8, played with the real walking, quest and reward code on a clean profile:
// the crossing, the name, the fight won and lost, the riddle with wrong answers, the night walk caught and not, home.
// Also old saves from the smaller Lingtai map, and that every place can be reached on foot.
// Needs the server on port 8000. SHOTS=folder saves pictures.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 const shot=async n=>{if(!process.env.SHOTS)return;await p.waitForFunction(()=>!run.subzone||lingtai.ready());await p.evaluate(()=>{if(run.travel)walkView(run);else paint()});await p.waitForTimeout(120);await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg',type:'jpeg',quality:80})}
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const text=()=>p.locator('#panel').innerText()
 const E=(f,a)=>p.evaluate(f,a)
 const load=async()=>{await p.reload();await E(()=>{startFight();active=false;paint()})}
 const verify=async(wave,zone)=>assert.deepEqual(await E(()=>[db.version,db.checkpoint.world,run.wave,db.checkpoint.wave,run.subzone,db.checkpoint.subzone,run.land.solid(run.px,run.py),has(140),has(148),db.satchel.tonic]),[2,4,wave,wave,zone,zone,false,true,true,2])
 // Walk to the quest the way auto-walk does, until the button changes.
 const follow=()=>E(()=>{
  const r=run;active=false;r.travel.auto=true;r.travel.path=null
  for(let i=0;i<900&&r.travel.auto;i++)explore(r,.025,0,0)
  if(r.travel.auto)throw Error('Blocked: '+JSON.stringify([r.px,r.py,mission(r)?.label]))
  return r.action
 })
 // Walk to a place that is not the quest's own point.
 const walk=(x,y,speed)=>E(([x,y,speed])=>{
  const r=run,q={point:{x,y}};active=false;r.travel.auto=false;r.travel.path=null
  for(let i=0;i<4000;i++){
   const to=lingtai.follow(r,q),d=Math.hypot(to.x-r.px,to.y-r.py);if(Math.hypot(x-r.px,y-r.py)<14)return true
   slideStep(r,Math.atan2(to.y-r.py,to.x-r.px),Math.min(d,speed*.03),WALK_TURNS);r.time+=.03
   missionTick(r,.03);if(run.panelStop||panel.innerHTML)return 'stopped'
  }
  throw Error('Never reached '+x+','+y+' from '+r.px+','+r.py)
 },[x,y,speed||210])
 const take=async()=>{assert.match(await follow(),/^Talk/);await E(()=>{missionAction(run);acceptStory();active=false;saveQuest(run)})}
 const act=()=>E(()=>{const did=missionAction(run);active=false;return did})
 await p.goto(base+'#game')
 await E(()=>{
  db.checkpoint={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const r=run;r.wave=4;r.collected=[99,100,101,102,103,104,80,81,82,112,115,140,148];db.satchel.tonic=2
  engage(r,goal(r),false);r.foes=[];waveDone(r)
 })
 await verify(5,'lingtai');await load();assert(await E(()=>run.blessing))
 await tap('+25% attack');assert.match(await text(),/Across the Eastern Sea/);await tap('Climb the mountain')
 await shot('1-arrival')

 // Every place in the quests can be walked to from the start, but the summit only once the back gate is open.
 const reach=await E(()=>{
  const all={yard:lingtai.offers[0],hall:lingtai.offers[1],bed:lingtai.offers[2],clock:LingtaiQuests.CLOCK,table:LingtaiQuests.TABLE,ring:LingtaiQuests.RING,shrine:LingtaiQuests.MASTER,ledge:LingtaiQuests.LEDGE}
  LingtaiQuests.GATES.forEach((g,i)=>all['gate'+i]=g);LingtaiInterlude.MAP_LAYOUT.props.forEach(o=>all[o.id]=o)
  const out={};for(const [n,q] of Object.entries(all)){const g={...run,travel:{}};lingtai.follow(g,{point:q});const e=g.travel.path.at(-1);out[n]=Math.hypot(e.x-q.x,e.y-q.y)<50}
  return out
 })
 for(const [n,ok] of Object.entries(reach))assert.equal(ok,!['shrine','ledge'].includes(n),n+' reachable: '+ok)

 // Quest 6
 await take();await verify(5,'lingtai');await load();assert(await E(()=>has(85)&&has(105)))
 assert.equal(await follow(),'Fight');await shot('2-ring')
 await p.waitForFunction(()=>PupilFight.prepare());await act()
 assert.deepEqual(await E(()=>[run.wave,run.foes[0].pupil,!!run.roam.pack.topPupil,run.foes[0].hp>0]),[6,true,true,true]);await shot('3-fight')
 // Lose: back beside the ring, unhurt, same quest
 await E(()=>{run.hp=0;roamDone(run,false)});assert.deepEqual(await E(()=>[run.wave,run.hp===stats.hp,has(116)]),[5,true,false]);await verify(5,'lingtai')
 // The fight itself runs through all his moves without a fault
 assert.equal(await follow(),'Fight');await act()
 await E(()=>{active=true});await p.waitForFunction(()=>!LoadingScreen.busy);
 const fight=await E(()=>{
  const seen=new Set();let hits=0;const f=run.foes[0];active=true
  for(let i=0;i<4200&&run.foes.length;i++){step(.02,0,0);run.hp=stats.hp;run.dying=null;if(f.gv?.label)seen.add(f.gv.label.label);if(i===2000)f.hp=f.max*.45;if(!Number.isFinite(f.x+f.y))throw Error('lost him')}
  active=false;return [...seen]
 })
 assert(fight.length>=3,'moves seen: '+fight);console.log('moves',fight.join(', '))
 await E(()=>{const f=run.foes[0];active=true;f.gv.safe=false;f.hp=1;magicHit(f,99999);for(let i=0;i<300&&run.wave!==6;i++)step(.02,0,0);if(!run.travel){for(let i=0;i<300&&!run.travel;i++)step(.02,0,0)}active=false})
 assert.match(await text(),/A NEW NAME · COMPLETE/);assert(await E(()=>has(116)));await tap('To the teaching hall');await verify(6,'lingtai')

 // Quest 7
 await load();await take();assert.equal(await follow(),'Set the clock')
 await act();await shot('4-clock');await E(()=>LingtaiQuests.setWatch(0));await E(()=>{active=false})
 const gate=async i=>{const g=await E(i=>LingtaiQuests.GATES[i],i);await walk(g.x,g.y);await E(()=>explore(run,.02,0,0));assert.equal(await E(()=>run.action),'Try this gate');await act();await E(i=>{LingtaiQuests.tryGate(i);active=false},i)}
 const sweep=async()=>{assert.match(await text(),/Sweep the yard/);await tap('Take the broom');await E(()=>{active=false});for(let i=0;i<4;i++){const l=await E(()=>LingtaiQuests.mind(run).leaves[0]);await walk(...l);await E(()=>explore(run,.02,0,0))}assert.equal(await E(()=>LingtaiQuests.mind(run).leaves.length),0)}
 await gate(0);await shot('5-wrong');await sweep()
 await E(()=>{LingtaiQuests.setWatch(2);active=false});await gate(2);await sweep()
 await gate(3);assert.match(await text(),/slanting moon holds three stars/);await tap('To the sand table');await E(()=>{active=false})
 await load();assert(await E(()=>has(132)),'the paper is remembered')
 assert.equal(await follow(),'Lay the stones');await act();await shot('6-sand')
 const shapes=await E(()=>{const S=(a,...s)=>[{moon:true,x:150,y:120,a},...s.map(([x,y])=>({x:150+x,y:120+y}))],H=LingtaiQuests.heart
  return [H(S(0,[-50,-20],[0,-30],[55,-35])),H(S(.785,[-50,-40],[0,-40],[45,-10])),H(S(Math.PI,[-50,-20],[0,-30],[55,-35])),H(S(0,[-50,60],[0,60],[55,60])),H(S(0,[80,-20],[90,-60],[100,0])),H(S(Math.PI/2,[50,-20],[50,0],[55,35]))]})
 assert.deepEqual(shapes,[true,true,false,false,false,false])
 await tap('This is my answer');await sweep();assert.equal(await follow(),'Lay the stones');await act()
 await E(()=>{const s=LingtaiQuests.mind(run).sand.stones;Object.assign(s[0],{x:150,y:120,a:0});[[100,98],[150,85],[205,84]].forEach(([x,y],i)=>Object.assign(s[i+1],{x,y}));LingtaiQuests.answer()})
 assert.match(await text(),/THE RIDDLE · COMPLETE/);await shot('7-heart');await tap('To the sleeping hall');await verify(7,'lingtai')

 // Quest 8
 await load();await take();assert(await E(()=>LingtaiQuests.night(run)&&thirdWatch()))
 await shot('8-night')
 // Running past the first sleeper wakes him
 assert.equal(await walk(1340,1560,210).catch(e=>String(e)),true)
 await E(()=>{const r=run;active=false;r.px=1290;r.py=1850;missionTick(r,.02);for(let i=0;i<60&&!document.querySelector('.lingFade');i++){r.py-=210*.03;missionTick(r,.03)}})
 assert.equal(await E(()=>!!document.querySelector('.lingFade')),true,'running past a sleeper is heard')
 await p.waitForFunction(()=>run.px===LingtaiQuests.BED.x);await E(()=>{active=false})
 // Past the first stairs a second in the lantern's light wakes nobody up in bed: he starts again on the stairs.
 const lamp=await E(()=>{const g=LingtaiQuests.mind(run);g.calm=0;run.px=900;run.py=1375;let l=0;while(!(Math.abs(LingtaiQuests.lampAt(l).x-1000)<8&&LingtaiQuests.lampAt(l).y>1300))l+=4;g.lamp=l;missionTick(run,.03);for(let i=0;i<8;i++)missionTick(run,.03);const early=!!document.querySelector('.lingFade:not(.gone)');for(let i=0;i<40&&!g.fade;i++)missionTick(run,.03);return [early,g.fade]})
 assert.deepEqual(lamp,[false,true],'the lantern needs a moment, then catches him')
 await p.waitForFunction(()=>run.py===LingtaiQuests.STAIRS.y&&run.px===902)
 // The step of the back gate leads him through by himself, then back to bed for the walk itself.
 assert(await E(()=>{const g=LingtaiQuests.mind(run);g.fade=false;run.px=915;run.py=938;for(let i=0;i<60;i++)missionTick(run,.03);return run.py<810&&!g.slip}),'walks through the gate')
 await E(()=>{const g=LingtaiQuests.mind(run),b=LingtaiQuests.BED;active=false;g.stairs=null;g.lamp=0;run.px=b.x;run.py=b.y})
 // Softly, and behind the lantern, it works. The walker waits while the lantern is near the way ahead.
 const night=()=>E(()=>{
  const r=run,q={point:LingtaiQuests.MASTER},g=LingtaiQuests.mind(r);r.travel.path=null;g.calm=0;let t=0
  while(t<240){
   const to=lingtai.follow(r,q),d=Math.hypot(to.x-r.px,to.y-r.py),lamp=LingtaiQuests.lampAt(g.lamp),near=Math.hypot(lamp.x-r.px,lamp.y-r.py)<230&&r.py<1440&&r.py>1000
   if(document.querySelector('.lingFade:not(.gone)'))return 'caught at '+[r.px,r.py].map(Math.round)
   if(r.py<890)return t
   if(!near||r.py>1440)slideStep(r,Math.atan2(to.y-r.py,to.x-r.px),Math.min(d,120*.03),WALK_TURNS)
   r.time+=.03;t+=.03;missionTick(r,.03)
  }
  return 'too slow at '+[r.px,r.py]
 })
 let walked=await night();if(/^caught/.test(walked)){await p.waitForFunction(()=>!LingtaiQuests.mind(run).fade);await E(()=>{active=false});walked=await night()}   // one slip is allowed, the lantern comes round at any moment
 console.log('night walk:',walked);assert.equal(typeof walked,'number')
 await shot('9-gate');await walk(900,445,120);await E(()=>explore(run,.02,0,0));assert.equal(await E(()=>run.action),'Kneel before the master');await act()
 assert(await E(()=>has(134)&&has(135)&&!LingtaiQuests.night(run)));await load();assert(await E(()=>has(135)))
 assert.equal(await follow(),'Ride the cloud home');await shot('10-ledge');await act()
 assert.match(await text(),/Subhuti’s Farewell/);await verify(8,null);await tap('Find Monkey Scout')

 // Saves made on the old, smaller Lingtai map
 for(const [wave,ids] of [[5,[]],[5,[105,85]],[6,[105,85,116]],[6,[105,85,116,106]],[7,[105,106,116]],[7,[105,106,107,116]]]){
  await E(([wave,ids])=>{run=null;db.checkpoint={world:4,level:0,wave,power:1,speed:1,hp:80,px:780,py:460,collected:[99,100,101,102,103,104,...ids],survivors:[],subzone:'lingtai'};persist();startFight();active=false},[wave,ids])
  const at=await E(()=>[run.subzone,run.land.solid(run.px,run.py),run.py>1500,!!mission(run)]);assert.deepEqual(at,['lingtai',false,true,true],'old save wave '+wave+' '+ids)
  await follow().catch(e=>{if(wave!==7)throw e})
 }
 // Without the flag an old save stays on the first map with its old quest
 await E(()=>{run=null;db.checkpoint={world:4,level:0,wave:6,power:1,speed:1,hp:80,px:900,py:900,collected:[99,100,101,102,103,104,105,106],survivors:[]};persist();startFight();active=false})
 assert.deepEqual(await E(()=>[run.subzone,mission(run).type]),[null,'gate'])
 assert.deepEqual(errors,[]);console.log('Lingtai: ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
