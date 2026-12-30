// Fight sounds: Wukong's swing, his blow landing, the heavy slam, the dodge, and a monkey yelp when he is hit. Before an
// enemy strikes its blade scrapes; hurt, it lets out a short breath; beaten, its body drops. (Growls sounded silly.) A perfect dodge rings.
// Settings > Fight sounds turns them off; the choice is kept in localStorage.wukongFightSounds, outside the save.
// All of them are in art/sfx/fight.m4a, made by tools/make-fight-sounds.py.
const FightSounds=(()=>{
 // FIGHT SOUND TUNING (0 = silent, 1 = full). Hayden wants every sound low, like background.
 const LOUD={swing:.1,hit:.16,heavy:.1,slam:.2,dodge:.1,hurt:.18,warn:.16,grunt:.09,fall:.13,perfect:.13}
 const VARY={pitch:.07,loud:.2}          // no two sound quite the same
 const VOICE=[1.14,1.06,.94,.86,.78]     // pitch of his yelp: Awakening is high, the Monkey King is deep
 const LAST_YELP=.72                     // his yelp when he falls is slower and deeper still
 const HOWL=.05                          // the wolf king's howl, just as low as the rest
 const YELP_GAP=.45                      // seconds before he can yelp again
 const WARN=.42                          // the blade scrapes this many seconds before the blow (a perfect dodge is the last .2)
 const WARN_GAP=.15,GRUNT_GAP=.45        // seconds before the next scrape, and before the same enemy is heard hurt again
 const BIG=.74                           // bosses sound this much deeper
 // Which sounds in the file belong to what; must match the list in tools/make-fight-sounds.py.
 const SLOT=.9,TAKES={swing:[0,1,2],hit:[3,4,5],heavy:[6],slam:[7],dodge:[8,9,10],hurt:[11,12,13,14],warn:[15],grunt:[16,17],fall:[18],perfect:[19]},COUNT=20
 let ctx=null,buffer=null,loading=false,starts=[],who=null,punch=null,landed=false,swing=0,dodge=null,yelped=-9,foes=new Map(),clock=0,warned=-9
 const last={},counts={}
 const on=()=>{try{return localStorage.wukongFightSounds!=='off'}catch{return true}}
 async function load(){
  if(loading||buffer)return;loading=true
  try{
   const res=await fetch('art/sfx/fight.m4a');if(!res.ok)throw 0
   const data=await res.arrayBuffer(),b=await new Promise((ok,no)=>ctx.decodeAudioData(data,ok,no)),d=b.getChannelData(0)
   // Phones add a little silence in front, so find where each sound really begins.
   starts=Array.from({length:COUNT},(_,i)=>{
    const from=Math.floor(i*SLOT*b.sampleRate),to=Math.min(d.length,from+Math.floor(SLOT*.5*b.sampleRate))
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
 function play(kind,rate=1,after=0){
  counts[kind]=(counts[kind]||0)+1
  if(!on()||!ctx||ctx.state!=='running'||!buffer)return
  const list=TAKES[kind];let k=Math.floor(Math.random()*list.length);if(list.length>1&&k===last[kind])k=(k+1)%list.length;last[kind]=k
  const vary=v=>1+(Math.random()*2-1)*v,s=ctx.createBufferSource(),g=ctx.createGain()
  s.buffer=buffer;s.playbackRate.value=rate*vary(VARY.pitch);g.gain.value=LOUD[kind]*vary(VARY.loud)
  s.connect(g);g.connect(ctx.destination);s.start(after?ctx.currentTime+after:0,starts[list[k]],SLOT-.08)
 }
 // From `hurt` in app.js, each time Wukong loses health.
 function yelp(r){
  const now=performance.now()/1000,fell=r.hp<=0
  if(now-yelped<YELP_GAP&&!fell)return
  yelped=now;play('hurt',(VOICE[formStage]||1)*(fell?LAST_YELP:1))
 }
 // For the Spirit Duels (duel-sounds.js): his yelp, `after` seconds from now.
 const cry=(after=0,fell=false)=>play('hurt',(VOICE[formStage]||1)*(fell?LAST_YELP:1),after)
 // Seconds until this enemy's blow comes, or null. While a faker holds his blow there is no scrape, so the ear is never fooled.
 function blow(f){
  if(f.gv)return HavocBoss.tell(f)?0:null                       // the snow camp's guards are heard as their wind-up starts
  if(f.hv)return f.hv.state==='tell'||f.hv.state==='gap'?f.hv.time-f.hv.t:null
  return f.plan&&!(f.hold>0&&onFirstMap())?f.plan.left:null
 }
 function enemies(r){
  for(const f of r.foes||[])if(!foes.has(f))foes.set(f,{hp:f.hp,ready:true,at:-9,left:null,seen:clock})
  for(const [f,m] of foes){
   const deep=f.boss?BIG:1
   if(f.hp<m.hp-.01){
    if(f.hp<=0){if(m.hp>0)play('fall',deep)}
    else if(clock-m.at>GRUNT_GAP){m.at=clock;play('grunt',deep)}
   }
   m.hp=f.hp
   if(!r.foes?.includes(f)){foes.delete(f);continue}
   const now=f.hp>0&&!(f.stunned>0)&&!r.dying?blow(f):null,gone=clock-m.seen
   // An angry boss winds up faster than the clock, so go by how quickly the wind-up is really running out.
   const speed=now&&m.left>now&&gone>0?Math.max(1,Math.min(3,(m.left-now)/gone)):1,left=now===null?null:now/speed
   m.left=now;m.seen=clock
   if(left===null||left>WARN)m.ready=true
   else if(m.ready){m.ready=false;if(clock-warned>WARN_GAP){warned=clock;play('warn',deep)}}
  }
 }
 // Called once a frame: spots a new swing, slam or dodge, and listens to the enemies.
 function tick(r){
  if(!r||!active){who=null;return}
  if(who!==r){foes.clear();warned=-9}
  clock=r.fxTime||0;enemies(r)
  if(who!==r){who=r;punch=r.punch;landed=!!r.punch?.hit;swing=r.swing||0;dodge=r.dodge;return}
  const p=r.punch
  if(p&&p!==punch){play(p.heavy?'heavy':'swing');landed=false}
  if(p?.heavy&&p.hit&&!landed)play('slam')
  punch=p;landed=!!p?.hit&&!!p.heavy
  if((r.swing||0)>swing+.2)play('swing')          // the grown forms swing without a combo
  swing=r.swing||0
  if(r.dodge&&r.dodge!==dodge)play('dodge')
  dodge=r.dodge
 }
 // The Frost Wolf King's howl is made on the spot: two soft voices that rise, hold and fall.
 function howl(){
  if(!on()||!ctx||ctx.state!=='running')return
  const t=ctx.currentTime,out=ctx.createGain(),low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=950;out.connect(low);low.connect(ctx.destination)
  out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(HOWL,t+.35);out.gain.setValueAtTime(HOWL,t+1.1);out.gain.exponentialRampToValueAtTime(.0001,t+2.1)
  for(const [k,v] of [[1,1],[1.007,.6],[2,.16]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),w=ctx.createOscillator(),d=ctx.createGain();g.gain.value=v;o.type='triangle'
   o.frequency.setValueAtTime(230*k,t);o.frequency.exponentialRampToValueAtTime(410*k,t+.55);o.frequency.setValueAtTime(410*k,t+1.1);o.frequency.exponentialRampToValueAtTime(255*k,t+2.1)
   w.frequency.value=5.2;d.gain.value=5*k;w.connect(d);d.connect(o.frequency);o.connect(g);g.connect(out);for(const q of [o,w]){q.start(t);q.stop(t+2.15)}
  }
 }
 function set(value){try{localStorage.wukongFightSounds=value?'on':'off'}catch{};if(value)wake()}
 return {on,set,howl,tick,yelp,cue:play,cry,hit:()=>play('hit'),perfect:()=>play('perfect'),get state(){return {audio:ctx?.state||'none',ready:!!buffer,counts:{...counts},starts}}}
})()
window.FightSounds=FightSounds
