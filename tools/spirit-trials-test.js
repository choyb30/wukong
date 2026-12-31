// The cliff path and the lock pick of the Spirit Road (spirit-trials.js). The phone's motion is simulated the way the
// app's MotionBridge.swift sends it, creeping centre included, so this can't say how it feels in the hand.
// Needs the server on port 8000. PART=1 (tilt), 2 (touch, website tilt), 3 (the road and old saves). SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('assert'),SHOTS=process.env.SHOTS,PART=process.env.PART
const base=(process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash'
// Runs in the page. window.phone = how far the phone is really tilted (1 = 16 degrees).
const app=()=>{
 window.phone=0;let b=0,sm=0,odd=0,was=performance.now()
 window.webkit={messageHandlers:{vowMotion:{postMessage(m){if(m==='recenter'){b=phone;sm=0}}}}}
 setInterval(()=>{for(;performance.now()-was>1000/45;was+=1000/45){b=b*.992+phone*.008;sm=sm*.8+Math.max(-1,Math.min(1,phone-b))*.2}   // by the clock, however busy this computer is
  if(odd^=1)window.__wvApplyMotion?.(sm.toFixed(3),'0.000')},22)
}
// A player with a slow hand: sees the state, reacts late, moves the phone at a limited speed
const player=([way,skill])=>{
 const seen=[];let v=0,l=0;window.phone??=0
 window.playing=setInterval(()=>{
  const s=SpiritTrials.state;if(!s||document.querySelector('#roadTrial .tr-pad').hidden||/^Hold your/.test(document.querySelector('#roadTrial p').textContent))return
  seen.push(s);if(seen.length>4)seen.shift();const o=seen[0];let want   // about .2 s late: a good player, since v196 a slow one loses
  if(o.lean!==undefined){v=(o.lean-l)/.05;l=o.lean;want=-(o.lean*.9+v*.45+(o.wind||0)*.3)*skill}else want=o.gold/80*.75+(way==='touch'?(o.gold-o.turn)/40:0)
  want=Math.max(-.9,Math.min(.9,want))
  if(way==='phone')phone+=Math.max(-.2,Math.min(.2,want-phone))
  else if(way==='site'){phone+=Math.max(-.2,Math.min(.2,want-phone));dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:40,gamma:5+phone*16/Math.cos(40*Math.PI/180),alpha:0}))}
  else{const k=o.lean!==undefined?want:(o.gold-o.turn)/12,press=Math.abs(k)>.25?Math.sign(k):0
   for(const p of document.querySelectorAll('#roadTrial .tr-pad')){const on=Number(p.dataset.way)===press;if(on!==!!p.down){p.down=on;p.dispatchEvent(new PointerEvent(on?'pointerdown':'pointerup',{pointerId:99}))}}}
 },50)
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME}),errors=[]
 async function page(hash,init,seed){
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:SHOTS&&hash==='#today'?2:1,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  p.setDefaultTimeout(8000);await p.addInitScript(()=>{for(const k of ['home','game','pilgrimage'])localStorage.setItem('wukong_intro_'+k+'_done','true');localStorage.setItem('wukong25_onboarding_v1','done')})   // no first-visit cards
  p.on('pageerror',e=>errors.push(e.message));if(init)await p.addInitScript(init);if(seed)await p.addInitScript(seed)
  await p.goto(base+hash,{waitUntil:'load'});return p
 }
 const shot=async(p,name)=>{if(SHOTS)await p.screenshot({path:SHOTS+'/'+name+'.png'})}
 async function play(name,hash,way,skill=1){
  const p=await page(hash,way==='phone'?app:null);await p.evaluate(player,[way,skill])
  for(let go=1;;go++){   // it is hard on purpose, so a good player gets a few goes
  await p.locator('#roadTrial .go').tap()
  let mid=0
  for(;;){await p.waitForTimeout(400);const end=await p.evaluate(()=>!document.querySelector('#roadTrial .go').hidden);if(end)break;if(++mid===22)await shot(p,name+'-middle')}
  const r=await p.evaluate(()=>({title:document.querySelector('#roadTrial h2').textContent,...SpiritTrials.state,sound:TrialSounds.state.counts}));console.log(name,JSON.stringify(r));await shot(p,name+'-end')
  if(skill&&go<6&&/^(Driven|The seals)/.test(r.title))continue
  for(const k of hash==='#cliff'?skill?['step','bell']:['step','stone','thud']:['click','gold','pin','bolt','lid'])assert(r.sound[k]>0,name+': no sound '+k)
  await p.locator('#roadTrial '+(skill?'.go':'.tr-quiet')).tap();await p.waitForTimeout(900);assert.notEqual(await p.evaluate(()=>TrialSounds.state.audio),'running',name+': the sound goes on after leaving')
  await p.close();return r.title}
 }
 const jobs=[]
 if(!PART||PART==='1')jobs.push(
  play('cliff tilt','#cliff','phone').then(t=>assert.equal(t,'Safely across')),
  play('cliff doing nothing','#cliff','phone',0).then(t=>assert.equal(t,'Driven back')),
  play('lock tilt','#lockpick','phone').then(t=>assert.equal(t,'The chest is open')))
 if(!PART||PART==='2')jobs.push(
  play('cliff touch','#cliff','touch').then(t=>assert.equal(t,'Safely across')),
  play('lock touch','#lockpick','touch').then(t=>assert.equal(t,'The chest is open')),
  play('cliff website tilt','#cliff','site').then(t=>assert.equal(t,'Safely across')))
 if(!PART||PART==='3')jobs.push((async()=>{
  // An older save: five numbers in counts, a chest waiting, no cliff path yet
  const p=await page('#today',app,()=>{if(!localStorage.getItem('vow.pilgrimage.1')){const d=new Date();localStorage.setItem('vow.pilgrimage.1',JSON.stringify({days:{[[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')]:9000},won:0,armed:false,
   road:{tale:9,past:true,cursor:9000,next:9500,last:7000,omen:0,fortune:0,flags:[{id:3,kind:3,at:7000}],serial:3,cleared:1,counts:[0,1,1,0,0],history:[]}}))}})
  const road=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('vow.pilgrimage.1')).road)
  await p.waitForFunction(()=>document.querySelector('#wvRoadMap .enter'))
  const won=async()=>{for(let i=0;i<300;i++){const t=await p.evaluate(()=>{const g=document.querySelector('#roadTrial .go');if(g.hidden)return '';if(g.textContent==='Try again')g.click();return g.textContent});if(t==='Return to trail')return;await p.waitForTimeout(400)}assert.fail('never won')}
  const enter=()=>p.evaluate(()=>document.querySelector('#wvRoadMap .enter').click())
  await enter();assert.equal(await p.textContent('#trialName'),'Mist-Sealed Hollow');await shot(p,'road-chest')
  await p.locator('#roadTrial .go').tap();await p.evaluate(player,['phone',1])
  await won()
  let r=await road();console.log('after the chest',JSON.stringify(r));assert.equal(r.counts[3],1);assert(r.fortune>=15);assert.equal(r.flags.length,0);assert(!r.xp)
  await p.locator('#roadTrial .go').tap()
  await p.evaluate(()=>dispatchEvent(new CustomEvent('vow:trailSteps',{detail:9600})));r=await road();assert.equal(r.flags[0].kind,5,'the first find is a cliff path');assert(r.cliff)
  await enter();assert.equal(await p.textContent('#trialName'),'The Cliff Path')
  await p.locator('#roadTrial .go').tap();await won()
  r=await road();console.log('after the path',JSON.stringify(r));assert.equal(r.counts[5],1);assert(r.xp>=10&&r.qi>=10);assert.equal(r.flags.length,0);await shot(p,'road-won')
  await p.locator('#roadTrial .go').tap();assert.equal(await p.locator('#roadTrial').count(),0)
  // the normal duel still opens and starts
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('vow.pilgrimage.1'));s.road.flags=[{id:9,kind:1,at:9600}];localStorage.setItem('vow.pilgrimage.1',JSON.stringify(s))});await p.reload({waitUntil:'load'})
  await enter();assert.equal(await p.locator('#trailDuel').count(),1);await p.locator('#trailDuel .tap').click();assert(await p.locator('#trailDuel .track').count());await p.close()
 })())
 const done=await Promise.allSettled(jobs);await b.close()
 for(const d of done)if(d.status==='rejected')console.error(String(d.reason?.message||d.reason).slice(0,400))
 assert.deepEqual(errors,[]);if(done.some(d=>d.status==='rejected'))process.exit(1);console.log('spirit trials ok')
})().catch(e=>{console.error(e);process.exit(1)})
