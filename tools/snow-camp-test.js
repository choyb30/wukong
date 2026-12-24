// The final boss camp: a save south of it, three guards one by one, a death, a reload, then Havoc. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--disable-gpu','--disable-accelerated-2d-canvas']})
 try{
  const p=await b.newPage({viewport:{width:390,height:500},serviceWorkers:'block'}),errors=[]
  p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error'&&/Wukong game error/.test(m.text()))errors.push(m.text())})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#game',{waitUntil:'commit',timeout:90000})
  await p.waitForFunction(()=>!!window.SnowCamp,null,{timeout:40000,polling:300});await p.waitForTimeout(500)
  const out=await p.evaluate(()=>{
   history.replaceState(null,'','#game')
   const start=cp=>{run=null;db.fighter=null;db.alternateStory=null;db.bridges=true;db.scenes=['rematch','rage','fall','troop'];db.checkpoint={level:0,world:4,wave:9,hp:100,power:2,speed:1,collected:[...Array(10).keys()].map(i=>100+i).concat(99),px:0,py:0,...cp};startFight();active=false;return run}
   const log=[],C=SnowCamp
   let r=start({}),n=r.land.nodes[9];C.setup(r.land)
   r.px=n.x+C.SHRINE.x;r.py=n.y+C.SHRINE.y+70
   // Walk where the guiding wind points until a fight starts.
   const walk=()=>{let i=0;for(;i<60*60&&run.travel;i++){r=run;const [x,y]=routeAim(r),m=Math.hypot(x,y)||1;keys.clear();if(x/m>.38)keys.add('ArrowRight');if(x/m<-.38)keys.add('ArrowLeft');if(y/m>.38)keys.add('ArrowDown');if(y/m<-.38)keys.add('ArrowUp');step(1/60)}keys.clear();return {secs:Math.round(i/60),name:run.foes[0]?.name||run.roam?.pack.name,at:[Math.round(run.px-n.x),Math.round(run.py-n.y)],wave:run.wave}}
   const win=()=>{const f=run.foes[0];f.hp=0;for(let i=0;i<60*12&&!run.travel;i++){run.hp=stats.hp;step(1/60)}return !!run.travel}
   const shut=i=>C.solid(n.x+[-1470,-890,-310][i],n.y+6)
   log.push({shut:[0,1,2].map(shut)})
   log.push(walk())
   log.push({won:win(),got:run.collected.filter(i=>i>=180&&i<=182),shut:[0,1,2].map(shut)})
   log.push(walk())
   // Killed by the second guard: back to the nearest shrine, the first guard stays beaten.
   run.hp=0;riseAtShrine(run);active=false;r=run
   log.push({rise:r.message,at:[Math.round(r.px-n.x),Math.round(r.py-n.y)],got:r.collected.filter(i=>i>=180),wave:r.wave,hp:r.hp>0})
   log.push(walk());log.push({won:win(),got:run.collected.filter(i=>i>=180)})
   // Close the game and come back.
   saveQuest(run);const cp=JSON.parse(JSON.stringify(db.checkpoint));r=start(cp);n=r.land.nodes[9]
   log.push({reload:r.collected.filter(i=>i>=180),at:[Math.round(r.px-n.x),Math.round(r.py-n.y)]})
   log.push(walk());log.push({won:win(),got:run.collected.filter(i=>i>=180),shut:[0,1,2].map(shut)})
   const havoc=walk();havoc.foes=run.foes.length;log.push(havoc)
   // An old save: seven enemies recorded, and Wukong deep in the circle.
   r=start({px:n.x+20,py:n.y-40,survivors:[900,0,500,500,500,500,500],summoned:true});for(let i=0;i<30;i++)step(1/60)
   log.push({old:[Math.round(run.px-n.x),Math.round(run.py-n.y)],camp:run.land.nodes[9].pack.length,free:!run.land.solid(run.px,run.py)})
   return log
  })
  out.forEach(o=>console.log(JSON.stringify(o)))
  assert.deepEqual(errors,[])
  const f=out.filter(o=>o.secs!==undefined)
  assert.deepEqual(out[0].shut,[true,true,true]);assert.deepEqual(out[2].shut,[false,true,true])
  assert.deepEqual(f.map(o=>o.name),['The Iron Yak','The Snow Leopard','The Snow Leopard','The Cage Keeper',f[4].name])
  assert.equal(f[4].foes,1);assert(f.every(o=>o.wave===10&&o.secs<59),'stuck on the way')
  assert(out[4].at[0]===-1725&&out[4].at[1]>380&&out[4].hp);assert.deepEqual(out[4].got,[180])
  assert.deepEqual(out[7].reload,[180,181]);assert.deepEqual(out[9].got,[180,181,182])
  assert(await p.evaluate(()=>{const n=run.land.nodes[9];for(let a=-2.4;a<2.4;a+=.02)if(![373,379,385,391,397].some(d=>run.land.solid(n.x+Math.cos(a)*d,n.y+Math.sin(a)*d)))return false;return true}),'a gap in the wall round Havoc')
  const last=out.at(-1);assert(last.free&&last.camp===1&&last.old[0]<-1400,'old save')
  // Long before quest 10 the camp's walls already block him, so its art must load as he comes near.
  await p.reload();await p.waitForFunction(()=>window.SnowCamp&&typeof startFight==='function',null,{polling:200})
  assert(await p.evaluate(async()=>{db.bridges=true;db.checkpoint=null;startFight();run.foes=[];run.fighter=null;run.wave=1;const n=run.land.nodes[9];run.px=n.x-1880;run.py=n.y+700;SnowCamp.tick(run);for(let i=0;i<50&&!SnowCamp.kit.ready();i++)await new Promise(f=>setTimeout(f,100));return SnowCamp.kit.ready()}),'the camp is invisible before quest 10')
  console.log('PASS the snow camp: three guards in order, death, reload, Havoc and old saves')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
