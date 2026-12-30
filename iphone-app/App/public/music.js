// Background sound on the first map. Walking: short quiet pieces with a rest of only wind between them, so nothing
// loops for ever. Fights: one steady drum loop that starts quickly, each time at another phrase, and leaves slowly;
// the walking piece then goes on from where it stopped. A breeze lies under it all, stronger near the lookout.
// Silent when paused or on the Today page. Settings > Music and wind turns it off; the choice is kept in
// localStorage.wukongMusic, outside the save. The files are made by tools/cut-flow-music.py and tools/cut-music.py.
const GameMusic=(()=>{
 // MUSIC TUNING (loudness: 0 = silent, 1 = full; times in seconds)
 const WALK={loud:.25,first:3,rest:[20,40],after:5,fadeIn:2.5,fadeOut:.8}   // first: wait before the first piece, rest: wind only between pieces, after: wait after a fight
 const FIGHT={loud:.14,fadeIn:.4,fadeOut:3}
 const BREEZE={walk:.12,fight:.05,edge:.35,near:250,far:1100}   // edge: at the lookout, easing off between near and far
 const FADE=1.4                         // seconds for the breeze, and for all sound when the game is paused
 // Two songs in two halves each, taking turns: Peach Mountain Run (1, 3) and Mountain Orchard (2, 4).
 const PIECES=['walk-1','walk-2','walk-3','walk-4'],SHORT=10   // SHORT: a piece with less than this left is not picked up again after a fight
 // Loops: where the loop starts in the file, its length, and how many equal phrases it can start from.
 const DRUMS={file:'fight',start:.25,length:71.6418,phrases:10},WIND={file:'breeze',start:.25,length:20.5}
 let ctx=null,master=null,open=0,quietSince=0,touched=false,wait=0,piece=null,turn=Math.floor(Math.random()*4),fighting=false
 const on=()=>{try{return localStorage.wukongMusic!=='off'}catch{return true}}
 const playing=()=>on()&&!document.hidden&&typeof run!=='undefined'&&!!run&&active&&!!run.land?.wild
 // A sound file is loaded once; with no signal it is tried again after 15 seconds.
 function load(s){
  if(s.buf||s.loading)return !!s.buf;s.loading=true
  fetch('art/music/'+s.file+'.m4a').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).then(b=>{s.buf=b;s.loading=false}).catch(()=>setTimeout(()=>{s.loading=false},15000))
  return false
 }
 function start(s,from,loud,fade){
  const n=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;n.buffer=s.buf
  if(s.length){n.loop=true;n.loopStart=s.start;n.loopEnd=s.start+s.length}
  g.gain.setValueAtTime(0,now);g.gain.setTargetAtTime(loud,now,fade/3);n.connect(g);g.connect(master);n.onended=()=>g.disconnect();n.start(0,from)
  s.node=n;s.gain=g;s.level=loud;s.began=now-from
 }
 function level(s,loud,fade){if(s.level===loud)return;s.level=loud;const now=ctx.currentTime;s.gain.gain.cancelScheduledValues(now);s.gain.gain.setTargetAtTime(loud,now,fade/3)}
 function stop(s,fade){level(s,0,fade);s.node.stop(ctx.currentTime+fade*1.6);s.node=null}
 function breeze(){
  if(!run.travel)return BREEZE.fight
  const L=window.MountainLedge;if(!L)return BREEZE.walk
  const t=Math.max(0,Math.min(1,(BREEZE.far-L.lookoutGap(run.px,run.py))/(BREEZE.far-BREEZE.near)))
  return Math.round((BREEZE.walk+(BREEZE.edge-BREEZE.walk)*t)*50)/50
 }
 function another(){piece={file:PIECES[turn++%PIECES.length],from:0}}
 function score(){
  const now=ctx.currentTime,fight=!run.travel
  if(load(WIND)){if(WIND.node)level(WIND,breeze(),FADE);else start(WIND,WIND.start,breeze(),FADE)}
  if(!piece)another()
  if(fight){
   if(!fighting){
    fighting=true
    if(piece.node){const at=now-piece.began,left=piece.buf.duration-at;stop(piece,WALK.fadeOut);if(left<SHORT)piece=null;else piece.from=at}
   }
   if(!DRUMS.node&&load(DRUMS))start(DRUMS,DRUMS.start+Math.floor(Math.random()*DRUMS.phrases)*DRUMS.length/DRUMS.phrases,FIGHT.loud,FIGHT.fadeIn)
   return
  }
  if(fighting){fighting=false;wait=now+WALK.after;if(DRUMS.node)stop(DRUMS,FIGHT.fadeOut)}
  if(piece.node){
   if(now-piece.began>=piece.buf.duration){piece=null;wait=now+WALK.rest[0]+Math.random()*(WALK.rest[1]-WALK.rest[0])}   // drops the sound from memory too
  }else if(load(piece)&&now>=wait)start(piece,piece.from,WALK.loud,piece.from?WALK.fadeIn:.1)
  if(piece?.buf)load(DRUMS)              // ready before the first fight
 }
 function tick(){
  const go=playing()
  if(!ctx){
   if(!go||!touched)return
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
   try{ctx=new AC()}catch{return}
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);wait=WALK.first
  }
  if(go){quietSince=0;if(ctx.state!=='running')ctx.resume().catch(()=>{})}
  if(open!==+go){open=+go;const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(open,now,FADE/3)}
  if(go)score()
  // Rest the audio once it has faded out, to save battery. Its clock stops too, so a piece goes on where it was.
  if(!go&&ctx.state==='running'){quietSince||=Date.now();if(document.hidden||Date.now()-quietSince>FADE*2000)ctx.suspend().catch(()=>{})}
 }
 // Phones only allow sound after a tap.
 for(const e of ['pointerup','touchend','keydown'])window.addEventListener(e,()=>{touched=true;tick()},{passive:true})
 document.addEventListener('visibilitychange',tick);setInterval(tick,150)
 function set(value){try{localStorage.wukongMusic=value?'on':'off'}catch{};tick()}
 return {on,set,WALK,get state(){return {audio:ctx?.state||'none',open,time:ctx?.currentTime||0,wait,piece:piece&&{file:piece.file,on:!!piece.node,ready:!!piece.buf,at:piece.node?ctx.currentTime-piece.began:piece.from},drums:{on:!!DRUMS.node,ready:!!DRUMS.buf,from:DRUMS.began},wind:WIND.level||0}}}
})()
window.GameMusic=GameMusic
