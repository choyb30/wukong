// Background sound of the Underworld: a hollow wind that never stops, and now and then, far off, a temple bell, chains
// or whispers, from the left or the right. Silent when paused, in the picture-only modes and on every other map.
// Settings > Music and wind turns it off (the same switch as music.js). The file is made by tools/make-underworld-sounds.py.
window.UnderworldSound=(()=>{
 // UNDERWORLD SOUND TUNING (loudness: 0 = silent, 1 = full; times in seconds). Keep it all low: it is background.
 const WIND={loud:.2,start:.25,length:24}
 // first: earliest and latest it is heard after he arrives, then every so often between `rest`. at: where the takes lie in the file.
 const FAR={
  bell:{loud:.22,first:[4,7],rest:[38,70],at:[[24.8,9]]},
  whispers:{loud:.35,first:[14,20],rest:[22,45],at:[[43.1,5],[48.4,5]]},
  chains:{loud:.3,first:[26,34],rest:[30,60],at:[[34.1,4.2],[38.6,4.2]]}
 }
 const FADE=1.4,GAP=3     // seconds to fade in and out; two far-off sounds never start closer together than GAP
 let ctx=null,master=null,buffer=null,loading=false,wind=null,open=0,quiet=0,touched=false,next={},heard={},free=0
 const here=()=>typeof run!=='undefined'&&!!run&&run.subzone==='underworld'
 const playing=()=>here()&&active&&!document.hidden&&GameMusic.on()
 const between=([a,b])=>a+Math.random()*(b-a)
 function load(){
  if(buffer||loading)return;loading=true
  fetch('art/sfx/underworld.m4a').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).then(b=>{buffer=b;loading=false}).catch(()=>setTimeout(()=>{loading=false},15000))
 }
 function sound(at,length,loud,side,loop){
  const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?.();s.buffer=buffer;g.gain.value=loud;s.connect(g);if(p){p.pan.value=side;g.connect(p);p.connect(master)}else g.connect(master)
  if(loop){s.loop=true;s.loopStart=at;s.loopEnd=at+length;s.start(0,at)}else s.start(0,at,length)
  return s
 }
 function tick(){
  const go=playing()
  if(!ctx){
   if(!go||!touched)return
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
   try{ctx=new AC()}catch{return}
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
  }
  const now=ctx.currentTime
  if(go){quiet=0;if(ctx.state!=='running')ctx.resume().catch(()=>{});load()}
  if(open!==+go){open=+go;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(open,now,FADE/3)}
  if(go&&buffer){
   if(!wind){wind=sound(WIND.start,WIND.length,WIND.loud,0,true);for(const k in FAR)next[k]=now+between(FAR[k].first)}
   for(const k in FAR)if(now>=next[k]&&now>=free){const o=FAR[k];sound(...o.at[Math.floor(Math.random()*o.at.length)],o.loud*(.8+Math.random()*.4),(Math.random()<.5?-1:1)*(.3+Math.random()*.4));heard[k]=(heard[k]||0)+1;next[k]=now+between(o.rest);free=now+GAP}
  }
  if(!go&&ctx.state==='running'){
   quiet||=Date.now()
   if(document.hidden||Date.now()-quiet>FADE*2000){ctx.suspend().catch(()=>{});if(!here()&&wind){wind.stop();wind=null;buffer=null}}   // left the map: the sound is dropped from memory
  }
 }
 for(const e of ['pointerup','touchend','keydown'])window.addEventListener(e,()=>{touched=true;tick()},{passive:true})
 document.addEventListener('visibilitychange',tick);setInterval(tick,150)
 return {get state(){return {audio:ctx?.state||'none',open,ready:!!buffer,wind:!!wind,heard:{...heard},next:{...next}}},FAR,WIND}
})()
