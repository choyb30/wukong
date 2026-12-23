// Quest 9, "The road north": the way in, sneaking, takedowns, pebbles, the bell (won, lost, killed), both cages, the exit, a reload and old saves.
// Needs the server on port 8000 and CHROME. PART=1 is the rules, PART=2 plays it through; both run without it.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--disable-gpu','--disable-accelerated-2d-canvas']})
 try{
  const p=await b.newPage({viewport:{width:390,height:500},serviceWorkers:'block'}),errors=[],part=process.env.PART
  p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error'&&/Wukong game error/.test(m.text()))errors.push(m.text())})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#game',{waitUntil:'commit',timeout:90000})
  await p.waitForFunction(()=>!!window.NorthRoad&&typeof startFight==='function',null,{timeout:40000,polling:300});await p.waitForTimeout(500)
  await p.evaluate(()=>{
   history.replaceState(null,'','#game')
   window.begin=(extra=[],more={})=>{run=null;db.wins=0;db.fighter=null;db.alternateStory=null;db.bridges=true;db.checkpoint={level:0,world:4,wave:8,hp:100,power:2,speed:1,collected:[...Array(8).keys()].map(i=>100+i).concat(99,108,extra),px:0,py:0,...more};startFight();active=false;NorthRoad.setup(run.land);NorthRoad.tick(run,0);window.O=NorthRoad.at;return run}
   window.at=(u,v)=>{run.px=O.x+u;run.py=O.y+v;NorthRoad.crew(run).grace=0}
   window.tickFor=s=>{for(let i=0;i<s*60&&run.travel;i++){active=true;step(1/60)}active=false}
   window.has9=i=>run.collected.includes(i)
   // Moves with the arrow keys towards a point (from the post's corner), as a player would.
   window.steer=(x,y)=>{const m=Math.hypot(x,y)||1;keys.clear();if(x/m>.38)keys.add('ArrowRight');if(x/m<-.38)keys.add('ArrowLeft');if(y/m>.38)keys.add('ArrowDown');if(y/m<-.38)keys.add('ArrowUp')}
   window.freeze=()=>{for(const g of NorthRoad.crew(run).guards)Object.assign(g,{x:-900,y:-900,seen:0,wait:1e9})}
  })
  if(part!=='2'){
   const out=await p.evaluate(()=>{
    const log={},N=NorthRoad
    begin();const r=run
    // The only way in or out before the cages are open is the west gate.
    const S=8,seen=new Set(),q=[[60,Math.round(N.WEST+16)]],free=(u,v)=>!N.solid(O.x+u,O.y+v);let leaks=[]
    while(q.length){const [u,v]=q.pop(),k=Math.round(u/S)+','+Math.round(v/S);if(seen.has(k))continue;seen.add(k);if(!free(u,v))continue;if(u<=-20||u>=N.W+20||v<=-20||v>=N.H+20){leaks.push([u,v]);continue}q.push([u+S,v],[u-S,v],[u,v+S],[u,v-S])}
    log.leaks=[...new Set(leaks.map(l=>l[0]<0?'west':l[0]>N.W?'east':'side'))]
    log.spots=N.HIDES.every(([u,v])=>free(u,v))&&N.PEBBLES.every(([u,v])=>free(u,v)||free(u,v+30))&&N.CAGES.every(c=>free(c.x,c.y+26))
    log.walks=N.GUARDS.every(([a,b])=>{for(let k=0;k<=1;k+=.02)if(!free(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k))return false;return true})
    // Seen in the light, not in a pine, not through a fence, not from behind.
    const g=N.crew(r).guards[0],look=(x,y,a)=>Object.assign(g,{x,y,look:a,seen:0})
    look(235,300,Math.PI/2);log.sees=[N.sees(g,235,400),N.sees(g,235,200)];look(500,310,-Math.PI/2);log.fence=N.sees(g,500,215)
    // Hiding, with a guard staring straight at the bush.
    freeze();at(...N.HIDES[0]);const w=r.post.guards[0];Object.assign(w,{x:200,y:352,look:Math.PI,seen:0,mood:'walk',wait:1e9,to:1});tickFor(1);log.hidden=[r.action,!!r.travel]
    // A knock-out from behind, then none from the front.
    begin();freeze();const a=run.post.guards[0];at(300,310);Object.assign(a,{x:335,y:310,look:0,seen:0,wait:0,to:1});NorthRoad.tick(run,1/60);log.offer=run.action;NorthRoad.act(run);log.down=has9(183)
    const c=run.post.guards[1];at(335,310);Object.assign(c,{x:300,y:310,look:0,seen:0,wait:0,to:1});NorthRoad.tick(run,1/60);log.front=run.action
    // The attack button works from behind too, not only the action button.
    begin();freeze();const s=run.post.guards[2];at(300,310);Object.assign(s,{x:335,y:310,look:0,seen:0,wait:0,to:1});tickFor(.05);active=true;attackNow();tickFor(.3);log.swing=has9(185)
    // Running up behind a guard turns him round; walking does not; far away nobody hears.
    const chase=(push,from=170)=>{begin();freeze();const g=run.post.guards[2];at(620-from,560);Object.assign(g,{x:620,y:560,look:0,seen:0,wait:1e9,to:1,mood:'walk'});let heard=false,n=0
     for(;n<200&&run.travel&&run.action!=='Knock him out'&&run.px-O.x<620-(from>200?150:0);n++){drag={a:0,b:0,x:push,y:0};active=true;step(1/60);heard||=g.mood==='heard'}drag=null;active=false;return [heard,run.action==='Knock him out',Math.round((run.px-O.x-620+from)/n*60)]}
    log.quiet=chase(30);log.running=chase(48);log.far=chase(48,300)
    begin();freeze();at(300,310);keys.add('ArrowRight');keys.add('creep');let k0=run.px;tickFor(1);const slow=run.px-k0;keys.delete('creep');k0=run.px;tickFor(.5);keys.clear();log.keys=[Math.round(slow),Math.round((run.px-k0)*2)]
    // A pebble turns the nearest guard away.
    begin();freeze();const t=run.post.guards[2];at(330,560);Object.assign(t,{x:480,y:560,look:Math.PI,seen:0,wait:1e9});NorthRoad.crew(run).grace=9;NorthRoad.tick(run,1/60);const act=run.action;NorthRoad.act(run);for(let i=0;i<60;i++)NorthRoad.tick(run,1/60);log.pebble=[act,Math.cos(t.look)>.8]
    // Seen: the bell rings. Won: the guards who came are out for good. Lost: outside the gate, nothing else changes.
    const ring=()=>{begin([187]);freeze();const g=run.post.guards[0];at(300,310);Object.assign(g,{x:360,y:310,look:Math.PI,seen:0,wait:1e9});let n=0;while(run.travel&&n++<240){active=true;step(1/60)}active=false;return n/60}
    log.ring=+ring().toFixed(2);log.pack=[run.foes.length,run.foes.filter(f=>f.skin==='Watchman').length,run.wave]
    for(const f of run.foes)f.hp=0;for(let i=0;i<60*12&&!run.travel;i++){run.hp=stats.hp;active=true;step(1/60)}
    log.won=[!!run.travel,run.collected.filter(i=>NorthRoad.DOWN.includes(i)).length,run.wave,run.land.solid(run.px,run.py),has9(187)]
    ring();const before=run.collected.length;roamDone(run,false);log.lost=[Math.round(run.px-O.x),run.wave,run.collected.length===before,run.land.solid(run.px,run.py)]
    ring();run.hp=0;riseAtShrine(run);active=false;log.dead=[Math.round(run.px-O.x),Math.round(run.py-O.y),run.wave,run.hp>0,has9(187)]
    // Nothing solid at the shrine, and the wind leads from there to the first cage.
    log.shrineFree=!run.land.solid(run.px,run.py)
    // Old saves: half-done old quest, a save inside the new walls, and a save already past it.
    begin([86,87],{px:0,py:0});log.old=[mission(run).label,run.wave];begin([86],{px:O.x+500,py:O.y+262});tickFor(.2);log.inWall=run.land.solid(run.px,run.py)
    begin([86,87,88],{wave:9,collected:[...Array(9).keys()].map(i=>100+i).concat(99,86,87,88)});log.past=[run.wave,mission(run).label,NorthRoad.on(run),NorthRoad.solid(O.x+N.W,O.y+N.EAST)]
    return log
   })
   console.log(JSON.stringify(out,null,1))
   assert.deepEqual(out.leaks,['west']);assert(out.spots,'a hiding spot, pebble or cage is blocked');assert(out.walks,'a guard walks through something')
   assert.deepEqual(out.sees,[true,false]);assert.equal(out.fence,false);assert(/^Hidden/.test(out.hidden[0])&&out.hidden[1])
   assert.equal(out.offer,'Knock him out');assert(out.down&&out.swing);assert.notEqual(out.front,'Knock him out');assert.deepEqual(out.pebble,['Toss pebble',true])
   assert.deepEqual(out.quiet.slice(0,2),[false,true]);assert.deepEqual(out.running.slice(0,2),[true,false]);assert.equal(out.far[0],false);assert(out.keys[0]<130&&out.keys[1]>170,'walk and run keys')
   assert(out.ring>.35&&out.ring<1.2);assert.deepEqual(out.pack,[3,2,9]);assert.deepEqual(out.won,[true,2,8,false,true])
   assert.deepEqual(out.lost,[-70,8,true,false]);assert(out.dead[2]===8&&out.dead[3]&&out.dead[4]&&out.shrineFree)
   assert.equal(out.old[1],8);assert.equal(out.inWall,false);assert.equal(out.past[0],9);assert.equal(out.past[2],false);assert.equal(out.past[3],false)
  }
  if(part!=='1'){
   const out=await p.evaluate(()=>{
    // From the scout to the end by the guiding wind alone, knocking guards out when the button offers it and hiding from the rest.
    const log={},go=(until,max)=>{let i=0;for(;i<60*max&&!until();i++){
      if(!run.travel){for(const f of run.foes)f.hp=0;run.hp=stats.hp;bells++;for(let k=0;k<900&&!run.travel;k++){active=true;step(1/60)}continue}
      const [x,y]=routeAim(run);steer(x,y)
      if(run.action==='Break the lock'||(run.action||'').startsWith('Breaking'))keys.clear()
      if(['Knock him out','Break the lock'].includes(run.action))missionAction(run)
      active=true;step(1/60)}
     keys.clear();active=false;return +(i/60).toFixed(1)}
    let bells=0
    begin();const s=run.land.route.scout;run.px=s.x;run.py=s.y+40
    log.toGate=go(()=>run.px>O.x+30&&run.py>O.y&&run.py<O.y+NorthRoad.H,60)
    log.first=go(()=>has9(187),60);saveQuest(run);const cp=JSON.parse(JSON.stringify(db.checkpoint))
    begin([],cp);log.reload=[has9(187),has9(188),run.wave,run.land.solid(run.px,run.py)]
    log.second=go(()=>has9(188),60);log.where=[Math.round(run.px-O.x),Math.round(run.py-O.y),routeAim(run).map(Math.round),run.action];log.gate=!NorthRoad.solid(O.x+NorthRoad.W,O.y+NorthRoad.EAST)
    log.exit=go(()=>run.wave===9,40);log.bells=bells;log.next=[run.wave,mission(run).type,mission(run).label,Math.round(Math.hypot(mission(run).point.x-run.px,mission(run).point.y-run.py)),run.land.solid(mission(run).point.x,mission(run).point.y+20)]
    return log
   })
   console.log(JSON.stringify(out))
   assert(out.toGate<59&&out.first<59&&out.second<59&&out.exit<39,'stuck on the way');assert.deepEqual(out.reload,[true,false,8,false]);assert(out.gate)
   assert.equal(out.next[0],9);assert(out.next[3]<260)
  }
  assert.deepEqual(errors,[]);console.log('PASS the road north')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
