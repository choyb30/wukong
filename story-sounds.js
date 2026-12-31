// Sound of the Spirit Road's storybook (spirit-story.js calls it; Hayden, 2026-12-31: "add sound before I ship"). Under every page lies
// a quiet bed, the hollow wind of the road and dark water where there is a river; on top a few sounds that follow the words: his steps
// and somebody else's behind him, the oar, the breaking boat, the rope, tears, the souls on the new bridge, the vow that cracks. Nobody
// speaks or weeps aloud. Wind, bell, whispers, stream and steps are files the game already has; the rest is made here in code.
// Switch: the sound button of the Spirit Road, or else Home sounds in Settings. Asleep while the phone is locked (sound-rest.js).
// Test: tools/story-sounds-test.js
window.StorySounds=(()=>{
 // ===== STORY SOUND TUNING ===== 0 = silent, 1 = full. Hayden wants every sound low.
 const LOUD={turn:.05,bell:.15,whispers:.13,step:.18,wood:.11,oar:.1,splash:.08,splinter:.13,thud:.16,rope:.09,deep:.045,air:.018,tear:.045,knock:.11,crack:.15,chime:.075,pop:.1,scoff:.05,puff:.07}
 // How loud wind and water lie under each page and under the talk; clear = how open the water sounds (Hz), low is dull and deep.
 // A line may have a bed of its own under the name of its sound (hush = the silence: nothing but the fire)
 const BED={1:{wind:.13,water:0},2:{wind:.11,water:0},3:{wind:.07,water:.10,clear:750},4:{wind:.05,water:.07,clear:600},5:{wind:.04,water:.075,clear:1500},
  fire:{wind:.05,water:.05,clear:600,fire:.09},hush:{fire:.17},low:{wind:.025,water:.03,clear:500,fire:.09},lit:{wind:.035,water:.04,clear:550,fire:.13},oar:{wind:.05,water:.09,clear:900},still:{wind:.03,water:.02,clear:400},act:{wind:.08,water:.05,clear:500},snuff:{wind:.02,water:.02,clear:300},black:{wind:.05,water:.05,clear:400},rise:{wind:.12,water:.17,clear:900},ferryman:{wind:.06,water:.085,clear:650}}
 // What is heard with a page or a line: [sound, seconds after it opens, loudness, side -1 to 1, pitch]. Lines name theirs in TALKS.
 const CUES={
  1:[['bell',1],['whispers',6,.6,-.5]],
  2:[['step',.9],['step',1.55],['step',2.2],['step',2.85],['step',3.35,.5,-.6,.86],['step',3.95,.4,-.7,.84]],         // he stops, somebody else takes two more
  3:[['oar',1,1,.3],['splash',1.75,1,.4],['whispers',2.6,.7,-.6],['oar',4.3,.8,.35,.94],['splash',5.05,.8,.45,.9]],
  4:[['deep',.8,.6]],                                       // the rope is heard when he pulls it (pull)
  5:[['chime',.7],['chime',1.15,.7,0,1.335],['wood',2.2,.7,-.3],['wood',2.85,.6,-.1],['wood',3.5,.45,.15],['wood',4.15,.3,.4],['wood',4.8,.18,.6],['bell',5.4,.7,.5]],
  pop:[['pop',.15],['pop',.4,.5,.2,1.3]],hush:[['pop',1.1,.8],['pop',2.6,.5,.2,1.2]],scoff:[['scoff',.1]],warm:[['chime',.2,.35,0,.75]],low:[],
  oar:[['oar',.4,.8,.3],['oar',1.5,.6,.3,1.06]],still:[['tear',1,.7,.3,.8]],grip:[['rope',.3,.6,.3,.8]],girl:[['step',.3,.35,-.4,1.3],['step',.65,.3,-.35,1.35]],
  steps:[['wood',.3,.8,.6,.85],['wood',1,.9,.45,.85],['wood',1.7,1,.3,.85]],snuff:[['puff',.15],['deep',.5]],black:[['crack',.4,.7],['bell',.8,.8]],rise:[['splash',.3,.9,.4],['splash',1.2,.8,.2,.8],['deep',.6]],
  lit:[],
  // what he does himself (`play`): wood on the fire, a pull at the rope, half a rice cake
  feed:[['wood',.05,.8,.1,.7],['pop',.12,1.2],['pop',.3,.9,.2,.8],['puff',.1,1],['pop',.55,.7,-.2,1.25],['pop',1.1,.5,.1,1.4]],pull:[['rope',.02,1.1],['splash',.5,.25,.1,1.5]],take:[['chime',.1,.5,0,.75],['step',.05,.3,-.2,1.5]],
  cake:[['chime',.6],['chime',1.05,.7,0,1.335]],
  knees:[['splinter',.1],['thud',.3],['splash',.75,.8,.4]],
  clears:[['air',.2],['deep',1.4]],
  souls:[['whispers',.3,.9,-.5]],
  rope:[['rope',.35],['rope',1.25,.7,0,.86]],
  name:[['whispers',.5,.5,-.7]],
  weeps:[['tear',.5,1,.3],['tear',1.7,.8,.35,.9],['tear',2.6,.9,.25,1.1]],
  builds:[['knock',.4,1,.3],['knock',.85,.9,.3,1.05],['rope',1.4,.6,.2,1.1],['knock',2.1,1,.1,.94],['knock',2.55,.9,.1],['knock',3,.8,.1,1.06]],
  cross:[['wood',.3,.9,-.5],['wood',.75,.7,-.4],['wood',1.1,.9,-.25],['wood',1.6,.7,-.1],['wood',1.95,.8,.1],['wood',2.45,.6,.25],['wood',2.9,.5,.4],['wood',3.4,.35,.55],['chime',1.2,.5]],
  vow:[['crack',.5],['crack',.85,.5,.1,1.25],['chime',1.5],['chime',1.95,.7,0,1.335]]}
 const VARY=.04                 // no two sound quite the same
 const FADE=.25                 // seconds in which the sounds of the last page leave when he taps on
 const LATE=2                   // a sound whose file comes in more than this many seconds late is left out
 // How each made sound is made: seconds long, hiss and how fast it fades, how dull (1 = bright), its ring as [pitch in Hz, loudness, seconds to fade]
 const MADE={
  pop:{long:.2,hiss:1.3,fade:.006,dull:.8,ring:[[420,.6,.012],[1650,.35,.006]]},
  scoff:{long:.32,hiss:1,fade:.075,dull:.22,soft:.02,ring:[]},
  puff:{long:.6,hiss:1,fade:.12,dull:.12,soft:.03,ring:[]},
  splash:{long:.7,hiss:1.4,fade:.13,dull:.09,soft:.03,ring:[[210,.25,.08]]},
  thud:{long:.5,hiss:.8,fade:.03,dull:.2,ring:[[68,1.4,.1],[112,.8,.07]]},
  tear:{long:.35,hiss:0,fade:.01,dull:1,soft:.004,ring:[[1180,.8,.06],[1770,.3,.035]]},
  knock:{long:.25,hiss:.8,fade:.004,dull:.6,ring:[[310,1,.04],[720,.6,.022],[1390,.25,.01]]},
  crack:{long:.6,hiss:1.5,fade:.018,dull:.7,ring:[[180,.9,.05],[940,.5,.02],[2350,.3,.012]]},
  chime:{long:2.8,hiss:.03,fade:.01,dull:1,soft:.004,ring:[[587,.8,.8],[1176,.4,.55],[1764,.18,.35]]},
  deep:{long:4.5,hiss:0,fade:1,dull:1,soft:.9,ring:[[65,1,1.5],[98,.55,1.3],[131,.3,1.1]]}}
 // ===============================
 const FILES={far:'art/sfx/underworld.m4a',steps:'art/sfx/steps.m4a',water:'art/sfx/home-stream.m4a'}
 // Where the takes lie in the files: [file, starts, seconds long]. Steps: slots of .4 s, see footsteps.js.
 const TAKES={bell:['far',[24.8],9],whispers:['far',[43.1,48.4],5],step:['steps',[40,41,42,43,44].map(n=>n*.4+.03),.34],wood:['steps',[30,31,32,33,34].map(n=>n*.4+.03),.34]}
 let ctx=null,out=null,group=null,files={},made={},bed={},want=false,ending=0,now='',bedAt=null
 const counts={}
 const on=()=>{try{const kept=localStorage.getItem('vow.road.wind');return kept?kept==='on':window.HomeSounds?.on?.()??true}catch{return true}}
 const vary=()=>1+(Math.random()*2-1)*VARY,rnd=()=>Math.random()*2-1
 function buffer(long,fill){
  const r=ctx.sampleRate,n=Math.ceil(r*long),b=ctx.createBuffer(1,n,r),d=b.getChannelData(0);let top=1e-6
  fill(d,r,n);for(const v of d)top=Math.max(top,Math.abs(v))
  for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/600)/top
  return b
 }
 const ring=m=>buffer(m.long,(d,r,n)=>{let low=0
  for(let i=0;i<n;i++){const t=i/r;low+=(rnd()-low)*m.dull;let v=low*m.hiss*Math.exp(-t/m.fade)
   for(const [pitch,loud,fade] of m.ring)v+=loud*Math.exp(-t/fade)*Math.sin(6.2832*pitch*t)
   d[i]=v*Math.min(1,t/(m.soft||.0008))}})
 // Dry wood or rope under strain: tiny knocks that hurry and slow down again
 const strain=(long,pitch,rate)=>buffer(long,(d,r,n)=>{let next=0,mark=0,a=0
  for(let i=0;i<n;i++){const t=i/r,k=Math.sin(Math.PI*t/long);if(t>=next){a=.5+Math.random()*.5;next=t+1/(rate*(.5+k)+Math.random()*9);mark=i}
   const s=(i-mark)/r;d[i]=a*k*Math.exp(-s/.005)*(Math.sin(6.2832*pitch*s)+.5*Math.sin(6.2832*pitch*2.4*s))}})
 const OWN={
  turn:()=>buffer(.55,(d,r,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const u=i/n,x=rnd();a+=(x-a)*.55;b+=(x-b)*.12;d[i]=(a-b)*(Math.pow(Math.sin(Math.PI*Math.min(1,u*1.15)),2)*.6+.9*Math.exp(-Math.pow((u-.72)/.05,2)))}}),   // a sheet lifts and falls flat
  // Eight seconds of a small fire: a low breath that flickers, fine crackle, now and then a louder snap. Ends as it begins, so it can loop
  fire:()=>buffer(8.2,(d,r,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const t=i/r;a+=(rnd()-a)*.05;b+=(a-b)*.02;d[i]=(a-b)*.5*(.7+.3*Math.sin(t*6.2832*.375)*Math.sin(t*6.2832*1.25))}
   for(let k=0;k<150;k++){const at=Math.floor((.1+Math.random()*7.8)*r),l=Math.pow(Math.random(),4)*.9+.05,f=.0008+Math.random()*.003,p=900+Math.random()*2600;for(let i=0;i<.03*r&&at+i<n;i++){const t=i/r;d[at+i]+=l*Math.exp(-t/f)*(rnd()*.7+Math.sin(6.2832*p*t)*.5)}}}),
  oar:()=>strain(.75,340,38),rope:()=>strain(.7,820,62),
  splinter:()=>buffer(.8,(d,r,n)=>{for(const [at,p,l] of [[0,260,1],[.07,540,.6],[.13,390,.8],[.24,700,.4],[.33,450,.5],[.5,820,.25]])for(let i=0,k=Math.floor(at*r);k+i<n&&i<.12*r;i++){const t=i/r;d[k+i]+=l*(rnd()*1.1*Math.exp(-t/.007)+Math.exp(-t/.022)*Math.sin(6.2832*p*t))}}),
  air:()=>buffer(4,(d,r,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const u=i/n,f=.03+.12*u;a+=(rnd()-a)*f;b+=(a-b)*.02;d[i]=(a-b)*Math.pow(Math.sin(Math.PI*u),2)}})}   // the mist drawing away
 function load(name){
  return files[name]??=fetch(FILES[name]).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).catch(()=>{delete files[name];return null})   // no signal: silent, asked again next time
 }
 function aside(node,pan){if(!pan||!ctx.createStereoPanner)return node.connect(group);const p=ctx.createStereoPanner();p.pan.value=pan;node.connect(p);p.connect(group)}
 function cue([name,after=0,loud=1,pan=0,rate=1]){
  const take=TAKES[name],at=ctx.currentTime+after,mine=group
  const start=(buf,from,long)=>{
   const late=ctx.currentTime-at;if(!buf||mine!==group||late>LATE)return
   const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.playbackRate.value=rate*vary();g.gain.value=LOUD[name]*loud*vary();s.connect(g);aside(g,pan)
   s.start(Math.max(at,ctx.currentTime),from||0,long||buf.duration);counts[name]=(counts[name]||0)+1
  }
  if(take)load(take[0]).then(b=>start(b,take[1][Math.floor(Math.random()*take[1].length)],take[2]))
  else start(made[name]??=MADE[name]?ring(MADE[name]):OWN[name]())
 }
 function lay(kind,file,from,long){   // a loop under everything, started once and only turned up and down
  if(bed[kind])return;const b=bed[kind]={g:ctx.createGain(),f:ctx.createBiquadFilter()};b.g.gain.value=0;b.f.type='lowpass';b.f.frequency.value=kind==='water'?700:7000;b.f.connect(b.g);b.g.connect(out)
  Promise.resolve(kind==='fire'?made.fire??=OWN.fire():load(file)).then(buf=>{if(!buf||bed[kind]!==b){if(bed[kind]===b)delete bed[kind];return}
   const s=b.s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=from;s.loopEnd=Math.min(buf.duration-.05,from+long);s.connect(b.f);s.start(0,from+Math.random()*long*.6);level()})
 }
 function level(){if(!bedAt||!ctx)return;const t=ctx.currentTime
  for(const k of ['wind','water','fire'])if(bed[k]?.s)bed[k].g.gain.setTargetAtTime(bedAt[k]||0,t,.7)
  if(bed.water&&bedAt.clear)bed.water.f.frequency.setTargetAtTime(bedAt.clear,t,1.2)}
 // The book opens (from a tap: a phone only allows sound there).
 function open(){
  want=true;clearTimeout(ending);if(!on())return false
  try{const s=navigator.audioSession;if(s&&s.type!=='playback'&&!document.hidden)s.type='playback'}catch{}   // heard with the silent switch on, like the rest of the game
  if(!ctx||ctx.state==='closed'){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false
   try{ctx=new AC()}catch{return false}
   out=ctx.createGain();out.connect(ctx.destination);group=null;files={};made={};bed={}
  }
  const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(1,t,.05)
  wake();return true
 }
 const wake=()=>{if(ctx&&want&&!document.hidden&&on()&&ctx.state!=='running')ctx.resume().catch(()=>{})}
 // A page or a line comes up. where = its bed, what = its sounds, turn = a sheet is turned.
 function show(where,what,turn){
  now=String(what||where);if(!open())return
  const t=ctx.currentTime,old=group;if(old){old.gain.setTargetAtTime(0,t,FADE/3);setTimeout(()=>old.disconnect(),FADE*4000)}
  group=ctx.createGain();group.connect(out)
  bedAt=BED[what]||BED[where];if(bedAt?.wind)lay('wind','far',.25,24);if(bedAt?.water)lay('water','water',.5,22);if(bedAt?.fire)lay('fire','',.05,8);level()
  if(turn)cue(['turn'])
  for(const c of CUES[what]||[])cue(c)
 }
 // Something he does himself, on top of what is heard already.
 function play(what){if(group&&on())for(const c of CUES[what]||[])cue(c)}
 function close(){
  want=false;now='';bedAt=null;if(!ctx)return
  const c=ctx;if(c.state==='running')out.gain.setTargetAtTime(0,c.currentTime,.18)
  clearTimeout(ending);const rest=again=>{if(want)return;for(const k in bed)try{bed[k].s?.stop()}catch{};bed={};files={};group=null;c.suspend().catch(()=>{});if(again)ending=setTimeout(rest,13000)}   // the big files leave the memory; once more later, as sound-rest.js wakes channels for 12 s after the phone was locked
  ending=setTimeout(()=>rest(true),900)
 }
 document.addEventListener('visibilitychange',wake)
 document.addEventListener('pointerup',wake)      // a first page that opened by itself gets its sound at the first touch
 return {page:n=>show(n,n,true),line:(id,what)=>show(id,what),play,close,CUES,BED,get state(){return {audio:ctx?.state||'none',ctx,out,now,wind:!!bed.wind?.s,water:!!bed.water?.s,fire:!!bed.fire?.s,level:bedAt,counts:{...counts}}}}
})()
