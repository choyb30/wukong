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
 let last='',manual=false,leg=0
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
  if(q.type==='stealth'&&has(86)&&!has(88)){
   const k=r.land.route,j=has(87)?1:0
   if(j!==Math.floor(leg/4))leg=j*4
   const p=[k.safe[j],k.brush[2*j],k.brush[2*j+1],k.safe[j+1]][leg%4]
   if(Math.hypot(r.px-p.x,r.py-p.y)<8){
    const phase=(r.time*1.03+j*2.2)%(Math.PI*2)
    if(leg%4||Math.abs(phase-2.3)<.05)leg++
    explore(r,.033,0,0)
   }else explore(r,.033,p.x-r.px,p.y-r.py)
   if(r.message?.startsWith('Spotted')&&r.notice>r.time&&r.px===k.scout.x)leg=0
   continue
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
