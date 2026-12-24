// Footsteps: the ground under his feet is read right, steps come faster when he runs, the sounds load and play,
// and the switch in Settings works. Needs the server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#game');await p.waitForFunction(()=>!!window.Footsteps&&!!window.NorthRoad&&typeof startFight==='function',null,{timeout:60000})
 await p.waitForTimeout(1000)
 const g=await p.evaluate(()=>{
  db.bridges=true;db.fighter=null;db.scenes=['empty','rematch','rage','fall','troop'];db.checkpoint={level:0,world:4,wave:3,hp:100,power:1,speed:1,collected:[100,101,102,103,99],px:0,py:0};startFight();active=false
  const w=run.land.wild,at=(x,y)=>{run.px=x;run.py=y-10;return Footsteps.ground(run)},main=w.bankRoutes[0].pts,warm=main.filter(q=>run.land.biomeOf(q.x,q.y).path==='dirt'),q=warm[Math.floor(warm.length/2)]
  const count={};for(const m of main){const k=at(m.x,m.y);count[k]=(count[k]||0)+1}
  const S=MountainLedge.list.flatMap(l=>l.stairs)[0],hall=run.hall
  const out={bridge:at(w.bridge.x,w.bridge.y),other:w.footbridges.map(f=>at(f.x,f.y)),road:at(q.x,q.y),snowRoad:at(18600,6000),stairs:at(S.x,S.y),village:at(w.village.x,w.village.y),main:count}
  let grass=0,n=0;for(let x=11000;x<16000;x+=130)for(let y=19000;y<23000;y+=130){n++;if(at(x,y)==='grass')grass++}
  out.meadow=grass/n;run.hall={};out.cave=Footsteps.ground(run);run.hall=hall;return out})
 console.log(JSON.stringify(g))
 assert.equal(g.bridge,'wood');assert(g.other.every(k=>k==='wood'));assert.equal(g.road,'dirt');assert.equal(g.snowRoad,'snow');assert.equal(g.stairs,'stone');assert.equal(g.village,'dirt');assert.equal(g.cave,'stone');assert(g.meadow>.7)
 await p.keyboard.press('x');await p.waitForFunction(()=>Footsteps.state.ready,null,{timeout:20000})
 const s=await p.evaluate(()=>Footsteps.state.starts.map((t,i)=>+(t-i*.4).toFixed(3)))
 console.log('every step begins',Math.min(...s),'to',Math.max(...s),'s into its slot');assert(s.length===50&&Math.max(...s)<.14&&Math.min(...s)>.03)
 const r=await p.evaluate(()=>{
  const played=[],start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(a.length===3)played.push(a[1]);return start.apply(this,a)}
  const go=push=>{const m=run.land.wild.bankRoutes[0].pts,k=Math.floor(m.length*.35);run.px=m[k].x;run.py=m[k].y;run.roamers=[];drag={a:0,b:0,x:-push,y:push*.12};active=true;const n=Footsteps.state.count,a=played.length
   for(let i=0;i<120;i++){run.fighter=null;run.roamers=[];step(1/60);Footsteps.tick(run)}
   drag=null;active=false;return {steps:Footsteps.state.count-n,sounds:played.length-a,pace:Footsteps.state.latest?.pace}}
  const walk=go(16),fast=go(36);Footsteps.set(false);const off=go(36);Footsteps.set(true);return {walk,fast,off}})
 console.log('in 2 seconds',JSON.stringify(r))
 assert(r.walk.pace==='walk'&&r.fast.pace==='run'&&r.fast.steps>r.walk.steps&&r.walk.steps>=4&&r.fast.steps<=12);assert(r.fast.sounds===r.fast.steps&&r.off.sounds===0)
 assert.deepEqual(errors,[]);await b.close();console.log('All passed')
})().catch(e=>{console.error(e);process.exit(1)})
