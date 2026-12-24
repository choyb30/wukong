// Story scenes: each one starts by its own trigger, plays to the end once, and the quest goes on after it.
// Needs the server on port 8000. SCENE=raft runs one. About a minute for all of them.
const {chromium}=require('playwright'),assert=require('assert'),fast=require('./fast.js')
const base=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'')+'/'
// What must be true afterwards: [quest index, foothill camps?, in Lingtai?, chapters won]
const after={seal:[0,true,false,0],ridge:[9,true,false,0],freed:[9,true,false,0],raft:[2,false,false,0],village:[3,true,false,0],king:[4,false,false,0],stay:[4,false,false,0],ruins:[8,false,false,0],mortal:[5,false,true,0],name:[5,false,true,0],duel:[6,false,true,0],beaten:[6,false,true,0],taps:[6,false,true,0],lesson:[7,false,true,0],farewell:[8,false,false,0],empty:[8,false,false,0],rematch:[9,false,false,0],troop:[null,false,false,1],ridgerage:[10,true,false,0],rage:[10,false,false,0],fall:[null,false,false,1]}
async function one(b,id){
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];await fast(c);const p=await c.newPage()
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000)
 await p.goto(base+'?nosplash&scenes#game');await p.waitForTimeout(900)
 await p.evaluate(id=>{
  const base={world:4,level:0,hp:100,power:1,speed:1},q=[99,100,101,110,111,112,80,81,82,83,84,113,102]
  db.scenes=['birth','seal','peach','bamboo'];db.ravine={step:0,done:true}
  const fight=n=>{db.fighter={cleared:[0,1,2,3].map(i=>i<n),materials:Fighter.camps.slice(0,n).map(o=>o.item),built:false}}
  const go=cp=>{db.checkpoint=cp;run=null;startFight()}
  const at=(x,y)=>{run.px=x;run.py=y}
  if(id==='seal'){db.scenes=['birth'];db.fighter=db.checkpoint=null;run=null;startFight();window.S={x:run.px,y:run.py}}
  if(id==='ridge'){fight(3);go({...base,fighter:true,wave:9,collected:[99]});const f=run.land.wild.forts[3];at(f.x,f.y+300)}
  if(id==='freed'){fight(4);go({...base,fighter:true,wave:9,collected:[99]});const f=run.land.wild.forts[3];at(f.x,f.y+60)}
  if(id==='raft'){fight(4);db.scenes.push('freed');go({...base,fighter:true,wave:9,collected:[99]});const f=run.land.route.raftLanding;at(f.x,f.y);window.R=buildRaftComplete(run)}
  if(id==='king'){fight(4);db.fighter.built=true;go({...base,wave:4,collected:[...q,103,30,45,114,117,119]});const f=run.land.wild.falls;at(f.x,f.y+54)}
  const square=()=>{const v=run.land.wild.village;at(v.x-20,v.y+230)}
  if(id==='village'){fight(1);go({...base,fighter:true,wave:3,collected:[99]});square()}
  if(id==='stay'){db.scenes.push('king');go({...base,wave:4,collected:[...q,103,104,30,45]});square()}
  if(id==='ruins'){db.scenes.push('king','empty');go({...base,wave:8,collected:[...q,103,104,105,106,107,85]});square()}
  if(id==='mortal'){fight(4);db.scenes.push('king');db.fighter.built=true;go({...base,wave:4,collected:[...q,103,104,30,45]});const n=run.land.nodes[4];at(n.x,n.y);engage(run,n,false);run.buff.fill(0);run.collected.push(115);run.foes=[];waveDone(run)}
  // Mount Lingtai: the name, the fight, the taps, the lesson at night, the farewell
  const ling=(wave,ids)=>go({...base,wave,subzone:'lingtai',ground:2,collected:[...q,103,104,...ids]}),T=LingtaiQuests
  if(id==='name'){ling(5,[]);const g=run.land.route.guide;at(g.x,g.y+60)}
  if(id==='duel'){ling(5,[105,85]);at(T.RING.x,T.RING.y);run.action='Fight';const t=setInterval(()=>{if(PupilFight.prepare()){clearInterval(t);T.act(run)}},100)}
  if(id==='beaten'){db.scenes.push('duel');ling(5,[105,85]);at(T.RING.x,T.RING.y);const t=setInterval(()=>{if(!PupilFight.prepare())return;clearInterval(t);run.action='Fight';T.act(run);run.foes=[];roamDone(run,true)},100)}
  if(id==='taps'){ling(6,[105,85,116]);const o=run.land.route.offers[6];at(o.x,o.y);offerStory(run);acceptStory()}
  if(id==='lesson'||id==='farewell'){if(id==='farewell')db.scenes.push('lesson');else db.scenes.push('farewell');ling(7,[105,106,85,107,116,132,133]);at(T.MASTER.x,T.MASTER.y+40);run.action='Kneel before the master';T.act(run)}
  if(id==='empty'){db.scenes.push('king');go({...base,wave:8,collected:[...q,103,104,105,106,107,85]})}
  if(id==='rematch'){go({...base,wave:9,collected:[...q,103,104,105,106,107,108,109,85,86,87,88,180,181,182]});const n=run.land.nodes[9];at(n.x,n.y+290)}
  // In the middle of the two Havoc fights. The hero cannot die here, only the scene is tested.
  if(['ridgerage','rage','fall'].includes(id)){
   db.scenes.push('ridge','rematch','troop')
   if(id==='ridgerage'){fight(3);go({...base,fighter:true,wave:9,collected:[99]});const f=run.land.wild.forts[3];at(f.x,f.y+100)}
   else{go({...base,wave:9,collected:[...q,103,104,105,106,107,108,109,85,86,87,88]});const n=run.land.nodes[9];at(n.x,n.y+90);engage(run,n,false)}
   const wait=setInterval(()=>{
    const K=!run.travel&&run.foes.find(f=>f.featured||f.unit==='Havoc');if(!K?.hv)return
    clearInterval(wait);stats.hp=run.hp=1e6;window.K=K
    if(id==='fall'){db.scenes.push('rage');K.hp=0}else K.hp=K.max/2-1
    // His guards fell in their own yards, so he fights alone and the scene follows his fall.
    window.alone=run.foes.length===1
   },50)
  }
  if(id==='troop'){db.scenes.push('rematch');go({...base,wave:9,collected:[...q,103,104,105,106,107,108,109,85,86,87,88]});const n=run.land.nodes[9];at(n.x,n.y);engage(run,n,false);run.buff.fill(0);run.foes=[];waveDone(run)}
 },id)
 await p.waitForFunction(()=>StoryScenes.phase==='play')
 const said=await p.evaluate(async id=>{let n=0,at=-1;while(['play','load'].includes(StoryScenes.phase)||StoryScenes.phase==='out'&&id==='empty'&&!db.scenes.includes('ruins')){if(StoryScenes.step!==at){at=StoryScenes.step;n++}StoryScenes.next();await new Promise(r=>setTimeout(r,190))}return n},id)
 if(id==='empty')assert(await p.evaluate(()=>db.scenes.includes('ruins')),'the burnt village follows the empty cave')
 assert(said>=3,id+' played')
 await p.waitForFunction(()=>!StoryScenes.busy);await p.waitForTimeout(300)
 if(id==='farewell'){await p.evaluate(()=>{run.action='Ride the cloud home';LingtaiQuests.act(run)});await p.waitForFunction(()=>StoryScenes.filming);assert(await p.evaluate(()=>StoryScenes.filming),'the raid film follows');await p.click('#storyFilm .ssSkip');await p.waitForTimeout(300)}
 if(id==='fall'){assert(await p.evaluate(()=>window.alone),'he fights alone')}
 if(id==='fall'||id==='troop'){   // Havoc is down: the ice cave is offered first, then the next map
  await p.waitForFunction(()=>/broken chain/.test(document.body.textContent));await p.evaluate(()=>WolfCave.moveOn());await p.waitForFunction(()=>db.wins===1)}
 if(id.endsWith('rage'))assert.deepEqual(await p.evaluate(()=>[active,K.hv.roared,K.phase2,!run.travel]),[true,true,true,true],'the fight goes on with his roar')
 if(id==='seal'){   // nobody is moved, the road to the first camp is on the map, and the first gust blows by itself without using up the tip
  await p.waitForFunction(()=>run.wind,null,{timeout:20000})
  const o=await p.evaluate(()=>{const f=run.land.wild.forts[0],size=edge/30,at=p=>!!(db.seen[Math.floor(p.y/size)]>>Math.floor(p.x/size)&1),t=OpeningTrail.plan(run.land.wild);return {moved:Math.hypot(run.px-S.x,run.py-S.y),camp:at(f),mid:at(t.at(1800)),far:at(run.land.wild.forts[3]),used:GuidingWind.used,on:OpeningTrail.on(run),clear:[0,400,1040,2230,3200].every(s=>!run.land.solid(t.at(s).x,t.at(s).y)),cart:run.land.solid(t.signs[2].x,t.signs[2].y-10)}})
  assert(o.moved<2,'he starts where the scene was');assert.deepEqual({...o,moved:0},{moved:0,camp:true,mid:true,far:false,used:false,on:true,clear:true,cart:true})
  assert(await p.evaluate(()=>{const f=run.fighter;f.cleared[0]=true;const off=!OpeningTrail.on(run);f.cleared[0]=false;return off}),'the trail is gone after the first camp')
 }
 const got=await p.evaluate(id=>[[run?run.wave:null,!!run?.fighter,!!run?.subzone,db.wins],db.scenes.includes(id),JSON.parse(localStorage.wukong1).scenes.includes(id),document.body.classList.contains('storyOn')],id)
 assert.deepEqual(got,[after[id],true,true,false],id+" "+JSON.stringify(got))
 if(id==='raft')assert.deepEqual(await p.evaluate(()=>[has(112),db.bridges,db.fighter.built,JSON.parse(localStorage.wukong1).checkpoint.wave]),[true,true,true,2],'the raft leads to quest 3')
 if(run2.includes(id))assert(await p.evaluate(()=>{startFight();for(let i=0;i<5;i++)step(.03);return !StoryScenes.busy}),id+' must not play twice')
 assert.deepEqual(errors,[]);await c.close();console.log('PASS scene',id)
}
const run2=['seal','ridgerage','rage','ridge','freed','king','name','empty','rematch','village','stay','ruins']
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME}),todo=process.env.SCENE?[process.env.SCENE]:Object.keys(after)
 try{await Promise.all([0,1,2,3].map(async()=>{while(todo.length)await one(b,todo.shift())}))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
