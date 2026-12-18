// Play the two optional puzzles in a disposable save, then resume it twice.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({serviceWorkers:'block'}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  console.log(await p.evaluate(()=>{
   startFight();active=false
   const r=run,m=r.land,w=m.wild
   function check(ok,msg){if(!ok)throw Error(msg)}
   const props=w.features.filter(o=>o.south)
   const rad=o=>o.size*((typeof o.kind==='string'?propSolid:solidSize)[o.kind]||0)
   const base=o=>({x:o.x,y:o.y-.08*o.size})
   check(w.south.zones.length===5&&w.south.hares.length===3,'missing scenes')
   for(const o of props.filter(rad)){
    const a=base(o)
    check(m.solid(a.x,a.y),'missing collision '+o.kind+' '+o.x)
    for(const v of w.features)if(v!==o&&rad(v))
     check(dist(a,base(v))>=rad(v)+rad(o),'solid overlap '+o.kind+' '+v.kind)
    for(const {pts} of w.bankRoutes)for(let i=1;i<pts.length;i++){
     const v=pts[i-1],dx=pts[i].x-v.x,dy=pts[i].y-v.y
     const t=Math.min(1,Math.max(0,((a.x-v.x)*dx+(a.y-v.y)*dy)/(dx*dx+dy*dy||1)))
     check(Math.hypot(a.x-v.x-t*dx,a.y-v.y-t*dy)>=rad(o)+30,'path margin '+o.kind)
    }
   }
   // Test walking with the normal movement/slide code. Patrols have their own test.
   r.roamers=[];r.collected=[99,100,110];m.nodes[0].pack=[]
   function place(o){
    check(!m.solid(o.x,o.y),'blocked interaction '+JSON.stringify(o))
    r.px=o.x;r.py=o.y;explore(r,.02,0,0)
   }
   function walk(o){
    for(let j=0;j<180;j++){
     let dx=o.x-r.px,dy=o.y-r.py
     if(Math.hypot(dx,dy)<4)return
     explore(r,.02,dx,dy)
     check(!m.solid(r.px,r.py),'blocked step')
    }
    throw Error('stuck at '+r.px+' '+r.py+' going to '+JSON.stringify(o))
   }
   place(m.shrines[0]);check(has(10),'shrine')
   place(w.stone);r.time+=5
   walk(w.marks[w.order[1]]);check(!r.puzzle.steps.length&&!has(46),'incorrect pattern accepted')
   walk(w.stone);r.time+=5
   for(const i of w.order)walk(w.marks[i])
   walk(w.stone);check(has(46)&&has(32),'birthplace stone')
   const hall=w.secrets.find(o=>o.id===31)
   place(w.village);walk(hall);check(!has(31),'early unlock')
   w.lost.forEach(place)
   place(w.village);walk(hall);check(has(31),'storehouse')
   const before=r.power;walk(w.village);walk(hall);check(r.power===before,'repeat reward')
   const cliff=props.find(o=>o.kind==='env_cliffedge')
   r.px=cliff.x;r.py=cliff.y-cliff.size*.43
   check(m.solid(r.px,r.py),'cliff is passable')
   db.satchel.copper=37;saveQuest(r)
   check(db.checkpoint.world===4&&db.version===2,'schema')
   return 'PASS '+props.length+' props, shrine, stone sequence, five peaches and storehouse'
  }))
  for(let i=0;i<2;i++){
   await p.reload()
   const delta=await p.evaluate(()=>{
    const cp=JSON.parse(localStorage.wukong1).checkpoint
    startFight();active=false
    if(!has(31)||!has(32)||!has(46)||run.land.solid(run.px,run.py)||
       run.power!==cp.power||run.hp!==cp.hp||db.satchel.copper!==37)throw Error('checkpoint restore')
    saveQuest(run)
    return Math.hypot(run.px-cp.px,run.py-cp.py)
   })
   assert(i===0?delta>0&&delta<=240:delta===0,'unexpected displacement '+delta)
   console.log('PASS checkpoint '+(i+1)+' displacement '+delta)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
