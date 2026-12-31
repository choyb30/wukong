// Sound of the Spirit Duels (`ambush` in home-ui-v2.js calls it; Hayden, 2026-12-30: "we are in the spirit realm and its slightly eerie
// demonic feeling"). Under everything a hollow wind with far bells, whispers and chains (art/sfx/underworld.m4a, the Underworld's file),
// from the moment the duel opens. The drums start with Begin, swell a little when the spirit gets angry, and stop with the last blow.
// The blows are the approved ones of the map fights (fight-sounds.js), only the clash of a deflect, the Qi Burst, the gong of an angry
// spirit and the end are made here in code. Music and wind: the switch of music.js. Blows: the switch of fight-sounds.js.
// The two loops are cut by tools/cut-flow-music.py from Flow Music takes. Locking the phone puts it all to sleep (sound-rest.js).
// Test: tools/duel-sounds-test.js
window.DuelSounds=(()=>{
 // ===== DUEL SOUND TUNING ===== 0 = silent, 1 = full. Hayden wants every sound low.
 const MUSIC={loud:.12,angry:.16,fadeIn:.5,fadeOut:1.6}       // angry: once the spirit is angry
 const TRACKS={road:{file:'art/music/duel-1.m4a',start:.25,length:50,phrases:10},omen:{file:'art/music/duel-2.m4a',start:.25,length:45.235,phrases:4}}   // omen: the watcher in the clouds; phrases = places it may start from
 const WIND={loud:.16,start:.25,length:24}
 // first: seconds after the duel opens, rest: seconds between two; at: where the takes lie in the file (as in underworld-sound.js)
 const FAR={
  bell:{loud:.2,first:[.8,1.6],rest:[16,26],at:[[24.8,9]]},
  whispers:{loud:.3,first:[6,9],rest:[11,19],at:[[43.1,5],[48.4,5]]},
  chains:{loud:.22,first:[13,18],rest:[18,30],at:[[34.1,4.2],[38.6,4.2]]}
 }
 const LOUD={clash:.15,bright:.16,burst:.22,gong:.17,win:.1,lose:.2},VARY=.05
 const HIT=.11            // seconds from the swing to the blow landing
 // How each sound is made: seconds long, how much hiss and how fast it fades, and its ring as [pitch in Hz, loudness, seconds to fade]
 const MADE={
  clash:{long:.5,hiss:1.1,fade:.012,ring:[[640,.5,.05],[1430,.8,.09],[2310,.7,.075],[3480,.45,.05],[5230,.25,.03]]},
  bright:{long:1.3,hiss:.9,fade:.01,ring:[[880,.5,.2],[1760,.8,.34],[2637,.55,.26],[4190,.3,.14],[6020,.16,.07]]},
  burst:{long:1.7,hiss:1.5,fade:.17,ring:[[58,1.5,.3],[116,1.3,.22],[185,.9,.14],[587,.22,.6],[880,.2,.55],[1175,.16,.5],[1760,.1,.4]]},
  gong:{long:3,hiss:.12,fade:.05,ring:[[98,1.1,1],[147,.8,.9],[156,.7,.8],[233,.6,.6],[311,.45,.45],[466,.3,.3]]},
  win:{long:2.4,hiss:.04,fade:.01,ring:[[587,.8,.7],[880,.7,.6],[1175,.4,.5],[1764,.2,.3]]},
  lose:{long:3.2,hiss:.2,fade:.06,ring:[[73,1.1,1],[110,1,.9],[116.5,.8,.9],[174,.5,.6],[277,.3,.4]]}
 }
 let ctx=null,out=null,track=null,made={},files={},timer=0,ending=0,want=false,playing=null,wind=null,tune=null,next={},free=0,anger=false,deep=1
 const counts={},music=()=>GameMusic.on(),blows=()=>FightSounds.on(),between=([a,b])=>a+Math.random()*(b-a),vary=()=>1+(Math.random()*2-1)*VARY
 function make(name){
  const m=MADE[name],r=ctx.sampleRate,n=Math.ceil(r*m.long),b=ctx.createBuffer(1,n,r),d=b.getChannelData(0);let top=0,low=0
  for(let i=0;i<n;i++){
   const t=i/r;low+=(Math.random()*2-1-low)*(name==='burst'?.25:1);let v=low*m.hiss*Math.exp(-t/m.fade)
   for(const [pitch,loud,fade] of m.ring)v+=loud*Math.exp(-t/fade)*Math.sin(6.2832*pitch*t)
   d[i]=v*Math.min(1,t/.0008);top=Math.max(top,Math.abs(d[i]))
  }
  for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/800)/top
  return b
 }
 function play(name,after=0,rate=1){
  counts[name]=(counts[name]||0)+1
  if(!ctx||ctx.state!=='running'||!blows())return
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=made[name]??=make(name);s.playbackRate.value=rate*vary();g.gain.value=LOUD[name]*vary()
  s.connect(g);g.connect(ctx.destination);s.start(ctx.currentTime+after)
 }
 function file(path){
  if(files[path])return files[path].buf;const f=files[path]={}
  fetch(path).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).then(b=>{f.buf=b}).catch(()=>{if(files[path]===f)setTimeout(()=>{if(files[path]===f)delete files[path]},8000)})   // no signal: silent, asked again
 }
 function sound(buf,at,length,loud,side,loop){
  const s=ctx.createBufferSource(),g=ctx.createGain(),p=side&&ctx.createStereoPanner?ctx.createStereoPanner():null
  s.buffer=buf;g.gain.value=loud;s.connect(g);if(p){p.pan.value=side;g.connect(p);p.connect(out)}else g.connect(out)
  if(loop){s.loop=true;s.loopStart=at;s.loopEnd=at+length;s.start(0,at)}else s.start(0,at,length)
  return s
 }
 const SPIRITS='art/sfx/underworld.m4a'
 function far(k){const o=FAR[k],now=ctx.currentTime;sound(files[SPIRITS].buf,...o.at[Math.floor(Math.random()*o.at.length)],o.loud*(.8+Math.random()*.4),(Math.random()<.5?-1:1)*(.3+Math.random()*.4));counts[k]=(counts[k]||0)+1;next[k]=now+between(o.rest);free=now+3}
 function tick(){
  if(!ctx||!want||document.hidden)return
  if(ctx.state!=='running'){ctx.resume().catch(()=>{});return}
  if(!music())return
  const now=ctx.currentTime
  if(file(SPIRITS)){
   if(!wind){wind=sound(files[SPIRITS].buf,WIND.start,WIND.length,WIND.loud,0,true);for(const k in FAR)next[k]=now+between(FAR[k].first)}
   for(const k in FAR)if(now>=next[k]&&now>=free)far(k)
  }
  const t=TRACKS[tune];if(!file(t.file)||!playing||playing.node)return
  const n=playing.node=ctx.createBufferSource();n.buffer=files[t.file].buf;n.loop=true;n.loopStart=t.start;n.loopEnd=t.start+t.length;n.connect(track)
  track.gain.cancelScheduledValues(now);track.gain.setValueAtTime(0,now);track.gain.setTargetAtTime(anger?MUSIC.angry:MUSIC.loud,now,MUSIC.fadeIn/3)
  n.start(0,t.start+Math.floor(Math.random()*t.phrases)*t.length/t.phrases)
 }
 // The duel opens (from a tap, a phone only allows sound there). size: 1 = the Chieftain, bigger spirits sound deeper.
 function open(kind,size=1){
  tune=kind;anger=false;playing=null;deep=Math.max(.7,Math.min(1.35,1/size**1.4));want=true;clearTimeout(ending)
  if(!music()&&!blows())return
  try{const s=navigator.audioSession;if(s&&s.type!=='playback')s.type='playback'}catch{}   // heard with the silent switch on, like the rest of the game
  if(!ctx){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
   try{ctx=new AC()}catch{return}
   out=ctx.createGain();out.connect(ctx.destination);track=ctx.createGain();track.gain.value=0;track.connect(out)
  }
  const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(0,t);out.gain.setTargetAtTime(1,t,.4)
  if(!document.hidden)ctx.resume().catch(()=>{})
  clearInterval(timer);timer=setInterval(tick,150);tick()
 }
 function begin(){playing={};tick()}
 function hush(){   // the last blow has fallen: the drums leave, the wind stays
  const n=playing?.node;playing=null;if(!n||!ctx)return
  const t=ctx.currentTime;track.gain.cancelScheduledValues(t);track.gain.setTargetAtTime(0,t,MUSIC.fadeOut/3);try{n.stop(t+MUSIC.fadeOut*1.6)}catch{}
 }
 function close(){
  want=false;clearInterval(timer);hush();if(!ctx)return
  if(ctx.state==='running'){out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(0,ctx.currentTime,.15)}
  clearTimeout(ending);ending=setTimeout(()=>{if(want)return;try{wind?.stop()}catch{};wind=null;files={};ctx.suspend().catch(()=>{})},800)   // the big files leave the memory
 }
 // ---- The blows ----
 const cue=(kind,rate,after)=>FightSounds.cue(kind,rate,after)
 const yelp=(after,fell)=>FightSounds.cry(after,fell)
 const swing=()=>cue('warn',deep)                                       // his blade, as he starts a blow
 function strike(perfect,fell){cue('swing');cue('hit',perfect?.92:1,HIT);if(perfect)cue('slam',1.1,HIT);cue(fell?'fall':'grunt',deep,HIT+.05)}
 function miss(fell){cue('swing',.9);cue('hit',.8*deep,HIT*2);yelp(HIT*2+.03,fell)}   // he hits back
 function deflect(perfect,fell){play(perfect?'bright':'clash',0,Math.sqrt(deep));if(perfect){cue('perfect');cue(fell?'fall':'grunt',deep,.12)}}
 function hurt(fell){cue('hit',.8*deep);yelp(.03,fell)}
 function burst(fell){play('burst');cue('slam',.85,.02);cue(fell?'fall':'grunt',deep*.94,.16)}
 function rage(){
  anger=true;play('gong',.35,.8+.2*deep)
  if(!ctx||ctx.state!=='running')return
  if(playing?.node)track.gain.setTargetAtTime(MUSIC.angry,ctx.currentTime,.4)
  if(music()&&files[SPIRITS]?.buf)far('whispers')
 }
 const win=()=>{hush();play('win',.45);play('win',.63,1.335)},lose=()=>{hush();play('lose',.3)}
 return {open,begin,close,swing,strike,miss,deflect,hurt,burst,rage,win,lose,TRACKS,get state(){return {audio:ctx?.state||'none',ctx,out,wind:!!wind,music:!!playing?.node,tune,level:track?.gain.value||0,ready:Object.keys(files).filter(f=>files[f].buf),counts:{...counts}}}}
})()
