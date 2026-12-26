// Check both objective lists in a single save. Combat itself is covered in fighter-test.js.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const errors=[],p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(45000)
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8051')+'/#game',{timeout:70000})
  const tap=sel=>p.locator(sel).tap()
  await p.getByText('Start story',{exact:true}).tap()
  await tap('#mapBtn')
  await p.waitForSelector('#birdAtlas:visible')
  assert.equal(await p.locator('.surveyList>div').count(),4)
  await tap('#birdMountain')
  await p.waitForFunction(()=>!!performance.getEntriesByType('resource').find(e=>e.name.includes('foothills-map.webp')))
  await p.evaluate(()=>{const t=run.land.shrines[2];run.collected.push(t.id)})
  await p.waitForFunction(()=>{
   const b=$('birdView').getBoundingClientRect(),s=Math.min(b.width,b.height),t=run.land.shrines[2]
   window.hit={clientX:b.x+(b.width-s)/2+t.x/edge*s,clientY:b.y+(b.height-s)/2+t.y/edge*s}
   return BirdMap.shrine(hit)===t
  })
  const hit=await p.evaluate(()=>window.hit)
  await p.touchscreen.tap(hit.clientX,hit.clientY)
  await p.waitForFunction(()=>!run.travel.full&&!run.flight&&run.px===run.land.shrines[2].x)
  console.log('PASS full mountain shrine travel on the actual touch target')
  await p.evaluate(()=>{
   active=false   // stop the game first, so it cannot save over this one before the reload
   const s=freshSave()
   s.satchel.copper=37
   s.checkpoint={level:0,world:4,wave:1,hp:71,collected:[99,100,101,80,81,82,10,111],power:1.1}
   localStorage.wukong1=JSON.stringify(s)
  })
  await p.reload()
  await p.getByText('Continue story',{exact:true}).tap()
  await p.evaluate(()=>{
   const r=run,k=r.land.route
   r.px=k.raftLanding.x;r.py=k.raftLanding.y
   if(buildRaftComplete(r))throw Error('Raft bypass')
   saveQuest(r)
  })
  await tap('#mapBtn')
  await p.waitForSelector('#birdAtlas:visible')
  await tap('#birdTrack')
  assert(await p.evaluate(()=>run.fighter&&run.hp===71&&db.alternateStory.wave===1&&db.satchel.copper===37))
  await tap('#mapBtn')
  await tap('#birdTrack')
  assert(await p.evaluate(()=>!run.fighter&&run.hp===71&&run.wave===1&&has(10)&&has(111)))
  await tap('#mapBtn');await tap('#birdTrack')
  console.log('PASS old save, map switching, shared HP, inventory, quest IDs and raft gate')
  const walk=()=>p.evaluate(()=>{
   active=false
   const r=run
   r.travel.auto=true
   for(let j=0;j<3500&&r.travel&&!r.action;j++)step(.03)
   if(r.travel&&r.action!=='Build raft')throw Error('Route stalled '+JSON.stringify([r.wave,r.px,r.py,r.action,r.travel.path?.[0]]))
   if(!r.travel){r.foes=[];step(.02)}
   return [r.wave,r.fighter.materials.length,r.action]
  })
  for(let wave=1;wave<=10;wave++){
   const result=await walk()
   assert.equal(result[1],[3,5,7,10].filter(n=>n<=wave).length)
   if(wave===5){
    await p.reload()
    await p.getByText('Continue story',{exact:true}).tap()
    assert(await p.evaluate(()=>db.alternateStory.wave===1&&run.fighter.materials.length===2&&has(80)))
   }
  }
  assert.equal((await walk())[2],'Build raft')
  const result=await p.evaluate(()=>{
   missionAction(run)
   return [run.wave,has(112),db.fighter.built,db.fighter.materials.length,db.wins,db.checkpoint.world,db.version]
  })
  assert.deepEqual(result,[2,true,true,4,0,4,2])
  console.log('PASS Old Fisher to all ten camp stages, mid-route reload, landing and The crossing')
  await p.evaluate(()=>{
   active=false   // stop the game first, so it cannot save over this one before the reload
   const s=freshSave()
   s.checkpoint={level:0,world:4,wave:0,hp:79,collected:[99]}
   localStorage.wukong1=JSON.stringify(s)
  })
  await p.reload()
  const near=await p.evaluate(()=>{
   startFight();const o=run.land.wild.forts[0];run.px=o.x;run.py=o.y+90
   step(.02);step(.02)
   return [!!run.fighter,!run.travel,run.foes[0]?.unit,run.hp]
  })
  assert.deepEqual(near,[true,true,'Scout',79])
  console.log('PASS walking into the first fort directly from the original quest')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
