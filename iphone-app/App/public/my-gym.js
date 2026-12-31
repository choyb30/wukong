// My gym (Hayden, 2026-12-31): save where the gym is once, and Home shows the training grounds while he is there. A TEST:
// the card in Settings shows with ?gym in the address, in the iPhone app, or once a gym is saved. The button under Wukong
// times a session; Finish ticks his exercise vow, which pays what that vow always pays, nothing more.
// The spot stays in this device's storage. Never send it anywhere, never put a real place in this code (the repository is public), never in a backup.
window.MyGym=(()=>{
 // MY GYM TUNING, in metres and minutes
 const NEAR=150,GONE=250                           // this close = there; this far = gone again (the gap stops it flickering at the edge)
 const EXACT=200                                   // a reading less exact than this can't say that he is there
 const EVERY=2                                     // how often Home looks while it is open
 const REMEMBER=30                                 // opened again this soon after being there: the scene is there at once
 const ANSWER=20,RETRY=30                         // seconds a check may take before it counts as failed; seconds until the next try after a failed or vague one
 const LOST=10,LOST_TRAINING=60                   // minutes since he was last surely there before failed or vague checks end the scene; the second while a session runs
 const TRAIN=30,LAPSE=240                          // minutes that count as training; a session never finished is dropped after this
 const SLOT='wukong.gym.1',app=location.protocol==='capacitor:',bridge=window.webkit?.messageHandlers?.vowWeather
 let gym=null,here=false,busy=false,again=false,looked=0,msg=null
 try{const g=JSON.parse(localStorage.getItem(SLOT));if(g&&Number.isFinite(g.lat)&&Number.isFinite(g.lon))gym=g}catch{}
 const keep=()=>{try{gym?localStorage.setItem(SLOT,JSON.stringify(gym)):localStorage.removeItem(SLOT)}catch{}}
 const say=t=>{if(msg)msg.textContent=t}
 const metres=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(x)))}
 const words=m=>m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(m<10000?1:0)+' km'
 // Reads "-33.8568, 151.2153" (Google Maps, right-click) or a long Google or Apple Maps link.
 function read(text){
  let t=String(text).trim().replace(/[\u2212\u2013]/g,'-');try{t=decodeURIComponent(t)}catch{}
  const n='(-?\\d{1,3}\\.\\d{3,})',m=t.match(RegExp('!3d'+n+'!4d'+n))||t.match(RegExp('[?&](?:q|ll|query|coordinate|destination)='+n+',\\s*\\+?'+n))||t.match(RegExp('@'+n+','+n))||t.match(RegExp('^\\(?'+n+'\\s*[,;\\s]\\s*'+n+'\\)?$'))
  if(!m)return null
  const lat=+m[1],lon=+m[2];return Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null
 }
 // A typed address or the gym's name: Apple finds it in the app, OpenStreetMap on the website. Only what was typed is sent, never where he is.
 async function find(q){
  if(app&&bridge){const l=await bridge.postMessage({action:'search',query:q});return (Array.isArray(l)?l:[]).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map(p=>({...p,name:q+' ('+p.name+')'}))}
  const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000)
  try{const a=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&q='+encodeURIComponent(q),{signal:stop.signal,credentials:'omit'});if(!a.ok)throw {}
   return (await a.json()).map(p=>({name:String(p.display_name||q),lat:+p.lat,lon:+p.lon})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon))}
  finally{clearTimeout(t)}
 }
 // A phone sometimes never answers. Without a limit that one check would block every later one until the app is closed.
 async function locate(){
  let t;try{return await Promise.race([ask(),new Promise((_,no)=>{t=setTimeout(()=>no({late:true}),ANSWER*1e3)})])}finally{clearTimeout(t)}
 }
 async function ask(){
  if(app&&bridge){
   const p=await bridge.postMessage({action:'locate',exact:true})
   if(!Number.isFinite(p?.accuracy))throw {old:true}  // the app from before v209 only knows the kilometre
   return {lat:p.lat,lon:p.lon,off:p.accuracy}
  }
  if(!navigator.geolocation)throw {}
  return new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lon:p.coords.longitude,off:p.coords.accuracy}),no,{enableHighAccuracy:true,timeout:15000,maximumAge:0}))
 }
 const why=e=>e?.old?'The iPhone app needs its update before it can find your gym.':e?.code===1||/denied/i.test(String(e?.message||e))?'Location is switched off for this. Allow it in your phone or browser settings.':'Could not find where you are. Try again in a moment.'
 const scene=()=>window.TrainingGrounds?.show(here)
 const lost=()=>Date.now()-(gym?.seen||0)>(gym?.start?LOST_TRAINING:LOST)*6e4
 const unsure=()=>{looked=Date.now()-EVERY*6e4+RETRY*1e3;if(here&&lost()){here=false;delete gym.seen;keep()}}
 async function look(){
  if(!gym)return
  if(busy){again=true;return}                       // the gym changed meanwhile: look once more after this one
  busy=true;looked=Date.now();const g=gym;say('Checking where you are\u2026')
  try{
   const p=await locate();if(g!==gym)return
   const m=metres(p,gym)
   const sure=p.off<=EXACT
   if(sure&&m<=(here?GONE:NEAR))here=true
   else if(m-p.off>GONE||sure)here=false
   else unsure()
   if(here){if(sure){gym.seen=Date.now();keep()}}else if(gym.seen){delete gym.seen;keep()}
   say(here?'You are at your gym. The training grounds are open.':p.off>EXACT&&m-p.off<=GONE?'Your location is not exact enough. Switch on Precise Location.':'Gym saved. You are about '+words(m)+' away.')
   if(await scene()===false&&here)looked=0          // its pictures did not load: next time again
  }catch(e){if(g===gym){say('Gym saved. '+why(e));unsure();scene()}}
  finally{busy=false;paint();if(again){again=false;look()}}
 }
 // THE BUTTON under Wukong: Start training, then the time and Finish. Both taps must be made at the gym.
 let button=null,note='',noteEnd=0,early=0,working=false
 const passed=()=>gym?.start?(Date.now()-gym.start)/6e4:0
 function tell(t,seconds=5){note=t;noteEnd=Date.now()+seconds*1e3;paint()}
 function paint(){
  if(gym?.start&&(passed()>LAPSE||passed()<0)){delete gym.start;keep()}
  const show=here&&!!window.TrainingGrounds?.on
  if(show&&!button){
   const css=document.createElement('style');css.textContent=`
#gymTrain{position:absolute;z-index:19;left:50%;bottom:14px;transform:translateX(-50%);width:auto;min-width:112px!important;height:34px!important;min-height:0!important;margin:0;padding:0 2px!important;box-sizing:border-box;border:solid transparent;border-width:8px 11px;border-image:var(--bamboo,url(art/btn-bamboo0.webp)) 36 42 36 48 fill/8px 11px;border-radius:0;background:none;box-shadow:none;color:#33200f;text-shadow:0 1px 0 #fbe8b8;font:400 15px/1 'Wukong Wei',Georgia,serif!important;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:10px;font-variant-numeric:tabular-nums}
#gymTrain[hidden]{display:none}
#gymTrain::after{content:"";position:absolute;inset:-14px -16px} /* a finger needs more room than the drawing */
#gymTrain:active{transform:translateX(-50%) scale(.97)}`
   document.head.append(css);button=document.createElement('button');button.type='button';button.id='gymTrain';button.onclick=tap
   document.getElementById('v2Hero')?.append(button)
  }
  if(!button)return
  button.hidden=!show;if(!show)return
  const s=Math.floor(passed()*60),two=n=>String(n).padStart(2,'0'),t=Date.now()<noteEnd?note:working?'Checking\u2026':gym.start?(s>=3600?Math.floor(s/3600)+':':'')+two(Math.floor(s/60)%60)+':'+two(s%60)+'  \u00b7  Finish':'Start training'
  if(button.textContent!==t)button.textContent=t
 }
 async function tap(){
  if(working)return
  if(gym.start&&passed()<TRAIN&&Date.now()>early){early=Date.now()+6e3;return tell(Math.ceil(TRAIN-passed())+' min to go. Tap to stop',6)}
  if(gym.start&&passed()<TRAIN){delete gym.start;keep();early=0;return tell('Stopped',2)}
  working=true;noteEnd=0;paint();const g=gym
  try{
   const p=await locate(),m=metres(p,g);if(g!==gym)return
   if(p.off>EXACT||m>GONE)return tell(p.off>EXACT?'Location not exact enough':'You are not at your gym')
   if(!g.start){g.start=Date.now();keep();return}
   const min=Math.floor(passed());delete g.start;keep()
   const rows=[...document.querySelectorAll('#today #habits [data-record]')],name=r=>r.querySelector('.vowName')?.textContent||''
   // A gym vow first; another way of moving only if there is none, so "Walk the dog" is never ticked by mistake.
   const row=rows.find(r=>ExerciseWords.gym(name(r)))||rows.find(r=>ExerciseWords.test(name(r))),box=row?.querySelector('input[type=checkbox]')
   if(box&&!box.checked&&!box.disabled){row.scrollIntoView({block:'nearest',behavior:'smooth'});box.click()}
   tell(min+' minutes trained',6)
  }catch(e){tell(e?.code===1?'Location is switched off':'Could not find you. Try again')}
  finally{working=false;paint()}
 }
 function save(p){gym={lat:p.lat,lon:p.lon};here=false;keep();buttons();look()}
 function forget(){gym=null;here=false;keep();buttons();say('No gym saved.');scene();paint()}
 let buttons=()=>{}
 function card(){
  const before=document.getElementById('v2BackupCard');if(!before)return
  const css=document.createElement('style');css.textContent=`
#gymCard form{display:flex;gap:8px;margin:10px 0}
#gymCard input{flex:1;min-width:0;font:inherit;font-size:16px;color:inherit;background:rgba(255,255,255,.45);border:1px solid rgba(43,29,20,.35);border-radius:8px;padding:9px 11px}
#gymCard form button{flex:none;width:92px!important;margin:0!important}
#gymSays{min-height:1.4em}
#gymPlaces{display:grid;gap:6px}
#gymPlaces button{width:100%;margin:0;padding:10px 12px;text-align:left;font:500 15px/1.3 'Loadout Sans',system-ui,sans-serif;color:#33200f;background:rgba(255,255,255,.45);border:1px solid rgba(43,29,20,.35);border-radius:8px}`
  document.head.append(css)
  const box=document.createElement('section');box.className='v2-set-card';box.id='gymCard'
  box.innerHTML=`<div class="v2-set-head"><h3>My gym</h3><p>Home turns into the training grounds while you are there. The place is saved on this device only.${app?'':' Addresses are looked up on OpenStreetMap.'}</p></div>
<form><input required autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${app?'Street address and suburb':'Gym name or address'}" aria-label="Name, address or location of your gym"><button class="v2-pill-btn">Find</button></form>
<div id="gymPlaces"></div>
<div class="v2-set-btns"><button type="button" class="v2-pill-btn" id="gymHere">This is my gym</button><button type="button" class="v2-pill-btn" id="gymForget">Forget my gym</button></div>
<p class="v2-set-note" id="gymSays" aria-live="polite"></p>`
  before.before(box);msg=box.querySelector('#gymSays')
  buttons=()=>{box.querySelector('#gymForget').hidden=!gym};buttons();say(gym?'Gym saved.':'No gym saved.')
  const places=box.querySelector('#gymPlaces'),old=()=>gym?' Your old gym is still saved.':''
  let asked=0
  box.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const i=e.target.elements[0],q=i.value.trim(),p=read(q),n=++asked;places.replaceChildren()
   const pick=p=>{asked++;places.replaceChildren();i.value='';i.blur();save(p)}
   if(p)return pick(p)
   if(/^https?:|goo\.gl/i.test(q))return say('That link hides the place. Type the address instead.'+old())
   say('Looking for it\u2026')
   try{
    const list=await find(q);if(n!==asked)return
    if(!list.length)return say('Nothing found. Add the street and the suburb.'+old())
    say('Tap your gym to save it.'+old())
    for(const f of list.slice(0,4)){const b=document.createElement('button');b.type='button';b.textContent=f.name;b.onclick=()=>pick(f);places.append(b)}
   }catch{if(n===asked)say('Could not look it up. Check your connection.'+old())}
  }
  box.querySelector('#gymHere').onclick=async()=>{
   asked++;places.replaceChildren();say('Finding you\u2026');try{const p=await locate();if(p.off>EXACT)return say('Your location is not exact enough. Switch on Precise Location, or paste the place.');save(p)}catch(e){say(why(e))}
  }
  box.querySelector('#gymForget').onclick=()=>{asked++;places.replaceChildren();forget()}
 }
 if(app||gym||/[?&]gym\b/.test(location.search))card()
 const today=document.getElementById('today'),home=()=>!document.hidden&&today&&!today.hidden&&!document.body.classList.contains('playing')
 if(gym&&Date.now()-(gym.seen||0)<REMEMBER*6e4){here=true;scene()}
 const due=ms=>{if(gym&&home()&&Date.now()-looked>ms)look()}
 due(0);setInterval(()=>due(EVERY*6e4),5000);setInterval(()=>{if(gym&&!document.hidden)paint()},500);document.addEventListener('visibilitychange',()=>due(15000))
 return {read,look,get here(){return here}}
})()
