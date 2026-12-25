// Misty Ravine tutorial. Plays it with real touches on a phone-size screen, then checks
// that saves, skipping and replaying behave. Needs the server on port 8000 (or BASE_URL).
// SHOTS=folder saves a picture of each lesson. PART=1 (start to bridge), 2 (bridge to the
// Foothills) or 3 (skip, replay, codex, art unloading) runs one part; the parts can run side by side.
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.BASE_URL||'http://127.0.0.1:8000',shots=process.env.SHOTS
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const ctx=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await ctx.newPage()
  p.setDefaultTimeout(15000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message+(e.stack||'').split('\n')[1]))
  let n=0;const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+String(++n).padStart(2,'0')+'-'+name+'.png'})}
  const cdp=await ctx.newCDPSession(p),touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  const tap=async()=>{await touch('touchStart',200,420);await touch('touchEnd')}
  const hold=async ms=>{await touch('touchStart',200,420);await p.waitForTimeout(ms);await touch('touchEnd')}
  const flick=async(dx,dy)=>{await Promise.all([touch('touchStart',200,420),touch('touchMove',200+dx/2,420+dy/2),touch('touchMove',200+dx,420+dy),touch('touchEnd')])}
  const step=()=>p.evaluate(()=>Ravine.step)
  const until=async(fn,ms,act)=>{const end=Date.now()+ms;while(Date.now()<end){if(await p.evaluate(fn))return true;if(act)await act();else await p.waitForTimeout(80)}return false}
  const part=process.env.PART,on=k=>!part||part===String(k)
  const open=async(hash='#game')=>{await p.goto('about:blank');await p.goto(base+'/?nosplash&ravine'+hash,{waitUntil:'commit'});await p.waitForFunction(()=>window.Ravine&&(run||document.querySelector('#panel .gold')))}
  const follow=async()=>{if(!(await p.evaluate(()=>run?.travel?.auto)))await p.evaluate(()=>attackNow());await p.waitForTimeout(100)}
  const fight=async(name,next)=>{
   assert(await until(()=>!run.travel,25000,follow),'reach '+name);await p.waitForTimeout(700);await shot(name)
   let k=0,told=false
   const ok=await until('Ravine.step==='+next+'||!!run.dying||!active',45000,async()=>{
    if(++k%5===0)await hold(1000);else await tap()
    if(!told&&await p.evaluate(()=>!!run?.foes?.[0]?.plan)){told=true;await shot(name+'-windup')}
    await p.waitForTimeout(150)})
   assert(ok&&await step()===next,'win against '+name+' (hp '+await p.evaluate(()=>run.hp)+', active '+await p.evaluate(()=>active)+')')
   console.log('PASS '+name+' · '+await p.evaluate(()=>Math.round(run.hp))+' HP left')
  }
  const fresh=async()=>{await open();await p.evaluate(()=>{localStorage.clear();localStorage.wukong25_onboarding_v1='done'});await open()}
  await fresh()
  if(on(1)){
   await p.locator('#panel .gold').tap()
   assert(await p.evaluate(()=>run?.ravine&&active&&!panel.innerHTML),'starts walking at once, no pop-up');await p.waitForTimeout(900);await shot('start')
   const x0=await p.evaluate(()=>run.px)
   await touch('touchStart',180,520);await touch('touchMove',225,500);await p.waitForTimeout(600);await shot('drag');await touch('touchEnd')
   assert(await p.evaluate(()=>run.px)>x0+20,'dragging walks')
   assert(await until(()=>Ravine.step===1,15000,follow),'reach the lantern')
   await fight('scout',2)
   assert(await until(()=>Ravine.near('tap',30),12000,follow),'reach the barricade');await p.waitForTimeout(200);await shot('tap')
   assert(await p.evaluate(()=>Ravine.solid(Ravine.gate.x,Ravine.gate.y)),'barricade blocks the path')
   assert(await until(()=>Ravine.step===3,8000,async()=>{await tap();await p.waitForTimeout(260)}),'taps crack it')
   await touch('touchStart',200,420);await p.waitForTimeout(900);await shot('hold');await touch('touchEnd')
   assert(await until(()=>Ravine.step===4,3000),'heavy smashes it');await shot('smash')
   assert(await p.evaluate(()=>!Ravine.solid(Ravine.gate.x,Ravine.gate.y)),'the path is open')
   // A flick dodges while walking.
   await flick(60,0);assert(await until(()=>!!run.dodge||!!run.dodgeTrail,1500),'flick dodges')
   assert(await until(()=>db.ravine.lore,15000,follow),'tablet unlocks the lore');await p.waitForTimeout(400);await shot('stele')
   assert(await until(()=>Ravine.step===5,9000),'tablet line ends by itself')
   // A reload part-way keeps the lesson.
   await open();assert.equal(await p.evaluate(()=>{startFight();return Ravine.step}),5)
   await fight('brute',6)
   console.log('PASS part 1: walk, scout, barricade, tablet, reload, brute')
  }
  if(on(2)){
   await p.evaluate(()=>{db.ravine={step:6,done:false,lore:true};run=null;active=false;startFight()})
   assert(await until(()=>run.py<1750,15000,follow),'reach the bridge');await p.waitForTimeout(100);await shot('bridge')
   await until(()=>!run.travel,20000,follow)
   assert(await until(()=>run.foes[0]?.skin==='RV_Bell'&&run.foes[0].plan,9000),'the bell-bearer channels');await p.waitForTimeout(500);await shot('channel')
   assert(await p.evaluate(()=>{const f=run.foes[0];if(!f.plan)return 'no plan';Fighter.hit(run,f,1,true);return !f.plan&&f.stunned>.5&&run.callout?.text==='SPELL BROKEN!'})===true,'a hit breaks the spell')
   await fight('bell',7)
   assert.equal(await p.evaluate(()=>HabitQi.max(run)),0)
   assert(await until(()=>Ravine.step===8,20000,follow),'reach the shrine');await p.waitForTimeout(700);await shot('shrine')
   assert(await p.evaluate(()=>run.qi===100&&HabitQi.max(run)===100&&run.hp===stats.hp),'the vow fills Qi and health')
   assert(await until(()=>!run.travel,20000,follow));assert.equal(await p.evaluate(()=>run.qi),100)
   // Losing never costs progress.
   await p.evaluate(()=>{run.hp=0});await p.waitForFunction(()=>run.dying?.cardShown);await shot('defeat')
   await p.locator('.defeatBtn.primary').tap()
   assert(await p.evaluate(()=>run.travel&&run.hp===stats.hp&&Ravine.step===8),'rest restores health')
   await fight('keeper',9)
   assert(await until(()=>Math.hypot(run.px-Ravine.LESSONS[9].at.x,run.py-Ravine.LESSONS[9].at.y)<150,20000,follow));await shot('exit')
   assert(await until(()=>!run?.ravine,20000,async()=>{if(await p.evaluate(()=>!!run?.ravine))await follow()}),'walk into the light');await p.waitForTimeout(500)
   assert(await p.evaluate(()=>LoadingScreen.busy&&!!document.getElementById('loadScreen')),'Foothills loading screen shows');await shot('loading')
   await p.waitForFunction(()=>!LoadingScreen.busy);await p.waitForTimeout(900);await shot('foothills')
   assert(await p.evaluate(()=>{const s=JSON.parse(localStorage.wukong1);return s.ravine.done&&s.wins===0}),'done is saved')
   assert(await p.evaluate(()=>run&&active&&run.land.wild&&run.fighter&&db.checkpoint.wave===0&&HabitQi.max(run)===0&&!drag&&!keys.size&&$('ravineTip').hidden&&!document.body.classList.contains('inRavine')),'Foothills start normally')
   console.log('PASS part 2: bridge ambush, spell break, shrine vow, defeat, gatekeeper, hand-over')
  }
  if(on(3)){
   if(!part)await fresh()
   // A brand-new player can skip.
   await p.evaluate(()=>startFight());await p.waitForTimeout(300);await p.locator('#ravineTip button').tap()
   assert(await p.evaluate(()=>run&&!run.ravine&&db.ravine.done&&!db.ravine.lore));await p.waitForFunction(()=>!LoadingScreen.busy)
   assert(await p.evaluate(()=>!MobAnim.live.has('misty')&&!Ravine.wanted&&![...spriteCuts.keys()].some(k=>k.includes('art/ravine-'))),'ravine art is unloaded')
   // Replay leaves an existing story save alone.
   const before=await p.evaluate(()=>{pauseFight();run=null;active=false;menu();return JSON.stringify(db.checkpoint)});await shot('menu')
   await p.getByText('More ways to play').tap();await p.locator('#ravineReplay').tap();await p.waitForFunction(()=>run?.ravine?.replay)
   await p.waitForTimeout(700);await p.evaluate(()=>pauseFight());await shot('paused')
   await p.getByText('Leave tutorial',{exact:true}).tap()
   assert.equal(await p.evaluate(()=>JSON.stringify(db.checkpoint)),before)
   assert(await p.evaluate(()=>!run&&!!document.querySelector('#ravineReplay')))
   // Codex entry, and saves from before the tutorial.
   await p.evaluate(()=>{db.ravine.lore=true;codex()});await p.waitForTimeout(500);await shot('codex')
   assert(await p.getByText('The Stone Egg',{exact:true}).isVisible())
   assert(await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(db));delete s.ravine;const m=migrate(s);return m.ravine.step===0&&!m.ravine.done&&!m.ravine.lore&&m.version===db.version}),'old saves migrate')
   assert(!/ravine-(props|ground|scene|mobs|walls|water)|loading\/ravine/.test(await (await p.request.get(base+'/sw.js')).text()),'ravine art is not precached')
   console.log('PASS part 3: skip, unload, replay, codex, old saves')
  }

  console.log('PASS replay isolation and skipping')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
