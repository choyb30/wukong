// Unflagged world-4 saves retain the original quest route.
// Exercise both new Story checkpoints in isolated browser storage.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({serviceWorkers:'block'})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  await p.evaluate(()=>{
   db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();attackNow();acceptStory();active=false
   engage(run,goal(run),true);run.foes=[];run.hp=50;waveDone(run)
  })
  for(const expected of ['Reassure','Lift branch']){
   await p.reload()
   const result=await p.evaluate(()=>{
    startFight();active=false
    const r=run
    r.travel.auto=true
    for(let i=0;i<800&&r.travel.auto;i++)explore(r,.033,0,0)
    if(r.action||!inReach(r,mission(r).point,236))throw Error('missing search stop '+r.px+','+r.py)
    r.travel.auto=true
    for(let i=0;i<100&&r.travel.auto;i++)explore(r,.033,0,0)
    const action=r.action,remaining=goal(r).pack.length
    missionAction(r)
    return [action,remaining]
   })
   assert.deepEqual(result,[expected,0])
  }
  await p.reload()
  const result=await p.evaluate(()=>{
   startFight();active=false
   return [run.wave,run.hp,mission(run).label,rescueChild(run),run.hp]
  })
  assert.deepEqual(result,[1,75,'Find Old Fisher',false,75])
  console.log('PASS rescue reloads, one peach, Quest 2 handoff')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
