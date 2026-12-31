// The ?training test of the Home Screen: film plays, is seen, rests while a menu or the game is open; the normal Home stays as it was.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const open=async q=>{const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message))
  p.art=[];p.on('request',r=>{if(r.url().includes('art/training'))p.art.push(r.url())})
  await p.addInitScript(()=>localStorage.setItem('wukong_intro_home_done','true'));await p.goto('http://localhost:8000/?nosplash'+q);await p.waitForTimeout(3500);await p.evaluate(()=>document.getElementById('firstSteps')?.close());return p}
 const [p,n]=await Promise.all([open('&training'),open('')])
 const at=()=>p.evaluate(()=>({t:TrainingGrounds.film.currentTime,paused:TrainingGrounds.film.paused,seen:!document.querySelector('#tgPicture canvas').hidden,wide:document.documentElement.scrollWidth}))
 await p.waitForTimeout(1500);const a=await at();await p.waitForTimeout(900);const c=await at()
 assert(a.seen&&!a.paused&&c.t!==a.t,'film does not play '+JSON.stringify([a,c]));assert.equal(a.wide,393)
 const look=(l,w)=>p.evaluate(([l,w])=>{for(const [id,v] of [['v2LightSel',l],['v2WeatherSample',w]]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change'))}return new Promise(r=>setTimeout(()=>r(document.getElementById('tgPicture').style.backgroundImage),120))},[l,w])
 const seen=new Set();for(const [l,w] of [['day',''],['sunrise',''],['dusk',''],['night',''],['day','Cloudy'],['day','Rain'],['day','Thunderstorm'],['day','Fog'],['day','Snow']])seen.add(await look(l,w));assert.equal(seen.size,9,'a time of day or weather looks like another');await look('','')
 await p.evaluate(()=>document.body.classList.add('playing'));await p.waitForTimeout(900);assert((await at()).paused,'film goes on during the game')
 await p.evaluate(()=>document.body.classList.remove('playing'));await p.waitForTimeout(1200);assert(!(await at()).paused,'film does not come back')
 // A layer with a blend mode over the film flashed white on Hayden's Mac (2026-12-31).
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#tgScene,#tgScene *')].filter(e=>getComputedStyle(e).mixBlendMode!=='normal').length),0,'a blend layer lies over the film')
 // Tapping him opens the profile.
 await p.evaluate(()=>{document.querySelectorAll('.wvBubble').forEach(e=>e.remove());scrollTo(0,0)})
 const him=await p.evaluate(()=>{const r=document.querySelector('#tgPicture canvas').getBoundingClientRect();return [r.left+r.width*.47,r.top+r.height*.5]})
 await p.touchscreen.tap(...him);await p.waitForTimeout(500)
 assert.equal(await p.evaluate(()=>document.querySelector('.v2-book:not([hidden])')?.dataset.page),'profile','tapping Wukong does not open the profile')
 const plain=await n.evaluate(()=>({scene:!!document.getElementById('tgScene'),cls:document.body.classList.contains('training'),him:!document.getElementById('v2Movie').hidden}))
 assert(!plain.scene&&!plain.cls&&plain.him&&!n.art.length,'normal Home changed '+JSON.stringify(plain))
 assert.deepEqual(errors,[]);await b.close();console.log('training: all good')})().catch(e=>{console.error(e);process.exit(1)})
