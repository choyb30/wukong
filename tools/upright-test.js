// The Home screens stay upright, only the game may be sideways (upright.js). Server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 async function open(app,opts={}){
  const x=await b.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',...opts}),p=await x.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(app=>{localStorage.wukong25_onboarding_v1='1';if(app){window.sent=[];window.webkit={messageHandlers:{vowTurn:{postMessage:m=>sent.push(m)}}}}},app)
  await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await p.goto(base+'?nosplash#today');await p.waitForFunction(()=>window.PalaceQuests&&window.Upright&&document.readyState==='complete');await p.waitForTimeout(900)
  p.turn=async side=>{await p.setViewportSize(side?{width:844,height:390}:{width:390,height:844});await p.waitForTimeout(700)}
  p.covered=()=>p.evaluate(()=>{const c=document.getElementById('turnUpright');return !!c&&document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('#turnUpright')===c})
  let n=0;p.shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+(app?'app':'web')+'-'+(++n)+'-'+name+'.jpg',type:'jpeg',quality:85})}
  return p
 }
 const tab=(p,t)=>p.evaluate(t=>document.querySelector('#v2Nav [data-tab="'+t+'"]').click(),t)
 const play=p=>p.evaluate(()=>{location.hash='game'}).then(()=>p.waitForTimeout(500)).then(()=>p.evaluate(()=>{startFight();active=true})).then(()=>p.waitForTimeout(1500))
 try{
  let p=await open(false)
  await p.shot('today');assert(!await p.covered(),'covered while upright')
  await p.turn(true);await p.shot('today-sideways');assert(await p.covered(),'Today is not covered sideways')
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#v2Nav [data-tab]')].map(b=>b.dataset.tab))
  for(const t of tabs){await tab(p,t);await p.waitForTimeout(500);assert(await p.covered(),t+' is not covered sideways')}
  await tab(p,'home');await p.evaluate(()=>modal.showModal());await p.waitForTimeout(400);assert(await p.covered(),'an open window lies over the cover');await p.evaluate(()=>modal.close())
  await p.evaluate(()=>{const d=document.createElement('div');d.id='roadTrial';document.body.append(d)});await p.waitForTimeout(400);assert(!await p.covered(),'an encounter under way is covered');await p.evaluate(()=>document.getElementById('roadTrial').remove())
  await p.turn(false);assert(!await p.covered(),'cover stays after turning back')
  await play(p);await p.turn(true);assert(!await p.covered(),'the game is covered');assert(await p.evaluate(()=>innerWidth>innerHeight&&active),'the game does not run sideways');await p.shot('game-sideways')
  await p.evaluate(()=>pauseFight());await p.waitForTimeout(400);assert(!await p.covered(),'the pause menu is covered')
  await tab(p,'home');await p.waitForTimeout(500);assert(await p.covered(),'leaving the game sideways shows Home sideways')
  await p.context().close()

  p=await open(true);const sent=()=>p.evaluate(()=>sent.join())
  assert.equal(await sent(),'home');await tab(p,'game');await p.waitForTimeout(500);assert.equal(await sent(),'home','the Game tab before Play counts as playing')
  await play(p);assert.equal(await sent(),'home,game');await p.evaluate(()=>pauseFight());await p.waitForTimeout(400);assert.equal(await sent(),'home,game','pausing turns the screen')
  await tab(p,'home');await p.waitForTimeout(400);assert.equal(await sent(),'home,game,home')
  await p.turn(true);assert(!await p.covered(),'the app needs no cover');await p.context().close()

  p=await open(false,{viewport:{width:1280,height:720},screen:{width:1280,height:720},isMobile:false,hasTouch:false});assert(!await p.covered(),'a computer is covered');await p.context().close()
  assert.deepEqual(errors,[]);console.log('Upright test passed. Tabs: '+tabs.join())
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
