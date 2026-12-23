// Background sound on the first map: a forest track with a breeze over it. The breeze is stronger near the
// lookout. Quieter in fights, silent when paused or on the Today page. Settings > Music and wind turns it off;
// the choice is kept in localStorage.wukongMusic, outside the save.
const GameMusic=(()=>{
 // MUSIC TUNING (0 = silent, 1 = full)
 const FOREST={walk:.55,fight:.28}
 const BREEZE={walk:.28,fight:.1,edge:.8,near:250,far:1100}   // edge: at the lookout, easing off between near and far
 const FADE=1.4                         // seconds to fade between loudness levels
 // The loop inside each file (made by tools/cut-music.py). Different lengths, so the mix keeps changing.
 const tracks=[
  {src:'art/music/mountain.m4a',start:.25,length:23.5,want:()=>run.travel?FOREST.walk:FOREST.fight},
  {src:'art/music/breeze.m4a',start:.25,length:20.5,want:()=>{
   if(!run.travel)return BREEZE.fight
   const L=window.MountainLedge;if(!L)return BREEZE.walk
   const t=Math.max(0,Math.min(1,(BREEZE.far-Math.hypot(run.px-L.LOOKOUT.x,run.py-L.LEDGE.y))/(BREEZE.far-BREEZE.near)))
   return BREEZE.walk+(BREEZE.edge-BREEZE.walk)*t
  }}
 ]
 let ctx=null,quietSince=0,touched=false
 const on=()=>{try{return localStorage.wukongMusic!=='off'}catch{return true}}
 const playing=()=>on()&&!document.hidden&&typeof run!=='undefined'&&!!run&&active&&!!run.land?.wild
 async function load(t){
  if(t.loading)return;t.loading=true
  try{
   const res=await fetch(t.src);if(!res.ok)throw 0
   const data=await res.arrayBuffer(),buf=await new Promise((ok,no)=>ctx.decodeAudioData(data,ok,no)),n=ctx.createBufferSource()
   n.buffer=buf;n.loop=true;n.loopStart=t.start;n.loopEnd=t.start+t.length;n.connect(t.gain);n.start(0,t.start);t.node=n
  }catch{setTimeout(()=>{t.loading=false},15000)}   // no signal: try again later
 }
 function tick(){
  const go=playing()
  if(!ctx){
   if(!go||!touched)return
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
   try{ctx=new AC()}catch{return}
   for(const t of tracks){t.level=0;t.gain=ctx.createGain();t.gain.gain.value=0;t.gain.connect(ctx.destination)}
  }
  if(go){quietSince=0;if(ctx.state!=='running')ctx.resume().catch(()=>{})}
  for(const t of tracks){
   const v=go?t.want():0
   if(v&&!t.node)load(t)
   if(Math.abs(v-t.level)>.015||!v&&t.level){t.level=v;const now=ctx.currentTime;t.gain.gain.cancelScheduledValues(now);t.gain.gain.setTargetAtTime(v,now,FADE/3)}
  }
  // Rest the audio once it has faded out, to save battery.
  if(!go&&ctx.state==='running'){quietSince||=Date.now();if(document.hidden||Date.now()-quietSince>FADE*2000)ctx.suspend().catch(()=>{})}
 }
 // Phones only allow sound after a tap.
 for(const e of ['pointerup','touchend','keydown'])window.addEventListener(e,()=>{touched=true;tick()},{passive:true})
 document.addEventListener('visibilitychange',tick);setInterval(tick,300)
 function set(value){try{localStorage.wukongMusic=value?'on':'off'}catch{};tick()}
 return {on,set,get state(){return {audio:ctx?.state||'none',tracks:tracks.map(t=>[t.src.slice(10),t.level||0,+(t.gain?.gain.value||0).toFixed(2),!!t.node])}}}
})()
window.GameMusic=GameMusic
