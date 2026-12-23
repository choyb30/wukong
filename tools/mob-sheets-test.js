// Painted mob sheets and the Havoc fight. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const base=(process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash'
 async function open(hash,block){
  const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  if(block)await p.route(/art\/(mob-|havoc-)/,r=>r.abort())
  await p.goto(base+hash,{timeout:90000});await p.waitForTimeout(1000)
  return {p,errors}
 }
 const quest10=()=>{
  active=false;const n=run.land.nodes[9];run.wave=9;run.travel={};run.px=n.x;run.py=n.y+40;run.x=run.px;run.y=run.py
  engage(run,n,false);const r=run,K=r.foes.find(f=>f.featured),seen={}
  r.foes=[K];active=true
  for(let i=0;i<60*40&&run===r&&!r.travel;i++){
   r.hp=stats.hp;if(i===600)K.hp=K.max*.45
   if(i%300===0){r.x=n.x+[40,-120,150][i/300%3];r.y=n.y+60}
   step(1/60);if(i%6===0)paint();seen[K.hv?.state]=1;if(K.hv?.shot.on)seen.gale=1
   if(r.foes.length>1)r.foes=[K]
  }
  // He falls for about three seconds before the battle ends.
  K.hp=0;for(let i=0;i<300&&run===r&&!r.travel;i++)step(1/60)
  active=false
  return {seen:Object.keys(seen),won:!!r.travel||!run}
 }
 async function missing(){
  const {p,errors}=await open('#quests',true)
  const out=await p.evaluate(quest10);assert(out.won&&out.seen.includes('roar'));assert.deepEqual(errors,[])
  console.log('PASS missing art falls back to the older drawings without errors')
 }
 async function sheets(){
  const {p,errors}=await open('#quests')
  await p.evaluate(()=>{for(const k in MobAnim.FILES)MobAnim.load(k)})
  await p.waitForFunction(()=>[...MobAnim.live.values()].every(s=>s.ready||s.failed),null,{timeout:20000})
  const all=await p.evaluate(()=>[...MobAnim.live].map(([k,s])=>[k,s.ready,s.frameW%1,s.frameH%1]))
  for(const [k,ready,w,h] of all)assert(ready&&!w&&!h,k)
  const area=await p.evaluate(async()=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms))
   for(const s of MobAnim.live.values())s.used-=60
   active=false
   run.travel={};const n=run.land.nodes[0];run.px=n.x;run.py=n.y;await wait(1100);MobAnim.tick(run)
   const kept=[...MobAnim.live.keys()]
   const ms=[];active=false;for(let i=0;i<40;i++){const t=performance.now();paint();ms.push(performance.now()-t)}
   return {area:MobAnim.area,kept,ms:ms.sort((a,b)=>a-b)[20]}
  })
  assert(!area.kept.includes('havoc1'),'boss art freed')
  const out=await p.evaluate(quest10)
  for(const s of ['tell','strike','rest','roar','gale'])assert(out.seen.includes(s),s)
  assert(out.won);assert.deepEqual(errors,[])
  console.log('PASS '+all.length+' sheets, quest 10 boss fight and victory, area loading',JSON.stringify(area))
 }
 try{await Promise.all([missing(),sheets()])}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
