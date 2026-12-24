// Simulate player input with fixed time steps. No forced wins, grants or teleporting.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({serviceWorkers:'block'})
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
 const result=await p.evaluate(
(()=>{
 startMountainReplay()
 const r=run,log=[],offers=[]
 let last='',manual=false
 for(let i=0;i<24000&&run;i++){
  const q=mission(r)
  const name=q?.label||(r.roam?'roam':'fight')
  if(name!==last){log.push([i,r.wave,name]);last=name;paint();manual=false}
  if(r.blessing){upgrade(0);continue}
  if(r.hall){
   if(r.travel&&!hallNearby(r))r.hall.auto=true;else if(!r.travel||!r.hall.auto)attackNow()
   if(!active)startFight()
   if(r.hall)step(.033)
   continue
  }
  if(!r.travel){attackNow();step(.033);continue}
  if(r.action?.startsWith('Talk · ')){attackNow();offers.push(r.wave);acceptStory();continue}
  if(r.action==='Reassure'||r.action==='Lift branch'){
   attackNow();if(!active)startFight();continue
  }
  if(r.action?.startsWith('Gather ')){attackNow();continue}
  if(r.action==='Build raft'){attackNow();if(!active)startFight();continue}
  if(r.action==='Enter stone hall'){attackNow();continue}
  if(r.action==='Strike dummy'){attackNow();if(!active)startFight();continue}
  if(r.action==='Wait until third watch'){attackNow();continue}
  if(r.action==='Knock three times'){attackNow();[1,0,2].forEach(gateChoice);if(!active)startFight();continue}
  if(!active&&panel.innerText.includes('COMPLETE')){startFight();continue}
  if(r.trial){
   let target=q.point.x+(r.trial.count%2?-88:88)
   explore(r,.033,Math.abs(target-r.px)>8?target-r.px:0,0);continue
  }
  if(q.type==='stealth'&&has(86)){
   // Along the guiding wind; the guards are sent home, north-road-test.js covers them.
   for(const g of NorthRoad.crew(r).guards)Object.assign(g,{x:-900,y:-900,wait:1e9})
   if(r.action==='Break the lock')missionAction(r)
   const d=(r.action||'').startsWith('Break')?[0,0]:routeAim(r)
   explore(r,.033,...d);continue
  }
  if(q.type==='cave'&&dist({x:r.px,y:r.py},r.land.wild.falls)<280)manual=true
  if(manual){r.travel.auto=false;explore(r,.033,q.point.x-r.px,q.point.y-r.py);continue}
  r.travel.auto=true
  step(.033)
 }
 active=false
 return {log:log.slice(-30),offers,position:[r.px,r.py],action:r.action,panel:panel.innerText.slice(0,60),activeRun:!!run}
})
 )
 console.log(result)
 assert.deepEqual(result.offers,[0,1,2,3,4,5,6,7,8,9])
 assert.equal(result.activeRun,false)
 assert.match(result.panel,/Troop rescued/)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
