// Footsteps: a soft sound each time Wukong's foot comes down, chosen by the ground under him and by whether he
// walks or runs. Settings > Footsteps turns it off; the choice is kept in localStorage.wukongSteps, outside
// the save. The steps are cut from ElevenLabs recordings by tools/cut-footsteps.py into art/sfx/steps.m4a.
const Footsteps=(()=>{
 // FOOTSTEP TUNING (0 = silent, 1 = full)
 // From research on real steps: measured on foot, grass is about 20 decibels quieter than a wooden deck and stone
 // about 8. Hayden wanted grass and snow easier to hear, so they are raised here. Notes: docs/HISTORY.md, v90.
 const LOUD={walk:.08,run:.13}
 const GROUND_LOUD={grass:.66,snow:1,dirt:.55,wood:1,stone:.63}
 const OTHER_FOOT={walk:.7,run:.35}     // every second step is softer, so quick little legs don't rattle
 const VARY={pitch:.08,loud:.28}        // no two steps sound quite the same
 const ROAD=[41,27]                     // half the width of the main road and of the side roads
 const YARD=[196,137]                   // half the size of a camp yard
 // How the sound file is laid out; must match tools/cut-footsteps.py.
 const SLOT=.4,TAKES=5,ORDER=['grass','snow','dirt','wood','stone']
 let ctx=null,buffer=null,loading=false,starts=[],last=null,lastTake=-1,count=0,latest=null
 const on=()=>{try{return localStorage.wukongSteps!=='off'}catch{return true}}
 async function load(){
  if(loading||buffer)return;loading=true
  try{
   const res=await fetch('art/sfx/steps.m4a');if(!res.ok)throw 0
   const data=await res.arrayBuffer(),b=await new Promise((ok,no)=>ctx.decodeAudioData(data,ok,no))
   // Phones add a little silence in front, so find where each step really begins.
   const d=b.getChannelData(0),n=ORDER.length*2*TAKES
   starts=Array.from({length:n},(_,i)=>{
    const from=Math.floor(i*SLOT*b.sampleRate),to=Math.min(d.length,from+Math.floor(SLOT*.7*b.sampleRate))
    for(let k=from;k<to;k++)if(Math.abs(d[k])>.006)return Math.max(0,k/b.sampleRate-.004)
    return i*SLOT+.05
   })
   buffer=b
  }catch{setTimeout(()=>{loading=false},15000)}   // no signal: try again later
 }
 // Phones only allow sound after a tap.
 function wake(){
  if(!on())return
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{ctx=new AC()}catch{return}}
  if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{})
  load()
 }
 for(const e of ['pointerdown','pointerup','touchend','keydown'])window.addEventListener(e,wake,{passive:true})
 document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(on())ctx.resume().catch(()=>{})})
 function offRoad(pts,half,x,y){
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];if(Math.min(a.x,b.x)-half>x||Math.max(a.x,b.x)+half<x||Math.min(a.y,b.y)-half>y||Math.max(a.y,b.y)+half<y)continue
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
   if(Math.hypot(x-a.x-dx*t,y-a.y-dy*t)<half)return false
  }
  return true
 }
 const inside=(o,rx,ry,x,y)=>o&&((x-o.x)/rx)**2+((y-o.y)/ry)**2<1
 // What is under his feet: grass, snow, dirt, wood or stone.
 function ground(r){
  if(r.subzone==='underworld')return Underworld.underfoot(r.px,r.py+10)
  if(r.hall||r.subzone)return 'stone'
  const w=r.land?.wild
  if(r.ravine||!w)return 'dirt'
  const x=r.travel?r.px:r.x,y=(r.travel?r.py:r.y)+10
  if(window.SunkWater?.onSpan(w,x,y))return 'wood'
  const steps=[...(w.stairs||[]),...(window.MountainLedge?.list.flatMap(l=>l.stairs)||[])]
  if(steps.some(q=>{const dx=x-q.x,dy=y-q.y,c=Math.cos(q.a),s=Math.sin(q.a);return Math.abs(dx*c+dy*s)<(q.len||90)/2&&Math.abs(dy*c-dx*s)<(q.w||80)/2}))return 'stone'
  const gate=w.features?.find(f=>f.kind==='snow_yardgate')
  if(gate&&Math.abs(x-gate.x)<COURT.half&&y<gate.y&&y>gate.y-COURT.deep)return 'stone'   // Subhuti's paved yard
  const b=r.land.biomeOf(x,y)
  if(b.path==='snowstone')return 'snow'
  const road=(w.bankRoutes||[]).some(t=>!offRoad(t.pts,ROAD[t.spur?1:0],x,y))||inside(w.village,330,225,x,y)||inside(w.yard,246,175,x,y)||(w.courts||[]).some(o=>inside(o,...YARD,x,y))
  if(window.MonkeyVillage?.floorAt(x,y))return 'dirt'
  return road?b.path==='stone'?'stone':'dirt':'grass'
 }
 // Called once a frame.
 function tick(r){
  if(!r||!active||!r.walk||r.dodge){last=null;return}
  const n=WukongForms.stepsTaken(r,formStage)
  if(last===null){last=n;return}
  if(n===last)return
  last=n
  const pace=WukongForms.running(r)?'run':'walk',kind=ground(r)
  latest={kind,pace};count++
  if(!on()||!ctx||ctx.state!=='running'||!buffer)return
  let take=Math.floor(Math.random()*(TAKES-1));if(take>=lastTake)take++;lastTake=take
  const vary=k=>1+(Math.random()*2-1)*k,s=ctx.createBufferSource(),g=ctx.createGain()
  s.buffer=buffer;s.playbackRate.value=vary(VARY.pitch);g.gain.value=LOUD[pace]*(n%2?OTHER_FOOT[pace]:1)*GROUND_LOUD[kind]*vary(VARY.loud)
  s.connect(g);g.connect(ctx.destination);s.start(0,starts[(ORDER.indexOf(kind)*2+(pace==='run'?1:0))*TAKES+take],.32)
 }
 function set(value){try{localStorage.wukongSteps=value?'on':'off'}catch{};if(value)wake()}
 return {on,set,tick,ground,get state(){return {audio:ctx?.state||'none',ready:!!buffer,count,latest,starts}}}
})()
window.Footsteps=Footsteps
