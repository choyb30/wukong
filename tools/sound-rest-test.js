// Locking the phone must leave no audio channel awake and no 'playback' sound type, or the iPhone shows the game as a media player.
// Chromium has no navigator.audioSession, so a stand-in is used. Server on port 8000.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});Object.defineProperty(document,'visibilityState',{get:()=>hid?'hidden':'visible'})
  const Real=AudioContext;window.__made=[];window.AudioContext=class extends Real{constructor(...a){super(...a);__made.push(this)}}
  Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
  window.__lock=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}
 })
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 try{
  const state=()=>p.evaluate(()=>({type:navigator.audioSession.type,made:__made.length,awake:__made.filter(c=>c.state==='running').length}))
  for(const place of ['today','game','cliff']){
   await p.goto(base+'?nosplash&at='+place+'#'+place);await p.waitForFunction(()=>window.PalaceQuests&&window.HomeSounds&&document.readyState==='complete');await p.waitForTimeout(700)
   if(place==='game')await p.evaluate(()=>{db.scenes=['birth','seal'];db.ravine={step:0,done:true};startFight();active=true})
   if(place==='cliff'){await p.locator('#roadTrial .go').click();await p.waitForFunction(()=>TrialSounds.state.wind)}
   await p.mouse.click(195,420);await p.keyboard.press('c');await p.waitForTimeout(700)
   const before=await state();assert(before.awake>0,place+': sound should be on '+JSON.stringify(before))
   await p.evaluate(()=>__lock(true));await p.waitForTimeout(500)
   const locked=await state();assert.equal(locked.awake,0,place+': nothing awake when locked '+JSON.stringify(locked));assert.notEqual(locked.type,'playback')
   // A vow that ticks itself off from Apple Health, and any sound that tries to play, must not wake it up either.
   await p.evaluate(()=>{for(const c of __made)c.resume();HomeSounds.keep();ArenaMist.playSFX('exit');for(const e of ['pointerdown','touchend','click'])document.body.dispatchEvent(e==='touchend'?new TouchEvent(e,{bubbles:true}):new Event(e,{bubbles:true}));new AudioContext()});await p.waitForTimeout(500)
   assert.notEqual((await state()).type,'playback',place+': a late touch makes it a media player again')
   assert.equal((await state()).awake,0,place+': stays asleep')
   await p.evaluate(()=>__lock(false));await p.waitForTimeout(400);await p.mouse.click(195,420);await p.keyboard.press('c');await p.waitForTimeout(700)
   const after=await state();assert(after.awake>0,place+': sound comes back '+JSON.stringify(after));for(const s of [before,locked,after])assert.equal(s.type,'ambient',place+': the sound type makes it a media player')
   console.log('ok '+place,JSON.stringify({before,locked,after}))
  }
  assert.deepEqual(errors,[]);console.log('Sound rests when locked: all passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
