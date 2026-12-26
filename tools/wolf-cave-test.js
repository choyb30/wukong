// The ice cave: Havoc falls, the offer, the tracks, the fight, a death, a reload, the walk home, the way back later and
// the wolf's trust. Needs the server on port 8000 and CHROME. PART=1 (the story), 2 (coming back and trust), 3 (his moves).
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const PART=process.env.PART||''
;(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--disable-gpu','--disable-accelerated-2d-canvas']})
 const open=async()=>{
  const p=await b.newPage({viewport:{width:390,height:500},serviceWorkers:'block'}),errors=[]
  await require('./fast.js')(p)
  p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error'&&/Wukong game error/.test(m.text()))errors.push(m.text())})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#game',{waitUntil:'commit',timeout:90000})
  await p.waitForFunction(()=>!!window.WolfCave&&!!window.LoadoutSheet,null,{timeout:40000,polling:300});await p.waitForTimeout(500)
  // Load the pictures first, the cave waits for them.
  await p.evaluate(()=>{WolfCave.prepare()});await p.waitForFunction(()=>WolfCave.prepare(),null,{timeout:20000,polling:200})
  await p.evaluate(()=>{
   history.replaceState(null,'','#game')
   window.fit=()=>{const n=45;db.days={};for(let i=0;i*3<n;i++)db.days[key(i+1)]={...day,log:[0,0,0,0,0],done:['a','b','c']};for(const s of WukongHabitProgression.LOADOUT_SLOTS)db.loadout={...db.loadout,[s]:4};refreshStats()}
   window.begin=cp=>{run=null;fit();db.wins=0;db.fighter=null;db.alternateStory=null;db.bridges=true;db.scenes=['rematch','rage','fall','troop','scrap'];db.checkpoint={level:0,world:4,wave:9,hp:100,power:3.3,speed:1,collected:[...Array(10).keys()].map(i=>100+i).concat(99,180,181,182),px:0,py:0,...cp};startFight();active=true;return run}
   // He only has arrow keys here, so against a rock he steps sideways for a moment.
   window.walk=(done,secs=100)=>{let i=0,at=[0,0],side=0;for(;i<60*secs&&!done();i++){let [x,y]=routeAim(run);if(i%30===0){if(run.travel&&Math.hypot(run.px-at[0],run.py-at[1])<4)side=25;at=[run.px,run.py]}if(side-->0)[x,y]=[y,-x];const m=Math.hypot(x,y)||1;keys.clear();if(x/m>.38)keys.add('ArrowRight');if(x/m<-.38)keys.add('ArrowLeft');if(y/m>.38)keys.add('ArrowDown');if(y/m<-.38)keys.add('ArrowUp');step(1/60)}keys.clear();return i/60}
   window.win=()=>{const f=WolfFight.king(run);f.hp=0;for(let i=0;i<60*12&&run&&!run.travel;i++){run.hp=stats.hp;step(1/60)}return !!run?.travel}
  })
  return [p,errors]
 }
 try{
  if(!PART||PART==='1'){
   const [p,errors]=await open()
   const out=await p.evaluate(async()=>{
    const o={},pause=ms=>new Promise(f=>setTimeout(f,ms))
    let r=begin({});step(1/60);const n=r.land.nodes[9],M=WolfCave.at
    o.shut={hole:!r.land.solid(n.x+385*Math.cos(-1.1),n.y+385*Math.sin(-1.1)),title:mission(r).title}
    // Shut before the quest: the mouth says so and keeps him out.
    r.px=M.x;r.py=M.y+60;keys.add('ArrowUp');for(let i=0;i<120;i++)step(1/60);keys.clear();o.ice=[!!r.den,r.message]
    r.px=n.x;r.py=n.y+100;engage(r,n,false);r.foes[0].hp=0;for(let i=0;i<60*14&&run&&!run.travel;i++){run.hp=stats.hp;step(1/60)}
    o.offer=[panel.querySelector('h2')?.textContent,db.wins,db.checkpoint?.collected.includes(190),run?.wave]
    // Closing the game on the card loses nothing.
    const cp=JSON.parse(JSON.stringify(db.checkpoint));panel.innerHTML="";r=begin(cp);step(1/60);o.reload=[mission(r).title,mission(r).label,r.land.nodes[9].pack.length]
    r.px=n.x+20;r.py=n.y+110;o.secs=Math.round(walk(()=>run.den||run.roam));o.in=[!!run.den,Math.round(run.px-M.x),Math.round(run.py-M.y)]
    if(!run.den){await pause(400);walk(()=>run.den,5)}
    o.toWolf=Math.round(walk(()=>!run.travel,30));o.foe=run.foes[0]?.name||run.roam?.pack.name;o.max=run.foes[0].max;o.hitsNeeded=run.foes[0].max/plainHit(run)
    // He dies, tries again at once, then wakes at a shrine outside.
    run.roam.pack.pillars[0].state=3;run.foes[0].hp=100;run.hp=0;showDefeatCard(run);o.card=[...panel.querySelectorAll('button')].map(b=>b.textContent.trim())
    active=false;return o})
   console.log(JSON.stringify(out,null,1));console.log(errors.join('\n'))
   const two=await p.evaluate(()=>{active=true;const o={},M=WolfCave.at
    riseAtShrine(run);active=true;let r=run;o.rise=[!!r.den,!!r.travel,r.land.solid(r.px,r.py),r.message,Math.round(Math.hypot(r.px-M.x,r.py-M.y))]
    r.px=M.x;r.py=M.y+90;walk(()=>run.den,10);walk(()=>!run.travel,30);r=run
    o.fresh=[r.foes.length,r.foes[0].hp===r.foes[0].max,r.roam.pack.pillars.every(p=>!p.state)]
    // Break off the fight: back in the tunnel, the wolf waits.
    retreatFight();for(let i=0;i<30;i++)step(1/60);o.left=[!!run.travel,!!run.den,run.land.solid(run.px,run.py)]
    walk(()=>!run.travel,30);o.won=win();o.scene=!!StoryScenes.busy
    StoryScenes.end();active=false;return o})
   await p.waitForFunction(()=>!StoryScenes.busy&&panel.innerHTML,null,{timeout:20000,polling:200})
   two.after=await p.evaluate(()=>[run.collected.includes(191),db.wolf,panel.querySelector('h2')?.textContent,db.wins])
   console.log(JSON.stringify(two,null,1))
   const three=await p.evaluate(()=>{const o={};active=true;const saved=JSON.parse(JSON.stringify(db.checkpoint));o.saved=[Math.round(saved.px-WolfCave.at.x),Math.round(saved.py-WolfCave.at.y)]
    WolfCave.stay();const r=run;o.pal=!!WolfCave.pal;o.out=Math.round(walk(()=>!run.den,30));o.label=mission(r).label;r.roamers=[]
    o.home=Math.round(walk(()=>{r.roamers=[];if(!r.travel){r.foes.forEach(f=>f.hp=0)}return r.collected.includes(192)},240));o.got=r.collected.includes(192);o.at=[Math.round(r.px-mission(r).point.x),Math.round(r.py-mission(r).point.y)]
    o.gap=Math.round(Math.hypot(WolfCave.pal.x-r.px,WolfCave.pal.y-r.py))
    const wins=db.wins;WolfCave.moveOn();o.next=[db.wins-wins,db.checkpoint===undefined,run===null,!!db.wolf.won];return o})
   console.log(JSON.stringify(three,null,1))
   assert.deepEqual(errors,[])
   assert.equal(out.shut.hole,false);assert.equal(out.ice[0],false);assert.match(out.ice[1],/growls/)
   assert.deepEqual(out.offer,['The broken chain',0,true,9]);assert.deepEqual(out.reload,['The Frost Wolf King','Track the wolf',0])
   assert(out.in[0]&&out.secs<60,'the track');assert.equal(out.foe,'Frost Wolf King');assert(out.hitsNeeded>=33)
   assert(!two.rise[0]&&two.rise[1]&&!two.rise[2]);assert.deepEqual(two.fresh,[1,true,true]);assert.deepEqual(two.left,[true,true,false])
   assert(two.won&&two.after[0]&&two.after[1].won);assert.equal(two.after[2],'He walks with you now');assert.equal(two.after[3],0)
   assert(three.got&&three.pal);assert.deepEqual(three.next,[1,true,true,true])
   console.log('PASS the story: offer, tracks, cave, death, retreat, victory, the walk home, the next map');await p.close()
  }
  if(!PART||PART==='2'){
   const [p,errors]=await open()
   const out=await p.evaluate(()=>{
    const o={}
    run=null;db.wins=1;fit();db.wolf=undefined;const later={level:1,world:4,wave:2,hp:77,power:1.5,speed:1,collected:[1],px:5,py:6};db.checkpoint=later;const before=JSON.stringify(db.checkpoint)
    menu();o.button=/Return to the mountain/.test(panel.innerHTML);WolfCave.goBack();active=true;let r=run
    o.back=[r.land.id,mission(r).label,r.travel&&r.land.solid(r.px,r.py),r.land.nodes.reduce((n,q)=>n+q.pack.length,0)]
    o.secs=Math.round(walk(()=>run.den,100));o.den=!!run.den;walk(()=>!run.travel,30);o.won=win();o.wolf=db.wolf?.won;window.before=before;StoryScenes.end();active=false;return o})
   await p.waitForFunction(()=>!StoryScenes.busy&&panel.innerHTML,null,{timeout:20000,polling:200})
   Object.assign(out,await p.evaluate(()=>{
    const o={card:panel.textContent};let r;const before=window.before;panel.innerHTML='';active=true
    o.safe=JSON.stringify(db.checkpoint)===before
    exitMountainReplay();o.out=[run,mountainReplay,freeMode,db.wins,JSON.stringify(db.checkpoint)===before]
    // Trust: full days since the fight, never down.
    const from=key(12),days=n=>{db.days={};for(let i=0;i<n;i++)db.days[key(i)]={...day,done:['a','b'],full:2}};db.wolf={won:true,from,trust:0,step:1};o.trust=[]
    for(const n of [0,2,3,0,10]){days(n);WolfCave.goBack();active=true;r=run;for(let i=0;i<30;i++)step(1/60);o.trust.push([db.wolf.trust,db.wolf.step,WolfCave.pal.sheet])
     if(n&&!o.help?.[n]){r.land.wild&&(r.roamers=[]);const f=foesFor();engageRoam(r,f);r.foes.forEach(x=>{x.hp=x.max=1e6});let froze=0,hurt=0;for(let i=0;i<60*9;i++){run.hp=stats.hp;step(1/60);froze=Math.max(froze,...r.foes.map(x=>x.stunned||0))}hurt=r.foes.reduce((s,x)=>s+x.max-x.hp,0);(o.help??={})[n]=[froze>1.5,hurt>0]}
     exitMountainReplay()}
    function foesFor(){return {name:'Test',foes:roamFoes(1,24),arenaX:r.px,arenaY:r.py,arenaR:300}}
    // Rematch at the village.
    WolfCave.goBack();active=true;r=run;const v=mission(r).point;r.px=v.x;r.py=v.y+20;for(let i=0;i<5;i++){r.roamers=[];step(1/60)}o.ask=$('attack').textContent;missionAction(r);for(let i=0;i<120&&run.travel;i++)step(1/60)
    o.rematch=[!!run.den,run.foes[0]?.name||run.roam?.pack.name];if(run.travel)return {ask:o.ask,rematch:o.rematch,msg:run.message,at:[run.px-v.x,run.py-v.y],again:run.again,wolf:run.wolf,ok:WolfCave.prepare(),near:run.nearNpc?.name,act:run.action};o.rewon=win();o.stillHere=[!!run,!!run?.travel,panel.innerHTML===''];o.backHome=!run.den&&Math.abs(run.px-v.x)<5
    active=false;return o}))
   console.log(JSON.stringify(out,null,1));assert.deepEqual(errors,[])
   assert(out.button&&out.den&&out.won&&out.wolf&&out.safe);assert.deepEqual(out.out,[null,null,false,1,true])
   assert.deepEqual(out.trust,[[0,1,'wolfKing'],[2,1,'wolfKing'],[3,2,'wolfKing'],[3,2,'wolfKing'],[10,3,'wolfFree']])
   assert.deepEqual(out.help,{2:[false,false],3:[true,false],10:[true,true]});assert(/Rematch/.test(out.ask)&&out.rematch[0]&&out.rewon&&out.stillHere[1]&&out.backHome)
   console.log('PASS coming back later, the story save untouched, trust, his help, the rematch');await p.close()
  }
  if(!PART||PART==='3'){
   // A simple player: walks up, taps, dodges when a blow is near. All three phases must run and end.
   const [p,errors]=await open()
   const out=[]
   for(const n of [0,1]){out.push(await p.evaluate(n=>{const o=[]
    db.scenes=['wolf','bow'];{
     begin({collected:[...Array(10).keys()].map(i=>100+i).concat(99,180,181,182,190),power:3.3});const r=run,M=WolfCave.at;r.px=M.x;r.py=M.y+60;walk(()=>run.den,10);walk(()=>!run.travel,30)
     const f=r.foes[0],g=WolfFight.mind(f,r),seen={},hits=[0,0,0];let t=0,taken=0,dazed=0,dark=0,last=r.hp,pk=0
     for(;t<60*240&&f.hp>0&&run&&!run.travel;t++){
      const a=Math.atan2(f.y-r.y,f.x-r.x),d=Math.hypot(f.x-r.x,f.y-r.y);keys.clear()
      if(d>46&&g.alpha>.5){if(Math.cos(a)>.38)keys.add('ArrowRight');if(Math.cos(a)<-.38)keys.add('ArrowLeft');if(Math.sin(a)>.38)keys.add('ArrowDown');if(Math.sin(a)<-.38)keys.add('ArrowUp')}else if(t%16===0)triggerBasicTap(r)
      if(g.soon&&n&&t%7===0)dodgeNow(Math.cos(a+1.6),Math.sin(a+1.6))
      step(1/60);if(!run)break;if(r.hp<last){taken+=last-r.hp;hits[g.stage]++}r.hp=last=stats.hp;if(g.label)seen[g.label.label||g.label]=1;if(g.open)dazed++;dark=Math.max(dark,g.dark);pk=Math.max(pk,r.foes.length)
     }
     keys.clear();o.push({secs:Math.round(t/60),stage:g.stage,seen:Object.keys(seen),hits,lives:+(taken/stats.hp).toFixed(1),dazed:+(dazed/60).toFixed(1),dark,pack:pk,done:f.hp<=0})
    }active=false;return o[0]},n));await p.waitForFunction(()=>panel.innerHTML,null,{timeout:20000,polling:200});await p.evaluate(()=>{panel.innerHTML=''})}
   console.log(JSON.stringify(out,null,1));assert.deepEqual(errors,[])
   for(const o of out)assert(o.done&&o.stage===2&&o.dark>.9&&o.pack===3)
   const all=new Set(out.flatMap(o=>o.seen));for(const m of ['Bite','Leap','Moon Howl','Black Hunt'])assert(all.has(m),m)
   console.log('PASS the fight: three phases, the pack, the dark')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
