// The fights of Yellow Springs: every fight can be won, only mashing loses to Ox-Head, Horse-Face and his phases, Ox-Head's phases come, defeat and retreat
// put him back on the road, a patrol on the map starts its fight, and nothing is written to the save.
// CHROME=/path/to/chrome node tools/underworld-fights-test.js   (server on port 8000)
const {chromium}=require('playwright'),fails=[],check=(ok,what)=>{console.log((ok?'ok   ':'FAIL ')+what);if(!ok)fails.push(what)}
const page=async(b,id)=>{
 const p=await(await b.newContext({viewport:{width:390,height:760},isMobile:true,hasTouch:true})).newPage();p.setDefaultTimeout(60000)
 p.on('pageerror',e=>check(false,id+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&/Wukong/.test(m.text()))check(false,id+': '+m.text().slice(0,200))})
 await p.goto('http://127.0.0.1:8000/?nosplash#underworld-'+id);await p.waitForFunction(id=>typeof run!=='undefined'&&run?.subzone==='underworld'&&Underworld.ready()&&(run.roam||id==='begin'),id)
 await p.evaluate(()=>{   // a stand-in player: goes to the nearest one and hits; dodges in time as often as `skill` says
  window.saved=localStorage.wukong1;window.realStep=step;step=()=>{};window.paintWas=paint;paint=()=>{};active=true
  window.play=(skill,most)=>{let t=0,wait=0,saw=null,phases=new Set;const r=run
   while(t<most&&r.roam&&!r.dying){t+=1/60;wait-=1/60;const f=r.foes.filter(f=>f.hp>0&&!f.gv?.safe).sort((a,b)=>dist(a,r)-dist(b,r))[0],soon=r.foes.find(f=>f.gv?.soon&&dodgeOpens(f,r))
    if(soon&&soon!==saw&&Math.random()<skill)dodgeNow((r.x-soon.x)||1,Math.random()<.5?200:-200);saw=soon;keys.clear()
    if(f){const x=f.x-r.x,y=f.y-r.y;if(Math.hypot(x,y)>62){if(Math.abs(x)>8)keys.add(x>0?'ArrowRight':'ArrowLeft');if(Math.abs(y)>8)keys.add(y>0?'ArrowDown':'ArrowUp')}else if(wait<=0&&!r.dodge){triggerBasicTap(r);wait=.3}}
    for(const f of r.foes)if((f.uw==='ox'||f.uw==='horse')&&f.gv)phases.add(f.gv.stage);realStep(1/60)}
   keys.clear();return {t:Math.round(t),won:!r.roam,lost:!!r.dying,phases:phases.size}}})
 return p
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined})
 await Promise.all([
  (async()=>{for(const id of ['guard','summoners']){const p=await page(b,id),a=await p.evaluate(()=>play(.8,150));check(a.won,id+' beaten in '+a.t+' s')
   check(await p.evaluate(id=>!!run.travel&&UnderworldFights.posts.find(o=>o.id===id).gone&&run.wave===0&&!Underworld.solid(run.px,run.py)&&localStorage.wukong1===saved,id),id+': back on the road, they are gone, nothing saved');await p.close()}})(),
  (async()=>{const p=await page(b,'ox'),a=await p.evaluate(()=>play(.9,200));check(a.won&&a.phases===3,'Ox-Head beaten in '+a.t+' s through '+a.phases+' phases');await p.close()})(),
  (async()=>{let p=await page(b,'horse'),a=await p.evaluate(()=>play(.85,170));check(a.won&&a.phases===2,'Horse-Face beaten in '+a.t+' s through '+a.phases+' phases');await p.close()
   p=await page(b,'horse');a=await p.evaluate(()=>play(0,200));check(a.lost,'only mashing loses to Horse-Face ('+a.t+' s)');await p.close()})(),
  (async()=>{const p=await page(b,'ox'),a=await p.evaluate(()=>play(0,200));check(a.lost,'only mashing loses to Ox-Head ('+a.t+' s)')
   await p.evaluate(()=>{for(let i=0;i<200;i++)realStep(1/60)});check(await p.evaluate(()=>/Fight again/.test(panel.textContent)&&/Back to the road/.test(panel.textContent)),'defeat card')
   await p.click('.defeatBtn.secondary');check(await p.evaluate(()=>!!run.roam&&run.hp===stats.hp&&run.foes.length===1&&run.foes[0].hp===run.foes[0].max&&run.foes[0].gv.stage===0),'fight again: he is whole again')
   await p.evaluate(()=>{active=true;run.hp=1;play(0,60);for(let i=0;i<200;i++)realStep(1/60)});await p.click('.defeatBtn.primary')
   check(await p.evaluate(()=>!!run.travel&&!run.roam&&run.hp>0&&!Underworld.solid(run.px,run.py)&&Math.hypot(run.px-1190*12,run.py-1452*12)>300),'back to the road, outside the ring');await p.close()})(),
  (async()=>{const p=await page(b,'begin');await p.evaluate(()=>{const o=UnderworldFights.POSTS[0];Underworld.place(run,{x:o.at[0]*12+420,y:o.at[1]*12+240});active=true;for(let i=0;i<30;i++)realStep(1/60)})
   await p.waitForFunction(()=>UnderworldMobs.ready('ghost'));const a=await p.evaluate(()=>{const o=UnderworldFights.POSTS[0];Underworld.place(run,{x:o.at[0]*12+260,y:o.at[1]*12+130});for(let i=0;i<240&&!run.roam;i++){keys.clear();keys.add('ArrowLeft');keys.add('ArrowUp');realStep(1/60)}keys.clear();return run.roam?.pack?.uw})
   check(a==='ghosts','a patrol on the road starts its fight');const back=await p.evaluate(()=>{retreatFight();for(let i=0;i<240;i++)realStep(1/60);return !!run.travel&&!run.roam});check(back,'retreat, and they leave him alone for a moment');await p.close()})()])
 await b.close();console.log(fails.length?fails.length+' FAILED':'All passed');process.exit(fails.length?1:0)})()
