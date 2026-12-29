// Bamboo sounds of the Home Screen (Today, the Game start screen and their menus). Only what is painted as
// bamboo makes a sound (Hayden's rule): bamboo buttons and slats knock, never a red button, a stamp, an X or plain words. The scroll
// clacks slat by slat as it opens, a kept vow gets two rising knocks under the vow bell. Silent while playing.
// Everything is made here in code: no sound files, so nothing to license and nothing to load.
// Settings > Bamboo sounds turns them off; the choice is kept in localStorage.wukongHomeSounds, outside the save.
const HomeSounds=(()=>{
 // HOME SOUND TUNING. Hayden wants every sound low, like background (0 = silent, 1 = full).
 const LOUD={tap:.08,keep:.14,undo:.08,slat:.09,unroll:.11}
 // What each sound is made of: [seconds after the start, kind of knock, pitch in Hz, loudness]
 const HITS={
  tap:[[0,'hollow',620,1]],
  keep:[[0,'hollow',500,.8],[.095,'hollow',750,1]],         // a vow is kept; the bell rings over it (playChime in today-feedback.js)
  undo:[[0,'hollow',360,1]],                                // a vow is unticked
  slat:[[0,'slat',1150,1]],                                 // one slat while scrolling
  unroll:[[.03,'slat',1000,.7],[.1,'slat',1180,.8],[.17,'slat',1060,1],[.25,'slat',1240,.9],[.34,'slat',1090,.8],[.45,'slat',1190,.65],[.6,'slat',1020,.5],[.78,'hollow',480,.6]]
 }
 // The two knocks: parts of the ring as [pitch, loudness, seconds to fade], and how much of the hit itself is heard
 const KIND={
  hollow:{at:600,ring:[[1,1,.034],[2.43,.42,.015],[3.92,.2,.008],[6.2,.08,.004]],click:.3},
  slat:{at:1100,ring:[[1,1,.011],[1.52,.6,.009],[2.76,.45,.006],[4.4,.2,.003]],click:.5}
 }
 const VARY={pitch:.035,loud:.15}        // no two knocks quite the same
 const SLAT_GAP=.09                      // seconds between two slats, however fast you scroll
 const LATE=1.2                          // allow waking iPhone audio hardware after unlock/resume
 const BAMBOO=/btn-bamboo|\/slat\d|home-mat/   // the pictures of bamboo; a new one must be added here
 let ctx=null,knocks={},slatAt=-9
 const counts={}
 const on=()=>{try{return localStorage.wukongHomeSounds!=='off'}catch{return true}}
 const home=()=>!document.body.classList.contains('playing')
 // Is this button, or the label on it, painted as bamboo?
 const bamboo=b=>[b,...b.querySelectorAll('.tag')].some(n=>{const s=getComputedStyle(n);return BAMBOO.test(s.borderImageSource+s.backgroundImage)})
 function knock(c,name){
  const k=KIND[name],rate=c.sampleRate,n=Math.ceil(rate*.26),b=c.createBuffer(1,n,rate),d=b.getChannelData(0);let top=0,soft=0
  for(let i=0;i<n;i++){
   const t=i/rate;let v=0
   for(const [pitch,loud,fade] of k.ring)v+=loud*Math.exp(-t/fade)*Math.sin(6.2832*k.at*pitch*t)
   soft+=.35*(Math.random()*2-1-soft)                       // the dry tick of wood on wood
   d[i]=(v+k.click*3*soft*Math.exp(-t/.0018))*Math.min(1,t/.0006);top=Math.max(top,Math.abs(d[i]))
  }
  for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/400)/top
  return b
 }
 // Puts one sound into an audio context at a given time (the preview film uses this too)
 function write(c,name,at,set=knocks){
  const vary=v=>1+(Math.random()*2-1)*v
  for(const [after,kind,pitch,loud] of HITS[name]){
   const s=c.createBufferSource(),g=c.createGain()
   s.buffer=set[kind]??=knock(c,kind);s.playbackRate.value=pitch/KIND[kind].at*vary(VARY.pitch);g.gain.value=LOUD[name]*loud*vary(VARY.loud)
   s.connect(g);g.connect(c.destination);s.start(at+after)
  }
 }
 // Phones only allow sound after a tap, so the scroll that unrolls as the app opens is silent.
 function getSharedCtx(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null
  if(window.__wvUiAudioCtx&&window.__wvUiAudioCtx.state!=='closed')return window.__wvUiAudioCtx
  try{return window.__wvUiAudioCtx=new AC()}catch{return null}
 }
 function wake(){
  if(!on())return
  // Keep playback active even if iOS silent switch is flipped; native AVAudioSession handles mixing with music.
  try{const s=navigator.audioSession;if(s&&s.type!=='playback')s.type='playback'}catch{}
  if(!home())return
  if(!ctx||ctx.state==='closed'){
   ctx=getSharedCtx();if(!ctx)return
   knocks={};for(const k in KIND)knocks[k]=knock(ctx,k)
  }
  if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{})
 }
 function play(name){
  if(!on()||!home()||document.hidden)return
  if(!ctx||ctx.state==='closed')wake()
  if(!ctx)return
  const go=()=>{counts[name]=(counts[name]||0)+1;write(ctx,name,ctx.currentTime)}
  if(ctx.state==='running')return go()
  const asked=performance.now()
  ctx.resume().then(()=>{if(ctx.state==='running'&&performance.now()-asked<LATE*1000)go()}).catch(()=>{})
 }
 function slat(){const now=performance.now()/1000;if(now-slatAt<SLAT_GAP||ctx?.state!=='running')return;slatAt=now;play('slat')}
 const unroll=()=>{if(ctx?.state==='running')play('unroll')}
 for(const e of ['pointerdown','touchend','keydown'])window.addEventListener(e,wake,{passive:true,capture:true})
 // Before the button does its work, because that may redraw the page.
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button,a[href],summary');if(!b||b.disabled||!home())return
  wake();if(ctx&&bamboo(b))play('tap')
 },true)
 document.addEventListener('change',e=>{
  if(e.target.type!=='checkbox'||!e.target.closest('#habits'))return
  wake();if(!e.target.checked)play('undo')                  // ticking is heard from playChime, with every other way to finish a vow
 },true)
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else if(on()&&home())ctx.resume().catch(()=>{})
 })
 window.addEventListener('pageshow',()=>{if(ctx&&on()&&home()&&ctx.state!=='running')ctx.resume().catch(()=>{})})
 function set(value){try{localStorage.wukongHomeSounds=value?'on':'off'}catch{};if(value){wake();play('tap')}}
 return {on,set,slat,unroll,write,LOUD,keep:()=>play('keep'),get state(){return {audio:ctx?.state||'none',counts:{...counts}}}}
})()
window.HomeSounds=HomeSounds
