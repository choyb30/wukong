// The ?training test of the Home Screen: film plays, is seen, rests while a menu or the game is open; the normal Home stays as it was.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const open=async q=>{const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message))
  p.art=[];p.on('request',r=>{if(r.url().includes('art/training'))p.art.push(r.url())})
  await p.addInitScript(()=>localStorage.setItem('wukong_intro_home_done','true'));await p.goto('http://localhost:8000/?nosplash'+q);await p.waitForTimeout(3500);await p.evaluate(()=>document.getElementById('firstSteps')?.close());return p}
 const [p,n]=await Promise.all([open('&training'),open('')])
 const at=()=>p.evaluate(()=>({t:TrainingGrounds.film.currentTime,paused:TrainingGrounds.film.paused,seen:!document.querySelector('#tgNear>canvas').hidden,wide:document.documentElement.scrollWidth}))
 await p.waitForTimeout(1500);const a=await at();await p.waitForTimeout(900);const c=await at()
 assert(a.seen&&!a.paused&&c.t!==a.t,'film does not play '+JSON.stringify([a,c]));assert.equal(a.wide,393)
 const look=(l,w)=>p.evaluate(([l,w])=>{for(const [id,v] of [['v2LightSel',l],['v2WeatherSample',w]]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change'))}return new Promise(r=>setTimeout(()=>r(document.querySelector('.posts-far').style.backgroundImage),120))},[l,w])
 const seen=new Set();for(const [l,w] of [['day',''],['sunrise',''],['dusk',''],['night',''],['day','Cloudy'],['day','Rain'],['day','Thunderstorm'],['day','Fog'],['day','Snow']])seen.add(await look(l,w));assert.equal(seen.size,9,'a time of day or weather looks like another');await look('','')
 await p.evaluate(()=>document.body.classList.add('playing'));await p.waitForTimeout(900);assert((await at()).paused,'film goes on during the game')
 await p.evaluate(()=>document.body.classList.remove('playing'));await p.waitForTimeout(1200);assert(!(await at()).paused,'film does not come back')
 // A layer with a blend mode over the film flashed white on Hayden's Mac (2026-12-31).
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#tgScene,#tgScene *')].filter(e=>getComputedStyle(e).mixBlendMode!=='normal').length),0,'a blend layer lies over the film')
 // Tilting: the near things move against the far ones, the far painting always covers the page, the rocks reach past its sides, the old mountain stays away.
 const tilt=await p.evaluate(()=>{const t=document.getElementById('today'),m=t.parentElement.getBoundingClientRect(),box=q=>document.querySelector(q).getBoundingClientRect(),out={covers:true,x:[]}
  for(const x of [-1,1])for(const y of [-1,1]){t.style.setProperty('--mx',x);t.style.setProperty('--my',y);const f=box('.posts-far'),r=box('.posts-rocks'),s=box('#tgScene');for(const e of [f,r,s])if(e.left>m.left||e.right<m.right)out.covers=false;if(s.top>m.top)out.covers=false;if(y>0)out.x.push([f.left,box('.posts-pavilion').left,box('#tgNear').left,r.left])}
  t.style.removeProperty('--mx');t.style.removeProperty('--my');out.old=getComputedStyle(t,'::before').display;return out})
 const went=tilt.x[1].map((v,i)=>v-tilt.x[0][i]);assert(tilt.covers&&tilt.old==='none','an edge shows when tilted');assert(went[0]<went[1]&&went[1]<went[2]&&went[2]<went[3],'the layers move as one '+went)
 // The companions: the rabbit moves with the posts, the dragon lies behind Wukong, taps reach them.
 await p.evaluate(()=>{localStorage.setItem('wv.ui.companions.v1','{"focusSessions":10,"active":"jade-rabbit","dragonOn":true}');for(let i=1;i<31;i++)db.days['2001-01-'+String(i).padStart(2,'0')]={paid:1,copper:0,full:1,bonus:0,done:['Exercise'],log:[0,0,0,0,0],goals:db.goals.slice()};persist()});await p.reload();await p.waitForTimeout(3500);await p.evaluate(()=>{document.getElementById('firstSteps')?.close();document.querySelectorAll('.wvBubble').forEach(e=>e.remove());window.pets=[];for(const id of ['v2Companion','v2DragonCompanion'])document.getElementById(id).addEventListener('click',()=>pets.push(id));document.getElementById('tgDragon').getAnimations()[0].currentTime=11500});await p.waitForTimeout(900)
 const spots=await p.evaluate(()=>['v2Companion','v2DragonCompanion'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {in:e.parentElement.id,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}}))
 assert(spots[0].in==='tgNear'&&spots[1].in==='tgDragon'&&spots.every(s=>s.w>20),'companions are missing '+JSON.stringify(spots))
 for(const s of spots)await p.touchscreen.tap(s.x,s.y)
 await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>pets),['v2Companion','v2DragonCompanion'],'a tap does not reach the companions')
 // With the backup notice open he stands below the title all the same.
 const place=await p.evaluate(()=>({low:document.getElementById('v2Hero').offsetTop,his:document.querySelector('#tgNear>canvas').getBoundingClientRect().top-document.getElementById('v2Hero').getBoundingClientRect().top}));assert(place.low>50&&place.his>40,'the notice does not push the scene down '+JSON.stringify(place))
 // Tapping him opens the profile.
 await p.evaluate(()=>{document.querySelectorAll('.wvBubble').forEach(e=>e.remove());scrollTo(0,0)})
 const him=await p.evaluate(()=>{const r=document.querySelector('#tgNear>canvas').getBoundingClientRect();return [r.left+r.width*.47,r.top+r.height*.3]})
 await p.touchscreen.tap(...him);await p.waitForTimeout(500)
 assert.equal(await p.evaluate(()=>document.querySelector('.v2-book:not([hidden])')?.dataset.page),'profile','tapping Wukong does not open the profile')
 // The painted thunderstorm: its sky and lightning come with that weather, on the clock of the thunder, and go with it.
 const storm=()=>p.evaluate(()=>({sky:document.querySelector('.posts-far').style.backgroundImage.includes('posts-far-storm'),bolts:document.getElementById('tgStorm').getAnimations({subtree:true}).map(a=>a.startTime)}))
 const weather=async w=>{await p.evaluate(w=>{const s=document.getElementById('v2WeatherSample');s.value=w;s.dispatchEvent(new Event('change'))},w);await p.waitForTimeout(1500);return storm()}
 const on=await weather('Thunderstorm'),off=await weather('Rain')
 assert(on.sky&&on.bolts.length===3&&on.bolts.filter(t=>t===0).length===2,'no painted storm '+JSON.stringify(on));assert(!off.sky&&!off.bolts.length,'the storm stays '+JSON.stringify(off))
 const plain=await n.evaluate(()=>({scene:!!document.getElementById('tgScene'),cls:document.body.classList.contains('training'),him:!document.getElementById('v2Movie').hidden}))
 assert(!plain.scene&&!plain.cls&&plain.him&&!n.art.length,'normal Home changed '+JSON.stringify(plain))
 assert.deepEqual(errors,[]);await b.close();console.log('training: all good')})().catch(e=>{console.error(e);process.exit(1)})
