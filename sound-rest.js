// Locking the phone or leaving the game puts all sound to sleep. Without this an iPhone shows the game on the lock screen
// as if a film were playing: it does that for every page whose sound type is 'playback' (needed so that the silent switch
// does not mute the game) while one of its audio channels is still awake. Loads before everything that makes sound, so it
// knows every channel (`all`). Coming back, the fight and map sounds wake their own channel. Test: tools/sound-rest-test.js
window.SoundRest=(()=>{
 const all=new Set(),Real=window.AudioContext||window.webkitAudioContext
 if(Real){
  class Channel extends Real{
   constructor(...a){super(...a);all.add(this)}
   resume(){return document.hidden?Promise.resolve():super.resume()}   // nothing may wake up behind a locked screen
   close(){all.delete(this);return super.close()}
  }
  window.AudioContext=Channel
 }
 const type=t=>{try{const s=navigator.audioSession;if(s&&s.type!==t)s.type=t}catch{}}
 let films=[],loud=false,home=false   // home: the channel shared by the Home sounds and Focus was awake
 function sleep(){
  home||=['running','interrupted'].includes(window.__wvUiAudioCtx?.state)   // iOS may have cut it off a moment before us
  for(const c of all)if(c.state!=='closed')c.suspend().catch(()=>{})
  for(const v of document.querySelectorAll('video,audio'))if(!v.paused&&!v.muted){films.push(v);v.pause()}
  try{if(navigator.audioSession?.type==='playback'){loud=true;type('ambient')}}catch{}
 }
 function back(){
  if(loud){loud=false;type('playback')}
  if(home){home=false;window.__wvUiAudioCtx?.resume().catch(()=>{})}
  for(const v of films.splice(0))if(v.isConnected)v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})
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
   if(c.state==='running'&&s&&s.time===c.currentTime){if(now-s.at>1000){seen.delete(c);c.suspend().catch(()=>{});c.resume().catch(()=>{})}}
   else if(c.state==='running')seen.set(c,{time:c.currentTime,at:now});else seen.delete(c)
  }
 }
 let later=0
 for(const e of ['touchend','click'])addEventListener(e,()=>{check();clearTimeout(later);later=setTimeout(check,1100)},{capture:true,passive:true})
 return {all,check}
})()
