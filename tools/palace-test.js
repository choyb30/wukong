// The Dragon Palace, quests 11 to 13, played with the real walking, quest and save code on a clean profile.
// PART=1: the whole story from the village to the way home, with reloads. PART=2: every place can be reached, both fights run
// through all their moves, a visit before Havoc is beaten, starting from the menu, old and broken saves, and the way back to a finished mountain.
// Needs the server on port 8000. SHOTS=folder saves pictures.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/',part=process.env.PART
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const errors=[]
 async function open(){
  const x=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await require('./fast')(x)
  await x.addInitScript(()=>new MutationObserver(()=>{const d=document.querySelector('#firstSteps');if(d?.open)d.close()}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open']}))   // the picture card for new players
  const p=await x.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(60000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  await p.goto(base+'?nosplash#game');return p
 }
 // A save after Havoc: standing in the monkey village.
 const seed=(p,extra=[190,191,192],more={})=>p.evaluate(([extra,more])=>{
  Object.assign(db,{palace:undefined,sealNodes:[1,1,1],habitQi:0,wolf:extra.includes(191)?{won:true,from:key(0),trust:0,step:1}:undefined},more)
  db.checkpoint={level:0,world:4,wave:9,power:1.5,hp:90,px:0,py:0,survivors:Array(7).fill(0),collected:[...Array(10).keys()].map(i=>100+i).concat(99,10,11,12,45,80,81,82,83,84,85,86,89,90,110,111,112,113,114,115,116,132,133,134,135,180,181,182,extra)}
  db.bridges=true;run=null;startFight();const v=run.land.wild.village;run.px=run.x=v.x-100;run.py=run.y=v.y+300;run.land.nodes[9].pack=[];saveQuest(run);active=false
 },[extra,more])
 // Walk to the quest by itself until the button changes to something else.
 const follow=(p,steps=1500)=>p.evaluate(steps=>{
  const r=run;active=true;r.travel.auto=true;r.travel.path=null
  for(let i=0;i<steps&&r.travel?.auto;i++)explore(r,.03,0,0)
  if(r.travel.auto)throw Error('Never arrived: '+JSON.stringify([r.px,r.py,mission(r)?.label]))
  active=false;return r.action||JadeSeal.prompt(r)
 },steps)
 const act=p=>p.evaluate(()=>{active=true;const did=missionAction(run)||!!window.JadeSeal.act(run);return did})
 const reload=async p=>{await p.evaluate(()=>{active=true;pauseFight()});await p.reload();await p.evaluate(()=>{startFight();active=false})}
 const state=p=>p.evaluate(()=>({sub:run.subzone,step:db.palace?.step,wave:run.wave,cp:db.checkpoint.wave,cpSub:db.checkpoint.subzone,room:run.room?.id??null}))
 const E=(p,f,a)=>p.evaluate(f,a)
 const shot=async(p,n)=>{if(process.env.SHOTS){await p.evaluate(()=>paint());await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg',type:'jpeg'})}}
 async function story(){
  const p=await open();await seed(p)
  await E(p,()=>{active=true;run.notice=0;explore(run,.03,0,0)});assert.equal((await state(p)).step,1,'quest 11 starts once the wolf is home')
  assert.match(await E(p,()=>mission(run).label),/waterfall/)
  assert.match(await follow(p,4000),/Upper pool/);await act(p);assert(await E(p,()=>JadeSeal.atBank(run)))
  assert.equal(await E(p,()=>JadeSeal.prompt(run)),'Dive');await act(p)
  assert.deepEqual(await state(p),{sub:'palace',step:1,wave:9,cp:9,cpSub:null,room:null})
  await reload(p);assert.equal((await state(p)).sub,'palace','still down there after a reload')
  // The wolf comes along
  assert(await E(p,()=>WolfCave.friend(run)))
  // Quest 11: the gate is barred; lose, then win
  assert(await E(p,()=>run.land.solid(900,2800)));assert.equal(await follow(p),'Fight');await p.waitForFunction(()=>SeaFights.prepare('crab'))
  await act(p);assert.deepEqual(await E(p,()=>[run.wave,run.foes[0].sea,run.foes[0].hp>0]),[10,'crab',true]);await shot(p,'crab')
  await E(p,()=>{run.hp=0;roamDone(run,false)});assert.deepEqual(await E(p,()=>[run.wave,run.hp===stats.hp,db.palace.step]),[9,true,1])
  assert.equal(await follow(p),'Fight');await act(p);await E(p,()=>{active=true;run.foes[0].hp=0;for(let i=0;i<200&&!run.travel;i++)step(.03,0,0)})
  assert.match(await p.locator('#panel').innerText(),/Coral Gate is open/);await p.getByRole('button',{name:'Go in'}).tap();assert(!await E(p,()=>run.land.solid(900,2800)))
  // Quest 12: into the throne hall and out again
  await reload(p);assert.equal(await follow(p),'Enter the palace');await act(p);assert.equal((await state(p)).room,0)
  assert.match(await follow(p),/Throne Hall/);await act(p);assert.equal((await state(p)).room,1);assert.equal(await follow(p),'Speak to Ao Guang');await act(p)
  assert.equal((await state(p)).step,3);assert.match(await follow(p),/outside/);await act(p);assert.equal((await state(p)).room,null)
  for(const w of ['sword','fork','halberd']){assert.equal(await follow(p),'Lift the '+w);await act(p);await E(p,()=>{active=true;for(let i=0;i<80;i++)explore(run,.03,0,0);active=false});if(w==='sword')await reload(p)}
  assert.equal((await state(p)).step,4)
  // Quest 13: shrink the pillar, beat what was under it, get dressed, go home
  assert(await E(p,()=>run.land.solid(900,390)));assert.equal(await follow(p),'Touch the pillar');await act(p)
  await p.waitForFunction(()=>SeaFights.prepare('serpent'))
  for(let i=0;i<3;i++){await E(p,()=>{active=true;explore(run,.03,0,0)});assert.equal(await E(p,()=>run.action),'Smaller!');await act(p)}
  assert.deepEqual(await E(p,()=>[db.palace.step,run.foes[0].sea]),[5,'serpent']);await shot(p,'serpent')
  await reload(p);assert.deepEqual(await E(p,()=>[db.palace.step,!!run.travel,run.subzone]),[5,true,'palace'],'closing the game in the fight')
  await p.waitForFunction(()=>SeaFights.prepare('serpent'));assert.equal(await follow(p),'Fight');await act(p);await E(p,()=>{active=true;run.foes[0].hp=0;for(let i=0;i<300&&!run.travel;i++)step(.03,0,0)})
  assert.equal((await state(p)).step,7);await p.getByRole('button',{name:'Take the current home'}).tap()
  assert.equal(await follow(p),'Ride the current home');const power=await E(p,()=>run.power);await act(p)
  assert.match(await p.locator('#panel').innerText(),/first map · complete/i);const s=await state(p);assert.equal(s.sub,null);assert.equal(s.step,8)
  assert(await E(p,power=>Math.abs(run.power-power*1.02)<1e-9&&!db.palace.in&&Math.abs(db.checkpoint.power-run.power)<1e-9,power))
  await p.getByRole('button',{name:'Walk the mountain'}).tap();assert(await E(p,()=>!run.land.solid(run.px,run.py)&&!!run.land.wild))
  await reload(p);assert.deepEqual(await state(p),{sub:null,step:8,wave:9,cp:9,cpSub:null,room:null})
  await E(p,()=>{active=true;for(let i=0;i<20;i++)explore(run,.03,0,0);WolfCave.moveOn()});console.log('story passed')
 }
 async function rest(){
  const p=await open()
  await E(p,()=>PalaceQuests.preview('yard'))
  const reach=await E(p,()=>{
   const D=DragonSea,all={door:D.DOOR,library:D.LIBRARY,queen:D.QUEEN,guards:D.GUARDS,ring:D.RING,ship:{x:470,y:3560},pearls:{x:230,y:1900},current:D.CURRENT,treasury:{x:900,y:470},pool:D.POOL,tents:{x:330,y:3040},sword:{x:740,y:1990}},out={}
   for(const [n,q] of Object.entries(all)){const g={...run,travel:{}};D.follow(g,{point:q});const e=g.travel.path.at(-1);out[n]=Math.hypot(e.x-q.x,e.y-q.y)<45}
   return out
  })
  for(const [n,ok] of Object.entries(reach))assert(ok,n+' can be reached')
  // Every room opens and lets him out
  await E(p,()=>{for(const id of [0,1,2,3,4,5]){DragonSea.room(run,id);for(let i=0;i<30;i++)explore(run,.03,0,1);paint()}DragonSea.leaveRoom(run);if(run.land.solid(run.px,run.py))throw Error('stuck outside')})
  for(const [kind,need] of [['crab',['Great glaive','Claw hammer','Side rush','Foam','Behind his claw']],['serpent',['Lunge','Tail','Water jet','Whirlpool']]]){
   await E(p,k=>PalaceQuests.preview(k),kind);await p.waitForFunction(k=>SeaFights.prepare(k),kind)
   const got=await E(p,kind=>{
    PalaceQuests.fight(run,kind);run.challenge=true;const f=run.foes[0],seen=new Set();let hits=0,sore=0
    for(let i=0;i<4500;i++){active=true;run.dying=null;run.hp=stats.hp;if(i%400>200){const o=getCampArena(run);run.x=o.x+Math.sin(i/50)*170;run.y=o.y+Math.cos(i/50)*170}step(.025);if((run.hurt||0)>sore)hits++;sore=run.hurt||0;if(f.gv?.label)seen.add(f.gv.label.label);if(i===2000)f.hp=f.max*.45;else f.hp=Math.max(f.hp,f.max*.3)
     const o=getCampArena(run);if(!Number.isFinite(f.x+f.y)||Math.hypot(f.x-o.x,f.y-o.y)>o.r)throw Error('out of the ring')}
    return {seen:[...seen],hits,phase2:f.phase2}
   },kind)
   for(const n of need)assert(got.seen.includes(n),kind+' uses '+n+', saw '+got.seen);assert(got.hits>5&&got.phase2,JSON.stringify(got));console.log(kind,'times hit',got.hits)
  }
  // Visiting before Havoc: open gate, no quests, story untouched
  const q=await open();await E(q,()=>{db.sealNodes=[1,1,1];db.checkpoint={level:0,world:4,wave:4,collected:[99,100,101,102,103,104,45,110,111,112,113]};db.bridges=true;startFight();const f=run.land.wild.falls;run.px=f.x-75;run.py=f.y-546;JadeSeal.act(run)})
  assert.deepEqual(await E(q,()=>[run.subzone,PalaceQuests.step(run),run.land.solid(900,2800),run.wave,db.checkpoint.wave]),['palace',0,false,4,4]);assert.match(await follow(q),/Swim home/);await act(q)
  assert.deepEqual(await E(q,()=>[run.subzone,run.wave,run.collected.includes(114)]),[null,4,false])
  // From the pause menu, with the wolf still in his cave
  await seed(q,[190]);await E(q,()=>{const n=run.land.nodes[9];run.px=n.x;run.py=n.y+60;active=true;pauseFight()});await q.getByRole('button',{name:'Go to the Dragon Palace first'}).tap()
  assert.equal(await E(q,()=>db.palace.step),1);assert.match(await follow(q,6000),/Upper pool/)
  await E(q,()=>{db.palace.step=8});assert.match(await E(q,()=>mission(run).label),/Track the wolf/)
  // Broken and old saves
  assert.deepEqual(await E(q,()=>[migrate({palace:{step:99,at:{x:'a'},tried:[7,1]}}).palace,migrate({}).palace]),[{step:0,in:false,at:null,tried:[1]},undefined])
  // A story that has moved on: back to the mountain, and the palace is still to do
  await E(q,()=>{active=false;run=null;db.wins=1;db.checkpoint=null;db.palace=undefined;persist();WolfCave.goBack();active=true;run.collected.push(191,192);db.wolf={won:true,from:key(0),trust:0,step:1};run.notice=0;explore(run,.03,0,0)})
  assert.deepEqual(await E(q,()=>[db.palace.step,db.wins,db.checkpoint]),[1,1,null]);await E(q,()=>{const f=run.land.wild.falls;run.px=f.x-75;run.py=f.y-546;run.seaPractice={habitQi:0,sealNodes:[1,1,1]};JadeSeal.act(run)});assert.equal(await E(q,()=>run.subzone),'palace');assert.equal(await follow(q),'Fight')
  await E(q,()=>{active=true;pauseFight()});await q.getByRole('button',{name:'Leave the mountain'}).tap();assert.equal(await E(q,()=>JSON.parse(localStorage.wukong1).palace.step),1);console.log('rest passed')
 }
 try{await Promise.all([part!=='2'&&story(),part!=='1'&&rest()].filter(Boolean));assert.deepEqual(errors,[]);console.log('Dragon Palace: all passed')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
