// Sound of the storybook: every page and line has its sound, tapping on, switching off, locking and closing. Server on port 8000.
// REC=file.webm records the whole chapter as it sounds (and prints when each page opened).
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),errors=[]
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',...(process.env.REC?{deviceScaleFactor:2,recordVideo:{dir:'/tmp/story-video',size:{width:390,height:844}}}:{})}),p=await ctx.newPage(),born=Date.now();p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});Object.defineProperty(document,'visibilityState',{get:()=>hid?'hidden':'visible'});window.__lock=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}})
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 const st=()=>p.evaluate(()=>{const {ctx,out,...s}=StorySounds.state;return s}),tap=()=>p.mouse.click(195,200)
 try{
  await p.goto(base+'?nosplash#today');await p.waitForFunction(()=>window.StorySounds&&window.SpiritStory&&document.readyState==='complete');await p.waitForTimeout(800)
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()))
  // Every page and every cue a line names exists, and every sound can be made
  assert.deepEqual(await p.evaluate(()=>{const S=StorySounds,bad=[];for(const n in SpiritStory.PAGES)if(!S.CUES[n]||!S.BED[n])bad.push('page '+n);for(const [id,t] of Object.entries(SpiritStory.TALKS)){if(!S.BED[id])bad.push(id);for(const l of t.lines)if(l[3]&&!S.CUES[l[3]])bad.push(l[3])}return bad}),[])
  if(process.env.REC){
   await p.evaluate(()=>{window.__rec=()=>{const S=StorySounds.state,d=S.ctx.createMediaStreamDestination();S.out.connect(d);const m=new MediaRecorder(d.stream,{audioBitsPerSecond:192000}),parts=[];m.ondataavailable=e=>parts.push(e.data);m.start();window.__end=()=>new Promise(ok=>{m.onstop=async()=>{const a=new Uint8Array(await new Blob(parts).arrayBuffer());let t='';for(let i=0;i<a.length;i+=8192)t+=String.fromCharCode(...a.subarray(i,i+8192));ok(btoa(t))};m.stop()})}
    SpiritStory.pages([1,2,3],{done(){SpiritStory.talk('ferryman',()=>SpiritStory.pages([4]))}});__rec()})
   console.log('sound starts at',(Date.now()-born)/1000)
   for(const wait of [7,6,6.5,3,2.5,3.2,4.3,2.6,3,2,2.8,2.5,3.2,2.2,4,4.4,4.2]){await p.waitForTimeout(wait*1000);await tap()}
   await p.waitForTimeout(8500)
   fs.writeFileSync(process.env.REC,Buffer.from(await p.evaluate(()=>__end()),'base64'));await ctx.close();console.log('video',await p.video().path());return
  }
  await p.evaluate(()=>SpiritStory.pages([1,2,3]));await p.waitForFunction(()=>StorySounds.state.wind);await p.waitForTimeout(1300)
  let s=await st();assert.equal(s.audio,'running');assert(!s.water,'no river on page 1');assert(s.counts.turn&&s.counts.bell,JSON.stringify(s.counts))
  await tap();await p.waitForTimeout(500);s=await st();assert.equal(s.now,'2');assert(s.counts.step>=6,'steps '+JSON.stringify(s.counts));assert.equal(s.counts.turn,2)
  await tap();await p.waitForFunction(()=>StorySounds.state.water);console.log('PASS pages: wind, a turned sheet, steps, water by the river')
  await p.evaluate(()=>__lock(true));await p.waitForTimeout(500);assert.notEqual((await st()).audio,'running','awake while locked')
  await p.evaluate(()=>__lock(false));await p.waitForTimeout(3200);assert.equal((await st()).audio,'running','comes back');console.log('PASS asleep while locked, back afterwards')
  await tap();await p.waitForTimeout(1300);s=await st();assert.equal(s.audio,'suspended','rests once closed');console.log('PASS quiet once closed')
  await p.evaluate(()=>SpiritStory.talk('ferryman'));const heard=[]
  for(let i=0;i<18;i++){await p.waitForTimeout(480);heard.push((await st()).now);await tap()}
  s=await st();for(const k of ['splinter','deep','whispers','rope','tear','knock','wood','crack','chime'])assert(s.counts[k],k+' never heard '+JSON.stringify(s.counts))
  assert.equal(heard[0],'knees');assert.equal(heard[17],'vow');console.log('PASS the talk: every sound comes with its line')
  await p.waitForTimeout(1200);await p.evaluate(()=>SpiritStory.talk('fire'));for(let i=0;i<27;i++){await p.waitForTimeout(470);await tap()}
  s=await st();assert.equal(s.now,'hush');assert(s.fire,'the fire burns');assert.deepEqual(s.level,{fire:.17});await p.waitForTimeout(700);await tap();assert.equal((await st()).now,'hush','a tap does not break the silence')
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#storyPage .say')).opacity<.3),true);await p.waitForFunction(()=>StorySounds.state.now==='low',null,{timeout:6000});assert.match(await p.textContent('#storyPage .say'),/waiting on the bank/)
  console.log('PASS the silence: only the fire, then he goes on by himself');await p.evaluate(()=>document.getElementById('storyPage').close())
  await p.waitForTimeout(1200);await p.evaluate(()=>{localStorage.setItem('vow.road.wind','off');SpiritStory.pages([1])});await p.waitForTimeout(500)
  assert.equal((await st()).audio,'suspended','switched off means silent');console.log('PASS the switch of the road turns it off')
  assert.deepEqual(errors,[]);console.log('story sounds: all good')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
