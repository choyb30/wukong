// Unflagged world-4 saves retain the original quest route.
// Local HTTP origin only. Starts with a clean profile, stages the end of the forest battle,
// then uses actual Follow, quest, reward and retry logic for both transitions.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(15000)
 p.setDefaultNavigationTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const shot=async n=>{
  if(!process.env.SHOTS)return
  await p.evaluate(()=>{
   if(!panel.innerHTML){
    active=true;deck();explore(run,0,0,0);paint();active=false
   }
  })
  await p.locator('#field').screenshot({path:process.env.SHOTS+'/'+n+'.png'})
 }
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 await p.goto(base+'#game')
 const load=async()=>{await p.reload();await p.evaluate(()=>{db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false;paint()})}
 const verify=async(wave,zone)=>{
  const result=await p.evaluate(()=>[db.version,db.checkpoint.world,run.wave,db.checkpoint.wave,run.subzone,db.checkpoint.subzone,run.land.solid(run.px,run.py),has(140),has(148),db.satchel.tonic])
  assert.deepEqual(result,[2,4,wave,wave,zone,zone,false,true,true,2])
 }
 const follow=async()=>p.evaluate(()=>{
  const r=run
  active=false;r.travel.auto=true;r.travel.path=null
  for(let i=0;i<600&&r.travel.auto;i++)explore(r,.025,0,0)
  if(r.travel.auto)throw Error('Blocked: '+JSON.stringify([r.px,r.py,mission(r)?.label]))
  paint()
  return r.action
 })
 const take=async()=>{
  assert.match(await follow(),/^Talk/)
  await p.evaluate(()=>{missionAction(run);acceptStory();active=false;saveQuest(run);paint()})
 }
 await p.evaluate(()=>{
  db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
  const r=run
  r.wave=4;r.collected=[99,100,101,102,103,104,80,81,82,112,115,140,148]
  db.satchel.tonic=2
  engage(r,goal(r),false);r.foes=[];waveDone(r)
 })
 await verify(5,'lingtai')
 await load()
 assert(await p.evaluate(()=>run.blessing))
 await tap('+25% attack')
 assert.match(await p.locator('#panel').innerText(),/Across the Eastern Sea/)
 await shot('departure')
 await tap('Climb the stone steps')
 await p.evaluate(()=>{active=false;paint()})
 await shot('arrival')
 await p.evaluate(()=>{toggleMap();paint()});await shot('map')
 await p.evaluate(()=>{toggleMap();paint()})
 await take()
 await verify(5,'lingtai')
 await load()
 assert(await p.evaluate(()=>has(85)&&has(105)))
 assert.equal(await follow(),'Strike dummy')
 await shot('yard')
 for(let j=0;j<3;j++){
  if(j)assert.equal(await follow(),'Strike dummy')
  await p.evaluate(()=>missionAction(run))
 }
 await verify(6,'lingtai')
 await load();await take()
 const gate=await follow()
 if(gate==='Wait until third watch')await p.evaluate(()=>missionAction(run))
 await p.evaluate(()=>paint())
 await shot('gate')
 assert.equal(await p.evaluate(()=>run.action),'Knock three times')
 await p.evaluate(()=>{missionAction(run);[1,0,2].forEach(gateChoice)})
 await verify(7,'lingtai')
 await load();await take()
 await p.evaluate(()=>mountainTime.set('third watch'))
 await follow()
 assert(await p.evaluate(()=>!!run.trial))
 await shot('trial')
 await p.evaluate(()=>{
  const r=run,t=r.land.shrines[2]
  missionAction(r)
  for(let i=0;i<300&&r.wave===7;i++)explore(r,.025,t.x+(r.trial.count%2?-88:88)-r.px,0)
 })
 await verify(8,null)
 assert.match(await p.locator('#panel').innerText(),/Farewell/)
 await shot('return')
 await tap('Find Monkey Scout')
 await p.evaluate(()=>{active=false;paint()})
 await shot('scout')
 await load()
 assert.deepEqual(await p.evaluate(()=>[inReach(run,run.land.route.scout),pendingOffer(run),!!run.land.wild.local,run.stops.length,!!run.home,has(87),has(88)]),[true,true,true,12,false,false,false])
 console.log('PASS Story blessing reload, both cards, three quests, stage 9 landing and camp state')
 for(const wave of [5,6,7]){
  await p.evaluate(w=>{const cp=db.checkpoint;delete cp.subzone;cp.wave=w;persist()},wave)
  await load()
  assert(await p.evaluate(()=>run.subzone===null&&!!run.land.wild&&!!run.stops))
 }
 console.log('PASS legacy checkpoints without a subzone stay on Map 0')
 const before=await p.evaluate(()=>localStorage.wukong1)
 await p.goto(base+'?travel=preview#lingtai')
 assert.deepEqual(await p.evaluate(()=>[run.wave,run.subzone,!!mountainReplay,run.land.solid(423,515),run.land.solid(423,632)]),[5,'lingtai',true,true,false])
 await p.evaluate(()=>{active=false;run.travel.auto=true;for(let i=0;i<30&&run.px<393;i++)explore(run,.025,0,0);run.travel.auto=false;paint()})
 await shot('bridge')
 await follow()
 await shot('arch')
 assert.equal(await p.evaluate(()=>localStorage.wukong1),before)
 console.log('PASS direct lesson replay, rope bridge, blocking and no writes')
 for(const hash of ['quests','stealth']){
  await p.goto(base+'?travel='+hash+'#'+hash)
  assert.deepEqual(await p.evaluate(()=>{
   const r=run;active=false
   const initial=r.wave
   r.wave=4;engage(r,goal(r),false);r.foes=[];waveDone(r);upgrade(0)
   const entry=[initial,r.subzone,active,!!document.querySelector('.journeyCard')]
   r.wave=7;r.px=r.land.shrines[2].x;r.py=r.land.shrines[2].y;r.collected.push(107)
   r.trial={count:2,left:.01,x:r.px-90,y:r.py,stone:0}
   explore(r,.02,0,0)
   active=false
   return [...entry,r.wave,r.subzone,inReach(r,r.land.route.scout),!!document.querySelector('.journeyCard')]
  }),[hash==='quests'?0:8,'lingtai',true,false,8,null,true,false])
  assert.equal(await p.evaluate(()=>localStorage.wukong1),before)
 }
 console.log('PASS #quests and #stealth skip storyboards without touching saves')
 if(engine===chromium){
  await p.evaluate(()=>navigator.serviceWorker.ready)
  await p.context().setOffline(true)
  await p.goto(base+'#game');await p.reload()
  assert(await p.evaluate(()=>!!window.LingtaiInterlude&&!!lingtai.enter&&!!$('panel').innerText))
  await p.goto(base+'#lingtai')
  await p.waitForFunction(()=>run?.subzone==='lingtai')
  assert(await p.evaluate(async()=>{const a=new Image();a.src='art/lingtai.webp';await a.decode();return a.naturalWidth>0}))
  console.log('PASS offline startup, Level 1 preview and Lingtai art')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
