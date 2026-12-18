// Unflagged world-4 saves retain the original quest route.
// Run against a local server with Playwright. Use isolated storage for story checks.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({serviceWorkers:'block'})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  const checks=await p.evaluate(()=>{
   db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false
   const r=run,k=r.land.route
   r.wave=8;r.collected.push(108,86,45)
   const reach=p=>{r.px=p.x;r.py=p.y}
   const check=(ok,name)=>{if(!ok)throw Error(name)}
   check(k.brush.length===5,'five hiding spots')
   reach(k.pebbleSpot)
   missionTick(r,.02)
   check(r.action==='Toss pebble'&&missionAction(r),'pebble action')
   check(r.sentryDistract===r.time+4.5,'pebble duration')
   for(let j=0;j<100;j++){
    const t=2*Math.PI*j/(100*1.03)
    check(!inSight(r,sentry(k,0,t,t+4.5)),'guard turned toward the thrower')
   }
   const until=r.sentryDistract
   check(sentry(k,0,until,until).facing===sentry(k,0,until).facing,'patrol resumes')
   r.sentryDistract=0
   for(const point of k.brush){
    reach(point)
    check(!r.land.solid(point.x,point.y),'blocked cover')
    let swept=false
    for(let j=0;j<320;j++){
     r.time=j*.02
     for(let i=0;i<2;i++){
      const g=sentry(k,i,r.time)
      check(!r.land.solid(g.x,g.y),'blocked route')
      if(inSight(r,g))swept=true
     }
     missionTick(r,.02)
     check(coverAt(r)===point,'lost cover')
    }
    check(swept,'unreachable by guard '+JSON.stringify(point))
   }
   for(const i of [0,1]){
    if(i)r.collected.push(87)
    const g=sentry(k,i,r.time)
    reach({x:g.x+60*Math.cos(g.facing),y:g.y+60*Math.sin(g.facing)})
    missionTick(r,.02)
    check(r.px===k.scout.x&&r.py===k.scout.y&&!has(87)&&!has(88),'restart '+i)
   }
   return r.collected
  })
  assert.deepEqual(checks,[99,108,86,45])
  await p.reload()
  assert.equal(await p.evaluate(()=>{startFight();active=false;return mission(run).label}),'Slip past sentry 1/2')
  console.log('PASS pebble distraction, five cover patches, both patrols, full restart and reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
