// Guiding wind: walks Wukong at walking speed along each gust, tapping again when it runs out, and checks that every
// quest on Map 1 can be found that way from the last one and from odd corners. Also: the button never walks him.
// Needs the server on port 8000 (or BASE_URL) and CHROME. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('assert'),fast=require('./fast.js')
const base=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME}),errors=[]
 async function start(save,build=true){
  const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:process.env.SHOTS?2:1,serviceWorkers:'block'});if(!process.env.SHOTS)await fast(c)
  const p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(s=>{if(s&&!localStorage.wukong1)localStorage.wukong1=JSON.stringify(s)},save)
  await p.goto(base+'?nosplash#game');await p.waitForFunction(()=>window.GuidingWind&&window.StoryScenes&&document.readyState==='complete')
  if(build)await p.evaluate(()=>{startFight();active=false})
  await p.evaluate(()=>{active=false
   // Follow the gusts on foot from (x, y). Ends at the quest: a fight, a prompt, or standing close to it.
   window.wander=(x,y,most=40)=>{
    const r=run;r.px=x;r.py=y;r.roamers=[];r.action='';r.wind=null;let taps=0,time=0,slow=0
    const end=()=>{const q=mission(r);return q?.point||goal(r)},wave=r.wave,label=mission(r)?.label
    // A search or the falls puzzle counts as found at its edge, where the wind stops on purpose.
    const there=()=>!r.travel||r.wave!==wave||!!r.action||mission(r)?.label!==label||Math.hypot(end().x-r.px,end().y-r.py)<160||mission(r)?.type==='rescue'&&inReach(r,end(),300)||mission(r)?.type==='cave'&&inReach(r,r.land.wild.falls,300)
    while(!there()&&taps<most){
     const t=performance.now();r.time+=1;GuidingWind.blow(r);slow=Math.max(slow,performance.now()-t);taps++
     if(r.wind.near)break
     for(const p of r.wind.line.slice(10)){let n=0;while(!there()&&Math.hypot(p.x-r.px,p.y-r.py)>16&&n++<40){r.roamers=[];explore(r,1/30,p.x-r.px,p.y-r.py);time+=1/30}if(there())break}
    }
    return {ok:there(),label,taps,time:Math.round(time),slow:Math.round(slow),end:[Math.round(r.px),Math.round(r.py)]}
   }})
  return p
 }
 const results=[]
 const check=(name,r)=>{results.push(r.ok);console.log((r.ok?'PASS ':'FAIL ')+name,JSON.stringify(r))}
 // New save: the button blows and never walks; then the camps.
 let p=await start()
 const still=await p.evaluate(()=>{const x=run.px,y=run.py;active=true;$('attack').click();const label=$('attack').textContent;active=false;for(let i=0;i<60;i++)explore(run,1/30,0,0);return {label,wind:!!run.wind,auto:!!run.travel.auto,moved:Math.hypot(run.px-x,run.py-y)}})
 assert.deepEqual(still,{label:'Guiding wind',wind:true,auto:false,moved:0})
 await p.context().close()
 // Every camp from the one before, with the bridges sealed as on a real new save. Four walks run side by side.
 const jobs=[]
 for(let i=0;i<5;i++)jobs.push(async()=>{
  const p=await start(null,false)   // the job builds its own map, once
  check(i<4?'camp '+(i+1):'raft after the camps',await p.evaluate(i=>{
   const f=db.fighter=Fighter.normalize(db.fighter||{});for(const k of Fighter.camps.slice(0,i)){f.cleared[k.id]=true;if(!f.materials.includes(k.item))f.materials.push(k.item)}
   run=null;startFight();active=false;const forts=run.land.wild.forts,from=i?forts[i-1]:{x:run.px,y:run.py-200};return wander(from.x,from.y+200)},i))
  await p.context().close()
 })
 // The ten main quests, told apart by wave: the offer or the quest itself, from the camp before or from (x, y).
 const quest=(wave,collected,name,spot)=>jobs.push(async()=>{
  const p=await start(null,false)   // the job builds its own map, once
  const [at,r]=await p.evaluate(([wave,collected,spot])=>{
   db.bridges=true;db.fighter=null;db.alternateStory=null;db.checkpoint={level:0,world:4,wave,hp:100,power:1,speed:1,collected,survivors:Array(7).fill(0),px:0,py:0};run=null;startFight();active=false;run.fighter=null
   const n=run.land.nodes[Math.max(0,wave-1)];let [x,y]=spot||[n.x,n.y+40];for(let k=0;k<40&&run.land.solid(x,y);k++)x+=30
   return [mission(run)?.type,wander(x,y)]},[wave,collected,spot])
  check(name+' ('+at+')',r)
  await p.context().close()
 })
 const offered=[...Array(10).keys()].map(i=>100+i),raft=[...offered,80,81,82,112]
 for(const [w,c,name] of [[0,[100,110],'first child'],[0,[100,110,111],'second child'],[1,[100],'fisher'],[1,offered,'timber'],[2,[...raft,83],'bridge'],[2,[...raft,83,84,113],'camp 3'],[3,raft,'falls'],[4,raft,'camp 5'],[5,offered,'Subhuti'],[6,offered,'gate'],[7,offered,'shrine'],[8,offered,'scout'],[9,offered,'Havoc']])quest(w,c,'quest '+(w+1)+' '+name)
 // Lost: from corners all over the map to the last quest.
 for(const spot of [[12400,20600],[19700,17600],[14000,14500],[8000,15500],[6500,9200],[9000,6000],[20500,9000]])quest(9,offered,'lost at '+spot,spot)
 await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await jobs.shift()()}))
 assert.deepEqual(errors,[]);await b.close()
 const bad=results.filter(x=>!x).length;console.log(bad?bad+' FAILED':'All passed');process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
