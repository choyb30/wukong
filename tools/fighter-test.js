// Playwright, isolated save. Exercise real routing with accelerated game steps.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:60000})
 const result=await p.evaluate(()=>{
  startFight();active=false
  const r=run,m=r.land,out=[]
  for(const o of m.wild.forts)out.push([o.x/edge,o.y/edge,m.solid(o.x,o.y)])
  const old={px:r.px,py:r.py}
  r.px=m.route.raftLanding.x;r.py=m.route.raftLanding.y
  if(buildRaftComplete(r)||db.wins||has(112))throw Error('early launch')
  Object.assign(r,old)
  db.satchel.tonic=4
  r.travel.auto=true
  for(let i=0;r.travel&&i<500;i++)step(.03)
  if(r.travel||!r.fighter.locked)throw Error('entry')
  r.hp=20;pauseFight()
  return out
 })
 const coords=[[.295,.895],[.130,.910],[.125,.820],[.195,.765]]
 result.forEach(([u,v,solid],i)=>assert(!solid&&Math.hypot(u-coords[i][0],v-coords[i][1])<1e-9))
 console.log('PASS exact normalized coordinates, walkable centers, gated launch and first camp entry')
 const drink=p.locator('#battleKit button').filter({hasText:/tonic/i})
 await drink.tap()
 assert(await drink.isDisabled())
 assert.deepEqual(await p.evaluate(()=>[run.fighter.drinks,run.fighter.wait,db.satchel.tonic]),[1,8,3])
 await p.evaluate(()=>{
  const r=run
  r.foes=[];step(.02)
  if(r.hp!==55||r.wave!==1||r.fighter.drinks!==1||!r.fighter.locked)throw Error('carry')
  r.regroup=0;step(.02)
  r.inv=100
  for(let i=0;i<270;i++)step(.03)
  pauseFight()
 })
 await drink.tap()
 assert.equal(await p.evaluate(()=>db.satchel.tonic),2)
 await p.evaluate(()=>{run.hp=40;run.fighter.wait=0;pauseFight()})
 assert(await drink.isDisabled())
 const death=await p.evaluate(()=>{
  const fire=run.land.wild.local.pot
  run.hp=0;step(.01);Fighter.reset(run)   // what Retry Camp does once the defeat card is up
  const s=JSON.parse(localStorage.wukong1),cp=s.checkpoint
  return [s.version,cp.world,cp.wave,s.satchel.tonic,s.fighter.drinks,s.fighter.locked,Math.hypot(fire.x-cp.px,fire.y-cp.py)<110,panel.textContent]
 })
 assert.deepEqual(death.slice(0,7),[2,4,0,2,0,null,true]);assert.match(death[7],/DEFEAT.*Fallen in the Foothills.*Camp Shrine/)
 console.log('PASS cross-stage HP, 8s cooldown, two-drink cap, death, spent stock and safe respawn')
 await p.evaluate(()=>{
  startFight();active=false
  const r=run;r.travel.auto=true
  for(let i=0;i<900&&r.travel;i++)step(.03)
  if(r.travel)throw Error('blocked return from fire')
  r.hp=73;r.foes=[];step(.03);r.regroup=0;step(.03)
  if(r.hp!==73||r.wave!==2)throw Error('carry after reset')
  withdraw(r,goal(r))
  if(!run?.travel||run.hp!==73||db.checkpoint.wave!==0)throw Error('retreat')
  run.travel.auto=true
  for(let i=0;i<900&&run.travel;i++)step(.03)
  if(!run.fighter.fighting)throw Error('missing combat marker')
 })
 await p.reload()
 assert(await p.evaluate(()=>{startFight();return !!run?.travel&&db.checkpoint.wave===0&&!db.fighter.fighting}))
 console.log('PASS retreat and combat reload reset')
 const stages=await p.evaluate(()=>{
  startFight();active=false
  const r=run,log=[]
  function check(ok,name){if(!ok)throw Error(name+' '+JSON.stringify([r.wave,r.px,r.py,r.action]))}
  r.hp=63
  for(let j=1;j<=10;j++){
   r.travel.auto=true
   for(let i=0;i<1800&&r.travel;i++)step(.03)
   check(!r.travel&&!r.roam&&r.wave===j,'camp entry')
   const f=r.foes[0]
   check(r.combat.playerAtkMult===1&&r.combat.playerDmgTakenMult===1,'rank')
   if(j===1){
    f.t=0;Fighter.tick(f,r,.01,()=>{})
    check(f.plan?.duration===.6,'lunge')
   }
   if(j===6||j===8){
    check(Fighter.hit(r,f,24,false)===(j===6?16:12),'flat armor')
    check(Fighter.hit(r,f,11,true)<=2,'chip')
    check(Fighter.hit(r,f,1,false)===1,'floor')
    r.buff[3]=1;check(Fighter.hit(r,f,1,false)===2,'critical');r.buff[3]=0
    if(j===6){
     const v=r.foes[1];v.faceAngle=Math.atan2(r.y-v.y,r.x-v.x)
     check(Fighter.hit(r,v,50,true)===0,'block')
     v.faceAngle+=Math.PI;check(Fighter.hit(r,v,50,true)===42,'flank')
     f.plan={};breakPlans(r);check(f.plan,'poise')
    }else{
     check(f.stunned>0,'habit stagger');f.stunned=0;r.battleTime=25;f.t=1;Fighter.tick(f,r,.2,()=>{});check(Math.abs(f.t-.7)<.001,'chief rage')
    }
   }
   if(j===10){
    f.hp=f.max*.8;Fighter.clock(r,.01);Fighter.clock(r,.01)
    check(r.foes.length===3&&!f.phase2,'two adds')
    f.hp=f.max*.49;Fighter.clock(r,.01);check(f.phase2,'phase two')
    f.t=1;Fighter.tick(f,r,.2,()=>{});check(Math.abs(f.t-.65)<.001,'king rate')
    f.x=r.x;f.y=r.y+35;f.t=0;Fighter.tick(f,r,.01,()=>{})
    check(f.combo,'combo')
    r.battleTime=45;let hit
    Fighter.tick(f,r,1,(...args)=>hit=args)
    check(hit[0]===3.5&&hit[1]&&hit[2]&&r.hazards.length,'hard rage')
   }
   log.push([j,r.foes.map(f=>f.unit)])
   // Isolate checkpoint transitions from attack AI.
   const hp=r.hp;r.foes=[];step(.02)
   check(r.hp===hp,'hp reset')
   const count=[3,5,7,10].filter(n=>j>=n).length
   check(r.fighter.materials.length===count&&Fighter.index(r.fighter)===count,'drop gate')
   check((mission(r).detail.match(/✓/g)||[]).length===count,'checklist')
   if(j<10)check(!buildRaftComplete(r),'premature craft')
  }
  check(!db.wins&&!buildRaftComplete(r),'launch away from dock')
  return log
 })
 assert.equal(stages.length,10)
 console.log('PASS all ten stage triggers, armor, poise, flank, summons, enrage, drops and checklist')
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>{
  startFight();active=false
  const r=run;r.travel.auto=true
  for(let i=0;i<2300&&r.travel.auto;i++)step(.03)
  if(r.action!=='Build raft')throw Error('dock route')
  const stock=db.fighter.materials.slice()
  for(const item of stock){
   db.fighter.materials=stock.filter(o=>o!==item)
   if(buildRaftComplete(r))throw Error('missing '+item)
  }
  db.fighter.materials=stock
  const built=missionAction(r)
  const cp=JSON.parse(localStorage.wukong1)
  return [built,db.fighter.built,db.wins,run.wave,!!run.fighter,has(112),cp.checkpoint.wave,cp.fighter.materials.length]
 }),[true,true,0,2,false,true,2,4])
 console.log('PASS reload, walk to landing, each missing material rejected, raft launched and quest 3 next')
 // Test upgrading a legacy checkpoint without losing the previous story.
 await p.evaluate(()=>{
  const s=freshSave()
  s.checkpoint={world:4,level:0,wave:2,collected:[99,100,101,112],hp:71}
  localStorage.wukong1=JSON.stringify(s)
 })
 await p.reload()
 await p.locator('#changeStory').tap()
 assert(await p.evaluate(()=>run.fighter&&db.alternateStory.hp===71&&db.checkpoint.fighter))
 await p.reload()
 await p.locator('#changeStory').tap()
 assert.deepEqual(await p.evaluate(()=>[run.wave,run.hp,!!run.fighter,has(112)]),[2,71,false,true])
 console.log('PASS original quest checkpoint round trip through the Fighter menu')
 await p.evaluate(()=>{localStorage.wukong1=JSON.stringify(freshSave())})
 await p.reload()
 const victory=await p.evaluate(()=>{
  for(let i=0;i<6;i++)db.days[key(i)]={...day,done:[],log:[8,0,0,0,0]}
  draw()
  if(xp<100||Fighter.rank().king)throw Error('health logs unlocked armor piercing')
  for(let i=0;i<2;i++)db.days[key(i)].done=db.tasks.slice()
  draw()
  const rank=Fighter.rank()
  if(Fighter.habitXP()!==100||!rank.king||rank.playerAtkMult!==1.25||rank.playerDmgTakenMult!==.85||rank.stagger!==3)throw Error('rank')
  for(let i=0;i<6;i++)db.days[key(i)]={...day,log:[0,0,0,0,0],done:db.tasks.slice(),full:5,bonus:25}
  draw();startFight();active=false
  const r=run,seen=new Set()
  for(let i=0;run&&i<15000;i++){
   if(r.travel){
    if(r.action==='Build raft'){missionAction(r);break}
    if(!r.fighter.locked)r.travel.auto=true
   }else{
    seen.add(r.wave)
    active=true;attackNow()
    if(r.foes.some(f=>f.unit==='Vanguard')||r.wave===10){
     for(const skill of [0,1])if(!r.cd[skill]&&r.fighter.locked.includes(skill+5))cast(skill)
    }
    active=false
   }
   step(.03)
  }
  return [seen.size,db.wins,db.fighter.built,r.hp>0]
 })
 assert.deepEqual(victory,[10,1,true,true])
 console.log('PASS habit-only 100 XP threshold and all 10 battles with equipped attacks and skills, no forced kills')
 // Reset only Red Ridge, even after a reload with previous camps completed.
 await p.evaluate(()=>{
  const s=freshSave()
  s.fighter={cleared:[true,true,true,false],materials:Fighter.camps.slice(0,3).map(o=>o.item)}
  s.checkpoint={world:4,level:0,fighter:true,wave:9,collected:[99],hp:43}
  localStorage.wukong1=JSON.stringify(s)
 })
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>{
  startFight();active=false
  const r=run,n=goal(r)
  r.px=n.x;r.py=n.y+90;step(.01)
  if(r.foes[0]?.unit!=='Havoc'||r.hp!==43)throw Error('Stage 10 reload')
  r.hp=0;step(.01);Fighter.reset(r)
  const s=JSON.parse(localStorage.wukong1)
  return [s.checkpoint.wave,s.fighter.materials.length,s.fighter.cleared,s.fighter.locked]
 }),[7,3,[true,true,true,false],null])
 console.log('PASS Demon King defeat restarts Stage 8 with three materials and earlier clears intact')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
