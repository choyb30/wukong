// Home must sound like the weather in the picture, change softly, stay quiet, and keep its breeze when the files are missing.
// Server on port 8000. RECORD=folder writes what each weather sounds like (webm), for a video.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/',REC=process.env.RECORD
async function open(b,{light='day',saved,block}={}){
 const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})).newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(({light,saved})=>{
  localStorage.setItem('wukong_home_ui_v2_prefs',JSON.stringify({light}));if(saved)localStorage.setItem('wukong_home_ui_v2_weather',JSON.stringify(saved))
  let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});Object.defineProperty(document,'visibilityState',{get:()=>hid?'hidden':'visible'})
  window.__lock=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))}
  const R=AudioContext,join=AudioNode.prototype.connect
  window.AudioContext=class extends R{constructor(...a){super(...a);this.ear=this.createAnalyser();this.ear.fftSize=32768;this.tape=this.createMediaStreamDestination()}}
  AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&this.context.ear){join.call(this,this.context.ear);join.call(this,this.context.tape)}return join.call(this,d,...a)}
 },{light,saved})
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 await p.route('**/api.open-meteo.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify({current:p.sky||{weather_code:0}})}))
 if(block)await p.route('**/art/sfx/home-*',r=>r.abort())
 await p.route('**/home-ui-v2.js*',async r=>{const f=await r.fetch(),t=await f.text();await r.fulfill({response:f,body:t.replace("location.protocol==='capacitor:'",'true')})})
 await p.goto(base+'?nosplash#today');await p.waitForFunction(()=>window.PalaceQuests&&window.HomeWeather&&document.readyState==='complete')
 return p
}
const db=p=>p.evaluate(()=>{const c=window.__wvUiAudioCtx;if(!c||c.state!=='running')return -120;const d=new Float32Array(32768);let s=0;c.ear.getFloatTimeDomainData(d);for(const v of d)s+=v*v;return 10*Math.log10(s/32768+1e-12)})
const pick=(p,v)=>p.evaluate(v=>{const s=document.getElementById('v2WeatherSample');s.value=v;s.onchange()},v)
const state=p=>p.evaluate(()=>HomeWeather.state)
const names=s=>Object.entries(s.playing).filter(([,v])=>v>0).map(([k])=>k).sort().join()
const SOUND={Clear:'birds,stream',Cloudy:'birds,stream,wind',Fog:'birds,stream',Rain:'rain',Thunderstorm:'rain,wind',Snow:'hush',Windy:'birds,stream,wind',Heatwave:'birds,cicadas,stream',Freezing:'birds,hush,stream'}
const jobs=[],ONLY=process.env.ONLY   // ONLY=Rain runs one part
const job=(name,o,f)=>(!ONLY||name.includes(ONLY))&&jobs.push(async b=>{const p=await open(b,o);await f(p);assert.deepEqual(p.errors,[],name);console.log('ok '+name);await p.context().close()})
for(const [w,want] of Object.entries({...SOUND,Night:'crickets,stream','Heatwave night':'cicadas,crickets,stream'}))job(w,{light:/night/i.test(w)?'night':'day'},async p=>{
 if(w!=='Night')await pick(p,w.split(' ')[0])
 await p.waitForTimeout(5000);const s=await state(p);assert.equal(names(s),want,w)
 let top=-120,sum=0;for(let i=0;i<8;i++){const v=await db(p);top=Math.max(top,v);sum+=v/8;await p.waitForTimeout(350)}
 console.log('   '+w,'mean',sum.toFixed(1),'top',top.toFixed(1),'dB');assert(top<-24,w+' too loud '+top);assert(sum>-52,w+' silent '+sum)
 if(REC){
  const secs=w==='Thunderstorm'?26:w==='Heatwave'||w==='Freezing'?20:14
  const data=await p.evaluate(async secs=>{
   while(performance.now()/1000%11>.05||performance.now()/1000%11<0)await new Promise(r=>setTimeout(r,15))   // the picture is filmed from the same moment
   const m=new MediaRecorder(__wvUiAudioCtx.tape.stream,{audioBitsPerSecond:192000}),parts=[];m.ondataavailable=e=>parts.push(e.data);m.start();await new Promise(r=>setTimeout(r,secs*1000));await new Promise(r=>{m.onstop=r;m.stop()})
   const a=new Uint8Array(await new Blob(parts).arrayBuffer());let s='';for(let i=0;i<a.length;i+=8000)s+=String.fromCharCode(...a.subarray(i,i+8000));return btoa(s)},secs)
  fs.mkdirSync(REC,{recursive:true});fs.writeFileSync(REC+'/'+w+'.webm',Buffer.from(data,'base64'));if(w==='Thunderstorm')console.log('   claps heard',(await state(p)).thunder)
 }
})
job('real weather and wind',{saved:{name:'Test',lat:'1.00',lon:'2.00',kind:'Clear',time:0}},async p=>{
 for(const [sky,weather,wind] of [[{weather_code:63,wind_speed_10m:10,wind_gusts_10m:20},'Rain',''],[{weather_code:0,wind_speed_10m:45,wind_gusts_10m:70},'Clear','heavy'],[{weather_code:3,wind_speed_10m:25,wind_gusts_10m:30},'Cloudy','fresh']]){
  p.sky=sky;await p.evaluate(()=>{const a=JSON.parse(localStorage.wukong_home_ui_v2_weather);a.time=0;localStorage.wukong_home_ui_v2_weather=JSON.stringify(a)});await p.reload();await p.waitForFunction(()=>window.PalaceQuests&&document.readyState==='complete');await p.evaluate(()=>window.dispatchEvent(new Event('online')));await p.waitForTimeout(1500)
  assert.deepEqual(await p.evaluate(()=>[document.body.dataset.weather,document.body.dataset.wind||'']),[weather,wind])
 }
})
// [weather code, degrees, light, hour] -> what it is called and which film of small Wukong plays. Hot rain is just rain; after dark 28 degrees are enough.
job('films from the real temperature',{saved:{name:'Test',lat:'1.00',lon:'2.00',kind:'Clear',time:0}},async p=>{
 let films=[];p.on('request',r=>{const m=r.url().match(/home-ui\/([a-z-]+)\.mp4/);if(m)films.push(m[1])})
 for(const [code,temp,light,hour,want,film] of [[0,34,'day',13,'',''],[0,36,'day',13,'heat','awakening-heat'],[63,38,'day',13,'',''],[0,29,'night',23,'heat','awakening-heat-sleep'],[0,27,'night',23,'','living-sleep'],[0,9,'day',13,'',''],[2,8,'day',13,'cold','awakening-cold'],[0,-3,'night',23,'cold','awakening-cold-sleep'],[73,'','day',13,'cold','awakening-cold']]){
  p.sky={weather_code:code,temperature_2m:temp===''?undefined:temp};await p.evaluate(()=>{const a=JSON.parse(localStorage.wukong_home_ui_v2_weather);a.time=0;localStorage.wukong_home_ui_v2_weather=JSON.stringify(a)})
  await p.addInitScript(([l,h])=>{localStorage.setItem('wukong_home_ui_v2_prefs',JSON.stringify({light:l}));Date.prototype.getHours=()=>h},[light,hour]);await p.reload();await p.waitForFunction(()=>window.PalaceQuests&&window.HomeTemps&&document.readyState==='complete');await p.evaluate(()=>window.dispatchEvent(new Event('online')));await p.waitForTimeout(2600)
  const name=`${code} at ${temp}, ${light}`;assert.equal(await p.evaluate(()=>HomeTemps.now),want,name);assert.equal(await p.evaluate(()=>getComputedStyle(document.getElementById('v2HeatSun')).display),want==='heat'&&light==='day'?'block':'none',name+' sun')
  if(film)assert.equal(films.at(-1),film,name);else assert(!/heat|cold/.test(films.at(-1)),name+' '+films.at(-1))
  if(want&&temp!=='')assert.match(await p.evaluate(()=>document.getElementById('v2Weather').textContent),want==='heat'?/Heatwave, \d+/:/Freezing cold, -?\d+/)
 }
 await pick(p,'Rain');await p.waitForTimeout(1500);assert.equal(await p.evaluate(()=>HomeTemps.now),'','gone with the rain');assert(!/heat|cold/.test(films.at(-1)),'the usual film is back')
})
job('soft change, game, lock',{},async p=>{
 await pick(p,'Clear');await p.waitForTimeout(3500);await pick(p,'Rain');await p.waitForTimeout(900);let s=await state(p);assert('birds' in s.playing&&s.playing.rain>0,'both sound during the change')
 await p.waitForTimeout(13500);s=await state(p);assert.equal(Object.keys(s.playing).join(),'rain','the old weather is gone')
 await p.evaluate(()=>document.getElementById('v2Weather').showModal());await p.waitForTimeout(1300);assert.equal((await state(p)).on,true,'sounds while the weather sheet is open');await p.evaluate(()=>document.getElementById('v2Weather').close())
 await p.evaluate(()=>__lock(true));await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>__wvUiAudioCtx.state),'suspended','asleep when locked')
 await p.evaluate(()=>__lock(false));await p.waitForTimeout(2500);assert(await db(p)>-50,'back after the lock');assert.equal(names(await state(p)),'rain')
 await p.evaluate(()=>{location.hash='#game'});await p.waitForTimeout(1000);assert.equal((await state(p)).on,false,'silent on the game page')
 await p.waitForTimeout(20500);s=await state(p);assert.equal(s.memory.length,0,'out of memory')
 await p.evaluate(()=>{location.hash='#today'});await p.waitForTimeout(3000);assert.equal(names(await state(p)),'rain','comes back from the game')
})
job('files missing: the breeze stays',{block:true},async p=>{await pick(p,'Rain');await p.waitForTimeout(3500);assert.equal(names(await state(p)),'');assert(await db(p)>-55,'breeze '+await db(p))})
;(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--autoplay-policy=no-user-gesture-required']})
 try{let bad=0;await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()(b).catch(e=>{bad++;console.error('FAILED',e.message)})}));if(bad)throw Error(bad+' failed');console.log('Home weather: all passed')}finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
