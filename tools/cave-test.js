// Unflagged world-4 saves retain the original quest route.
// Fresh mobile browser context. Exercise the replay entry point, then a story
// checkpoint interrupted during the guardian fight, with no real user data.
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.BASE_URL||'http://127.0.0.1:8000'
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({...devices['iPhone 13'],serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'/#falls')
  await p.waitForFunction(()=>run?.vista&&peakTerrain.naturalWidth)
  await p.getByText('Return to trail',{exact:true}).tap()
  assert(await p.evaluate(()=>!run.vista&&run.wave===3&&mountainReplay&&!db.checkpoint))
  await p.evaluate(()=>{
   const r=run,f=r.land.wild.falls
   for(let i=0;i<55;i++)explore(r,.033,0,-1)
   if(r.py<f.y+18)throw Error('closed curtain')
   for(const [x,y] of [[-520,-150],[510,-205],[0,-1150],[0,-84]]){
    if(!r.land.solid(f.x+x,f.y+y))throw Error('rock '+x)
   }
   if(db.checkpoint)throw Error('replay changed story')
  })
  console.log('PASS peak, closed curtain, cliff walls and replay isolation')
  await p.reload()
  await p.evaluate(()=>{
   db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
   const r=run,w=r.land.wild,f=w.falls
   r.wave=3;r.collected=[99,100,101,102,103,110,111,112,113]
   r.px=f.x;r.py=f.y-580;saveQuest(r)
  })
  await p.reload()
  await p.evaluate(()=>{
   startFight();active=false
   const r=run,w=r.land.wild,f=w.falls
   if(r.py!==f.y+74)throw Error('old save on waterfall')
   for(const o of [...w.lanterns,w.secrets[0]]){
    for(let i=0;i<90&&Math.hypot(o.x-r.px,o.y-r.py)>6;i++)explore(r,.033,o.x-r.px,o.y-r.py)
   }
   if(!enterHall(r))throw Error('walk to entrance '+JSON.stringify([r.px,r.py,r.action,r.collected]))
   function interact(){
    if(hallNearby(r))hallAction(r);else r.hall.auto=true
    for(let j=0;j<180&&r.hall.auto;j++)step(.033)
    hallAction(r)
   }
   interact();interact()
   if(!r.foes[0]?.jade)throw Error('guardian')
   r.hp=0;step(.033)
   // v46 animates the fall, then waits for the player's recovery choice.
   for(let i=0;i<90&&!r.dying?.cardShown;i++)step(.033)
   if(!r.dying?.cardShown)throw Error('defeat card')
   panel.querySelector('.defeatBtn.primary').click();active=false
   if(!r.travel||r.wave!==3||hallGoal().id!==118||r.hp<1)throw Error('defeat')
   interact()
   if(!r.foes[0]?.jade)throw Error('retry')
   pauseFight()
   if(db.checkpoint.wave!==3||db.checkpoint.world!==4)throw Error('world')
  })
  console.log('PASS old cliff save, lantern walk, bridge, hearth, defeat and retry')
  await p.reload()
  await p.evaluate(()=>{
   startFight();active=false
   const r=run
   if(!enterHall(r)||hallGoal().id!==118)throw Error('interrupted fight')
   r.hall.auto=true;for(let j=0;j<180&&r.hall.auto;j++)step(.033)
   hallAction(r)
   if(!r.foes[0]?.jade)throw Error('guardian after reload')
   // Use the v46 tap combo, including the normal recovery delay and chase.
   $("moves").children[1].click()
   active=true
   for(let i=0;i<1200&&r.roam;i++){
    const enemy=r.foes[0]
    if(enemy?.plan?.left<.12)dodgeNow(enemy.x-r.x,enemy.y-r.y)
    else if(i%6===0)triggerBasicTap(r)
    step(.033)
   }
   active=false
   if(!has(119))throw Error('basic attack victory '+[r.hp,r.damage,r.foes[0]?.hp])
   leaveHall(r)
   if(r.hall||r.wave!==3)throw Error('exit')
  })
  await p.reload()
  await p.evaluate(()=>{
   startFight();active=false
   const r=run
   r.py=r.land.wild.falls.y-40
   if(!enterHall(r)||hallGoal().id!==114)throw Error('win persistence')
   r.hall.auto=true;for(let j=0;j<180&&r.hall.auto;j++)step(.033)
   hallAction(r)
   if(!has(114)||r.hall||db.checkpoint.wave!==4||r.wave!==4)throw Error('handoff')
  })
  assert.deepEqual(errors,[])
  console.log('PASS combat reload, basic attack victory, exit, throne and Quest 5 checkpoint')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
