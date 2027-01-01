// Locking the phone or leaving the game puts all sound to sleep, and the sound type keeps the game off the iPhone's list of
// media players (THE SOUND TYPE). Loads before everything that makes sound, so it
// knows every channel (`all`). Coming back, every channel that was awake is asked again until it runs (COMING BACK). Test: tools/sound-rest-test.js
window.SoundRest=(()=>{
 const away=()=>document.hidden||left>0
 const all=new Set(),Real=window.AudioContext||window.webkitAudioContext
 if(Real){
  class Channel extends Real{
   constructor(...a){super(...a);all.add(this);if(away()){were.add(this);super.suspend().catch(()=>{})}}
   resume(){return document.hidden?Promise.resolve():super.resume()}   // nothing may wake up behind a locked screen
   close(){all.delete(this);return super.close()}
  }
  window.AudioContext=Channel
 }
 // THE SOUND TYPE is always 'ambient', whatever a sound asks for. An iPhone lists a page with Web Audio as a media player (Dynamic
 // Island, lock screen) only while its type is 'playback'. Price, agreed with Hayden on 2027-01-01: the silent switch mutes the game.
 try{
  const session=navigator.audioSession
  let proto=session,real;while(proto&&!(real=Object.getOwnPropertyDescriptor(proto,'type')))proto=Object.getPrototypeOf(proto)
  if(real){session.type='ambient';const now=()=>real.get?real.get.call(session):'ambient';Object.defineProperty(session,'type',{configurable:true,enumerable:true,get:now,set(){}})
   window.__wvSession=session}   // kept, or the browser may drop the object and this rule with it
 }catch{}
 // COMING BACK. Seconds he may be away before the Home channel is made anew (a long sleep can leave it dead, as if the app
 // had to be closed fully), seconds a channel is asked again after coming back, and how long before a silent one is replaced.
 const AWAY=60,INSIST=12,PATIENCE=4
 const app=location.protocol==='capacitor:'   // only there may sound start without a touch
 let films=[],left=0,asking=0
 const were=new Set()   // channels that were awake when he left
 function sleep(){
  left||=Date.now();clearInterval(asking)
  for(const c of all)if(c.state!=='closed'){
   if(c.state!=='suspended')were.add(c)   // running, or cut off by iOS a moment before us
   c.suspend().catch(()=>{})
  }
  for(const v of document.querySelectorAll('video,audio'))if(!v.paused&&!v.muted){films.push(v);v.pause()}
 }
 function back(){
  const gone=left?(Date.now()-left)/1000:0;left=0
  if(app&&gone>=AWAY&&were.has(window.__wvUiAudioCtx))renew()
  for(const c of were)c.resume().catch(()=>{})
  // The page is shown again a moment before the iPhone lets the app make sound, so the first try can be refused without
  // a word. Ask until each channel really runs.
  clearInterval(asking)
  const start=Date.now(),clock=new Map(),good=new Map()
  let renewed=false
  asking=setInterval(()=>{
   const past=(Date.now()-start)/1000
   for(const c of were){
    const runs=c.state==='running'&&c.currentTime!==clock.get(c);clock.set(c,c.currentTime)
    good.set(c,runs?(good.get(c)||0)+1:0)
    if(c.state==='closed'||good.get(c)>3)were.delete(c)   // three times in a row: a late 'suspend' can still stop it
    else if(runs)continue
    else if(app&&c===window.__wvUiAudioCtx&&past>PATIENCE&&!renewed){renewed=true;renew()}
    else if(c.state!=='running')c.resume().catch(()=>{})
   }
   if(!were.size||past>INSIST){clearInterval(asking);were.clear()}
  },500)
  for(const v of films.splice(0))if(v.isConnected)v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})
 }
 // A fresh channel for Home, its bells and Focus: all of them build their sound again when theirs is 'closed'.
 function renew(){
  const old=window.__wvUiAudioCtx;if(!old||!Real)return
  were.delete(old);old.close().catch(()=>{})
  Object.defineProperty(old,'state',{get:()=>'closed',configurable:true})   // closing can take a while, or never end
  try{const c=window.__wvUiAudioCtx=new window.AudioContext();were.add(c);c.resume().catch(()=>{})}catch{window.__wvUiAudioCtx=null}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():back())
 addEventListener('pagehide',sleep);addEventListener('pageshow',()=>{if(!document.hidden)back()})
 // An iPhone sometimes hands a channel back that says it is running while its clock stands still, so nothing is heard.
 // A touch restarts such a channel, and so does the wind's own watch on Home (startHomeBreeze in home-ui-v2.js).
 const seen=new WeakMap()
 function check(){
  if(document.hidden)return
  const now=performance.now()
  for(const c of all){
   const s=seen.get(c)
   if(c.state==='running'&&s&&s.time===c.currentTime){if(now-s.at>1000){
    seen.delete(c)   // resume must wait: asked too early it finds the channel still 'running' and does nothing
    const go=()=>{if(!document.hidden&&c.state!=='closed')c.resume().catch(()=>{})}
    c.suspend().then(go,go)
   }}
   else if(c.state==='running')seen.set(c,{time:c.currentTime,at:now});else seen.delete(c)
  }
 }
 let later=0
 for(const e of ['touchend','click'])addEventListener(e,()=>{check();clearTimeout(later);later=setTimeout(check,1100)},{capture:true,passive:true})
 return {all,check}
})()
