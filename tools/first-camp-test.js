// The first camp is always lost once (story-scenes.js: clamp, soul): however he fights, no card and no penalty, the Spirit Road opens,
// and only the group that beat him is left. Server on port 8000.
const {chromium}=require('playwright'),assert=require('assert'),base=process.env.BASE_URL||'http://localhost:8000'
const save=wave=>({version:2,eased:true,tasks:['Read','Walk'],goals:[8,2200,140,250,70],wins:0,satchel:{copper:0},tips:[],ravine:{step:0,done:true},days:{},scenes:['birth','seal'],fighter:{cleared:[false,false,false,false],materials:[],drinks:1},checkpoint:{world:4,level:0,fighter:true,wave,px:0,py:0,hp:60,collected:[99],subzone:null}})
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 async function go(name,wave,hit,skip){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(name+': '+e.message));p.on('console',m=>/Story scene|game error/.test(m.text())&&errors.push(name+': '+m.text()))
  await p.addInitScript(s=>{localStorage.wukong25_onboarding_v1='done';for(const k of ['home','game','pilgrimage'])localStorage['wukong_intro_'+k+'_done']='true';if(!localStorage.wukong1)localStorage.wukong1=JSON.stringify(s)},save(wave))
  const camp=async()=>{await p.waitForFunction(()=>run?.travel&&active,null,{timeout:20000});await p.evaluate(()=>{const o=Fighter.target(run);run.px=o.x;run.py=o.y+90});await p.waitForFunction(()=>run.foes?.length&&!run.travel&&run.battleTime>.2,null,{timeout:15000})}
  await p.goto(base+'/?nosplash&eased&scenes');await p.waitForTimeout(800);await p.evaluate(()=>{location.hash='#game'});await p.waitForTimeout(600);await p.evaluate(()=>{if(!run)startFight()})
  await camp();await p.evaluate(hit)
  await p.waitForFunction(()=>StoryScenes.id==='clamp'&&StoryScenes.phase==='play',null,{timeout:15000})
  if(skip)await p.click('#storyScene .ssSkip')
  const seen=[];for(let i=0;i<200&&await p.evaluate(()=>StoryScenes.busy);i++){const id=await p.evaluate(()=>StoryScenes.id);if(!seen.includes(id))seen.push(id);await p.evaluate(()=>StoryScenes.next());await p.waitForTimeout(200)}
  const s=await p.evaluate(()=>({wave:run.wave,full:run.hp===stats.hp,out:!!run.travel,active,card:!!document.querySelector('.defeatOverlay'),shaken:db.shaken||0,drinks:run.fighter.drinks,scenes:db.scenes.slice(2),road:EasyStart.open.road,saved:db.checkpoint.wave}))
  assert.deepEqual(s,{wave,full:true,out:true,active:true,card:false,shaken:0,drinks:0,scenes:['clamp','soul'],road:true,saved:wave},name+JSON.stringify(s));if(!skip)assert.deepEqual(seen,['clamp','soul'])
  // After a reload he goes back in at the same group, and the scene never comes again.
  await p.reload();await p.waitForTimeout(900);await p.evaluate(()=>{location.hash='#game'});await p.waitForTimeout(600);await p.evaluate(()=>{if(!run)startFight()});await camp()
  assert.equal(await p.evaluate(()=>run.wave),wave+1,name+' the same group')
  if(wave===2){await p.evaluate(()=>run.foes.forEach(f=>f.hp=0));await p.waitForFunction(()=>Fighter.index(db.fighter)===1,null,{timeout:15000})}
  else{   // a real defeat now: the card, but he is not Shaken by the very first camp
   await p.evaluate(()=>{run.hp=0});await p.waitForFunction(()=>document.querySelector('.defeatOverlay'),null,{timeout:9000});await p.evaluate(()=>defeatRestAtShrine());const d=await p.evaluate(()=>[db.shaken||0,run.hp===stats.hp]);assert.deepEqual(d,[0,true])
  }
  console.log('PASS '+name);await c.close()
 }
 await Promise.all([
  go('winning',2,()=>run.foes.slice(1).forEach(f=>f.hp=0)),
  go('the whole group in one blow',2,()=>run.foes.forEach(f=>f.hp=0),true),
  go('really beaten in an earlier group',1,()=>{run.hp=0})])
 assert.deepEqual(errors,[]);await b.close();console.log('first camp: all good')
})().catch(e=>{console.error(e);process.exit(1)})
