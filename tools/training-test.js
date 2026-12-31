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
 const look=(l,w)=>p.evaluate(([l,w])=>{for(const [id,v] of [['v2LightSel',l],['v2WeatherSample',w]]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change'))}const of=id=>getComputedStyle(document.getElementById(id)).backgroundImage;return of('tgLight')+' / '+(document.body.hasAttribute('data-wet')?of('tgWeather'):'dry')},[l,w])
 const seen=new Set();for(const [l,w] of [['day',''],['sunrise',''],['dusk',''],['night',''],['day','Cloudy'],['day','Rain'],['day','Thunderstorm'],['day','Fog'],['day','Snow']])seen.add(await look(l,w));assert.equal(seen.size,9,'a time of day or weather looks like another');await look('','')
 await p.evaluate(()=>document.body.classList.add('playing'));await p.waitForTimeout(900);assert((await at()).paused,'film goes on during the game')
 await p.evaluate(()=>document.body.classList.remove('playing'));await p.waitForTimeout(1200);assert(!(await at()).paused,'film does not come back')
 const plain=await n.evaluate(()=>({scene:!!document.getElementById('tgScene'),cls:document.body.classList.contains('training'),him:!document.getElementById('v2Movie').hidden}))
 assert(!plain.scene&&!plain.cls&&plain.him&&!n.art.length,'normal Home changed '+JSON.stringify(plain))
 assert.deepEqual(errors,[]);await b.close();console.log('training: all good')})().catch(e=>{console.error(e);process.exit(1)})
