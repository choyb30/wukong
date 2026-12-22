// Developer check in an isolated browser context. Serve the project over HTTP first.
// BASE_URL=http://127.0.0.1:8000 CHROME=/path/to/chrome node tools/trail-test.js
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({...devices['iPhone 13'],serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  const report=await p.evaluate(()=>{
   const check=(ok,name)=>{if(!ok)throw Error(name)}
   startFight();active=false
   const r=run,m=r.land,w=m.wild,life=w.life
   const fruit=life.filter(o=>o.story)
   check(m.nodes.length===10&&fruit.length===3,'camps and gifts')
   const crossings=[w.bridge,...w.fords.map(f=>f.crossing).filter(q=>w.inRiver(q.x,q.y))]
   const fish=life.filter(o=>o.kind==='fish')
   check(w.fords.some(f=>f.to==='shortcut')&&w.fords.some(f=>f.to==='net'),'both fords')
   check(fish.length===2*crossings.length,'a fish pair per crossing')
   for(const p of crossings)check(fish.filter(o=>dist(o,p)<180).length===2,'misplaced fish pair')
   for(let i=0;i<9;i++)check(life.some(o=>o.segment===i),'missing segment '+i)
   for(const o of life){
    if(o.kind==='fish'){check(w.inWater(o.x,o.y),'fish on bank');continue}
    if(o.segment===undefined)continue
    check(m.cellAt(o.x,o.y)==='verge'&&!m.solid(o.x,o.y),'siting')
    if(!o.story)continue
    check(!roamSegments.includes(o.segment),'patrol overlap')
    for(let j=0;j<=32;j++)check(!m.solid(o.tx+(o.x-o.tx)*j/32,o.ty+(o.y-o.ty)*j/32),'blocked detour')
   }
   for(const kind of ['birds','fish']){
    const o=life.find(o=>o.kind===kind)
    r.px=o.tx??w.bridge.x;r.py=o.ty??w.bridge.y
    trailLifeTick(r);check(o.start===r.time,'no reaction')
    r.time+=.5;paint()
    r.px=m.origin.x;r.py=m.origin.y;trailLifeTick(r);check(o.start==null,'no reset')
   }
   r.collected.push(10,45,60,64)
   saveQuest(r)
   const keys=Object.keys(db.checkpoint).sort().join(),power=r.power
   for(const [i,o] of fruit.entries()){
    r.px=o.x;r.py=o.y;r.travel.auto=true;r.hp=stats.hp-25
    trailLifeTick(r)
    check(r.travel.auto&&!r.collected.includes(o.story.id),'auto collection')
    r.travel.auto=false;r.hp=stats.hp
    explore(r,.016,0,0)
    check(!r.collected.includes(o.story.id)&&r.message===o.story.line,'full health')
    r.hp=stats.hp-(i===2?4:25)
    explore(r,.016,0,0);explore(r,.016,0,0)
    check(r.hp===stats.hp-(i===2?0:13)&&r.collected.filter(k=>k===o.story.id).length===1,'heal once and cap')
    check(r.wave===0&&r.power===power&&r.travel,'progress changed')
   }
   check(keys===Object.keys(db.checkpoint).sort().join(),'save shape')
   const saved=JSON.parse(localStorage.wukong1)
   check(saved.version===2&&saved.checkpoint.world===4,'save version')
   check(r.roamers.filter(p=>!p.name).length===3&&r.roamers.filter(p=>p.name&&p.foes.length===4).length===3,'missing packs')
   const pack=r.roamers[0]
   r.px=pack.foes[0].x;r.py=pack.foes[0].y
   explore(r,.016,0,0);check(r.roam&&r.wave===1,'roam entry')
   roamDone(r,false);check(r.travel&&r.wave===0,'roam return')
   for(let n=1;n<10;n++)check(!mapBuild(n).wild,'other map changed')
   return {sites:life.length,ids:saved.checkpoint.collected}
  })
  console.log('Trail checks passed',report)
  await p.reload()
  const restored=await p.evaluate(()=>{
   startFight();active=false
   const old=run.hp,o=run.land.wild.life.find(o=>o.story)
   run.px=o.x;run.py=o.y;trailLifeTick(run)
   return {ids:run.collected,change:run.hp-old}
  })
  assert.deepEqual(restored,{ids:[99,10,45,60,64,70,71,72],change:0})
  assert.deepEqual(errors,[])
  console.log('Reload preserved quest IDs and prevented repeat healing')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
