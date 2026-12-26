// Travelling between shrines on the Map: which places count as visited, the tap, the flight, the save, old saves.
// Needs the server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:process.env.SHOTS?2:1}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 const E=(f,a)=>p.evaluate(f,a),shot=n=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/t_'+n+'.jpg',type:'jpeg',quality:88}):0
 await p.goto(base+'?nosplash#game')
 const begin=async()=>{await E(()=>{run=null;startFight()});await p.waitForFunction(()=>run?.travel&&!LoadingScreen.busy&&!StoryScenes.busy)}
 // A new player: only the start fire, and the first time he walks past another it opens.
 await begin();await p.waitForTimeout(400)
 let s=await E(()=>({all:ShrineTravel.list(run).map(s=>s.name),open:db.stops}));console.log(s)
 assert(s.all.length>=8);assert(s.open.length<=1)
 await E(()=>{const t=ShrineTravel.list(run).find(s=>/Hollow/.test(s.name));active=false;run.px=t.x+200;run.py=t.y+200;for(let i=0;i<20;i++)ShrineTravel.tick(run,.05);active=true})
 assert(await E(()=>db.stops.includes('the Hollow Grove Shrine')&&JSON.parse(localStorage.wukong1).stops.length>=1),'opened and saved')
 // Story save after quest 8, from before this version: the uncovered places count.
 await E(()=>{delete db.stops;db.seen=Array(30).fill(2**30-1);db.bridges=true;db.fighter=null;db.alternateStory=null;db.checkpoint={level:0,world:4,wave:8,hp:100,power:1,speed:1,collected:[99,100,101,102,103,104,105,106,107,108,80,81,82,112,10],survivors:Array(7).fill(0),px:15000,py:5300};persist()})
 await begin();await p.waitForTimeout(600)
 s=await E(()=>({open:db.stops,n:ShrineTravel.count(run),fly:Abilities.knows(6)}));console.log(s);assert(s.n>=5&&s.fly)
 // The same save with the bridges still sealed: nothing beyond the river opens.
 assert(await E(()=>{const all=db.stops;delete db.stops;db.bridges=false;ShrineTravel.count(run);const river=run.land.wild.bridge.y,names=db.stops,ok=names.length<all.length&&ShrineTravel.list(run).every(s=>!names.includes(s.name)||s.y>river);db.stops=all;db.bridges=true;return ok}),'sealed river')
 // Every stop puts him on free ground, with room to walk away, in one piece of land with the others.
 const land=await E(()=>ShrineTravel.list(run).map(s=>{const q=shrineSpot(run,s);return [s.name,run.land.solid(q.x,q.y),Math.round(Math.hypot(q.x-s.x,q.y-s.y))]}));console.log(land.join(' | '));assert(land.every(l=>!l[1]&&l[2]<200))
 // The tap on the map
 await E(()=>{toggleMap()});await p.waitForSelector('#birdAtlas:visible');await p.locator('#birdMountain').tap();await p.waitForTimeout(1200);await shot('map')
 if(await E(()=>/Zoom in/.test($('birdMountain').textContent))===false){await p.locator('#birdMountain').tap();await p.waitForTimeout(500)}
 assert.match(await p.innerText('.surveyHint'),/✦/)
 const to=await E(()=>{const b=$('birdView').getBoundingClientRect(),z=Math.min(b.width,b.height),t=ShrineTravel.list(run).find(s=>/Village/.test(s.name));return {x:b.x+(b.width-z)/2+t.x/edge*z,y:b.y+(b.height-z)/2+t.y/edge*z,at:shrineSpot(run,t)}})
 await p.touchscreen.tap(to.x,to.y);await p.waitForFunction(()=>run.flight);await p.waitForTimeout(330);await shot('up')
 assert.equal(await E(()=>run.travel.full),false)
 await p.waitForFunction(()=>run.flight?.t>1.25);await shot('down');await p.waitForFunction(()=>!run.flight)
 assert(await E(q=>Math.hypot(run.px-q.x,run.py-q.y)<2,to.at),'lands at the village');await p.waitForTimeout(300);await shot('there')
 // Not in a locked camp fight, and not to a place he has not been to
 assert(await E(()=>{const t={name:'the Nowhere Shrine',x:1,y:1};ShrineTravel.go(run,t);const no=!run.flight;run.fighter={locked:true};ShrineTravel.go(run,ShrineTravel.list(run).find(s=>ShrineTravel.open(run,s)));const locked=!run.flight;run.fighter=null;return no&&locked}))
 await p.reload();assert(await E(()=>db.stops.length>=4),'kept after a reload')
 assert.deepEqual(errors,[]);console.log('Shrine travel: ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
