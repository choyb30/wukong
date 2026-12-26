// The small events beside the long roads (road-life.js) and the path from the village to the snow.
// Needs the server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:process.env.SHOTS?2:1}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 const E=(f,a)=>p.evaluate(f,a),shot=n=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/r_'+n+'.jpg',type:'jpeg',quality:88}):0
 await p.goto(base+'?nosplash#game')
 const begin=async wave=>{
  await E(w=>{const keep=[99,100,101,102,103,104,105,106,107,108,80,81,82,112,10];db.seen=Array(30).fill(2**30-1);db.bridges=true;db.fighter=null;db.stops=[];db.satchel.copper=0;db.satchel.berries=0;db.checkpoint={level:0,world:4,wave:w,hp:100,power:1,speed:1,collected:keep,survivors:Array(7).fill(0),px:15000,py:5300};persist();run=null;startFight()},wave)
  await p.waitForFunction(()=>run?.travel&&!LoadingScreen.busy&&!StoryScenes.busy)
  // Played by hand from here: the clock only moves in go().
  await E(()=>{active=false;run.roamers=[];
   window.put=(k,dx,dy)=>{const o=RoadLife.at(k);run.px=run.x=o.x+dx;run.py=run.y=o.y+dy;run.roadLife=null}
   // Walks to a place (from the event) at a speed, until there, a fight, or the time is up.
   window.go=(k,x,y,speed,limit=20)=>{const o=RoadLife.at(k);let t=0
    for(;t<limit&&run.travel;t+=1/60){const dx=o.x+x-run.px,dy=o.y+y-run.py,d=Math.hypot(dx,dy);if(d<4)break;run.time+=1/60;run.fxTime+=1/60;const s=Math.min(d,speed/60);run.walk=1;run.heading=Math.atan2(dy,dx);slideStep(run,run.heading,s,[0,.5,1,1.5,2,2.5,3.1]);if(RoadLife.tick(run,1/60))break}
    return t}
  })
 }
 // ---- Quest 9: the lookout and the scout ----
 await begin(8)
 assert(await E(()=>Object.keys(RoadLife.ID).every(k=>{const o=RoadLife.at(k);return o&&!run.land.solid(o.road.x,o.road.y)})),'every event stands beside a road that is free')
 // Running up to the fire wakes them
 await E(()=>{put('lookout',-560,0);go('lookout',-10,60,300)});assert.equal(await E(()=>run.roam?.pack.road),'lookout');assert.equal(await E(()=>run.foes.length),2)
 await E(()=>{run.hp=5;roamDone(run,false)});assert.equal(await E(()=>!!run.travel&&!run.collected.includes(138)),true)
 // Beaten: the chest is his
 await E(()=>{put('lookout',-560,0);go('lookout',-10,60,300);fightWon(run);const o=RoadLife.at('lookout');run.px=o.x+96;run.py=o.y-30;RoadLife.tick(run,.02)})
 assert.equal(await E(()=>RoadLife.prompt(run)),'Open chest')
 // Quietly round behind them: nobody wakes. Leaves while the lookout watches the fire.
 let quiet=0;for(let i=0;i<8;i++)quiet+=await E(i=>{put('lookout',-250,-230);RoadLife.tick(run,.01);for(let k=0;k<i*45;k++){run.time+=1/60;RoadLife.tick(run,1/60)}go('lookout',60,-190,125);go('lookout',100,-80,125);const ok=!!run.travel&&RoadLife.prompt(run)==='Open chest';if(!run.travel)roamDone(run,false);return ok?1:0},i)
 console.log('quiet way to the chest',quiet+'/8');assert(quiet>=7)
 // A blow from behind
 await E(()=>{put('lookout',-90,-150);RoadLife.tick(run,.01);while(run.roadLife.guard.t<3.4||run.roadLife.guard.look<-1){run.time+=1/60;RoadLife.tick(run,1/60)}go('lookout',-105,-12,125)});assert.equal(await E(()=>RoadLife.prompt(run)),'Knock him out')
 assert(await E(()=>{RoadLife.act(run);RoadLife.tick(run,.02);return run.roadLife.guard.down===1}))
 await E(()=>{go('lookout',-60,-110,125);go('lookout',96,-80,125)});assert.equal(await E(()=>RoadLife.prompt(run)),'Open chest')
 assert.deepEqual(await E(()=>{RoadLife.act(run);return [db.satchel.copper,run.collected.includes(138)]}),[20,true]);await E(()=>paint());await shot('chest')
 // The scout: one brew, and the guards of quest 9 notice later
 const sharp=await E(()=>RoadLife.sharp(run));await E(()=>{put('scout',50,10);RoadLife.tick(run,.02)});assert.equal(await E(()=>RoadLife.prompt(run)),'Talk · Scout')
 const brews=await E(()=>{const n=brewsLeft(run);missionAction(run);return n});await p.waitForTimeout(200);await shot('scout')
 await p.getByText('Give him a brew').click();assert.deepEqual(await E(()=>[brewsLeft(run),RoadLife.sharp(run)>1,run.collected.includes(139)]),[brews-1,true,true]);assert.equal(sharp,1)
 // The wind from the village keeps to the paths
 const way=await E(()=>{active=false;const v=run.land.wild.village;run.px=v.x-180;run.py=v.y+30;const P=run.land.wild.spurs.filter(s=>/crossing|northpath/.test(s.to)).flatMap(s=>s.pts).concat(run.land.nodes.slice(1,3).flatMap((a,i,l)=>l[1]?Array.from({length:200},(_,k)=>({x:l[0].x+(l[1].x-l[0].x)*k/200,y:l[0].y+(l[1].y-l[0].y)*k/200})):[]))
  let t=0,on=0,n=0;for(;t<120;t+=1/30){const [x,y]=routeAim(run),d=Math.hypot(x,y);if(d<30&&Math.hypot(run.px-NorthRoad.at.x,run.py-NorthRoad.at.y)<800)break;slideStep(run,Math.atan2(y,x),300/30,[0,.5,1,1.5,2,2.5,3.1]);n++;if(P.some(q=>Math.hypot(q.x-run.px,q.y-run.py)<70))on++}
  return {seconds:Math.round(t),onRoad:Math.round(on/n*100)}});console.log('village to the guard post',way);assert(way.seconds<75&&way.onRoad>85)
 // Kept after a reload
 await p.reload();await E(()=>{run=null;startFight()});await p.waitForFunction(()=>run?.travel&&!LoadingScreen.busy);assert(await E(()=>run.collected.includes(138)&&run.collected.includes(139)&&!RoadLife.shown(run,'scout')),'kept')
 // ---- Before the raid: the ball, the robbers ----
 await begin(5)
 assert(!await E(()=>RoadLife.shown(run,'lookout')||RoadLife.shown(run,'scout')),'no guards before the raid')
 // A player who runs at the ball from any side, then keeps after it towards the children
 const balls=[];for(const a of [0,1.6,3.1,4.7])balls.push(await E(a=>{run.collected=run.collected.filter(i=>i!==137);put('ball',-330+Math.cos(a)*220,150+Math.sin(a)*220);RoadLife.tick(run,.01);let t=0,o=RoadLife.at('ball')
  while(t<40&&!run.collected.includes(137)){const b=run.roadLife.ball,h=Math.atan2(o.y-b.y,o.x-b.x),bx=b.x-o.x-Math.cos(h)*50,by=b.y-o.y-Math.sin(h)*50;t+=go('ball',bx,by,280,1.2)+.02;t+=go('ball',b.x-o.x,b.y-o.y,280,.6)}
  return Math.round(t)},a));console.log('ball back after',balls,'s');assert(balls.every(t=>t<30));assert(await E(()=>db.satchel.berries>=2))
 await E(()=>{run.message='';put('ball',-110,40);RoadLife.tick(run,.02);paint()});await shot('ball')
 assert.equal(await E(()=>{put('robbers',-300,60);go('robbers',-40,60,250);return run.roam?.pack.road}),'robbers');await E(()=>paint());await shot('robbers')
 await E(()=>{run.hp=60;fightWon(run)});assert.deepEqual(await E(()=>[run.collected.includes(136),db.satchel.copper]),[true,15]);await E(()=>paint());await shot('thanks')
 assert.deepEqual(errors,[]);console.log('Road life: ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
