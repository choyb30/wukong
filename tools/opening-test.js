// The three opening screens and the first-time tips: a new player plays through for real, a replay changes nothing,
// and old saves never see the opening. BASE_URL and CHROME as in the other tests. Shots go to SHOTS if it is set.
const {chromium}=require('playwright'),assert=require('assert')
const base=process.env.BASE_URL||'http://127.0.0.1:8000',shots=process.env.SHOTS
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errors=[]
 // Hides the automation flag, so the opening, the film and the tips start by themselves as they do for a player.
 const open=async(save,seen=false,query='?nosplash',size={width:390,height:844})=>{
  const c=await b.newContext({viewport:size,hasTouch:true,isMobile:true}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(([s,done])=>{
   Object.defineProperty(navigator,'webdriver',{get:()=>false})
   if(sessionStorage.s)return
   sessionStorage.s=1
   if(s)localStorage.wukong1=JSON.stringify(s)
   if(done)localStorage.wukong25_onboarding_v1='done'
   for(const k of ['home','game','pilgrimage'])localStorage['wukong_intro_'+k+'_done']='true'   // the picture cards of intro-art/intro.js would cover the tips
  },[save,seen])
  await p.goto(base+'/'+query);await p.waitForTimeout(500)
  p.shot=n=>shots&&p.screenshot({path:shots+'/'+n+'.jpg',type:'jpeg',quality:85})
  return p
 }
 const guide=p=>p.locator('#wukongGuide').count(),tip=p=>p.evaluate(()=>{const t=document.querySelector('#firstTip');return t.hidden?'':t.firstChild.textContent})
 const waitTip=(p,re)=>p.waitForFunction(s=>{const t=document.querySelector('#firstTip');return !t.hidden&&new RegExp(s).test(t.textContent)},re,{timeout:15000})

 const player=async()=>{
  const p=await open(null)
  assert.equal(await guide(p),1,'a new player sees the opening')
  await p.tap('[data-act=next]')
  assert(await p.locator('.wgMain').isDisabled(),'Next waits for three habits')
  for(const t of ['Exercise','Read 10 pages','Meditate'])await p.tap(`[data-pick="${t}"]`)
  assert(await p.locator('[data-pick="Drink water"]').isDisabled(),'no fourth habit')
  await p.tap('[data-act=next]');await p.tap('[data-tick="Exercise"]')
  const s=await p.evaluate(()=>({tasks:db.tasks,done:day.done,qi:db.habitQi,band:WukongHabitProgression.getDailyAura(db.days,key).band,pillars:habitAdapter.getRecords().map(r=>r.pillar).join(),say:document.querySelector('.wgSay').textContent}))
  assert.deepEqual(s.tasks,['Exercise','Read 10 pages','Meditate']);assert.deepEqual(s.done,['Exercise'])
  assert.equal(s.qi,10);assert.equal(s.band,'loose');assert.equal(s.pillars,'body,mind,spirit');assert.match(s.say,/\+25% attack/)
  await p.tap('[data-act=play]');await p.waitForTimeout(1200)
  assert(await p.evaluate(()=>StoryScenes.filming||!!run?.ravine),'the opening film or the Misty Ravine comes next')
  await p.shot('after-opening')
  await p.reload();await p.waitForTimeout(500)
  assert.equal(await guide(p),0,'plays once')
  assert.deepEqual(await p.evaluate(()=>db.tasks),['Exercise','Read 10 pages','Meditate'],'habits survive a reload')
  console.log('PASS new player');await p.context().close()
 }
 const skipper=async()=>{
  const p=await open(null)
  await p.tap('[data-act=skip]');await p.waitForTimeout(450)
  assert.equal(await guide(p),0);assert.equal(await p.evaluate(()=>db.tasks.length),5,'skipping keeps the starter habits')
  // Replaying from Settings is a demo.
  const before=await p.evaluate(()=>{checkHabit(0);return localStorage.wukong1})
  await p.evaluate(()=>WukongOnboarding.open(0))
  await p.tap('[data-act=next]')
  for(const t of ['Exercise','Plan my day','Meditate'])await p.tap(`[data-pick="${t}"]`)
  await p.tap('[data-act=next]');await p.tap('[data-tick="Exercise"]');await p.tap('.wgFoot [data-act=skip]')
  assert.equal(await p.evaluate(()=>localStorage.wukong1),before,'a replay changes nothing')
  console.log('PASS skip and replay');await p.context().close()
 }
 const old=async()=>{
  const k=new Date().toLocaleDateString('en-CA')
  const saves={ticked:{version:2,tasks:['Mine'],days:{[k]:{done:['Mine'],log:[0,0,0,0,0]}}},mountain:{version:2,wins:1},chapter:{version:2,checkpoint:{level:0,wave:3}}}
  for(const [name,s] of Object.entries(saves)){
   const p=await open(s);assert.equal(await guide(p),0,name+' save skips the opening')
   if(name==='ticked')assert.deepEqual(await p.evaluate(()=>db.tasks),['Mine'])
   if(name==='chapter')assert.deepEqual(await p.evaluate(()=>db.tips.filter(t=>!t.startsWith('art'))),['brew','satchel','loadout'],'old saves only get the wind tip')
   await p.context().close()
  }
  // Own habits but nothing ticked yet: the opening may play, but must not replace them.
  const p=await open({version:2,tasks:['Mine','Yours']})
  await p.tap('[data-act=next]')
  for(const t of ['Exercise','Plan my day','Meditate'])await p.tap(`[data-pick="${t}"]`)
  await p.tap('[data-act=next]')
  assert.deepEqual(await p.evaluate(()=>db.tasks),['Mine','Yours']);await p.context().close()
  console.log('PASS old saves')
 }
 const tips=async()=>{
  const p=await open({version:2,ravine:{step:0,done:true},scenes:['birth']},true)
  await p.evaluate(()=>{adventure()});await p.waitForTimeout(300)
  await p.evaluate(()=>{startFight();for(const k in StoryScenes.SCENES)db.scenes.push(k);if(StoryScenes.busy)StoryScenes.end?.()})
  await waitTip(p,'wind stamp');await p.shot('tip-wind')
  await p.tap('#attack');await p.waitForFunction(()=>db.tips.includes('wind'),null,{timeout:4000})
  // Hurt while exploring with food in the bag.
  await p.evaluate(()=>{db.satchel.berries=2;run.hp=Math.round(stats.hp*.4)})
  await waitTip(p,'Rucksack');await p.shot('tip-satchel');await p.tap('#firstTip button')
  assert.equal(await tip(p),'');assert(await p.evaluate(()=>db.tips.includes('satchel')))
  // New gear at a Camp Shrine.
  await p.evaluate(()=>{run.hp=stats.hp;LoadoutSheet.canUpgrade=()=>true;LoadoutSheet.atShrine=()=>true})
  await waitTip(p,'portrait');await p.shot('tip-loadout');await p.tap('#firstTip button')
  // Hurt in a fight.
  await p.evaluate(()=>{const f=run.land.wild.forts[0];run.px=f.x-54;run.py=f.y+48;run.x=run.px;run.y=run.py;engage(run,f,false);for(const e of run.foes)e.hit=e.dmg=0})
  await p.waitForTimeout(900)
  await p.evaluate(()=>{run.hp=Math.round(stats.hp*.5)})
  await waitTip(p,'Brew');await p.shot('tip-brew');await p.tap('#dBrew')
  await p.waitForFunction(()=>db.tips.includes('brew'),null,{timeout:4000})
  await p.evaluate(()=>{location.hash='today';db.grace.scrolls=1;draw()})
  await waitTip(p,'Grace Scroll');await p.shot('tip-grace');await p.tap('#firstTip button')
  assert.deepEqual(await p.evaluate(()=>[...JSON.parse(localStorage.wukong1).tips].filter(t=>!t.startsWith('art')).sort()),['brew','grace','loadout','satchel','wind'])
  await p.waitForTimeout(1200);assert.equal(await tip(p),'','each tip shows once')
  console.log('PASS tips');await p.context().close()
 }
 const all=await Promise.allSettled([player(),skipper(),old(),tips()])
 await b.close()
 for(const r of all)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 if(errors.length){console.error('Page errors',errors);process.exitCode=1}
 if(!process.exitCode)console.log('ALL PASSED')
})()
