// My gym: the card, the paste box, there and gone again, bad readings, opening it again, erase, and that nothing leaves the device. Made-up places only.
const {chromium}=require('playwright'),assert=require('assert'),SHOTS=process.env.SHOTS
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[],sent=[]
 const GYM={latitude:10.12345,longitude:20.54321},off=m=>({latitude:GYM.latitude+m/111195,longitude:GYM.longitude})
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block',deviceScaleFactor:SHOTS?2:1,permissions:['geolocation'],geolocation:{...off(5000),accuracy:20}})
 await c.addInitScript(()=>localStorage.setItem('wukong_intro_home_done','true'))
 const open=async q=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.art=[];p.on('request',r=>{const u=r.url();if(u.includes('art/training'))p.art.push(u);if(/10\.12|20\.54/.test(u+(r.postData()||'')))sent.push(u)})
  await p.goto('http://localhost:8000/?nosplash'+q);await p.waitForTimeout(3000);await p.evaluate(()=>document.getElementById('firstSteps')?.close());return p}
 const state=p=>p.evaluate(()=>{const m=document.getElementById('tgScene');return {on:TrainingGrounds.on,cls:document.body.classList.contains('training'),shown:!!m&&getComputedStyle(m).display!=='none',old:getComputedStyle(document.getElementById('today'),'::before').display!=='none',pet:document.getElementById('v2Companion').parentElement.id,film:!document.getElementById('v2Movie').hidden,says:document.getElementById('gymSays')?.textContent}})
 const at=async(p,m,accuracy=20)=>{await c.setGeolocation({...off(m),accuracy});await p.evaluate(()=>MyGym.look());await p.waitForTimeout(3200);return state(p)}
 const plain=await open('');assert.equal(await plain.locator('#gymCard').count(),0,'the card shows without ?gym');assert(!plain.art.length);await plain.close()
 const p=await open('&gym'),first=await state(p);assert(!first.on&&first.film&&!p.art.length)
 assert.deepEqual(await p.evaluate(()=>['10.12345, 20.54321','(-10.12345, 20.54321)','https://www.google.com/maps/place/X/@1.111,2.222,17z/data=!3d10.12345!4d20.54321','https://maps.apple.com/?ll=10.12345,20.54321','hello','99.12345, 20.5','12, 13'].map(t=>{const r=MyGym.read(t);return r&&r.lat+' '+r.lon})),['10.12345 20.54321','-10.12345 20.54321','10.12345 20.54321','10.12345 20.54321',null,null,null])
 const type=async t=>{await p.evaluate(t=>{const f=document.querySelector('#gymCard form');f.elements[0].value=t;f.requestSubmit()},t);await p.waitForTimeout(1500);return state(p)}
 // Hayden, 2026-12-31: home was saved as the gym, then an address was typed and refused, and the training grounds stayed.
 await c.route('**/nominatim.openstreetmap.org/**',r=>r.fulfill({json:/nowhere/.test(r.request().url())?[]:[{display_name:'Made Up Gym, 1 Test Street, Testville',lat:'10.12345',lon:'20.54321'},{display_name:'Made Up Gym, Othertown',lat:'11.5',lon:'20.5'}],headers:{'access-control-allow-origin':'*'}}))
 const home=off(5000);await type(home.latitude+', '+home.longitude);await p.waitForTimeout(2500);assert((await state(p)).on)
 assert(/link hides.*still saved/.test((await type('https://maps.app.goo.gl/abc')).says));assert(/Nothing found.*still saved/.test((await type('nowhere')).says))
 assert(/Tap your gym.*still saved/.test((await type('Made Up Gym')).says));assert.equal(await p.locator('#gymPlaces button').count(),2)
 if(SHOTS){await p.evaluate(()=>document.querySelector('#wvCog').click());await p.waitForTimeout(1000);await p.evaluate(()=>document.getElementById('gymCard').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:SHOTS+'/address.png'});await p.keyboard.press('Escape')}
 await p.evaluate(()=>document.querySelector('#gymPlaces button').click());await p.waitForTimeout(3000);const moved=await state(p);assert(!moved.on&&!moved.shown&&/5\.0 km/.test(moved.says),'the old gym stays '+JSON.stringify(moved))
 await p.evaluate(()=>document.getElementById('gymForget').click());await p.reload();await p.waitForTimeout(3000);await p.evaluate(()=>document.getElementById('firstSteps')?.close())
 const far=await type('10.12345, 20.54321');assert(!far.on&&/5\.0 km/.test(far.says),far.says)
 const shot=async(n,settings)=>{if(!SHOTS)return;if(settings){await p.evaluate(()=>{document.getElementById('v2SettingsBtn')?.click();document.querySelector('[data-open=settings],#wvCog')?.click()});await p.waitForTimeout(1200);await p.evaluate(()=>document.getElementById('gymCard').scrollIntoView({block:'center'}));await p.waitForTimeout(500)}await p.screenshot({path:SHOTS+'/'+n+'.png'})}
 await shot('1-away')
 const vague=await at(p,0,2000);assert(!vague.on&&/exact/.test(vague.says),'a vague reading counts '+vague.says)
 const near=await at(p,60);assert(near.on&&near.cls&&near.shown&&!near.old&&near.pet==='tgNear'&&!near.film,'not there '+JSON.stringify(near));await shot('2-there')
 assert((await at(p,200)).on,'flickers at the edge');assert((await at(p,900,3000)).on,'a vague reading ends it')
 const gone=await at(p,600);assert(!gone.on&&!gone.cls&&!gone.shown&&gone.old&&gone.film&&gone.pet===first.pet,'the mountain is not back '+JSON.stringify(gone));await shot('3-gone')
 const back=await at(p,30);assert(back.on&&back.shown&&back.pet==='tgNear','not there a second time')
 await p.waitForTimeout(500);assert(await p.evaluate(()=>!TrainingGrounds.film.paused),'the film stands still')
 const again=await open(''),s=await state(again);assert(s.on&&/at your gym/.test(s.says),'not there when opened again '+JSON.stringify(s));await again.close()
 // The button: start, too early, finish after 30 minutes ticks the exercise vow once, away from the gym it is refused, an old session is dropped.
 const word=()=>p.evaluate(()=>{const e=document.getElementById('gymTrain');return e.hidden?'':e.textContent}),tap=async()=>{await p.locator('#gymTrain').tap();await p.waitForTimeout(900);return word()}
 const vow=()=>p.evaluate(()=>[...document.querySelectorAll('#habits [data-record]')].map(r=>+r.querySelector('input').checked).join('')),ago=min=>p.evaluate(min=>{const g=JSON.parse(localStorage.getItem('wukong.gym.1'));window.__skip=(window.__skip||0)+min*6e4;if(!window.__now){window.__now=Date.now;Date.now=()=>__now()+__skip}},min)
 await p.evaluate(()=>{document.querySelectorAll('.wvBubble').forEach(e=>e.remove());for(const [id,v] of [['v2LightSel','day']]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change'))}});await p.waitForTimeout(1200)
 assert.equal(await word(),'Start training');await shot('5-button');assert(/00:0\d/.test(await tap()));assert(/30 min to go/.test(await tap()));assert.equal(await vow(),'00000')
 await ago(24);await p.waitForTimeout(700);assert(/^24:/.test(await word()),await word());await shot('6-timer')
 await ago(10);await c.setGeolocation({...off(900),accuracy:20});await p.waitForTimeout(300)
 const refused=await p.evaluate(()=>{document.getElementById('gymTrain').click();return new Promise(r=>setTimeout(()=>r([document.getElementById('gymTrain').textContent,!!JSON.parse(localStorage.getItem('wukong.gym.1')).start]),900))});assert(refused[1]&&await vow()==='00000','counted away from the gym '+refused)
 await at(p,20);await p.waitForTimeout(5200);const done=await tap();assert(/3\d minutes trained/.test(done),done);assert.equal(await vow(),'01000');await shot('7-done')
 await p.waitForTimeout(6000);await tap();await ago(300);await p.waitForTimeout(700);assert.equal(await word(),'Start training','an old session goes on')
 await shot('4-settings',true)
 await p.evaluate(()=>document.getElementById('gymForget').click());await p.waitForTimeout(2500);const no=await state(p);assert(!no.on&&no.says==='No gym saved.'&&await p.evaluate(()=>!localStorage.getItem('wukong.gym.1')))
 await c.clearPermissions();assert(/switched off/.test((await type('10.12345, 20.54321')).says))
 assert.deepEqual(sent,[],'the gym left the device');assert.deepEqual(errors,[]);await b.close();console.log('my gym: all good')})().catch(e=>{console.error(e);process.exit(1)})
