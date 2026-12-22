// Unflagged world-4 saves retain the original quest route.
// Run against an isolated HTTP server. The browser starts with an empty profile.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try {
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const shot=async(name,selector)=>{if(process.env.SHOTS)await p.locator(selector).screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 await p.goto(base+'#today')
 assert.deepEqual(await p.evaluate(()=>{
  db.checkpoint??={level:0,world:4,wave:0,collected:[99]};for(let i=0;i<10;i++)db.days[key(i)]={...day,done:db.tasks.slice()}
  db.loadout={...db.loadout,weapon:4,chest:4};draw()
  return [db.version,habitsDone(),equipped(0)[0],equipped(1)[0],db.loadout.weapon,db.loadout.chest]
 }),[2,50,'Willow staff','Bronze armour',4,4])
 const rank=p.locator('#cultivation')
 assert.match(await rank.innerText(),/Stone Monkey[\s\S]+150 \/ 150[\s\S]+Stone Hall/)
 await p.locator('#packToday').tap()
 assert.equal(await p.locator('[data-key^=gear]').count(),6)
 await p.locator('#satchel #close').tap()
 for(const [wave,name] of [[4,/Handsome Monkey King/],[8,/Taoist Novice/]]){
  await p.evaluate(wave=>{db.checkpoint={level:0,world:4,wave,collected:[99]};draw()},wave)
  assert.match(await rank.innerText(),name)
 }
 await p.evaluate(()=>{for(let i=3;i<10;i++)delete db.days[key(i)];delete db.checkpoint;draw()})
 await shot('cultivation','#today')
 console.log('PASS capped automatic, manual and Satchel gear, stored loadout, ranks and banked Qi')
 await p.goto(base+'#game')
 const hp=await p.evaluate(()=>{
  db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const r=run
  const out=[]
  for(let i=0;i<10;i++){
   r.wave=i
   const n=goal(r),f=n.pack[0],old=f.max
   r.px=n.x;r.py=n.y+92
   engage(r,n,false)
   out.push([old,f.max,r.combat.enemyDmgMult])
   withdraw(r,n)
  }
  return out
 })
 const mult=[1,1.05,1.15,1.2,1.35,1.4,1.45,1.55,1.65,1.85]
 const dmg=[1,1.05,1.2,1.25,1.4,1.45,1.5,1.6,1.7,1.95]
 hp.forEach(([old,value,power],i)=>assert.deepEqual([value,power],[Math.ceil(old*mult[i]),dmg[i]]))
 const before=await p.evaluate(()=>{
  const r=run,n=goal(r)
  engage(r,n,false)
  const f=r.foes[0]
  magicHit(f,40)
  const loss=f.max-f.hp
  if(WukongHabitProgression.getHealCarryCap(habitsDone())!==5)throw Error('high habit cap')
  r.hazards.push({x:r.x,y:r.y,radius:100,life:5,effect:'ember'})
  r.inv=0;step(.01)
  const hit=stats.hp-r.hp
  withdraw(r,n)
  return [f.max,f.hp,loss,hit,db.checkpoint.world,db.checkpoint.wave,db.checkpoint.survivors[0]]
 })
 assert.deepEqual(before.slice(2,6),[50,Math.ceil(18*.35*.5*1.95*.85),4,9])
 assert(before[6]<before[1])
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>{
  db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const n=goal(run)
  engage(run,n,false)
  return [n.pack[0].max,n.pack[0].hp]
 }),before.slice(0,2))
 console.log('PASS ten enemy curves, player damage, incoming hit and checkpoint HP round trip')
 await p.evaluate(()=>{
  db=freshSave();run=null;draw();db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const r=run
  r.wave=4
  const n=goal(r);r.px=n.x;r.py=n.y+110
  engage(r,n,false)
  Object.assign(db.satchel,{tonic:3,lingzhi:1,ginseng:1,berries:5})
  r.hp=12;pauseFight()
 })
 await shot('battle-kit','#field')
 const kit=p.locator('#battleKit')
 await kit.getByText(/Tonic/).tap()
 await kit.getByText(/Lingzhi/).tap()
 assert.deepEqual(await p.evaluate(()=>[run.hp,db.satchel.tonic,db.satchel.lingzhi,db.checkpoint.hp]),[72,2,0,100])
 assert(await kit.getByText(/Berries/).isDisabled())
 await p.evaluate(()=>{startFight();pauseFight()})
 assert(await kit.getByText(/Berries/).isDisabled())
 await p.evaluate(()=>{run.hp=0;step(.01)})
 assert.match(await p.locator('#defeatAdvice').innerText(),/Rusty[\s\S]*Forest Ambush[\s\S]*Stone knuckles/)
 await shot('defeat','#field')
 console.log('PASS shared healing allowance, pause/resume, inventory costs and defeat advice')
 const rm=await p.evaluate(()=>{
  db=freshSave();draw();db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const r=run
  r.wave=3
  const p=roamFoes(4,40)
  engageRoam(r,{foes:p})
  const f=r.foes[0]
  magicHit(f,20)
  return [f.max,f.hp,r.combat.aura.id,r.combat.playerDmgTakenMult]
 })
 assert.deepEqual(rm,[48,30,'rusty',1.3])
 assert.deepEqual(await p.evaluate(()=>{
  run=null;db=freshSave();db.wins=1
  db.checkpoint??={level:0,world:4,wave:0,collected:[99]};for(let i=0;i<10;i++)db.days[key(i)]={...day,done:db.tasks.slice()}
  draw();db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const n=goal(run),hp=n.pack[0].max
  engage(run,n,false);magicHit(n.pack[0],20)
  return [run.combat,hp-n.pack[0].hp,equipped(0)[0],equipped(1)[0],$('cultivation').hidden]
 }),[null,20,'Ruyi Jingu Bang','Golden chain mail',true])
 assert.deepEqual(await p.evaluate(()=>{
  run=null;db=freshSave();db.days[key(1)]={...day,done:db.tasks.slice()}
  draw()
  const mods=combatModifiers(4)
  setFree(true);startFight(true);active=false
  const n=goal(run),f=n.pack[0],old=f.max
  engage(run,n,false);magicHit(f,20)
  const out=[mods.aura.id,mods.playerAtkMult,mods.playerDmgTakenMult,run.combat,old-f.hp]
  setFree(false);db=freshSave();draw()
  return out
 }),['neutral',1,1,null,20])
 for(const hash of ['quests','stealth','falls','trails']){
  await p.goto(base+'?probe='+hash+'#'+hash)
  assert.deepEqual(await p.evaluate(()=>{
   active=false
   const n=goal(run),f=n.pack[0],old=f.max
   engage(run,n,false);magicHit(f,20)
   return [freeMode,!!mountainReplay,run.combat,f.max-old,old-f.hp]
  }),[true,true,null,0,20])
 }
 console.log('PASS roaming pack, Rusty, Steady, Level 2, practice challenge and four replay links')
 assert.deepEqual(errors,[])
 if(engine===chromium){
  await p.evaluate(()=>navigator.serviceWorker.ready)
  await p.context().setOffline(true)
  await p.goto(base+'#today')
  await p.reload()
  assert(await p.evaluate(()=>!!window.WukongHabitProgression&&!!$('cultivation').textContent))
  assert(await p.evaluate(async()=>!!await (await caches.open((await caches.keys()).find(k=>k.endsWith('-v47')))).match('./habit-progression-addon.js')))
  console.log('PASS offline cold reload and v47 add-on cache')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
