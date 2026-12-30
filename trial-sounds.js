// Sounds of the two tilting encounters on the Spirit Road (spirit-trials.js calls them; Hayden, 2026-12-30).
// Cliff path: the wind of the mountain, which swells with each gust and comes from the side it blows from, his steps on the
// stones, loose stones falling when he slips, a far temple bell at the gate. Lock: the pick clicking round, brighter in the gold,
// pins setting while he holds it there, the bolt, the pick snapping, the lid. The wind and the steps are files the game already has
// (art/music/breeze.m4a, art/sfx/steps.m4a); everything else is made here in code, so nothing to license or load.
// The Home sounds switch in Settings turns them off. Asleep while the phone is locked, like every sound (sound-rest.js).
const TrialSounds=(()=>{
 // ===== TRIAL SOUND TUNING ===== 0 = silent, 1 = full. Hayden wants every sound low.
 const LOUD={step:.1,stone:.16,thud:.2,bell:.09,click:.07,gold:.1,pin:.12,bolt:.2,snap:.17,lid:.12}
 const WIND={calm:.2,coming:.32,gust:.6,muffled:650,open:2600,side:.7}   // loudness between, before and in a gust; how dull or sharp it sounds (Hz); how far to one side
 const CLICK_EVERY=6            // degrees the pick turns from one click to the next
 const CLICK_GAP=.035           // seconds between two clicks at least
 const PINS=4                   // pins heard while one lock is held open
 const VARY=.06                 // no two sound quite the same
 // How each sound is made: seconds long, how much hiss and how fast it fades, and its ring as [pitch in Hz, loudness, seconds to fade]
 const MADE={
  click:{long:.07,hiss:.9,fade:.003,ring:[[1900,.5,.008],[3350,.35,.005]]},
  gold:{long:.12,hiss:.7,fade:.003,ring:[[2600,.6,.022],[4150,.4,.016],[6100,.2,.009]]},
  pin:{long:.2,hiss:1,fade:.004,ring:[[1450,.7,.03],[2980,.5,.022],[5200,.25,.012]]},
  bolt:{long:.5,hiss:1,fade:.012,ring:[[132,1.3,.07],[410,.8,.05],[1170,.4,.045],[2310,.2,.03]]},
  snap:{long:.22,hiss:1.4,fade:.009,ring:[[3900,.8,.05],[5700,.5,.03],[820,.5,.012]]},
  stone:{long:.12,hiss:1,fade:.007,ring:[[980,.7,.012],[1730,.5,.009],[430,.5,.016]]},
  thud:{long:.4,hiss:.8,fade:.03,ring:[[74,1.4,.09],[118,.8,.06]]},
  bell:{long:4,hiss:.05,fade:.01,ring:[[196,.5,1.5],[392,1,1.1],[470,.45,.8],[590,.3,.6],[1010,.18,.3]]}
 }
 let ctx=null,out=null,made={},files={},wind=null,want=false,clicked=0,clickAt=-9,mark=0,foot=0
 const counts={}
 const on=()=>window.HomeSounds?.on?.()??true
 const vary=()=>1+(Math.random()*2-1)*VARY
 function make(name){
  const m=MADE[name],r=ctx.sampleRate,n=Math.ceil(r*m.long),b=ctx.createBuffer(1,n,r),d=b.getChannelData(0);let top=0
  for(let i=0;i<n;i++){
   const t=i/r;let v=(Math.random()*2-1)*m.hiss*Math.exp(-t/m.fade)
   for(const [pitch,loud,fade] of m.ring)v+=loud*Math.exp(-t/fade)*Math.sin(6.2832*pitch*t)
   d[i]=v*Math.min(1,t/.0005);top=Math.max(top,Math.abs(d[i]))
  }
  for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/300)/top
  return b
 }
 // Old wood and iron: a run of tiny knocks that speeds up and slows down
 function creak(){
  const r=ctx.sampleRate,n=Math.ceil(r*.8),b=ctx.createBuffer(1,n,r),d=b.getChannelData(0);let next=0,top=0,a=0
  for(let i=0;i<n;i++){
   const t=i/r;if(t>=next){a=.6+Math.random()*.4;next=t+1/(55+70*Math.sin(t/.8*Math.PI)+Math.random()*12);mark=i}
   const s=(i-mark)/r;d[i]=a*Math.exp(-s/.004)*(Math.sin(6.2832*620*s)+.5*Math.sin(6.2832*1480*s))*Math.sin(Math.PI*t/.8);top=Math.max(top,Math.abs(d[i]))
  }
  for(let i=0;i<n;i++)d[i]/=top
  return b
 }
 function file(name,path){
  if(files[name])return;files[name]={}
  fetch(path).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).then(b=>{files[name].buf=b;if(name==='wind'&&want)blow()}).catch(()=>{delete files[name]})   // no signal: silent, asked again next time
 }
 function play(name,loud=1,after=0,pan=0,rate=1){
  counts[name]=(counts[name]||0)+1
  if(!ctx||ctx.state!=='running'||!on())return
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=made[name]??=name==='lid'?creak():make(name)
  s.playbackRate.value=rate*vary();g.gain.value=LOUD[name]*loud*vary();s.connect(g);aside(g,pan);s.start(ctx.currentTime+after)
 }
 function aside(node,pan){if(!pan||!ctx.createStereoPanner)return node.connect(out);const p=ctx.createStereoPanner();p.pan.value=pan;node.connect(p);p.connect(out)}
 function blow(){
  if(wind||!files.wind?.buf)return
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?.()
  s.buffer=files.wind.buf;s.loop=true;s.loopStart=.25;s.loopEnd=20.75;f.type='lowpass';f.frequency.value=WIND.muffled;g.gain.value=0
  s.connect(f);f.connect(g);if(p){g.connect(p);p.connect(out)}else g.connect(out);s.start(0,.25+Math.random()*15);wind={s,f,g,p}
 }
 // Called from the tap on Begin: a phone only allows sound there.
 function start(kind){
  if(!on())return
  try{const s=navigator.audioSession;if(s&&s.type!=='playback')s.type='playback'}catch{}   // heard with the silent switch on, like the rest of the game
  if(!ctx){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
   try{ctx=new AC()}catch{return}
   out=ctx.createGain();out.connect(ctx.destination)
  }
  const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(1,t)
  if(!document.hidden)ctx.resume().catch(()=>{})
  want=kind==='cliff';foot=clicked=0
  if(want){file('wind','art/music/breeze.m4a');file('steps','art/sfx/steps.m4a');blow()}
 }
 let ending=0
 function stop(){
  want=false;if(!ctx)return
  const c=ctx,w=wind;wind=null;c.state==='running'&&out.gain.setTargetAtTime(0,c.currentTime,.12)
  clearTimeout(ending);ending=setTimeout(()=>{try{w?.s.stop()}catch{};if(!want&&!document.getElementById('roadTrial'))c.suspend().catch(()=>{})},600)
 }
 document.addEventListener('visibilitychange',()=>{if(ctx&&!document.hidden&&on()&&document.getElementById('roadTrial'))ctx.resume().catch(()=>{})})
 // ---- Cliff path. way: -1 or 1 = the way the wind blows, 0 = none; coming: only on its way ----
 function gust(way,coming){
  if(!wind)return
  const t=ctx.currentTime,k=coming?.25:.18
  wind.g.gain.setTargetAtTime(way?coming?WIND.coming:WIND.gust:WIND.calm,t,way?k:.5)
  wind.f.frequency.setTargetAtTime(way&&!coming?WIND.open:WIND.muffled*(way?1.6:1),t,way?k:.5)
  wind.p?.pan.setTargetAtTime(-way*WIND.side,t,.2)
 }
 function walk(steps){   // steps: how many he has taken so far
  const n=Math.floor(steps);if(n<=foot){if(n<foot-1)foot=n;return}
  foot=n;counts.step=(counts.step||0)+1
  const b=files.steps?.buf;if(!b||ctx.state!=='running'||!on())return
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=vary();g.gain.value=LOUD.step*(n%2?.75:1)*vary()
  s.connect(g);g.connect(out);s.start(0,(40+Math.floor(Math.random()*5))*.4+.03,.34)   // the stone steps: slots 40 to 44, see footsteps.js
 }
 function slip(side){play('thud',1);for(let i=0,t=.05;i<9;i++){play('stone',.9*Math.pow(.8,i),t,side*Math.min(.8,.3+i*.07),1.25-i*.05);t+=.06+Math.random()*.13}}
 const gate=()=>play('bell',1)
 // ---- Lock ----
 function pick(turn,good){
  const n=Math.round(turn/CLICK_EVERY),t=performance.now()/1000;if(n===clicked)return
  clicked=n;if(t-clickAt<CLICK_GAP)return
  clickAt=t;play(good?'gold':'click')
 }
 let pins=0
 function hold(part){const n=Math.floor(part*PINS);if(n>pins&&n<PINS)play('pin',1,0,0,.9+n*.1);pins=n}   // each pin a little higher
 function bolt(last){pins=0;play('pin',.9);play('bolt',1,.09);if(last){play('lid',1,.45);play('thud',.6,1.2)}}
 const snap=()=>{pins=0;play('snap');play('click',.8,.16)}
 return {start,stop,gust,walk,slip,gate,pick,hold,bolt,snap,get state(){return {audio:ctx?.state||'none',wind:!!wind,ctx,out,counts:{...counts}}}}
})()
window.TrialSounds=TrialSounds
