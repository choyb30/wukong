// WV_MOUNTAIN_TRIO_2
let wvSavedRoad
window.addEventListener('wv:roadAward',()=>{wvSavedRoad=undefined})
window.addEventListener('storage',()=>{wvSavedRoad=undefined})
function wvRoadReward(today){
 try{
   const r=wvSavedRoad??=(JSON.parse(localStorage.getItem('vow.pilgrimage.1'))?.road||{})
   const n=today?(r?.qiDay===key()?r.qi:0):r?.xp
   return Number.isSafeInteger(n)&&n>0?n:0
 }catch{return 0}
}
// WV_HEALTH_POWER_1
const WVHealthPower=(()=>{
 let date='',exercise=false,sleep=false
 function live(){return date===new Date().toDateString()}
 window.addEventListener('vow:dailyPower',({detail:v})=>{
  date=new Date().toDateString()
  exercise=Number.isFinite(v?.exercise)&&v.exercise>=30
  sleep=Number.isFinite(v?.sleep)&&v.sleep>=420
  window.dispatchEvent(new Event('vow:powerChanged'))
 })
 return {workout:()=>exercise&&live(),rested:()=>sleep&&live()}
})()
// Focus rewards, the same on the website and in the iPhone app ('capacitor:'). Sessions are started by quiet-focus.js on
// the website and by the app's own companion.js on the iPhone. Historical awards travel with saves.
const VowFocus = (() => {
 const store='vow.focus.v1', native=['https:','http:','capacitor:'].includes(location.protocol)
 const tier=m=>[m,m>=25?15:0,0,0]
 let state={},notice='',until=0
 try{if(native)state=JSON.parse(localStorage.getItem(store))||{}}catch{}
 function save(){try{localStorage.setItem(store,JSON.stringify(state))}catch{console.warn('Focus storage unavailable')}}
 function announce(text,type){
   notice=text;until=Date.now()+4300
   window.dispatchEvent(new CustomEvent('wukong:focus-'+type,{detail:{...state}}))
   paint()
 }
 function settle(){
   const now=Date.now()
   if(state.end && now>=state.end){
     const end=state.end, qualifies=state.minutes>=25 && state.verified===true
     delete state.end;delete state.verified
     if(qualifies){
       const midnight=new Date(end);midnight.setHours(24,0,0,0)
       delete state.broken
       Object.assign(state,{balanced:true,rate:15,power:0,expires:midnight.getTime()})
     }
     save()
     announce(qualifies&&state.expires>now?'Enlightened Mind · +15% XP & Qi until midnight':'Session complete','completed')
   }
   if(state.broken && state.broken!==key()){
     delete state.broken;save();announce('The Golden Band loosens · New day','reset')
   }
   return state
 }
 function start(minutes,end,verified=true){
   state.verified=verified
   state.minutes=minutes;state.end=end;save();settle()
 }
 function stop(at){
   if(!state.end)return
   if(at>=state.end){settle();return}
   state={minutes:state.minutes,broken:key()};save()
   announce('Vow broken · Golden Band tightened','broken')
 }
 function rate(){
   settle()
   return state.broken?-20:state.expires>Date.now()&&state.balanced&&state.rate===15?15:0
 }
 function combat(direction){return direction===1&&WVHealthPower.workout()?1.15:1}
 function award(n){return Math.round(n*(100+rate())/100)}
 function paidCheck(d,kind){
   const r=rate();if(!r)return 10
   const raw=10*r+(Number.isInteger(d[kind])&&Math.abs(d[kind])<=50?d[kind]:0)
   const extra=Math.round(raw/100)
   d[kind]=raw-extra*100
   return 10+extra
 }
 function value(d,name){return d.focusChecks?.find(x=>x[0]===name)?.[1]??10}
 function earned(d){return d.done.reduce((s,name)=>s+value(d,name),0)}
 function check(d,name){
   if(!native&&!d.focusChecks)return
   if(!d.focusChecks?.some(x=>x[0]===name)){
     const paid=paidCheck(d,"focusXpFraction")
     ;(d.focusChecks??=[]).push([name,paid])
   }
 }
 function paint(){
   const anchor=document.getElementById('v2BandBuffs')
   if(!anchor)return
   let tag=document.getElementById('focusBandMark')
   if(!tag){
     tag=document.createElement('div');tag.id='focusBandMark'
     tag.style.cssText="width:fit-content;max-width:96%;margin:4px auto 0;padding:4px 12px;color:#fff1ca;font:600 13px/1.25 'Loadout Sans',system-ui;clip-path:polygon(2% 0,100% 3%,98% 96%,0 100%);text-shadow:0 1px 2px #23190e"
     anchor.after(tag)
   }
   const r=rate(), mins=Math.max(0,Math.ceil((state.expires-Date.now())/60000))
   const text=Date.now()<until?notice:r<0?'Tightened Band · −20% XP & Qi':r>0?'Enlightened · +'+r+'% XP & Qi · '+mins+'m':''
   tag.hidden=!text
   if(tag.textContent!==text)tag.textContent=text
   tag.style.background=r<0?'#8e3026ed':'#224e39ed'
   const art=document.getElementById('v2Stage')
   art?.classList.toggle('focusJade',r>0)
 }
 if(native){
   const style=document.createElement('style')
   style.textContent='#today #v2Stage.focusJade :is(#v2Movie,#v2StaticForm){filter:drop-shadow(0 0 5px #e8c76280) drop-shadow(0 0 9px #76d7a561)}'
   document.head.append(style)
   setInterval(()=>{if(!document.hidden){settle();paint()}},1000)
   document.addEventListener('visibilitychange',()=>{if(!document.hidden){settle();paint()}})
 }
 // WV_QUIET_1. No auto-completion while waiting for a native verdict.
 function quietResult(s){
   if(!native || !s.id || state.quietId===s.id || s.seconds===15)return
   const date=new Date(Math.round(s.resultAt*1000))
   const stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
   const minutes=s.seconds/60
   if(s.phase==='broken'){
     if(stamp!==key())return
     state={minutes,broken:stamp,quietId:s.id,cleared:state.cleared}
     save()
     announce('Vow broken · Golden Band tightened','broken')
   }else if(s.phase==='complete'){
     if(minutes>=25)state.cleared=stamp
     state.quietId=s.id
     start(minutes,Math.floor(s.focusEndTime*1000),true)
   }
 }
 function quietClear(today){return native && state.cleared===today}
 return {quietResult,quietClear,tier,settle,start,stop,rate,award,earned,check,combat,paint,paidCheck}
})()

const $=id=>document.getElementById(id),modal=document.querySelector('dialog'),names=['Awakening','Wanderer','Disciple','Warrior','Monkey King'],units=['Sleep (hours)','Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)']
// Save format. Version 2 adds a version number and backup reminder fields.
// Older saves (no version) load unchanged apart from filling in missing fields.
const SAVE_VERSION=2
// Coloured shapes on the ground that show where a melee attack will land. Hayden turned these off;
// anything thrown at the floor always keeps its marker. Set to true to bring them all back.
const DANGER_ZONES=false
// ===== EVOLUTION TUNING · total XP for each of Wukong's five forms (tweak freely) =====
// Measured with the game's own XP rules: most players have about 750 XP after 45 habits, the end of the first map.
// After that about 24 days, 7 weeks and 11 weeks of play. DIFFICULTY TUNING (typicalHit) counts on these.
const levels=[0,750,1800,3500,6000]   // Awakening, Wanderer, Disciple, Warrior, Monkey King
const OLD_LEVELS=[0,100,300,700,1500] // until v171. Only used once per older save, so nobody loses a form he had
// ===== VOW TUNING · custom vows, stat pillars and Grace Scrolls (tweak freely) =====
const PILLAR_STEP=10              // checks of a pillar's vows needed for each pillar level
const PILLAR_MAX_LEVEL=10         // highest level each pillar can reach
const BODY_HP_PER_LEVEL=5         // Body: +Max HP per level
const BODY_ARMOR_PER_LEVEL=.02    // Body: −2% damage taken per level (Armour)
const MIND_CRIT_PER_LEVEL=.03     // Mind: +3% critical hit chance per level
const MIND_CRIT_MULT=1.5          // Mind: a critical hit deals ×1.5 damage
const MIND_DMG_PER_LEVEL=.02      // Mind: +2% staff and strike damage per level
const BASE_BREWS=2                // camp heals (brews) he carries before Spirit
const SPIRIT_LEVELS_PER_BREW=3    // Spirit: +1 brew charge every 3 levels
const SPIRIT_MAX_EXTRA_BREWS=2    // Spirit: at most +2 brew charges
const GRACE_EVERY_DAYS=7          // earn 1 Grace Scroll for every 7 streak days
const GRACE_MAX=3                 // most Grace Scrolls you can hold
const GRACE_GAP=3                 // back after 2 to this many missed days, one scroll covers them all
// ===== SHARPNESS AND SPEED =====
// Canvas pixels per screen point. The game starts at the first number. If it can't hold about
// 38 frames a second it moves to the next, less sharp one, and goes back if that didn't help.
const SHARPNESS=[2,1.6,1.25]
const SLOW_FRAME=26               // milliseconds; more than half the frames slower than this counts as slow
// Look tuning for Wukong's painted forms (size, idle and run speed) is at the top of wukong-forms.js.
// ===== ATTACK TUNING · young forms (Awakening, Infant): Basic combo + Heavy slam =====
const BASIC_COMBO_POWER=[.85,1,1,1.6]      // damage × for combo hits 1-4 (hit 3 hits everyone close, hit 4 knocks back)
const BASIC_COMBO_DELAY=[.32,.36,.42,.62]  // seconds before the next combo hit
// Disciple, Warrior and Monkey King: the same four hits. Power and pace add up to the same total (4.2),
// so he hurts as much per second as with even punches. Change one list, change the other.
const GROWN_COMBO_POWER=[.8,.9,.9,1.6]     // damage × for hits 1-4 (hit 3 hits everyone close, hit 4 knocks back)
const GROWN_COMBO_PACE=[.85,.9,1,1.45]     // time each hit takes, compared with a plain punch
const GROWN_SWEEP=72                       // reach of hit 3 (longer for the bigger forms)
const COMBO_RESET=1.1             // seconds without a hit before the combo starts again at hit 1
// ===== COMBAT FLUIDITY CONFIG (Phase A & C — centralized, easily adjustable) =====
// Moving while he hits: a second finger taps while the thumb keeps steering (or arrows and Space on a keyboard)
const COMBAT_FEEL={
 attackMove:.72,                   // basic attack movement speed (70-75% of normal; was 0.50)
 heavyMove:.42,                    // heavy charge movement speed (40-45% of normal; was 0.30)
 attackHold:.22,                   // post-attack movement restriction in seconds (180-250ms; was 0.45)
 tapKept:.26,                      // attack input buffer window in seconds (200-300ms; was 0.50)
 attackEase:18,                    // exponential velocity smoothing rate (60/120Hz frame-rate independent)
 dodgeFlickSpeed:115,              // min flick speed (world units/s) to prevent accidental dodges on slow drags
 targetStick:1.15,                 // seconds current target stays preferred during a combo sequence
 targetSwitchAngle:.55,            // cos(angle) steering bias for deliberate target changes
 assistMax:30,                     // short-distance forward step assist in facing direction (no teleporting)
 assistCone:.45                    // cos(angle) ~63 deg facing cone for short-distance attack assist
}
window.COMBAT_FEEL=COMBAT_FEEL
const ATTACK_MOVE=COMBAT_FEEL.attackMove     // his speed while he throws basic hits (1 = full speed, 0 = stands still)
const HEAVY_MOVE=COMBAT_FEEL.heavyMove       // his speed while he charges a Heavy (0 = he is held on the spot)
const HEAVY_ON_MOVE=.65                      // damage × of a Heavy let go while he is being steered; standing still it has its full power
const HEAVY_LEAP=.5                          // his speed in the air of the slam; from the landing until the end he stands still
const ATTACK_HOLD=COMBAT_FEEL.attackHold     // seconds after each hit that he stays slower and keeps facing his enemy; a dodge ends it at once
const ATTACK_EASE=COMBAT_FEEL.attackEase     // how quickly he slows down and speeds up again (higher = snappier)
const TAP_KEPT=COMBAT_FEEL.tapKept           // seconds a tap is remembered when he can't strike yet; one during a roll or a slam comes right after it
const STEP_IN=28                  // an enemy this far out of reach is still hit: he steps in. Further away he swings at the air
const STEP_PACE=420               // how fast that step is (his run is about 165 to 205)
const HIT_GRACE=20                // a hit that started in reach still lands if the two drift this far apart before it does
const TAP_LONGEST=.3              // a finger lifted before this many seconds is a tap, even a slow one; longer is a Heavy
const HEAVY_POWER=3.2             // Heavy slam damage × (hits everything around you)
const HEAVY_RADIUS=82             // Heavy slam reach (world units)
const HEAVY_CHARGE=.3             // seconds crouching to charge
const HEAVY_HIT_AT=.55            // seconds until the slam lands
const HEAVY_TIME=.78              // total length of the Heavy move
const HEAVY_COOLDOWN=2            // seconds from one Heavy until the next can start charging (basic hits don't wait for it)
// ===== DEFEAT TUNING (first map) =====
const WAKE_HEALTH=.5              // share of full health Wukong wakes with at the shrine
const SHAKEN_TIME=120             // seconds of play he stays Shaken after a defeat; a new habit ends it at once
const SHAKEN_ATTACK=.85           // his damage while Shaken; the missing health comes back over the same time
const REST_TIME=5                  // seconds of standing still at a shrine that fill an empty health bar (Shaken and used brews stay)
const BOSS_SHRINES={               // shrines beside the bosses that stand in places of their own; he wakes there after losing to them
 hall:[],                          // set in lion-hall.js
 lingtai:[{x:742,y:2196,name:'the School Shrine'}],
 palace:[{x:742,y:3300,name:'the Coral Gate Shrine'},{x:742,y:650,name:'the Pillar Shrine'}]
}
const HAVOC_HABITS=12              // with fewer habits kept than this, the game warns him before Red Ridge (camp 4)
// ===== WANDERING PATROLS (first map) =====
const PATROL_FIRST=.45            // seconds before the first mob of a patrol strikes
const PATROL_REST=.6              // their rests between blows, compared with ordinary mobs
const PATROL_PACE=1.7             // their running speed, compared with ordinary mobs
// ===== COMBAT SKILL (first map) =====
const PERFECT_WINDOW=.2           // a dodge is perfect when the blow is at most this many seconds away
const PERFECT_OPEN=.8             // seconds that enemy then stands open
const PERFECT_DAMAGE=1.5          // your damage to it while it stands open
const DODGE_REST=1.2              // rolling again sooner than this (seconds) is a tired roll; a perfect dodge resets it
const TIRED_SAFE=.16              // a tired roll only protects for this long; a rested one for the whole roll
const TIRED_DISTANCE=.5            // and carries you this share of the normal distance
const PATROL_POWER=1.15           // blow strength of wandering patrols, compared with ordinary mobs
const MISS_STUCK=.7               // seconds a mob is stuck after a swing that misses
const TURN_GAP=.4                 // seconds between the starts of two mobs' swings
const TURNS_CAMP=[1,1,1,1,2,2,2,2,2,3]    // how many may swing at once, per camp fight 1-10
const TURNS_QUEST=[2,2,2,2,2,2,2,3,3,3]   // the same for the quest fights 1-10
const CIRCLE_PACE=46              // how fast mobs circle while they wait for their turn
// ===== PATROL MOBS (first map) =====
// Who joins the wandering patrols. One new kind at a time: nothing cleared, one, two, three camps, after the camps, from quest 7.
// Scout rushes, Faker holds his blow, Vanguard blocks from the front, Slinger throws.
const PATROL_ROSTER=[[],['Scout'],['Scout','Faker'],['Faker','Vanguard'],['Scout','Slinger','Faker'],['Slinger','Vanguard','Scout']]
const PATROL_TOUGH={Scout:.8,Faker:1,Vanguard:1,Slinger:.7,Captain:2.4}   // health compared with an ordinary mob
const CAPTAIN_FROM=2              // camps cleared before captains lead the named patrols
const CAPTAIN_COPPER=15           // his reward, once a day for each patrol
const FEINT_HOLD=.45              // seconds a faker holds his blow just before it lands
const FEINT_AT=.24                // he holds with this much of the wind-up left
// ===== ADAPTING MOBS (first map) =====
// Every fight measures Wukong's real strength (gear, habits, blessings) and sets the mobs from it. There is no ceiling.
// Today's headband bonus and Shaken are left out, so ticking a habit today always helps in full.
const ADAPT_FOLLOW=.75            // how closely mobs follow him: 0 = not at all, 1 = getting stronger changes nothing
const ADAPT_HITS=[3,6.5,11]       // plain hits to beat a mob: never fewer than, usual, never more than
const ADAPT_BLOW=[.08,.24,.4]      // share of his health one ordinary blow takes: least, usual, most
const ADAPT_BOSS=[27,35]          // plain hits a boss always takes at least: Red Ridge, the last quest (Havoc's guards have their own, in snow-guards.js)
const ADAPT_EXTRA=1.5             // this many times stronger than the place expects: one more mob may attack at once
// ===== THE ROUGH ROAD (first map, every fight after Red Ridge until Havoc in the north) =====
// Mashing is punished, dodging pays. The four foothill camps, the last peach camp and the Pine Warden keep their own numbers.
const ROUGH_HP=2                // health of ordinary mobs, compared with before
const ROUGH_PAIR=1.35             // extra health when only one or two of them stand there
const ROUGH_CAPTAIN=1.4          // the same for patrol captains
const ROUGH_BLOW=1.15             // strength of their blows
const ROUGH_FIRST=.5              // how soon they strike when a fight starts (lower = sooner)
const ROUGH_REST=.75              // their rests between blows
const ROUGH_CROWD=4               // from this many enemies on, one more may swing at once
const PUNISH=1.6                  // your damage to a mob that has just swung and missed
const COUNTER_HITS=3              // blows in a row a mob takes before it hits back
const COUNTER_MEMORY=.9           // seconds without a blow until it starts counting again
const COUNTER_WARN=.45            // warning before it hits back, in seconds: time to roll
const COUNTER_REST=1.7            // seconds until the same mob can hit back again
const GORGE_BOSS_HITS=27          // plain hits the warlord of the Bamboo Gorge takes at least
const LION_HITS=28                // plain hits the Jade Lion takes at least (below Quest 10 Havoc's 35)
const LION_RAGE=[.72,.3,1.15]     // below half health: his warnings, seconds between two chained attacks, rest after them
// ===== DODGE & GESTURE COMBAT TUNING (tap=Basic, hold=Heavy, drag=Dodge) =====
// MOVING ON THE MAP: a small push of the stick walks, a big push runs (on a keyboard: arrows run, hold C to walk)
const MAP_WALK=125                // walking speed
const MAP_RUN=300                 // running speed on the open map (it was 210)
const MAP_RUN_INSIDE=210          // running speed inside trials, caves and other small places
const STICK_WALK=19               // pushes up to this far walk; the stick reaches 36
const STICK_RUN=29                // from here on he runs at full speed; in between he speeds up smoothly
const DODGE_DISTANCE=118          // how far one roll carries you (world units)
const DODGE_TIME=.35              // seconds the roll lasts; you can't be hit during it
const DODGE_COOLDOWN=.62          // seconds before you can roll again
const GESTURE_DODGE_DIST=24       // drag distance (world units) to fire directional dodge
const HEAVY_HOLD_START=.20        // hold duration (s) before entering Charge Heavy
const HEAVY_HOLD_FULL=.52         // extra hold duration (s) to reach 100% heavy charge
const FOCUS_MAX=3                 // max Focus diamonds lit under the staff health bar
const ARENA_LOCK_R=278            // default generous dodge-friendly camp arena radius
const ARENA_MIN_R=265             // minimum comfortable dodge-friendly world radius
const ARENA_CLAMP_RATIO=.92       // clamp Wukong & enemies strictly inside 92% of arenaR
// FIGHT CAMERA: it moves in on Wukong and his enemies while they are close together, and back out when they spread, so nobody
// is lost off screen. It never goes further out than the old fixed view. Zoom 1 = the size he has while walking.
const FIGHT_ZOOM=[1.05,1.15]      // closest view: phone upright, phone sideways (higher = bigger fighters)
const FIGHT_ZOOM_BOSS=[.86,.98]   // the same against bosses: they are big and strike far, so more of the ring stays in view
const FIGHT_ROOM=[52,88,40]       // free space kept round everybody: at the sides, above, below (a boss gets half as much again)
const FIGHT_PAN=5                 // how quickly the camera follows (higher = tighter)
const FIGHT_IN=1.8                // how quickly it moves in; moving out is always quick
const FIGHT_OUT=9
const CAM_LEAD_EXPLORE=0          // keep exploration camera steady on stop (no post-walk re-centering drift)
const CAM_LEAD_COMBAT=16          // subtle directional look-ahead during combat movement
const CAM_LEAD_RATE=3.4           // damped look-ahead smoothing (prevents whipping on quick reversals)
const CAM_DEADZONE=14             // small dead-zone so Wukong can shift footing without jittering the camera
const QI_RING_SPIN=.035           // how fast the gold Qi ring turns in fights (radians per second)
const QI_RING_PULSE=1.6           // how fast it breathes (higher = quicker)
const QI_RING_GLOW=[.5,.7]        // its faintest and brightest strength
const QI_FLASH=.55                // strength of the gold flash when a fight starts
const WOODS=.1                          // more or fewer trees on Map 1 (.2 = thick woods, 0 = sparse)
const CLUMP_SIZE=620                    // how wide a clump of trees is
const SCENE_CELL=215,SCENE_CHANCE=.85   // small scenes on open ground: spacing, and how many spots get one
const PROP_FADE=.45                     // how see-through a tree or rock gets while Wukong is behind it (1 = solid)
const GLINT_NEAR=300              // things you can pick up twinkle when Wukong is this close (map units)
const GOT_SHOWS=3.8               // seconds the "+1" card stays after a pickup
const PLACE_NAMES=false           // true brings back the floating place names and "Cleared" tags on the map you walk
const BREW_HEAL_AMOUNT=35         // HP restored per gourd brew tap
const BREW_COOLDOWN=8             // seconds between brews
const COMEBACK_XP=10,COMEBACK_EVERY=7   // XP for the first vow after a missed day, at most once in this many days
const STREAK_DAYS=4000            // how far back a streak is counted
const PATROL_BREWS=1              // used brews that come back for beating a patrol; a cleared camp, a won quest fight or a new habit gives all back
function freshSave(){return {version:SAVE_VERSION,sealNodes:[0,0,0],habitQi:0,tasks:['Drink water','Exercise','Read 10 pages','Meditate','Complete daily priorities'],goals:[8,2200,140,250,70],days:{},wins:0,satchel:{copper:0,berries:0,lingzhi:0,ginseng:0,pin:null,tonic:0,grass:0,picked:[]},grace:{scrolls:0,earned:[]},loadout:WukongHabitProgression.normalizeLoadout(),loreClues:[],tips:[],learned:[],form:0,eased:true}}
function migrate(x){
 const base=freshSave()
 if(!x||typeof x!=='object'||Array.isArray(x))return base
 const five=(a,fallback)=>Array.isArray(a)&&a.length===5&&a.every(v=>Number.isFinite(Number(v)))?a.map(Number):fallback.slice()
 const words=a=>Array.isArray(a)?a.filter(t=>typeof t==='string'):[]
 x.tasks=words(x.tasks);if(!x.tasks.length)x.tasks=base.tasks
 x.goals=five(x.goals,base.goals)
 if(!x.days||typeof x.days!=='object'||Array.isArray(x.days))x.days={}
 for(const k of Object.keys(x.days)){
  const d=x.days[k]
  if(!d||typeof d!=='object'||Array.isArray(d)){delete x.days[k];continue}
  if(d.focusChecks!==undefined)d.focusChecks=Array.isArray(d.focusChecks)?d.focusChecks.filter(v=>Array.isArray(v)&&typeof v[0]==='string'&&Number.isInteger(v[1])&&v[1]>=8&&v[1]<=14):[]
  if(!(Number.isSafeInteger(d.kept)&&d.kept>=0))delete d.kept   // checks when half the day's vows were kept, 0 = not a kept day; stampKept fills it in
  if(d.comeback!==COMEBACK_XP)delete d.comeback
  d.done=words(d.done);d.log=five(d.log,[0,0,0,0,0]);d.goals=five(d.goals,x.goals)
 }
 if(!Number.isSafeInteger(x.focusBattleDelta))delete x.focusBattleDelta
 x.wins=Number.isSafeInteger(x.wins)&&x.wins>=0?x.wins:0
 // Grace Scrolls (added 2026-12-19). Optional fields; older saves start with none.
 const g=x.grace&&typeof x.grace==='object'?x.grace:{}
 x.grace={scrolls:Math.min(GRACE_MAX,Number.isSafeInteger(g.scrolls)&&g.scrolls>0?g.scrolls:0),
  ...(g.gift===true?{gift:true}:{}),...(typeof g.asked==='string'?{asked:g.asked.slice(0,10)}:{}),   // the first scroll was a gift; the gap he was last asked about
  earned:words(g.earned).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).slice(-40)}
 for(const d of Object.values(x.days))if(d.grace!==true)delete d.grace
 // First-map offers reuse the collected ID array in version 2.
 const cp=x.checkpoint
 if(cp?.level===0&&x.wins===0&&Number.isInteger(cp.wave)&&cp.wave>=0&&cp.wave<10){
  // A missing flag is a pre-interlude save, even halfway through the lessons.
  if('subzone' in cp&&(cp.world!==4||cp.subzone!=='lingtai'||!LingtaiInterlude.isInterludeStage(cp.wave)))cp.subzone=null
  if(!Array.isArray(cp.collected))cp.collected=[]
  if(!cp.fighter&&!cp.collected.includes(99)){
   cp.collected.push(99)
   if((cp.wave>0&&!cp.blessing)||cp.summoned)cp.collected.push(100+cp.wave)
  }
 }
 if(x.fighter||cp?.fighter)x.fighter=Fighter.normalize(x.fighter||{}); migrateSatchel(x)
 x.sealNodes=base.sealNodes.map((_,i)=>x.sealNodes?.[i]===1?1:0)
 // Backfill paid habit slots once. A zero balance is a valid saved value.
 if(!Number.isSafeInteger(x.habitQi)||x.habitQi<0)
  x.habitQi=Math.max(0,10*(Object.values(x.days).reduce((sum,d)=>sum+d.paid,0)-x.sealNodes.reduce((a,b)=>a+b,0)))
 // Misty Ravine tutorial (2026-12-22): current step, and whether it is finished or skipped.
 x.ravine={step:Math.min(9,Number.isSafeInteger(x.ravine?.step)&&x.ravine.step>0?x.ravine.step:0),done:x.ravine?.done===true,lore:x.ravine?.lore===true}
 // Character Loadout: 8 slots, tiers 0-4. Older saves held [weapon, armour].
 x.loadout=WukongHabitProgression.normalizeLoadout(x.loadout,Object.values(x.days).reduce((a,d)=>a+d.done.length,0),x.wins)
 Gear.keepOld(x)   // since v184 a few pieces are gifts
 x.loreClues=[...new Set(words(x.loreClues))].filter(k=>/^[a-z]+-[2-5]$/.test(k))
 // Explored squares of the mountain map (2026-12-23): 30 rows of 30 bits. Older saves have none, and bird-map.js fills it from their progress.
 if(!(Array.isArray(x.seen)&&x.seen.length===30&&x.seen.every(v=>Number.isSafeInteger(v)&&v>=0&&v<2**30)))delete x.seen
 // Story scenes already watched (story-scenes.js). Older saves have none.
 x.scenes=[...new Set(words(x.scenes))].slice(0,60)
 // Shrines he can travel to (shrine-travel.js, 2026-12-26). Older saves have none: it is worked out from the explored map.
 if(Array.isArray(x.stops))x.stops=[...new Set(words(x.stops))].slice(0,40);else delete x.stops
 // First-time tips already shown (first-tips.js, 2026-12-23). Older saves know everything but the Guiding wind, which is new.
 x.tips=Array.isArray(x.tips)?[...new Set(words(x.tips))].slice(0,60):x.wins>0||x.checkpoint||x.fighter?['brew','satchel','loadout']:[]
 if(x.grace.earned.length&&!x.tips.includes('grace'))x.tips.push('grace')
 // Abilities learned from the story (abilities.js, 2026-12-26). Older saves have none, and Abilities.keepOld gives them what they had.
 if(Array.isArray(x.learned))x.learned=[...new Set(x.learned)].filter(k=>Number.isInteger(k)&&k>4&&k<18);else delete x.learned
 // The day he was told that Red Ridge is too hard for now (2026-12-25). Older saves have none.
 // Brews used since they were last filled (2026-12-26). Older saves have none.
 if(!(Number.isSafeInteger(x.brewsUsed)&&x.brewsUsed>0))delete x.brewsUsed
 if(typeof x.havocTold!=='string')delete x.havocTold
 // Havoc's seal on the river bridges (2026-12-23): true once open. bridge-seal.js works it out for older saves.
 if(x.bridges!==true)delete x.bridges
 // The Frost Wolf King (2026-12-24): since when he walks with Wukong, and how many full days he has seen. Older saves have none.
 if(x.wolf)x.wolf={won:x.wolf.won===true,from:/^\d{4}-\d{2}-\d{2}$/.test(x.wolf.from)?x.wolf.from:key(0),trust:Number.isSafeInteger(x.wolf.trust)&&x.wolf.trust>0?x.wolf.trust:0,step:[1,2,3].includes(x.wolf.step)?x.wolf.step:1}
 // The Dragon Palace (2026-12-24): quest step, weapons tried, and whether he is down there and where. Older saves have none.
 // The Underworld (2026-12-26): quest step. Older saves have none.
 if(x.under)x.under={step:[1,2,3,4,5,6,7].includes(x.under.step)?x.under.step:0}
 if(x.palace)x.palace={step:Number.isInteger(x.palace.step)&&x.palace.step>=0&&x.palace.step<9?x.palace.step:0,in:x.palace.in===true,at:Number.isFinite(x.palace.at?.x)&&Number.isFinite(x.palace.at?.y)?{x:x.palace.at.x,y:x.palace.at.y}:null,tried:Array.isArray(x.palace.tried)?[0,1,2].filter(i=>x.palace.tried.includes(i)):[]}
 // Monkey village games (2026-12-24): best scores, trophies, tales and fish. Older saves have none.
 if(x.village)x.village=VillageGames.clean(x.village)
 // The form he had before evolutions got slower (2026-12-29). Older saves have none: draw works it out once.
 if(!(Number.isInteger(x.form)&&x.form>=0&&x.form<5))delete x.form
 // The gentle start (easy-start.js, 2026-12-31) is only for saves that began with it. Older ones keep everything on screen.
 if(x.eased!==true)delete x.eased
 // Peach trees, days kept, comeback bonus (vow-trees.js, 2026-12-31). Older saves have none: vow-trees.js starts from the days already kept.
 const whole=v=>Number.isSafeInteger(v)&&v>=0
 if(x.trees&&typeof x.trees==='object'&&!Array.isArray(x.trees))x.trees=Object.fromEntries(Object.entries(x.trees).filter(e=>whole(e[1])));else delete x.trees
 if(!whole(x.keptTold))delete x.keptTold
 const isDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)   // the shape in the mountains (mirror.js): days count from `from`, `here` = since when he sits in Wukong's place
 const mi=x.mirror;if(isDay(mi?.from))x.mirror={from:mi.from,...(isDay(mi.here)?{here:mi.here}:{}),...(isDay(mi.find)?{find:mi.find}:{}),...(mi.met===true?{met:true}:{}),...(mi.ready===true?{ready:true}:{})};else delete x.mirror
 if(!/^\d{4}-\d{2}-\d{2}$/.test(x.comebackAt))delete x.comebackAt
 x.version=SAVE_VERSION
 return x
}
let db,day,xp,stage,game,storageProblem=false
{
 let saved=null
 try{saved=localStorage.wukong1}catch{storageProblem=true}
 let parsed=null
 if(saved){
  try{parsed=JSON.parse(saved)}catch{
   // Never overwrite an unreadable save. Keep it aside for recovery.
   try{localStorage.wukong1_unreadable=saved}catch{}
  }
  if(parsed&&parsed.version!==SAVE_VERSION){try{localStorage['wukong1_before_v'+SAVE_VERSION]??=saved}catch{}}
 }
 db=migrate(parsed)
}
// Every save goes through here so a storage failure never interrupts play.
function persist(){
 try{localStorage.wukong1=JSON.stringify(db);storageProblem=false;return true}
 catch{storageProblem=true;showNotice();return false}
}
function key(n=0){let d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function rewards(d){return [VowFocus.earned(d),d.log[0]>=d.goals[0]?20:0,d.log.slice(1).reduce((s,v,i)=>s+(Math.abs(v/d.goals[i+1]-1)<=.101?5:0),0)]}
const comebackXP=d=>d.done.length&&d.comeback||0
const score=d=>d?rewards(d).reduce((a,b)=>a+b)+comebackXP(d)+(fullDay(d)?d.bonus+(d.focusBonus||0):0):0
function popup(html){$('body').innerHTML=html;if(!modal.open)modal.showModal()}
function picture(i){return '<img src="'+WukongForms.portrait(i)+'" alt="'+names[i]+'">'}
// Story cultivation is separate from the five existing XP sprite forms.
function cultivationView(){
 const box=$('cultivation'),level=db.wins
 box.hidden=level!==0
 if(box.hidden)return
 const cleared=db.checkpoint?.level===level?db.checkpoint.wave:0
 const fighting=!db.checkpoint||db.checkpoint.fighter,state=WukongHabitProgression.getCultivationState(fighting?Fighter.habitXP():xp,level,fighting?Math.max(4,cleared):cleared)
 const aura=WukongHabitProgression.getDailyAura(db.days,key),pct=n=>Math.round(Math.abs(n-1)*100);box.title='Strengthen your habits to pierce yaoguai armor in the late foothills.'
 const effects={rusty:'+'+pct(aura.dmgTakenMult)+'% damage taken',neutral:'Standard attack and defence',cultivated:'+'+pct(aura.atkMult)+'% attack · −'+pct(aura.dmgTakenMult)+'% damage taken'}
 const hint=fighting&&state.bottlenecked&&cleared<8?'Clear the eighth stage to release banked Qi.':state.hint
 // The scroll shows the title, one bar and what comes next. The numbers behind it open with Details.
 box.innerHTML='<h3>'+state.activeForm.name+'</h3><button class=tag onclick="cultivationHelp()">Details</button>'+
  '<progress aria-label="Progress to the next title" value="'+state.progressPct+'" max="100"></progress>'+
  '<p>'+esc(hint.replace(/^Earn (\d+) more Habit XP for the title (.+)\.$/,'$1 XP to $2'))+'</p>'
 cultivationHelp=()=>popup('<h2>'+state.activeForm.name+'</h2><p>'+aura.label+': '+effects[aura.id]+(fighting&&Fighter.rank().king?' · Armor piercing':'')+'.</p>'+
  '<h3>Habit Qi · '+db.habitQi+'</h3><p>Earn '+VowFocus.award(10)+' for each new daily check. It opens the seal above Water Curtain Falls.</p>'+
  '<h3>Banked Qi · '+state.bankedQi+' / '+state.maxBankedQi+'</h3><p>'+(state.bottlenecked?esc(hint):'XP you earn while a title waits for the story is kept here.')+'</p>')
}
let cultivationHelp=()=>{}
let habitStorageProblem=false
const habitAdapter=WukongHabitsFirstW25.createW25Adapter({
 getTasks:()=>db.tasks,setTasks:tasks=>db.tasks=tasks,getDay:()=>day,
 current:()=>day===db.days[key()],check:checkHabit,draw,popup,warn:()=>habitStorageProblem=true
})
// Where the bar to the next form starts. A kept form may be ahead of its XP: then it starts at 0.
const formFrom=()=>xp<levels[stage]?0:levels[stage]
function draw(){
day=db.days[key()]??={paid:0,copper:0,full:0,bonus:0,done:[],log:[0,0,0,0,0],goals:db.goals.slice()}
habitAdapter.syncDay()
day.scheduledDay=dueVows().length>0
stampKept()
persist()
xp=wvRoadReward(false)+Object.values(db.days).reduce((s,d)=>s+score(d),(db.wins*25+(db.focusBattleDelta||0)))
// A save from before v172 keeps the form it had reached (db.form); a new one starts at 0.
if(!Number.isInteger(db.form)){db.form=OLD_LEVELS.filter(x=>x<=xp).length-1;persist()}
stage=Math.max(db.form,levels.filter(x=>x<=xp).length-1)
Abilities.keepOld(stage,habitsDone())
let next=levels[stage+1],from=formFrom(),s=activeStreak()
earnGrace(s)
$('hero').innerHTML='<div class=orbit>'+picture(stage)+'</div><div class=homeTitle><h1>'+names[stage]+'</h1><p>'+(next?xp+' of '+next+' XP to '+names[stage+1]:xp+' XP, fully evolved')+'</p><progress aria-label="XP to the next form" value="'+(next?xp-from:1)+'" max="'+(next?next-from:1)+'"></progress><button onclick="evolution()">Evolution</button></div>'
HeadbandHome.show()
$('date').textContent='Today · '+new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})
$('streak').textContent=s+' day streak'
habitAdapter.renderInto($('habits'))
// Sleep is one row, tap it to log. Nutrition was taken off on Hayden's wish (2026-12-25): old entries stay in the save and keep their XP.
const slept=day.log[0],rested=rewards(day)[1]
$('health').innerHTML='<button onclick="edit(0)"><i class=moon></i><b>Sleep</b><span>'+(slept?slept+' of '+db.goals[0]+' hours'+(rested?' · +'+rested+' XP':''):'Goal '+db.goals[0]+' hours')+'</span><em class=tag>'+(slept?'Change':'Log')+'</em>'+(slept?'<progress aria-label="Sleep" value="'+slept+'" max="'+db.goals[0]+'"></progress>':'')+'</button>'
cultivationView()
refreshStats()
walletView()
showNotice()
}
// Daily checks already contribute XP via score(). Copper is paid once per
// completed slot, so renaming or re-checking a habit cannot mint another coin.
function cleanCount(n){return Number.isSafeInteger(n)&&n>=0?n:0}
function migrateSatchel(x){
 const old=x.satchel||{}
 x.satchel={copper:cleanCount(old.copper),berries:cleanCount(old.berries),lingzhi:cleanCount(old.lingzhi),
  ginseng:cleanCount(old.ginseng),grass:cleanCount(old.grass),tonic:cleanCount(old.tonic),
  picked:Array.from({length:6},(_,i)=>typeof old.picked?.[i]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(old.picked[i])?old.picked[i]:''),
  pin:typeof old.pin==='string'?old.pin:null}
 for(const d of Object.values(x.days)){
  d.paid=Math.max(cleanCount(d.paid),d.done.length)
  d.copper=cleanCount(d.copper)
  d.full=Number.isInteger(d.full)&&d.full>0&&d.full<=d.paid?d.full:0
  if(!Number.isSafeInteger(d.focusBonus)||Math.abs(d.focusBonus)>130)delete d.focusBonus
  d.bonus=[25,55,100,175,325].includes(d.bonus)&&d.full?d.bonus:0
 }
}
function fullDay(d){
 if(!d?.full)return false
 if(typeof db!=='undefined'&&d===db.days[key()]){
  const due=dueVows()
  return d.done.length>=d.full&&(!due.length||due.every(r=>d.done.includes(r.title)))
 }
 return d.done.length>=d.full
}
function fullStreak(offset=0){
 let s=0
 for(let i=offset;i<offset+STREAK_DAYS;i++){
  if(fullDay(db.days[key(i)]))s++
  else if(!vowExcused(key(i)))break
 }
 return s
}
// ===== Custom vows: schedules, pillars and Grace Scrolls =====
// A vow record (habits-first-w25-addon.js) may carry pillar:'body'|'mind'|'spirit'
// and sched:{type:'days',days:[0-6]} or {type:'week',times:3}. Missing = daily, no pillar.
const vowIcon=name=>'<img class=vowIcon src="art/vow-'+name+'.webp" alt="">'   // art cut by tools/cut-vow-icons.py
const pillarInk=name=>'<img class=vowIcon src="art/pillar-'+name+'.webp" alt="">'   // brush characters: tools/make-pillar-ink.py
const PILLARS={body:{name:'Body',icon:pillarInk('body'),gain:'+HP & Armour'},mind:{name:'Mind',icon:pillarInk('mind'),gain:'+Crit & Staff DMG'},spirit:{name:'Spirit',icon:pillarInk('spirit'),gain:'+Brew charge'}}
function vowRecords(){try{return habitAdapter.getRecords()}catch{return []}}
// The days a vow was kept. Checks are stored by name, so a renamed vow keeps its old names with the last day each was used: r.was=[{name,to}].
function vowNameOn(r,k){return (Array.isArray(r.was)?r.was:[]).find(w=>w&&k<=w.to)?.name??r.title}
function vowKeptOn(r,k){
 const t=vowNameOn(r,k)
 return !!db.days[k]?.done?.includes(t)&&!vowRecords().some(o=>o.id!==r.id&&o.was?.length&&vowNameOn(o,k)===t)   // another vow had that name then
}
function vowDays(r){return Object.keys(db.days).filter(k=>(!r.pillarFrom||k>=r.pillarFrom)&&vowKeptOn(r,k)).length}
// Days kept, for life: at least half of that day's vows. Written on the day itself, so it never goes down when vows are added later.
function stampKept(){
 for(const [k,d] of Object.entries(db.days)){
  const n=d.done.length
  if(k===key()?!d.kept||n<d.kept:d.kept===undefined)d.kept=n&&(fullDay(d)||n>=Math.ceil(dueVows(k).length/2))?n:0
 }
}
function daysKept(){return Object.values(db.days).filter(d=>d.kept>0).length}
// The first vow after a missed day (a day rested with a Grace Scroll isn't missed).
function comebackDue(){return !day.comeback&&!(db.comebackAt>key(COMEBACK_EVERY))&&!!graceGap()?.days.length}
function dateOf(k){return new Date(k+'T12:00:00')}
function keyOf(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function weekDone(r,k){
 // Checks of this vow from Monday of k's week up to (not including) k.
 const d=dateOf(k),back=(d.getDay()+6)%7
 let n=0
 for(let i=1;i<=back;i++){const x=new Date(d);x.setDate(d.getDate()-i);if(db.days[keyOf(x)]?.done?.includes(vowNameOn(r,keyOf(x))))n++}
 return n
}
// 'due' = must be done that day for a perfect day and to keep the streak.
function vowDue(r,k=key()){
 const sc=r.sched
 if(!sc||sc.type==='daily')return true
 if(sc.type==='days')return Array.isArray(sc.days)&&sc.days.includes(dateOf(k).getDay())
 if(sc.type==='week'){
  const need=(sc.times||3)-weekDone(r,k),left=7-(dateOf(k).getDay()+6)%7
  return need>0&&need>=left
 }
 return true
}
function weekLeft(r,k=key()){return Math.max(0,(r.sched?.times||3)-weekDone(r,k)-(db.days[k]?.done?.includes(r.title)?1:0))}
// Today's list follows db.tasks; a task without a vow record counts as a plain daily habit.
function liveVows(){const recs=vowRecords();return db.tasks.map(t=>recs.find(r=>r.title===t&&!r.archived)||{title:t})}
function dueVows(k=key()){return liveVows().filter(r=>vowDue(r,k))}
// A day is excused (does not break streaks) when a Grace Scroll was used or no vow was due.
function vowExcused(k){
 if(db.days[k]?.grace)return true
 if(k>=key())return false
 if(typeof db.days[k]?.scheduledDay==='boolean')return !db.days[k].scheduledDay
 const live=liveVows()
 return !live.some(r=>vowDue(r,k))
}
function activeStreak(){
 let s=0
 for(let i=score(db.days[key()])?0:1;i<STREAK_DAYS;i++){
  if(score(db.days[key(i)]))s++
  else if(!vowExcused(key(i)))break
 }
 return s
}
function earnGrace(s){
 const k=key()
 db.grace??={scrolls:0,earned:[]}
 if(!s||s%GRACE_EVERY_DAYS||!score(day)||db.grace.earned.includes(k))return
 db.grace.earned=db.grace.earned.concat(k).slice(-40)
 if(db.grace.scrolls<GRACE_MAX){db.grace.scrolls++;setTimeout(()=>graceToast('Grace Scroll earned · '+s+'-day streak'),400)}
 persist()
}
function graceToast(text){const note=$('payout');note.textContent=text;note.hidden=false;clearTimeout(checkHabit.timer);checkHabit.timer=setTimeout(()=>note.hidden=true,3600)}
function daysToGrace(){return GRACE_EVERY_DAYS-activeStreak()%GRACE_EVERY_DAYS}
function graceSheet(){
 const today=db.days[key()],y=key(1),yd=db.days[y],g=db.grace??={scrolls:0,earned:[]}
 const restedToday=!!today?.grace,canToday=!restedToday&&!today?.done?.length&&!(today?.paid>0)
 const canYesterday=!yd?.grace&&!yd?.done?.length&&!vowExcused(y)
 const btn=(id,label,on,gold)=>'<button type=button data-g="'+id+'" class="'+(gold?'gold':'')+'" '+(on?'':'disabled')+'>'+label+'</button>'
 vowSheet('<h3>Grace Scroll</h3><div class=graceArt>'+vowIcon('scroll')+'</div>'+
  '<p class=graceText>Sick or travelling? Use a scroll and the day is <b>rested, not missed</b>. Your streak is frozen, not broken, and your headband does not tighten.</p>'+
  '<div class=vowGain>You have <b>'+g.scrolls+' scroll'+(g.scrolls===1?'':'s')+'</b> (max '+GRACE_MAX+') · Earn 1 for every '+GRACE_EVERY_DAYS+' days of streak · Next in <b>'+daysToGrace()+' day'+(daysToGrace()===1?'':'s')+'</b></div>'+
  (restedToday?btn('undo','Undo today’s rest (refund scroll)',true):btn('today','Rest today',g.scrolls>0&&canToday,true))+
  (canYesterday?btn('yesterday','Rest yesterday (missed it)',g.scrolls>0):'')+
  (!restedToday&&today?.done?.length?'<p class=vowNote>You already checked a vow today, so today counts.</p>':'')+
  '<button type=button data-g="close" class=vowLink>Not now</button>',box=>{
  box.onclick=e=>{
   const a=e.target.dataset?.g;if(!a)return
   if(a==='close')return closeVowSheet()
   if(a==='undo'){if(db.days[key()]?.grace&&!db.days[key()].done.length){delete db.days[key()].grace;g.scrolls=Math.min(GRACE_MAX,g.scrolls+1)}}
   else{
    if(g.scrolls<1)return
    const k=a==='today'?key():y
    const d=db.days[k]??={paid:0,copper:0,full:0,bonus:0,done:[],log:[0,0,0,0,0],goals:db.goals.slice()}
    if(d.grace||d.done.length)return
    d.grace=true;g.scrolls--
   }
   persist();closeVowSheet();draw();graceToast(a==='undo'?'Rest undone · scroll returned':'Rested · streak frozen')
  }
 })
}
// Back after two or more missed days (Hayden, 2026-12-31): one scroll covers the whole gap, up to GRACE_GAP days, and the first one is a gift.
function graceGap(){
 const past=Object.keys(db.days).filter(k=>k<key()&&db.days[k].done?.length).sort();if(!past.length)return null
 const last=past.at(-1),days=[]
 for(let i=1;i<=60&&key(i)>last;i++)if(!vowExcused(key(i)))days.push(key(i))
 return {last,days}
}
// Opens by itself, once for each gap. True when it did.
function graceBack(){
 const g=db.grace??={scrolls:0,earned:[]},gap=graceGap(),n=gap?.days.length||0
 if(n<2||n>GRACE_GAP||g.asked===gap.last||g.gift&&g.scrolls<1)return false
 const gift=!g.gift&&g.scrolls<1,met=db.wins>0||!!db.fighter||(db.scenes||[]).includes('seal')
 g.asked=gap.last;persist()
 vowSheet('<h3>'+(gift?'A Grace Scroll for you':'Grace Scroll')+'</h3><div class=graceArt>'+vowIcon('scroll')+'</div>'+
  (gift?'<p class=graceText>'+(met?'Elder Gibbon: “I kept this for you.”':'The troop kept this for you.')+'</p>':'')+
  '<p class=graceText>You missed '+n+' days. One scroll turns them all into <b>rest</b>: your streak is saved and the headband lets go.</p>'+
  '<div class=vowGain>'+(gift?'The first one is a gift. After this, ':'You have <b>'+many(g.scrolls,'scroll','scrolls')+'</b>. ')+(gift?'every ':'Every ')+GRACE_EVERY_DAYS+' days of streak earns one</div>'+
  '<button type=button data-g="use" class="gold">Use the scroll</button><button type=button data-g="close" class=vowLink>Keep it for later</button>',box=>{
  box.onclick=e=>{
   const a=e.target.dataset?.g;if(!a)return
   if(gift){g.gift=true;g.scrolls=Math.min(GRACE_MAX,g.scrolls+1)}   // his either way
   if(a==='use'&&g.scrolls>0){
    g.scrolls--
    for(const k of gap.days)(db.days[k]??={paid:0,copper:0,full:0,bonus:0,done:[],log:[0,0,0,0,0],goals:db.goals.slice()}).grace=true
   }
   persist();closeVowSheet();draw();if(a==='use')graceToast('Rested · streak saved')
  }
 })
 return true
}
// Stat pillars: lifetime checks of vows tagged to each pillar.
function pillarLevels(){
 const pts={body:0,mind:0,spirit:0}
 for(const r of vowRecords())if(PILLARS[r.pillar])pts[r.pillar]+=vowDays(r)
 const lv=p=>Math.min(PILLAR_MAX_LEVEL,Math.floor(pts[p]/PILLAR_STEP))
 return {pts,body:lv('body'),mind:lv('mind'),spirit:lv('spirit')}
}
function pillarBonus(){
 if(pillarBonus.c)return pillarBonus.c
 let L={body:0,mind:0,spirit:0,pts:{body:0,mind:0,spirit:0}}
 try{L=pillarLevels()}catch{return {hp:0,armor:0,crit:0,dmg:1,brews:0,L}}
 return pillarBonus.c={hp:L.body*BODY_HP_PER_LEVEL,armor:Math.min(.6,L.body*BODY_ARMOR_PER_LEVEL),crit:Math.min(.75,L.mind*MIND_CRIT_PER_LEVEL),
  dmg:1+L.mind*MIND_DMG_PER_LEVEL,brews:Math.min(SPIRIT_MAX_EXTRA_BREWS,Math.floor(L.spirit/SPIRIT_LEVELS_PER_BREW)),L}
}
// How many camp heals he can carry. fighter.js and the HUD read this.
function brewLimit(){try{return BASE_BREWS+pillarBonus().brews}catch{return BASE_BREWS}}
// Used brews stay used through a defeat, a retreat and closing the game. In the foothills they are counted in
// fighter.drinks, later in db.brewsUsed. Replays, Unlimited and the tutorial count only in the run and never save.
const brewsUnsaved=r=>freeMode||!!r.ravine
const brewCap=r=>r.fighter?brewLimit():Math.max(2,WukongHabitProgression.getHealCarryCap(habitsDone()))+(typeof pillarBonus==='function'?pillarBonus().brews:0)
const brewsUsed=r=>Math.min(brewCap(r),r.fighter?r.fighter.drinks:(brewsUnsaved(r)?r.healsUsed:db.brewsUsed)||0)
const brewsLeft=r=>brewCap(r)-brewsUsed(r)
function setBrewsUsed(r,n){
 n=Math.max(0,Math.min(brewCap(r),n))
 r.healsUsed=n
 if(r.fighter)r.fighter.drinks=n
 if(brewsUnsaved(r)||r.gorgeBattle)return   // a gorge camp borrows from the run it came from (bamboo-gorge-addon.js)
 if(!r.fighter){if(n)db.brewsUsed=n;else delete db.brewsUsed}
 persist()
}
// A habit kept now: every brew is back, whether he is playing or not.
function refillBrews(){
 delete db.brewsUsed
 if(db.fighter)db.fighter.drinks=0
 for(const r of [run,run?.gorgeBattle?.parent])if(r){r.healsUsed=0;if(r.fighter)r.fighter.drinks=0}
}
// The last enemy has fallen. A patrol gives one brew back, every other won fight all of them (foothill camps: Fighter.cleared).
function fightWon(r){
 const patrol=r.roam?.pack.foes.some(f=>f.roamer),used=brewsUsed(r)
 if(r.roam||!r.fighter)setBrewsUsed(r,patrol?used-PATROL_BREWS:0)
 const trailEligible=!location.hash.startsWith('#combat')
 r.roam?roamDone(r,true):waveDone(r)
 if(trailEligible)window.dispatchEvent(new Event('vow:trailWin'))
 if(patrol&&used)r.message+=' · +'+PATROL_BREWS+' brew'
}
// Mind: bonus damage and critical hits. Returns the hit and whether it was critical.
// First map: mobs take turns, and a swing that misses leaves its mob stuck. Bosses do neither.
const tireless=f=>f.boss||f.phase2||f.unit==='Chieftain'&&!f.captain||f.unit==='Havoc'||f.unit==='PV_Commander'
const fortFight=(r,f)=>!!(r.fighter||r.roam?.pack?.pvCamp||f.roamer&&f.unit)   // shields and armour count
const swinging=f=>!!(f.plan||f.dash)
// The moment when a roll away from this enemy counts as perfect. dodgeNow uses it, and MobAnim lights him up in jade for exactly as long.
// A faker who is holding his blow does not count, nor does anyone who is stunned or trapped.
function dodgeOpens(f,r){
 if(r.travel||r.dying||f.hp<=0||f.stunned>0||HairClones.lured(f)||!Fighter.sturdy(f)&&(f.trap>0||r.buff[2]>0))return false
 const first=onFirstMap(),p=f.plan
 if(HavocBoss.imminent(f))return true
 if(first&&f.hold>0&&p&&p.left<=FEINT_AT)return false
 return !!p&&p.left<=(first?PERFECT_WINDOW:.42)&&dist(f,r)<185||!!f.dash&&!f.dash.hit&&dist(f,r)<150
}
// Is this one of the harder fights after Red Ridge? (THE ROUGH ROAD at the top)
function rough(r){
 const story=r?.gorgeBattle?.parent||r,pack=r?.roam?.pack
 return !!r&&onFirstMap()&&!story.fighter&&r.wave<10&&pack?.pvCamp?.id!=='C4'&&!(pack?.stop&&r.foes?.some(f=>f.boss))
}
// Damage × for an enemy that stands open: after a perfect dodge, or (after Red Ridge) after a swing that missed.
const opening=f=>f.open>0?PERFECT_DAMAGE:f.stuck>0&&!swinging(f)&&rough(run)?PUNISH:1
// A mob that is hit again and again by Wukong's own strikes hits back, whoever's turn it is.
function pressed(f,r,dt){
 const hits=(f.directHits||0)-(f.directSeen||0)
 f.directSeen=f.directHits||0;f.calm=Math.max(0,(f.calm||0)-dt);f.unhurt=(f.unhurt||0)+dt
 if(!rough(r)||f.boss&&!f.jade)return
 if(hits>0){f.blows=f.unhurt<COUNTER_MEMORY?(f.blows||0)+hits:hits;f.unhurt=0}
 if(f.open>0||f.stuck>0)f.blows=0
 if(f.blows>=COUNTER_HITS&&!f.calm&&!swinging(f)){f.blows=0;f.calm=COUNTER_REST;f.counter=true;f.t=0}
}
function mayStrike(f,r){
 if(!onFirstMap()||tireless(f)||f.counter)return true
 const turns=(r.fighter?TURNS_CAMP:TURNS_QUEST)[Math.min(9,Math.max(0,r.wave-1))]+(r.combat?.strong?1:0)+(rough(r)&&r.foes.length>=ROUGH_CROWD?1:0),now=r.fxTime||0
 if(now-(r.turnAt??-9)<TURN_GAP&&now>=r.turnAt||r.foes.filter(e=>e!==f&&!tireless(e)&&swinging(e)).length>=turns)return false
 r.turnAt=now
 return true
}
function circle4turn(f,r,dt){
 const a=Math.atan2(f.y-r.y,f.x-r.x),side=(f.seed||0)%4<2?1:-1
 f.x=clampX(f.x-Math.sin(a)*side*CIRCLE_PACE*dt);f.y=clampY(f.y+Math.cos(a)*side*CIRCLE_PACE*dt)
}
// Runs around one mob's own tick and notices when its swing ended without touching him.
function foeTick(f,r,dt,tick){
 if(!onFirstMap())return tick()
 pressed(f,r,dt)
 if(f.open>0)f.open=Math.max(0,f.open-dt)
 if(f.stuck>0&&!swinging(f)){f.stuck-=dt;return}
 if(f.hold>0&&f.plan&&f.plan.left<=FEINT_AT){f.hold-=dt;return}
 const busy=swinging(f),flat=!(f.plan||f.dash)?.ground,hp=r.hp
 tick()
 if(r.hp<hp)f.touched=true
 if(f.counter&&f.plan&&!busy){f.counter=false;f.hold=0;r.countered=true;f.plan.left=f.plan.duration=Math.min(f.plan.duration,COUNTER_WARN)}
 if(!busy||swinging(f))return
 if(f.t>0&&!f.boss&&rough(r))f.t*=ROUGH_REST
 if(!f.touched&&flat&&!f.combo&&!tireless(f)){
  if(f.open>0){f.stunned=PERFECT_OPEN;f.open=PERFECT_OPEN;if(f.unit==='Vanguard')f.broken=PERFECT_OPEN}
  else f.stuck=MISS_STUCK
 }
 f.touched=false
}
const shaken=()=>db.shaken>0&&onFirstMap()
const shakenClock=()=>{const s=Math.ceil(db.shaken);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
// Runs down while he plays, in fights too, but not with the game closed. His health only recovers on the trail.
function shakenTick(r,dt){
 if(!shaken()||r.ravine||r.dying)return
 const was=db.shaken
 db.shaken=Math.max(0,was-dt)
 if(r.travel&&r.hp<stats.hp){
  r.wakeHeal=(r.wakeHeal||0)+stats.hp*(1-WAKE_HEALTH)/SHAKEN_TIME*dt
  const n=Math.floor(r.wakeHeal);r.wakeHeal-=n;r.hp=Math.min(stats.hp,r.hp+n)
 }
 if(!db.shaken){delete db.shaken;if(r.travel){r.message='Your spirit is steady again';r.notice=(r.time||0)+3}}
 if(Math.floor(was/10)!==Math.floor((db.shaken||0)/10))persist()
}
// Standing still at a shrine fills his health. It never takes Shaken away and never gives a brew back: that is what losing costs.
const REST_WORDS='Resting at the shrine'
function restTick(r,dt){
 if(!onFirstMap()||!r.travel||r.hp<=0||r.hp>=stats.hp||r.walk||r.dodge||r.ravine||r.dying||r.roam||r.mini||r.flight||r.den||r.fighter?.locked||StoryScenes.busy||!window.LoadoutSheet?.atShrine())return
 r.restHeal=(r.restHeal||0)+stats.hp*dt/REST_TIME
 const n=Math.floor(r.restHeal);r.restHeal-=n;r.hp=Math.min(stats.hp,r.hp+n)
 const full=r.hp>=stats.hp
 const other=r.notice>(r.time||0)&&r.message!==REST_WORDS
 if(other&&!full);   // let him finish reading what is there
 else{r.message=full?'Rested · Health full'+(shaken()?' · Still Shaken':''):REST_WORDS;r.notice=(r.time||0)+(full?3:.3)}
 if(full){r.restHeal=0;saveQuest(r)}
}
const shrineFoot=(zone,x,y)=>BOSS_SHRINES[zone].some(s=>Math.abs(x-s.x)<24&&y>s.y-20&&y<s.y+2)   // solid ground of a shrine
const bossShrines=r=>r.room||r.den?[]:BOSS_SHRINES[r.hall?'hall':r.subzone]||[]
function mindStrike(hit){
 const b=pillarBonus()
 hit=Math.round(hit*b.dmg*(shaken()?SHAKEN_ATTACK:1))
 if(b.crit>0&&Math.random()<b.crit)return [Math.round(hit*MIND_CRIT_MULT),true]
 return [hit,false]
}
function pillarHelp(){
 const b=pillarBonus(),L=b.L
 popup('<h2>Stat pillars</h2><p>Tag a vow to a pillar when you make or edit it. Every '+PILLAR_STEP+' checks of that pillar’s vows add a level (max '+PILLAR_MAX_LEVEL+').</p>'+
  ['body','mind','spirit'].map(p=>'<div class="track pillRow">'+PILLARS[p].icon+'<strong>'+PILLARS[p].name+'<small>Level '+L[p]+' · '+many(L.pts[p],'check')+'</small></strong><b>'+
  (p==='body'?'+'+b.hp+' HP · −'+Math.round(b.armor*100)+'% damage':p==='mind'?Math.round(b.crit*100)+'% crit · +'+Math.round((b.dmg-1)*100)+'% damage':'+'+b.brews+' brew charge'+(b.brews===1?'':'s'))+'</b></div>').join('')+
  '<p>Body: +'+BODY_HP_PER_LEVEL+' max HP and −'+Math.round(BODY_ARMOR_PER_LEVEL*100)+'% damage taken per level. Mind: +'+Math.round(MIND_CRIT_PER_LEVEL*100)+'% crit chance and +'+Math.round(MIND_DMG_PER_LEVEL*100)+'% staff damage per level. Spirit: +1 camp brew (heal) every '+SPIRIT_LEVELS_PER_BREW+' levels, up to +'+SPIRIT_MAX_EXTRA_BREWS+'.</p>')
}
// Reusable iOS-style swipe-down-to-dismiss helper for bottom sheets (New Vow, Grace Scroll, 30-Day Calendar).
window.attachSwipeDown=function attachSwipeDown(panelEl,onClose){
 if(!panelEl||panelEl.dataset.swipeWired)return
 panelEl.dataset.swipeWired='1'
 let startY=0,curY=0,startT=0,dragging=false,pid=null
 const onStart=(y,target)=>{
  if(target&&target.closest('input,textarea,select,option'))return false
  if(panelEl.scrollTop>4)return false
  startY=y;curY=0;startT=performance.now();dragging=true
  panelEl.style.transition='none'
  return true
 }
 const onMove=(y,e)=>{
  if(!dragging)return
  const dy=y-startY
  if(dy<0){
   if(curY>0){curY=0;panelEl.style.transform=''}
   return
  }
  if(dy>6&&e&&e.cancelable)e.preventDefault()
  curY=dy
  panelEl.style.transform='translateY('+Math.round(dy)+'px)'
 }
 const onEnd=()=>{
  if(!dragging)return
  dragging=false;pid=null
  const dt=Math.max(16,performance.now()-startT),vel=curY/dt
  panelEl.style.transition=''
  if(curY>82||(curY>36&&vel>.48)){
   panelEl.style.transform='translateY(105%)'
   onClose()
  }else{
   panelEl.style.transform=''
  }
  curY=0
 }
 panelEl.addEventListener('touchstart',e=>{
  if(e.touches.length===1)onStart(e.touches[0].clientY,e.target)
 },{passive:true})
 panelEl.addEventListener('touchmove',e=>{
  if(dragging&&e.touches.length===1)onMove(e.touches[0].clientY,e)
 },{passive:false})
 panelEl.addEventListener('touchend',onEnd,{passive:true})
 panelEl.addEventListener('touchcancel',onEnd,{passive:true})
 panelEl.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.button!==0)return
  if(onStart(e.clientY,e.target))pid=e.pointerId
 })
 panelEl.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerId!==pid)return
  // Held only once it is a real drag: holding from the press sent every mouse click to the sheet instead of its button.
  if(e.clientY-startY>6&&!panelEl.hasPointerCapture(pid))try{panelEl.setPointerCapture(pid)}catch{}
  onMove(e.clientY,e)
 })
 panelEl.addEventListener('pointerup',e=>{if(e.pointerId===pid)onEnd()})
 panelEl.addEventListener('pointercancel',e=>{if(e.pointerId===pid)onEnd()})
}
// Shared slide-up sheet for New Vow and Grace Scroll.
function vowSheet(html,wire){
 closeVowSheet(true)
 const o=document.createElement('div');o.id='vowSheet';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true')
 o.innerHTML='<div class=vowPanel><div class=vowGrab></div>'+html+'</div>'
 o.addEventListener('click',e=>{if(e.target===o)closeVowSheet()})
 document.body.appendChild(o)
 const vp=o.querySelector('.vowPanel')
 wire(vp);window.attachSwipeDown(vp,closeVowSheet)
 requestAnimationFrame(()=>o.classList.add('open'))
 vowSheet.esc=e=>{if(e.key==='Escape')closeVowSheet()};addEventListener('keydown',vowSheet.esc)
}
function closeVowSheet(now){
 const o=$('vowSheet');if(!o)return
 removeEventListener('keydown',vowSheet.esc);o.id='';o.classList.remove('open')
 if(now)o.remove();else setTimeout(()=>o.remove(),260)
}
const DAILY_PAID_CAP=12
function copperRate(n){return n<=5?5:2}
function toggle(i){checkHabit(i)}
function checkHabit(i){
 if(day!==db.days[key()]){draw();return}
 const name=db.tasks[i],adding=!day.done.includes(name),before=score(day)
 if(adding)VowFocus.check(day,name)
 day.done=adding?day.done.concat(name):day.done.filter(t=>t!==name)
 if(adding)window.dispatchEvent(new CustomEvent('vow:tap',{detail:'stamp'}))
 const n=day.done.length
 let gainedQi=0,coins=0,title='Habit complete'
 if(adding&&n>day.paid&&day.paid<DAILY_PAID_CAP){
  if(n===1&&comebackDue()){day.comeback=COMEBACK_XP;db.comebackAt=key();window.VowTrees?.back()}
  day.paid=n;coins=copperRate(n);gainedQi=VowFocus.paidCheck(day,"focusQiFraction");db.habitQi+=gainedQi
  refillBrews()
  if(db.shaken){delete db.shaken;if(run?.message?.startsWith('Shaken'))run.notice=0;   // the banner must not come back after the habit cured it
   if(run?.travel)run.hp=stats.hp;else if(db.checkpoint)db.checkpoint.hp=stats.hp}
  const due=dueVows(),needFull=Math.max(due.length,day.duePeak||0)
  if(due.length&&n>=needFull&&due.every(r=>day.done.includes(r.title))&&!day.full){
   day.full=needFull
   const streak=fullStreak()
   const [xpBonus,coinBonus]=({3:[30,30],7:[75,75],14:[150,150],30:[300,300]})[streak]||[0,0]
   day.bonus=25+xpBonus;day.focusBonus=VowFocus.award(day.bonus)-day.bonus;coins+=20+coinBonus
   title=coinBonus?streak+' perfect days':'All habits complete'
  }
  db.satchel.copper+=coins;day.copper+=coins
 }
 draw()
 if(adding){
  const note=$('payout')
  note.textContent=title+'  ·  +'+(score(day)-before)+' XP  ·  '+(coins?'+'+coins+' copper · +'+gainedQi+' Habit Qi':'Copper already paid')
  note.hidden=false
  clearTimeout(checkHabit.timer)
  checkHabit.timer=setTimeout(()=>note.hidden=true,3200)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('hero').querySelector('.orbit>:is(canvas,img)').animate([{translate:'0 0'},{translate:'0 -18px'},{translate:'0 0'}],400)
   note.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],210)
  }
 }else $('payout').hidden=true
 if(adding)window.VowTrees?.kept(name)
}
function walletView(){
 $('balance').textContent=db.satchel.copper.toLocaleString('en-US')
 const s=fullStreak(fullDay(day)?0:1)
 $('walletText').textContent='Today +'+day.copper+(s?' · '+s+' perfect day'+(s===1?'':'s'):'')
 $('packToday').hidden=db.wins!==0
}
function copperHelp(){
 popup('<h2>Habit rewards</h2><p>Each habit normally earns 10 XP. The first five checks each day earn 5 copper each. Extra checks earn 2 each.</p><p>Finish the full list for an extra 25 XP and 20 copper. Your first completed list sets today’s target.</p><h3>Perfect-day milestones</h3>'+
 [[3,30],[7,75],[14,150],[30,300]].map(([n,v])=>'<div class="track">'+n+' days <b>+'+v+' XP · +'+v+' copper</b></div>').join('')+
 '<p>Perfect days require all habits. The regular streak also counts sleep XP. Correcting a check reverses its XP. Copper stays in your purse, and a repeat check cannot pay twice.</p><p>Earlier checks retain their XP. Only new checks earn copper. Spend it on supplies in the Level 1 Rucksack.</p>')
}
function habitPowerHTML(){
 const n=Object.values(db.days).reduce((a,d)=>a+d.done.length,0)
 pillarBonus.c=null;const pb=pillarBonus()
 const s={n:freeMode?Math.max(15,n):n,hp:100+n*3+equipped(1)[2]+loadoutExtra().def+pb.hp,atk:12+n+formStage*2+equipped(0)[2]+loadoutExtra().atk}
 const milestones=['Swift hands · faster attacks','Heavy blows · double damage','Jade heart · heal on kills','Wind step · faster movement','Sun shield · halve damage']
 return '<div class="hpCard"><div class="hpHead"><small>HABIT POWER · '+n+' COMPLETED</small><div class="hpPills"><span>♥ '+s.hp+' HP</span><span>✦ '+s.atk+' ATK</span></div></div><p class="hpSub">Each checked habit adds 3 HP and 1 attack across all days. Unchecking reverses the bonus. Each evolution adds 2 attack.</p>'+(pb.L.body+pb.L.mind+pb.L.spirit?'<div class="hpRow hpPillar"><span>Pillars · Body '+pb.L.body+' · Mind '+pb.L.mind+' · Spirit '+pb.L.spirit+'</span><b>+'+pb.hp+' HP · '+Math.round(pb.crit*100)+'% crit · +'+pb.brews+' brew</b></div>':'')+milestones.map((t,i)=>{const on=s.n>=[1,3,5,8,12][i];return '<div class="hpRow'+(on?' on':'')+'"><span>'+t+'</span><b>'+(on?'Active':many([1,3,5,8,12][i],'habit'))+'</b></div>'}).join('')+'</div>'
}
function evolution(){
 const nextXp=levels[stage+1]
 const pct=nextXp?Math.min(100,Math.round((xp-formFrom())/Math.max(1,nextXp-formFrom())*100)):100
 const rows=names.map((t,i)=>{
  const cur=stage===i,unlocked=i<=stage
  return '<button type="button" class="track evoRow'+(cur?' cur':'')+'" onclick="gallery('+i+')">'+picture(i)+'<div><b>'+t+'</b><small>'+(cur?'Active form · '+xp+' XP':unlocked?'Unlocked':'Unlocks at '+levels[i]+' XP')+'</small></div><span class="evoBadge'+(cur?' cur':'')+'">'+(cur?'Current':unlocked?'Ready':'<i class=lock></i>Locked')+'</span></button>'
 }).join('')
 popup('<div class="evoModal"><h2>Evolution</h2>'+(nextXp?'<div class="evoProg"><div class="row"><small>'+names[stage]+' → '+names[stage+1]+'</small><b>'+xp+' / '+nextXp+' XP</b></div><progress value="'+pct+'" max="100"></progress></div>':'<div class="evoProg"><small>Peak Enlightenment Reached · '+xp+' XP</small></div>')+'<div class="evoList">'+rows+'</div></div>')
}
const dayName=k=>new Date(k+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',...(k.slice(0,4)===key().slice(0,4)?{}:{year:'numeric'})})
function historyView(){popup('<h2>Journey history</h2><p>'+many(db.wins,'victory','victories')+' · '+(db.wins*25+(db.focusBattleDelta||0))+' battle XP</p>'+Object.keys(db.days).sort().reverse().map(k=>'<div class="track dayRow"><strong>'+dayName(k)+'</strong><span>'+many(db.days[k].done.length,'habit')+(db.days[k].log[0]?' · '+db.days[k].log[0]+'h sleep':'')+(db.days[k].log[1]?' · '+db.days[k].log[1]+' kcal':'')+'</span><b>'+score(db.days[k])+' XP · '+(db.days[k].copper||0)+' copper</b></div>').join(''))}
function edit(mode){
let prefs=mode===2,ids=[0]
popup('<h2>'+(prefs?'Daily goals':'Sleep')+'</h2><p>'+'Earn 20 XP for reaching your sleep goal.'+'</p><form>'+ids.map(i=>'<label>'+units[i]+'<input required type=number step=0.1 min="'+(prefs?.1:0)+'" max="'+(i?99999:24)+'" value="'+(prefs?db.goals:day.log)[i]+'"></label>').join('')+(prefs?'<p>One habit per line. Renaming removes today’s checkmark.</p><textarea required>'+esc(db.tasks.join('\n'))+'</textarea>':'')+'<button>Save</button></form>')
document.querySelector('form').onsubmit=e=>{e.preventDefault();let f=e.target;if(prefs){let tasks=[...new Set(f.querySelector('textarea').value.split('\n').map(t=>t.trim()).filter(Boolean))];if(!tasks.length)return alert('Add a habit');habitAdapter.editTasks(tasks)}
ids.forEach((i,j)=>(prefs?db.goals:day.log)[i]=+f.elements[j].value);day.goals=db.goals.slice();modal.close();draw()}
}
function settings(){popup('<div class="settingsModal"><h2>Settings</h2><div class="setGroup"><label class=setSwitch><input id=homeSounds type=checkbox '+(window.HomeSounds?.on()?'checked':'')+' onchange="HomeSounds.set(this.checked)">Bamboo sounds</label><p>Soft knocks when you touch bamboo on the Home Screen and in its menus.</p></div><div class="setGroup"><label class=setSwitch><input id=music type=checkbox '+(window.GameMusic?.on()?'checked':'')+' onchange="GameMusic.set(this.checked)">Music and wind</label><p>Quiet pieces with rests while you explore Flower-Fruit Mountain, and drums in fights.</p></div><div class="setGroup"><label class=setSwitch><input id=steps type=checkbox '+(window.Footsteps?.on()?'checked':'')+' onchange="Footsteps.set(this.checked)">Footsteps</label><p>Grass, snow, dirt, wood and stone each sound different.</p></div><div class="setGroup"><label class=setSwitch><input id=fightSounds type=checkbox '+(window.FightSounds?.on()?'checked':'')+' onchange="FightSounds.set(this.checked)">Fight sounds and vow bell</label><p>Wukong and his enemies in fights. A blade scrape means a blow is coming. Also the soft bell when you keep a vow. Sounds made with elevenlabs.io.</p></div>'+(window.StaffMoves?.has()?'<div class="setGroup"><label class=setSwitch><input id=carryStaff type=checkbox '+(StaffMoves.wants()?'checked':'')+' onchange="StaffMoves.setCarry(this.checked)">Carry the staff</label><p>He holds it while he walks and runs, and fights start with it in his hand. Off: he keeps it in his ear.</p></div>':'')+'<div class="setGroup"><label class=setSwitch><input id=showFps type=checkbox '+(speedMeter.on?'checked':'')+' onchange="speedMeter.set(this.checked)">Show frame rate</label><p>Small numbers in the corner while you play, for finding stutter.</p></div><div class="setGroup"><label><input id=free type=checkbox '+(freeMode?'checked':'')+' onchange="setFree(this.checked)">Unlimited arena</label><p>Practice with unlimited health and no ability cooldowns. Switching modes ends the current fight. Practice awards no XP.</p></div><div class="setGroup"><p>Progress stays in this browser. Back up before switching devices or opening another copy.</p><div class="setBtns"><button onclick="backup()">Export progress</button><button onclick="document.querySelector(\'input[type=file]\').click()">Import progress</button></div><input hidden type=file accept=".json" onchange="restore(this)"></div><button type="button" onclick="edit(2)">Edit vows and sleep goal</button><button type="button" class="setGuideBtn" onclick="codex()">Guide to fights and bosses</button><details class=setMore><summary>Habit power</summary>'+habitPowerHTML()+'</details></div>')}
function backup(){db.lastBackup=Date.now();persist();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(habitAdapter.attachToBackup(db))],{type:'application/json'}));a.download='Wukong-progress-'+key()+'.json';a.click();showNotice()}
// Reminds players to export progress, since browser storage can be cleared.
function showNotice(){
 const box=$('notice');if(!box)return
 const days=Object.values(db.days).filter(score).length,now=Date.now()
 const since=db.lastBackup?Math.floor((now-db.lastBackup)/864e5):null
 let html=''
 if(storageProblem||habitStorageProblem)html='<b>Progress is not saving.</b> This browser is refusing to store data. Export a backup now so nothing is lost.'
 else if(days>=3&&(since===null||since>=7)&&!(db.backupSnooze>now))html='<b>Back up your progress.</b> '+(since===null?'You have not exported a backup yet.':'Your last backup was '+since+' days ago.')+' Browsers can clear saved data, especially on iPhone.'
 box.hidden=!html
 if(html)box.innerHTML='<p>'+html+'</p><div class=row><button class=gold onclick="backup()">Export backup</button>'+(storageProblem?'':'<button onclick="snoozeBackup()">Later</button>')+'</div>'
}
function snoozeBackup(){db.backupSnooze=Date.now()+864e5;persist();showNotice()}
async function restore(input){try{let x=JSON.parse(await input.files[0].text()),strings=a=>Array.isArray(a)&&a.every(t=>typeof t==='string'),nums=a=>Array.isArray(a)&&a.length===5&&a.every(v=>Number.isFinite(v)&&v>=0)
if(!strings(x.tasks)||!x.tasks.length||!nums(x.goals)||!Number.isSafeInteger(x.wins)||x.wins<0||!x.days||Array.isArray(x.days)||typeof x.days!=='object'||!Object.entries(x.days).every(([k,d])=>/^\d{4}-\d\d-\d\d$/.test(k)&&strings(d.done)&&nums(d.log)&&(d.goals===undefined||nums(d.goals))))throw Error()
if(x.version>SAVE_VERSION)return alert('This backup comes from a newer version of Wukong. Update the app before importing it.')
if(confirm('Replace current progress with this backup?')){db=migrate(x);habitAdapter.restoreFromBackup(x);delete db.habitsFirst;run=null;active=false;modal.close();draw()}}catch{alert('Choose a valid Wukong backup.')}finally{input.value=''}}
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),panel=$('panel'),keys=new Set()
canvas.width=800;canvas.height=940;c.scale(2,2)
let run,active=false,drag,stats,last=0

let freeMode=false,practice=db.wins,formStage=0
try{freeMode=localStorage.wukongUnlimited==='on'}catch{}
let practiceGift=null
// A separate replay lets later saves and Unlimited players visit the story
// without changing the selected arena, saved checkpoint or practice preference.
let mountainReplay=null
// camps: with the four foothill camps, as at the very start of the game. story: with the cutscenes that start by themselves.
function startMountainReplay(camps=false,story=false){
 if(run||mountainReplay)return
 mountainReplay={freeMode,practice,practiceGift,camps,scenes:story?['peach','bamboo']:null}   // the films of the next two valleys stay out of it
 practice=0;practiceGift=null;freeMode=true
 refreshStats();startFight()
}
function exitMountainReplay(){
 if(!mountainReplay)return
 active=false;run=null;drag=null;keys.clear()
 ;({freeMode,practice,practiceGift}=mountainReplay)
 mountainReplay=null
 refreshStats()
}
const storySpeakers=[
 ['Elder Gibbon','The imps scattered our little ones. Clear the camp, then take the west path to Flower-Fruit Hill shrine. Look for pink flowers.'],
 ['Old Fisher','A raft needs sturdy timber and river reeds. Gather two bundles of reeds along the south bank and a fallen log by the woods, then lash them together at my landing.'],
 ['Young Monkey','I’m afraid of the water, and imps were lurking near the north bank. Stay close until we reach the camp on the other side!'],
 ['Monkey Elder','The water hides our old home, and the Jade Lion who threw us out of it. None of us can beat him. Light the sun, the moon and the star, then go in behind the curtain.'],
 ['Wounded Monkey','They waited in the trees—and more are hiding along the ridge! Break both waves so the troop can pass.'],
 ['Subhuti','I name you Sun Wukong. Report to the training yard and strike three wooden dummies to prove your discipline.'],
 ['Subhuti','Come to my back gate in the third watch. Three knocks in the order of the falls will open the door.'],
 ['Senior Disciple','At Crescent Moon shrine, step out of three red rings. Stone can shield you once.'],
 ['Monkey Scout','I followed the marks of his cages up the north road, to a fence full of guards. Some of ours are still locked inside. Go in quietly. If a guard sees you, he rings his bell.'],
 ['Elder Gibbon','His winter camp is at the end of this road. Three guards hold the yards, and Havoc waits behind them with the rest of our troop. Bring them home.']
]
function storySpeaker(r){
 const away=r.subzone==='lingtai'||(r.wave===8&&r.returnedFromLingtai)
 return (away&&LingtaiInterlude.DIALOGUE_OVERRIDES[r.wave])||storySpeakers[r.wave]
}
function storyOffers(m){
 const n=m.nodes,k=m.route,w=m.wild
 const shift=(p,x,y)=>({x:p.x+x,y:p.y+y})
 return [shift(m.origin,60,-38),k.fisher,n[1],shift(n[2],68,65),
  shift(w.falls,72,72),k.guide,shift(k.yard,60,0),shift(k.gate,78,20),k.scout,window.NorthRoad?.offer(n)||shift(n[8],-68,58)]
}
// Quest 9: the scout who talks in the burnt village waits there. A save made up north, where he used to wait, still finds him there.
function meetScout(r){
 const k=r.land.route,v=r.land.wild?.village
 if(k&&v&&!r.subzone&&r.wave===8)k.offers[8]=Math.hypot(r.px-k.scout.x,r.py-k.scout.y)<3000||r.land.solid(v.x-246,v.y+44)?k.scout:{x:v.x-246,y:v.y+44}
}
function pendingOffer(r){
 if(r?.fighter)return false; return !!r?.travel&&!!r.land.route&&r.legacyFight!==r.wave&&!r.collected.includes(100+r.wave)
}
function inReach(r,p,range=93){return Math.hypot(r.px-p.x,r.py-p.y)<=range}
function offerStory(r){
 if(!pendingOffer(r)||!inReach(r,r.land.route.offers[r.wave]))return
 const [name,line]=storySpeaker(r)
 active=false;keys.clear();drag=null;r.travel.auto=false;r.travel.path=null
 r.offered=r.wave;deck();paint()
 panel.innerHTML='<small>'+name+' · QUEST '+(r.wave+1)+' / 10'+(mountainReplay?' · REPLAY':'')+'</small><h2>'+mountainStages[r.wave][1]+'</h2><p>“'+line+'”</p><button class="gold" onclick="acceptStory()">Accept quest</button><button onclick="deferStory()">Maybe later</button>'
}
function deferStory(){
 if(!run||run.offered!==run.wave)return
 run.offered=null;startFight()
}
function acceptStory(){
 const r=run
 if(!pendingOffer(r)||r.offered!==r.wave||!inReach(r,r.land.route.offers[r.wave]))return
 r.offered=null;r.action='';r.nearNpc=null
 r.collected.push(100+r.wave)
 if(STAYS.includes(r.wave)&&!r.subzone)r.giver={...r.land.route.offers[r.wave],wave:r.wave}
 // Talking to the giver also counts as meeting the escort, teacher or scout.
 const contact=({2:83,5:85,8:86})[r.wave]
 if(contact&&!r.collected.includes(contact))r.collected.push(contact)
 if(r.wave===0||r.wave===5)bless(r)
 saveQuest(r)
 if(r.subzone==='lingtai'&&r.wave===6&&StoryScenes.fresh('taps')&&StoryScenes.play('taps'))return
 if(r.subzone==='lingtai'&&r.wave===7)mountainTime.set('third watch')
 startFight()
}
// Who stands at each quest offer (same order as storySpeakers): a villager's painting, or one of the troop and whether in the special pose.
const ROLE_FOLK={elder:1,fisher:1},OFFER_BODY={0:['elder'],1:['fisher'],2:['pale',true],3:['elder'],4:['scout',true],8:['scout'],9:['elder']}
// Whoever gave the quest stays where he is until Wukong has walked off, instead of vanishing.
const STAYS=[0,1,3,9]                   // the quests whose giver is a villager with nowhere to be
function drawGiver(r,cy){
 const g=r.giver;if(!g)return
 if(r.subzone||r.wave!==g.wave||Math.hypot(r.px-g.x,r.py-g.y)>900){r.giver=null;return}
 const x=g.x-r.px+200,y=g.y-r.py+cy
 c.save();giverBody(r,x,y,r.px<g.x);c.restore()
}
function giverBody(r,x,y,left){
 const [who,special]=OFFER_BODY[r.wave]||[]
 if(ROLE_FOLK[who]){c.fillStyle='#00000038';c.beginPath();c.ellipse(x,y+5,25,8,0,0,7);c.fill();folkBody(who,x,y+4,r.time||0,false,left)}
 else if(who)Troop.draw(c,who,x,y+4,{face:left?-1:1,special,time:r.time})
 return !!who
}
function drawOffer(r,q,x,y){
 if(x< -40-gameHUD.wing||x>440+gameHUD.wing||y<70||y>gameHUD.height+42)return
 c.save()
 if(r.subzone==='lingtai');   // he is drawn with everybody else there (lingtai-quests.js)
 else if(r.wave===5||r.wave===6){
  const portrait=castPortrait(0,0)
  if(portrait)c.drawImage(portrait,x-30,y-60,60,60)
 }else{
  const left=r.px<q.point.x
  if(!giverBody(r,x,y,left)){   // the Senior Disciple has no painting yet
   c.translate(x,y);c.scale(.78,.78);babySprite({...r,x:0,y:-18,face:left?-1:1,walk:0});c.restore();c.save()
  }
 }
 if(r.offered===r.wave){c.restore();return}   // his card is open: his name is on it already
 const by=y-(ROLE_FOLK[OFFER_BODY[r.wave]?.[0]]?116:71)+Math.sin(r.time*3)*3
 c.fillStyle='#b3261e';c.strokeStyle='#fdf0cd';c.lineWidth=2;c.beginPath();c.roundRect(x-14,by-14,28,28,6);c.fill();c.stroke()   // a red seal
 c.textAlign='center';c.font='bold 20px system-ui';c.fillStyle='#fdf0cd';c.fillText('!',x,by+7)
 mapLabel(x,y+23,storySpeaker(r)[0],'#ffe7ac')
 c.restore()
}

function gift(){return freeMode?(practiceGift?.level===practice?practiceGift:null):db.gift}
function setGift(index,limited){
 const item={level:arenaWins(),index,limited}
 if(freeMode)practiceGift=item
 else{db.gift=item;draw()}
}
let lastFightDamage=0
function bossGift(){
 const dmgLine=lastFightDamage>0?' · '+Math.round(lastFightDamage)+' dmg':''
 panel.innerHTML='<small>STAGE 10 / 10 · '+(freeMode?'PRACTICE VICTORY':'VICTORY · +'+(db.lastBattleXp||25)+' XP')+dmgLine+'</small><h2>'+(arenaWins()===10?'Journey complete':'Boss blessing')+'</h2><p>Lasts through level '+(arenaWins()+1)+'</p>'+['+25% attack','+25% attack speed','Reduce damage by 25%'].map((name,i)=>'<button onclick="pickGift('+i+')">'+name+'</button>').join('')
}
function pickGift(i){
 if(gift()?.index!==-1)return
 const limited=!!gift().limited
 setGift(i,limited)
 panel.innerHTML='<small>BLESSING EQUIPPED</small><h2>'+['Power','Speed','Protection'][i]+'</h2><button class=gold onclick="startFight('+limited+')">'+(arenaWins()===10?'Epilogue trials':'Next level')+'</button><button onclick="location.hash=&quot;today&quot;">Back to Today</button>'
}
function arenaWins(){return freeMode?practice:db.wins}
// Level 2 in Unlimited mode is the new map 2, the Underworld. The story still has the old one until its quests exist.
function underLevel(){return freeMode&&!mountainReplay&&practice===1}
// THE STORY AFTER MAP 1. Map 2 is the Underworld (its place is in db.under). A save that got past Map 1 without the staff
// goes down to the Dragon Palace first. The old sea map, once level 2, keeps its own checkpoint and stays under More ways to play.
const underStory=()=>!freeMode&&!mountainReplay&&db.wins===1
const palaceDone=()=>(db.palace?.step||0)>=PalaceQuests.STEP.done
function oldSea(){if(gift()?.index===-1)bossGift();else startFight()}
function playStory(){
 if(run||!underStory())return startFight()
 if(palaceDone()){Underworld.preview('story');mountainReplay.own=true;refreshStats();return}
 WolfCave.goBack()
 if(db.palace?.step)return
 PalaceQuests.begin()
}
function setFree(value){
 if(mountainReplay)exitMountainReplay()
 freeMode=value
 try{localStorage.wukongUnlimited=value?'on':'off'}catch{}
 modal.close();resetPractice()
}
function resetPractice(){
 if(mountainReplay)exitMountainReplay()
 active=false;run=null;keys.clear();drag=null
 practice=Math.max(0,Math.min(9998,Math.floor(Number($('levelPick').value)||1)-1))
 $('levelPick').value=practice+1
 refreshStats()
}
$('levelPick').value=practice+1
$('formPick').innerHTML=names.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
function adventure(){location.hash='game'}
function refreshStats(inBag=false){
 formStage=freeMode&&!mountainReplay?.own?Number($('formPick').value):stage   // own = the story, played inside a replay
 $('sandbox').hidden=!freeMode||!!mountainReplay
 const n=Object.values(db.days).reduce((a,d)=>a+d.done.length,0)
 const old=stats
 $('gearSummary').innerHTML='<button onclick="armory()"><i class=vest></i><em class=tag>Equipment</em><small>'+equipped(0)[0]+' · '+equipped(1)[0]+'</small></button>'
 pillarBonus.c=null;const pb=pillarBonus()
 stats={n:freeMode?Math.max(15,n):n,hp:100+n*3+equipped(1)[2]+loadoutExtra().def+pb.hp,atk:12+n+formStage*2+equipped(0)[2]+loadoutExtra().atk}
 if(run?.combat&&!run.travel)run.combat=combatModifiers(run.wave-1);if(run?.fighter&&run.combat)Object.assign(run.combat,Fighter.rank())
 if(run&&old)run.hp=Math.max(1,run.hp+stats.hp-old.hp)
 $('stats').innerHTML=habitPowerHTML();$('stats').hidden=true
 if(run?.animal&&formLock(run.animal.i))run.animal=null
 if(run)for(let i=0;i<arts.length;i++)if(lockReason(i))run.buff[i]=0
 deck();$('player').src=WukongForms.portrait(formStage)
 $('hint').textContent=formStage<2?'Pick a move and tap Attack to rush the nearest monster. Drag to steer. Punches repeat in reach. Hook hits nearby enemies.':'Tap Attack to rush in or drag to move. Wukong strikes automatically in reach.';$('player').className=formStage===2?'third':''
 if(location.hash==='#game'&&!active&&!inBag)menu()
}
function route(){
 satchel.close()
 if(location.hash==='#world')location.hash='game'
 const falls=location.hash==='#falls',trails=location.hash==='#trails'
 const lessons=location.hash==='#lingtai'
 const valleyMatch=location.hash.match(/^#valley(?:-(fight-)?([LC][1-5]))?$/i),valley=!!valleyMatch
 const foothillMatch=location.hash.match(/^#foothills-fight-([1-4])$/i)
 const combatDemo=location.hash.match(/^#combat(?:-(tap|charge|dodge|hit|death|defeated|ignite|dissolve|sunder|pillar|decoy))?$|^#(staff)(?:-([1-5]))?$/i)   // #staff-1 to -5: his five forms fighting with the staff
 const carryMatch=location.hash.match(/^#carry(?:-([1-5]))?$/i);   // #carry-1 to -5: walking the map with the staff in his hand
 const sneak=location.hash==='#stealth',launch=lessons||!!carryMatch||falls||trails||sneak||valley||!!foothillMatch||!!combatDemo||location.hash==='#quests'
 if(launch)history.replaceState(null,'','#game')
 let play=location.hash==='#game'
 $('today').hidden=play;$('game').hidden=!play
 document.querySelectorAll('.tabs a').forEach((a,i)=>a.classList.toggle('active',!!i===play))
 if(!valley&&!foothillMatch&&!combatDemo)pauseFight();window.scrollTo(0,0)
 if(!play)cultivationView()
 if(foothillMatch){
  const sp=document.getElementById('wukongSplash');if(sp)sp.remove()
  const idx=Math.max(0,Math.min(3,+foothillMatch[1]-1))
  if(!run)startMountainReplay()
  if(run&&run.land.wild?.forts?.[idx]){
   active=true;panel.innerHTML='';run.pvPreview=true
   const fort=run.land.wild.forts[idx]
   run.fighter=Fighter.normalize({cleared:[0,1,2,3].map(i=>i<idx),materials:Fighter.camps.slice(0,idx).map(c=>c.item)})
   run.wave=fort.first-1
   Fighter.prepare(run)
   run.px=fort.x-54;run.py=fort.y+48;run.x=run.px;run.y=run.py
   engage(run,fort,false)
   ArenaMist.snap(run)
   deck();paint()
  }
  return
 }
 if(combatDemo){
  const sp=document.getElementById('wukongSplash');if(sp)sp.remove()
  if(!run)startMountainReplay()
  if(run){
   active=true;panel.innerHTML='';run.pvPreview=true
   const mode=(combatDemo[1]||combatDemo[2]||'').toLowerCase()
   if(mode==='staff'){StaffMoves.test();if(combatDemo[3])formStage=combatDemo[3]-1}
   const camp=run.land.wild?.peachValley?.byId?.C1
   if(camp&&window.PeachValley){
    PeachValley.warp('C1')
    PeachValley.startCampBattle(run,camp)
    run.x=camp.x-42;run.y=camp.y+44;run.px=run.x;run.py=run.y
    if(run.foes[0]){run.foes[0].x=camp.x+24;run.foes[0].y=camp.y+40}
    if(run.foes[1]){run.foes[1].x=camp.x+64;run.foes[1].y=camp.y-42}
    if(mode==='tap'){run.focus=2;run.combo=1;run.punch={a:0,t:.06,id:1,mult:1,hit:false};run.slashFX={x:run.x+32,y:run.y,a:0,t:.22,heavy:false};run.pop={x:run.foes[0].x,y:run.foes[0].y,value:'+24',life:.42}}
    else if(mode==='charge'){run.focus=3;run.charging=.86;run.callout={text:'CHARGING HEAVY...',col:'#ffe484',t:1.4,x:run.x,y:run.y-42}}
    else if(mode==='dodge'){run.focus=1;run.dodge={t:.16,dx:-.72,dy:.69};run.face=-1;run.dodgeTrail={ox:run.x+56,oy:run.y-52,dx:-.72,dy:.69,t:.34};run.callout={text:'DODGE!',col:'#ffe684',t:.9,x:run.x,y:run.y-38}}
    else if(mode==='hit'){run.hp=Math.max(1,stats.hp-22);run.hitAnim={t:.06,dur:.48,dx:-1,dy:.2};run.hurt=.24}
    else if(mode==='death'){run.x=camp.x;run.y=camp.y+22;run.px=run.x;run.py=run.y;run.hp=0;run.dying={t:0,dur:2.15,dx:-1,dy:.15,cardShown:false}}
    else if(mode==='defeated'){run.x=camp.x;run.y=camp.y+22;run.px=run.x;run.py=run.y;run.hp=0;run.dying={t:2.15,dur:2.15,dx:-1,dy:.15,cardShown:true}}
    else if(mode==='sunder'||mode==='pillar'||mode==='decoy'){
     run.qi=85;run.qiCd={sunder:0,pillar:0,decoy:0};run.focus=2
     HabitQi.cast(run,mode)
     if(mode==='sunder'&&run.qiCast){run.qiCast.t=.29;HabitQi.tick(run,.02)}
     else if(mode==='pillar'&&run.qiPillar){run.qiPillar.t=.55;if(run.qiCast)run.qiCast.t=.32}
     else if(mode==='decoy'&&run.qiDecoy){run.qiDecoy.t=.45;if(run.qiCast)run.qiCast.t=.20}
    }
    ArenaMist.snap(run)
    if(mode==='defeated'){showDefeatCard(run)}
    if(mode==='ignite'){ArenaMist.demoIgnite(run)}
    else if(mode==='dissolve'){ArenaMist.demoDissolve(run)}
    deck();paint()
   }
  }
  return
 }
 if(valley){
  const sp=document.getElementById('wukongSplash');if(sp)sp.remove()
  if(!run||!run.land?.wild?.peachValley){run=null;startMountainReplay()}
  if(run&&window.PeachValley&&run.land?.wild?.peachValley){
   active=true;panel.innerHTML='';run.pvPreview=true
   const targetId=(valleyMatch[2]||'L4').toUpperCase()
   if(valleyMatch[1]&&run.land.wild.peachValley.byId[targetId]?.kind==='camp'){
    PeachValley.warp(targetId)
    PeachValley.startCampBattle(run,run.land.wild.peachValley.byId[targetId])
    ArenaMist.snap(run);paint()
   }else{
    PeachValley.warp(targetId)
   }
  }
  return
 }
 if(carryMatch){if(!run)startMountainReplay();StaffMoves.test(true);if(carryMatch[1])formStage=carryMatch[1]-1}
 if(launch&&!run){
  startMountainReplay(false,!(falls||trails||sneak))
  if(lessons){
   run.wave=5
   for(const node of run.land.nodes.slice(0,5))node.pack=[]
   lingtai.enter(run)
   deck();paint()
  }
  if(trails){
   const o=run.stops[0]
   run.wave=1;run.land.nodes[0].pack=[]
   run.collected.push(100,110,111)
   run.px=o.x-46;run.py=o.y+49
   run.message='Mint diamonds · Map opens the logbook';run.notice=3
   deck();paint()
  }
  if(falls){
   const r=run,f=r.land.wild.falls
   r.wave=3;r.collected.push(100,101,102,103,110,111,112,113)
   for(const node of r.land.nodes.slice(0,3))node.pack=[]
   r.px=f.x;r.py=f.y+72;r.vista=true
   deck();paint()
  }
  if(sneak){
   const r=run,p=r.land.route.scout
   r.wave=8;r.px=p.x-58;r.py=p.y+24
   for(const n of r.land.nodes.slice(0,8))n.pack=[]
   deck();paint()
  }
 }
}
function pauseFight(){if((run?.travel||run?.hall)&&!freeMode)saveQuest(run)
 // Beaten: there is nothing to pause. The fall and the defeat card stay, the pause menu would wipe the card.
 if(run?.dying){dropTouches();active=!$('game').hidden;last=performance.now();deck();return}
 active=false;deck();dropTouches();menu()}
// A finger still held on the game would swallow the first tap on Resume.
function dropTouches(){
 for(const id of [combatTouch?.id,combatTouch?.second?.id,travelTouch?.id,drag?.id])if(id!=null&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id)
 combatTouch=travelTouch=drag=null;keys.clear()
}
function menu(){$('arenaTitle').textContent=locationName();deck();if(!run&&gift()?.index===-1&&!underStory()){bossGift();return}if(run?.blessing){blessings();return}
 paint()
 panel.innerHTML=(run?'':'<div id=idleSpace></div>')+(run?'<small>LEVEL '+(arenaWins()+1)+'　 ·　 '+(freeMode?(run.challenge?'CHALLENGE':'PRACTICE'):many(stats.n,'HABIT','HABITS'))+'</small><h2>'+(mountainReplay?'Quest replay · Paused':'Battle paused')+'</h2><small>'+chapter()[2]+'</small>':
  // The place name is already the page heading, so the card only names the next goal.
  '<h2>'+chapter()[2]+'</h2>')+'<p>'+(run?'':'Level '+(arenaWins()+1)+'　 ')+'♥ '+stats.hp+' max HP　 ✦ '+(Math.round(stats.atk*(run?.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*10)/10)+' attack</p><button class=gold onclick="playStory()">'+(run?'Resume':freeMode?(underLevel()?'Walk the Underworld':'Unlimited practice · camp fights'):db.checkpoint?'Continue story':'Start story')+'</button>'+(freeMode&&!run?'<button onclick="setFree(false);playStory()">Story · Save progress</button>'+(underLevel()?'':'<button onclick="startFight(true)">Challenge · limited HP</button>'):'')+(!run&&underLevel()?'<p>Nothing saved here':'<p>10 stages · '+(freeMode?'Story saves XP · Practice does not':'25 XP on victory'))+'</p>'
 if(run?.combat&&!run.travel&&!freeMode)satchel.battlePanel(run);if(run&&!run.travel)panel.insertAdjacentHTML('beforeend','<button id=abandon onclick="retreatFight()">'+(run.fighter?.locked?'Retreat (Reset camp)':'Retreat')+'</button>')
 if(!run&&!mountainReplay){
  Fighter.offerSwitch();if(freeMode||db.wins>0||db.checkpoint){
   panel.insertAdjacentHTML('beforeend','<button onclick="startMountainReplay(false,true)">Play Flower-Fruit quests</button><p>Quest replay · Unlimited HP · No story progress saved</p>')
   if(underStory())panel.insertAdjacentHTML('beforeend','<button onclick="oldSea()">The old sea map</button>')
   if(freeMode&&!underLevel())panel.insertAdjacentHTML('beforeend','<button onclick="location.hash=\'underworld-story\'">Walk the Underworld</button><p>Map 2 so far · Its first two quests</p>')
  }else panel.insertAdjacentHTML('beforeend','<p>Demons have camped on your mountain. Drive them out of all four camps.</p>')
 }
 if(mountainReplay)panel.insertAdjacentHTML('beforeend','<button onclick="exitMountainReplay()">Leave quest replay</button>')
}
function startFight(challenge=false){if(!run&&underLevel()){location.hash='underworld-story';return}$('arenaTitle').textContent=locationName()
 if(!run){const bonus=gift()?.index;run={subzone:null,challenge,guard:bonus===2,stone:0,rockWait:0,cd:Array(6).fill(0),buff:Array(6).fill(0),pulse:0,x:200,y:302,hp:stats.hp,wave:0,power:bonus===0?1.25:1,speed:bonus===1?1.25:1,foes:[],cool:0,inv:0}
 const cp=!freeMode&&db.checkpoint
 if(cp&&cp.level===db.wins&&Number.isInteger(cp.wave)&&cp.wave>=0&&cp.wave<=9)run.wave=cp.wave;if(!freeMode&&db.wins===0&&(!cp||cp.fighter))run.fighter=db.fighter=Fighter.normalize(db.fighter||{})
 openLand(run)
 if(cp&&cp.level===db.wins&&cp.wave===run.wave){
  run.speed=Number(cp.speed)||1;run.power=Number(cp.power)||1;run.collected=Array.isArray(cp.collected)?cp.collected:[];run.hp=Math.max(1,Math.min(stats.hp,Number(cp.hp)||stats.hp))
  if(cp.world===4&&Number.isFinite(cp.px)&&Number.isFinite(cp.py)){run.px=clampX(cp.px);run.py=clampY(cp.py)}
  if(cp.world===4&&cp.subzone==='lingtai'&&run.land.route&&LingtaiInterlude.isInterludeStage(run.wave)){
   lingtai.enter(run,cp)
  }else if(!run.fighter&&cp.world===4&&Array.isArray(cp.survivors)){
   const camp=goal(run);run.summoned=!!cp.summoned
   // Honour a retreat from a pre-update fight, even on a converted stage.
   if(run.land.route&&cp.survivors.some(hp=>hp>0)&&camp.pack.some(f=>cp.survivors[f.seed/2]!==f.max))
    run.legacyFight=run.wave
   if(run.wave<9)for(let i=camp.pack.length;i<7;i++)if(cp.survivors[i]>0&&run.land.id===0)camp.pack.push({...camp.pack[0],skin:null,seed:i*2,slot:1,called:true,role:'punch',boss:false,featured:false,max:Number(cp.survivors[i]),homeX:camp.x+30})
   const alive=camp.pack.filter(f=>Number(cp.survivors[f.seed/2])>0)
   if(alive.length)camp.pack=alive
   for(const f of alive){
    f.hp=Math.min(f.max,Number(cp.survivors[f.seed/2]))
    // A retreat below half health has already triggered the King's burst.
    if(run.land.route&&run.wave===9&&f.featured&&f.hp<=f.max/2)f.phase2=true
   }
  }
  if(!run.fighter&&run.land.route&&run.wave===0&&has(110))goal(run).pack=[]
  if(!run.fighter&&run.land.route&&run.wave===3&&!has(45)&&has(89))
   run.puzzle={lit:has(90)?[0,1]:[0],steps:[],show:-1,on:null}
  // Older builds let players save on top of the falls.
  const f=run.land.wild?.falls
  if(f&&cliffSolid(run.px-f.x,run.py-f.y,has(45))){run.px=f.x;run.py=f.y+74}
  if(cp.world===4&&run.land.wild&&run.land.solid(run.px,run.py)&&
     (foothills.coverage(run.px,run.py)||dist(run.land.wild.village,{x:run.px,y:run.py})<520)){
   // Keep the saved location whenever possible. Only relocate a blocked foot.
   search:for(let d=8;d<=240;d+=8)for(let k=0;k<32;k++){
    const x=clampX(run.px+Math.sin(k*Math.PI/16)*d),y=clampY(run.py+Math.cos(k*Math.PI/16)*d)
    if(!run.land.solid(x,y)){run.px=x;run.py=y;break search}
   }
  }
  meetScout(run)
  if(cp.giver&&!run.fighter&&!run.subzone&&STAYS.includes(run.wave)&&has(100+run.wave))run.giver={...run.land.route.offers[run.wave],wave:run.wave}
  if(cp.blessing){
   if(run.subzone&&run.wave===5)run.journeyCard=LingtaiInterlude.TRANSITIONS.departToLingtai
   run.blessing=true;deck();paint();blessings();return}
 }if(run.fighter){if(run.fighter.fighting)Fighter.leave(run);else{Fighter.prepare(run);if(!cp)saveQuest(run)}} }
 active=true;panel.innerHTML='';last=performance.now();deck();focusHUD()
}
const stages=10
function unlimited(){return freeMode&&!run?.challenge&&!run?.roam?.pack?.uw}   // the Underworld's test links are real fights
function makePack(n,s,l){
 const pack=[],count=3+Math.floor((s-1)/2)
 const region=Math.min(9,l)
 const pool=[['punch','kick'],['charge','paw'],['kick','pit'],['paw','charge'],['punch','snare'],['snare','leap'],['pit','charge'],['charge','paw'],['snare','pit'],['charge','kick']][region]
 const slots=[[0,5],[-82,37],[82,37],[-65,-60],[65,-60],[-44,110],[44,110]]
 for(let i=0;i<count;i++){
  const featured=i===0&&s===themes[region][6],boss=featured||i===0&&s===stages
  const hp=Math.ceil((40+8*l)*(1+.18*(s-1)+.016*(s-1)**2)*(boss?5:1))
  const slot=featured?3:1+((i+s-1)%2),role=pool[(i+s-1)%2]
  const [x,y]=slots[i]
  pack.push({region,slot,featured,kind:boss?l%3+1:0,role,seed:i*2,homeX:n.x+x,homeY:n.y+y,x:n.x+x,y:n.y+y,hp,max:hp,boss,t:.85+i*.33,cycle:0})
 }
 return pack
}
// Face registration on the 150-unit character sheet, cloth, shadow, trim and rig.
const enemyRig=[
 [79,55,99,71,'#734737','#30202a','#ee6443','imp'],
 [80,41,93,76,'#564279','#2a233c','#ffca52','bell'],
 [80,41,121,65,'#364979','#241d35','#e8ad47','king'],
 [86,40,83,75,'#d85234','#722634','#ffcd6d','shrimp'],
 [84,54,71,49,'#8454ac','#37243a','#ffc65a','crab'],
 [70,42,70,66,'#514559','#221f32','#d7b273','robe'],
 [82,43,81,68,'#efdfc5','#806951','#edb34b','guard'],
 [73,42,74,62,'#d43b29','#822128','#ffce5b','drum'],
 [61,40,73,65,'#54538e','#292748','#ece4cb','guard'],
 [70,35,86,64,'#897653','#48302a','#edcf96','bear'],
 [76,36,127,69,'#514255','#252233','#7593cf','ox'],
 [71,38,96,59,'#36604f','#30241f','#eda949','tiger'],
 [92,41,75,59,'#825431','#44302a','#eeb14d','bear'],
 [93,50,85,82,'#df943c','#713725','#ffdf88','wind'],
 [68,46,76,54,'#da932e','#543529','#ffe294','wind'],
 [94,60,38,52,'#8554b0','#35204c','#f8ddaa','moth'],
 [46,55,64,64,'#c7afff','#6252a0','#f6efff','fox'],
 [78,48,105,64,'#ece7f2','#51395a','#cea887','robe'],
 [76,55,84,74,'#c44448','#732132','#ffb177','smoke'],
 [58,85,80,68,'#74513f','#382432','#ffa42a','pot'],
 [76,58,72,59,'#cf3324','#711a29','#ffc959','flame'],
 [67,43,90,74,'#834338','#392739','#e8b070','ox'],
 [58,34,56,54,'#5c4953','#292434','#ff7823','rock'],
 [83,41,96,50,'#a72f27','#391e24','#ffd171','king'],
 [85,42,95,69,'#85539a','#392241','#df98ed','spider'],
 [30,71,57,61,'#338885','#143e4a','#ffcc63','centipede'],
 [68,53,60,47,'#714434','#281928','#ffc25e','peng'],
 [83,36,82,64,'#687eb1','#2c344f','#fff2bc','lamp'],
 [71,36,83,66,'#d68a30','#822c23','#ffdf72','lamp'],
 [80,36,83,72,'#de3731','#6d1f32','#ffdf90','robe']
]
function stride(f,dx,dy,dt){
 const d=Math.hypot(dx,dy)
 f.gait=(f.gait||0)+d/(f.boss?7:5)
 f.moving=Math.max(0,Math.min(1,(f.moving||0)+(d>dt*4?9:-8)*dt))
 if(Math.abs(dx)>.05)f.heading=Math.sign(dx)
}
function patrol(r,n,dt){
 for(const f of n.pack){
  const ox=f.x,oy=f.y
  if(f.returning){
   const dx=f.homeX-f.x,dy=f.homeY-f.y,d=Math.hypot(dx,dy),k=Math.min(1,dt*(f.boss?80:103)/(d||1))
   f.x+=dx*k;f.y+=dy*k
   if(k===1||d<.01){f.returning=false;f.restUntil=r.fxTime+.55}
  }else{
   const a=Math.min(1,Math.max(0,r.fxTime-(f.restUntil||0)))
   f.x=f.homeX+Math.sin(r.fxTime*1.2+f.seed)*21*a
   f.y=f.homeY+Math.cos(r.fxTime*.88+f.seed)*13*a
  }
  stride(f,f.x-ox,f.y-oy,dt)
 }
}
function beastBody(f,r,size){
 const id=f.region*3+f.slot-1,[hx,hy,hw,hh,base,dark,trim,type]=enemyRig[id]
 const sheet=castPortrait(f.region,f.slot),locked=f.trap>0||r.buff[2]>0
 const t=locked?0:r.fxTime+f.seed,walk=locked?0:f.moving||0,phase=f.gait||0
 const swing=Math.sin(phase)*walk,breath=Math.sin(3.4*t),wind=f.plan?1-f.plan.left/f.plan.duration:0
 const strike=f.release?Math.sin(f.release/.32*Math.PI):0,hit=Math.max(0,f.flash||0)*6
 const flying=['moth','peng','smoke','wind'].includes(type),wings=['peng','moth'].includes(type)
 const leap=f.dash?.type==='leap'?Math.sin(Math.PI*f.dash.t/.32):0
 const dir=f.plan?Math.sign(Math.cos(f.plan.a))||1:f.dash?Math.sign(Math.cos(f.dash.a))||1:f.returning||!r.foes?f.heading||1:Math.sign(r.x-f.x)||1
 const bob=2.8*Math.abs(swing)+breath*1.5+(flying?7+5*Math.sin(5*t):0)
 const lean=10*strike-6*wind-7*hit+(f.dash?8:0)
 const ink=dark+'cb'
 c.save();c.scale(dir*size/100,size/100)
 c.translate(0,-leap*58)
 c.lineJoin=c.lineCap='round'
 function shape(d,fill,line=ink,w=1.05){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p)
  if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 }
 function joint(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
 function oval(x,y,w,h,fill,line=ink){c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=fill;c.fill();if(line){c.lineWidth=1.6;c.strokeStyle=line;c.stroke()}}
 function cloth(path,sx,sy,sw,sh,x,y,w,h,opacity=.9){
  if(!sheet)return
  c.save();c.clip(new Path2D(path));c.globalAlpha*=opacity
  const u=268/150
  c.drawImage(sheet,sx*u,sy*u,sw*u,sh*u,x,y,w,h);c.restore()
 }
 function metal(w){
  const g=c.createLinearGradient(-w,0,w,0)
  for(const [p,col] of [[0,dark],[.4,base],[.55,trim],[.7,base],[1,dark]])g.addColorStop(p,col)
  return g
 }
 function face(x,y,w,a){
  if(!sheet)return
  joint(x,y,a,()=>{
   const h=w*hh/hw
   c.beginPath();c.ellipse(0,0,w*.51,h*.52,0,0,7);c.clip()
   c.scale(id===16||id===25?-1:1,1)
   c.drawImage(sheet,(hx-hw/2)*268/150,(hy-hh/2)*268/150,hw*268/150,hh*268/150,-w/2,-h/2,w,h)
  })
 }
 function leg(x,y,side,scale=1){
  const step=phase+(side<0?Math.PI:0),lift=Math.max(0,Math.sin(step))*walk
  const kick=side===1&&f.lastMove==='kick'?strike:0
  joint(x,y,-.12*side-.52*Math.cos(step)*walk-.95*kick,()=>{
   c.scale(scale,scale)
   shape('M-7 -3 Q-9 6 -5 14 L6 15 Q10 3 6 -3Z',dark)
   cloth('M-7 -3 Q-9 6 -5 14 L6 15 Q10 3 6 -3Z',53,93,27,28,-8,-3,16,18)
   joint(0,12,.17+lift*.85-.6*kick,()=>{
    shape('M-6 -2 L7 -2 5 8 Q15 9 12 14 L-6 14 Q-8 8 -6 -2Z',base)
    cloth('M-6 -2 L7 -2 5 8 Q15 9 12 14 L-6 14 Q-8 8 -6 -2Z',49,111,27,28,-7,-2,19,17)
    shape('M-7 0 L7 0 6 3 -7 3Z',trim)
    shape('M-6 12 Q5 13 12 11 L12 15 -6 15Z',dark)
   })
  })
 }
 function wing(side){
  joint(side*9,-8,side*(.18+Math.sin(t*(type==='moth'?14:7))*.53-wind*.6),()=>{
   c.scale(side,1)
   if(type==='moth'){
    for(const k of [1,0])joint(0,0,k*1.26,()=>{
     shape('M0 2 Q12 -37 49 -40 Q56 -17 39 -1 Q20 11 0 2',metal(34))
     shape('M4 0 Q28 -12 46 -35 Q35 -3 4 0',base)
     cloth('M0 2 Q12 -37 49 -40 Q56 -6 39 -1 Q20 11 0 2',3,21,59,78,0,-40,54,47)
     oval(33,-21,7,8,trim);oval(32,-22,4,5,dark)
    })
   }else for(let j=0;j<7;j++)joint(0,0,.19*j-.82,()=>{
    c.scale(1-j*.047,1)
    shape('M0 -2 Q23 -16 57 -5 Q39 6 20 6 L0 4Z',j%2?trim:'#d68732')
    shape('M0 0 Q22 -3 49 -5 L20 1Z','#fff1b6',null)
   })
  })
 }
 function arm(side){
  const punch=side>0?strike:strike*.35
  joint(side*17+(side===1&&type!=='pot'?0:lean),side===1&&type!=='pot'?0:1-bob,side*(-.52+.5*swing)-punch*.82+side*wind*.45,()=>{
   if(type==='rock'||type==='king')c.scale(1.08,1.04);else c.scale(.83,.94)
   shape('M-8 -4 Q-14 0 -7 16 L7 16 Q11 0 6 -6Z',metal(10))
   cloth('M-8 -4 Q-14 0 -7 16 L7 16 Q11 0 6 -6Z',45,72,29,32,-10,-5,20,22)
   shape('M-10 3 Q0 8 10 2 L9 4 Q0 10 -9 5Z',trim)
   joint(0,14,-.64-.78*wind+.32*punch,()=>{
    shape('M-6 -3 Q-10 7 -6 14 L6 14 Q10 6 6 -3Z',base)
    cloth('M-6 -3 Q-10 7 -6 14 L6 14 Q10 6 6 -3Z',73,86,24,25,-8,-3,16,18)
    shape('M-8 8 L8 8 8 11 -8 11Z',trim)
    if(type==='crab'){
     joint(0,14,-1,()=>{
      for(let j of [-1,1])joint(0,0,j*(.32+.22*breath-.3*strike),()=>{
       c.scale(j,1);shape('M0 0 C15 -6 19 14 3 27 L7 13 1 17Z',metal(12))
      })
     })
    }else{
     shape('M-6 12 Q-11 17 -6 22 Q1 25 7 20 Q10 12 3 12Z',dark)
     for(let j=-1;j<2;j++)oval(j*3.6,16,2.4,3.3,base,null)
    }
    if(side===1&&['lamp','bell'].includes(type))joint(1,22,-.4+.38*swing+wind,()=>{
     shape('M-7 1 Q0 -4 7 1 L10 15 Q0 20 -10 15Z',type==='lamp'?'#ff9427':trim)
     oval(0,9,5,6,'#fff2ab',null);oval(0,17,9,2,dark)
    })
   })
  })
 }
 if(type==='centipede'){
  for(let j=8;j>=0;j--){
   const x=28-j*8,y=7-Math.sin(.42*j)*16+5*Math.sin(phase-j*.85)
   joint(x,y,Math.cos(j*.5)*-.36,()=>{
    shape('M-3 4 Q-9 11 '+(-6+Math.cos(phase+j)*6)+' 22 L3 7Z',trim)
    oval(0,0,10,12,metal(9));oval(2,-5,3,3,trim)
   })
  }
  face(34+8*strike,3-bob,42,-.1*wind)
 }else if(type==='fox'){
  for(let j=0;j<3;j++)joint(-22,4,-.2+j*.37+.27*Math.sin(t*5+j),()=>shape('M0 0 C-25 17 -44 -6 -37 -34 Q-30 -7 -6 -12Z',j===1?trim:base))
  for(let j of [-1,1]){leg(j*16,11,j,.95);leg(j*16-5,11,-j,.83)}
  oval(0,6-bob,26,12,metal(22));face(23+lean,-8-bob,39,.1*breath)
 }else{
  if(wings){wing(-1);wing(1)}
  if(['spider','crab'].includes(type)){
   for(let side of [-1,1])for(let j=0;j<4;j++)joint(side*10,10,-side*(.2*j+.1*Math.sin(phase+j)),()=>{
    c.scale(side,1)
    shape('M0 0 Q18 -30 29 -14 L32 18 23 -8 0 9Z',j%2?base:dark)
   })
  }else if(!flying){leg(-10,13,-1);leg(10,13,1)}
  if(type!=='moth')arm(-1)
  joint(lean,2-bob+wind*4,-.07*swing-.15*strike+.12*hit,()=>{
   if(['king','robe','wind','flame'].includes(type)){
    joint(-9,1,.2*breath+.4*swing,()=>shape('M0 -6 Q-19 13 -40 23 Q-29 33 -10 26 L6 13Z',base))
   }
   if(type==='robe')shape('M-13 -8 Q-14 5 -29 34 Q0 43 27 34 Q15 11 14 -9Z',metal(24))
   shape('M-16 -14 Q-31 2 -18 18 Q0 27 19 18 Q29 2 16 -14Z',metal(22))
   shape('M-20 -4 L0 4 20 -5 13 4 0 9 -17 3Z',trim)
   shape('M-20 10 Q0 15 20 10 L21 16 Q1 23 -21 15Z',dark)
   oval(0,15,5,4,trim);oval(0,14,2,2,'#fff6c6',null)
   if(type==='robe')cloth('M-13 -8 Q-14 5 -29 34 Q0 43 27 34 Q15 11 14 -9Z',27,71,97,74,-30,-9,60,49)
   cloth('M-16 -14 Q-31 2 -18 18 Q0 27 19 18 Q29 2 16 -14Z',43,Math.max(67,hy+hh*.41),66,46,-23,-14,46,37,.97)
   if(type==='drum'){oval(6,9,21,16,'#9e3523');oval(6,5,20,14,'#ffdaa0');oval(6,5,13,9,'#e8a558')}
   if(!['moth','pot'].includes(type))arm(1)
   if(type==='pot'){face(0,0,54,0)}
   else if(type==='moth'){face(0,-9,25,0)}
   else face(3+strike*4,-24+(type==='crab'?9:0),type==='ox'||type==='king'?69:type==='rock'?39:type==='wind'||type==='spider'?52:48,.045*breath+.12*wind-.14*strike)
  })
  if(type==='pot')arm(1)
 }
 c.restore()
}

// Painted enemy rig (phase 3).
// Animates each enemy's full-body painting from the cast sheets instead of
// rebuilding it from vector shapes. The painting is split into a light
// triangle mesh, and soft "bones" bend the mesh for breathing, walking,
// wind-ups, strikes and hit reactions. Only the original artwork is drawn.
// Coordinates are fractions of the 268-pixel portrait tile.
const paintedRigs={
 // Demon King of Havoc (region 0, featured). The painting faces left.
 2:{face:-1,feet:.955,height:.96,attack:'armF',
  bones:[
   {n:'head',px:.55,py:.36,cx:.55,cy:.19,rx:.2,ry:.16},
   {n:'armF',px:.32,py:.42,cx:.2,cy:.52,rx:.12,ry:.11},
   {n:'armB',px:.76,py:.46,cx:.86,cy:.68,rx:.11,ry:.12},
   {n:'cape',px:.5,py:.4,cx:.06,cy:.62,rx:.09,ry:.3},
   {n:'legF',px:.4,py:.76,cx:.37,cy:.91,rx:.12,ry:.09},
   {n:'legB',px:.68,py:.76,cx:.69,cy:.91,rx:.12,ry:.09}
  ]},
 // Bear spirit (region 3, first regular). The painting faces right.
 9:{face:1,feet:.975,height:.92,attack:'armF',
  bones:[
   {n:'head',px:.5,py:.5,cx:.5,cy:.24,rx:.24,ry:.2},
   {n:'armF',px:.74,py:.52,cx:.79,cy:.66,rx:.09,ry:.12},
   {n:'armB',px:.24,py:.52,cx:.19,cy:.66,rx:.09,ry:.12},
   {n:'basket',px:.15,py:.4,cx:.06,cy:.42,rx:.08,ry:.14},
   {n:'legF',px:.6,py:.82,cx:.61,cy:.93,rx:.1,ry:.07},
   {n:'legB',px:.37,py:.82,cx:.37,cy:.93,rx:.1,ry:.07}
  ]},
 // Skull moth (region 5, first regular). Symmetrical flyer.
 15:{face:1,feet:.97,height:.95,flyer:true,attack:'wingF',
  bones:[
   {n:'head',px:.5,py:.5,cx:.5,cy:.4,rx:.08,ry:.09},
   {n:'feelers',px:.5,py:.3,cx:.5,cy:.16,rx:.12,ry:.12},
   {n:'wingB',px:.42,py:.5,cx:.2,cy:.48,rx:.2,ry:.38},
   {n:'wingF',px:.58,py:.5,cx:.8,cy:.48,rx:.2,ry:.38},
   {n:'legF',px:.56,py:.74,cx:.6,cy:.9,rx:.09,ry:.09},
   {n:'legB',px:.44,py:.74,cx:.4,cy:.9,rx:.09,ry:.09}
  ]}
}
// Facing (1 = painting faces right) and body plan for all 30 enemy portraits,
// indexed region*3+slot-1. Plans: biped, hover (floats, no wings), winged, crawler.
// An optional third value trims that fraction off the left edge of the portrait.
const paintedPlans=[
 [1,'biped'],[1,'biped'],[-1,'biped'],[1,'biped'],[1,'crawler'],[1,'biped'],
 [1,'biped'],[1,'biped'],[1,'biped'],[1,'biped'],[1,'biped'],[1,'biped'],
 [1,'biped'],[1,'hover'],[1,'hover'],[1,'winged'],[-1,'crawler'],[1,'biped'],
 [-1,'hover'],[1,'biped'],[1,'biped'],[1,'biped'],[1,'biped'],[1,'biped'],
 [-1,'crawler'],[-1,'crawler',.09],[1,'winged'],[1,'biped'],[1,'biped'],[-1,'biped']
]
// Builds bones from the painting's outline for enemies without a hand-made rig.
function autoRig(id,box){
 const [face,plan]=paintedPlans[id],{x0,x1,y0,y1,top}=box,W=x1-x0,H=y1-y0,F=face
 const at=(u,v)=>[x0+u*W,y0+v*H]
 const bone=(n,pu,pv,cu,cv,rx,ry)=>{const [px,py]=at(pu,pv),[cx,cy]=at(cu,cv);return {n,px,py,cx,cy,rx:rx*W,ry:ry*H}}
 const mid=(top-x0)/W,side=u=>.5+(u-.5)*F
 const rig={face:F,feet:y1,height:Math.max(.8,Math.min(1.15,.82/H)),attack:'armF',bones:[]}
 if(plan==='winged'){
  rig.flyer=true;rig.attack='wingF'
  rig.bones=[bone('head',mid,.5,mid,.3,.12,.12),bone('feelers',mid,.25,mid,.08,.14,.1),
   bone('wingB',side(.42),.5,side(.18),.45,.22,.38),bone('wingF',side(.58),.5,side(.82),.45,.22,.38),
   bone('legF',side(.56),.78,side(.6),.93,.1,.08),bone('legB',side(.44),.78,side(.4),.93,.1,.08)]
  return rig
 }
 if(plan==='crawler'){
  rig.crawler=true;rig.attack='head'
  rig.bones=[bone('head',side(.72),.45,side(.85),.35,.2,.25),bone('tail',side(.3),.5,side(.12),.45,.18,.3),
   bone('legF',side(.7),.75,side(.72),.93,.16,.09),bone('legB',side(.3),.75,side(.28),.93,.16,.09),
   bone('armF',side(.6),.7,side(.55),.92,.1,.08),bone('armB',side(.42),.7,side(.45),.92,.1,.08)]
  return rig
 }
 if(plan==='hover')rig.flyer=true
 rig.bones=[bone('head',mid,.38,mid,.16,.24,.17),
  bone('armF',side(.72),.42,side(.86),.58,.13,.13),bone('armB',side(.28),.42,side(.14),.58,.13,.13),
  bone('legF',side(.6),.77,side(.64),.93,.13,.08),bone('legB',side(.4),.77,side(.36),.93,.13,.08)]
 return rig
}
// Pose for the current moment. Angles are "forward" positive: the rig's
// face direction is applied when the mesh is bent.
function rigPose(rig,s){
 const {t,walk,phase,wind,strike,hit}=s,sw=Math.sin(phase)*walk,br=Math.sin(t*2.6)
 const liftF=Math.max(0,Math.sin(phase))*walk,liftB=Math.max(0,-Math.sin(phase))*walk
 if(rig.flyer){
  const flap=Math.sin(t*(wind?16:10)),spread=.5+.5*flap
  return {lean:.06*walk-.1*wind+.16*strike-.14*hit,shift:.05*strike-.04*hit,squash:1+.03*flap,bob:-.025*Math.sin(t*3.2),
   head:{a:.05*br-.1*hit,y:.006*flap},feelers:{a:.12*Math.sin(t*4)-.25*wind+.3*strike},
   wingB:{sx:1-.38*spread*(1-wind)-.15*strike,a:-.18*flap-.35*wind+.3*strike},
   wingF:{sx:1-.38*spread*(1-wind)-.15*strike,a:.18*flap+.35*wind-.3*strike},
   legF:{a:.25*Math.sin(t*3+1)+.4*strike},legB:{a:.25*Math.sin(t*3)+.4*strike}}
 }
 if(rig.crawler){
  const sw2=Math.sin(phase*1.3)*walk
  return {lean:.03*walk-.12*wind+.16*strike-.12*hit,shift:-.02*wind+.07*strike-.05*hit,squash:1-.015*br-.07*wind+.04*strike+.04*hit,bob:-.02*Math.abs(sw2),rock:.02*sw2,
   head:{a:.04*br-.2*wind+.3*strike-.2*hit,x:-.02*wind+.05*strike},tail:{a:.1*Math.sin(t*2)+.1*sw2},
   legF:{x:.05*sw2,y:-.04*Math.max(0,sw2)},legB:{x:-.05*sw2,y:-.04*Math.max(0,-sw2)},
   armF:{x:-.05*sw2,y:-.04*Math.max(0,-sw2)},armB:{x:.05*sw2,y:-.04*Math.max(0,sw2)}}
 }
 const atk=rig.attack,other=atk==='armF'?'armB':'armF'
 const pose={lean:.05*walk-.16*wind+.2*strike-.15*hit,shift:-.02*wind+.08*strike-.05*hit,rock:.045*sw,
  squash:1-.012*br-.08*wind+.05*strike+.05*hit,bob:-.03*Math.abs(sw),
  head:{a:.035*br+.06*sw*.5-.1*wind+.12*strike-.18*hit,y:.004*br},
  legF:{x:.07*sw,y:-.065*liftF,a:-.15*sw},legB:{x:-.07*sw,y:-.065*liftB,a:.15*sw},
  cape:{a:.08*br-.15*walk*Math.abs(sw)-.2*strike},basket:{a:.06*sw+.05*br}}
 pose[atk]={a:-.3*sw-.8*wind+.9*strike+.3*hit,x:-.03*wind+.06*strike,y:-.03*wind}
 pose[other]={a:.3*sw+.05*br+.35*wind-.4*strike+.3*hit}
 if(rig.flyer){
  const drift=Math.sin(t*3.1)
  pose.bob=-.02*drift;pose.rock=.03*Math.sin(t*1.7)
  pose.legF={a:.2*Math.sin(t*3+1)+.3*strike,y:.01*drift};pose.legB={a:.2*Math.sin(t*3)+.3*strike,y:-.01*drift}
 }
 return pose
}
const rigMeshes=new Map()
// Builds the triangle grid once per portrait, skipping empty cells.
// Cleans the portrait for full-body use: drops stray fragments from
// neighbouring portraits and the pale paper and ground shadow around the feet.
function rigClean(tile,trim=0){
 const w=tile.width,out=document.createElement('canvas');out.width=out.height=w
 const g=out.getContext('2d');g.drawImage(tile,0,0);if(trim)g.clearRect(0,0,trim*w,w)
 try{
  const img=g.getImageData(0,0,w,w),d=img.data,n=w*w
  const pale=k=>{const r=d[k*4],gg=d[k*4+1],b=d[k*4+2],hi=Math.max(r,gg,b),lo=Math.min(r,gg,b);return hi>150&&hi-lo<62&&r>=b}
  // Peel pale pixels that touch transparency, a few layers deep.
  for(let pass=0;pass<4;pass++){
   const kill=[]
   for(let k=0;k<n;k++){
    if(!d[k*4+3]||!pale(k))continue
    const x=k%w,y=(k/w)|0
    if(x<1||y<1||x>w-2||y>w-2||!d[(k-1)*4+3]||!d[(k+1)*4+3]||!d[(k-w)*4+3]||!d[(k+w)*4+3])kill.push(k)
   }
   for(const k of kill)d[k*4+3]=0
  }
  // The painted ground shadow under the feet.
  for(let y=Math.floor(w*.9);y<w;y++)for(let x=0;x<w;x++){const k=y*w+x;if(d[k*4+3]&&pale(k))d[k*4+3]=0}
  // Keep the main body and any sizeable attached pieces.
  const label=new Int32Array(n).fill(-1),sizes=[],spans=[]
  for(let k=0;k<n;k++){
   if(!d[k*4+3]||label[k]>=0)continue
   const id=sizes.length,stack=[k];label[k]=id;let count=0,lo=w,hi=0
   while(stack.length){const q=stack.pop();count++;const x=q%w;if(x<lo)lo=x;if(x>hi)hi=x
    for(const a of [q-1,q+1,q-w,q+w]){if(a<0||a>=n||label[a]>=0||!d[a*4+3])continue;if(Math.abs(a%w-x)>1)continue;label[a]=id;stack.push(a)}}
   sizes.push(count);spans.push([lo,hi])
  }
  // Pieces cut from a neighbouring portrait sit apart from the main figure.
  const big=Math.max(...sizes,0),main=spans[sizes.indexOf(big)]||[0,w]
  const drop=sizes.map((v,i)=>v<big&&(v<big*.015||spans[i][1]<main[0]-2||spans[i][0]>main[1]+2))
  for(let k=0;k<n;k++)if(label[k]>=0&&drop[label[k]])d[k*4+3]=0
  g.putImageData(img,0,0)
 }catch{}
 return out
}
function rigMesh(key,source,trim){
 if(rigMeshes.has(key))return rigMeshes.get(key)
 const tile=trim===false?source:rigClean(source,trim),N=11,w=tile.width,cells=[]
 let data=null
 try{data=tile.getContext('2d').getImageData(0,0,w,w).data}catch{}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let used=!data
  if(data)for(let y=Math.floor(j*w/N);y<(j+1)*w/N&&!used;y+=3)for(let x=Math.floor(i*w/N);x<(i+1)*w/N;x+=3)if(data[(y*w+x)*4+3]>8){used=true;break}
  if(used)cells.push([i,j])
 }
 const white=document.createElement('canvas');white.width=white.height=w
 const g=white.getContext('2d');g.drawImage(tile,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff8e8';g.fillRect(0,0,w,w)
 if(!cells.length)return null
 // Outline box (fractions of the tile) and the centre of the top of the figure.
 let x0=1,x1=0,y0=1,y1=0,topSum=0,topCount=0
 if(data){
  for(let y=0;y<w;y+=2)for(let x=0;x<w;x+=2)if(data[(y*w+x)*4+3]>40){x0=Math.min(x0,x/w);x1=Math.max(x1,x/w);y0=Math.min(y0,y/w);y1=Math.max(y1,y/w)}
  for(let y=0;y<w;y+=2)for(let x=0;x<w;x+=2)if(data[(y*w+x)*4+3]>40&&y/w<y0+(y1-y0)*.3){topSum+=x/w;topCount++}
 }else{x0=y0=0;x1=y1=1}
 const box={x0,x1,y0,y1:Math.min(1,y1+.005),top:topCount?topSum/topCount:(x0+x1)/2}
 const mesh={N,cells,white,tile,box};rigMeshes.set(key,mesh);return mesh
}
function rigBend(rig,pose,u,v){
 let dx=0,dy=0
 for(const b of rig.bones){
  const p=pose[b.n];if(!p)continue
  const ex=(u-b.cx)/b.rx,ey=(v-b.cy)/b.ry,wgt=Math.exp(-(ex*ex+ey*ey)*1.4)
  if(wgt<.004)continue
  const a=(p.a||0)*-rig.face,cs=Math.cos(a),sn=Math.sin(a),ox=u-b.px,oy=v-b.py
  const nx=b.px+(ox*cs-oy*sn)*(p.sx||1)+(p.x||0)*rig.face,ny=b.py+(ox*sn+oy*cs)*(p.sy||1)+(p.y||0)
  dx+=wgt*(nx-u);dy+=wgt*(ny-v)
 }
 let x=u+dx,y=v+dy
 const above=rig.feet-y
 x+=(above*pose.lean+pose.shift)*rig.face
 x=.5+(x-.5)*(1+(1-pose.squash)*.7)
 y=rig.feet-above*pose.squash+pose.bob
 if(pose.rock){
  const a=pose.rock*rig.face,ox=x-.5,oy=y-rig.feet
  x=.5+ox*Math.cos(a)-oy*Math.sin(a);y=rig.feet+ox*Math.sin(a)+oy*Math.cos(a)
 }
 return [x,y]
}
// Same inputs as beastBody(f,r,size). Returns false when the portrait is not
// ready, so drawFoe falls back to the original shape-built body.
// Use the existing plan, dash and recovery clocks. No new hit tests or timers.
function mountainPose(f,p,wind){
 const move=f.plan?.type||f.dash?.type||(f.release>0&&f.lastMove)
 if(!move)return
 const t=f.dash?1:f.release>0?1-f.release/.32:0
 const load=f.plan?wind*wind*(3-2*wind):Math.max(0,1-6*t)
 const snap=f.dash?1:Math.min(1,t*7)*(1-t)**2*1.35
 const arm=p.armF,leg=p.legF
 if(move==='kick'){
  p.lean=-.12*load-.19*snap;p.shift=.07*snap
  p.bob-=.04*load+.07*snap
  leg.x=.05*load+.14*snap;leg.y=-.09*load-.13*snap;leg.a=.32*load+.82*snap
  arm.a=.38*load-.45*snap;p.armB.a=-.35*load+.48*snap
 }else if(move==='charge'){
  p.squash=1-.19*load-.08*snap;p.lean=.16*load+.32*snap
  p.shift=-.08*load+.04*snap;arm.a=-.52*load+.5*snap
  p.cape.a=-.45*snap
 }else if(move==='chop'){
  p.lean=-.18*load+.28*snap;p.squash=1+.05*load-.15*snap
  arm.a=1.15*load-.54*snap;arm.y=-.1*load+.04*snap
  p.armB.a=.58*load-.32*snap;p.head.a=-.12*load+.22*snap
 }else{
  p.lean=-.16*load+.23*snap;p.shift=-.04*load+.09*snap
  arm.a=-.61*load+.65*snap;arm.x=-.05*load+.11*snap
  p.armB.a=.45*load-.55*snap
 }
}
// Each silhouette is bounded by the same lane or sector as the simulation.
function mountainCue(p,q,impact){
 const R=p.radius,A=p.arc,claw=p.label==='Claw',bell=p.label==='Bell'
 const color=claw?'#ff8b43':bell?'#62f3df':'#ff5340'
 c.save();c.translate(p.ox,p.oy);c.rotate(p.a);c.lineCap='round'
 const arc=(d,a,b,w,col)=>{c.beginPath();c.arc(0,0,d,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 if(p.lane){
  const len=Math.hypot(p.x-p.ox,p.y-p.oy)
  if(!impact){
   c.fillStyle='#b72d263d';c.fillRect(0,-p.width,len,p.width*2)
   c.fillStyle='#ffbe5638';c.fillRect(0,-p.width,len*q,p.width*2)
   for(const side of [-1,1]){
    c.fillStyle=color;c.fillRect(0,side*p.width,len,2)
    c.fillStyle='#fff3b9';c.fillRect(0,side*p.width,len*q,2)
   }
   for(let j=0;j<3;j++){
    const x=10+(len-22)*((j+q*2)%3)/3
    c.beginPath();c.moveTo(x-8,-11);c.lineTo(x,0);c.lineTo(x-8,11)
    c.strokeStyle='#ffde97';c.lineWidth=3;c.stroke()
   }
  }else{
   c.translate(len,0);c.globalAlpha=1-q
   arc(8+p.width*q,0,Math.PI*2,4*(1-q)+1,'#ffd884')
  }
 }else if(!impact){
  c.beginPath();c.moveTo(0,0);c.arc(0,0,R,-A,A);c.closePath()
  c.fillStyle=bell?'#096e7970':'#a529235e';c.fill()
  c.strokeStyle=color;c.lineWidth=1.8;c.stroke()
  arc(R,-A,-A+2*A*q,3.2,'#fff4b9')
  arc(R*(.35+.62*q),-A,A,2,color)
 }else{
  c.globalAlpha=1-q*q
  const u=Math.min(1,q*3.6)
  if(p.type==='punch'){
   for(let i=-1;i<=1;i++){
    const y=i*R*.21,end=R*(.5+.46*u)
    c.beginPath();c.moveTo(13+q*22,y*.42);c.quadraticCurveTo(end*.7,y-8,end,y)
    c.quadraticCurveTo(end*.68,y+2,13+q*22,y*.42)
    c.fillStyle=i?color:'#fffbd0';c.fill()
   }
  }else if(p.type==='kick'){
   for(let j=0;j<3;j++){
    const r=R*Math.max(.03,Math.min(1,.22+q*1.5-j*.24))
    arc(r,-A,A,5-j,color);arc(r,-A*.86,A*.86,1.6,'#ffffd9')
   }
  }else{
   const tip=-A+2*A*u
   arc(R*.9,-A,tip,12,color);arc(R*.94,-A,tip,3,'#fff0ae')
   for(let i=-2;i<=2;i++){
    c.save();c.rotate(i*A*.39);c.strokeStyle=i%2?color:'#ffedac';c.lineWidth=2
    c.beginPath();c.moveTo(25,0);c.lineTo(R*.53,4);c.lineTo(R*(.58+.38*u),-2);c.stroke();c.restore()
   }
  }
 }
 c.restore()
}

function paintedBody(f,r,size){
 const id=f.region*3+f.slot-1,fort=f.unit&&FortArt.body(f.unit),tile=fort?.tile||castPortrait(f.region,f.slot)
 if(!tile||!paintedPlans[id])return false
 const locked=f.trap>0||r.buff[2]>0,t=locked?0:r.fxTime+f.seed
 const wind=f.plan?1-f.plan.left/f.plan.duration:0
 const strike=f.release?Math.sin(f.release/.32*Math.PI):0
 const hit=Math.max(0,f.flash||0)*6
 const dir=f.plan?Math.sign(Math.cos(f.plan.a))||1:f.dash?Math.sign(Math.cos(f.dash.a))||1:f.returning||!r.foes?f.heading||1:Math.sign(r.x-f.x)||1
 const mesh=fort?.mesh||rigMesh(f.region*4+f.slot,tile,paintedPlans[id][2])
 if(!mesh)return false
 const rig=fort?.rig||paintedRigs[id]||(paintedRigs[id]=autoRig(id,mesh.box))
 const pose=rigPose(rig,{t,walk:locked?0:f.moving||0,phase:f.gait||0,wind,strike,hit})
 if(f.region===0&&r.foes)mountainPose(f,pose,wind)
 const W=tile.width,N=mesh.N
 const scale=size*rig.height/W,leap=f.dash?.type==='leap'?Math.sin(Math.PI*f.dash.t/.32):0
 const hover=rig.flyer?size*.16:0
 c.save();c.shadowBlur=0
 // Feet sit on the shadow at size*.4, matching drawFoe.
 c.translate(0,size*.4-hover-leap*size*.6)
 c.scale(dir*rig.face*scale,scale)
 c.translate(-W/2,-rig.feet*W)
 const grid=[]
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const [x,y]=rigBend(rig,pose,i/N,j/N);grid.push(x*W,y*W)}
 const at=(i,j)=>{const k=(j*(N+1)+i)*2;return [grid[k],grid[k+1]]}
 const step=W/N,o=Math.min(1.5,.8/scale)
 function draw(img){
  for(const [i,j] of mesh.cells){
   const p00=at(i,j),p10=at(i+1,j),p01=at(i,j+1),p11=at(i+1,j+1)
   const x0=i*step,y0=j*step,x1=x0+step,y1=y0+step
   // Each cell is drawn as one small affine patch. Patches overlap by a
   // fraction of a pixel so no seams show, and no clipping is needed.
   const ax=(p10[0]-p00[0]+p11[0]-p01[0])/2/step,ay=(p10[1]-p00[1]+p11[1]-p01[1])/2/step
   const bx=(p01[0]-p00[0]+p11[0]-p10[0])/2/step,by=(p01[1]-p00[1]+p11[1]-p10[1])/2/step
   const cx=(p00[0]+p10[0]+p01[0]+p11[0])/4,cy=(p00[1]+p10[1]+p01[1]+p11[1])/4
   c.save();c.transform(ax,ay,bx,by,cx,cy)
   c.drawImage(img,x0-o,y0-o,step+2*o,step+2*o,-step/2-o,-step/2-o,step+2*o,step+2*o)
   c.restore()
  }
 }
 draw(mesh.tile)
 if(f.flash>0){c.globalAlpha=Math.min(.75,f.flash*5);draw(mesh.white)}
 c.restore()
 return true
}

// Roaming packs (first map only). Small groups wander the trail between camps.
// They never give XP: winning drops a peach (+35 HP) and, three times per level,
// a monkey charm worth +2% power (saved as collected ids 50-52). Losing or running
// just sends Wukong back to the trail, so the quest itself is never reset.
const roamSegments=[0,3,6]
const GIVER_ROOM=480               // patrols on the first stretch of road keep this far from Old Fisher (map steps)
function roamPack(r,k){
 const nodes=r.land.nodes,i=roamSegments[k],a=nodes[i],b=nodes[i+1]
 const len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len
 const s=Math.min(stages,r.wave+1),l=arenaWins()
 const reach=Math.min(320,len*.3),giver=k===0&&r.land.route?.fisher
 // Down the road from Old Fisher, not on top of him.
 const mid=giver?Math.min(len/2,(giver.x-a.x)*ux+(giver.y-a.y)*uy-GIVER_ROOM-reach):len/2
 const hp=onFirstMap()?28:Math.ceil((40+8*l)*(1+.18*(s-1)+.016*(s-1)**2)*.6)
 const foes=enlist(r,roamFoes(2,hp),k)
 return {k,cx:a.x+ux*mid,cy:a.y+uy*mid,ux,uy,reach,phase:k*2.1,foes,gone:false}
}
function roamFoes(count,hp){
 return Array.from({length:count},(_,j)=>({
  region:0,slot:1+j%2,featured:false,kind:0,role:j%2?'kick':'punch',
  seed:8+j*2,called:true,homeX:0,homeY:0,x:0,y:0,hp,max:hp,boss:false,
  t:1+j*.4,cycle:0,roamer:true
 }))
}
const patrolStep=r=>r.fighter?Fighter.index(r.fighter):r.wave>=6?5:4
// Turns some of a patrol into the special mobs of this part of the map. k varies the small packs.
function enlist(r,foes,k,name){
 if(!onFirstMap())return foes
 const step=patrolStep(r),kinds=PATROL_ROSTER[step],special=foes.length>2?[...kinds]:kinds.length?[kinds[k%kinds.length]]:[]
 if(name&&step>=CAPTAIN_FROM&&!(db.captains?.day===key()&&db.captains.won.includes(name)))special.unshift('Captain')
 special.slice(0,foes.length).forEach((kind,j)=>{
  const f=foes[j],unit={Faker:'Raider',Captain:'Chieftain'}[kind]||kind
  Object.assign(f,{unit,kindOf:kind,faker:kind==='Faker',captain:kind==='Captain',tough:PATROL_TOUGH[kind],faceAngle:Math.PI/2})
 })
 return foes
}
// Optional patrols beside the opening quest. Their homes stay off the walking route.
function openingPacks(m,r){
 const hill=m.shrines[0],court=m.wild.courts[0],fisher=m.route.fisher
 return [
  [hill,-127,-267,0,1,'Hill patrol'],
  [court,-360,-10,0,1,'Courtyard patrol'],   // on the grass west of the hamlet, clear of the river
  [fisher,-430,0,0,1,'Fisher’s trail']   // in the grass west of him, out of sight while you talk
 ].map(([o,x,y,ux,uy,name],i)=>({
  name,cx:o.x+x,cy:o.y+y,ux,uy,phase:i*2.1,foes:enlist(r,roamFoes(4,24),i,name),step:patrolStep(r),gone:false
 }))
}
const patrolOffsets=[[-35,-32],[29,-42],[36,27],[-27,40]]
function areaPatrol(p,r,dt){
 // Freeze offscreen groups. Restore fresh combat state on a normal pack respawn.
 if(p.foes[0].homeX&&(Math.abs(r.px-p.cx)>540+gameHUD.wing||Math.abs(r.py-p.cy)>800)){
  // Out of sight: a patrol of the next part of the map takes over.
  if(onFirstMap()&&!p.gone&&p.step!==patrolStep(r)){p.step=patrolStep(r);p.foes=enlist(r,roamFoes(4,24),0,p.name)}
  return
 }
 if(p.gone){
  if(r.time<=p.back)return
  p.gone=false;p.step=patrolStep(r);p.foes=enlist(r,roamFoes(4,24),0,p.name)
 }
 p.foes.forEach((f,j)=>{
  const [dx,dy]=patrolOffsets[j],t=r.fxTime*.85+p.phase+j*.21
  const u=22*Math.sin(t),v=5*Math.cos(2*t)
  const x=p.cx+dx+p.ux*u-p.uy*v,y=p.cy+dy+p.uy*u+p.ux*v
  if(f.homeX&&Math.hypot(f.x-x,f.y-y)<10)stride(f,x-f.x,y-f.y,dt)
  f.x=f.homeX=x;f.y=f.homeY=y
 })
}
function roamTick(r,dt){
 if(!r.roamers){
  r.roamers=roamSegments.map((_,k)=>roamPack(r,k))
  if(r.land.route)r.roamers.push(...openingPacks(r.land,r))
 }
 for(const p of r.roamers){
  if(p.name){areaPatrol(p,r,dt);continue}
  if(p.gone){if(r.time>p.back)Object.assign(p,roamPack(r,p.k));else continue}
  const t=r.fxTime*.22+p.phase,along=Math.sin(t)*p.reach
  p.foes.forEach((f,j)=>{
   const ox=f.x,oy=f.y,side=(j?1:-1)*38
   f.x=f.homeX=p.cx+p.ux*along-p.uy*side;f.y=f.homeY=p.cy+p.uy*along+p.ux*side
   if(ox||oy)stride(f,f.x-ox,f.y-oy,dt)
  })
 }
}
// Headband effect for fights without a combat object (level 2 onwards).
function headband(k){return freeMode||mountainReplay?1:WukongHabitProgression.getDailyAura(db.days,key)[k]}
// r.wave counts cleared quests on the trail and is one-based during combat.
// Strength from habits. The first map grows steadily (DIFFICULTY TUNING in habit-progression-addon.js);
// later maps and practice keep the old steps.
const onFirstMap=()=>db.wins===0&&!freeMode&&!mountainReplay
const strikePower=()=>onFirstMap()?WukongHabitProgression.strikePower(stats.n):stats.n>=3?2:1
const damageKept=()=>onFirstMap()?WukongHabitProgression.damageKept(stats.n):stats.n>=12?.5:1
function combatModifiers(stageIndex,r=run){
 if(db.wins!==0||freeMode||mountainReplay)return null
 const mods=WukongHabitProgression.getCombatModifiers({stageIndex,camps:!!r?.fighter,totalHabitsDone:habitsDone(),daysMap:db.days,dateKeyFn:key,freeMode})
 if(mods.bypassed)return null
 mods.strong=plainHit(r||{})>ADAPT_EXTRA*WukongHabitProgression.expectedHit(mods.recommendedHabits)*WukongHabitProgression.powerShare(r?.power)
 const kept=(9+stageIndex)*damageKept()/stats.hp,blow=kept*mods.enemyDmgMult,adapted=follow(blow/mods.over.hurt,ADAPT_BLOW)
 // Low habits never soften a boss.
 mods.enemyDmgMult=(stageIndex>=9?Math.max(blow,adapted):adapted)*(rough(r)?ROUGH_BLOW:1)/kept
 return mods
}
// Pulls a value most of the way to the usual one, inside its limits.
const follow=(v,[least,usual,most])=>Math.min(most,Math.max(least,usual*(v/usual)**(1-ADAPT_FOLLOW)))
const plainHit=r=>stats.atk*(r.power||1)*strikePower()
function adaptedHealth(r,f,max){
 const armour=r.fighter&&!f.boss?(r.wave>=8?12:r.wave>=6?8:0):0   // camp armour takes this much off every hit (fighter.js)
 const hit=Math.max(1,plainHit(r)-armour)
 if(f.jade)return Math.max(max,hit*LION_HITS)
 if(f.boss&&f.gorgeUnit&&rough(r))return Math.max(max,hit*GORGE_BOSS_HITS)
 if(f.boss)return r.wave>=10?Math.max(max,hit*(f.plainHits||ADAPT_BOSS[r.fighter?0:1])):max
 return hit*follow(max/r.combat.over.hp/hit,ADAPT_HITS)*(f.tough||1)*(rough(r)?f.captain?ROUGH_CAPTAIN:ROUGH_HP*((f.few??=r.foes.length<3)?ROUGH_PAIR:1):1)
}
function beginCombat(r){
 Wildlife.scare(r)
 r.combat=combatModifiers(r.wave-1,r)
 if(!r.combat)return
 r.healsUsed=brewsUsed(r)
 if(typeof HabitQi!=='undefined')HabitQi.refill(r)
 for(const f of r.foes)scaleFoe(r,f);if(r.fighter)Fighter.begin(r)
}
// Keep world-4 survivors in original HP units, including partial health.
// Re-engaging the same pack or resuming a save must never stack the multiplier.
function baseHP(f){
 return f.baseMax==null?f.hp:f.hp/f.max*f.baseMax
}
function scaleFoe(r,f){
 if(!r.combat)return f
 const fraction=f.hp/f.max
 f.baseMax??=f.max
 if(!f.set&&!f.boss&&rough(r)){f.set=true;f.t*=ROUGH_FIRST}
 // Wandering mobs keep pace with the player's hits: base 24 is an ordinary one, trail guardians are sturdier.
 const mult=(f.roamer&&r.combat.patrolHp?r.combat.patrolHp/24:r.combat.enemyHpMult*(f.boss&&!f.unit?r.combat.bossHpMult||1:1))*
  WukongHabitProgression.powerShare(r.combat.patrolHp?r.power:1)
 f.max=Math.ceil(onFirstMap()?adaptedHealth(r,f,f.baseMax*mult):f.baseMax*mult)
 const hp=fraction*f.max
 // Drop floating-point noise on a round trip without erasing partial HP.
 f.hp=Math.abs(hp-Math.round(hp))<1e-9?Math.round(hp):hp
 return f
}
function reinforcement(r,foe,hp){
 return scaleFoe(r,{...foe,baseMax:hp,hp,max:hp})
}
function engageRoam(r,p){
 const site=r.land.nodes[r.wave].region
 const ax=p.arenaX??p.cx??r.px,ay=p.arenaY??p.cy??r.py,ar=Math.max(ARENA_MIN_R,p.arenaR||ARENA_LOCK_R)
 r.roam={x:ax,y:ay,r:ar,wide:!!p.wide,square:!!p.square,flat:r.hall&&HALL_ARENA.flat,pack:p}
 for(const [j,f] of p.foes.entries()){
  Object.assign(f,{homeX:f.x,homeY:f.y,plan:null,returning:false});leash(f,r.roam,ar*.88)
  if(f.roamer&&onFirstMap())f.t=PATROL_FIRST+j*.3
 }
 Object.assign(r,{site,travel:null,blessing:false,animal:null,flare:null,cloudTarget:null,stone:0,chase:false,punch:null,swing:0,pending:false,cool:0,x:r.px,y:r.py,inv:.7,foes:p.foes,fallen:null,hazards:[],drum:0,haze:0,bursts:[],bound:0,hurt:0,pop:null,damage:0,focus:0,charging:0,hitAnim:null,dying:null,dodgeTrail:null,slashFX:null,callout:null,tapQueued:null,brewWait:0})
 leash(r,r.roam,ar*.88);r.px=r.x;r.py=r.y
 r.buff.fill(0);r.haste=r.bubble=0
 r.wave++ // fight code reads the stage as r.wave; restored in roamDone
 beginCombat(r);ArenaMist.enter(r);deck()
 if(!p.pvCamp&&p.name&&typeof gameHUD!=='undefined'&&gameHUD.banner){
  gameHUD.banner(p.name,locationName())
 }
}
function roamDone(r,won){
 if(r.fighter&&!won&&r.hp<=0&&!r.roam?.pack?.pvCamp)return Fighter.reset(r); r.combat=null
 if(r.hall)return settleLion(r,won)
 const p=r.roam.pack
 ArenaMist.leave(r)
 r.wave--;r.roam=null
 Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],drum:0,haze:0,foes:[]})
 r.buff.fill(0)
 if(won){
  const dealt=Math.round(r.damage||0)
  p.gone=true;p.back=r.time+150
  const captain=p.name&&p.foes.some(f=>f.captain)
  r.px=r.x;r.py=r.y
  r.hp=Math.min(stats.hp,r.hp+35)
  if(p.pvCamp&&window.PeachValley){
   PeachValley.afterFight(r,true,p.pvCamp,dealt)
  }else if(p.bridgeAmbush){
   markStory(r,113)
   r.message='North bank cleared · Lead the young monkey to camp three'
   gameHUD.receipt?.('North Bank Cleared',(dealt?dealt+' dmg · ':'')+'Lead the young monkey onward')
  }else if(p.redSash)southCamp.afterFight(r,true)
  else if(p.stop)trailReward(r,p.stop)
  else if(p.road)RoadLife.fought(r,true,p.road)
  else{
   const charm=[50,51,52].find(k=>!r.collected.includes(k))
   if(charm&&Math.random()<.4){r.collected.push(charm);r.power*=1.02;r.message='Pack defeated · Peach +35 HP · Monkey charm +2% power'}
   else r.message='Pack defeated · Peach +35 HP'
   if(captain){
    if(db.captains?.day!==key())db.captains={day:key(),won:[]}
    db.captains.won.push(p.name);db.satchel.copper+=CAPTAIN_COPPER;persist()
    r.message='Captain defeated · +'+CAPTAIN_COPPER+' copper · Peach +35 HP'
    gameHUD.receipt?.(p.name+' Defeated','+'+CAPTAIN_COPPER+' copper · +35 HP'+(dealt?' · '+dealt+' dmg':''))
   }else{
    gameHUD.receipt?.('Pack Defeated','+35 HP'+(dealt?' · '+dealt+' dmg':''))
   }
  }
 }else{
  // Knocked back to the trail with some health; the pack stays.
  const back=Math.hypot(r.x-p.cx,r.y-p.cy)||1
  r.px=r.x+(r.x-p.cx)/back*160;r.py=r.y+(r.y-p.cy)/back*160
  if(r.land.solid(r.px,r.py)){r.px=r.x;r.py=r.y}
  for(const f of p.foes)f.hp=f.max
  if(r.hp<=0){r.hp=Math.ceil(stats.hp*.3);r.message='The pack drove you off · Rest and try again'}
  else r.message='You slipped away from the pack'
  p.gone=true;p.back=r.time+8
  if(p.pvCamp&&window.PeachValley)PeachValley.afterFight(r,false,p.pvCamp)
  else if(p.redSash)southCamp.afterFight(r,false)
  else if(p.road)RoadLife.fought(r,false,p.road)
 }
 r.notice=r.time+(p.road?4.5:3)
 saveQuest(r);deck()
}
function engage(r,n,follow){
 if(Fighter.warn(r))return
 saveQuest(r)
 r.wave++
 Object.assign(r,{site:n.region,travel:null,blessing:false,animal:null,flare:null,cloudTarget:null,stone:0,chase:follow,punch:null,swing:0,pending:false,cool:0,x:r.px,y:r.py,inv:.7,foes:n.pack,fallen:null,hazards:[],drum:0,haze:0,bursts:[],bound:0,hurt:0,pop:null,damage:0,focus:0,charging:0,hitAnim:null,dying:null,dodgeTrail:null,slashFX:null,callout:null,tapQueued:null,brewWait:0})
 const arena=getCampArena(r)
 if(arena){leash(r,arena,arena.r*.88);r.px=r.x;r.py=r.y;for(const f of r.foes)leash(f,arena,arena.r*.88)}
 r.buff.fill(0);r.haste=r.bubble=0
 beginCombat(r);ArenaMist.enter(r);deck()
 if(typeof gameHUD!=='undefined'&&gameHUD.banner){
  const title=r.fighter?Fighter.target(r).name:(n.name||locationName())
  const sub=r.fighter?'Stage '+(r.wave-Fighter.target(r).first+1)+'/'+(Fighter.target(r).last-Fighter.target(r).first+1):'Stage '+r.wave+'/10'
  gameHUD.banner(title,sub)
 }
}
function leash(body,center,radius){
 if(center.square){body.x=Math.max(center.x-radius,Math.min(center.x+radius,body.x));body.y=Math.max(center.y-radius,Math.min(center.y+radius,body.y));return}   // the yards of the snow camp
 if(center.flat){const x=body.x-center.x,y=(body.y-center.y)/center.flat,d=Math.hypot(x,y);if(d>radius){body.x=center.x+x*radius/d;body.y=center.y+y*radius/d*center.flat}return}   // a round floor seen at a slant (lion-hall.js)
 const distance=dist(body,center)
 if(distance<=radius)return
 body.x=center.x+(body.x-center.x)*radius/distance
 body.y=center.y+(body.y-center.y)*radius/distance
}
function withdraw(r,n){
 if(r.fighter)return Fighter.leave(r); r.combat=null
 ArenaMist.leave(r)
 n.pack=r.foes
 for(const f of n.pack)Object.assign(f,{plan:null,dash:null,trap:0,venom:0,t:1,flash:0,release:0,hop:0,returning:true})
 r.wave--;r.travel={};r.px=r.x;r.py=r.y;r.foes=[];r.fallen=null;r.animal=null;r.punch=null;r.swing=0;r.pending=false;r.buff.fill(0);r.stone=0
 r.message='Out of reach · Return to finish the fight';r.notice=r.time+2
 r.hazards=[];r.drum=0;r.haze=0;saveQuest(r);deck()
}
function upgrade(i){
 if(!run?.blessing)return
 if(i===0)run.power*=1.25
 if(i===1)run.speed*=1.25
 if(i===2)run.hp=Math.min(stats.hp,run.hp+50)
 run.blessing=false;saveQuest(run)
 if(!lingtai.showCard(run))startFight()
}
function waveDone(r){
 if(r.fighter)return Fighter.cleared(r); r.combat=null
 ArenaMist.leave(r)
 r.land.nodes[r.wave-1].pack=[];r.summoned=false
 r.px=r.x;r.py=r.y
 if(r.wave===stages)return finish(true)
 r.buff.fill(0)
 Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0})
 lingtai.transition(r)
 // Camp one is safe, but the quest remains open until both children are safe.
 if(r.land.route&&r.wave===1&&!r.collected.includes(110)){
  r.wave=0;r.legacyFight=null;r.action='';r.nearNpc=null
  if(!r.collected.includes(100))r.collected.push(100)
  r.collected.push(110)
  r.message='Search west · Flower-Fruit Hill shrine';r.notice=r.time+2
 }else if(r.wave%5===0){drag=null;keys.clear();r.blessing=true;active=false;blessings()}
 saveQuest(r)
 deck()
}
function blessings(){
 panel.innerHTML='<small>STAGE '+run.wave+' / 10 CLEARED</small><h2>Choose a blessing</h2><p>Lasts this level</p>'+['+25% attack','+25% attack speed','Recover 50 HP'].map((t,i)=>'<button onclick="upgrade('+i+')">'+t+'</button>').join('')
}
// Original condensed retelling. Combat encounters represent trials, not literal duels.
const books=[
 ['Flower-Fruit Mountain','1–2','Demon King of Havoc',
 'Stone birth|A stone on the mountain splits. You blink into daylight as a monkey, wild and alone. Follow the troop to the stream.',
 'The waterfall|The monkeys promise their crown to whoever can leap through the falls. Take the leap.',
 'Water Curtain Cave|The Jade Lion drove the troop out of their cave behind the water. Beat him, lead them home and claim the crown.',
 'The raft|Even a king must die. Determined to change that, you sail beyond the mountain in search of a teacher.',
 'The woodcutter|A song in the forest leads you to a woodcutter. Follow his directions to the immortal’s cave.',
 'A new name|Patriarch Subhuti names you Sun Wukong. Earn your place by tending the grounds with his disciples.',
 'Three knocks|Your teacher taps your head three times. Meet him through the back door in the third watch to learn the secret of long life.',
 'Seventy-two changes|Practise the transformations and the cloud somersault. Your new powers will carry you home.',
 'The pine tree|You show off by turning into a pine. Subhuti sends you away. Back home the monkeys tell you of a raid.',
 'Rescue the troop|The Demon King of Havoc has taken most of your monkeys. Enter his cave, face his fury and bring them home.'],
 ['The Dragon Palace','3','Underworld trial','Homecoming|Train the rescued troop. The monkeys need a way to defend the mountain.','A king’s arsenal|You return with equipment for your troop, but nothing suits your own strength.','Beneath the waves|The elders speak of a river beneath the bridge. Follow it into the Eastern Sea.','Ao Guang|The Dragon King welcomes you to his palace. Ask him for a fitting treasure.','Too light|Each treasure he offers feels light in your hands. A strange light shines in the treasury.','The iron pillar|The ocean pillar shrinks to fit your grasp. Its inscription names it Ruyi Jingu Bang.','The four kings|The other sea kings bring golden armour, cloud-stepping boots and a phoenix crown.','A feast at home|Show the troop your new treasures. After the feast two officials lead your sleeping spirit away.','The register|The officials say your allotted years are spent. Demand the register of life and death.','Names in ink|Strike the monkeys’ names from the register and wake. Complaints from sea and underworld reach Heaven.'],
 ['Rebellion in Heaven','4–7','Heaven’s trial','A heavenly summons|The Jade Emperor calls you to court. Accept the post in the imperial stables.','Keeper of horses|You discover your rank is lowly. Return to the mountain and proclaim yourself Great Sage Equal to Heaven.','Heaven marches|Stand against the celestial army. Heaven offers recognition to restore peace.','Peach garden|You are entrusted with the orchard of immortality. The ancient peaches ripen.','Uninvited|The fairies tell you that your name is missing from the banquet list. Slip into the feast.','Golden elixir|You find Laozi’s pills and swallow them. Flee home before the court discovers you.','The pursuit|Erlang confronts you. Match his transformations as the heavenly host closes in.','The furnace|Captured, you endure forty-nine days in Laozi’s furnace. Emerge with fiery eyes.','The wager|The Buddha challenges you to escape his palm. Race to what looks like the end of the world.','Five Elements Mountain|The five pillars are his fingers. Your rebellion ends under a mountain. A pilgrim will one day set you free.'],
 ['A Pilgrim’s Promise','8–14','Six robbers','The vow|Guanyin travels east to find a scripture pilgrim. Beneath the mountain you promise to guard him.','A river child|Far away a child survives a family tragedy and grows up in a monastery.','The dragon’s wager|A river dragon changes the appointed rainfall and brings disaster upon himself.','A troubled emperor|The Tang emperor journeys to the underworld and returns with a promise to honour the dead.','The assembly|The monk Xuanzang leads a great ceremony. Guanyin speaks of scriptures in the West.','Departure|Xuanzang takes the road as Tripitaka. Follow the pilgrim’s journey while Wukong waits.','The pit|General Yin’s followers capture the travellers. The bear and ox spirits arrive for a terrible meal.','A hunter’s aid|The pilgrim survives. A hunter guides him to the mountain where you have waited five centuries.','The seal|Tripitaka removes the seal. Break free and honour your promise to escort him.','The headband|A quarrel over six robbers divides master and disciple. Guanyin’s headband binds you to the journey.'],
 ["The Fellowship", "15–22", "The river trial", "Eagle Grief Stream|A dragon swallows your master’s horse. Search the deep pool for the culprit.", "The white dragon horse|Guanyin calls the dragon to account. Lead the new white horse back to Tripitaka.", "The monastery|An elderly abbot covets the precious robe. Shield your sleeping master from the blaze.", "The stolen cassock|The monastery lies in ashes and the robe is gone. Track the thief into the hills.", "Black Wind Mountain|Guanyin helps subdue the black bear. Return the cassock to its owner.", "Gao Village|A farmer begs you to free his daughter. Take her place and wait for the groom.", "Zhu Bajie joins|The strange groom has waited for a pilgrim. Welcome a new brother to the road.", "Yellow Wind Ridge|A tiger takes Tripitaka while a terrible gale blinds you. Seek help beyond the ridge.", "The wind-taming sage|Lingji stills the yellow wind. Free your master from the cave.", "Sha Wujing joins at Flowing Sands|A necklace of skulls becomes a raft. Cross with your new brother Sandy."],
 ["The White Bone Spirit", "23–31", "The rescue of Tripitaka", "The test of vows|A wealthy widow offers the pilgrims a home. Watch how Bajie handles the invitation.", "Five Villages Abbey|Two young attendants offer Tripitaka fruit shaped like newborn children. He recoils.", "The ginseng fruit|Bajie whispers of the orchard. Find out why the fruit vanishes when it hits the earth.", "The shattered tree|Angry at the accusations of theft, you uproot a sacred tree. Its master returns.", "Guanyin restores the roots|Carry Guanyin’s healing water to the orchard and make peace with the immortal.", "A maiden in disguise|A young woman approaches with food. Your fiery eyes see bones beneath her skin.", "Three disguises broken|The spirit returns as an old woman and then an old man. Expose its true form.", "The banishment|Tripitaka cannot forgive what he saw. Take your leave and return to the mountain.", "The Yellow Robe Demon|Without you, the pilgrims lose their way. A captive princess sends a letter home.", "Bajie brings Wukong back|Bajie goads you into returning. Undo the spell that made your master a tiger."],
 ["Fire and Water", "32–49", "The river crossing", "Lotus Cave|A woodcutter warns you of two demons with treasures that can capture the unwary.", "Gold Horn and Silver Horn|Turn the brothers’ magic vessels against them before Laozi reclaims his attendants.", "The king in the well|A dead king visits your master in a dream. Send Bajie down the well.", "The false ruler|Restore the king to life and expose the lion who has stolen his throne.", "Red Boy’s trap|A child cries for help from a tree. A whirlwind carries your master away.", "Samadhi fire|Even the dragons’ rain fails to cool the flames. Fly south for help.", "Guanyin’s lotus seat|Red Boy sits on a borrowed throne. Guanyin binds him to a new vocation.", "Cart Slow Kingdom|Monks haul carts for three animal spirits. Challenge the court to a contest of rain.", "The frozen river|The river freezes overnight. The ice breaks beneath the white horse.", "Guanyin catches the carp|Guanyin weaves a bamboo basket. Help her recover the goldfish from her pond."],
 ["The Flaming Mountains", "50–61", "Bull Demon King", "The rhinoceros cave|A blue ox takes your companions. Its gleaming ring swallows every treasure sent against it.", "Laozi’s lost mount|Follow the trail to Heaven. Only the keeper of the ox can bring it home.", "The River of Motherhood|A drink leaves Bajie and Tripitaka pregnant. Fetch water from the spring of relief.", "The Women’s Kingdom|The queen offers Tripitaka her throne. Secure travel papers for the party.", "The scorpion spirit|A sting drives you from the cave. Seek the star whose crow can frighten the spirit.", "Two Monkey Kings|A second Wukong strikes Tripitaka and steals the luggage. Face your double.", "The true mind revealed|Even Heaven cannot tell you apart. Bring the impostor before the Buddha.", "Princess Iron Fan|A wall of fire blocks the road. Red Boy’s mother remembers your last meeting.", "The borrowed fan|The first fan feeds the blaze. Take the shape of the Bull Demon King to obtain the real one.", "Quench the flames|With the bull subdued, fan the mountain until rain falls on the villages."],
 ["The Western Road", "62–87", "Rain for Phoenix County", "The missing relic|Monks are blamed for a darkened pagoda. Follow two fish spirits to the lake.", "The thorny ridge|Bajie clears a way through brambles. Find Tripitaka among the tree poets.", "Little Thunderclap|The great hall is a trap. Escape the golden cymbals and seek Maitreya.", "The kingdom of Zhuzi|A grieving king falls ill. Diagnose him and track down his missing queen.", "The spider cave|Seven sisters spin a prison of silk. Find your master before the feast.", "The hundred-eyed demon|Golden light closes around you. Seek the mother who knows its weakness.", "Lion Camel Ridge|A lion, an elephant and a great bird guard the pass. Seek aid at Vulture Peak.", "The kingdom of Bhiksu|A thousand children face a terrible fate. Hide them and expose the white deer.", "The bottomless cave|A mouse spirit disappears underground. Find the tablets that reveal her family ties.", "A drought ends|The governor makes amends for an old offence. Ask Heaven to let the rain fall."],
 ["Thunderclap Monastery", "88–100", "The final ordeal", "The princes of Jade Flower|Three young princes ask for lessons. Their treasures vanish from the forge overnight.", "Nine Spirit Sage|A nine-headed lion seizes the royal household. Find its master in Heaven.", "The lantern festival|Three false Buddhas descend for the scented oil. Follow them when they take Tripitaka.", "The rhinoceros spirits|Call down four star spirits to chase the impostors out of the sea.", "The false princess|A silk ball selects Tripitaka for a wedding. Find the real princess at the monastery.", "The Jade Rabbit|The Moon Goddess arrives to claim her runaway companion. Reunite the royal family.", "The kindness of a patron|A generous host dies after your departure. Clear the pilgrims’ names and bring him home.", "The wordless scriptures|The scrolls are blank. Return to the monastery and offer the begging bowl.", "The turtle’s complaint|You forgot to ask about the turtle’s fate. Save the scriptures from the river and lay them out to dry.", "The Victorious Fighting Buddha|The scriptures have reached the East. Return to Vulture Peak to receive your title beside your companions."]
]
function volume(){return books[Math.min(books.length-1,arenaWins())]}
function quest(r){
 const q=mission(r)
 if(q)return [q.title,q.detail]
 if(arenaWins()>=books.length)return ['Epilogue · Trial '+(r.wave+1),'The scriptures are safe. Return to the mountain to practise with the next generation of guardians.']
 const [title,body]=volume()[3+r.wave].split('|')
 return [title,body||'Continue the pilgrimage through this episode. Overcome the trial to reach the next stop on the road to Thunderclap Monastery.']
}
// Slot 0 is the weapon, slot 1 the chest. Numbers live in LOADOUT (habit-progression-addon.js).
const gearSlots=['weapon','chest'],gear=gearSlots.map(WukongHabitProgression.gearRows)
function many(n,word,more=word+'s'){return n+' '+(n===1?word:more)}
function habitsDone(){return Object.values(db.days).reduce((a,d)=>a+d.done.length,0)}
function equipped(slot,story=!freeMode){
 const k=gearSlots[slot],cap=WukongHabitProgression.loadoutCap(k,habitsDone(),db.wins,story,Gear.gifts())
 return gear[slot][Math.min(db.loadout?.[k]??cap,cap)]
}
// Attack and max HP from the six slots that are not in `gear`.
function loadoutExtra(){
 return WukongHabitProgression.loadoutStats(db.loadout,habitsDone(),db.wins,!freeMode,['head','belt','shoulders','gloves','pants','shoes'],Gear.gifts())
}
function armory(){LoadoutSheet.open()}
function saveQuest(r){
 if(r.fighter&&!freeMode)return Fighter.checkpoint(r); if(freeMode)return
 // In battle the counter points one stage ahead. Only camp enemies belong
 // in survivors, including the live second wave of the forest ambush.
 const campFight=r.land.route&&!r.travel&&!r.roam
 const wave=(r.roam||campFight)?r.wave-1:r.wave,survivors=Array(7).fill(0)
 const pack=campFight?r.foes:r.land.nodes[wave].pack
 for(const f of pack)survivors[f.seed/2]=baseHP(f)
 db.checkpoint={world:4,summoned:r.summoned,survivors,level:db.wins,wave,power:r.power,speed:r.speed,hp:r.hp,px:r.px,py:r.py,collected:r.collected,blessing:r.blessing}
 if(r.land.route)db.checkpoint.subzone=r.subzone||null
 if(r.giver&&r.giver.wave===wave)db.checkpoint.giver=true   // whoever gave the quest still stands beside him
 if(r.subzone)db.checkpoint.ground=LingtaiInterlude.MAP_LAYOUT.ground   // which Lingtai map px and py belong to
 persist()
}
function storyNote(r,h){
 if(panel.querySelector('.journeyCard'))return   // it would stick out from behind the scroll
 const [title,body]=r.localGoal?[r.localGoal.name,southCamp.detail(r,r.localGoal)]:quest(r)
 c.save();c.font='13px system-ui';c.textAlign='left'
 const lines=['']
 for(const word of body.split(' ')){
  const line=(lines.at(-1)+' '+word).trim()
  if(c.measureText(line).width>336)lines.push(word)
  else lines[lines.length-1]=line
 }
 const y=h-86-lines.length*17-40
 c.fillStyle='#f0dfb4';c.beginPath();c.roundRect(16,y,368,44+lines.length*17,6);c.fill();c.strokeStyle='#33200f';c.lineWidth=1.5;c.stroke()
 c.fillStyle='#a0231b';c.font='bold 13px system-ui';c.fillText('◆ '+title,30,y+20,335)
 c.fillStyle='#33200f';c.font='13px system-ui'
 lines.forEach((l,i)=>c.fillText(l,30,y+40+i*17));c.restore()
}
function toggleMap(){
 if(!run?.travel)return
 if(run.hall)return leaveHall(run)
 if(run.vista)togglePeak(run)
 run.travel.full=!run.travel.full;run.travel.auto=false;southCamp.sync(run);drag=null;keys.clear()
 $('mapBtn').textContent=run.travel.full?'Close':'Map';satchel.sync()
}
let grove=SeaMemory.image(),valleys=SeaMemory.image()
grove.src='art/grove.webp';valleys.src='art/valleys.webp'
const regions=['Peach Grove','Bamboo Falls','Jade Crossing','Golden Temple','Snow Pass','Crimson Palace']
const props=[[9,2,404,403],[419,4,414,392],[850,6,401,395],[14,420,390,384],[422,460,402,300],[850,485,371,246],[4,816,421,427],[511,798,232,443],[822,840,427,388]]
const atlas=[
['Flower-Fruit Mountain','1–2','Six mountain zones climb from sunlit foothills and Peach Blossom Valley across the Jade River into Bamboo Gorge, the Pine Terrace and the Northern Ravine.','Subhuti|Cave imp*|Bell sentry*|Demon King of Havoc','Subhuti teaches transformations on Mount Lingtai. Imps scatter when approached. Silence the bell before the sentry summons the cave pack. Rescue the troop from the Demon King.','42,85 52,71 54,52 62,39 44,44 26,48 20,33 36,22 56,17 74,22'],
['The Dragon Palace','3','A coral shelf rises to the Eastern Sea court. After a return home, the route spirals down through a separate dream realm to the registers of death.','Ao Guang|Shrimp guard|Crab guard|Registrar*','Ao Guang receives Wukong as a guest. Shrimp patrol in pairs and crabs block the tide gates. The registrar seals paths with ink until you find the monkeys’ names.','14,56 26,42 37,31 37,15 56,22 77,30 60,46 45,61 61,77 85,69'],
['Rebellion in Heaven','4–7','Isolated cloud terraces connect by narrow golden bridges. A loop through the orchard reaches the palace before the pursuit turns east to the furnace.','Star of Venus|Cloud soldier|Court drummer*|Erlang Shen','The Star of Venus offers a post in Heaven. Drums change the soldiers’ patrol rhythm. Erlang mirrors your transformations while his hound tracks your last position.','83,85 61,69 35,74 18,56 28,40 47,31 55,12 70,25 85,44 54,54'],
['A Pilgrim’s Promise','8–14','Leave the orderly streets of Chang’an for a floodplain and a narrow pass below Five Elements Mountain. A windswept ravine hides General Yin’s den.','Tripitaka|Bear spirit|Ox spirit|General Yin','Play the pass as a rescue and escape sequence. The bear and ox arrive at Yin’s feast. Tripitaka survives with help, then frees Wukong at the mountain seal.','16,32 19,48 17,68 13,85 37,82 54,70 70,62 53,48 49,31 68,22'],
['The Fellowship','15–22','A farm basin opens into shifting dunes. Wind cuts the route around a sandstone ridge before the pilgrims cross Flowing Sands.','Zhu Bajie|Bear scavenger*|Dust imp*|Yellow Wind Sage','Bajie joins at Gao Village. Scavengers flee with supplies and dust imps hide trail markers. Find Lingji to calm the gale, then meet Sha Wujing at the river.','20,87 36,81 47,70 28,60 15,46 25,28 43,21 61,33 74,49 86,64'],
['The White Bone Spirit','23–31','A pale ridge curves around the ruined abbey. Three misty clearings lead to the spirit’s cave, followed by the road of exile.','Qingfeng|Skull moth*|Fox wisp*|White Bone Spirit','Qingfeng guards the ginseng fruit. Moths hide footprints and wisps leave false trails. Compare the three strangers’ shadows to see through the spirit’s disguises.','60,90 42,78 26,62 43,43 57,56 73,44 79,22 55,28 35,19 16,35'],
['Fire and Water','32–49','Smoky caves and hot springs give way to a frozen river. A chain of ice islands replaces the mountain path for the final crossing.','Guanyin|Smoke imp*|Ember pot*|Red Boy','Red Boy’s Samadhi fire fills the cave with smoke. Follow clear pockets between the imps. Guanyin returns later with a bamboo basket to capture the river carp.','12,17 30,24 50,13 65,22 53,38 35,50 46,63 65,70 52,82 30,89'],
['The Flaming Mountains','50–61','Start at the palm oasis. Two basalt paths wrap around a central crater. Cooling the lava opens a short crossing through the caldera.','Princess Iron Fan|Ox retainer*|Basalt giant*|Bull Demon King','Negotiate with the princess for her fan. Retainers guard the cool ledges. Basalt giants harden in the wind. Recover the real fan from the Bull Demon King.','18,85 32,74 20,61 10,41 28,24 52,18 72,31 86,49 69,62 50,54'],
['The Western Road','62–87','Webbed jungle and dry eagle cliffs face each other across a deep ravine. A long suspended bridge connects the two halves of the region.','Maitreya|Spider spirit|Centipede spirit|Golden-winged Peng','Maitreya exposes the false monastery. Spider silk slows movement. The Hundred-Eyed Demon’s glare closes paths. Beyond the bridge, Peng’s shadow signals his dive.','14,84 23,65 10,44 24,24 31,43 52,47 77,40 85,18 89,59 76,81'],
['Thunderclap Monastery','88–100','A lantern festival fills the river town. The route winds through rice terraces before ascending the great stair to Vulture Peak.','Chang’e|Cold-avoiding rhino|Heat-avoiding rhino|Jade Rabbit','Two of the three rhino spirits are shown. Follow the missing lamp oil, then uncover the false princess. Chang’e reclaims the rabbit. The final ascent ends with the scriptures.','12,89 31,78 56,84 78,72 88,54 66,45 45,55 25,40 48,26 52,12']]

const tactics=[
 'A bell sentry can call an extra imp into the fight. Interrupt its warning or clear the reinforcements.',
 'Crabs harden their shells during a wind-up. Wait for the golden ring to fade. Ink left by the registrar slows you.',
 'A drumbeat speeds up the guards. Erlang attacks more often when you transform.',
 'The bear swipes and the ox rushes. Watch the ground for General Yin’s traps and pounces.',
 'A wounded scavenger tries to escape. Dust clouds dim the edges of your view.',
 'Moths bind you while fox wisps leap. Step away from the White Bone Spirit when she tries to recover health.',
 'Smoke and Samadhi fire leave burning ground. Move clear of the glowing circles.',
 'Basalt giants resist damage when their golden shields appear. Watch for the Bull Demon King’s charge.',
 'Spider silk lingers on the path. Dodge the centipede’s glare and watch Peng’s landing spot.',
 'One rhino rushes while the other pushes you back. The Jade Rabbit alternates leaps, snares and kicks.'
]
const guideLines=[
 'A mountain can teach patience. A bell can teach haste. Silence the sentry before the next imp hears it.',
 'My coral gates open with the tide. Watch the crabs step aside. In the realm of the dead, keep clear of the registrar’s ink.',
 'I bring a summons from Heaven. Listen for the drum. When it sounds, even the slowest guard can catch you.',
 'My escort is gone. Lead me past the bear and the ox. When the tiger crouches, move out of his shadow.',
 'I know the way from Gao Village. Look for the next shrine when the dust hides your path. Leave the wind sage to Lingji.',
 'You took the fruit, but the tree can still live. Watch the shadows in the mist. Only one belongs to the spirit.',
 'Flames follow the smoke. Find a clear patch before it ignites. At the river I will bring my basket.',
 'You want my fan? First cross the ash fields. Cross the cooling stones while the lava sleeps.',
 'Do you recognise a false temple? Follow the light beyond the webs. When the great bird circles, watch the ground.',
 'Look beyond the red veil. The rabbit belongs to the moon. Spare her, and I will take her home.'
]
const themes=[
// Ground, trail, edge, drifting particles, wild props, landmark, featured encounter
 ['#83a052','#ebc887','#997443','#ffcade',[1,1,0,3],24,10],
 ['#146483','#65c5bf','#163c6a','#9cfff9',[9,9,5,9],10,10],
 ['#93bfdb','#ffedc7','#d19947','#fffffc',[11,11,1],12,7],
 ['#bf9a52','#dfc594','#826044','#ffac41',[2,3,0],13,7],
 ['#d49548','#ffdc8e','#ae632d','#ffe2ae',[16,5,5],16,9],
 ['#514266','#a698a7','#37263f','#dbcafa',[14,14,0,5],15,7],
 ['#883527','#df865c','#6a2434','#ffb244',[18,19,5],19,7],
 ['#492e36','#995a42','#ff721c','#ff9b36',[18,19,18,5],18,10],
 ['#395943','#b3a166','#614333','#f9f0bf',[21,21,0],21,7],
 ['#8eaa53','#f3dab2','#b78647','#ffdf5f',[2,3,1],23,6]
]
function fieldTheme(id,x,y){
 const t=themes[id],u=x/edge,v=y/edge
 if(id===1&&v>.5&&u>.42)return ['#342344','#8c76b0','#41276e','#bb9ffc',[14,5,14],15]
 if(id===4&&v>.65)return ['#98a84c','#efcf89','#916836','#ffeea2',[20,0,3],13]
 if(id===6&&v>.44)return ['#75afcd','#c7e8ed','#4985aa','#efffff',[17,17,5],17]
 if(id===7&&u<.4&&v>.68)return ['#507d51','#e4a365','#923d31','#ffdd89',[20,20,5],20]
 if(id===8&&u>.55)return ['#b98b51','#f4d790','#774a30','#ffe4a1',[16,22,5],22]
 if(id===9&&v>.64)return ['#a58757','#eec487','#8a4337','#ffab46',[1,2,3,7],13]
 return t
}
// Speed: unpack a picture in the background, so its first appearance doesn't stop the game.
function unpack(img){if(img?.naturalWidth&&img.decode)img.decode().catch(()=>{})}
// Speed: a picture that arrives late has the ground painted again in steps (repaintGround). Wiping it here made pressing Play
// paint the same ground up to 16 times. `asset.wait` holds the pictures still loading: the loading screen waits for them.
function asset(src){
 const img=SeaMemory.image(),wait=asset.wait||=new Set()
 wait.add(img)
 img.onload=()=>{wait.delete(img);unpack(img);if(run?.land)repaintGround(run.land,()=>true);if(run||!panel.querySelector('#idleSpace'))paint()}
 img.onerror=()=>wait.delete(img)
 img.src=src;return img
}
let places=asset('art/landmarks.webp'),panels=[asset('art/east.webp'),asset('art/west.webp')],castSheets=[asset('art/cast1.webp'),asset('art/cast2.webp')]
const castCache=new Map()
function castPortrait(id,slot){
 const image=castSheets[id<5?0:1],key=id*4+slot
 if(!image.naturalWidth)return null
 if(castCache.has(key))return castCache.get(key)
 const tile=SeaMemory.canvas(),w=tile.width=268,g=tile.getContext('2d')
 tile.height=w
 const row=id%5,ys=id<5?[0,281,564,843,1123,1402]:[0,280,558,839,1098,1402]
 const cuts=[[0,280,567,820,1122],[0,305,526,815,1122],[0,292,542,823,1122],[0,278,532,820,1122],[0,270,522,805,1122],[0,264,552,803,1122],[0,295,559,810,1122],[0,293,539,810,1122],[0,270,523,798,1122],[0,275,550,822,1122]][id]
 const sw=cuts[slot+1]-cuts[slot]-4,sh=ys[row+1]-ys[row]-8,scale=w/Math.max(sw,sh)
 g.drawImage(image,cuts[slot]+2,ys[row]+4,sw,sh,(w-sw*scale)/2,w-sh*scale,sw*scale,sh*scale)
 // Remove only the border-connected paper pixels, preserving light clothing.
 try{
 const frame=g.getImageData(0,0,w,w),d=frame.data,queue=[]
 function add(k){
  const j=k*4
  if(d[j+3]&&d[j]>221&&d[j+1]>201&&d[j+2]>166&&d[j]-d[j+2]<77){
   d[j+3]=0;queue.push(k)
  }
 }
 for(let i=0;i<w;i++){add(i);add(w*w-1-i);add(i*w);add(i*w+w-1)}
 while(queue.length){let i=queue.pop();add(i-1);add(i+1);add(i-w);add(i+w)}
 // Remove disconnected fragments from adjacent columns at the outer edges.
 const seen=new Uint8Array(w*w)
 for(let i=0;i<seen.length;i++){
  if(!d[i*4+3]||seen[i])continue
  const group=[i];seen[i]=1
  let border=false
  for(let q=0;q<group.length;q++){
   const k=group[q],x=k%w
   if(x<6||x>w-7)border=true
   for(const a of [k-w,k+w,k-1,k+1])if(!seen[a]&&d[a*4+3]&&Math.abs(a%w-x)<2){seen[a]=1;group.push(a)}
  }
  if(group.length<35||border&&group.length<2100)for(const k of group)d[k*4+3]=0
 }
 for(let i=0;i<d.length;i+=4){
  if(d[i]>243&&d[i+1]>222&&d[i+2]>186&&d[i+2]<228&&d[i]-d[i+2]>28)d[i+3]=0
 }
 g.putImageData(frame,0,0)
 }catch{}
 castCache.set(key,tile);return tile
}
function guidePoint(r){
 // On the first map Subhuti lives on Mount Lingtai only. Old saves that reached his
 // quest before Lingtai existed still find him on the mountain.
 // While he hunts the camps, r.wave counts their fights and not the quests.
 if(r.subzone||r.fighter||r.land.id===0&&r.wave!==5)return {x:-500,y:-500}
 const n=goal(r)
 return {x:n.x-113-r.px+200,y:n.y+184-r.py+260}
}
// Conversations and side quests (phase 4, Flower-Fruit Mountain only).
// Quest progress lives in run.collected ids so existing checkpoints keep working:
// 60 elder quest taken, 61 elder quest done (needs shrines 10-12);
// 64 fisher quest taken, 65 net found, 66 fisher quest done.
const people={
 guide:{name:'Subhuti',start:()=>'hello',lines:{
  hello:[()=>guideLines[0],[['Who am I, master?','who'],['How do I grow stronger?','strong'],['Is there work on the mountain?','work'],['Farewell.']]],
  who:['You were born from stone on this mountain. A troop of monkeys waits for a king. Whether you become one is your choice.',[['Then I will lead them.','lead'],['I only want to be free.','free']]],
  lead:['Then lead by example. Kings who skip their training do not keep their crowns.',[['Back','hello']]],
  free:['Freedom is earned a day at a time. Every habit you keep loosens one more chain.',[['Back','hello']]],
  strong:['Each habit you keep in your own life makes you stronger here. Shrines and charms help a little, but your habits matter most.',[['Back','hello']]],
  work:[()=>has(61)&&has(66)?'The troop and the fisher are content. You have done well.':'Elder Gibbon in the monkey village has a task for a young king, and the old fisher by the bridge has lost something. Go and listen to them.',[['Back','hello']]]
 }},
 elder:{name:'Elder Gibbon',start:()=>has(61)?'done':shrinesLit()===3?'reward':has(60)?'progress':'ask',lines:{
  ask:['A true king knows his mountain. Pray at all three shrines on Flower-Fruit Mountain and the troop will honour you.',[['I will do it.','taken','elderTake'],['How do I grow stronger?','strong'],['Tell me about the waterfall.','falls'],['Not now.']]],
  falls:['Behind the falls lies a dry stone hall. The old tablet by the pool tells which lanterns to light first.',[['Back',()=>people.elder.start()]]],
  who:['You were born from stone on this mountain. This troop waits for a king. Whether you become one is your choice.',[['Then I will lead them.','lead'],['I only want to be free.','free']]],
  lead:['Then lead by example. Kings who skip their training do not keep their crowns.',[['Back',()=>people.elder.start()]]],
  free:['Freedom is earned a day at a time. Every habit you keep loosens one more chain.',[['Back',()=>people.elder.start()]]],
  strong:['Each habit you keep in your own life makes you stronger here. Shrines and charms help a little, but your habits matter most.',[['Back',()=>people.elder.start()]]],
  taken:['Thank you, little king. The shrines glow gold on your map.',[['Farewell.']]],
  progress:[()=>'Shrines visited: '+shrinesLit()+' / 3. Keep exploring.',[['Who am I, elder?','who'],['How do I grow stronger?','strong'],['Tell me about the waterfall.','falls'],['Farewell.']]],
  reward:['You know every corner of our mountain now. Take this troop charm, made from the first peach of spring.',[['Thank you.','done','elderDone']]],
  done:['The troop sings about you now. Go well, little king.',[['Who am I, elder?','who'],['How do I grow stronger?','strong'],['Farewell.']]]
 }},
 fisher:{name:'Old Fisher',start:()=>has(66)?'done':has(65)?'reward':has(64)?'progress':'ask',lines:{
  ask:['The current tore my net away and carried it downstream, west of this bridge. My legs are too old for the riverbank. Would you fetch it?',[['I will find it.','taken','fishTake'],['Not now.']]],
  taken:['Bless you. Look along the south bank, past the bend.',[['Farewell.']]],
  progress:['It should be caught on the south bank, west of here.',[['Farewell.']]],
  reward:['My net! Here, take the best of today’s catch.',[['Thank you.','done','fishDone']]],
  done:['The fish are biting again. Come by any time.',[['Farewell.']]]
 }}
}
const deeds={
 elderTake:r=>{r.collected.push(60)},
 elderDone:r=>{r.collected.push(61);r.power*=1.05;return 'Troop charm · +5% power'},
 fishTake:r=>{r.collected.push(64)},
 fishDone:r=>{r.collected.push(66);r.power*=1.03;r.hp=stats.hp;return 'Fresh fish · +3% power · Fully healed'}
}
function has(k){return !!run?.collected?.includes(k)}
function shrinesLit(){return [10,11,12].filter(has).length}
let chat=null
function talk(who,key,note=''){
 const r=run;if(!r)return
 active=false;keys.clear();drag=null;if(r.travel)r.travel.auto=false
 const person=people[who],[line,options]=person.lines[key]
 // Elder Gibbon also keeps his painted tiles by the fire (village-games.js).
 const opts=who==='elder'&&window.VillageGames&&key===person.start()?[...options.slice(0,-1),['Play Painted Tiles',()=>{VillageGames.intro('tiles');return false}],options.at(-1)]:options
 chat={who,opts}
 paint()
 panel.innerHTML='<small>'+atlas[0][0]+(note?' · '+note:'')+'</small><h2>'+person.name+'</h2><p>“'+(typeof line==='function'?line():line)+'”</p>'+opts.map((o,i)=>'<button'+(o[1]?'':' class=gold')+' onclick="talkPick('+i+')">'+o[0]+'</button>').join('')
}
function talkPick(i){
 const r=run,[,next,deed]=chat.opts[i]
 let note=''
 if(deed){note=deeds[deed](r)||'';saveQuest(r)}
 const key=typeof next==='function'?next():next
 if(key)return talk(chat.who,key,note)
 if(key===false){chat=null;return}
 chat=null;startFight()
}
// Elder Gibbon and Old Fisher, plus the fisher's net. Poses across: still, blink, talk, pleased.
const FOLK_SIZE=96                       // drawn height of their picture
const FOLK_ROW={elder:0,fisher:1}
let folkArt=asset('art/village-folk.webp')
function folkBody(who,x,y,time,done,flip){
 const row=FOLK_ROW[who];if(row===undefined||!folkArt.naturalWidth)return false
 const t=time+row*1.7,beat=t%4.6
 const pose=chat?.who===who?(done?3:2):done&&t%11>9?3:beat>4.42?1:0
 const h=FOLK_SIZE,w=h*260/320,breathe=1+Math.sin(t*1.9)*.008
 c.save();c.translate(x,y+4);c.scale(flip?-1:1,breathe);c.imageSmoothingQuality='high'
 c.drawImage(folkArt,pose*260,row*320,260,320,-w/2,-h*316/320,w,h);c.restore();return true
}
function folkView(m,r,cy){
 const f=m.folk,ox=200-r.px,oy=cy-r.py
 c.save();c.textAlign='center'
 for(const o of f.npcs){
  if(window.MonkeyVillage?.hides(o))continue
  const x=o.x+ox,y=o.y+oy;if(x<-60-gameHUD.wing||x>460+gameHUD.wing||y<-60||y>gameHUD.height+110)continue
  const st=people[o.who].start(),ask=st==='ask'||st==='reward'
  c.fillStyle='#00000038';c.beginPath();c.ellipse(x,y+1,25,8,0,0,7);c.fill()
  // They turn towards Wukong when he is close.
  const drawn=folkBody(o.who,x,y,r.time||0,st==='done',Math.abs(r.px-o.x)<220&&r.px<o.x-12),head=drawn?FOLK_SIZE+14:26
  // Do not leave a clipped end of a name when the speaker leaves the viewport.
  c.font='bold 11px system-ui'
  if(typeof StoryScenes!=='undefined'&&StoryScenes.busy)continue   // no name tags or quest marks during a story scene
  const tw=c.measureText(people[o.who].name).width+14
  if(x<tw/2+3||x>397-tw/2||y<94||y>gameHUD.height-17)continue
  if(ask||!drawn){
   const R=drawn?13:20,by=y-head+(drawn?Math.sin((r.time||0)*3)*2:0)
   // A red seal for something to do, paper for somebody already helped
   c.fillStyle=ask?'#b3261e':'#f3e3b8';c.beginPath();c.roundRect(x-R,by-R,R*2,R*2,6);c.fill()
   c.strokeStyle=ask?'#fdf0cd':'#33200f';c.lineWidth=2;c.stroke()
   c.fillStyle=ask?'#fdf0cd':'#33200f';c.font='bold '+(drawn?15:18)+'px system-ui';c.fillText(ask?'!':'…',x,by+(drawn?5.5:6))
  }
  c.font='bold 11px system-ui';c.fillStyle='#f3e3b8f2';const ty=clearOfWukong(x,y+16.5,tw,17)-8.5;c.beginPath();c.roundRect(x-tw/2,ty,tw,17,4);c.fill();c.strokeStyle='#33200f';c.lineWidth=1.1;c.stroke();c.fillStyle='#33200f';c.fillText(people[o.who].name,x,ty+12)
 }
 if(has(64)&&!has(65)){
  const x=f.net.x+ox,y=f.net.y+oy
  if(x>-60-gameHUD.wing&&x<460+gameHUD.wing&&y>-60&&y<gameHUD.height+60){
   const l=c.createRadialGradient(x,y-8,2,x,y-8,34);l.addColorStop(0,'#fff3a088');l.addColorStop(1,'#fff3a000');c.fillStyle=l;c.fillRect(x-34,y-42,68,68)
   c.strokeStyle='#d8c08a';c.lineWidth=1.5;c.beginPath()
   for(let i=-2;i<=2;i++){c.moveTo(x-18,y-8+i*5);c.lineTo(x+18,y-8+i*5);c.moveTo(x+i*7,y-20);c.lineTo(x+i*7,y+4)}
   c.stroke()
  }
 }
 c.restore()
}
// The one-time blessing: +5% power and up to 20 HP. On the first map Elder Gibbon gives it.
function bless(r){
 if(r.collected.includes(20))return false
 r.collected.push(20);r.hp=Math.min(stats.hp,r.hp+20);r.power*=1.05
 return true
}
function talkElder(r){
 const first=bless(r);if(first)saveQuest(r)
 talk('elder',people.elder.start(),first?'Blessing received · +5% power · Heal up to 20 HP':'')
}
function talkGuide(){
 const r=run
 if(!active||!r?.travel||r.travel.full)return
 if(pendingOffer(r)&&r.wave===5){offerStory(r);return}
 active=false;keys.clear();drag=null;r.travel.auto=false
 if(r.land.route&&r.legacyFight!==5&&r.wave===5&&dist(guidePoint(r),{x:200,y:260})<145){
  markStory(r,85);r.action=''
 }
 const id=r.land.id,first=bless(r)
 if(first)saveQuest(r)
 deck();paint()
 if(r.land.folk)return talk('guide','hello',first?'Blessing received · +5% power · Heal up to 20 HP':'Blessing active · +5% power')
 panel.innerHTML='<small>'+atlas[id][0]+'</small><h2>'+atlas[id][3].split('|')[0]+'</h2><p>“'+guideLines[id]+'”</p><small>'+(first?'Blessing received · +5% power · Heal up to 20 HP':'Blessing active · +5% power')+'</small><button class=gold onclick="startFight()">Continue</button>'
}
function drawAtlas(m,r){
 const id=m.id,k=id%5,img=panels[id<5?0:1]
 if(img.naturalWidth)c.drawImage(img,k%2*512+2,Math.floor(k/2)*512+2,508,508,38,105,324,324)
 c.save()
 const px=x=>38+324*x/edge,py=y=>105+324*y/edge
 if(m.wild){
  c.save();c.beginPath();c.rect(38,105,324,324);c.clip()
  c.beginPath();for(const p of m.wild.pts)c.lineTo(px(p.x),py(p.y))
  c.lineWidth=5;c.strokeStyle='#3b8fb3cc';c.lineCap='round';c.stroke();c.restore()
 }
 c.beginPath()
 for(const n of r.fighter?[...m.wild.fortRoad,...(Fighter.ready(r.fighter)?r.fortPath.slice(1):[])]:m.nodes)c.lineTo(px(n.x),py(n.y))
 c.lineWidth=4;c.strokeStyle='#271707ad';c.stroke();c.setLineDash([5,3]);c.lineWidth=2;c.strokeStyle='#ffe69f';c.stroke();c.setLineDash([])
 c.textAlign='center';c.font='bold 11px system-ui'
 ;(r.fighter?m.wild.forts:m.nodes).forEach((n,i)=>{
  const x=px(n.x),y=py(n.y)
  circle(x,y,11,'#ffe8b1');circle(x,y,9.8,i===(r.fighter?Fighter.index(r.fighter):r.wave)?'#ffbf48':i===9?'#9e361c':'#142927')
  c.fillStyle=i===(r.fighter?Fighter.index(r.fighter):r.wave)?'#291702':'white';c.fillText(i<(r.fighter?Fighter.index(r.fighter):r.wave)?'✓':String(i+1),x,y+4)
 })
 for(const t of m.shrines){
  const x=px(t.x),y=py(t.y)
  circle(x,y,9,'#113331');c.fillStyle='#85ffdc';c.fillText(r.collected.includes(t.id)?'✦':'◇',x,y+4)
 }
 if(m.wild){
  const w=m.wild,vx=px(w.village.x),vy=py(w.village.y),fx=px(w.falls.x),fy=py(w.falls.y)
  c.font='bold 10px system-ui'
  circle(fx,fy,6,'#2a8aa8');c.fillStyle='#b8f6ff';c.fillText('Falls',fx,fy-9)
  circle(vx,vy,6,'#8b5a2b');c.fillStyle='#ffe8b1';c.fillText('Village',vx,vy-9)
  for(const ms of w.mapSites||[]){circle(px(ms.pos.x),py(ms.pos.y),4,'#9c3f2e');circle(px(ms.pos.x),py(ms.pos.y),2.2,'#ffe4a8')}
  for(const t of w.secrets)if(r.collected.includes(t.id)){circle(px(t.x),py(t.y),7,'#2b1d44');c.fillStyle='#ffd8ff';c.fillText('★',px(t.x),py(t.y)+4)}
 }
 if(r.stops)for(const o of r.stops)if(!has(o.id)){
  const x=px(o.x),y=py(o.y)
  circle(x,y,3.7,'#0e4034');circle(x,y,2.5,'#97ffeb')
  if(o===r.pin){c.lineWidth=2;circle(x,y,8,'#97ffeb',true)}
 }
 const objective=r.localGoal?{point:r.localGoal}:mission(r),target=objective?.point
 if(objective?.route){
  c.beginPath()
  for(const p of objective.route)c.lineTo(px(p.x),py(p.y))
  c.lineWidth=2;c.strokeStyle='#ffdb72';c.setLineDash([3,3]);c.stroke();c.setLineDash([])
 }
 if(target){c.lineWidth=3;circle(px(target.x),py(target.y),13,'#ffce4c',true)}
 circle(px(r.px),py(r.py),4.8,'white');circle(px(r.px),py(r.py),3.3,'#1670ff')
 c.restore()
}

// Hayden's painted first-map art (Gemini, cut from magenta sheets): props atlas and
// three repeating ground textures. Props are named; size is the drawn height.
let props2=asset('art/props2.webp'),texArt={grass:asset('art/tex-grass.webp'),sand:asset('art/tex-sand.webp'),water:asset('art/tex-water.webp'),foothills:asset('art/tex-foothills.webp'),river:asset('art/tex-river.webp'),bamboo:asset('art/tex-bamboo.webp'),pine:asset('art/tex-pine.webp'),ravine:asset('art/tex-ravine.webp'),snow:asset('art/tex-snow.webp'),meadow:asset('art/tex-meadow.webp'),drift:asset('art/tex-drift.webp'),terrace:asset('art/tex-terrace.webp')}
let envArt=asset('art/biome-env-clean.webp?v=44'),envRects={"env_peach":[4,4,180,176],"env_cherry":[188,4,172,180],"env_terracewall":[364,4,180,134],"env_jujube":[548,4,155,150],"env_silvergrass":[707,4,131,159],"env_wisteriarock":[842,4,159,163],"env_petals":[4,188,135,74],"env_willow":[143,188,178,180],"env_reeds":[325,188,147,180],"env_waterfern":[476,188,173,143],"env_mossboulder":[653,188,180,128],"env_fordstones":[837,188,180,109],"env_pier":[4,372,175,180],"env_bamboogrove":[183,372,180,179],"env_shoots":[367,372,155,180],"env_fungus":[526,372,156,180],"env_ginseng":[686,372,170,151],"env_cliffedge":[860,372,161,180],"env_bamboofence":[4,556,176,176],"env_redpine":[184,556,180,148],"env_cypress":[368,556,87,180],"env_lingzhi":[459,556,180,170],"env_rhododendron":[643,556,180,157],"env_stairriser":[827,556,180,133],"env_stonelantern":[4,740,118,180],"env_dwarfpine":[126,740,165,180],"env_juniper":[295,740,161,180],"env_graniterock":[460,740,151,180],"env_stele":[615,740,140,180],"env_barricade":[759,740,180,167],"snow_redpine":[4,924,180,148],"snow_cypress":[188,924,87,180],"snow_dwarfpine":[279,924,165,180],"snow_juniper":[448,924,161,180],"snow_graniterock":[613,924,151,180],"snow_stele":[768,924,140,180],"snow_stonelantern":[912,924,118,180],"snow_barricade":[4,1108,180,167]}
// Hayden's painted rocks (Google Flow). They stand in for the older rock pictures everywhere;
// on Map 1 each rock keeps one of several looks, picked from where it stands.
const rockArt=asset('art/rocks.webp'),rockRects={"rock_round":[4,4,310,210],"rock_trio":[318,4,442,222],"rock_spike":[764,4,300,252],"rock_slab":[1068,4,384,168],"rock_lean":[1456,4,323,235],"rock_pile":[4,260,332,200],"rock_crag":[340,260,449,431],"rock_ledge":[793,260,516,345],"rock_spire":[1313,260,331,401]}
// Painted pines, snowy pines, willows and undergrowth (Google Flow).
const woodArt=asset('art/woods.webp'),woodRects={"pine_twist":[4,4,286,290],"pine_tall":[294,4,242,394],"pine_wide":[540,4,334,221],"snow_pine_twist":[878,4,296,321],"snow_pine_tall":[1178,4,237,394],"snow_pine_wide":[1419,4,328,237],"willow_old":[4,402,321,333],"willow_slim":[329,402,226,303],"willow_lean":[559,402,296,305],"wood_log":[859,402,214,138],"wood_stump":[1077,402,213,149],"wood_bush":[1294,402,199,157],"wood_bloom":[1497,402,215,124],"wood_grass":[4,739,211,163],"wood_gold":[219,739,216,136],"wood_fern":[439,739,221,159],"wood_sticks":[664,739,211,122]}
const rockLooks={env_mossboulder:['rock_round','rock_pile','rock_trio'],env_graniterock:['rock_spike','rock_lean'],env_cliffedge:['rock_crag','rock_spire'],
 env_redpine:['pine_twist','pine_wide'],env_dwarfpine:['pine_wide','pine_twist'],env_cypress:['pine_tall'],env_willow:['willow_old','willow_lean','willow_slim'],
 snow_graniterock:['rock_spike','rock_lean','rock_round'],
 snow_redpine:['snow_pine_twist','snow_pine_wide'],snow_dwarfpine:['snow_pine_wide','snow_pine_twist'],snow_cypress:['snow_pine_tall']}
// In the snow the same rocks wear snow (art/rocks-snow.webp has them in the same places).
const snowRockArt=asset('art/rocks-snow.webp')
const plantRocks={flowerrock:['rock_pile','rock_round'],fernrock:['rock_lean','rock_spike']}   // roadside rocks with green on them: only swapped in the snow
const rockLook=o=>{
 const green=plantRocks[o.kind];if(green&&!(run?.land?.wild&&run.land.biomeOf(o.x,o.y).snow>=.4))return o.kind
 const l=green||rockLooks[o.kind],k=l?l[Math.abs(Math.round(o.x)*7+Math.round(o.y)*3)%l.length]:o.kind
 if(green&&!snowRockArt.naturalWidth)return o.kind
 return rockRects[k]&&snowRockArt.naturalWidth&&run?.land?.wild&&run.land.biomeOf(o.x,o.y).snow>=.4?'snow'+k:k
}
let biomeArt=asset('art/biome-flora.webp'),biomeRects={"jujube":[4,4,160,131],"silvergrass":[168,4,160,147],"persimmon":[332,4,160,132],"pheasant":[496,4,160,132],"hare":[660,4,160,138],"heron":[4,155,160,152],"peony":[168,155,160,136],"wisteria":[332,155,160,126],"duck":[496,155,160,142],"willow":[660,155,160,152],"reeds":[4,311,160,142],"waterfern":[168,311,160,127],"mossstone":[332,311,160,101],"kingfisher":[496,311,160,147],"rivercrab":[660,311,158,160],"shoots":[822,311,147,160],"fungus":[4,475,160,153],"ginseng":[168,475,160,145],"civet":[332,475,160,120],"cypress":[496,475,160,147],"lingzhi":[660,475,160,139],"rhododendron":[4,632,160,110],"deer":[168,632,144,160],"owl":[316,632,160,132],"dwarfpine":[480,632,160,153],"juniper":[644,632,160,130],"lichen":[808,632,160,132]}
const props2Rects={"gate": [0, 0, 240, 308], "wall": [242, 0, 257, 253], "cherry": [501, 0, 240, 222], "bamboo": [743, 0, 198, 216], "pine": [0, 310, 208, 205], "peach": [210, 310, 212, 201], "bridge": [424, 310, 262, 193], "fence": [688, 310, 192, 187], "well": [0, 517, 153, 185], "dummy2": [155, 517, 142, 184], "lantern": [299, 517, 92, 180], "wallshort": [393, 517, 145, 170], "dummy": [540, 517, 100, 165], "shrine": [642, 517, 134, 160], "rack": [778, 517, 123, 147], "log": [0, 704, 184, 134], "signpost": [186, 704, 80, 129], "firewood": [268, 704, 149, 109], "table": [419, 704, 166, 102], "flowerrock": [587, 704, 106, 89], "gong": [695, 704, 52, 79], "pinkflowers": [749, 704, 100, 75], "bucket": [851, 704, 56, 69], "fernrock": [909, 704, 97, 69], "yellowflowers": [0, 840, 94, 66], "rock": [96, 840, 93, 60], "pebble": [191, 840, 75, 45], "step3": [268, 840, 72, 36], "step2": [342, 840, 69, 34], "step1": [413, 840, 60, 33], "step4": [475, 840, 51, 30]}
// New buildings from Hayden's Gemini sheets, cut by tools/cut-buildings.py.
const LODGE={y:-205,size:168}   // Subhuti's lodge: how far behind the back gate, and its height
const COURT={half:181,deep:300,wall:60,gate:104}   // the walled yard in front of it: half its width, its depth, wall and gate height
// Hayden's buildings, summer and snowy. Boxes printed by tools/cut-homes.py.
const homeArt=asset('art/homes.webp'),snowHomeArt=asset('art/homes-snow.webp')
const homeRects={home_farm:[0,0,370,270],home_cabin:[374,0,360,270],home_lodge:[738,0,315,270],home_inn:[1057,0,354,330],home_temple:[0,334,299,270],home_shelter:[303,334,340,270],
 snow_farm:[0,0,376,270],snow_cabin:[380,0,374,270],snow_lodge:[758,0,313,270],snow_inn:[1075,0,350,330],snow_temple:[0,334,298,270],snow_shelter:[302,334,338,270],
 snow_hall:[644,334,352,270],snow_pavilion:[1000,334,262,270],snow_pagoda:[0,608,290,380],snow_shrine:[294,608,214,270],snow_tent:[512,608,364,270],snow_lean:[880,608,336,270]}
const yardArt=asset('art/courtyard.webp'),yardRects={snow_yardwall:[0,0,400,159],snow_yardgate:[410,0,224,269],snow_yardside:[650,0,72,332],villagerail:[730,0,187,113]}   // tools/cut-courtyard.py
const texCache={}
// Painted ground for the river basin and the snowfield, and how large it is drawn.
const COLD={pinkflowers:'snow_juniper',yellowflowers:'snow_juniper',env_petals:'snow_juniper',env_rhododendron:'snow_juniper',rhododendron:'snow_juniper',flowerrock:'snow_graniterock',fernrock:'snow_graniterock',wood_bloom:'snow_juniper'}
const WARM={snow_redpine:'env_redpine',snow_dwarfpine:'env_dwarfpine',snow_cypress:'env_cypress',snow_stonelantern:'lantern',snow_graniterock:'env_graniterock',snow_juniper:'env_silvergrass'}
const LANDING=105   // how far from cliff stairs the road starts to widen
const GROUND={meadow:.5,drift:.5,terrace:.5}
function groundTex(g,k){return texArt[k]?.naturalWidth?tex(g,k,GROUND[k]):null}
function tex(g,k,scale=.7){
 const img=texArt[k];if(!img.naturalWidth)return null
 const p=g.createPattern(img,'repeat');if(!p)return null;p.setTransform(new DOMMatrix([scale,0,0,scale,0,0]));return p
}
// Speed: each sprite is cut once from its large sheet into a small canvas of its own
// (same pixels, plus a 1px margin), so props outside the first map don't make the
// browser resample the whole sheet each time. The first map uses MountainRender.prop.
const spriteCuts=new Map()
function spriteCut(img,sx,sy,sw,sh){
 const key=img.src+'|'+sx+','+sy+','+sw+','+sh
 let cut=spriteCuts.get(key)
 if(!cut){
  const x0=Math.max(0,Math.floor(sx)-1),y0=Math.max(0,Math.floor(sy)-1)
  const x1=Math.min(img.naturalWidth,Math.ceil(sx+sw)+1),y1=Math.min(img.naturalHeight,Math.ceil(sy+sh)+1)
  const cv=document.createElement('canvas');cv.width=x1-x0;cv.height=y1-y0
  cv.getContext('2d').drawImage(img,-x0,-y0)
  cut={cv,dx:sx-x0,dy:sy-y0};spriteCuts.set(key,cut)
 }
 return cut
}
function cutImage(g,img,sx,sy,sw,sh,x,y,w,h){
 const k=spriteCut(img,sx,sy,sw,sh)
 g.drawImage(k.cv,k.dx,k.dy,sw,sh,x,y,w,h)
}
function sprite(g,i,x,y,size,flip){
 const mountain=run?.land?.wild&&!run.subzone
 if(typeof i==='string'&&i.startsWith('camp'))return southCamp.art(g,i.slice(4),x,y,size,flip)
 // A length of village fence, tilted to follow the edge of the square: villagerail_0.35
 if(typeof i==='string'&&i.startsWith('villagerail_')){g.save();g.transform(1,+i.slice(12),0,1,x,y);sprite(g,'villagerail',0,0,size);g.restore();return}
 if(typeof i==='string'){
  if(rockLooks[i]&&rockArt.naturalWidth&&woodArt.naturalWidth)i=rockLooks[i][0]
  const icy=i.startsWith('snowrock_')&&rockRects[i.slice(4)],r=icy||homeRects[i]||yardRects[i]||props2Rects[i]||biomeRects[i]||rockRects[i]||woodRects[i]||envRects[i],img=icy?snowRockArt:homeRects[i]?i.startsWith('snow_')?snowHomeArt:homeArt:yardRects[i]?yardArt:props2Rects[i]?props2:biomeRects[i]?biomeArt:rockRects[i]?rockArt:woodRects[i]?woodArt:envArt
  if(!r||!img.naturalWidth)return
  const w=size*r[2]/r[3]
  if(mountain&&!MountainRender.wildlife.has(i))return MountainRender.prop(g,img,i,r[0],r[1],r[2],r[3],x,y,w,size,flip)
  if(flip){g.save();g.translate(x,0);g.scale(-1,1);cutImage(g,img,r[0],r[1],r[2],r[3],-w/2,y-size,w,size);g.restore()}
  else cutImage(g,img,r[0],r[1],r[2],r[3],x-w/2,y-size,w,size)
  return
 }
 if(i>=9){
  if(places.naturalWidth){
   const k=i-9,y0=[0,312,613,909,1244],j=Math.floor(k/4)
   if(mountain)return MountainRender.prop(g,places,i,k%4*313.5+3,y0[j]+2,307,y0[j+1]-y0[j]-4,x,y,size,size,false)
   cutImage(g,places,k%4*313.5+3,y0[j]+2,307,y0[j+1]-y0[j]-4,x-size/2,y-size,size,size)
  }
  return
 }
 if(!grove.naturalWidth)return
 const rect=props[i],w=size*rect[2]/rect[3]
 if(mountain&&i!==8)return MountainRender.prop(g,grove,i,rect[0],rect[1],rect[2],rect[3],x,y,w,size,i===7&&flip)
 cutImage(g,grove,...rect,x-w/2,y-size,w,size)
}
const unitsPerMetre=12,edge=Math.sqrt(5000000)*unitsPerMetre
function terrain(m,x,y,h){
 // Snap to the screen's own pixels, including camera shake. Whole map units are 2 or 3 pixels, and
 // snapping to those made the ground jerk along under trees that moved smoothly. Share a single pixel
 // at each boundary. Keep at least one viewport of 512-unit tiles resident.
 const pixel=c.getTransform().a||1,left=Math.round(x*pixel)/pixel,top=Math.round(y*pixel)/pixel,pad=m.wild?40:0
 const cam=run?.cam,cz=cam?Math.max(.45,Math.min(.998,cam.zoom)):1   // below 1 also close up: the camera still stands beside him
 const padX=pad+(cz<1?Math.ceil((gameHUD.width/cz-gameHUD.width)/2)+Math.ceil(Math.abs((cam?.x??run?.px??0)-(run?.px??0)))+64:0)
 const padY=pad+(cz<1?Math.ceil((h/cz-h)/2)+Math.ceil(Math.abs((cam?.y??run?.py??0)-(run?.py??0))+Math.abs(cam.cy-gameHUD.center()))+64:0)
 const matrix=c.getTransform(),s=matrix.a
 let painted=false
 const shown=[]
 // Pieces of ground still missing just past the edge of the screen are painted one a frame, never several at once.
 const offscreen=(i,j)=>cz===1&&Math.max(left-gameHUD.wing-i*512-512,i*512-left-400-gameHUD.wing,top-j*512-512,j*512-top-h)>TILE_EDGE
 // tileBonus: extra tiles kept for the area loading screens (loading-screen.js).
 const ahead=(1+Math.ceil((gameHUD.width+2*TILE_AHEAD)/512))*(1+Math.ceil((h+2*TILE_AHEAD)/512))   // room for the tiles painted early, or they push each other out
 const cacheLimit=m.cacheLimit=8+Math.max(m.paintTile?ahead:12,(1+Math.ceil((gameHUD.width+padX*2)/512))*(1+Math.ceil((h+padY*2)/512)))+(m.tileBonus||0)
 c.save();c.resetTransform()
 for(let j=Math.floor((top-padY)/512);j*512<top+h+padY;j++)
 for(let i=Math.floor((left-gameHUD.wing-padX)/512);i*512<left+400+gameHUD.wing+padX;i++){
  const key=i+','+j
  let tile=m.tiles.get(key)
  if(!tile){
   if(painted&&offscreen(i,j))continue
   if(m.job?.key===key){tile=finishTile(m)}else tile=m.render(i*512,j*512)
   painted=true
   if(m.tiles.size>=cacheLimit){
    const first=m.tiles.keys().next().value
    m.tiles.get(first).width=0;m.tiles.delete(first)
   }
  }else m.tiles.delete(key)
  m.tiles.set(key,tile);shown.push(key)
  const tx=matrix.e+(i*512-left)*s,ty=matrix.f+(j*512-top)*s
  const X=Math.floor(tx),Y=Math.floor(ty)
  c.drawImage(tile,X,Y,Math.floor(tx+512*s)-X+1,Math.floor(ty+512*s)-Y+1)
 }
 c.restore()
 // Speed: on frames that painted no new ground, paint at most one tile just outside
 // the view, ahead of the direction of travel, so walking into a new area doesn't
 // have to paint two or three tiles in the same frame. Up to 8 extra tiles are kept.
 const last=m.tileLook||{x:left,y:top},vx=left-last.x,vy=top-last.y,wing=gameHUD.wing
 m.tileLook={x:left,y:top}
 if(painted||run?.subzone&&!m.paintTile||Math.abs(vx)>200||Math.abs(vy)>200)return
 // What is still to paint around the view, and how many frames until the first of it is needed.
 let best=null,soonest=Infinity,near=Infinity,missing=0
 for(let j=Math.floor((top-TILE_AHEAD)/512);j*512<top+h+TILE_AHEAD;j++)
 for(let i=Math.floor((left-wing-TILE_AHEAD)/512);i*512<left+400+wing+TILE_AHEAD;i++){
  const have=m.tiles.get(i+','+j);if(have&&!have.old)continue
  missing++
  const wait=(low,high,v)=>low>0?(v<-.01?low/-v:999):high>0?(v>.01?high/v:999):0   // gaps before and after the view
  const frames=have?999:Math.max(wait(left-wing-pad-i*512-512,i*512-left-400-wing-pad,vx),wait(top-pad-j*512-512,j*512-top-h-pad,vy))
  const d=Math.hypot(i*512+256-left-200,j*512+256-top-h/2)
  if(frames<soonest||frames===soonest&&d<near){soonest=frames;near=d;best=[i,j]}
 }
 if(!best)return
 if(m.job){
  // Go faster when the missing pieces would not be ready in time, such as when walking diagonally or turning back.
  const steps=Math.min(TILE_RUSH,Math.max(TILE_STEPS,Math.ceil(missing*TILE_WORK/Math.max(1,soonest))))
  tileStep(m,shown,cacheLimit,steps);return
 }
 const [i,j]=best,key=i+','+j
 // Work out where its trees stand first, one tile a frame, so no single frame does it all.
 if(m.warm&&!m.warm(i,j))return
 if(!cutAhead(m,i,j))return
 if(m.paintTile){m.job={key,it:m.paintTile(i*512,j*512)};return}
 keepTile(m,key,m.render(i*512,j*512),shown,cacheLimit)
}
// Tiles ahead are painted a step at a time, for up to TILE_MS and TILE_STEPS in each frame, starting TILE_AHEAD units
// before they are needed. One that is needed sooner is finished on the spot.
const TILE_SHARP=1.5             // sharpness of the ground: canvas pixels per map unit (1 = the old blur). Memory grows with its square
const TILE_MS=5,TILE_STEPS=2,TILE_AHEAD=380
// The most steps in one frame when in a hurry, about how many steps a piece takes, and how far past the screen's edge is out of sight.
const TILE_RUSH=6,TILE_WORK=42,TILE_EDGE=6
let dab=null
// Makes the browser draw what a sheet has so far, instead of saving it all up for one frame.
function touch(sheet){
 if(!dab){dab=document.createElement('canvas');dab.width=dab.height=1}
 dab.getContext('2d').drawImage(sheet,0,0,1,1,0,0,1,1)
}
function tileStep(m,shown,limit,steps){
 const from=performance.now();let step,n=0
 do{
  step=m.job.it.next()
  if(step.value)touch(step.value)
 }while(!step.done&&++n<steps&&performance.now()-from<TILE_MS)
 if(step.done){const key=m.job.key;m.job=null;keepTile(m,key,step.value,shown,limit)}
}
// Cuts out the trees and props of a coming tile, at most one new kind a frame. True when there are none left.
const cutKinds=new Set()
function cutAhead(m,i,j){
 for(const o of m.layout?.(i,j)||[]){
  if(o.pv||o.fort||o.mv)continue
  const look=rockLook(o);if(cutKinds.has(look))continue
  cutKinds.add(look)
  if(!dab){dab=document.createElement('canvas');dab.width=dab.height=1}
  sprite(dab.getContext('2d'),look,-900,-900,o.size,false);return false
 }
 return true
}
// Late pictures: ground already painted stays up and is painted again in steps, so nothing freezes. `where` picks the ground that uses them.
function repaintGround(m,where){
 for(const [k,t] of m.tiles){const [i,j]=k.split(',').map(Number);if(where(i*512+256,j*512+256))t.old=true}
 if(m.job){const [i,j]=m.job.key.split(',').map(Number);if(where(i*512+256,j*512+256))m.job=null}
}
function finishTile(m){
 const it=m.job.it;m.job=null;let step;do step=it.next();while(!step.done)
 return step.value
}
function keepTile(m,key,tile,shown,limit){
 const old=m.tiles.get(key);if(old){old.width=0;m.tiles.delete(key)}
 if(m.tiles.size>=limit){const first=m.tiles.keys().next().value;m.tiles.get(first).width=0;m.tiles.delete(first)}
 m.tiles.set(key,tile)
 // Keep the tiles on screen newest so the prefetched one is dropped before them.
 for(const k of shown){const t=m.tiles.get(k);if(t){m.tiles.delete(k);m.tiles.set(k,t)}}
}
// First map exploration (phase 8). Only Flower-Fruit Mountain uses these.
// Positions are percentages of the region's width, like the atlas routes.
const firstMap={
 river:[[104,54],[84,57.5],[68,56],[54,58.5],[42,60],[28,63.5],[14,62],[-4,65]],
 riverWidth:100,
 village:[74,68],
 falls:[50,34],
 stone:[21,89],
 shrines:[[30,77,0],[44,55,4],[36,13,7]],
 biomes:[
  {name:'Southern Foothills',elev:220,u:38,v:84,rx:30,ry:15,tex:'grass',path:'dirt',tint:'#c8b86a3a',ground:'#b6be78',trees:['env_peach','env_cherry'],flora:['env_jujube','env_silvergrass','env_petals','persimmon'],fauna:['pheasant','hare','heron'],detail:'petals',mist:0,snow:0},
  {name:'Peach Blossom Valley',elev:450,u:76,v:76,rx:28,ry:22,tex:'grass',path:'blossom',tint:'#e6a87c42',ground:'#c8b282',trees:['env_peach','env_cherry'],flora:['env_petals','peony','wisteria','env_jujube'],fauna:['duck'],detail:'blossom',mist:0,snow:0},
  {name:'Jade River Basin',elev:680,u:54,v:56,rx:38,ry:11,tex:'grass',path:'pebble',tint:'#4ca37e3c',ground:'#8cb482',trees:['env_willow','env_bamboogrove'],flora:['env_reeds','env_waterfern','env_mossboulder'],fauna:['kingfisher','rivercrab'],detail:'pebbles',mist:0,snow:0},
  {name:'Bamboo Gorge',elev:950,u:22,v:50,rx:22,ry:14,tex:'bamboo',path:'moss',tint:'#2c6b4648',ground:'#6f9464',trees:['env_bamboogrove','env_redpine'],flora:['env_shoots','env_fungus','env_ginseng'],fauna:['civet'],detail:'moss',mist:.22,snow:.12},
  {name:'Pine Terrace',elev:1200,u:24,v:30,rx:22,ry:13,tex:'pine',path:'stone',tint:'#b8d4e63a',ground:'#9cb2b8',trees:['snow_redpine','snow_cypress'],flora:['env_lingzhi','env_rhododendron','snow_cypress'],fauna:['deer','owl'],detail:'needles',mist:.45,snow:.52},
  {name:'Northern Ravine',elev:1480,u:56,v:17,rx:46,ry:17,tex:'snow',path:'snowstone',tint:'#f2f9ffaa',ground:'#edf5fc',trees:['snow_dwarfpine','snow_redpine'],flora:['snow_juniper','snow_graniterock','lichen'],fauna:['deer','owl'],detail:'granite',mist:.76,snow:1}
 ],
 secrets:[
  {id:30,title:'Water Curtain Cave',note:'A dry stone hall hides behind the falls'},
  {id:31,title:'Monkey storehouse',note:'The troop kept peaches for their king'},
  {id:32,title:'Birthplace stone',note:'The stone that gave you life still hums'}
 ]
}
// Flower-Fruit Mountain only. Keep fixed scenery on its owning map so a replay
// cannot carry coordinates or references back to a saved story.
const foothills=(()=>{
function seed(x,y){let s=(Math.imul(x,113721)+Math.imul(y,71839))|0;return ()=>((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296}
function glow(g,x,y,rx,ry,col,a=0){
 g.save();g.translate(x,y);g.rotate(a);g.scale(rx,ry)
 g.drawImage(glowStamp(col),-1,-1,2,2);g.restore()
}
// Speed: one soft spot per colour. A new gradient for every spot meant hundreds for each piece of ground.
const glowStamps=new Map()
function glowStamp(col){
 let s=glowStamps.get(col)
 if(!s){
  s=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d'),l=g.createRadialGradient(64,64,0,64,64,64)
  l.addColorStop(0,col);l.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=l;g.fillRect(0,0,128,128);glowStamps.set(col,s)
 }
 return s
}
function dot(g,x,y,r,h,col,angle=0){
 g.fillStyle=col;g.beginPath();g.ellipse(x,y,r,h,angle,0,7);g.fill()
}
function grass(g,u,v,R){
 let h=3+R()*7
 for(let t=-1;t<=1;t++){
  g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+t*2,v-h*.6,u+t*.56*h+2,v-h*R()-h*.35)
  g.lineTo(u+1.2,v);g.fillStyle=t<0?'#36563099':R()<.5?'#f5d766b5':'#e0e990bc';g.fill()
 }
}
function setup(w,n,a){
 const A=a[0],S=w.stone,L=w.spurs.find(o=>o.to==='shrine').pts[26],N=n[0],V=w.village
 const zones=[]
 function zone(ref,rad,items,low=[]){
  const scene={ref,rad,items:[],low}
  for(const [was,dx,dy,size,flip] of items){
   const kind=was==='env_terracewall'?'rock_trio':was==='env_bamboofence'?'wood_bush':was   // no loose bits of wall or fence
   const x=ref.x+dx,y=ref.y+dy
   if(kind==='hare')continue   // the living ones are in wildlife.js
   const prop={kind,x,y,size,flip,south:true}
   scene.items.push(prop)
   w.features.push(prop)
  }
  zones.push(scene)
 }
 zone(A,341,[
 ['pine',-207,-61,151],['env_redpine',151,-97,143],[0,-77,-73,135],
 ['fernrock',-119,-51,51],
 ['env_cherry',-156,-32,125],['env_peach',290,-40,146],[7,-60,-34,62],[7,214,-7,62],
 ['env_jujube',-103,64,37],['flowerrock',-72,63,28],['pinkflowers',-62,68,16],['env_silvergrass',-144,62,40],
 ['env_jujube',262,52,41],
 ['env_bamboofence',-122,148,69,1],['env_silvergrass',-98,160,51],['fernrock',-151,181,37],
 ['yellowflowers',-118,177,22],['yellowflowers',-76,151,12],['env_jujube',-194,159,55],
 ['env_terracewall',146,191,68],['peach',164,134,101],['env_wisteriarock',86,163,57],
 ['pinkflowers',63,164,17],['env_silvergrass',112,197,37],['hare',81,220,28,1],
 ['env_dwarfpine',-184,305,130],['env_jujube',-108,289,58],['fernrock',-71,293,32],['yellowflowers',-78,311,20],
 ['env_peach',196,365,127],['env_petals',139,338,52],
 ['env_silvergrass',92,352,44],['env_silvergrass',111,359,34],['env_silvergrass',71,379,33],
 ['env_silvergrass',-196,70,41],['fernrock',-211,63,42],['env_wisteriarock',235,94,76],
 ],[[-131,-42,174,100],[137,-38,157,87],[146,155,113,51],[-144,158,111,54],[-150,306,144,62],[154,351,149,64]])
 zone(L,325,[
 ['env_redpine',35,-155,165],['env_cliffedge',7,-92,91],['env_dwarfpine',65,-73,79,1],['env_redpine',133,-105,121,1],['env_cliffedge',142,-19,125],
 ['env_graniterock',209,22,74,1],['env_wisteriarock',64,-19,70],['pine',222,-64,131],
 ['fernrock',128,37,40],['env_jujube',39,-28,50],['env_silvergrass',89,11,37],
 ['yellowflowers',89,26,15],['env_silvergrass',177,51,45],['fernrock',216,76,35],
 ['env_silvergrass',-6,-93,35],['fernrock',-30,-132,30],['env_redpine',-30,-188,125],
 ['peach',-182,47,144],['env_bamboofence',-108,70,60],['env_jujube',-145,98,49],['yellowflowers',-109,94,27],['fernrock',-161,106,36],
 ['env_silvergrass',-57,85,47],['env_silvergrass',-80,87,33],['hare',-42,121,27,1],
 ['env_silvergrass',-137,204,47],['env_silvergrass',-164,197,54],['env_dwarfpine',-150,298,148],
 ['env_terracewall',-72,261,80],['env_wisteriarock',16,241,71],['env_silvergrass',17,255,39],['env_jujube',-58,267,49],
 ['fernrock',65,235,50],['yellowflowers',43,255,23],['env_silvergrass',99,286,48],['env_silvergrass',120,278,33],['peach',196,339,113]
 ],[[110,-54,285,88,.68],[-157,83,136,91],[-66,252,219,86,-.3]])
 zone(S,355,[
 [0,143,-104,181],['env_redpine',-142,-139,163,1],['env_wisteriarock',-90,-87,65],['env_cliffedge',-184,-57,107],['fernrock',144,-55,58],
 ['env_stele',-102,-29,50],['env_jujube',-154,-35,41],['env_silvergrass',-125,-31,36],
 ['env_dwarfpine',198,36,115,1],[7,-169,85,53],['env_silvergrass',-159,90,34],['yellowflowers',-149,97,17],
 [7,182,142,56],['env_silvergrass',186,163,43],['fernrock',144,197,52],['env_jujube',114,186,47],['yellowflowers',134,211,20],
 ['env_silvergrass',-121,230,43],['env_silvergrass',-104,244,35],['env_wisteriarock',-185,237,116],
 ['fernrock',-80,263,42],['peach',-131,354,128],['env_dwarfpine',106,317,119],
 ['env_jujube',62,326,46],['env_silvergrass',-16,366,34],['env_silvergrass',-42,350,37]
 ],[[-148,-76,153,84],[167,-47,126,119],[-135,249,167,82],[146,260,168,96]])
 zone({x:N.x+60,y:N.y+140},336,[
 ['env_redpine',207,-114,172,1],['env_bamboofence',63,-52,49],['env_bamboofence',165,6,52],['peach',113,-11,135],
 ['signpost',54,5,44],['env_jujube',159,43,52],['yellowflowers',117,39,26],['env_silvergrass',85,58,36],
 ['env_silvergrass',67,63,29],['fernrock',146,74,37],['env_terracewall',187,221,81],
 ['env_redpine',202,137,118],['env_wisteriarock',98,231,69],['env_silvergrass',74,244,57],['env_silvergrass',100,234,41],
 ['env_jujube',166,280,42],['yellowflowers',101,258,18],['hare',20,195,30],['env_dwarfpine',84,353,136],
 ['env_jujube',-226,190,45],['env_jujube',-208,200,31],['yellowflowers',-236,212,20],['env_silvergrass',-268,186,39],
 ['env_wisteriarock',-236,170,65],['pine',-219,35,131],['env_silvergrass',-209,37,32],['fernrock',-189,55,38],
 ['env_peach',-215,-77,139],['fernrock',-105,-66,36],['env_redpine',-330,226,115]
 ],[[113,-5,159,100],[148,202,112,66],[-158,-38,116,74],[-194,187,95,58],[85,327,198,56]])
 zone(V,342,[
 [6,0,-217,160],[6,244,-150,124],[6,-256,-169,123],['env_cherry',181,-210,139],['env_peach',-142,-206,155],
 ['env_terracewall',-148,-160,59],['env_terracewall',176,-156,44,1],
 ['env_petals',-137,-164,36],['env_petals',143,-168,53],[7,-72,-149,70],[7,72,-149,70],
 ['pinkflowers',-135,-154,24],['env_jujube',178,-121,37],['peach',-242,-45,99],['env_peach',277,-69,111],
 ['table',-141,-75,47],['bucket',-105,-63,26],['table',208,-48,43],['firewood',247,-45,29],['env_petals',161,-27,67],
 ['env_bamboofence',232,91,56],['well',-148,168,75],['env_silvergrass',-185,168,37],['bucket',-110,173,25],
 ['env_silvergrass',112,80,34],['env_cherry',200,144,121],[7,77,96,63],[7,-78,133,60],
 ['env_petals',109,144,42],['env_petals',-103,113,48],['env_bamboogrove',-241,129,96],['env_jujube',-91,166,42],
 ['env_peach',125,233,105],['env_petals',-54,-109,26],['env_petals',57,-136,30],
 ['env_wisteriarock',-174,-268,60],['env_redpine',-100,-310,126],['env_cherry',26,-322,131]
 ],[[-123,-187,138,92],[214,-186,92,72],[-171,156,104,49],[133,85,98,60]])
 w.south={zones}
}
// Paints in steps like the others, and skips planted patches that don't reach this tile.
function* slope(g,X,Y,w,a){
 const painted=!!window.PaintedGround?.ready()   // the new ground needs none of the old haze and shade
 for(let {ref,low,items} of w.south.zones){
  if(Math.hypot(ref.x-X-256,ref.y-Y-256)>960)continue
  g.save();g.translate(ref.x,ref.y)
  if(!painted)for(let [x,y,rx,ry,b] of low){
   const reach=Math.max(rx,ry)*1.25+80
   if(Math.abs(ref.x+x-X-256)>256+reach||Math.abs(ref.y+y-Y-256)>256+reach)continue
   yield
   glow(g,x-8,y-44,rx*1.1,ry*1.2,'#ffe585ad',b)
   glow(g,x,y,rx,ry,'#163c25a7',b)
   glow(g,x,y+8,rx*.83,ry*.6,'#16443085',b)
   let R=seed(x,y)
   for(let i=0;i<160;i++){
    if(i%40===39)yield
    const px=x+(R()-.5)*rx*1.7,py=y+(R()-.5)*ry+(px-x)*(b||0)
    grass(g,px,py,R)
    if(i%6===0)dot(g,px,py,1.8,1,R()>.4?'#ffe069bd':'#ffffc1b2')
   }
  }
  yield
  // Shade under the big plants and halls. In the village it stops short of the north road, or it hides it.
  const north=ref===w.village&&w.spurs.find(s=>s.to==='shortcut')?.pts
  if(!painted)for(let o of items)if(o.size>80){
   const x=o.x+22,wide=o.size*.96,room=north?Math.min(...north.map(p=>Math.hypot((p.x-x),(p.y-o.y)*2)))-16:wide
   if(room>20)glow(g,x-ref.x,o.y-ref.y,Math.min(wide,room),o.size*.35*Math.min(1,room/wide),'#123b2e9d',.22)
  }
  if(ref===w.village&&!painted){
   glow(g,0,-84,251,189,'#ffefd789')
   for(let row=0;row<11;row++){if(row%3===0)yield;for(let col=-1;col<2;col++){
    let x=col*35-16,y=-220+row*18
    g.fillStyle='#86654581';g.beginPath();g.roundRect(x,y,34,18,3);g.fill()
    g.fillStyle=(row+col)%2?'#c4ac90':'#d8c5a2';g.beginPath();g.roundRect(x,y,34,16,3);g.fill()
    g.fillStyle='#ffeac9aa';g.fillRect(x+2,y,29,1)
    let J=seed(col,row+6)
    for(let m=0;m<12;m++)dot(g,x+J()*33,y+J()*16,1.5*J(),1,J()<.5?'#7857374a':'#fff7ed7d',.3)
   }}
   yield
   for(let sign of [-1,1]){
    let R=seed(31,sign)
    for(let i=0;i<167;i++)dot(g,sign*(R()*147+62),-226+R()*290,1.2+R()*1.6,.65+R(),R()>.4?'#f998a0cd':'#fff2eaca',R()*5)
   }
  }
  if(ref===w.stone&&painted)sprite(g,4,-18,-4,85)
  else if(ref===w.stone){
   glow(g,0,40,203,159,'#af9f75ff')
   glow(g,0,43,203,157,'#95836eff')
   glow(g,0,40,176,148,'#e2ca89dd')
   glow(g,-14,0,80,33,'#323d22bb')
   glow(g,-16,0,130,79,'#fff199bd')
   for(let k=0;k<2;k++){
    g.lineWidth=k?1:3;g.strokeStyle=k?'#fff5ae9d':'#ab713b95'
    g.beginPath();g.ellipse(0,46,137+k*6,95+k*5,-.16,0,7);g.stroke()
   }
   for(let k=0;k<52;k++){
    let t=k*6.283/52,x=152*Math.cos(t),y=46+111*Math.sin(t)-x*.15
    dot(g,x,y,3,2,'#fff3b4da')
   }
   sprite(g,4,-18,-4,85)
  }
  g.restore()
 }
}
// An irregular transition south of the river, softened for 540 world units.
// Covers Southern Foothills AND Peach Blossom Valley (south of the Jade River)
// so dirt roads and meadow edges stay painterly and consistent across both biomes.
// East of the old bed of the first stream the meadow reaches up to the river; west of it, it
// starts further south. The change runs along that stream, so there is no straight cut.
const SEAM={x:13760,soft:210}
function weight(x,y){
 const east=14900+260*Math.sin(x/1120)+140*Math.sin(x/460),west=18850+305*Math.sin(x/1070)+195*Math.sin(x/427)
 const fade=n=>Math.max(0,Math.min(1,(y-n)/540)),b=fade(west)
 if(b===1)return 1
 const a=fade(east);if(!a)return b
 const bed=SEAM.x+150*Math.sin(y/390+.6)+46*Math.sin(y/118),t=Math.max(0,Math.min(1,(x-bed+SEAM.soft)/(2*SEAM.soft)))
 return Math.max(b,a*t*t*(3-2*t))
}
function coverage(X,Y){
 if(Y+512<14400)return 0
 if(Y>=19890)return 1
 if(X+512<=SEAM.x-SEAM.soft-200&&Y+512<18350)return 0
 if(X>=SEAM.x+SEAM.soft+200&&Y>=15900)return 1
 return .5
}
let mixTile,paintTile
// `draw`, `meadow` and `trails` paint in steps (see paintTile in mapBuild).
function* mask(g,X,Y,draw){
 if(!mixTile){
  mixTile=document.createElement('canvas');mixTile.width=mixTile.height=35
  paintTile=document.createElement('canvas');paintTile.width=paintTile.height=512
 }
 const m=mixTile.getContext('2d'),data=m.createImageData(35,35)
 let min=1,max=0
 for(let j=0;j<35;j++)for(let i=0;i<35;i++){
  const v=weight(X+(i-1)*16,Y+(j-1)*16)
  min=Math.min(v,min);max=Math.max(v,max);data.data[4*(j*35+i)+3]=Math.round(255*v*v*(3-2*v))
 }
 if(!max)return
 if(min===1){yield* draw(g);return}
 const p=paintTile.getContext('2d')
 p.setTransform(1,0,0,1,0,0);p.globalCompositeOperation='source-over';p.globalAlpha=1
 p.clearRect(0,0,512,512);p.translate(-X,-Y);yield* draw(p);p.setTransform(1,0,0,1,0,0)
 m.putImageData(data,0,0)
 p.save();p.globalCompositeOperation='destination-in';p.drawImage(mixTile,-24,-24,560,560);p.restore()
 g.drawImage(paintTile,X,Y)
}
// Reuse four translucent grass textures rather than painting individual
// blades and petals for every newly visible tile.
const patches=[]
function patch(i){
 if(patches[i])return patches[i]
 const b=document.createElement('canvas');b.width=320;b.height=238
 const g=b.getContext('2d'),R=seed(421,i+1)
 for(let j=0;j<20;j++){
  const u=160+R()*190-95,v=119+R()*138-69
  glow(g,u,v,12+R()*48,8+R()*18,R()<.56?'#ffd54a49':'#39562642',R()*.6-.3)
  for(let k=0;k<9;k++)dot(g,u+R()*64-32,v+R()*22-11,1+R()*3,.55+R(),R()<.5?'#fff19c61':'#2e542e4d',R()-.5)
  if(j%3===1)for(let t=0;t<7;t++)grass(g,u+R()*50-25,v+R()*18-9,R)
 }
 return patches[i]=b
}
function* meadow(g,X,Y){
 if(window.PaintedGround?.ready()){yield* PaintedGround.meadow(g,X,Y);return}
 g.fillStyle='#66823578';g.fillRect(X,Y,512,512)
 for(let i=X/128-2;i<X/128+6;i++){if(i%2===0)yield;for(let j=Y/128-2;j<Y/128+6;j++){
  const R=seed(i,j),x=i*128+R()*128,y=j*128+R()*128
  if(x<X-224||x>X+736||y<Y-224||y>Y+736)continue
  const warm=Math.sin(x/137+y/138)+Math.cos(y/101)>.1
  glow(g,x,y,126+R()*94,70+R()*55,warm?'#f6c94998':'#2d692d95',R()-.5)
  g.drawImage(patch(Math.floor(R()*4)),x-160,y-119)
 }}
}
// Each sample has its own seed. Clipping a long segment to the tile cannot
// shift the sequence at the next tile or depend on the direction of travel.
function* paths(X,Y,w,fn){
 let n=0
 for(let i=0;i<w.bankRoutes.length;i++){
  const q=w.bankRoutes[i],p=q.pts
  for(let k=1;k<p.length;k++){
   const a=p[k-1],b=p[k],dx=b.x-a.x,dy=b.y-a.y
   if(Math.max(a.x,b.x)<X-92||Math.min(a.x,b.x)>X+604||Math.max(a.y,b.y)<Y-92||Math.min(a.y,b.y)>Y+604)continue
   const L=Math.hypot(dx,dy),cnt=Math.ceil(L/4)
   for(let h=0;h<cnt;h++){
    const x=a.x+dx*h/cnt,y=a.y+dy*h/cnt
    if(x<X-92||x>X+604||y<Y-92||y>Y+604)continue
    fn(x,y,-dy/L,dx/L,q.spur?21:33,seed(k*7151+h,i+80));if(++n%25===0)yield
   }
  }
 }
}
function* trails(g,X,Y,w,path,spurs=w.spurs){
 if(window.PaintedGround?.ready()){yield* PaintedGround.trails(g,X,Y,w);return}
 g.save();g.lineCap='round';g.lineJoin='round'
 for(const [k,c] of [[44,'#60532616'],[31,'#5e4f241b'],[19,'#795a3030'],[11,'#7453335c'],[6,'#ce985e8c'],[0,'#ddb477'],[-8,'#ebc990'],[-17,'#f4d798']]){
  g.strokeStyle=c
  for(let q of spurs){g.lineWidth=42+k;g.stroke(q.path)}
  g.lineWidth=66+k;g.stroke(path)
 }
 yield
 const near=[]
 for(const [l,h] of [[w.mainLine||[],29],...w.spurs.map(s=>[s.pts,17])])for(let i=1;i<l.length;i++){
  const a=l[i-1],b=l[i];if(Math.max(a.x,b.x)>X-130&&Math.min(a.x,b.x)<X+642&&Math.max(a.y,b.y)>Y-130&&Math.min(a.y,b.y)<Y+642)near.push([a,b.x-a.x,b.y-a.y,h])
 }
 const inRoad=(x,y)=>near.some(([a,p,q,h])=>{const t=Math.max(0,Math.min(1,((x-a.x)*p+(y-a.y)*q)/(p*p+q*q||1)));return Math.hypot(a.x+p*t-x,a.y+q*t-y)<h})
 yield* paths(X,Y,w,(x,y,dx,dy,r,R)=>{
  for(let dir of [-1,1]){
   const p=dir*(r+3+4*Math.sin(x/24+y/35)+2*Math.sin(y/8-x/7)),u=x+dx*p,v=y+dy*p
   if(inRoad(x+dx*dir*(r+3),y+dy*dir*(r+3)))continue   // the mouth of another road: no edge across it
   glow(g,u,v,10+R()*11,7+R()*10,R()>.45?'#dcab61a5':'#a77b4699')
   for(let k=0;k<5;k++){
    let z=dir*(R()*22-10),xx=u+dx*z,yy=v+dy*z
    dot(g,xx,yy,1+R()*4,.6+R(),R()<.5?'#69422442':'#fff5c77d',R()-.5)
   }
   const h=dir*(5+R()*9)
   if(R()<.48)grass(g,u+dx*h,v+dy*h,R)
   if(R()<.058)sprite(g,R()<.7?'pebble':x>13300?'pinkflowers':'yellowflowers',u+dx*h,v+dy*h+4,5+R()*8)
  }
  for(let k=0;k<4;k++){
   let j=(R()-.5)*r*1.86
   dot(g,x+dx*j,y+dy*j,R()*3+.4,.35+R(),R()<.53?'#8d4a1a3f':'#fff9c878',R()-.5)
  }
 })
 g.restore()
}
return {setup,slope,meadow,trails,coverage,mask,glow}
})()

function firstMapFeatures(nodes,path,shrines){
 const P=([u,v])=>({x:u*edge/100,y:v*edge/100})
 const pts=firstMap.river.map(P),river=new Path2D()
 river.moveTo(pts[0].x,pts[0].y)
 for(let i=1;i<pts.length-1;i++){const m={x:(pts[i].x+pts[i+1].x)/2,y:(pts[i].y+pts[i+1].y)/2};river.quadraticCurveTo(pts[i].x,pts[i].y,m.x,m.y)}
 river.lineTo(pts.at(-1).x,pts.at(-1).y)
 const water=document.createElement('canvas').getContext('2d')
 const inWater=(x,y,w=firstMap.riverWidth)=>{water.lineWidth=w;return water.isPointInStroke(river,x,y)}
 const riverLine=SunkWater.riverLine(pts)
 // The bridge sits where the trail between camps 2 and 3 crosses the water.
 let bridge=null
 for(let i=0;i<nodes.length-1&&!bridge;i++){
  const a=nodes[i],b=nodes[i+1],hits=[]
  for(let k=0;k<=400;k++){const t=k/400;if(inWater(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))hits.push(t)}
  if(hits.length){
   const t0=hits[0],t1=hits.at(-1),len=Math.hypot(b.x-a.x,b.y-a.y),tm=(t0+t1)/2
   bridge={x:a.x+(b.x-a.x)*tm,y:a.y+(b.y-a.y)*tm,a:0,len:0,w:118}
   SunkWater.square(bridge,riverLine,SunkWater.RIVER.half) // straight across the water
   bridge.a-=Math.PI // points north, as the quest places expect
  }
 }
 const V=P(firstMap.village),F=P(firstMap.falls),S=P(firstMap.stone)
 const features=[] // The courtyard and stone are laid out in foothills.setup.
 // Painted set pieces, placed by role against the path (see the layout grid in mapBuild).
 // seg(n,t,o): point t units along the trail segment from camp n to camp n+1, o units to
 // its side. north(n) is the side of that segment that faces up the screen, because
 // painted fronts (gate, shrine, signs) face the viewer and so must stand above a path.
 const seg=(n,t,o)=>{const a=nodes[n],b=nodes[n+1],l=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/l,uy=(b.y-a.y)/l;return {x:a.x+ux*t-uy*o,y:a.y+uy*t+ux*o}}
 const north=n=>{const a=nodes[n],b=nodes[n+1];return (b.x-a.x)>0?1:-1}
 // allow: grid classes a roadside piece may stand on; pieces that land elsewhere are left out.
 const put=(o,kind,size,allow)=>features.push({x:o.x,y:o.y,kind,size,painted:true,allow})
 const clearings=[],reserved=[],courts=[]
 // Spurs: narrow sand paths that branch off the trail to the village, each shrine and the
 // gate. Stored as point lists so signs, flowers and fords can be placed along them.
 const spurs=[]
 const curve=(a,c,b)=>{const p=[];for(let k=0;k<=40;k++){const t=k/40,u=1-t;p.push({x:u*u*a.x+2*u*t*c.x+t*t*b.x,y:u*u*a.y+2*u*t*c.y+t*t*b.y})}return p}
 for(const t of shrines){const n=nodes[t.from];spurs.push({to:'shrine',pts:curve(n,{x:t.x,y:n.y},t)});clearings.push({x:t.x,y:t.y,r:170})}
 // Village: a sand clearing. MapMatch.tidy fences the front of its rim once every road is known; the well
 // corner sits inside the rim, away from the elder in the middle.
 let near=nodes[0],best=1e9
 for(const n of nodes){const d=Math.hypot(n.x-V.x,n.y-V.y);if(d<best){best=d;near=n}}
 // Approach from the west and finish inside the square, south of the well.
 const entry={x:V.x-480,y:V.y+58}
 const vpts=curve(near,{x:near.x,y:entry.y},entry)
 for(let dx=-460;dx<=-80;dx+=20)vpts.push({x:V.x+dx,y:entry.y})
 spurs.push({to:'village',pts:vpts})
 const door=vpts.find(p=>((p.x-V.x)/330)**2+((p.y-V.y)/225)**2<1)||V,doorA=Math.atan2((door.y-V.y)/225,(door.x-V.x)/330)
 clearings.push({x:door.x+110,y:door.y,r:90})
 // A side court west of camp 6. Leave the southern half open for practice.
 const camp=nodes[5],yard={x:camp.x-580,y:camp.y-80}
 const inYard=(x,y)=>({x:yard.x+x,y:yard.y+y})
 reserved.push({...yard,r:305})
 spurs.push({to:'yard',pts:curve(camp,inYard(308,67),inYard(206,66))})
 for(const [i,x] of [-144,-48,48,144].entries())put(inYard(x,-45),i%2?'dummy2':'dummy',60)
 put(inYard(-115,-132),'rack',59)
 put(inYard(100,-132),'table',46)
 for(const y of [-19,153])put(inYard(214,y),'lantern',54)
 // Subhuti's back door before camp 7: a wall runs across a yard above the trail with the
 // gate in its middle; a spur leads straight from the trail to the door.
 {const G=seg(6,0,north(6)*-420);G.x=Math.round(G.x);G.y=Math.round(G.y)
  // A square walled yard: the gate in the middle of the front wall, the lodge at the back.
  const {half,deep,wall,gate}=COURT,long=wall*400/159
  put({x:G.x,y:G.y+8},'snow_yardgate',gate)   // its posts stand in line with the walls, its step in front
  for(const side of [-1,1]){
   put({x:G.x+side*(half-long/2),y:G.y},'snow_yardwall',wall)
   put({x:G.x+side*(half-long/2),y:G.y-deep},'snow_yardwall',wall)
   for(let k=1;k<=4;k++)put({x:G.x+side*(half-13.5),y:G.y-1-deep+k*deep/4},'snow_yardside',126)
   put({x:G.x+side*122,y:G.y-128},'snow_stonelantern',50)
  }
  put({x:G.x,y:G.y-deep},'snow_yardwall',wall)
  put({x:G.x,y:G.y+LODGE.y},'snow_lodge',LODGE.size)
  const n=nodes[6];spurs.push({to:'gate',pts:curve(n,{x:G.x,y:(n.y+G.y)/2},{x:G.x,y:G.y+138})})
  clearings.push({x:G.x,y:G.y+153,r:70});reserved.push({x:G.x,y:G.y-40,r:270})}
 // Lanterns flank both ends of the bridge; each camp's approach gets a lantern pair.
 if(bridge){const ux=Math.cos(bridge.a),uy=Math.sin(bridge.a);for(const s of [-1,1]){const ex=bridge.x+ux*s*(bridge.len/2+34),ey=bridge.y+uy*s*(bridge.len/2+34);for(const o of [-1,1])put({x:ex-uy*o*122,y:ey+ux*o*122},'lantern',54,['verge']);clearings.push({x:ex+ux*s*90,y:ey+uy*s*90,r:90})}}
 for(let n=1;n<nodes.length;n++){const a=nodes[n-1],b=nodes[n],l=Math.hypot(b.x-a.x,b.y-a.y);if(l<700)continue;for(const o of [-1,1])put(seg(n-1,l-300,o*122),'lantern',50,['verge'])}
 // (Signposts for the spurs are placed once every spur is known; see below.)

 // The small bell shrine stands above the trail at the edge of camp 3's clearing (drawn in prayer-shrines.js).
 const altar=seg(2,0,north(2)*-365)
 reserved.push({...altar,r:100})
 for(const l of PrayerShrines.bellLamps(altar))put(l,'lantern',45)
 for(const n of nodes)clearings.push({x:n.x,y:n.y,r:250})
 // Central Water Curtain Falls approach from Camp 4. It passes north of the hall beside the main road.
 spurs.push({to:'falls',pts:curve(nodes[3],{x:(nodes[3].x+F.x)/2-200,y:nodes[3].y-790},{x:F.x+68,y:F.y+175})})
 // West side path linking Camp 5 straight up to the central Water Curtain Falls basin.
 spurs.push({to:'fallsWest',pts:curve(nodes[4],{x:(nodes[4].x+F.x)/2,y:F.y+210},{x:F.x-42,y:F.y+175})})
 {const t=shrines[0];spurs.push({to:'stone',pts:curve(t,{x:S.x,y:t.y},{x:S.x+0,y:S.y+180})})}
 {const nb=P(firstMap.river[5]),n=nodes[4];spurs.push({to:'net',pts:curve(n,{x:nb.x+60,y:n.y},{x:nb.x+60,y:nb.y+firstMap.riverWidth/2+80})})}
 // Eastern shortcut ford: links Monkey Village straight north across the river toward Camp 4 & the central Falls.
 spurs.push({to:'shortcut',pts:curve({x:V.x+144,y:V.y+38},{x:V.x-120,y:edge*.56},{x:F.x+145,y:F.y+210})})
 // Western Bamboo-Grove Wooden Footbridge spanning the Jade River on the west side (matching the map).
 const wbC=P([18,62.8])
 const westBridge=SunkWater.square({x:wbC.x,y:wbC.y,w:92,wood:true},riverLine,SunkWater.RIVER.half,40)
 wbC.x=westBridge.x;wbC.y=westBridge.y
 spurs.push({to:'bambooBridge',pts:curve(nodes[5],{x:wbC.x+140,y:nodes[5].y+260},{x:wbC.x,y:wbC.y+160})})
 // Map-matched Landmarks: towns, pavilions, temples & cliffside shrines placed logically across Flower-Fruit Mountain.
 const mapSites=[
  // (L4 Blossom Pavilion & Pond is now hand-crafted by PeachValley at 0.73, 0.80)
  // 2. Riverside Stone-Step Hamlet (west of the main Stone Arch Bridge)
  {id:'riverHamlet',pos:P([35,61]),from:nodes[2],hall:148,trees:['env_willow','env_peach'],snow:false,label:'Riverside Hamlet'},
  // 3. Eastern Cliffside Temple (high blossoms & cliffs east of Camp 4)
  {id:'eastTemple',pos:P([81,40]),from:nodes[3],hall:172,trees:['env_peach','env_bamboogrove'],snow:false,label:'Eastern Cliff Temple'},
  // 4. Subhuti's Cliffside Hermitage (red-roofed shrine flanking Camp 7)
  {id:'westShrine',pos:P([25,36]),from:nodes[6],hall:146,trees:['snow_redpine','snow_cypress'],snow:true,label:'Pine Hermitage'},
  // 5. Western Ridge Pagoda (upper-west pine cliff overlooking Bamboo Gorge)
  {id:'ridgePagoda',pos:P([14,26]),from:nodes[6],hall:152,trees:['snow_redpine','snow_dwarfpine'],snow:true,label:'West Ridge Pagoda'},
  // 6. Northern Snow-Capped Summit Temple (below northern diamond shrine, above Camp 8)
  {id:'snowTemple',pos:P([36,17]),from:nodes[7],hall:168,trees:['snow_dwarfpine','snow_redpine'],snow:true,label:'Snow Summit Shrine'}
 ]
 for(const ms of mapSites){
  const c0=ms.pos
  courts.push({...c0,snow:ms.snow})
  reserved.push({x:c0.x,y:c0.y,r:275})
  clearings.push({x:c0.x,y:c0.y+95,r:120})
  spurs.push({to:ms.id,pts:curve(ms.from,{x:(ms.from.x+c0.x)/2,y:c0.y+240},{x:c0.x,y:c0.y+112})})
  features.push({x:c0.x,y:c0.y-52,kind:ms.snow?'snow_hall':6,size:ms.hall})
  put({x:c0.x-158,y:c0.y-12},ms.trees[0],106)
  put({x:c0.x+158,y:c0.y-12},ms.trees[1],102)
  put({x:c0.x-132,y:c0.y+46},ms.snow?'snow_graniterock':'env_mossboulder',44)
  put({x:c0.x+132,y:c0.y+46},ms.snow?'snow_stele':'env_stele',50)
  for(const dx of [-88,88])put({x:c0.x+dx,y:c0.y+66},ms.snow?'snow_stonelantern':'lantern',56)
 }
 // Central Falls Outlet Stream: visually links the central Water Curtain plunge pool south into the Jade River.
 const outletPts=[{x:F.x,y:F.y+82},{x:F.x+24,y:(F.y+P([52,58]).y)/2},{x:P([52,58.5]).x,y:P([52,58.5]).y}]
 const outlet=new Path2D()
 outlet.moveTo(outletPts[0].x,outletPts[0].y)
 outlet.quadraticCurveTo(outletPts[1].x,outletPts[1].y,outletPts[2].x,outletPts[2].y)
 // Carved mountain staircases marking elevation climbs between the 6 biomes.
 const stairs=[
  [0,.55,190],[2,.55,180],[5,.50,200],[6,.55,200],[7,.50,190]
 ].map(([idx,frac,len])=>{
  const a=nodes[idx],b=nodes[idx+1],aRad=Math.atan2(b.y-a.y,b.x-a.x)
  return {x:a.x+(b.x-a.x)*frac,y:a.y+(b.y-a.y)*frac,a:aRad,len,w:88}
 })
 // One hall per destination. Each approach ends in the open half of a court.
 for(const [index,distance,tree,side] of [[0,1760,'peach',-1],[3,1950,'bamboo',1],[6,2420,'pine',-1],[8,2850,'cherry',1]]){
  const junction=seg(index,distance,0),center={x:junction.x,y:junction.y-595}
  const at=(x,y)=>({x:center.x+x,y:center.y+y})
  // The last two halls stand in the snow, so they get snowy trees and stones.
  const cold=index>5
  courts.push({...center,snow:cold})
  reserved.push({...center,r:282})
  spurs.push({to:'court',pts:curve(junction,at(50*side,340),at(0,112))})
  features.push({...at(0,-49),kind:cold?'snow_temple':['home_farm','home_inn',6,'home_lodge'][[0,1,3,6].indexOf(index)]||'home_lodge',size:154})
  put(at(side*159,-12),cold?'snow_redpine':tree,98)
  put(at(-side*153,4),cold?'snow_graniterock':'fernrock',43)
  put(at(side*142,46),cold?'snow_juniper':side>0?'pinkflowers':'yellowflowers',31)
  for(const dx of [-88,88])put(at(dx,63),cold?'snow_stonelantern':'lantern',54)
 }
 const toPath=pts=>{const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q.x,q.y):p.moveTo(q.x,q.y));return p}
 for(const sp of spurs)sp.path=toPath(sp.pts)
 // Search both sides of the junction for a free verge.
 for(const sp of spurs){
  const alts=[]
  for(const i of sp.pts.keys()){
   const p=sp.pts[i],d=Math.hypot(p.x-sp.pts[0].x,p.y-sp.pts[0].y);if(d<270||d>700)continue
   const q=sp.pts[i+1]||p,dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1;let nx=-dy/l,ny=dx/l;if(ny>0){nx=-nx;ny=-ny}
   for(const o of [125,150])alts.push({x:p.x+nx*o,y:p.y+ny*o},{x:p.x-nx*o,y:p.y-ny*o})
  }
  if(alts.length)features.push({...alts[0],kind:'signpost',size:48,painted:true,allow:['verge'],alts})
 }
 for(const t of shrines){
  if(t===shrines[0])continue // red lamps are part of Flower-Fruit Hill
  // One on each side of the building.
  for(const [dx,dy] of PrayerShrines.lamps(shrines.indexOf(t)))features.push({x:t.x+dx,y:t.y+dy,kind:'lantern',size:54})
 }
 const trail=spurs.find(sp=>sp.to==='village').path
 // Fords: where a spur crosses the stream, stepping stones run straight across it.
 // Long spur segments can skip the channel when sampled in quarters.
 // Locate each crossing once and share it with the trail wildlife.
 const fords=[]
 for(const sp of spurs){
  for(let i=1;i<sp.pts.length&&!sp.crossing;i++){
   const a=sp.pts[i-1],b=sp.pts[i],count=Math.ceil(dist(a,b)/16)
   for(let j=0;j<count;j++){
    const x=a.x+(b.x-a.x)*j/count,y=a.y+(b.y-a.y)*j/count
    if(inWater(x,y,24)){sp.crossing={x,y};fords.push(sp);break}
   }
  }
 }
 // Each secret opens only after its puzzle is solved. Progress is kept in collected ids:
 // 45 lanterns solved, 40-44 lost peaches returned, 46 stone pattern solved.
 const secrets=[
  {...firstMap.secrets[0],x:F.x,y:F.y-40,r:60,need:[45],hint:'The falls will not part. Read the tablet.'},
  {...firstMap.secrets[1],x:V.x,y:V.y-115,r:60,need:[40,41,42,43,44],hint:'Locked. Find the 5 lost golden peaches.'},
  {...firstMap.secrets[2],x:S.x,y:S.y,r:95,need:[46],hint:'Step on the marks in the order they shine.'}
 ]
 const lanterns=[['☀',-140,70],['☾',140,70],['★',0,180]].map(([mark,dx,dy],i)=>({i,mark,x:F.x+dx,y:F.y+dy}))
 const tablet={x:F.x-300,y:F.y+190,text:'Tablet: sun rises, moon follows, stars last.'}
 const lost=[[-700,320],[660,-360],[420,560],[-582,-400],[900,160]].map(([dx,dy],i)=>({id:40+i,x:V.x+dx,y:V.y+dy}))
 const marks=[0,1,2,3].map(i=>({i,x:S.x+Math.cos(i*Math.PI/2+.4)*150,y:S.y+Math.sin(i*Math.PI/2+.4)*110+50}))
 const npcs=[{who:'elder',x:V.x,y:V.y+40}]
 if(bridge){const sx=-Math.sin(bridge.a),sy=Math.cos(bridge.a),ex=bridge.x+Math.cos(bridge.a)*(bridge.len/2+70),ey=bridge.y+Math.sin(bridge.a)*(bridge.len/2+70);npcs.push({who:'fisher',x:ex+sx*90,y:ey+sy*90})}
 const bend=P(firstMap.river[5]),net={x:bend.x+60,y:bend.y+firstMap.riverWidth/2+110}
 const raftKeep=bridge?[
  ...[[-165,106,85],[-340,112,75],[240,112,75]].map(([dx,dy,r])=>({x:bridge.x+dx,y:SunkWater.nearest(riverLine,bridge.x+dx,bridge.y).y+dy,r})),
  {x:bridge.x-290,y:bridge.y+390,r:80}
 ]:[]
 const keep=[...npcs.map(o=>({...o,r:100})),{...net,r:110},...lanterns.map(o=>({...o,r:110})),{...tablet,r:110},...lost.map(o=>({...o,r:90})),{x:S.x,y:S.y+40,r:330},...raftKeep]
 const terraceProps=[]
 const addBiomeProp=(x,y,kind,size,flip=false)=>{
  if(x<160||y<160||x>edge-160||y>edge-160)return
  if(inWater(x,y,firstMap.riverWidth+90))return
  if(clearings.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+45))return
  if(keep.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+55))return
  if(reserved.some(o=>Math.hypot(o.x-x,o.y-y)<o.r*.65))return
  if(Math.hypot(x-V.x,y-V.y)<390)return
  if(Math.hypot(x-F.x,y-F.y)<360)return
  if(Math.hypot(x-S.x,y-S.y)<340)return
  terraceProps.push({x,y,kind,size,flip})
 }
 // Southern Foothills & Peach Blossom Valley: terraced stone retaining walls, wisteria boulders & flowering peach/cherry trees.
 for(let i=0;i<3;i++){
  const p=seg(0,520+i*620,(i%2?-1:1)*235)
  addBiomeProp(p.x,p.y,'rock_trio',58,i%2===1)
  addBiomeProp(p.x-74,p.y+26,i%2?'env_cherry':'env_peach',104,i%2===0)
  addBiomeProp(p.x+68,p.y+22,i%2?'env_wisteriarock':'env_jujube',48)
 }
 for(let i=0;i<2;i++){
  const p=seg(1,480+i*580,(i%2?-1:1)*225)
  addBiomeProp(p.x,p.y,'env_peach',106,i%2===1)
  addBiomeProp(p.x+64,p.y+26,'env_petals',34)
 }
 // Jade River Basin: weeping river willows, moss-covered river boulders & reed clumps.
 for(let i=0;i<3;i++){
  const p=seg(2,420+i*540,(i%2?-1:1)*225)
  addBiomeProp(p.x,p.y,'env_willow',112,i%2===1)
  addBiomeProp(p.x+58,p.y+24,'env_mossboulder',48)
  addBiomeProp(p.x-54,p.y+28,'env_reeds',38)
 }
 // Bamboo Gorge: moso bamboo groves, gorge rock cliff edges & bamboo fences.
 for(let i=0;i<4;i++){
  const p=seg(3,360+i*460,(i%2?-1:1)*215)
  addBiomeProp(p.x,p.y,'env_bamboogrove',116,i%2===1)
  addBiomeProp(p.x-58,p.y+20,i%2?'env_cliffedge':'env_wisteriarock',58)
  addBiomeProp(p.x+52,p.y+26,'env_shoots',38)
 }
 // Pine Terrace: snow-dusted red pines, cypresses, stone lanterns & lingzhi brackets.
 for(let i=0;i<4;i++){
  const p=seg(5,360+i*460,(i%2?-1:1)*225)
  addBiomeProp(p.x,p.y,'snow_redpine',116,i%2===1)
  addBiomeProp(p.x+60,p.y+16,i%2?'snow_stonelantern':'snow_cypress',i%2?66:94)
  addBiomeProp(p.x-48,p.y+26,'env_lingzhi',36)
 }
 // Northern Ravine & Granite Summit: snow-capped dwarf pines, snowy granite outcrops, steles & barricades.
 for(let i=0;i<4;i++){
  const segIdx=i<2?7:8
  const p=seg(segIdx,380+i*420,(i%2?-1:1)*220)
  addBiomeProp(p.x,p.y,'snow_dwarfpine',98,i%2===1)
  addBiomeProp(p.x-58,p.y+22,i%2?'snow_stele':'snow_graniterock',58)
  addBiomeProp(p.x+56,p.y+24,i%2?'snow_barricade':'snow_juniper',44)
 }
 features.push(...terraceProps)
 const outletLine=[];for(let k=0;k<=80;k++){const t=k/80,s=1-t,[a,b,c]=outletPts;outletLine.push({x:s*s*a.x+2*s*t*b.x+t*t*c.x,y:s*s*a.y+2*s*t*b.y+t*t*c.y})}
 return {dock:null,courts,yard,stairs,river,outlet,riverLine,outletLine:SunkWater.even(outletLine),pts,inWater,bridge,westBridge,mapSites,village:V,falls:F,stone:S,bells:altar,features,trail,spurs,fords,clearings,reserved,secrets,lanterns,tablet,lost,marks,order:[2,0,3,1],keep,npcs,net}
}
// First-map ground in the style of Hayden's reference paintings: pale sage grass with
// soft blotches, leaf flecks, tufts, petals and small flowers; a sandy trail with a
// worn dirt rim and stepping stones. Everything is seeded by tile so tiles match up.
function drawAnimalTracks(g,x,y,ang,count,col,hi,split=true){
 g.save();g.translate(x,y);g.rotate(ang)
 for(let i=0;i<count;i++){
  const tx=i*16,ty=(i%2?-4.5:4.5)+Math.sin(i*1.7)*1.5
  if(hi){g.fillStyle=hi;g.beginPath();g.ellipse(tx-.8,ty-.8,3.6,2.1,0,0,7);g.fill()}
  g.fillStyle=col
  if(split){
   g.beginPath();g.ellipse(tx,ty-1,3,1.1,.14,0,7);g.fill()
   g.beginPath();g.ellipse(tx,ty+1,3,1.1,-.14,0,7);g.fill()
  }else{
   g.beginPath();g.ellipse(tx,ty,2.4,1.5,0,0,7);g.fill()
  }
 }
 g.restore()
}
// The new paintings already hold their own pebbles, tufts and drifts.
const paintedGround=p=>!!(p==='pebble'?texArt.meadow:p==='snowstone'?texArt.drift:p==='stone'?texArt.terrace:null)?.naturalWidth
function paintGround(g,X,Y,noise,biomeOf,cellAt){
 let k=11
 const R=()=>noise(X,Y,k++)
 if(texArt.grass.naturalWidth){
  // 1. World-grid sunlit hilltops, shaded hollows & dynamic elevation sub-zone patches (seamless across tiles).
  for(let a=Math.floor(X/256)*256-256;a<X+768;a+=256)for(let b=Math.floor(Y/256)*256-256;b<Y+768;b+=256){
   const x=a+noise(a,b,21)*256,y=b+noise(a,b,22)*256,r=82+noise(a,b,23)*135
   const hi=noise(a,b,24)<.48,v=noise(a,b,27),ang=noise(a,b,26)*3,ry=r*(.48+noise(a,b,25)*.28)
   const bm=biomeOf?biomeOf(x,y):null,alt=Math.max(0,Math.min(1,1-y/edge))
   // Directional hillock light/shade so terrain undulates.
   const grad=g.createRadialGradient(x-r*.18,y-r*.16,r*.08,x,y,r)
   if(hi){grad.addColorStop(0,'rgba(255,248,220,0.16)');grad.addColorStop(1,'rgba(255,248,220,0)')}
   else{grad.addColorStop(0,'rgba(28,42,38,0.16)');grad.addColorStop(1,'rgba(28,42,38,0)')}
   g.fillStyle=grad;g.beginPath();g.ellipse(x,y,r,ry,ang,0,7);g.fill()
   if(!bm)continue
   // Dynamic sub-zone terrain patches based on biome + elevation + position.
   const cell=cellAt?cellAt(x,y):'open'
   if(cell==='path'||cell==='water'||cell==='set')continue
   if(bm.path==='dirt'){
    // Warm cinnamon loam & packed clay patches.
    const sg=g.createRadialGradient(x,y,r*.1,x,y,r*.75)
    sg.addColorStop(0,v<.5?'rgba(176,132,82,0.22)':'rgba(196,158,104,0.18)');sg.addColorStop(1,'rgba(176,132,82,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.75,ry*.7,ang,0,7);g.fill()
   }else if(bm.path==='blossom'){
    // Soft rose petal mulch beds.
    const sg=g.createRadialGradient(x,y,r*.1,x,y,r*.7)
    sg.addColorStop(0,'rgba(232,162,184,0.24)');sg.addColorStop(1,'rgba(232,162,184,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.7,ry*.65,ang,0,7);g.fill()
   }else if(bm.path==='pebble'){
    // Damp riparian silt & mossy flats.
    const sg=g.createRadialGradient(x,y,r*.1,x,y,r*.72)
    sg.addColorStop(0,v<.5?'rgba(74,104,76,0.22)':'rgba(104,116,96,0.20)');sg.addColorStop(1,'rgba(74,104,76,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.72,ry*.66,ang,0,7);g.fill()
   }else if(bm.path==='moss'){
    // Bamboo leaf humus & shaded gorge hollows.
    const sg=g.createRadialGradient(x,y,r*.1,x,y,r*.74)
    sg.addColorStop(0,v<.55?'rgba(116,96,58,0.22)':'rgba(46,78,52,0.22)');sg.addColorStop(1,'rgba(46,78,52,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.74,ry*.68,ang,0,7);g.fill()
   }else if(bm.path==='stone'&&!paintedGround('stone')){
    // Pine needle beds & patchy high-elevation frost glaze.
    const frost=alt>.64&&v>.55
    const sg=g.createRadialGradient(x,y,r*.1,x,y,r*.72)
    sg.addColorStop(0,frost?'rgba(220,238,248,0.34)':'rgba(138,94,58,0.22)');sg.addColorStop(1,'rgba(138,94,58,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.72,ry*.65,ang,0,7);g.fill()
   }else if(bm.path==='snowstone'&&!paintedGround('snowstone')){
    // Luminous fresh alpine powder drifts, soft blue powder hollows, and occasional glaze-ice pools.
    if(v>.84){
     // Frozen glaze-ice pool rimmed with fresh powder snow.
     const pr=18+noise(a,b,28)*22,pry=pr*(.52+noise(a,b,29)*.22)
     g.fillStyle='rgba(250,253,255,0.78)';g.beginPath();g.ellipse(x,y,pr+5,pry+4,ang,0,7);g.fill()
     const ig=g.createRadialGradient(x-pr*.25,y-pry*.25,2,x,y,pr)
     ig.addColorStop(0,'rgba(222,242,252,0.75)');ig.addColorStop(.7,'rgba(166,200,222,0.58)');ig.addColorStop(1,'rgba(138,176,202,0.48)')
     g.fillStyle=ig;g.beginPath();g.ellipse(x,y,pr,pry,ang,0,7);g.fill()
     g.strokeStyle='rgba(255,255,255,0.72)';g.lineWidth=1
     g.beginPath();g.moveTo(x-pr*.48,y-pry*.1);g.lineTo(x+pr*.1,y+pry*.2);g.lineTo(x+pr*.42,y-pry*.14);g.stroke()
    }else if(v<.58){
     // Thick fresh alpine powder pillow.
     const sg=g.createRadialGradient(x-r*.16,y-r*.16,r*.08,x,y,r*.82)
     sg.addColorStop(0,'rgba(255,255,255,0.62)');sg.addColorStop(.65,'rgba(240,248,255,0.34)');sg.addColorStop(1,'rgba(240,248,255,0)')
     g.fillStyle=sg;g.beginPath();g.ellipse(x,y,r*.82,ry*.74,ang,0,7);g.fill()
    }
   }
  }
  // 2. Painterly biome-specific ground details & wild animal tracks (baked per tile).
  g.lineCap='round'
  for(let i=0;i<84;i++){
   const x=X+R()*512,y=Y+R()*512,t=R(),u=R(),v=R()
   const b=biomeOf?biomeOf(x,y):null
   const p=b?.path||'dirt'
   const cell=cellAt?cellAt(x,y):'open'
   if(cell==='water')continue
   if(paintedGround(p)&&(p!=='snowstone'||t<=.91))continue   // only the animal tracks are left to add in the snow
   const snowB0=firstMap.biomes[5]
   const inDeepSnow=p==='snowstone'&&Math.hypot((x/edge*100-snowB0.u)/snowB0.rx,(y/edge*100-snowB0.v)/snowB0.ry)<.84
   if(inDeepSnow){
    if(t<.64){
     // Soft fresh alpine powder ripples (pale ice-blue underside, bright white sunlit crest).
     const w=15+u*24,h=3.5+v*4.8,ang=-.16+(t-.5)*.22
     g.fillStyle='rgba(164,192,216,0.28)';g.beginPath();g.ellipse(x+2,y+2.8,w,h,ang,0,7);g.fill()
     g.fillStyle='rgba(255,255,255,0.66)';g.beginPath();g.ellipse(x-1,y,w*.92,h*.78,ang,0,7);g.fill()
    }else if(t<.84){
     // Occasional small snow-capped pebble peeking through deep powder.
     const rw=3.2+u*4.5,rh=2+v*2.8,ang=v*3
     g.fillStyle='rgba(130,152,172,0.34)';g.beginPath();g.ellipse(x+1,y+1.5,rw,rh,ang,0,7);g.fill()
     g.fillStyle='rgba(162,176,188,0.48)';g.beginPath();g.ellipse(x,y,rw,rh,ang,0,7);g.fill()
     g.fillStyle='rgba(252,254,255,0.88)';g.beginPath();g.ellipse(x-.6,y-rh*.35,rw*.75,rh*.55,ang,0,7);g.fill()
    }else if(t>.91&&cell!=='path'){
     // Sika deer / wild animal tracks winding across fresh powder.
     drawAnimalTracks(g,x,y,u*6,4,'rgba(132,162,188,0.42)','rgba(255,255,255,0.62)',true)
    }
   }else if(p==='stone'){
    if(t<.48){
     // Fallen reddish-brown Chinese red-pine needles.
     const ang=u*3.14,len=4+v*5
     g.strokeStyle=v<.55?'rgba(136,88,52,0.52)':'rgba(98,68,42,0.46)';g.lineWidth=1.1
     g.beginPath();g.moveTo(x-Math.cos(ang)*len,y-Math.sin(ang)*len);g.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);g.stroke()
    }else if(t<.82){
     // Weathered chiseled granite paver peeking through needles.
     const w=8+u*10,h=5+v*6,ang=(v-.5)*.5
     g.fillStyle='rgba(62,70,74,0.34)';g.beginPath();g.roundRect(x-w/2+1,y-h/2+1.5,w,h,2);g.fill()
     g.fillStyle='rgba(164,170,166,0.52)';g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,2);g.fill()
     g.fillStyle='rgba(232,240,242,0.34)';g.fillRect(x-w/2+1,y-h/2+1,w*.45,2)
    }else{
     // Patchy thin frost / glaze sliver.
     g.fillStyle='rgba(222,240,250,0.42)';g.beginPath();g.ellipse(x,y,6+u*9,3+v*4,u*4,0,7);g.fill()
    }
   }else if(p==='moss'){
    if(t<.52){
     // Fallen dry & damp bamboo leaves (humus carpet).
     const ang=u*3.14,len=4+v*4.5
     g.fillStyle=v<.5?'rgba(142,126,74,0.48)':'rgba(88,108,64,0.46)'
     g.beginPath();g.ellipse(x,y,len,1.5,ang,0,7);g.fill()
    }else if(t<.84){
     // Mossy shale slab / damp rock seam.
     const w=6+u*9,h=3+v*4.5
     g.fillStyle='rgba(52,66,54,0.38)';g.beginPath();g.ellipse(x+1,y+1.4,w,h,v*3,0,7);g.fill()
     g.fillStyle='rgba(92,124,78,0.46)';g.beginPath();g.ellipse(x,y,w*.85,h*.8,v*3,0,7);g.fill()
    }else if(cell!=='path'){
     // Sprouting twisted bamboo root line.
     g.strokeStyle='rgba(104,88,58,0.48)';g.lineWidth=2.2
     g.beginPath();g.moveTo(x-12,y+2);g.quadraticCurveTo(x,y-4+v*8,x+13,y+1);g.stroke()
     g.strokeStyle='rgba(162,146,104,0.36)';g.lineWidth=1
     g.beginPath();g.moveTo(x-11,y+1);g.quadraticCurveTo(x,y-5+v*8,x+12,y);g.stroke()
    }
   }else if(p==='pebble'){
    if(t<.56){
     // Smooth rounded river pebbles with wet sheen highlight.
     const r=2.5+u*4.2
     g.fillStyle='rgba(46,58,52,0.36)';g.beginPath();g.ellipse(x+1.2,y+1.4,r,r*.65,v*3,0,7);g.fill()
     g.fillStyle=v<.5?'rgba(136,144,136,0.58)':'rgba(170,174,162,0.56)';g.beginPath();g.ellipse(x,y,r,r*.65,v*3,0,7);g.fill()
     g.fillStyle='rgba(235,248,246,0.56)';g.beginPath();g.ellipse(x-r*.25,y-r*.2,r*.4,r*.2,v*3,0,7);g.fill()
    }else if(t<.88){
     // Damp moss tuft.
     g.fillStyle='rgba(58,108,74,0.36)';g.beginPath();g.ellipse(x,y,5+u*8,2.8+v*4,v*5,0,7);g.fill()
    }else if(cell!=='path'){
     // Tiny waterbird / river crab tracks on damp bank silt.
     drawAnimalTracks(g,x,y,u*6,4,'rgba(68,78,66,0.38)',null,false)
    }
   }else if(p==='blossom'){
    if(t<.62){
     // Clustered fallen peach blossom petals (pink & cream).
     g.fillStyle=v<.68?'rgba(246,178,198,0.68)':'rgba(255,240,245,0.74)'
     g.beginPath();g.ellipse(x,y,2.8+u*2.4,1.5+v*1.2,u*6,0,7);g.fill()
    }else if(t<.86){
     // Small mossy terraced fieldstone.
     const r=3+u*4
     g.fillStyle='rgba(76,72,62,0.32)';g.beginPath();g.ellipse(x+1,y+1.3,r,r*.62,0,0,7);g.fill()
     g.fillStyle='rgba(164,158,142,0.52)';g.beginPath();g.ellipse(x,y,r,r*.62,0,0,7);g.fill()
    }else{
     // Dropped gnarled peach twig.
     g.strokeStyle='rgba(116,84,62,0.44)';g.lineWidth=1.4
     g.beginPath();g.moveTo(x-6,y+2);g.lineTo(x+1,y-1);g.lineTo(x+7,y+1);g.stroke()
    }
   }else{
    // Southern Foothills: sunlit grass tufts, dry clay hairline cracks, jujube berries & lowland deer tracks.
    if(t<.46){
     const s=4+u*5
     g.strokeStyle='rgba(92,110,60,0.42)';g.lineWidth=1.3;g.beginPath()
     for(let j=-1;j<=1;j++){g.moveTo(x+j*2.2,y);g.quadraticCurveTo(x+j*3,y-s*.6,x+j*4.2,y-s)}
     g.stroke()
     g.strokeStyle='rgba(228,236,180,0.36)';g.lineWidth=.8;g.beginPath()
     g.moveTo(x,y);g.quadraticCurveTo(x+1,y-s*.6,x+2,y-s*.9);g.stroke()
    }else if(t<.74){
     // Subtle dry cinnamon earth crack.
     g.strokeStyle='rgba(118,88,54,0.32)';g.lineWidth=.9
     g.beginPath();g.moveTo(x-6,y-1);g.lineTo(x,y+1.5);g.lineTo(x+5,y-2);g.stroke()
    }else if(t<.92){
     // Small pebble or fallen red jujube berry.
     if(v<.35){g.fillStyle='rgba(176,62,52,0.58)';g.beginPath();g.arc(x,y,1.8,0,7);g.fill()}
     else{
      const r=2+u*3
      g.fillStyle='rgba(58,62,48,0.32)';g.beginPath();g.ellipse(x+1.2,y+1.3,r,r*.6,0,0,7);g.fill()
      g.fillStyle='rgba(178,172,154,0.54)';g.beginPath();g.ellipse(x,y,r,r*.6,0,0,7);g.fill()
     }
    }else if(cell!=='path'){
     // Lowland sika deer tracks in loose cinnamon earth.
     drawAnimalTracks(g,x,y,u*6,3,'rgba(116,86,54,0.36)',null,true)
    }
   }
  }
  return
 }
 for(let i=0;i<26;i++){
  const x=X-60+R()*632,y=Y-60+R()*632,r=40+R()*110
  g.fillStyle=R()<.5?'#9aab7a38':'#cad4a83a'
  g.beginPath();g.ellipse(x,y,r,r*(.45+R()*.3),R()*3,0,7);g.fill()
 }
 for(let i=0;i<420;i++){
  const x=X+R()*512,y=Y+R()*512,t=R()
  g.fillStyle=t<.4?'#a3b282aa':t<.8?'#c5cfa2aa':'#d9dfbf99'
  g.beginPath();g.ellipse(x,y,2+R()*5,1+R()*2,R()*3,0,7);g.fill()
 }
 g.lineCap='round'
 for(let i=0;i<46;i++){
  const x=X+R()*512,y=Y+R()*512,s=5+R()*6
  for(const [col,w] of [['#7f985a',1.6],['#a9c27c',1]]){
   g.strokeStyle=col;g.lineWidth=w;g.beginPath()
   for(let j=-2;j<=2;j++){g.moveTo(x+j*1.6,y);g.quadraticCurveTo(x+j*2.4,y-s*.6,x+j*3.4+(R()-.5)*2,y-s)}
   g.stroke()
  }
 }
 for(let i=0;i<22;i++){
  const x=X+R()*512,y=Y+R()*512
  g.fillStyle=R()<.7?'#f3b9c8':'#f8d6de';g.beginPath();g.ellipse(x,y,2.6,1.4,R()*3,0,7);g.fill()
 }
 for(let i=0;i<4;i++){
  const x=X+R()*512,y=Y+R()*512
  g.fillStyle='#6f8f4c';g.beginPath();g.ellipse(x,y,12,6,0,0,7);g.fill()
  g.fillStyle='#8fae62';g.beginPath();g.ellipse(x-2,y-2,9,4,0,0,7);g.fill()
  for(let j=0;j<7;j++){g.fillStyle=R()<.6?'#f6d34a':'#fffaf0';g.beginPath();g.arc(x+(R()-.5)*20,y-2+(R()-.5)*8,1.8,0,7);g.fill()}
 }
 for(let i=0;i<9;i++){
  const x=X+R()*512,y=Y+R()*512,r=2+R()*4
  g.fillStyle='#7e807566';g.beginPath();g.ellipse(x+1,y+1,r,r*.6,0,0,7);g.fill()
  g.fillStyle='#a9aa9e';g.beginPath();g.ellipse(x,y,r,r*.6,0,0,7);g.fill()
  g.fillStyle='#d3d3c8';g.beginPath();g.ellipse(x-r*.3,y-r*.2,r*.4,r*.22,0,0,7);g.fill()
 }
}
function trailStyle(g,biome){
 const p=biome?.path||'dirt'
 const sand=tex(g,'sand',.52)||'#e6cd99'
 if(p==='blossom')return {lip:'#c4b27c38',outer:'#b4916688',inner:'#d7b78c',fill:sand,wash:'#f4c6ce24',accent:'blossom'}
 if(p==='pebble')return {lip:'#7e966c38',outer:'#8c7e5d88',inner:'#bba982',fill:sand,wash:'#6c8e7a28',accent:'pebble'}
 if(p==='moss')return {lip:'#4c6b4844',outer:'#63664e99',inner:'#8a8c6c',fill:sand,wash:'#4a644655',accent:'moss'}
 if(p==='stone')return {lip:'#9ab0be44',outer:'#6d788099',inner:'#a6b2b8',fill:tex(g,'pine',.58)||'#b6bbb4',wash:'#dcecf72e',accent:'stone'}
 if(p==='snowstone')return {lip:'#ffffff88',outer:'#8fa9bf99',inner:'#b9cddd',fill:groundTex(g,'drift')||tex(g,'snow',.55)||'#edf6fc',wash:'#8eabc45c',accent:'snowstone'}
 return {lip:'#9baa6e38',outer:'#ad8d6288',inner:'#cfa977',fill:sand,wash:null,accent:'dirt'}
}
// Where a road reaches cliff stairs it widens to their full width, so the two meet square on. Drawn on its own
// sheet first, so its far end can melt into the road.
let landingSheet
// The trodden edge of a yard. Each one bulges in different places, so no two are the same oval.
function yardShape(g,o,rx,ry){
 const s=o.x*.013+o.y*.007
 g.beginPath()
 for(let i=0;i<72;i++){const t=i/72*Math.PI*2,k=1+.06*Math.sin(2*t+s)+.055*Math.sin(3*t+s*2.3)+.03*Math.sin(5*t+s*4.1)+.018*Math.sin(11*t+s*1.7);g.lineTo(o.x+Math.cos(t)*rx*k,o.y+Math.sin(t)*ry*k)}
 g.closePath()
}
// The square stone floor inside the walls of Subhuti's yard, with snow blown into its corners.
function courtFloor(g,o,stone){
 const w=COURT.half-14,d=COURT.deep-22
 g.save();g.translate(o.x,o.y-20);g.beginPath();g.rect(-w,-d,w*2,d);g.clip()
 g.fillStyle='#a9b0ac';g.fillRect(-w,-d,w*2,d)
 const slab=44
 for(let j=0;j*slab*.7<d;j++)for(let i=-5;i<=5;i++){
  const x=i*slab+(j&1?slab/2:0)-slab/2,y=-(j+1)*slab*.7,t=Math.abs(Math.sin(i*12.9+j*78.2)*43758)%1
  g.fillStyle=t<.33?'#b9beb6':t<.66?'#c3c7be':'#aeb4af';g.fillRect(x+1,y+1,slab-2,slab*.7-2)
  g.fillStyle='#ffffff40';g.fillRect(x+1,y+1,slab-2,1.5);g.fillStyle='#4b565a55';g.fillRect(x+1,y+slab*.7-2.5,slab-2,1.5)
 }
 if(stone){g.globalAlpha=.28;g.fillStyle=stone;g.fillRect(-w,-d,w*2,d);g.globalAlpha=1}
 for(const [x,y,rx,ry,a] of [[-w,-d*.9,130,90,.95],[w,-d*.86,120,100,.95],[-w,-20,95,58,.9],[w,-24,110,64,.9],[-w,-d*.5,46,90,.8],[w,-d*.48,42,80,.8],[70,-70,52,22,.5],[-84,-104,46,18,.45]]){
  g.save();g.translate(x,y);g.scale(rx,ry);const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,`rgba(238,245,250,${a})`);l.addColorStop(.6,`rgba(234,242,248,${a*.7})`);l.addColorStop(1,'rgba(234,242,248,0)');g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
 }
 // The walls throw a little shade on the floor.
 const v=g.createLinearGradient(0,-d,0,-d+26);v.addColorStop(0,'#33445566');v.addColorStop(1,'#33445500');g.fillStyle=v;g.fillRect(-w,-d,w*2,26)
 g.restore()
}
function stairLandings(ctx,X,Y,biomeOf){
 for(const l of MountainLedge.list)for(const q of l.stairs||[]){
  if(Math.abs(q.x-X-256)>q.len/2+440||Math.abs(q.y-Y-256)>q.len/2+440)continue
  const w=q.main?[82,76,72,66]:[54,48,44,40]
  for(const side of [-1,1]){
   const out=side*(q.len/2+50),biome=biomeOf(q.x+Math.cos(q.a)*out,q.y+Math.sin(q.a)*out)
   landingSheet??=SeaMemory.canvas();landingSheet.width=220;landingSheet.height=180
   const g=landingSheet.getContext('2d'),st=trailStyle(g,biome);g.translate(34,90)
   // Layers 1 to 3 of the road, without its outer glow. The edge wanders a little, like the road's own.
   for(const [i,col] of [[1,st.outer],[2,st.inner],[3,st.fill],[3,st.wash]]){
    if(!col)continue
    const more=(w[i]-w[3])/2,edge=(x,s)=>{const t=Math.min(1,Math.max(0,(x-6)/LANDING)),k=1-t*t*(3-2*t);return s*(w[3]/2+(q.w/2-14-w[3]/2)*k+more+Math.sin(x*.13+q.x+s*2)*2.2+Math.sin(x*.31+q.y*s)*1.2)}
    g.fillStyle=col;g.beginPath()
    for(let x=-34;x<=LANDING+60;x+=6)g.lineTo(x,edge(x,-1))
    for(let x=LANDING+60;x>=-34;x-=6)g.lineTo(x,edge(x,1))
    g.fill()
   }
   const fade=g.createLinearGradient(LANDING*.45,0,LANDING+55,0);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000')
   g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(-40,-100,300,200)
   ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a+(side<0?Math.PI:0));ctx.translate(q.len/2,0)
   ctx.globalAlpha=biome.path==='snowstone'?.6:1;ctx.drawImage(landingSheet,-34,-90);ctx.restore()
  }
 }
}
// All the roads of one look on a tile: every rim first, then every surface, so no rim crosses a road it joins.
function strokeRoads(ctx,path,spurs,st){
 const all=[...(spurs||[]).map(s=>[s.path,true]),[path,false]]
 for(const part of [0,1])for(const [p,spur] of all)strokePathStyled(ctx,p,st,spur,part)
}
function strokePathStyled(ctx,p,st,spur=false,part=-1){
 const w=spur?[54,48,44,40]:[82,76,72,66]
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const [i,[width,col]] of [[w[0],st.lip],[w[1],st.outer],[w[2],st.inner],[w[3],st.fill]].entries()){if(part>=0&&(i>2)!==!!part)continue;ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(p)}
 if(!part)return
 if(st.wash){ctx.strokeStyle=st.wash;ctx.lineWidth=w[3];ctx.stroke(p)}
 // Subtle worn foot-track groove down the sunken trail center.
 ctx.strokeStyle='rgba(255,250,232,0.16)';ctx.lineWidth=w[3]*.34;ctx.stroke(p)
}
// Gentle world-space organic edge variation (smooth curves, zero zigzag).
function bankWobble(x,y,side){
 const s=side*1.9
 return Math.sin(x*.013+y*.011+s)*3.6+Math.cos(x*.029-y*.023-s)*1.8
}
function bankPalette(b){
 const p=b?.path||'dirt'
 if(p==='snowstone')return {wall:'rgba(168,194,218,0.46)',wallDark:'rgba(134,164,192,0.52)',gut:'rgba(142,172,198,0.20)',lip:'rgba(244,250,255,0.72)',lipHi:'rgba(255,255,255,0.86)',tuft:'rgba(218,234,248,0.72)',root:'rgba(116,128,140,0.35)',snow:true}
 if(p==='stone')return {wall:'rgba(104,110,104,0.56)',wallDark:'rgba(74,80,76,0.64)',gut:'rgba(48,54,50,0.22)',lip:'rgba(128,144,114,0.68)',lipHi:'rgba(202,216,196,0.55)',tuft:'rgba(88,108,78,0.72)',root:'rgba(92,68,46,0.55)',snow:false}
 if(p==='moss')return {wall:'rgba(86,66,46,0.60)',wallDark:'rgba(56,42,28,0.68)',gut:'rgba(36,28,18,0.26)',lip:'rgba(84,118,72,0.68)',lipHi:'rgba(154,186,118,0.52)',tuft:'rgba(62,96,54,0.76)',root:'rgba(88,62,38,0.58)',snow:false}
 if(p==='pebble')return {wall:'rgba(92,80,60,0.56)',wallDark:'rgba(64,54,38,0.64)',gut:'rgba(42,38,26,0.22)',lip:'rgba(104,136,86,0.64)',lipHi:'rgba(170,198,136,0.50)',tuft:'rgba(74,108,64,0.72)',root:'rgba(88,66,46,0.52)',snow:false}
 if(p==='blossom')return {wall:'rgba(124,88,58,0.56)',wallDark:'rgba(86,58,36,0.64)',gut:'rgba(62,42,24,0.22)',lip:'rgba(130,158,92,0.64)',lipHi:'rgba(198,216,146,0.50)',tuft:'rgba(98,128,66,0.72)',root:'rgba(104,70,44,0.52)',snow:false}
 return {wall:'rgba(120,86,54,0.56)',wallDark:'rgba(82,56,34,0.64)',gut:'rgba(58,40,22,0.22)',lip:'rgba(126,154,88,0.64)',lipHi:'rgba(196,214,142,0.50)',tuft:'rgba(94,124,62,0.72)',root:'rgba(96,66,42,0.52)',snow:false}
}
// Resample a polyline smoothly with continuous averaged normals so corners never gap or kink.
function resampleRoute(pts,step=24){
 const out=[]
 for(let i=0;i<pts.length;i++){
  if(i===0){out.push({x:pts[0].x,y:pts[0].y});continue}
  const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
  if(len<2)continue
  const n=Math.max(1,Math.ceil(len/step))
  for(let k=1;k<=n;k++){const t=k/n;out.push({x:a.x+dx*t,y:a.y+dy*t})}
 }
 // Light corner smoothing (2 passes) so sharp vertex bends curve organically.
 for(let pass=0;pass<2;pass++){
  for(let i=1;i<out.length-1;i++){
   out[i]={x:out[i-1].x*.22+out[i].x*.56+out[i+1].x*.22,y:out[i-1].y*.22+out[i].y*.56+out[i+1].y*.22}
  }
 }
 return out
}
// Procedurally paints soft watercolor embankments, gutters, roots & overhanging turf/snow lips
// onto blendTile, then cleanly punches out the union of all roads & spurs so junctions never overlap!
function paintCarvedBanks(g,X,Y,routes,biomeOf,noise,wild,path,spurs,blendTile){
 if(!blendTile)return
 const bg=blendTile.getContext('2d'),pad=120
 bg.save();bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,512,512)
 bg.translate(-X,-Y);bg.lineCap='round';bg.lineJoin='round'
 for(const rt of routes){
  if(!rt.smooth)rt.smooth=resampleRoute(rt.pts,24)
  const pts=rt.smooth,baseHalf=rt.spur?22:36
  if(pts.length<2)continue
  for(const side of [-1,1]){
   // Collect continuous spans that touch this 512x512 tile (avoiding river & village square).
   let span=[]
   const flush=()=>{
    if(span.length<2){span=[];return}
    const mid=span[Math.floor(span.length/2)]
    const bm=biomeOf(mid.px,mid.py),pal=bankPalette(bm)
    // 1. Soft inner drainage gutter shadow along the sunken trail floor.
    bg.strokeStyle=pal.gut;bg.lineWidth=rt.spur?7:10
    bg.beginPath();span.forEach((p,idx)=>idx?bg.lineTo(p.bx,p.by):bg.moveTo(p.bx,p.by));bg.stroke()
    // 2. Soft eroded cut-bank slope polygon (feathered earth/snow cutaway, zero hard rail).
    bg.fillStyle=mid.upper>.45?pal.wallDark:pal.wall
    bg.beginPath()
    span.forEach((p,idx)=>idx?bg.lineTo(p.rx,p.ry):bg.moveTo(p.rx,p.ry))
    for(let k=span.length-1;k>=0;k--)bg.lineTo(span[k].bx,span[k].by)
    bg.closePath();bg.fill()
    // 3. Outside the gorge the real ground creeps over the road's edge (groundEdges), so no clumps here.
    if(bm.path!=='moss'){span=[];return}
    for(let k=0;k<span.length;k++){
     const p=span[k]
     if(p.rx<X-36||p.rx>X+548||p.ry<Y-36||p.ry>Y+548)continue
     const pBm=biomeOf(p.px,p.py),pPal=bankPalette(pBm)
     // Only render white snow bank pillows when firmly inside the snowfield (never white ovals on green grass).
     const snowB=firstMap.biomes[5]
     const snowD=Math.hypot((p.px/edge*100-snowB.u)/snowB.rx,(p.py/edge*100-snowB.v)/snowB.ry)
     const usePal=pPal.snow&&snowD>.82?bankPalette(firstMap.biomes[4]):pPal
     const gx=Math.floor(p.ex/18),gy=Math.floor(p.ey/18)
     const r1=noise(gx,gy,701),r2=noise(gx,gy,702),r3=noise(gx,gy,703),r4=noise(gx,gy,704)
     // Occasional dirt washout gap where turf has eroded away naturally.
     if(r4>.18){
      const cw=(rt.spur?6.5:9)+r2*7,ch=(rt.spur?3.2:4.2)+r3*3
      const ox=p.rx+p.nx*(2+r1*3),oy=p.ry-1+(r2-.5)*2.2
      // Feathered outer meadow blend halo so bank merges seamlessly into surrounding floor.
      const fg=bg.createRadialGradient(ox+p.nx*3,oy,1,ox+p.nx*3,oy,cw*1.3)
      fg.addColorStop(0,usePal.lip);fg.addColorStop(1,'rgba(0,0,0,0)')
      bg.fillStyle=fg;bg.beginPath();bg.ellipse(ox+p.nx*3,oy,cw*1.3,ch*1.4,r1*3,0,7);bg.fill()
      // Scalloped overhanging turf/snow pillow.
      bg.fillStyle=usePal.lip;bg.beginPath();bg.ellipse(ox,oy,cw,ch,r2*3,0,7);bg.fill()
      bg.fillStyle=usePal.lipHi;bg.beginPath();bg.ellipse(ox-1,oy-1.4,cw*.6,ch*.45,r2*3,0,7);bg.fill()
     }
     // Erosion streaks & exposed roots draping into the gutter.
     if(r1<.42&&p.wh>5.2){
      bg.strokeStyle=pal.snow?'rgba(116,148,176,0.28)':'rgba(38,26,16,0.32)';bg.lineWidth=1.1
      bg.beginPath();bg.moveTo(p.rx,p.ry+1.5);bg.quadraticCurveTo(p.rx+(r2-.5)*3,p.ry+p.wh*.5,p.bx,p.by-1);bg.stroke()
     }
     if(!pal.snow&&r2<.24&&p.wh>6){
      bg.strokeStyle=pal.root;bg.lineWidth=1.35
      bg.beginPath();bg.moveTo(p.rx+p.nx*4.5,p.ry);bg.quadraticCurveTo(p.rx+p.nx*1,p.ry+p.wh*.45,p.bx-p.nx*1.5,p.by);bg.stroke()
     }
     // Clustered gutter stones & pebbles resting at the base of the embankment.
     if(r3<.34){
      const sr=2.4+r1*3.8
      bg.fillStyle=pal.snow?'rgba(146,174,198,0.26)':'rgba(32,28,22,0.30)';bg.beginPath();bg.ellipse(p.bx+1,p.by+1.2,sr,sr*.6,r2*3,0,7);bg.fill()
      bg.fillStyle=pal.snow?'#eef6fc':r1<.5?'#9fa298':'#b8b5a6'
      bg.beginPath();bg.ellipse(p.bx,p.by,sr,sr*.6,r2*3,0,7);bg.fill()
     }
     // Irregular grass blade tufts & wildflowers crowning the scalloped rim.
     if(!pal.snow&&r1<.58){
      const s=4+r2*5
      bg.strokeStyle=pal.tuft;bg.lineWidth=1.2;bg.beginPath()
      for(let j=-1;j<=1;j++){bg.moveTo(p.rx+p.nx*3+j*2.3,p.ry-1);bg.quadraticCurveTo(p.rx+p.nx*2+j*3,p.ry-1-s*.6,p.rx+p.nx*1+j*4,p.ry-1-s)}
      bg.stroke()
      if(r3<.18){
       bg.fillStyle=bm.path==='blossom'?'#f8bfd0':r2<.5?'#fff3c2':'#f6c6d4'
       bg.beginPath();bg.arc(p.rx+p.nx*6+(r1-.5)*6,p.ry-3+(r2-.5)*4,1.7,0,7);bg.fill()
      }
     }
    }
    span=[]
   }
   for(let i=0;i<pts.length;i++){
    const p=pts[i]
    const inBox=p.x>=X-pad&&p.x<=X+512+pad&&p.y>=Y-pad&&p.y<=Y+512+pad
    const bad=!inBox||wild.inWater(p.x,p.y,firstMap.riverWidth+44)||((p.x-wild.village.x)/335)**2+((p.y-wild.village.y)/230)**2<1
    if(bad){flush();continue}
    const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)]
    const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1
    const ux=dx/len,uy=dy/len,nx=-uy*side,ny=ux*side
    const upper=Math.max(0,Math.min(1,.55-ny*.55-nx*.22))
    const wh=(rt.spur?3.5:5)+upper*(rt.spur?3.5:5.5)
    const w=baseHalf+bankWobble(p.x,p.y,side)
    const ex=p.x+nx*w,ey=p.y+ny*w
    span.push({px:p.x,py:p.y,ex,ey,rx:ex,ry:ey-wh,bx:ex-nx*4.5,by:ey+1.5,nx,ny,wh,upper})
   }
   flush()
  }
 }
 // CRITICAL: Cleanly erase any embankment that crosses an intersecting road or spur junction!
 bg.globalCompositeOperation='destination-out'
 bg.strokeStyle='rgba(0,0,0,1)'
 bg.lineWidth=66;bg.stroke(path)
 if(spurs)for(const sp of spurs){bg.lineWidth=40;bg.stroke(sp.path)}
 bg.restore()
 g.drawImage(blendTile,X,Y)
 // Soft dappled golden sunlight & cool canopy shadows across the road (non-snowy zones).
 g.save()
 for(const rt of routes){
  if(rt.spur||!rt.smooth)continue
  for(let k=0;k<rt.smooth.length;k+=2){
   const p=rt.smooth[k]
   if(p.x<X-50||p.x>X+562||p.y<Y-50||p.y>Y+562)continue
   if(wild.inWater(p.x,p.y,firstMap.riverWidth+48))continue
   const bm=biomeOf(p.x,p.y);if(bm.snow>=.5)continue
   const gx=Math.floor(p.x/42),gy=Math.floor(p.y/42),rn=noise(gx,gy,719),rn2=noise(gx,gy,720)
   if(rn<.36){
    const rad=18+rn2*24
    const sg=g.createRadialGradient(p.x,p.y,2,p.x,p.y,rad)
    sg.addColorStop(0,'rgba(255,244,196,0.20)');sg.addColorStop(1,'rgba(255,244,196,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(p.x+(rn2-.5)*16,p.y+(rn-.5)*10,rad,rad*.55,.4,0,7);g.fill()
   }else if(rn>.70){
    const rad=22+rn2*28
    const sg=g.createRadialGradient(p.x,p.y,4,p.x,p.y,rad)
    sg.addColorStop(0,'rgba(24,38,34,0.18)');sg.addColorStop(1,'rgba(24,38,34,0)')
    g.fillStyle=sg;g.beginPath();g.ellipse(p.x+(rn2-.5)*18,p.y+(rn-.5)*12,rad,rad*.5,-.3,0,7);g.fill()
   }
  }
 }
 g.restore()
}
// The ground itself, copied before the roads were painted, grows back over both edges of every road
// in uneven patches. It always matches, whatever the ground is.
const EDGE={reach:5,size:13,gap:8}   // how far it creeps in, patch size, distance between patches
let edgeTile=null
function groundEdges(g,X,Y,routes,noise,wild,under,biomeOf){
 if(!under)return
 if(!edgeTile){edgeTile=document.createElement('canvas');edgeTile.width=edgeTile.height=512}
 const e=edgeTile.getContext('2d');let any=false
 e.setTransform(1,0,0,1,0,0);e.globalCompositeOperation='source-over';e.clearRect(0,0,512,512);e.translate(-X,-Y)
 const stamp=softStamp(),lines=routes.map(rt=>rt.edge||=resampleRoute(rt.pts,EDGE.gap).map((q,k)=>({...q,k})))
 const close=lines.map(l=>l.filter(q=>q.x>X-190&&q.x<X+702&&q.y>Y-190&&q.y<Y+702))
 routes.forEach((rt,n)=>{
  const half=rt.spur?27:41
  for(let i=1;i<lines[n].length-1;i++){
   const p=lines[n][i];if(p.x<X-80||p.x>X+592||p.y<Y-80||p.y>Y+592)continue
   const land=biomeOf(p.x,p.y),kind=land.path;if(kind==='moss'||wild.inWater(p.x,p.y,firstMap.riverWidth+60))continue
   const a=lines[n][i-1],b=lines[n][i+1],l=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/l,ny=(b.x-a.x)/l
   for(const side of [-1,1]){
    const gx=Math.round(p.x),gy=Math.round(p.y),r1=noise(gx,gy,741+side),r2=noise(gx,gy,745+side)
    const off=half+2-EDGE.reach*r1*r1*1.6+bankWobble(p.x,p.y,side)*.7,x=p.x+nx*side*off,y=p.y+ny*side*off,s=EDGE.size*(.7+r2*.7)
    // Not where another road comes in, or this same road after a sharp turn. Two roads on one line keep their edges.
    if(routes.some((o,m)=>{
     let d=99,own=99
     for(const q of close[m]){
      if(m===n&&Math.abs(q.k-p.k)<6)continue
      if(Math.abs(q.x-x)<44&&Math.abs(q.y-y)<44)d=Math.min(d,Math.hypot(q.x-x,q.y-y))
      if(m!==n&&Math.abs(q.x-p.x)<12&&Math.abs(q.y-p.y)<12)own=Math.min(own,Math.hypot(q.x-p.x,q.y-p.y))
     }
     if(own<8&&!o.spur===!rt.spur&&m>n)return false   // the same line: the first of the two draws the edge
     return d<(o.spur?27:41)
    }))continue
    // A little shade under the edge first, so the road looks worn into the ground.
    const cold=land.snow>=.5,q=s*.95;g.globalAlpha=(side*ny<0?.34:.2)*(cold?.55:1);g.drawImage(softStamp(cold?'#5f7f9c':'#5b4323'),x-nx*side*6-q,y-ny*side*6-q*.72,q*2,q*1.44);g.globalAlpha=1
    e.drawImage(stamp,x-s,y-s*.72,s*2,s*1.44);any=true
   }
  }
 })
 if(!any)return
 e.setTransform(1,0,0,1,0,0);e.globalCompositeOperation='source-in';e.drawImage(under,0,0)
 g.drawImage(edgeTile,X,Y)
}
const softStamps={}
function softStamp(col='#000000'){
 if(softStamps[col])return softStamps[col]
 const v=softStamps[col]=document.createElement('canvas');v.width=v.height=64;const c=v.getContext('2d'),w=c.createRadialGradient(32,32,0,32,32,32)
 w.addColorStop(0,col);w.addColorStop(.45,col+'dd');w.addColorStop(1,col+'00');c.fillStyle=w;c.fillRect(0,0,64,64);return v
}
function ellipseMask(bg,bx,by,rx,ry,X,Y){
 bg.save()
 bg.globalCompositeOperation='destination-in'
 bg.translate(bx,by);bg.scale(rx,ry)
 const mask=bg.createRadialGradient(0,0,.22,0,0,1)
 mask.addColorStop(0,'rgba(0,0,0,1)');mask.addColorStop(.72,'rgba(0,0,0,.85)');mask.addColorStop(1,'rgba(0,0,0,0)')
 bg.fillStyle=mask
 bg.fillRect((X-bx)/rx,(Y-by)/ry,512/rx,512/ry)
 bg.restore()
}
// In steps, like paintTile: each `yield` leaves the shared sheets free to be used again.
function* paintTrail(g,X,Y,path,pen,noise,biomeOf,blendTile,spurs,routes,wild,main=true){
 if(!main&&spurs&&!spurs.length)return   // no road on this tile
 // Base dirt path first, then smoothly blend each biome's path style with ELLIPTICAL masks (zero tile seams).
 const baseSt=trailStyle(g,firstMap.biomes[0])
 strokeRoads(g,path,spurs,baseSt)
 yield
 if(blendTile){
  const bg=blendTile.getContext('2d')
  for(const b of firstMap.biomes){
   if(!b.path||b.path==='dirt')continue
   const bx=b.u*edge/100,by=b.v*edge/100,rx=b.rx*edge/100*1.12,ry=b.ry*edge/100*1.12
   const line=MountainBorders.has(b.name)
   if(line&&!MountainBorders.touches(b.name,X,Y))continue
   if(!line&&(Math.abs(bx-(X+256))>rx+512||Math.abs(by-(Y+256))>ry+512))continue
   const st=trailStyle(bg,b)
   bg.save();bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,512,512)
   bg.translate(-X,-Y)
   strokeRoads(bg,path,spurs,st)
   const some=line?MountainBorders.mask(bg,b.name,X,Y):(ellipseMask(bg,bx,by,rx,ry,X,Y),true)
   bg.restore()
   if(some){g.drawImage(blendTile,X,Y);yield}
  }
 }
 if(routes&&wild)paintCarvedBanks(g,X,Y,routes,biomeOf,noise,wild,path,spurs,blendTile)
 yield
 // Soften straight road edges with organic overlapping verge tufts & stones along the path rim.
 let ke=601
 const Re=()=>noise(X,Y,ke++)
 for(let i=0;i<42;i++){
  const x=X+Re()*512,y=Y+Re()*512,r1=Re(),r2=Re()
  pen.lineWidth=102
  const inOuter=pen.isPointInStroke(path,x,y)
  pen.lineWidth=68
  const inInner=pen.isPointInStroke(path,x,y)
  if(!inOuter||inInner)continue
  const b=biomeOf?biomeOf(x,y):null,sn=b?.snow>=.5
  if(sn&&paintedGround('snowstone'))continue
  if(sn){
   g.fillStyle='rgba(238,247,255,0.62)';g.beginPath();g.ellipse(x,y,7+r1*9,4+r2*5,r1*6,0,7);g.fill()
  }else if(r1<.65){
   g.fillStyle=b?.detail==='moss'?'rgba(62,92,54,0.48)':'rgba(120,142,84,0.46)'
   g.beginPath();g.ellipse(x,y,6+r1*8,3.5+r2*4,r2*6,0,7);g.fill()
  }else{
   g.fillStyle='rgba(148,144,132,0.58)';g.beginPath();g.ellipse(x,y,4+r2*5,2.5+r1*3,r1*4,0,7);g.fill()
  }
 }
 // Per-point biome surface accents (petals, river pebbles, flagstones, snowdrifts) so details transition smoothly too.
 let k2=511
 const R2=()=>noise(X,Y,k2++)
 pen.lineWidth=70
 for(let i=0;i<30;i++){
  const x=X+R2()*512,y=Y+R2()*512,r1=R2(),r2=R2(),r3=R2()
  if(!pen.isPointInStroke(path,x,y))continue
  const acc=biomeOf?biomeOf(x,y).path:'dirt'
  if(acc==='snowstone'&&paintedGround(acc))continue
  if(acc==='blossom'){
   g.fillStyle=r1<.65?'#f7b8ca99':'#fff1f6bb'
   g.beginPath();g.ellipse(x,y,2.8+r2*2,1.5+r3,r1*6,0,7);g.fill()
  }else if(acc==='pebble'){
   g.fillStyle=r1<.5?'#858b82aa':'#bcc0b4aa'
   g.beginPath();g.ellipse(x,y,3+r2*4.5,2+r3*2.4,r1*4,0,7);g.fill()
  }else if(acc==='moss'||acc==='stone'||acc==='snowstone'){
   const w=9+r2*10,h=5+r3*6,a=(r1-.5)*.7
   if(acc==='snowstone'&&r1<.68){
    g.fillStyle='#f4faffcc';g.beginPath();g.ellipse(x,y,w*1.3,h*1.15,a,0,7);g.fill()
   }else{
    g.fillStyle=acc==='moss'?'#5c6654aa':acc==='stone'?'#7d8a92aa':'#80929eaa'
    g.beginPath();g.ellipse(x+1,y+1.5,w,h,a,0,7);g.fill()
    g.fillStyle=acc==='moss'?'#959c88aa':acc==='stone'?'#cdd8deaa':'#e8f3faaa'
    g.beginPath();g.ellipse(x,y,w,h,a,0,7);g.fill()
   }
  }
 }
 pen.lineWidth=125
 if(texArt.sand.naturalWidth){
  return
 }
 // Sand texture and pebbles, only where the trail is.
 let k=301
 const R=()=>noise(X,Y,k++)
 pen.lineWidth=74
 for(let i=0;i<520;i++){
  const x=X+R()*512,y=Y+R()*512,t=R(),r=R()
  if(!pen.isPointInStroke(path,x,y))continue
  g.fillStyle=t<.45?'#dcbd85aa':t<.85?'#f7e3b5bb':'#c9a87499'
  g.beginPath();g.ellipse(x,y,3+r*8,1.5+r*3,R()*3,0,7);g.fill()
 }
 pen.lineWidth=60
 for(let i=0;i<14;i++){
  const x=X+R()*512,y=Y+R()*512,r=R()
  if(!pen.isPointInStroke(path,x,y))continue
  if(r<.35){
   // Flat stepping stone.
   const w=14+R()*10,h=w*.55,a=(R()-.5)*.6
   g.fillStyle='#8a8a7e';g.beginPath();g.ellipse(x+1.5,y+2,w,h,a,0,7);g.fill()
   g.fillStyle='#b7b7aa';g.beginPath();g.ellipse(x,y,w,h,a,0,7);g.fill()
   g.fillStyle='#cfcfc3';g.beginPath();g.ellipse(x-w*.2,y-h*.25,w*.55,h*.4,a,0,7);g.fill()
  }else{
   g.fillStyle='#9a9688';g.beginPath();g.ellipse(x,y,2+r*3,1.2+r*2,0,0,7);g.fill()
  }
 }
 pen.lineWidth=125
}
const propSolid={home_farm:.46,home_cabin:.46,home_lodge:.42,home_inn:.36,home_temple:.4,home_shelter:.42,snow_farm:.46,snow_cabin:.46,snow_lodge:.42,snow_inn:.36,snow_temple:.4,snow_shelter:.42,snow_hall:.42,snow_pavilion:.3,snow_pagoda:.26,snow_shrine:.3,snow_tent:.42,snow_lean:.4,pine_twist:.12,pine_tall:.08,pine_wide:.16,snow_pine_twist:.12,snow_pine_tall:.08,snow_pine_wide:.16,willow_old:.12,willow_slim:.09,willow_lean:.12,wood_log:.5,wood_stump:.45,rock_round:.42,rock_trio:.5,rock_spike:.38,rock_slab:.55,rock_lean:.4,rock_pile:.48,rock_crag:.36,rock_ledge:.5,rock_spire:.28,cherry:.12,pine:.12,peach:.12,bamboo:.14,rock:.4,fernrock:.4,flowerrock:.36,well:.4,firewood:.4,log:.45,shrine:.45,lantern:.14,fence:.35,dummy:.2,dummy2:.2,rack:.35,table:.4,wall:.55,gate:.45,signpost:.08,env_peach:.12,env_cherry:.12,env_willow:.12,env_bamboogrove:.14,env_redpine:.12,env_cypress:.12,env_dwarfpine:.14,env_terracewall:.38,env_wisteriarock:.35,env_mossboulder:.36,env_cliffedge:.38,env_bamboofence:.32,env_stonelantern:.18,env_graniterock:.36,env_stele:.22,env_barricade:.34,env_pier:.34,snow_redpine:.12,snow_cypress:.12,snow_dwarfpine:.14,snow_graniterock:.36,snow_stele:.22,snow_stonelantern:.18,snow_barricade:.34}
const solidSize={0:.16,1:.16,2:.16,3:.14,4:.32,6:.36,7:.1}
function mapBuild(level,forts=false){
 let seed=(level+941)*48611
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const id=Math.min(9,level),peaches=[]
 const nodes=atlas[id][5].split(' ').map(p=>{
  const [x,y]=p.split(',').map(Number)
  return {x:x*edge/100,y:y*edge/100,region:id%6}
 })
 const titles=[
 ['Flower-Fruit Hill','Water Curtain','Crescent Moon'],
 ['Coral Gate','Eastern Sea','Hall of Records'],
 ['Heavenly Stables','Peach Garden','Five Elements'],
 ['Chang’an','Double Fork','Mountain Seal'],
 ['Eagle Stream','Gao Village','Flowing Sands'],
 ['Longevity Hill','White Bone Ridge','Precious Image'],
 ['Lotus Cave','Fire Cloud','Heaven River'],
 ['Golden Cave','Banana Leaf','Flaming Peaks'],
 ['Thorn Ridge','Lion Camel','Phoenix County'],
 ['Jade Flower','Golden Lantern','Vulture Peak']
 ][Math.min(level,9)]
 const shrines=id===0&&level===0
  ?firstMap.shrines.map(([u,v,from],i)=>({x:u*edge/100,y:v*edge/100,from,title:titles[i],id:10+i}))
  :[0,3,7].map((from,i)=>{
  const n=nodes[from],angle=(id*1.37+i*2.1)
  let best=-1,point
  for(let j=0;j<12;j++){
   const x=n.x+Math.cos(angle+j*.524)*edge*.091,y=n.y+Math.sin(angle+j*.524)*edge*.091
   const gap=Math.min(x,y,edge-x,edge-y,...nodes.map(o=>Math.hypot(x-o.x,y-o.y)))
   if(gap>best){best=gap;point={x,y}}
  }
  return {...point,from,title:titles[i],id:10+i}
 })
 let path=new Path2D()
 const origin=nodes[0],bend=[-170,175,-120,0,250,-255,150,-180,200,0][id]
 const drawRoad=line=>{
  path=new Path2D();path.moveTo(origin.x+bend,origin.y+650)
  path.bezierCurveTo(origin.x+bend,origin.y+330,origin.x,origin.y+280,origin.x,origin.y+178)
  for(const n of line)path.lineTo(n.x,n.y)
 }
 drawRoad(nodes)
 const pen=document.createElement('canvas').getContext('2d')
 pen.lineWidth=125
 for(const n of nodes)peaches.push({x:n.x-187,y:n.y+103})
 const wild=id===0&&level===0?firstMapFeatures(nodes,path,shrines):null
 if(wild){PrayerShrines.setup(wild,shrines);foothills.setup(wild,nodes,shrines);southCamp.setup(wild,nodes[0]);if(window.PeachValley)PeachValley.setup(wild,nodes)};if(wild&&forts)Fighter.install(wild,nodes)
 if(wild)MapMatch.setup(wild,nodes)   // streams, paths, bridges and placeholders from the painting
 if(wild)MountainLedge.setup(wild,nodes)   // cliff ledges with stairs, and two lookouts
 if(wild)window.SnowCamp?.roads(wild,nodes)   // the last stretch goes round to the camp's gate
 if(wild)MapMatch.tidy(wild)
 if(wild)RoadLife.setup(wild)   // clearings for the small events beside the long roads
 if(wild)PrayerShrines.path(wild)   // a short path from the bell shrine to the nearest road
 if(wild)window.MonkeyVillage?.roads(wild)   // the monkey village: its lanes, floors and buildings
 if(wild)window.WolfCave?.roads(wild,nodes)   // the track from Havoc's broken back fence to the ice cave
 if(wild?.mainLine)drawRoad(wild.mainLine)   // the main road as drawn: it curves on to each staircase, quests keep the straight one
 if(wild)for(const n of nodes)wild.keep.push({x:n.x-113,y:n.y+184,r:65},{x:n.x-187,y:n.y+103,r:55})
 function noise(a,b,k){
  let v=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(level+1,83492791)^Math.imul(k,2654435761)
  v=Math.imul(v^(v>>>16),0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b)
  return ((v^(v>>>16))>>>0)/4294967296
 }
 // Scenery for one 512-unit tile, shared by drawing and collision.
 function scatter(X,Y){
 const trees=[]
 if(wild){const i=Math.floor(X/512),j=Math.floor(Y/512);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)trees.push(...layoutTile(a,b));return trees}
 for(let y=Y-64;y<Y+704;y+=64)for(let x=X-128;x<X+640;x+=64){
  const a=x+noise(x,y,1)*52,b=y+noise(x,y,2)*52
  let k=4
  const rand=()=>noise(x,y,k++)
  if(Math.sin(a/260)+Math.cos(b/315)>1.2&&rand()<.82)continue
  if(shrines.some(t=>Math.hypot(t.x-a,t.y-b)<84)||pen.isPointInStroke(path,a,b)||nodes.some(n=>Math.hypot(n.x-a,n.y-b)<226))continue
  const choices=fieldTheme(id,a,b)[4]
  const kind=rand()<.50?choices[Math.floor(rand()*choices.length)]:rand()<.55?5:4
  const size=kind===5?13+rand()*17:kind===4?26+rand()*27:61+rand()*45
  trees.push({x:a,y:b,size,kind})
 }
 for(const n of nodes){
  if(Math.hypot(n.x-X,n.y-Y)>1150)continue
  const local=fieldTheme(id,n.x,n.y)
  trees.push({x:n.x+155,y:n.y+146,size:109,kind:local[5]})
  trees.push({x:n.x-154,y:n.y+60,size:82,kind:local[4][0]})
  trees.push({x:n.x+169,y:n.y-108,size:61,kind:7})
 }
 return trees
 }
 // First map layout. A 64-unit grid classes every cell, and each prop is placed by its role
 // against those classes:
 //  path   trail corridor, 3 cells wide (96 units each side of the centre line), bridges
 //  water  the stream and its banks
 //  set    set-piece grounds (village, training yard, walled yard): only their own props
 //  clear  interaction space: camps, shrines, NPCs, gate front, bridge ends, puzzles
 //  verge  the band beside a path (96-210 units out): trees, rocks and flowers go here
 //  open   meadow between the verge and the woods: left as open grass
 //  border more than 620 units from any path: the woods along the outer edges
 const CELL=64,cells=new Map(),layouts=new Map()
 // Smooth value noise for forest density and tree types, so woods thin out into glades and
 // tree types blend along wavy borders instead of square seams.
 const smooth=(x,y,s,k)=>{const fx=x/s,fy=y/s,i=Math.floor(fx),j=Math.floor(fy),e=t=>t*t*(3-2*t),U=e(fx-i),V=e(fy-j),a=noise(i,j,k),b=noise(i+1,j,k),c=noise(i,j+1,k),d=noise(i+1,j+1,k);return a+(b-a)*U+(c-a)*V+(a-b-c+d)*U*V}
 const zoneList=['cherry','pine','peach','pine','bamboo','cherry']
 const biomeOf=(x,y)=>{
  // Pine and snow follow the cliffs; the warm regions further down are ovals.
  const cold=wild!==null?MountainBorders.region(x,y):null
  if(cold)return firstMap.biomes.find(b=>b.name===cold)
  let best=firstMap.biomes[0],score=1e9
  const u=x/edge*100,v=y/edge*100
  for(const b of firstMap.biomes){
   if(wild!==null&&(MountainBorders.has(b.name)||v<47&&b.v>70))continue   // no peach or cherry belt up by the snow
   const d=((u-b.u)/b.rx)**2+((v-b.v)/b.ry)**2
   if(d<score){score=d;best=b}
  }
  return best
 }
 const zoneOf=(x,y,mix=1)=>{
  if(wild){
   const wx=x+(smooth(x,y,700,33)-.5)*900,wy=y+(smooth(x,y,700,34)-.5)*900
   const b=biomeOf(wx,wy)
   const t=b.trees[(smooth(wx,wy,1400,31)+(mix-.5)*.28)<.58?0:1],snowy=biomeOf(x,y).snow>=.4
   // Snowy trees only on snowy ground.
   if(t.startsWith('snow_')&&!snowy)return 'env_'+t.slice(5)
   return snowy&&!t.startsWith('snow_')?'snow_redpine':t
  }
  const wx=x+(smooth(x,y,700,33)-.5)*1100,wy=y+(smooth(x,y,700,34)-.5)*1100
  const z=Math.min(5,Math.floor(smooth(wx,wy,2600,31)*6))
  return mix<.13?zoneList[(z+1+Math.floor(mix*40))%6]:zoneList[z]
 }
 // Size of each new tree next to the plain one it replaces.
 const WOOD_MIX={env_redpine:[['pine_twist',1,.45],['pine_tall',1.32,.8],['pine_wide',.8,1]],snow_redpine:[['snow_pine_twist',1,.45],['snow_pine_tall',1.32,.85],['snow_pine_wide',.8,1]],
  snow_dwarfpine:[['snow_pine_wide',.88,.5],['snow_pine_twist',1.05,.75],['snow_pine_tall',1.38,1]],snow_cypress:[['snow_pine_tall',1.35,.7],['snow_pine_twist',1.05,1]],
  env_cypress:[['pine_tall',1.35,.7],['pine_twist',1.05,1]],env_dwarfpine:[['pine_wide',.88,1]],env_willow:[['willow_old',1.12,.4],['willow_lean',1,.72],['willow_slim',.9,1]]}
 const treeSize={pine_twist:108,pine_tall:140,pine_wide:86,snow_pine_twist:108,snow_pine_tall:140,snow_pine_wide:86,willow_old:120,willow_slim:98,willow_lean:108,cherry:100,pine:96,peach:88,bamboo:92,env_peach:102,env_cherry:104,env_willow:108,env_bamboogrove:110,env_redpine:108,env_cypress:96,env_dwarfpine:92,snow_redpine:108,snow_cypress:96,snow_dwarfpine:94}
 // Distance to the trail and spurs, measured on line segments (fast enough to call for
 // every woods candidate; canvas stroke tests were too slow for streaming tiles).
 const lines=[]
 if(wild){
  southCamp.roads(wild)
  const o=nodes[0],bend=-170,b0={x:o.x+bend,y:o.y+650},b1={x:o.x+bend,y:o.y+330},b2={x:o.x,y:o.y+280},b3={x:o.x,y:o.y+178},pts=[]
  for(let k=0;k<=16;k++){const t=k/16,u=1-t;pts.push({x:u*u*u*b0.x+3*u*u*t*b1.x+3*u*t*t*b2.x+t*t*t*b3.x,y:u*u*u*b0.y+3*u*u*t*b1.y+3*u*t*t*b2.y+t*t*t*b3.y})}
  const mainPts=[...pts,...(wild.mainLine||nodes)]
  wild.bankRoutes=[{pts:mainPts,spur:false},...wild.spurs.map(sp=>({pts:sp.pts,spur:true}))]
  for(const list of [mainPts,...wild.spurs.map(sp=>sp.pts)])for(let i=1;i<list.length;i++)lines.push([list[i-1],list[i]])
 }
 // Road pieces by map square, so each question only looks at the roads close by.
 const lineGrid=new Map(),LINE_REACH=640
 function linesNear(x,y,limit){
  if(limit>LINE_REACH)return lines
  if(!lineGrid.size)for(const l of lines){
   const [a,b]=l,i1=Math.floor((Math.max(a.x,b.x)+LINE_REACH)/256),j1=Math.floor((Math.max(a.y,b.y)+LINE_REACH)/256)
   for(let i=Math.floor((Math.min(a.x,b.x)-LINE_REACH)/256);i<=i1;i++)for(let j=Math.floor((Math.min(a.y,b.y)-LINE_REACH)/256);j<=j1;j++){const k=i*4096+j;if(!lineGrid.has(k))lineGrid.set(k,[]);lineGrid.get(k).push(l)}
  }
  return lineGrid.get(Math.floor(x/256)*4096+Math.floor(y/256))||[]
 }
 function pathDist(x,y,limit){
  let best=limit*limit
  for(const [a,b] of linesNear(x,y,limit)){
   if(x<Math.min(a.x,b.x)-limit||x>Math.max(a.x,b.x)+limit||y<Math.min(a.y,b.y)-limit||y>Math.max(a.y,b.y)+limit)continue
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))),ex=a.x+dx*t-x,ey=a.y+dy*t-y,d=ex*ex+ey*ey
   if(d<best)best=d
  }
  return Math.sqrt(best)
 }
 function nearPath(x,y,d){
  return pathDist(x,y,d)<d||((x-wild.village.x)/(330+d))**2+((y-wild.village.y)/(225+d))**2<1
 }
 function cellAt(x,y){
  const i=Math.floor(x/CELL),j=Math.floor(y/CELL),key=i+','+j
  let k=cells.get(key);if(k)return k
  const cx=i*CELL+32,cy=j*CELL+32
  k=onBridge(cx,cy)?'path':wild.inWater(cx,cy,firstMap.riverWidth+60)?'water':((cx-wild.village.x)/403)**2+((cy-wild.village.y)/296)**2<1||wild.reserved.some(o=>Math.hypot(o.x-cx,o.y-cy)<o.r)?'set':nearPath(cx,cy,96)?'path':
   wild.clearings.some(o=>Math.hypot(o.x-cx,o.y-cy)<o.r)||wild.keep.some(o=>Math.hypot(o.x-cx,o.y-cy)<o.r+40)||Math.hypot(cx-wild.stone.x,cy-wild.stone.y)<300||Math.hypot(cx-wild.falls.x,cy-wild.falls.y)<330?'clear':
   nearPath(cx,cy,210)?'verge':nearPath(cx,cy,340)?'open':'border'
  if(cells.size>80000)cells.clear()
  cells.set(key,k);return k
 }
 // Resolve fixed scenes before generating verges. Test actual positions too:
 // a cell centre can be up to 45 units away from the foot of a prop.
 function roadside(x,y,margin){
  return !nearPath(x,y,96+margin)&&!wild.inWater(x,y,firstMap.riverWidth+2*margin+60)&&
   !wild.clearings.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+margin)&&
   !wild.keep.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+margin)
 }
 // Trees and other scenery near water step back from the edge of the bank. Water plants, camps
 // and bridge dressing keep their places.
 const BANK_ROOM=68
 if(wild){
  for(const o of wild.features){
   const tree=treeSize[o.kind];if(!tree&&!/^(env_|snow_|signpost|lantern)/.test(o.kind)||/reeds|waterfern/.test(o.kind))continue
   const room=tree?BANK_ROOM:26+o.size*.25,at=SunkWater.bankGap(o.x,o.y)
   if(at.d<room){const push=room-at.d+4;o.x+=at.ux*push;o.y+=at.uy*push}
   // Nothing stands against the rail of a stream bridge.
   for(const b of wild.footbridges){
    const dx=o.x-b.x,dy=o.y-b.y,ux=Math.cos(b.a),uy=Math.sin(b.a),side=dy*ux-dx*uy,clear=b.w/2+o.size*.5+22
    if(Math.abs(dx*ux+dy*uy)<b.len/2+o.size&&Math.abs(side)<clear){const push=(side<0?-1:1)*clear-side;o.x-=uy*push;o.y+=ux*push;const g=SunkWater.bankGap(o.x,o.y);if(g.d<room){o.x+=g.ux*(room-g.d+4);o.y+=g.uy*(room-g.d+4)}}
   }
  }
  const placed=wild.features.filter(o=>!o.allow)
  for(const o of wild.features){
   if(!o.allow)continue
   const spot=(o.alts||[o]).find(p=>o.allow.includes(cellAt(p.x,p.y))&&
    (o.kind==='fence'||roadside(p.x,p.y,22))&&
    placed.every(n=>Math.hypot(n.x-p.x,n.y-p.y)>.4*(o.size+n.size)+7))
   if(spot)placed.push({...o,x:spot.x,y:spot.y})
  }
  wild.features=placed
  wild.lamps=placed.filter(o=>o.kind==='lantern'||o.kind===7)
 }
 const woodMemo=new Map()
 function woodTree(q,r){
  const key=q+','+r
  if(woodMemo.has(key))return woodMemo.get(key)
  let o=null
  const x=(q+.08+noise(q,r,61)*.84)*84,y=(r+.08+noise(q,r,62)*.84)*84
  // Trees gather in clumps: thick in the middle, thinning out to the edge, with open grass between.
  const clump=(smooth(x,y,1100,71)-.33)*.7+(smooth(x,y,CLUMP_SIZE,75)-.5)*1.1+(smooth(x,y,CLUMP_SIZE*.42,76)-.5)*.5+WOODS
  const cell=noise(q,r,73)<clump*3.2&&cellAt(x,y)
  // The woods' edge wanders 0-420 units beyond the meadow line, leaving the meadow open.
  if(cell==='border'&&!nearPath(x,y,340+smooth(x,y,520,91)*240)&&SunkWater.bankGap(x,y,BANK_ROOM+1).d>BANK_ROOM){
   let kind=zoneOf(x,y,noise(q,r,74)),size=treeSize[kind]
   if(foothills.coverage(x,y)===1&&biomeOf(x,y)===firstMap.biomes[0]){
    const t=noise(q,r,82)+.2*Math.sin(x/390)+.28*Math.cos(y/480)
    kind=t<.2?0:t<.43?'env_redpine':t<.68?2:t<.78?'peach':t<.98?'env_peach':'env_cherry'
    size*=1.12
   }
   if(WOOD_MIX[kind]){const t=noise(q,r,83),m=WOOD_MIX[kind].find(m=>t<=m[2]);kind=m[0];size*=m[1]}
   // Old trees stand deep in the clump, young ones round its edge.
   const old=Math.min(1,Math.max(0,clump*1.5))
   size*=.62+.46*old+noise(q,r,63)*.34
   if(crownClear(x,y,size)&&!wild.south.zones.some(z=>Math.hypot(x-z.ref.x,y-z.ref.y)<z.rad+size*.5))o={x,y,kind,size,flip:noise(q,r,64)<.5,p:size/200+noise(q,r,79)*.7}
  }
  if(woodMemo.size>30000)woodMemo.clear()
  woodMemo.set(key,o);return o
 }
 // In 3/4 view a tree's crown rises above and spreads either side of its foot. Keep the
 // whole crown, not only the foot, off path, clear and set-piece cells.
 function crownClear(x,y,size){
  const half=.55*size
  for(let i=Math.floor((x-half)/CELL);i<=Math.floor((x+half)/CELL);i++)
   for(let j=Math.floor((y-size)/CELL);j<=Math.floor(y/CELL);j++){
    const k=cellAt(i*CELL,j*CELL)
    if(k==='path'||k==='clear'||k==='set'||k==='water')return false
   }
  return true
 }
 // Walk each polyline once, independently of tile load order. Space small
 // families by arc length and index them by the tile containing each foot.
 const groups=new Map()
 function vergeGroup(p,ux,uy,route,k){
  const R=i=>noise(route,k,100+i),side=R(0)<.5?-1:1
  const kind=zoneOf(p.x,p.y,R(1)),tree=R(2)<.68
  const anchor=tree?kind:R(3)<.5?'fernrock':'flowerrock'
  const localBiome=biomeOf(p.x,p.y)
  const flower=R(4)<.68&&localBiome.flora?localBiome.flora[Math.floor(R(14)*localBiome.flora.length)]:R(4)<.84?'pinkflowers':'yellowflowers'
  const items=[[0,tree?184:149,anchor,tree?treeSize[kind]*(.78+.23*R(5)):28+R(6)*10],
   [44+R(7)*23,135+R(8)*39,flower,18+R(9)*8]]
  if(R(10)<.6)items.push([-43-R(11)*30,138+R(12)*38,tree?'flowerrock':flower,24])
  for(const [along,offset,type,size] of items){
   const x=p.x+ux*along-uy*side*offset,y=p.y+uy*along+ux*side*offset
   if(cellAt(x,y)!=='verge'||!roadside(x,y,18)||pathDist(x,y,220)>210)continue
   if(wild.south.zones.some(z=>Math.hypot(x-z.ref.x,y-z.ref.y)<z.rad))continue
   if(treeSize[type]&&!crownClear(x,y,size))continue
   if(SunkWater.bankGap(x,y,BANK_ROOM+1).d<(treeSize[type]?BANK_ROOM:26))continue
   const far=o=>Math.hypot(x-o.x,y-o.y)>.46*(o.size+size)+12
   if(!wild.features.every(far))continue
   const i=Math.floor(x/512),j=Math.floor(y/512),key=i+','+j
   let free=true
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
    if(groups.get(a+','+b)?.some(o=>!far(o)))free=false
   if(!free)continue
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push({x,y,kind:type,size,flip:R(13)<.5})
  }
 }
 if(wild)for(const [route,points] of [nodes,...wild.spurs.map(s=>s.pts)].entries()){
  let next=290+noise(route,0,92)*200,k=0
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y)
   if(!len)continue
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len
   while(next<len){
    vergeGroup({x:a.x+next*ux,y:a.y+next*uy},ux,uy,route,k)
    next+=115+noise(route,k,93)*110
    k++
   }
   next-=len
  }
 }
 // Small scenes for the open ground between the woods: one per cell, never on a road, yard, bank or
 // quest place. Only the ones well away from roads can block the way.
 const sceneNear=new Map()
 // Set pieces near a spot, from a grid built once, so new ground loads without a hitch.
 function setPieces(x,y){
  if(!sceneNear.size)for(const o of wild.features){const i=Math.floor(o.x/256),j=Math.floor(o.y/256);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const k=a+','+b;if(!sceneNear.has(k))sceneNear.set(k,[]);sceneNear.get(k).push(o)}}
  return sceneNear.get(Math.floor(x/256)+','+Math.floor(y/256))||[]
 }
 const sceneMemo=new Map(),SCENES={
  green:[['wood_bush',48,['wood_grass',30],['wood_gold',26]],['wood_log',42,['wood_fern',32],['wood_grass',26]],['wood_stump',44,['wood_fern',28],['wood_sticks',24]],['rock_trio',52,['wood_grass',32],['wood_gold',26]],
   ['wood_bloom',40,['wood_bush',38],['wood_grass',26]],['rock_round',50,['wood_fern',34],['wood_bloom',28]],['tree',1,['wood_grass',30],['rock_pile',26]],['tree',1,['wood_bush',38],['wood_gold',28]],['rock_lean',62,['wood_bush',36],['wood_grass',28]]],
  snow:[['tree',1,['snow_graniterock',34],['snow_juniper',34]],['snow_graniterock',58,['snow_juniper',36],['snow_graniterock',28]],['snow_juniper',46,['snow_graniterock',30]],['tree',1,['tree',.7],['snow_juniper',34]]]}
 function scene(q,r){
  const key=q+','+r;if(sceneMemo.has(key))return sceneMemo.get(key)
  const out=[],N=k=>noise(q,r,k),X=(q+.14+N(121)*.72)*SCENE_CELL,Y=(r+.14+N(122)*.72)*SCENE_CELL
  if(N(123)<SCENE_CHANCE&&X>300&&Y>300&&X<edge-300&&Y<edge-300){
   const snowy=biomeOf(X,Y).snow>=.4||foothills.coverage(X,Y)<0,list=SCENES[snowy?'snow':'green'],pick=list[Math.floor(N(124)*list.length)],turn=N(125)*Math.PI*2
   const parts=[[pick[0],pick[1],0,0],...pick.slice(2).filter((_,i)=>N(126+i)<.82).map(([k,s],i)=>{const a=turn+i*(1.7+N(128)),d=pick[1]===1?52+N(129+i)*26:pick[1]*.62+s*.62+N(129+i)*16;return [k,s,Math.cos(a)*d,Math.sin(a)*d*.6]})]
   for(const [n,[k,s,dx,dy]] of parts.entries()){
    const x=X+dx,y=Y+dy,cell=cellAt(x,y);let kind=k,size=s*(.86+N(132+n)*.32)
    if(cell!=='border'&&cell!=='open')continue
    if(k==='tree'){if(cell!=='border')continue;kind=zoneOf(x,y,N(131));size*=treeSize[kind];if(WOOD_MIX[kind]){const t=N(134),m=WOOD_MIX[kind].find(m=>t<=m[2]);kind=m[0];size*=m[1]}if(!crownClear(x,y,size))continue}
    if(!roadside(x,y,40)||SunkWater.bankGap(x,y,BANK_ROOM+1).d<(treeSize[kind]?BANK_ROOM:36+size*.3)||wild.reserved.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+30)||wild.south.zones.some(z=>Math.hypot(x-z.ref.x,y-z.ref.y)<z.rad+40))continue
    if(!setPieces(x,y).every(o=>Math.hypot(x-o.x,y-o.y)>.4*(o.size+size)+14))continue
    // Leave the woods to the trees.
    let free=true;const a=Math.floor(x/84),b=Math.floor(y/84)
    for(let i=a-2;i<=a+2&&free;i++)for(let j=b-1;j<=b+2;j++){const t=woodTree(i,j);if(t&&Math.abs(t.x-x)<.36*(t.size+size)&&y-t.y<26&&t.y-y<.62*t.size){free=false;break}}
    if(!free){if(!n)break;continue}
    out.push({x,y,kind,size,flip:N(136+n)<.5,walkable:cell==='open'||undefined})
   }
  }
  if(sceneMemo.size>6000)sceneMemo.clear()
  sceneMemo.set(key,out);return out
 }
 // Props whose foot lies in one 512 tile. Cached; shared by drawing, sorting and collision.
 function layoutTile(ti,tj){
  const key=ti+','+tj
  if(layouts.has(key))return layouts.get(key)
  const X=ti*512,Y=tj*512,out=[],inTile=(x,y)=>x>=X&&x<X+512&&y>=Y&&y<Y+512
   // Woods: one candidate per 84-unit cell, placed anywhere in its cell, kept where the
  // forest density is high enough (so glades and gaps open up), sized 0.9-1.15x, some
  // flipped, mostly the area's tree type with a few mixed in. A candidate gives way to a
  // higher-priority neighbour whose crown it would clip: crowns are about one tree-size
  // wide but only half as deep, so spacing is measured on an ellipse.
  for(let r=Math.floor(Y/84);r*84<Y+512;r++)for(let q=Math.floor(X/84);q*84<X+512;q++){
   const o=woodTree(q,r);if(!o||!inTile(o.x,o.y))continue
   let ok2=true
   for(let dr=-2;dr<=2&&ok2;dr++)for(let dq=-2;dq<=2;dq++){
    if(!dr&&!dq)continue
    const n=woodTree(q+dq,r+dr);if(!n||n.p<o.p)continue
    const sum=o.size+n.size,near=.7+.45*noise(q+dq+q,r+dr+r,84);if(((o.x-n.x)/(.42*sum*near))**2+((o.y-n.y)/(.24*sum*near))**2<1){ok2=false;break}
   }
   if(ok2)out.push(o)
  }
  if(groups.has(key))out.push(...groups.get(key))
  for(let r=Math.floor(Y/SCENE_CELL)-1;r*SCENE_CELL<Y+640;r++)for(let q=Math.floor(X/SCENE_CELL)-1;q*SCENE_CELL<X+640;q++)
   for(const o of scene(q,r))if(inTile(o.x,o.y)&&!(groups.get(key)||[]).some(n=>Math.hypot(n.x-o.x,n.y-o.y)<.4*(n.size+o.size)+10))out.push(o)
  for(const o of wild.features)if(inTile(o.x,o.y))out.push(o)
  // Remove the footprints and canopies from the same cached prop list used by collision.
  if(Math.abs(X-wild.falls.x)<2350&&Math.abs(Y-wild.falls.y)<2550){
   for(let n=out.length-1;n>=0;n--){
    const o=out[n],x=o.x-wild.falls.x,y=o.y-wild.falls.y
    const basin=(x/(582+o.size*.45))**2+((y-36)/(211+o.size))**2<1
    if(basin||cliffSolid(x,y,false)||cliffSolid(x,y-o.size*.68,false)||cliffSolid(x+o.size*.4,y,false)||cliffSolid(x-o.size*.4,y,false))out.splice(n,1)
   }
  }
  // Plants match the ground they stand on: no flowers in the snow, no snowy pines on the grass.
  for(const o of out){
   const swap=typeof o.kind==='string'&&(COLD[o.kind]||WARM[o.kind]);if(!swap)continue
   const land=biomeOf(o.x,o.y);if(land.snow>=.5?COLD[o.kind]:land.snow<.3&&WARM[o.kind])o.kind=swap
  }
  MountainLedge.clear(X,Y,out,o=>!!treeSize[o.kind])
  window.SnowCamp?.clear(X,Y,out,nodes);window.NorthRoad?.clear(X,Y,out,nodes);window.MonkeyVillage?.clear(X,Y,out,wild);window.WolfCave?.clear(X,Y,out)
  if(layouts.size>160)layouts.delete(layouts.keys().next().value)
  layouts.set(key,out);return out
 }
 // Lays out one missing neighbour of a tile per call. True when the tile is ready to paint.
 function warm(ti,tj){
  for(let a=ti-1;a<=ti+1;a++)for(let b=tj-1;b<=tj+1;b++)if(!layouts.has(a+','+b)){layoutTile(a,b);return false}
  return true
 }
 // Props that stand up from the ground are drawn every frame, sorted by their foot line with
 // the characters; flat ones (flowers, rocks, stones) stay painted into the ground tiles.
 const flat=new Set(['wood_grass','wood_gold','wood_fern','wood_sticks','snow_juniper','yellowflowers','pinkflowers','pebble','rock','flowerrock','fernrock','bucket','firewood','log','step1','step2','step3','step4','silvergrass','peony','reeds','waterfern','mossstone','fungus','ginseng','lingzhi','rhododendron','juniper','lichen','env_petals','env_silvergrass','env_reeds','env_waterfern','env_fordstones','env_shoots','env_fungus','env_ginseng','env_lingzhi','env_rhododendron','env_juniper','env_stairriser','env_jujube','snow_juniper'])
 const isTall=o=>typeof o.kind==='string'?!flat.has(o.kind):o.kind===24||o.kind===6||o.kind===4||o.kind===1||o.size>=60
 let tallKey='',tallOut=[]
 function tall(x0,y0,x1,y1){
  // propsView asks twice per frame (behind and in front of Wukong) with the same window.
  const key=last+','+x0+','+y0+','+x1+','+y1
  if(key===tallKey)return tallOut
  const out=[]
  for(let i=Math.floor(x0/512);i<=Math.floor(x1/512);i++)for(let j=Math.floor(y0/512);j<=Math.floor(y1/512);j++)
   for(const o of layoutTile(i,j))if(isTall(o)&&o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1)out.push(o)
  tallKey=key;return tallOut=out.sort((a,b)=>a.y-b.y)
 }
 const blockers=new Map()
 // Solid scenery whose base lies inside one tile.
 function solids(i,j){
  const key=i+','+j
  if(blockers.has(key))return blockers.get(key)
  const X=i*512,Y=j*512,list=[]
  for(const o of wild?layoutTile(i,j):scatter(X,Y)){
   if(o.x<X||o.x>=X+512||o.y<Y||o.y>=Y+512)continue
   if(o.pv&&window.PeachValley){PeachValley.blocks(o,list);continue}
   if(o.mv){MonkeyVillage.blocks(o,list);continue}
   if(o.fort){FortArt.blocks(o,list);continue}if(o.walkable)continue
   if(o.feet){for(const [dx,dy,R] of o.feet)list.push({x:o.x+dx,y:o.y+dy,r:R});continue}
   const k=typeof o.kind==='string'?propSolid[o.kind]:o.kind>=9&&o.kind!==24?.28:solidSize[o.kind]
   if(o.kind==='snow_yardwall'){for(let n=-3;n<=3;n++)list.push({x:o.x+n*22,y:o.y-6,r:11})
   }else if(o.kind==='snow_yardside'){for(let n=0;n<4;n++)list.push({x:o.x,y:o.y-6-n*20,r:11})
   }else if(o.kind==='snow_yardgate'){for(const n of [-36,36])list.push({x:o.x+n,y:o.y-6,r:10})
   }else if(String(o.kind).startsWith('villagerail_')){for(const n of [-18,0,18])list.push({x:o.x+n,y:o.y+n*o.kind.slice(12)-3,r:5})
   }else if(k){
    list.push({x:o.x,y:o.y-o.size*.08,r:o.size*k})
    // The new cliff shelves occupy ground behind their front lip.
    if(o.south&&o.kind==='env_cliffedge')list.push({x:o.x,y:o.y-o.size*.43,r:o.size*.25})
   }
  }
  if(blockers.size>40)blockers.delete(blockers.keys().next().value)
  blockers.set(key,list);return list
 }
 function onFord(x,y){pen.lineWidth=70;const hit=wild.fords.some(f=>!f.bridged&&pen.isPointInStroke(f.path,x,y));pen.lineWidth=125;return hit}
 function onBridge(x,y){
  for(const b of [wild?.bridge,wild?.westBridge,wild?.dock,...(wild?.footbridges||[])]){
   if(!b)continue
   const dx=x-b.x,dy=y-b.y,u=dx*Math.cos(b.a)+dy*Math.sin(b.a),v=-dx*Math.sin(b.a)+dy*Math.cos(b.a)
   if(Math.abs(u)<b.len/2&&Math.abs(v)<b.w/2)return true
  }
  return false
 }
 // True where Wukong cannot stand. Only the first map has collision so far.
 function solid(x,y){
  if(!wild)return false
  if(cliffSolid(x-wild.falls.x,y-wild.falls.y,has(45)))return true
  if(MountainLedge.solid(x,y)||window.BridgeSeal?.solid(x,y)||window.OpeningTrail?.solid(x,y)||window.SnowCamp?.solid(x,y)||window.NorthRoad?.solid(x,y)||window.WolfCave?.solid(x,y)||PrayerShrines.solid(wild,x,y)||RoadLife.solid(x,y)||window.PeachValley?.solid(wild,x,y))return true
  if(shrines.some((t,i)=>Math.hypot(t.x-x,t.y-y)<(i===0?42:90)))return false
  if(wild.bridge&&(wild.inRiver(x,y,SunkWater.block)||wild.inLake(x,y))&&!onBridge(x,y)&&!onFord(x,y))return true
  const i=Math.floor(x/512),j=Math.floor(y/512)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const o of solids(a,b))if(Math.hypot(o.x-x,o.y-y)<o.r+12)return o.pv||pathDist(x,y,22)>19
  return false
 }
 const blendTile=wild?document.createElement('canvas'):null
 if(blendTile)blendTile.width=blendTile.height=512
 let underTile=null
 const splatTile=wild?document.createElement('canvas'):null
 if(splatTile)splatTile.width=splatTile.height=160
 // Stamp a feathered, rotated & flipped biome texture patch so zero repeating wallpaper grid ever appears.
 function splatTex(g,img,wx,wy,rad,ang,flipX,alpha){
  if(!splatTile||!img?.naturalWidth)return
  const sg=splatTile.getContext('2d'),sz=160,half=sz/2
  sg.save();sg.setTransform(1,0,0,1,0,0);sg.clearRect(0,0,sz,sz)
  sg.translate(half,half);sg.rotate(ang);sg.scale(flipX?-1:1,1)
  const iw=img.naturalWidth,ih=img.naturalHeight
  const sx=Math.abs(Math.floor(wx*1.3))%Math.max(1,iw-128),sy=Math.abs(Math.floor(wy*1.3))%Math.max(1,ih-128)
  sg.drawImage(img,sx,sy,Math.min(160,iw-sx),Math.min(160,ih-sy),-half,-half,sz,sz)
  sg.setTransform(1,0,0,1,0,0)
  sg.globalCompositeOperation='destination-in'
  const mk=sg.createRadialGradient(half,half,half*.18,half,half,half)
  mk.addColorStop(0,'rgba(0,0,0,1)');mk.addColorStop(.65,'rgba(0,0,0,.62)');mk.addColorStop(1,'rgba(0,0,0,0)')
  sg.fillStyle=mk;sg.fillRect(0,0,sz,sz)
  sg.restore()
  g.save();g.globalAlpha=alpha
  g.drawImage(splatTile,wx-rad,wy-rad,rad*2,rad*2)
  g.restore()
 }
 // Connected winding 2.5D mountain hillside terraces (replaces isolated floating contour dashes).
 function paintMountainTerraces(g,X,Y){
  const bandStep=230
  const b0=Math.floor((Y-140)/bandStep),b1=Math.ceil((Y+652)/bandStep)
  g.save();g.lineCap='round';g.lineJoin='round'
  for(let bIdx=b0;bIdx<=b1;bIdx++){
   const baseY=bIdx*bandStep+90
   let span=[]
   const flush=()=>{
    if(span.length<2){span=[];return}
    const mid=span[Math.floor(span.length/2)]
    const bm=biomeOf(mid.x,mid.y),pal=bankPalette(bm)
    // A soft fold in the ground: shade below, light above, thinning to nothing at both ends.
    const fold=(up,down,color)=>{
     g.fillStyle=color;g.beginPath()
     span.forEach((p,i)=>i?g.lineTo(p.x,p.y-up*p.t):g.moveTo(p.x,p.y-up*p.t))
     for(let k=span.length-1;k>=0;k--)g.lineTo(span[k].x,span[k].y+down*span[k].t)
     g.closePath();g.fill()
    }
    const shade=pal.snow?['rgba(124,154,186,0.10)','rgba(116,146,180,0.16)','rgba(255,255,255,0.55)']:['rgba(28,40,24,0.09)','rgba(32,38,22,0.16)','rgba(196,206,120,0.20)']
    fold(0,26,shade[0]);fold(0,17,shade[0]);fold(0,9,shade[1]);fold(5,0,shade[2])
    // Loose grass over the edge, in uneven tufts.
    if(!pal.snow)for(const p of span){
     const gx=Math.round(p.x/12),r1=noise(gx,bIdx,811),r2=noise(gx,bIdx,812)
     if(r1>.62||p.t<.25)continue
     const h=(5+r2*7)*p.t;g.strokeStyle=r2<.5?pal.tuft:pal.lipHi;g.lineWidth=1.3;g.beginPath()
     for(let j=-1;j<=1;j++){g.moveTo(p.x+j*2.4,p.y+3);g.quadraticCurveTo(p.x+j*3,p.y-h*.4,p.x+j*4.4+(r1-.3)*5,p.y-h)}
     g.stroke()
    }
    span=[]
   }
   // Look a little past the tile, so both tiles that share a fold draw the same end.
   const row=[]
   for(let x=Math.floor((X-200)/12)*12;x<=X+712;x+=12){
    const wy=baseY+Math.sin(x*.0048+bIdx*1.7)*54+Math.cos(x*.0115-bIdx*2.3)*22,cell=cellAt(x,wy)
    // Only here and there, so the hillside never looks ruled with lines.
    const t=Math.min(1,Math.max(0,(smooth(x,bIdx*911,330,85)-.52)*5))
    // Keep terraces strictly off roads, spurs, clearings, set-pieces & water.
    const ok=t>0&&(cell==='open'||cell==='border')&&!nearPath(x,wy,155)&&!MountainLedge.beside(x,wy)
    row.push({x,y:wy,t,ok,snow:ok&&!!bankPalette(biomeOf(x,wy)).snow})
   }
   // Thin out towards every end, also where a road or the snow line cuts the fold short.
   const RAMP=8
   for(let i=RAMP;i<row.length-RAMP;i++){
    const p=row[i];let near=p.ok?RAMP:0
    for(let k=1;k<RAMP&&k<near;k++)if([row[i-k],row[i+k]].some(q=>!q.ok||q.snow!==p.snow))near=k
    if(!near||span.length&&span.at(-1).snow!==p.snow)flush()
    if(near)span.push({x:p.x,y:p.y,t:Math.min(p.t,near/RAMP),snow:p.snow})
   }
   flush()
  }
  g.restore()
 }
 // Speed: only the roads close to a tile. Stroking every road in full for each tile took most of its time.
 function roadsHere(X,Y){
  const M=170,near=p=>p.x>X-M&&p.x<X+512+M&&p.y>Y-M&&p.y<Y+512+M
  const beside=(a,b)=>Math.max(a.x,b.x)>X-M&&Math.min(a.x,b.x)<X+512+M&&Math.max(a.y,b.y)>Y-M&&Math.min(a.y,b.y)<Y+512+M
  const main=wild.bankRoutes[0].pts,piece=new Path2D();let any=false,on=false
  for(let i=1;i<main.length;i++){
   if(!beside(main[i-1],main[i])){on=false;continue}
   if(!on)piece.moveTo(main[i-1].x,main[i-1].y);piece.lineTo(main[i].x,main[i].y);on=any=true
  }
  const spurs=wild.spurs.filter(({pts})=>pts.some((p,i)=>i?beside(pts[i-1],p):near(p)))
  return {path:piece,any,spurs}
 }
 // A whole tile now. A tile begun earlier shares the same sheets, so it has to start again.
 function render(X,Y){
  this.job=null
  let step;const it=this.paintTile(X,Y);do step=it.next();while(!step.done)
  return step.value
 }
 // One tile of ground, painted in steps, so terrain() can spread the next tile over several frames.
 // Never pause while a shared sheet (blendTile, underTile) is half used: only at the yields below.
 function* paintTile(X,Y){
 const K=wild?TILE_SHARP:1,tile=SeaMemory.canvas();tile.width=tile.height=512*K
 const g=tile.getContext('2d')
 g.scale(K,K);g.translate(-X,-Y)
 const south=wild?window.PaintedGround?.ready()?1:foothills.coverage(X,Y):0
 const theme=fieldTheme(id,X+256,Y+256),painted=south===1&&!!window.PaintedGround?.ready()   // the painted ground covers everything below it
 if(!painted){
 // Layer 1: Smooth seamless watercolor ground base (zero wallpaper grid!).
 g.fillStyle=wild&&(groundTex(g,'meadow')||tex(g,'grass',.72))||(wild?'#b3c191':themes[id][0]);g.fillRect(X,Y,512,512)
 if(wild&&blendTile){
  const bg=blendTile.getContext('2d')
  for(const b of firstMap.biomes){
   if(!b.tex||b.tex==='grass')continue
   const bx=b.u*edge/100,by=b.v*edge/100,rx=b.rx*edge/100*1.12,ry=b.ry*edge/100*1.12
   const line=MountainBorders.has(b.name)
   if(line&&!MountainBorders.touches(b.name,X,Y))continue
   if(!line&&(Math.abs(bx-(X+256))>rx+512||Math.abs(by-(Y+256))>ry+512))continue
   bg.save();bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,512,512)
   bg.translate(-X,-Y)
   if(b.tex==='snow'){
    // Fresh alpine powder snow is already seamless & non-grid!
    const pat=groundTex(bg,'drift')||tex(bg,'snow',.65)
    bg.fillStyle=pat||'#edf6fc';bg.fillRect(X,Y,512,512)
   }else{
    // Smooth watercolor base for bamboo/pine biomes (detail added via rotated organic splats below).
    bg.fillStyle=b.tex==='pine'&&groundTex(bg,'terrace')||b.ground||'#7d9472';bg.fillRect(X,Y,512,512)
   }
   const some=line?MountainBorders.mask(bg,b.name,X,Y):(ellipseMask(bg,bx,by,rx,ry,X,Y),true)
   bg.restore()
   if(some){g.drawImage(blendTile,X,Y);yield tile}
  }
 }
 yield tile
 // Layer 2: Organic rotated & flipped texture splats (moss mats, leaf-litter, pine needles, loam) with zero tiling grid!
 if(wild&&splatTile){
  for(let gy=Math.floor(Y/128)*128-128;gy<Y+640;gy+=128){
   yield tile
   for(let gx=Math.floor(X/128)*128-128;gx<X+640;gx+=128){
    const sx=gx+noise(gx,gy,611)*128,sy=gy+noise(gx,gy,612)*128
    const bm=biomeOf(sx,sy)
    const rad=64+noise(gx,gy,613)*68,ang=noise(gx,gy,614)*6.283,flip=noise(gx,gy,615)<.5
    // Speed: skip splats that land wholly outside this tile (they paint nothing here).
    if(sx+rad<X||sx-rad>X+512||sy+rad<Y||sy-rad>Y+512)continue
    if(bm.tex==='bamboo')splatTex(g,texArt.bamboo,sx,sy,rad,ang,flip,.48)
    else if(bm.tex==='pine'&&paintedGround('stone')){if(noise(gx,gy,616)<.3)splatTex(g,texArt.drift,sx,sy,rad,ang,flip,.5)}   // loose drifts, so the painting never looks repeated
    else if(bm.tex==='pine')splatTex(g,texArt.pine,sx,sy,rad,ang,flip,.46)
    else if(bm.path==='dirt'||bm.path==='blossom')splatTex(g,texArt.foothills,sx,sy,rad*.9,ang,flip,.24)
    else if(bm.tex==='snow'&&!texArt.drift?.naturalWidth)splatTex(g,texArt.snow,sx,sy,rad,ang,flip,.35)
   }
  }
 }
 const sheet=panels[id<5?0:1],k=id%5
 if(sheet.naturalWidth){
  g.save();g.globalAlpha=wild?.08:.46
  g.drawImage(sheet,k%2*512+2,Math.floor(k/2)*512+2,508,508,0,0,edge,edge)
  g.restore()
 }
 if(wild){
  yield tile
  paintGround(g,X,Y,noise,biomeOf,cellAt)
  yield tile
  }
  }
 if(wild){
  if(south!==1)paintMountainTerraces(g,X,Y)
  const fresh=!!window.PaintedGround?.ready();if(south&&!fresh)for(const _ of south===1?foothills.meadow(g,X,Y):foothills.mask(g,X,Y,ctx=>foothills.meadow(ctx,X,Y)))yield tile
  // Northern China vertical elevation biome washes (elliptical, staying strictly inside each belt).
  if(!painted)for(const b of firstMap.biomes){
   const bx=b.u*edge/100,by=b.v*edge/100,rx=b.rx*edge/100*1.1,ry=b.ry*edge/100*1.1
   if(MountainBorders.has(b.name)&&blendTile){
    if(!MountainBorders.touches(b.name,X,Y))continue
    const bg=blendTile.getContext('2d');bg.save();bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,512,512);bg.fillStyle=b.tint;bg.globalAlpha=.6;bg.fillRect(0,0,512,512)
    const some=MountainBorders.mask(bg,b.name,X,Y);bg.restore();if(some)g.drawImage(blendTile,X,Y);continue
   }
   if(Math.abs(bx-(X+256))>rx+512||Math.abs(by-(Y+256))>ry+512)continue
   g.save();g.translate(bx,by);g.scale(rx,ry)
   const wash=g.createRadialGradient(0,0,.12,0,0,1)
   wash.addColorStop(0,b.tint);wash.addColorStop(1,'#ffffff00')
   g.fillStyle=wash;g.fillRect((X-bx)/rx,(Y-by)/ry,512/rx,512/ry)
   g.restore()
  }
  // The painted meadow goes over the colour washes, so its whole tiles and its fading ones match.
  if(south&&fresh)for(const _ of south===1?foothills.meadow(g,X,Y):foothills.mask(g,X,Y,ctx=>foothills.meadow(ctx,X,Y)))yield tile
  yield tile
  const tileBiome=biomeOf(X+256,Y+256)
  for(let i=0,k=420;i<26&&!(fresh&&south)&&!paintedGround(tileBiome.path);i++){
   const gx=X+noise(X,Y,k++)*512,gy=Y+noise(X,Y,k++)*512,t=noise(X,Y,k++)
   if(tileBiome.detail==='blossom'||tileBiome.detail==='petals'){
    g.fillStyle=t<.65?'#f4b5c699':'#fff0f4aa'
    g.beginPath();g.ellipse(gx,gy,2.6+t*2,1.4+t,t*6,0,7);g.fill()
   }else if(tileBiome.detail==='pebbles'){
    g.fillStyle=t<.5?'#8f938777':'#b7b9ad88'
    g.beginPath();g.ellipse(gx,gy,3+t*4,1.8+t*2,t*4,0,7);g.fill()
   }else if(tileBiome.detail==='moss'){
    g.fillStyle=t<.55?'#3f6e4966':'#6e8c5877'
    g.beginPath();g.ellipse(gx,gy,5+t*8,2.5+t*4,t*5,0,7);g.fill()
   }else if(tileBiome.detail==='needles'){
    g.strokeStyle=t<.5?'#6e563888':'#4a5c3d88';g.lineWidth=1.1
    g.beginPath();g.moveTo(gx-4,gy-1);g.lineTo(gx+4,gy+2);g.stroke()
   }else if(tileBiome.detail==='granite'){
    if(t<.38){
     g.fillStyle='#eef7fcaa'
     g.beginPath();g.ellipse(gx,gy,8+t*14,4+t*6,t*3,0,7);g.fill()
    }else{
     g.fillStyle=t<.68?'#6f777a77':'#989fa166'
     g.beginPath();g.ellipse(gx,gy,6+t*11,3+t*5,t*3,0,7);g.fill()
    }
   }
  }
 }
 else for(let a=X-256;a<X+768;a+=128)for(let b=Y-256;b<Y+768;b+=128){
  const x=a+noise(a,b,1)*90,y=b+noise(a,b,2)*90
  const glow=g.createRadialGradient(x,y,0,x,y,155)
  glow.addColorStop(0,noise(a,b,3)>.45?'#ffe69940':'#12223350');glow.addColorStop(1,'#7da15100')
  g.fillStyle=glow;g.fillRect(x-155,y-155,310,310)
 }
 if(!wild)for(const n of nodes){
  if(Math.hypot(n.x-X,n.y-Y)>6500)continue
  const tint=g.createRadialGradient(n.x,n.y,40,n.x,n.y,5700)
  tint.addColorStop(0,fieldTheme(id,n.x,n.y)[0]+'ac');tint.addColorStop(1,'#ffffff00')
  g.fillStyle=tint;g.fillRect(X,Y,512,512)
 }
 let state=1+Math.floor(noise(X,Y,4)*1e9)
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 g.lineCap='round';g.lineJoin='round'
 if(!wild)for(const t of shrines){
  const n=nodes[t.from]
  g.beginPath();g.moveTo(n.x,n.y);g.quadraticCurveTo(t.x,n.y,t.x,t.y)
  g.setLineDash([4,14]);g.lineWidth=9;g.strokeStyle='#ffdf99aa';g.stroke();g.setLineDash([])
 }
 if(wild){
  if(south!==1){if(!underTile){underTile=document.createElement('canvas');underTile.width=underTile.height=512}const u=underTile.getContext('2d');u.clearRect(0,0,512,512);u.drawImage(tile,0,0,512,512)}
  const water=tex(g,'water',.45)
  SunkWater.paint(g,X,Y,water)
  yield tile
  if(!painted){
  const V=wild.village
  g.fillStyle='#a7865a';g.beginPath();g.ellipse(V.x,V.y,368,258,0,0,7);g.fill()
  g.fillStyle='#d9bb84';g.beginPath();g.ellipse(V.x,V.y,360,250,0,0,7);g.fill()
  g.fillStyle=tex(g,'sand',.5)||'#ecd39d';g.beginPath();g.ellipse(V.x,V.y,330,225,0,0,7);g.fill()
  for(let i=0,k=900;i<160;i++){
   const x=X+noise(X,Y,k++)*512,y=Y+noise(X,Y,k++)*512,t=noise(X,Y,k++)
   if(((x-V.x)/330)**2+((y-V.y)/225)**2>1)continue
   g.fillStyle=t<.45?'#dcbd85aa':t<.85?'#f7e3b5bb':'#c9a87499';g.beginPath();g.ellipse(x,y,3+t*8,1.5+t*3,t*9,0,7);g.fill()
  }
  const sand=tex(g,'sand',.5)||'#ecd39d'
  const snowTex=groundTex(g,'drift')||tex(g,'snow',.58)||'#edf6fc'
  for(const o of wild.courts){
   if(Math.abs(o.x-X-256)>510||Math.abs(o.y-Y-256)>455||window.PaintedGround?.own(o))continue
   // On the Pine Terrace the yards are paved like its road, with frost round the edge, not a white disc.
   const pal=biomeOf(o.x,o.y).path==='stone'?[[218,158,'#e6eee95c'],[202,143,'#7d877c88'],[196,137,tex(g,'pine',.58)||'#b6bbb4']]:o.snow?[[218,158,'#dcebf588'],[202,143,paintedGround('snowstone')?'#b9cbd866':'#9eb2c0'],[196,137,snowTex]]:[[218,158,'#81915b80'],[202,143,'#b19769'],[196,137,sand]]
   g.save();SunkWater.ashore(g,o,wild.riverLine)
   for(const [rx,ry,col] of pal){
    g.fillStyle=col;yardShape(g,o,rx,ry);g.fill()
   }
   g.restore()
  }
  const yard=wild.yard
  for(const [rx,ry,color] of [[265,191,'#82915d99'],[254,182,'#ba975e'],[246,175,tex(g,'sand',.55)||'#e7c485']]){
   g.fillStyle=color;g.beginPath();g.ellipse(yard.x,yard.y,rx,ry,0,0,Math.PI*2);g.fill()
  }
  }
  for(const f of wild.fords){
   if(f.bridged)continue
   let run=0
   for(let i=1;i<f.pts.length;i++){const p=f.pts[i-1],q=f.pts[i],l=Math.hypot(q.x-p.x,q.y-p.y);for(let t=(34-run%34)%34;t<l;t+=34){const x=p.x+(q.x-p.x)/l*t,y=p.y+(q.y-p.y)/l*t;if(wild.inWater(x,y,firstMap.riverWidth+40))sprite(g,'step'+(1+Math.floor((run+t)/34)%4),x,y+10,24)}run+=l}
  }

 }
 if(wild){
  yield tile
  const roads=roadsHere(X,Y)
  if(south!==1){for(const _ of paintTrail(g,X,Y,roads.path,pen,noise,biomeOf,blendTile,roads.spurs,wild.bankRoutes,wild,roads.any))yield tile;yield tile;groundEdges(g,X,Y,wild.bankRoutes,noise,wild,underTile,biomeOf)}
  yield tile
  if(south)for(const _ of south===1?foothills.trails(g,X,Y,wild,roads.path,roads.spurs):foothills.mask(g,X,Y,ctx=>foothills.trails(ctx,X,Y,wild,roads.path,roads.spurs)))yield tile
  yield tile
  // Yards again, over the round ends of their roads, so each road runs into the yard. Only the bare
  // earth is repainted, softly at its edge. The camps and the hamlet dress their own yards.
  const earth=(o,rx,ry,snow,paved)=>{
   const dirt=paved&&tex(g,'pine',.58)||snow&&groundTex(g,'drift')||tex(g,snow?'snow':'sand',snow?.58:.5)||(snow?'#edf6fc':'#ecd39d')
   g.save();SunkWater.ashore(g,o,wild.riverLine);g.fillStyle=dirt
   for(const [k,a] of [[1,.3],[.965,.4],[.93,.5],[.89,1]]){g.globalAlpha=a;if(rx===196)yardShape(g,o,rx*k,ry*k);else{g.beginPath();g.ellipse(o.x,o.y,rx*k,ry*k,0,0,7)}g.fill()}
   // A little snow has blown over the paving, thickest at one side.
   if(paved)for(const [x,y,w,h,a] of [[-.45,-.32,.62,.5,.7],[-.12,-.6,.5,.32,.55],[.5,.4,.55,.42,.65],[.08,.72,.42,.24,.5]]){
    g.save();g.globalAlpha=a;g.translate(o.x+x*rx,o.y+y*ry);g.scale(w*rx,h*ry)
    const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,'#eaf1f5');l.addColorStop(.5,'#eaf1f599');l.addColorStop(1,'#eaf1f500')
    g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
   }
   g.restore()
  }
  const yardNear=(o,x,y)=>Math.abs(o.x-X-256)<x+262&&Math.abs(o.y-Y-256)<y+262
  if(!painted&&yardNear(wild.village,330,225))earth(wild.village,330,225)
  if(!painted&&yardNear(wild.yard,200,140))earth(wild.yard,200,140)
  {const o=wild.features.find(f=>f.kind==='snow_yardgate');if(o&&yardNear({x:o.x,y:o.y-COURT.deep/2},COURT.half+30,COURT.deep/2+30))courtFloor(g,o,tex(g,'pine',.58))}
  for(const o of wild.courts){
   if(!yardNear(o,218,158)||window.PaintedGround?.own(o))continue
   earth(o,196,137,o.snow,biomeOf(o.x,o.y).path==='stone')
   for(const [i,dy] of [-3,30,66,98].entries())sprite(g,'step'+(i+1),o.x+Math.sin(i*3.5)*9,o.y+dy,22)
  }
  // The main road ends at the last camp: trodden snow instead of a cut-off strip.
  {const o=nodes.at(-1);if(yardNear(o,230,160)){const a=g.createRadialGradient(0,0,.2,0,0,1);a.addColorStop(0,'#f7fbffff');a.addColorStop(.45,'#f1f7fce6');a.addColorStop(1,'#edf5fc00')
   g.save();g.translate(o.x,o.y);g.scale(230,160);g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()}}
  if(!painted)stairLandings(g,X,Y,biomeOf)
  MountainLedge.paint(g,X,Y)
  // Carved mountain stone staircases with granite terrace-ledge shoulders (Mount Tai / Taihang step-faults).
  for(const st of wild.stairs||[]){
   if(Math.abs(st.x-(X+256))>st.len+320||Math.abs(st.y-(Y+256))>st.len+320)continue
   if(SunkWater.piece(g,2,st.x,st.y,st.a,st.len,st.w+34,biomeOf(st.x,st.y).snow||0))continue
   g.save();g.translate(st.x,st.y);g.rotate(st.a)
   // Layered granite cliff shoulders flaring out on both sides to mark the plateau drop.
   for(const side of [-1,1]){
    g.fillStyle='#3b424055';g.beginPath();g.ellipse(0,side*(st.w/2+26),st.len*.52,22,0,0,7);g.fill()
    g.fillStyle='#6c716a';g.beginPath();g.roundRect(-st.len/2-10,side*(st.w/2+6)-12,st.len+20,24,9);g.fill()
    g.fillStyle='#8c9189';g.beginPath();g.roundRect(-st.len/2-6,side*(st.w/2+6)-9,st.len+12,15,6);g.fill()
    // Low stone cheek walls flanking the steps.
    g.fillStyle='#53574f';g.beginPath();g.roundRect(-st.len/2-4,side*(st.w/2-2)-5,st.len+8,10,3);g.fill()
    g.fillStyle='#a8ab9d';g.beginPath();g.roundRect(-st.len/2-2,side*(st.w/2-2)-3,st.len+4,6,2);g.fill()
   }
   const stSnow=biomeOf(st.x,st.y).snow||0
   if(stSnow>=.4){
    for(const side of [-1,1]){
     g.fillStyle='rgba(240,248,255,'+(.45+stSnow*.42)+')'
     g.beginPath();g.roundRect(-st.len/2-8,side*(st.w/2+7)-9,st.len+16,13,6);g.fill()
    }
   }
   // Individual stone treads with riser shadows and sunlit edges (snow-dusted at high elevation).
   for(let sx=-st.len/2+4,k=0;sx<st.len/2-6;sx+=14,k++){
    g.fillStyle='#434640';g.fillRect(sx-1,-st.w/2+5,13,st.w-10)
    g.fillStyle=stSnow>=.5?(k%3===0?'#cfdbe3':k%3===1?'#e2eef5':'#bccbd4'):(k%3===0?'#bab7a8':k%3===1?'#c9c5b5':'#aba99b')
    g.beginPath();g.roundRect(sx,-st.w/2+6,11,st.w-12,2);g.fill()
    g.fillStyle=stSnow>=.5?'#ffffff99':'#ece9da48';g.fillRect(sx+1,-st.w/2+7,stSnow>=.5?5:3,st.w-14)
   }
   g.restore()
  }
 }
 else for(const [width,col] of [[98,'#1a1a2244'],[88,theme[2]],[81,theme[1]],[66,'#fff1b826'],[42,'#ffffff10']]){
  g.strokeStyle=col;g.lineWidth=width;g.stroke(path)
 }
 for(const b of [wild?.bridge,wild?.westBridge,...(wild?.footbridges||[])]){
  if(!b)continue
  if(Math.abs(b.x-(X+256))>b.len+300||Math.abs(b.y-(Y+256))>b.len+300)continue
  if(SunkWater.piece(g,b===wild?.westBridge?0:1,b.x,b.y,b.a,b.len,b.w+(b===wild?.bridge?14:6)))continue
  g.save();g.translate(b.x,b.y);g.rotate(b.a)
  if(b.wood){
   // Western Bamboo-Grove Wooden Footbridge.
   g.fillStyle='#5c3b1e';g.beginPath();g.roundRect(-b.len/2,-b.w/2+6,b.len,b.w-12,6);g.fill()
   for(let x=-b.len/2+3,k=0;x<b.len/2-3;x+=13,k++){
    const lift=Math.cos(x/b.len*Math.PI)*6
    g.fillStyle=k%3===0?'#b98450':k%3===1?'#c8935c':'#ad7746'
    g.beginPath();g.roundRect(x,-b.w/2+10-lift*.2,11,b.w-20,2.5);g.fill()
    g.fillStyle='#ffe3b030';g.fillRect(x+1.5,-b.w/2+12,8,2.5)
    g.fillStyle='#5a381c66';g.fillRect(x+10,-b.w/2+10,1.2,b.w-20)
   }
  }else{
   // Grand Carved Stone Arch Bridge over the Jade River (matches the island map).
   g.fillStyle='rgba(20,38,44,0.34)';g.beginPath();g.roundRect(-b.len/2+4,-b.w/2+10,b.len,b.w-10,8);g.fill()
   g.fillStyle='#5e6560';g.beginPath();g.roundRect(-b.len/2,-b.w/2+5,b.len,b.w-10,7);g.fill()
   for(let x=-b.len/2+4,k=0;x<b.len/2-4;x+=16,k++){
    const lift=Math.cos(x/b.len*Math.PI)*9
    g.fillStyle=k%3===0?'#b6b5a7':k%3===1?'#c5c4b6':'#a6a79b'
    g.beginPath();g.roundRect(x,-b.w/2+10-lift*.22,14,b.w-20,2.5);g.fill()
    g.fillStyle='#f4f2e450';g.fillRect(x+2,-b.w/2+12-lift*.22,10,3)
    g.fillStyle='#4a504b66';g.fillRect(x+13,-b.w/2+10-lift*.22,1.5,b.w-20)
   }
  }
  g.restore()
  const ux=Math.cos(b.a),uy=Math.sin(b.a),nx=-uy,ny=ux
  for(const side of [-1,1]){
   const pts=[]
   for(let t=-b.len/2+6;t<=b.len/2-6+.1;t+=(b.len-12)/5){
    const lift=Math.cos(t/b.len*Math.PI)*(b.wood?8:12)
    pts.push([b.x+ux*t+nx*side*(b.w/2-8),b.y+uy*t+ny*side*(b.w/2-8),lift])
   }
   if(b.wood){
    for(const [x,y,l] of pts){g.fillStyle='#4a2d16';g.fillRect(x-3,y-20-l,6,20+l);g.fillStyle='#8a5a30';g.fillRect(x-2,y-19-l,2,18+l)}
    for(const [dy,col,wid] of [[-18,'#4a2d16',5],[-18,'#a26c3c',2.5],[-9,'#4a2d16',4],[-9,'#93603a',2]]){
     g.strokeStyle=col;g.lineWidth=wid;g.beginPath();pts.forEach(([x,y,l],i)=>i?g.lineTo(x,y+dy-l):g.moveTo(x,y+dy-l));g.stroke()
    }
   }else{
    for(const [x,y,l] of pts){g.fillStyle='#595e59';g.fillRect(x-4,y-22-l,8,22+l);g.fillStyle='#c9c8ba';g.fillRect(x-3,y-21-l,3,20+l);g.fillStyle='#deddd0';g.beginPath();g.arc(x,y-23-l,3.6,0,7);g.fill()}
    for(const [dy,col,wid] of [[-20,'#595e59',6],[-20,'#c6c5b7',3],[-10,'#595e59',4.5],[-10,'#b4b4a6',2.2]]){
     g.strokeStyle=col;g.lineWidth=wid;g.beginPath();pts.forEach(([x,y,l],i)=>i?g.lineTo(x,y+dy-l):g.moveTo(x,y+dy-l));g.stroke()
    }
   }
  }
 }
 if(!wild)for(let j=0;j<1750;j++){
  const x=X+rand()*512,y=Y+rand()*512
  g.fillStyle=rand()<.55?'#ffffc440':'#483f212c'
  g.beginPath();g.ellipse(x,y,rand()*4+1,rand()*1.6+.5,rand(),0,7);g.fill()
 }
 if(id===2||id===9||id===3){
  g.setLineDash([2,19]);g.lineWidth=78;g.strokeStyle='#48231234';g.stroke(path);g.setLineDash([])
 }
 if(id===8){
  const a=nodes[4],b=nodes[5]
  g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  const len=Math.hypot(b.x-a.x,b.y-a.y)
  g.fillStyle='#6d422b';g.fillRect(0,-45,len,90)
  g.fillStyle='#be8952';for(let x=0;x<len;x+=15)g.fillRect(x,-43,13,86)
  g.fillStyle='#efc178';for(const y of [-41,41])g.fillRect(0,y,len,3)
  g.restore()
 }
 yield tile
 if(wild){for(const _ of foothills.slope(g,X,Y,wild,shrines))yield tile;southCamp.ground(g,wild,X,Y);if(window.PeachValley)PeachValley.ground(g,wild,X,Y);if(window.MonkeyVillage)for(const _ of MonkeyVillage.ground(g,wild,X,Y))yield tile}
 yield tile
 if(wild?.forts)FortArt.ground(g,wild,X,Y);const trees=scatter(X,Y);let drawn=0
 yield tile
 trees.sort((a,b)=>a.y-b.y)
 for(const o of trees){
  if(o.mv){MonkeyVillage.shadow(g,o);continue}
  if(o.fort||o.pv)continue;if(++drawn%14===0)yield tile;if(wild&&o.kind!==5&&o.kind!==7){
   const ob=biomeOf(o.x,o.y),sn=ob.snow>=.5
   // Single soft, feathered dappled canopy shadow (no harsh double-oval sticker rings).
   const sx=o.x+o.size*.18,sy=o.y+o.size*.03,rx=o.size*.58,ry=o.size*.22
   g.save();g.translate(sx,sy);g.scale(1,ry/rx)
   const sg=g.createRadialGradient(0,0,rx*.12,0,0,rx)
   sg.addColorStop(0,sn?'rgba(72,98,124,0.34)':'rgba(26,40,28,0.34)')
   sg.addColorStop(.62,sn?'rgba(72,98,124,0.16)':'rgba(26,40,28,0.16)')
   sg.addColorStop(1,'rgba(0,0,0,0)')
   g.fillStyle=sg;g.beginPath();g.arc(0,0,rx,0,7);g.fill()
   g.restore()
   // Cluster micro-detail (moss tufts, pebbles, petals, needles or snow pillows) tightly around trunk/boulder base.
   const bx=Math.floor(o.x/16),by=Math.floor(o.y/16)
   const nBase=o.size>70?5:3
   for(let m=0;m<nBase;m++){
    const a=noise(bx,by,900+m)*6.28,dist=(.14+noise(bx,by,910+m)*.24)*o.size
    const mx=o.x+Math.cos(a)*dist,my=o.y-2+Math.sin(a)*dist*.42,r=2+noise(bx,by,920+m)*3.2
    if(sn&&paintedGround('snowstone'))continue
    if(sn){
     g.fillStyle='rgba(250,253,255,0.72)';g.beginPath();g.ellipse(mx,my,r*1.8,r*.9,a,0,7);g.fill()
    }else if(ob.path==='blossom'){
     g.fillStyle=m%2?'rgba(246,178,198,0.72)':'rgba(104,132,70,0.46)'
     g.beginPath();g.ellipse(mx,my,r*1.2,r*.65,a,0,7);g.fill()
    }else if(ob.path==='stone'){
     g.strokeStyle='rgba(128,84,50,0.52)';g.lineWidth=1.1;g.beginPath();g.moveTo(mx-r,my);g.lineTo(mx+r,my+1.5);g.stroke()
    }else{
     g.fillStyle=m%2?'rgba(78,108,58,0.48)':'rgba(154,152,138,0.52)'
     g.beginPath();g.ellipse(mx,my,r*1.2,r*.68,a,0,7);g.fill()
    }
   }
  }else{
   g.fillStyle='#102b2350';g.beginPath();g.ellipse(o.x,o.y-4,o.size*.39,o.size*.12,0,0,7);g.fill()
  }
  if(o.glow){const l=g.createRadialGradient(o.x,o.y-30,10,o.x,o.y-30,130);l.addColorStop(0,'#fff3b066');l.addColorStop(1,'#fff3b000');g.fillStyle=l;g.fillRect(o.x-130,o.y-160,260,260)}
  if(!(wild&&isTall(o))){const look=rockLook(o);sprite(g,String(look).startsWith('snowrock_')?look:o.kind,o.x,o.y,o.size,o.flip)}
 }
 yield tile
 if(wild)mountainArt.ground(g,wild.falls,X,Y)
 if(!wild)for(const t of shrines){   // on the first map they are in prayer-shrines.js
  g.fillStyle='#c1ac70';g.beginPath();g.ellipse(t.x,t.y,56,22,0,0,7);g.fill()
  sprite(g,themes[id][5],t.x,t.y,107)
 }
 g.fillStyle='#152c336e'
 if(X<0||X+512>edge||Y<0||Y+512>edge){
  g.beginPath();g.rect(X,Y,512,512);g.rect(0,0,edge,edge);g.fill('evenodd')
 }
 return tile
 }
 if(wild)wild.life=planTrailLife(nodes,wild,cellAt,groups,noise,biomeOf)
 nodes.forEach((n,i)=>n.pack=makePack(n,i+1,level))
 // Painted leaders. Looks only: their health and attacks match the rest of the pack.
 if(wild){
  if(nodes[4]?.pack[0])nodes[4].pack[0].skin='BriarStalker'
  // Havoc fights alone: his three bodyguards hold the yards in front of him (snow-camp.js).
  if(nodes[9])nodes[9].pack.length=1
 }
 const tiles=new Map(),land={id,nodes,peaches,shrines,layout:wild&&layoutTile,paintTile,render,tiles,wild,biomeOf:wild&&biomeOf,folk:wild&&{npcs:wild.npcs,net:wild.net},warm:wild&&warm,solid,tall:wild&&tall,cellAt:wild&&cellAt,origin:{x:origin.x,y:origin.y+178}}
 // Fresh pictures arrived: a half-painted tile starts again too.
 tiles.clear=()=>{land.job=null;for(const t of tiles.values())t.width=0;Map.prototype.clear.call(tiles)}   // width 0 gives the memory back at once; an iPhone allows canvases only so much
 // Lay the scenery out again (snow-camp.js, when a map was already open before that file had loaded).
 // Forget the scenery of one stretch only (monkey-village.js, when the village changes its look).
 land.forget=(x0,y0,x1,y1)=>{for(const m of [layouts,blockers])for(const k of [...m.keys()]){const [i,j]=k.split(',').map(Number);if(i*512<x1&&i*512+512>x0&&j*512<y1&&j*512+512>y0)m.delete(k)}tallKey=''}
 land.relayout=()=>{layouts.clear();blockers.clear();tallKey='';tiles.clear()}
 return land
}
// Quiet stretches on Flower-Fruit Mountain. Only the three fruit IDs persist.
const waysideStories=[
 {segment:2,id:70,line:'The troop saved you the first peach.'},
 {segment:4,id:71,line:'A small handprint marks the stone.'},
 {segment:7,id:72,line:'A voice in the leaves calls you King.'}
]
function planTrailLife(nodes,w,cellAt,groups,noise,biomeOf){
 const sites=[],props=[...w.features,...Array.from(groups.values()).flat()]
 function clear(x,y){
  return cellAt(x,y)==='verge'&&!w.inWater(x,y,240)&&
   !w.keep.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+65)&&
   !w.clearings.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+45)&&
   !props.some(p=>Math.abs(x-p.x)<p.size*.58+42&&y>p.y-p.size-36&&y<p.y+40)
 }
 for(let i=0;i<nodes.length-1;i++){
  const a=nodes[i],b=nodes[i+1],len=Math.hypot(b.x-a.x,b.y-a.y)
  const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len
  function place(t,key,story){
   for(let j=0;j<14;j++){
    const d=t+Math.ceil(j/2)*(j%2?1:-1)*57
    if(d<465||d>len-465||roamSegments.includes(i)&&Math.abs(d-len/2)<650)continue
    const tx=a.x+ux*d,ty=a.y+uy*d
    for(const side of [1,-1]){
     const offset=(noise(i,key,193)<.5?side:-side)*(story?126:109+noise(i,key,195)*17)
     const x=tx-uy*offset,y=ty+ux*offset
     if(!clear(x,y)||sites.some(o=>Math.hypot(o.x-x,o.y-y)<740))continue
     if(story&&[.4,.6,.8].some(f=>cellAt(tx-uy*offset*f,ty+ux*offset*f)==='water'))continue
     if(story||key%3===0)sites.push({x,y,tx,ty,segment:i,kind:story?'fruit':'wings',story,seed:noise(i,key,196)*6})   // the other animals are in wildlife.js
     return
    }
   }
  }
  const story=waysideStories.find(o=>o.segment===i)
  if(story)place(len*.53,0,story)
  // Vary sighting distances and leave the middle of each patrol route alone.
  const count=Math.round(len/1450)
  for(let k=0;k<count;k++)place(len*(k+.36+.28*noise(i,k,198))/count,k+1)
 }
 // The flower beds in the four courts and village attract butterflies.
 for(const p of w.features){
  if(p.kind==='pinkflowers'||p.kind==='yellowflowers')
   sites.push({x:p.x,y:p.y,kind:'wings',seed:noise(p.x,p.y,201)*6})
 }
 // Pairs of fish stay in the channel beside the crossing, away from its deck.
 const crossings=[w.bridge,...w.fords.map(f=>f.crossing).filter(q=>w.inRiver(q.x,q.y))]   // no fish in the shallow streams
 for(const p of crossings)for(const side of [-1,1]){
  const x=p.x+side*119
  for(let d=0;d<155;d+=4){
   const y=p.y+(d%8?1:-1)*d
   if(!w.inWater(x,y,20))continue
   sites.push({x,y,side,kind:'fish',seed:side*2})
   break
  }
 }
 return sites
}
function trailLifeTick(r){
 for(const o of r.land.wild.life){
  const dx=o.x-r.px,dy=o.y-r.py
  if(Math.abs(dx)>340||Math.abs(dy)>340){o.start=null;o.read=false;continue}
  const d=Math.hypot(dx,dy)
  if(o.kind==='wings')continue
  if(o.story){
   if(d>65)o.read=false
   if(d>32||r.travel.auto||r.collected.includes(o.story.id))continue
   const gain=Math.min(12,Math.max(0,stats.hp-r.hp))
   if(!gain&&o.read)continue
   o.read=true
   if(gain){r.hp+=gain;r.collected.push(o.story.id);saveQuest(r)}
   r.message=o.story.line+(gain?'  +'+gain+' HP':'')
   r.notice=r.time+3.6
  }else if(o.start==null&&d<144){
   o.start=r.time;o.dir=dx>=0?1:-1
  }
 }
}
function trailFish(x,y,t,side,age){
 const u=Math.min(1,age/1.1)
 c.save();c.translate(x,y);c.scale(side,1)
 if(age>=0&&age<1.5){
  c.strokeStyle='rgba(224,255,248,'+(.7*(1-age/1.5))+')';c.lineWidth=1.6
  c.beginPath();c.ellipse(0,0,6+age*21,3+age*9,0,0,7);c.stroke()
 }
 c.globalAlpha=age<0?.78:.78*(1-u)
 for(let i=0;i<2;i++){
  c.save();c.translate(Math.sin(t+i)*8+u*27-i*13,Math.cos(t*2+i)*2+i*8-4)
  c.rotate(.12*Math.sin(t*6+i))
  c.fillStyle=i?'#225469':'#e89653'
  c.beginPath();c.ellipse(0,0,9,3.6,0,0,7);c.fill()
  c.beginPath();c.moveTo(-6,0);c.lineTo(-13,-4);c.lineTo(-13,4);c.fill()
  circle(3,0,2,'#fff5cc');c.restore()
 }
 c.restore()
}
// One painted wing pair of each colour, drawn once and mirrored: inked edge, lighter middle, pale spots.
const butterflies=[]
function butterfly(i){
 if(butterflies[i])return butterflies[i]
 const s=SeaMemory.canvas();s.width=40;s.height=64;const g=s.getContext('2d');g.scale(4,4);g.translate(0,8)
 const [edge,body,light]=i?['#5a230f','#e8782c','#ffc35c']:['#6b5a48','#fff3cf','#ffffff']
 for(const [k,col] of [[1,edge],[.8,body],[.42,light]]){
  g.fillStyle=col
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(2*k,-8*k,10*k,-9*k,9.4*k,-4.6*k);g.bezierCurveTo(9*k,-1*k,4*k,.6*k,0,0);g.fill()
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(5*k,-.6*k,8.4*k,2*k,6.6*k,5.4*k);g.bezierCurveTo(5*k,8*k,1.4*k,5*k,0,0);g.fill()
 }
 g.fillStyle='#fffbe8';for(const [x,y] of [[8,-6],[8.3,-4.2],[5.9,5]]){g.beginPath();g.arc(x,y,.5,0,7);g.fill()}
 return butterflies[i]=s
}
function trailWings(x,y,t,distance){
 const lift=Math.max(0,1-distance/125)*30
 const hour=mountainTime.hour
 const dark=Math.min(1,Math.max(0,(Math.abs(hour-12)-5)/2))
 c.save()
 for(let i=0;i<2;i++){
  const phase=t*1.4+i*3.1
  const px=x+Math.cos(phase)*(18+lift*.55),py=y-21-lift+Math.sin(phase*1.7)*10
  c.globalAlpha=1-dark
  const wing=1+Math.abs(Math.sin(t*10+i))*4
  const art=butterfly(i),turn=Math.sin(phase*.9)*.35
  c.save();c.translate(px,py);c.rotate(turn)
  for(const side of [-1,1]){c.save();c.scale(side*wing/5,1);c.drawImage(art,0,-8,10,16);c.restore()}
  c.strokeStyle='#2b1c14';c.lineWidth=1.5;c.lineCap='round';c.beginPath();c.moveTo(0,-3);c.lineTo(0,4);c.stroke()
  c.lineWidth=.6;c.beginPath();c.moveTo(0,-3);c.lineTo(-2.2,-6.4);c.moveTo(0,-3);c.lineTo(2.2,-6.4);c.stroke()
  c.restore()
  if(dark){
   c.globalAlpha=dark*(.65+.35*Math.sin(phase*2))
   c.drawImage(goldLight,px-15,py-15,30,30)
   circle(px,py,1.9,'#fff7bc')
  }
 }
 c.restore()
}
// Keep the guide spark legible after the indigo wash. No offscreen gradients.
function peachLight(o,r,cy,strength){
 const x=o.x-r.px+200,y=o.y-r.py+cy,t=r.time+o.seed
 const f=(t*.48)%1,dx=(o.tx-o.x)*.74,dy=(o.ty-o.y)*.74
 const sx=x+dx*(1-f)+Math.sin(t*6)*4,sy=y+dy*(1-f)-19-Math.sin(f*Math.PI)*14
 c.save()
 c.globalAlpha=.22+.32*strength
 c.drawImage(goldLight,x-44,y-59,88,88)
 c.globalAlpha=Math.sin(Math.PI*f)
 c.drawImage(goldLight,sx-26,sy-26,52,52)
 circle(sx,sy,3.2,'#fff9be');circle(sx+3,sy-4,2,'#cffff6')
 c.restore()
}
function trailLifeView(r,cy,h){
 for(const o of r.land.wild.life){
  const x=o.x-r.px+200,y=o.y-r.py+cy
  if(x< -160-gameHUD.wing||x>560+gameHUD.wing||y< -100||y>h+160)continue
  const t=r.time+o.seed,age=o.start==null?-1:r.time-o.start
  if(o.story){
   if(r.collected.includes(o.story.id))continue
   sprite(c,8,x,y+Math.sin(t*3)*3,29)
  }else if(o.kind==='wings'){
   trailWings(x,y,t,Math.hypot(o.x-r.px,o.y-r.py))
  }else if(o.kind==='fish'){
   if(age<1.5)trailFish(x,y,t,o.side,age)
  }
 }
}

// Optional first-map stops. Coordinates are local to the authored landmark.
// IDs 120–131 are independent of wave, NPC offers and the existing secrets.
const jadeIds=[120,124,129,130]
function trailStops(m){
 const w=m.wild,peach=w.courts[0],[bamboo,pine,cherry]=w.courts.slice(6,9)   // the halls beside the main road
 const altar=w.bells
 const sign=w.features.find(o=>o.kind==='signpost'&&dist(o,m.nodes[4])<700)||{x:m.nodes[4].x-160,y:m.nodes[4].y+80}
 const spots=[]
 function add(id,base,dx,dy,kind,name,action,hint){
  spots.push({id,x:base.x+dx,y:base.y+dy,kind,name,action,hint})
 }
 add(120,peach,196,-46,'chest','Peach Court','Open chest','At the River Hamlet, over the river and west of the main bridge. Search beside the hall.')
 add(121,w.bridge,-132,153,'herb','South bank mint','Gather mint','Look for blue flowers on the southwest bank of the bridge.')
 add(122,w.bridge,-207,-108,'herb','North bank mint','Gather mint','Cross the bridge and follow the north bank west, below the cherry tree.')
 add(123,w.bridge,175,184,'patient','The limping scout','Help scout','A scout rests on the south bank, just east of the main bridge.')
 add(124,bamboo,-138,-66,'chest','Bamboo Court','Open chest','At the bamboo hall south-east of Jade Falls. Look by its west wall.')
 add(125,altar,0,36,'bells','Three echoes','Ring chimes','At the small bell shrine beside the road, north of the main bridge.')
 add(126,w.stone,94,-29,'spirit','The moon’s guest','Visit spirit','At the stone you were born from, west of Smoldering Foothill. Visit after dusk.')
 add(127,sign,-54,26,'bundle','The rustling pack','Inspect pack','A traveller dropped a pack by a signpost, south-west of Jade Falls.')
 add(128,w.yard,-45,136,'walker','The orchard keeper','Talk to keeper','He walks along the south side of the Bamboo Dojo.')
 add(129,pine,136,-69,'guardian','Pine Court','Inspect seal','A guardian keeps watch beside a hall among the pines, in the north-west.')
 add(130,cherry,-135,-68,'chest','Blossom Court','Open chest','In a snowy courtyard in the far north, beside the east road.')
 add(131,w.village,-160,-190,'fruit','Village orchard','Pick peach','Look below the peach tree beside the big hall in the monkey village.')
 return spots
}
function thirdWatch(){return mountainTime.hour>=23||mountainTime.hour<1}
function trailNight(){return mountainTime.hour>=18||mountainTime.hour<6}
function trailNear(r){
 if(!r?.travel||r.travel.full||r.travel.auto||r.trial||!r.stops)return
 return r.stops.find(o=>!r.collected.includes(o.id)&&inReach(r,o,78))
}
function trailTick(r){
 const keeper=r.stops.find(o=>o.kind==='walker')
 if(keeper&&!inReach(r,keeper,84))keeper.x=r.land.wild.yard.x-45+Math.sin(r.time*.56)*78
 if(r.pin&&inReach(r,r.pin,78))r.pin=null
}
function trailPause(){
 active=false;drag=null;keys.clear()
 run.travel.auto=false;run.travel.path=null
 deck();paint()
}
function trailCard(kicker,title,line,buttons){
 panel.innerHTML='<div class="journeyCard"><small>'+kicker+'</small><h2>'+title+'</h2><p>'+line+'</p><div></div></div>'
 const row=panel.firstChild.lastChild
 for(const [label,fn,gold] of buttons){
  const b=document.createElement('button')
  b.textContent=label;b.onclick=fn
  if(gold)b.className='gold'
  row.append(b)
 }
}
function trailResume(){startFight()}
function trailJournal(){window.Logbook?.open('finds')}
function trailReward(r,o){
 if(r.collected.includes(o.id))return
 r.collected.push(o.id);r.pin=r.pin===o?null:r.pin
 let text=o.name+' · Complete',heal=0,bonus=0
 if(jadeIds.includes(o.id)){
  const n=jadeIds.filter(has).length
  text='Jade fragment · '+n+'/4'
  if(n===4){text='Jade crown restored';bonus=5}
 }else if(o.kind==='herb')text='River mint · '+[121,122].filter(has).length+'/2 for the scout'
 else if(o.kind==='patient'){text='Scout rescued';bonus=3;heal=25}
 else if(o.kind==='bells'){text='Chimes in harmony';bonus=2}
 else if(o.kind==='spirit'){text='Moon blessing';bonus=3}
 else if(o.kind==='walker'){text='Keeper’s blessing';bonus=1}
 else if(o.kind==='bundle'){text='Pack recovered';bonus=2}
 else {text='Orchard peach';heal=30}
 if(!freeMode&&r.land.route&&(o.id===127||o.id===128)){
  const id=o.id===127?'ginseng':'berries'
  db.satchel[id]+=o.id===127?1:2
  text+=o.id===127?' · +1 ginseng':' · +2 berries'
 }
 if(bonus){r.power*=1+bonus/100;text+=' · +'+bonus+'% power'}
 const gain=Math.min(heal,Math.max(0,stats.hp-r.hp))
 if(gain){r.hp+=gain;text+=' · +'+gain+' HP'}
 r.message=text;r.notice=r.time+3.5
 saveQuest(r)
 // Mint and jade show their own card instead of the line of text.
 const key=o.kind==='herb'?'mint':jadeIds.includes(o.id)&&!jadeIds.every(has)?'jade':''
 if(key&&satchel.got(key))r.notice=0
}
function trailEncounter(o){
 const r=run,boss=o.kind==='guardian'
 if(trailNear(r)!==o)return
 const foes=roamFoes(boss?1:2,boss?165:32)
 for(const [i,f] of foes.entries()){
  f.x=o.x+(boss?0:i?32:-32);f.y=o.y+14
  if(boss)Object.assign(f,{slot:3,boss:true,featured:true,kind:1,t:1.25})
 }
 active=true;panel.innerHTML='';last=performance.now()
 engageRoam(r,{cx:o.x,cy:o.y,name:boss?'Pine Warden':'Pack thieves',stop:o,foes})
 focusHUD()
}
function trailVisit(o){
 if(!o||trailNear(run)!==o)return
 const r=run
 trailPause()
 function finish(){
  if(trailNear(r)===o)trailReward(r,o)
  trailResume()
 }
 function offer(line,label,fn=finish){
  const buttons=label?[[label,fn,true]]:[]
  buttons.push(['Leave',trailResume])
  trailCard('TRAIL DISCOVERY',o.name,line,buttons)
 }
 switch(o.kind){
 case 'herb':case 'chest':return finish()
 case 'fruit':return r.hp>=stats.hp?offer('Your health is full. Leave this peach for your return.'):finish()
 case 'patient':{
  const n=[121,122].filter(has).length
  return n===2?offer('“Two sprigs! Crush them together and I can walk home.” Heal up to 25 HP and gain 3% power.','Bandage ankle'):
   offer('“I slipped on the stones. Bring me one sprig of river mint from each bank, west of the bridge.” Found '+n+'/2.', 'Pin missing mint',()=>{r.pin=r.stops.find(p=>p.kind==='herb'&&!has(p.id));trailResume()})
 }
 case 'walker':return offer('“Four halls, four fragments. The last piece you find will mend the jade crown. Take my blessing for the road.”','Accept · +1% power')
 case 'spirit':return trailNight()?offer('“I remember the day your stone split. Even now the mountain knows your footsteps.”','Receive moon blessing'):
  offer('A pale flame sleeps by the stone. Wait here until dusk to meet the spirit.','Rest until dusk',()=>{mountainTime.set('dusk');trailVisit(o)})
 case 'guardian':return offer('The Pine Warden stirs beneath the seal. Defeat it to claim this jade fragment. You can retreat and try again.','Challenge warden',()=>trailEncounter(o))
 case 'bundle':return offer('A torn travel pack rattles beside the sign. Thieves may still be nearby.','Search pack',()=>Math.random()<.55?trailEncounter(o):finish())
 case 'bells':{
  const notes=['Rain','River','Sea']
  function ring(n,miss=false){
   const buttons=[2,0,1].map(j=>[notes[j],()=>j!==n?ring(0,true):n===2?finish():ring(n+1)])
   buttons.push(['Leave',trailResume])
   trailCard('SHRINE · '+n+'/3',o.name,'“I fall from a cloud, run through a valley, then join the tide.”<br>'+(miss?'The echo fades. Try again.':notes.slice(0,n).join(' → ')||'Ring the three bells in order.'),buttons)
  }
  ring(0)
 }
 }
}
function jadeChest(sealed){
 const wood=c.createLinearGradient(0,-36,0,0)
 wood.addColorStop(0,'#f4a44d');wood.addColorStop(.36,'#973b20');wood.addColorStop(1,'#49181b')
 c.lineWidth=2;c.strokeStyle='#4b2617';c.fillStyle=wood
 c.beginPath();c.roundRect(-23,-35,46,34,[10,10,4,4]);c.fill();c.stroke()
 c.fillStyle='#582317';c.fillRect(-22,-20,44,4)
 c.fillStyle='#e6aa4d'
 for(const x of [-19,13]){c.fillRect(x,-31,5,29);c.fillStyle='#fff1ab';c.fillRect(x,-31,1,24);c.fillStyle='#e6aa4d'}
 c.fillRect(-23,-19,46,2);c.fillRect(-21,-4,42,2)
 c.fillStyle='#ffc85d';c.fillRect(-5,-22,10,11)
 circle(0,-17,3,sealed?'#ff603b':'#63ffdd')
 c.fillStyle='#fff4be';c.fillRect(-14,-33,25,1)
 if(sealed){c.font='bold 14px serif';c.textAlign='center';c.fillText('封',0,-37)}
}
const PICKUPS=['herb','chest','bundle','fruit']
function drawTrailStops(r,cy,h){
 for(const o of r.stops){
  const x=o.x-r.px+200,y=o.y-r.py+cy
  if(has(o.id)||x< -48-gameHUD.wing||x>448+gameHUD.wing||y<30||y>h+65)continue
  const t=r.time*2+o.id,bob=Math.sin(t)*3
  c.save();c.translate(x,y)
  if(o.kind!=='bells'){c.fillStyle='#1c311d55';c.beginPath();c.ellipse(0,0,25,6,0,0,Math.PI*2);c.fill()}
  switch(o.kind){
  case 'chest':case 'guardian':jadeChest(o.kind==='guardian');break
  case 'walker':case 'patient':
   {const near=inReach(r,o,84),hurt=o.kind==='patient'
    Troop.draw(c,hurt?'scout':'keeper',0,5,{face:r.px<o.x?-1:1,time:r.time,walk:hurt||near?0:r.time*8,special:hurt||near})}
   break
  case 'fruit':sprite(c,8,0,bob,37);break
  case 'spirit':
   c.drawImage(spiritLight,-56,-82,112,112)
   circle(0,-24+bob,trailNight()?11:5,'#aaffeb')
   if(trailNight())for(const dx of [-4,4])circle(dx,-24+bob,1.8,'#155052')
   break
  case 'bundle':
   c.fillStyle='#934421';c.beginPath();c.ellipse(0,-13,19,14,0,0,Math.PI*2);c.fill()
   c.fillStyle='#e8ac57';c.fillRect(-15,-20,30,3);c.fillRect(-3,-27,5,25)
   c.fillStyle='#6a391f';c.fillRect(-8,-30,16,7);break
  case 'bells':c.translate(0,-72);break   // the shrine itself is in prayer-shrines.js, the sign floats over its roof
  case 'herb':
   for(let j=-2;j<=2;j++){
    c.save();c.rotate(j*.49+.06*Math.sin(t+j))
    c.fillStyle=j%2?'#216e53':'#429a59';c.beginPath();c.ellipse(0,-14,5,16,0,0,Math.PI*2);c.fill()
    for(let k=0;k<4;k++)circle(Math.cos(k*1.57)*4,-28+Math.sin(k*1.57)*4,3,'#8ffafa')
    circle(0,-28,2,'#ffdb7c');c.restore()
   }
  }
  c.fillStyle='#b5fff0';c.strokeStyle='#14392f';c.lineWidth=2
  c.beginPath();c.moveTo(0,-66+bob);c.lineTo(6,-58+bob);c.lineTo(0,-50+bob);c.lineTo(-6,-58+bob);c.closePath();c.fill();c.stroke()
  c.restore()
  if(PICKUPS.includes(o.kind))glint(r,o,x+12,y-(o.kind==='herb'?30:34))
 }
}
// The twinkle on things that can be picked up. Only close by, one small ready-made picture each.
const glintStar=(()=>{
 const pic=document.createElement('canvas');pic.width=pic.height=96
 const g=pic.getContext('2d'),l=g.createRadialGradient(48,48,0,48,48,30)
 l.addColorStop(0,'#fff6c8cc');l.addColorStop(1,'#ffe28a00');g.fillStyle=l;g.fillRect(0,0,96,96)
 g.translate(48,48);g.fillStyle='#fffdf0';g.beginPath()
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.moveTo(0,-44);g.quadraticCurveTo(3,-3,44,0);g.lineTo(0,0);g.lineTo(0,-44)}
 g.fill();return pic
})()
function glint(r,o,x,y){
 const d=Math.hypot(o.x-r.px,o.y-r.py),near=Math.min(1,(GLINT_NEAR-d)/110);if(near<=0)return
 if(d<GLINT_NEAR*.6)r.pickupAt=r.time   // first-tips.js explains it the first time
 const beat=((r.time||0)*.55+(o.x%97)/97)%1,k=beat<.45?Math.sin(beat/.45*Math.PI):0;if(k<.03)return   // a flash, then a rest
 const size=16+20*k
 c.save();c.globalAlpha=near*k;c.drawImage(glintStar,x-size/2,y-size/2,size,size);c.restore()
}
function trailCompass(r,cy){
 const o=r.pin
 if(!o||has(o.id))return
 const dx=o.x-r.px,dy=o.y-r.py,a=Math.atan2(dy,dx)
 const x=200+Math.cos(a)*110,y=cy+Math.sin(a)*110
 circle(x,y,7,'#15392c');circle(x,y,4,'#91ffe0')
 mapLabel(200,94,o.name+' · '+Math.round(Math.hypot(dx,dy)/unitsPerMetre)+' m','#aaffdf')
}

// Camp Shrines of the first map (the Foothills one stands by the campfire). Wukong attunes gear at them
// and wakes at the closest one after a defeat. Add a line to place another.
const CAMP_SHRINES=[
 {x:3968,y:24462,name:'the Hollow Grove Shrine'},
 {x:5108,y:20991,name:'the Red Ridge Shrine'},
 {x:16933,y:10762,name:'the Waterfall Shrine'},
 {x:7382,y:12988,name:'the Lingtai Path Shrine'},
 {x:9957,y:6200,name:'the Snowline Shrine'},
 {x:24556,y:23990,name:'the Crimson Arbor Shrine'},
 {x:2182,y:13120,name:'the Emerald Fang Shrine'}
]
function openLand(r){
 window.MonkeyVillage?.open(r)
 r.land=mapBuild(arenaWins(),(!freeMode||!!mountainReplay?.camps)&&arenaWins()===0)
 if(r.land.wild&&(!freeMode||mountainReplay)){
  r.land.route=mountainRoute(r.land)
  r.land.route.offers=storyOffers(r.land)
  r.stops=trailStops(r.land)
  r.land.campShrines=[...CAMP_SHRINES]
  if(window.SnowCamp){const o=r.land.nodes[9],s=SnowCamp.SHRINE;r.land.campShrines.push({x:o.x+s.x,y:o.y+s.y,name:s.name})}
  if(freeMode)r.campBag=freshSave().satchel
  r.collected=[99]
 }
 // Prepare this region's painted enemies now so the first fight doesn't stutter.
 for(let s=1;s<4;s++){const t=castPortrait(r.land.id,s);if(t)rigMesh(r.land.id*4+s,t,paintedPlans[r.land.id*3+s-1][2])}
 const n=r.land.nodes[r.wave]
 r.walk=0;r.px=n.x;r.py=n.y+(r.wave>=4?245:178);r.travel={};r.collected=r.collected||[]
 r.fxTime=0;r.time=0
}
// Story-only first map. Wave remains the number of completed stages during travel.
const mountainStages=[
 ['fight','Stone birth','Drive the imps out of camp. Two young monkeys are still missing.'],
 ['gather','Build the raft','Gather river reeds along the south bank and fallen timber by the trees, then lash the raft together by the water.'],
 ['escort','The crossing','Meet the little monkey, cross the bridge, clear the north-bank ambush and reach camp three.'],
 ['cave','Water Curtain Cave','Light the lanterns in order, step through the falls and explore the stone hall inside.'],
 ['fight','Forest ambush','Defeat the ambush scouts and survive the treeline reinforcements to earn a blessing.'],
 // On Mount Lingtai these three are run by lingtai-quests.js. The types are only for very old saves that still play them on the first map.
 ['teacher','A new name','Speak to Subhuti, then face his top pupil in the ring of the training yard.'],
 ['gate','The master’s riddle','Work out what the master meant by three taps on the head.'],
 ['trial','The night walk','Slip past the sleeping pupils to the back gate at the third watch.'],
 ['stealth','The road north','Follow the drag marks to Havoc’s guard post, slip past the guards and open the two cages.'],
 ['fight','Rescue the troop','Beat Havoc’s three guards in his snow camp, then the Demon King himself, to free the troop.']
]
function mountainRoute(m){
 const w=m.wild,n=m.nodes,b=w.bridge
 const spur=to=>w.spurs.find(s=>s.to===to).pts
 const along=(a,b,d,side=0)=>{
  const len=dist(a,b),x=(b.x-a.x)/len,y=(b.y-a.y)/len
  return {x:a.x+x*d-y*side,y:a.y+y*d+x*side}
 }
 const road=(d,s)=>along(n[8],n[7],d,s)
 const shrine=w.spurs.filter(s=>s.to==='shrine')[2].pts
 // Reuse the two existing side trails. Keep rescues clear of the shrine and lanterns.
 // The second child waits at the hall the south path leads to. w.courts[0] is now the River Hamlet, over the river.
 const hill=spur('shrine'),court=spur('court'),tree=w.courts[5],altar=m.shrines[0]
 const children=[{x:altar.x+112,y:altar.y+41},{x:tree.x-105,y:tree.y+7}]
 const fisher=along(n[0],n[1],2770,60)
 const openingPaths=[
  [...hill,children[0]],
  [children[0],...hill.slice().reverse(),...court,children[1]],
  [children[1],...court.slice().reverse(),fisher]
 ]
 // Quest 2: riverbank reeds, woods-edge fallen timber, and riverbank landing.
 // Measured from the river's middle, so they stay on the bank.
 const bankY=x=>SunkWater.nearest(w.riverLine,x,b.y).y
 const raftLanding={x:b.x-165,y:bankY(b.x-165)+106}
 const raftDock={x:b.x-165,y:bankY(b.x-165)+48}
 const materials=[
  {id:80,kind:'reeds',name:'west bank reeds',x:b.x-248,y:bankY(b.x-248)+112},
  {id:81,kind:'reeds',name:'east bank reeds',x:b.x+240,y:bankY(b.x+240)+112},
  {id:82,kind:'timber',name:'fallen timber',x:b.x-185,y:b.y+505}
 ]
 const bankApproach={x:b.x-35,y:b.y+155}
 const raftPaths=[
  [fisher,n[1],bankApproach,materials[0]],
  [materials[0],bankApproach,materials[1]],
  [materials[1],bankApproach,materials[2]],
  [materials[2],raftLanding]
 ]
 // Quest 3: bridgehead ambush on the north bank approach to camp 3.
 const bridgeAmbush=along(b,n[2],320,0)
 // Quest 6: three training dummies in the west training yard.
 const dummies=[-144,-48,48].map((dx,i)=>({i,x:w.yard.x+dx,y:w.yard.y-45}))
 return {children,fisher,openingPaths,materials,raftLanding,raftDock,raftPaths,
  reeds:materials,bridgeAmbush,dummies,
  gate:spur('gate').at(-1),yard:{x:w.yard.x,y:w.yard.y+60},
  falls:spur('falls'),eastern:spur('shortcut'),training:spur('yard'),door:spur('gate'),shrine,
  guide:{x:n[5].x-113,y:n[5].y+184},
  scout:road(1000,0)}
}
function mission(r){
 if(!r?.land?.route||!r.travel||r.hall)return null
 if(r.fighter)return Fighter.objective(r); const m=r.land,k=m.route,w=m.wild,n=m.nodes,i=r.wave
 const [type,title,note]=mountainStages[i]
 if(pendingOffer(r)){
  const name=storySpeaker(r)[0],point=k.offers[i]
  if(i===1)return {type:'offer',title,label:'Find Old Fisher',point,via:[],route:k.openingPaths[2],
   detail:inReach(r,point,93)?'Tap Talk to ask Old Fisher about building the raft.':'Leave the courtyard by the south path. Take the northeast trail and look for Old Fisher beside the road.'}
  return {type:'offer',title,label:'Talk to '+name,point,via:[],detail:'Look for the red ! above '+name+'. Tap Talk and accept the quest.'}
 }
 if(r.subzone==='lingtai'){const q=LingtaiQuests.objective(r);if(q)return q}
 if(r.legacyFight===i)return {point:n[i],label:'Finish the camp fight',type:'fight',title:'Unfinished battle',detail:'Defeat the remaining guards to continue your journey.',via:[]}
 const done=id=>r.collected.includes(id)
 const task=(point,label,detail=note,via=[],route=null)=>({point,label,detail,type,title,via,route})
 if(i===0){
  if(!done(110))return task(n[0],'Drive out the imps')
  const found=done(111)
  const point=k.children[+found],local=inReach(r,point,235)
  return {type:'rescue',title,via:[],point,route:k.openingPaths[+found],
   label:found?'Peach court · 1/2':'Flower-Fruit Hill · 0/2',
   detail:found?(local?'Search under the peach tree on the left. Tap Lift branch when you reach her.':'“My sister ran to the peach tree!” Return to camp, then follow the northeast trail to the courtyard.'):
    (local?'Look for pink flowers east of the shrine. Walk over and tap Reassure.':'Take the west path from camp. It bends north and climbs to Flower-Fruit Hill shrine.')}
 }
 switch(type){
 case 'gather':{
  const gathered=k.materials.filter(o=>done(o.id)).length
  const nextIdx=k.materials.findIndex(o=>!done(o.id))
  if(nextIdx>=0){
   const item=k.materials[nextIdx]
   const hint=item.kind==='timber'
    ?'Look near the woods edge south of the river for a fallen log.'
    :'Search the grassy south bank of the stream for river reeds.'
   return task(item,'Raft materials '+gathered+'/3',hint,[],k.raftPaths[nextIdx])
  }
  if(w.forts&&(!db.fighter||!Fighter.ready(db.fighter)))return task(k.raftLanding,'Raid the foothill camps','Open Map and tap Track camps. '+Fighter.checklist(db.fighter||Fighter.normalize()),[],k.raftPaths[3]);return task(k.raftLanding,'Build the raft','Return to the south riverbank landing west of the bridge and lash the raft together.',[],k.raftPaths[3])
 }
 case 'escort':
  if(!done(83))return task(n[1],'Meet the young monkey')
  if(!done(84))return task(w.bridge,'Cross the bridge together')
  if(!done(113))return task(k.bridgeAmbush,'Clear the north bank','Two imps guard the north bank approach. Defeat them to secure the crossing.')
  return task(n[2],'Lead your friend to camp 3','The path is clear. Escort the young monkey safely to camp three.')
 case 'cave':{
  // From the village or its north trail, stay on the eastern stepping
  // stones. Otherwise use the main approach through camp four.
  const east=Math.abs(r.px-w.village.x)<480&&r.py>w.falls.y+270&&r.py<w.village.y+360
  const approach=east||r.travel.route===k.eastern?k.eastern:null
  if(done(30))return task(w.secrets[0],'Enter stone hall','Cross the stone bridge, inspect the hearth and face the Jade Lion.',k.falls,approach)
  if(done(45))return task(w.secrets[0],'Enter the cave',note,k.falls,approach)
  const j=r.puzzle?.lit.length||0
  return task(w.lanterns[j],'Light '+['Sun','Moon','Star'][j]+' · '+j+'/3','Walk to Sun, Moon, then Star. The wind stops at the pool.',k.falls,approach)
 }
 case 'teacher':{
  if(!done(85))return task(k.guide,'Talk to Subhuti')
  const hits=r.dummyHits?.length||0
  if(!r.subzone&&hits===0&&!inReach(r,k.yard,240))return task(k.yard,'Reach the training yard',note,k.training)
  const nextDummy=k.dummies.find(d=>!r.dummyHits?.includes(d.i))||k.dummies[0]
  return task(nextDummy,'Strike dummies · '+hits+'/3','Walk up to each wooden dummy in the training yard and tap Strike dummy.',k.training)
 }
 case 'gate':
  return task(k.gate,thirdWatch()?'Knock at the back gate':'Wait for third watch',
   thirdWatch()?'Approach the moonlit back gate and knock the three-seal pattern.':'Reach the back gate and wait until the third watch before knocking.',k.door)
 case 'trial':return task(m.shrines[2],r.trial?'Leave the red ring · '+r.trial.count+'/3':'Reach Crescent Moon shrine',note,k.shrine)
 case 'stealth':{
  if(!window.NorthRoad)return task(k.scout,'Meet the scout')
  const o=NorthRoad.objective(r)
  return task(o.point,o.label,o.detail)
 }
 default:return task(n[i],i===9?'Rescue the troop':'Clear camp '+(i+1))
 }
}
function markStory(r,id){
 if(!r.collected.includes(id)){r.collected.push(id);saveQuest(r)}
}
function completeStory(r){
 const name=mountainStages[r.wave][1]
 r.x=r.px;r.y=r.py;r.wave++;r.trial=null;r.companion=null;r.action='';r.dummyHits=null;r.caveInspect=null
 r.message='✓ '+name;r.notice=r.time+2
 waveDone(r)
}
function buildRaftComplete(r){
 if(r.fighter)return Fighter.launch(r); const q=mission(r)
 if(q?.type!=='gather'||!inReach(r,r.land.route.raftLanding,68)||![80,81,82].every(has))return false
 r.travel.auto=false;r.travel.path=null;r.action=''
 if(r.land.wild.forts){if(!db.fighter||!Fighter.ready(db.fighter))return false;db.fighter.built=true}markStory(r,112)
 const healed=Math.min(15,Math.max(0,stats.hp-r.hp))
 r.hp+=healed
 completeStory(r)
 active=false;drag=null;keys.clear();deck();paint()
 panel.innerHTML='<div class="journeyCard"><small>BUILD THE RAFT · COMPLETE</small><h2>Raft lashed and moored</h2><p>“Sturdy logs and tight reed bindings! The raft is moored at the south bank for when you sail beyond the mountain. A young monkey is waiting by the trail ahead.”</p>'+Abilities.card(17)+'<p>Fisher’s thanks · '+(healed?'+'+healed+' HP':'Full health')+'</p><button class="gold" onclick="startFight();run.travel.auto=true">Find Young Monkey</button><button onclick="startFight()">Explore on foot</button></div>'
 return true
}
function startCrossingAmbush(r){
 const k=r.land.route,p=k.bridgeAmbush
 const foes=roamFoes(2,28)
 foes.forEach((f,j)=>{f.x=p.x+(j?42:-42);f.y=p.y-18})
 foes[0].skin='CrabGeneral'
 r.travel.auto=false;r.travel.path=null
 engageRoam(r,{cx:p.x,cy:p.y,name:'Bridgehead ambush',bridgeAmbush:true,foes})
}
// Quest 4, the Jade Lion's cave: lion-hall.js.
function gateChoice(j){
 const r=run
 if(!r?.gateOpen)return
 const pattern=[1,0,2]
 r.knocks=j===pattern[r.knocks]?r.knocks+1:0
 if(r.knocks===3){
  r.gateOpen=false
  r.power*=1.02
  completeStory(r)
  active=false;drag=null;keys.clear();deck();paint()
  panel.innerHTML='<div class="journeyCard"><small>THREE KNOCKS · THIRD WATCH</small><h2>The secret lesson</h2><p>“You understood the three taps, Wukong. Under the third watch, I impart the way of longevity and seventy-two changes.”</p><p>Subhuti’s teaching · +2% power</p><button class="gold" onclick="startFight()">Continue</button></div>'
  return
 }
 knockPanel(r,r.knocks?'A chime answers.':'The gate falls silent. Try again.')
}
function knockPanel(r,line){
 active=false;drag=null;keys.clear();r.travel.auto=false;r.gateOpen=true
 panel.innerHTML='<small>THE BACK GATE · '+r.knocks+'/3</small><h2>Three knocks</h2><p>'+line+'</p><p>“First the sun, then the moon, then the stars.”</p>'+
 ['☾ Moon','☀ Sun','★ Star'].map((v,i)=>'<button onclick="gateChoice('+i+')">'+v+'</button>').join('')+
 '<button onclick="run.gateOpen=false;startFight()">Step away</button>'
}
function missionTick(r,dt){
 const q=mission(r),k=r.land.route,w=r.land.wild,a=r.travel
 const near=(p,d)=>Math.hypot(r.px-p.x,r.py-p.y)<d
 const stop=()=>{a.auto=false;a.path=null}
 r.action=''
 if(r.fighter){if(q.type==='launch'&&near(q.point,68)){stop();r.action=q.title==='Build the raft'?'Build raft':q.title}return}; if(!q||q.type==='fight')return
 if(q.type==='offer'){
  if(inReach(r,q.point)){stop();r.action='Talk · '+storySpeaker(r)[0]}
  return
 }
 if(q.lingtai)return LingtaiQuests.tick(r,dt,q)
 if(q.type==='rescue'){
  if(has(111)){
   const friend=r.littleGuide??={x:r.px-33,y:r.py-12}
   const dx=r.px-friend.x,dy=r.py-friend.y,d=Math.hypot(dx,dy)
   if(d>420){friend.x=r.px-33;friend.y=r.py-12}
   else if(d>40){
    const step=Math.min(d-40,dt*680)/d
    friend.x+=dx*step;friend.y+=dy*step
   }
  }
  if(near(q.point,68)){stop();r.action=has(111)?'Lift branch':'Reassure'}
  else if(near(q.point,235)){
   if(a.search!==q.point){stop();a.search=q.point}
  }else a.search=null
  return
 }
 if(q.type==='gather'){
  const item=k.materials.find(o=>!has(o.id)&&near(o,58))
  if(item){
   stop()
   r.gatherTarget=item
   r.action=item.kind==='timber'?'Gather fallen timber':'Gather river reeds'
   return
  }
  r.gatherTarget=null
  if([80,81,82].every(has)&&near(k.raftLanding,68)){
   stop()
   r.action=w.forts&&(!db.fighter||!Fighter.ready(db.fighter))?'Track camps':'Build raft'
  }
  return
 }
 if(q.type==='escort'){
  if(!r.collected.includes(83)){
   if(near(q.point,57)){markStory(r,83);a.path=null}
   return
  }
  const friend=r.companion??={x:r.px,y:r.py}
  const dx=r.px-friend.x,dy=r.py-friend.y,d=Math.hypot(dx,dy)
  const f=Math.min(1,Math.max(0,d-34)/(d||1),dt*660/(d||1))
  friend.x+=dx*f;friend.y+=dy*f
  if(!r.collected.includes(84)&&near(w.bridge,55)&&dist(friend,w.bridge)<95){markStory(r,84);a.path=null}
  if(r.collected.includes(84)&&!has(113)&&near(k.bridgeAmbush,76)){
   startCrossingAmbush(r);return
  }
  if(r.collected.includes(84)&&has(113)&&near(r.land.nodes[2],66)&&dist(friend,r.land.nodes[2])<105){
   const healed=Math.min(15,Math.max(0,stats.hp-r.hp))
   r.hp+=healed
   return completeStory(r)
  }
 }
 if(q.type==='cave'){
  if(r.collected.includes(30)&&near(w.secrets[0],60)){
   stop()
   r.action='Enter stone hall'
   return
  }
  if(!r.collected.includes(45)&&near(w.falls,270))stop()
 }
 if(q.type==='teacher'){
  if(!r.collected.includes(85)&&near(k.guide,80)){stop();r.action='Talk to Subhuti';return}
  if(r.collected.includes(85)){
   r.dummyHits=r.dummyHits||[]
   const dummy=k.dummies.find(d=>!r.dummyHits.includes(d.i)&&near(d,58))
   if(dummy){
    stop()
    r.dummyTarget=dummy
    r.action='Strike dummy'
   }else r.dummyTarget=null
  }
 }
 if(q.type==='gate'&&near(k.gate,65)){
  stop()
  r.action=thirdWatch()?'Knock three times':'Wait until third watch'
 }
 if(q.type==='trial'){
  if(!r.trial&&near(q.point,43)){
   stop();r.trial={count:0,left:2,x:r.px,y:r.py,stone:0};deck()
  }
  const z=r.trial
  if(!z)return
  if(!near(q.point,154)){r.trial=null;deck();return}
  z.left-=dt;z.stone=Math.max(0,z.stone-dt)
  if(z.left<=0){
   const safe=z.stone>0||!near(z,55)
   z.stone=0
   if(safe)z.count++
   if(z.count===3){
    const healed=Math.min(15,Math.max(0,stats.hp-r.hp))
    r.hp+=healed;r.power*=1.02
    completeStory(r)
    active=false;drag=null;keys.clear();deck();paint()
    if(lingtai.showCard(r,'Shrine mastery · +2% power'+(healed?' · +'+healed+' HP':'')))return
    panel.innerHTML='<div class="journeyCard"><small>THE SHRINE TRIAL · COMPLETE</small><h2>Swift as a cloud</h2><p>“Your footing and Stone guard are steady. Carry that discipline home to Flower-Fruit Mountain.”</p><p>Shrine mastery · +2% power'+(healed?' · +'+healed+' HP':'')+'</p><button class="gold" onclick="startFight()">Continue</button></div>'
    return
   }
   r.message=safe?'Pulse passed · '+z.count+'/3':'Step outside the ring or tap Stone'
   r.notice=r.time+1.15;z.left=2;z.x=r.px;z.y=r.py
  }
 }
 if(q.type==='stealth')window.NorthRoad?.tick(r,dt)
}
function rescueChild(r){
 const q=mission(r)
 if(q?.type!=='rescue'||!inReach(r,q.point,68))return false
 r.travel.auto=false;r.travel.path=null;r.action=''
 if(!has(111)){
  markStory(r,111);r.littleGuide={...q.point}
  r.message='“Look for the peach tree!”';r.notice=r.time+1.8
  return true
 }
 r.littleGuide=null
 const healed=Math.min(25,Math.max(0,stats.hp-r.hp))
 r.hp+=healed
 completeStory(r)
 active=false;drag=null;keys.clear();deck();paint()
 panel.innerHTML='<div class="journeyCard"><small>STONE BIRTH · COMPLETE</small><h2>Back together</h2><p>“I saved the biggest peach for you! The old fisher is waiting by the trail. He’ll know how to cross the river.”</p><p>Troop’s peach · '+(healed?'+'+healed+' HP':'Full health')+'</p><button class="gold" onclick="startFight();run.travel.auto=true">Find Old Fisher</button><button onclick="startFight()">Explore on foot</button></div>'
 return true
}
function missionAction(r){
 if(r.mini)return true
 if(window.NorthRoad?.act(r))return true
 if(r.fighter&&Fighter.ready(r.fighter)&&inReach(r,r.land.route.raftLanding,68))return Fighter.launch(r); if(window.PeachValley&&PeachValley.action(r))return true; if(southCamp.action(r))return true
 if(!r.action&&RoadLife.act(r))return true
 const stop=trailNear(r)
 if(stop&&!r.action){trailVisit(stop);return true}
 if(!r.action&&!r.nearNpc&&window.VillageGames?.action(r))return true
 if(r.action==='Reassure'||r.action==='Lift branch')return rescueChild(r)
 if(pendingOffer(r)){
  if(!inReach(r,r.land.route.offers[r.wave]))return false
  offerStory(r);return true
 }
 if(r.subzone==='lingtai'&&LingtaiQuests.act(r))return true
 if(r.action.startsWith('Gather ')){
  const q=mission(r),item=r.gatherTarget||q?.point
  if(q?.type!=='gather'||!item||!inReach(r,item,58))return false
  r.action='';r.gatherTarget=null;r.travel.path=null
  markStory(r,item.id)
  const count=[80,81,82].filter(has).length
  r.message=count===3?(r.land.wild.forts&&(!db.fighter||!Fighter.ready(db.fighter))?'Reeds and timber gathered · Map → Track camps':'All raft materials gathered · Head to the riverbank landing'):'Collected '+item.name+' · '+count+'/3'
  r.notice=r.time+1.8
  if(count<3&&satchel.got(item.kind==='timber'?'log':'reeds'))r.notice=0
  return true
 }
 if(r.action==='Track camps')return Fighter.track(r);if(r.action==='Build raft')return buildRaftComplete(r)
 if(r.action==='Enter stone hall'){
  return enterHall(r)
 }
 if(r.action==='Talk to Subhuti'){talkGuide();return true}
 if(r.action==='Strike dummy'){
  const q=mission(r),d=r.dummyTarget||q?.point
  if(q?.type!=='teacher'||!d||!inReach(r,d,58))return false
  r.dummyHits=r.dummyHits||[]
  if(!r.dummyHits.includes(d.i))r.dummyHits.push(d.i)
  r.action='';r.dummyTarget=null;r.travel.path=null
  if(r.dummyHits.length>=3){
   markStory(r,116)
   r.power*=1.02
   completeStory(r)
   active=false;drag=null;keys.clear();deck();paint()
   panel.innerHTML='<div class="journeyCard"><small>A NEW NAME · COMPLETE</small><h2>Sun Wukong</h2><p>“Good form, disciple! You bear the name Sun Wukong now. Tonight, at the third watch, come to my back gate if you wish to learn more.”</p><p>Subhuti’s blessing · +2% power</p><button class="gold" onclick="startFight()">Continue</button></div>'
   return true
  }
  r.message='Dummy struck · '+r.dummyHits.length+'/3';r.notice=r.time+1.4
  return true
 }
 if(r.action==='Wait until third watch'){
  mountainTime.set('third watch')
  r.action='Knock three times'
  r.message='Night falls · The third watch begins';r.notice=r.time+2.2
  return true
 }
 if(r.action==='Knock three times'){
  if(!thirdWatch()){r.action='Wait until third watch';return true}
  r.knocks=0;knockPanel(r,'Three seals glow under the moonlit lintel.');return true
 }
 if(r.trial){
  if(!r.trial.used){r.trial.used=true;r.trial.stone=2.05}
  return true
 }
 return false
}
// Project onto the active leg once. Return from the previous spur before
// approaching the next camp. A distant teleport also rebuilds the route.
function nearestLeg(path,pos){
 let best=Infinity,idx=0
 for(let i=1;i<path.length;i++){
  const p=path[i-1],b=path[i],dx=b.x-p.x,dy=b.y-p.y
  const t=Math.max(0,Math.min(1,((pos.x-p.x)*dx+(pos.y-p.y)*dy)/(dx*dx+dy*dy||1)))
  const d=Math.hypot(pos.x-p.x-t*dx,pos.y-p.y-t*dy)
  if(d<=best){best=d;idx=i}
 }
 return idx
}
// Point along trail bends even when travelling manually. Leave the last few steps to the clue.
function routePoint(r,q){
 if(r.subzone)return zoneMap(r).follow(r,q)
 const a=r.travel,k=r.land.route,n=r.land.nodes
 if(!a.path||a.target!==q.point||a.route!==q.route){
  const back=({4:k.falls,6:k.training,7:k.door,8:k.shrine})[r.wave]||[]
  if(!q.route&&q.type==='offer'&&r.wave!==5&&r.wave!==8)return q.point
  const path=q.route||[...back].reverse()
  if(!q.route){
   if(r.wave)path.push(n[r.wave-1])
   if(q.via.length)path.push(n[r.wave],...q.via)
   path.push(q.point)
  }
  const pos={x:r.px,y:r.py}
  const idx=nearestLeg(path,pos)
  a.path=path.slice(idx);a.target=q.point;a.route=q.route
 }
 while(a.path.length>1&&Math.hypot(a.path[0].x-r.px,a.path[0].y-r.py)<68)a.path.shift()
 return a.path[0]
}
function childrenView(r,cy){
 const [start,end]=r.land.route.children
 const ox=200-r.px,oy=cy-r.py
 function child(who,x,y,face,walk,special){Troop.draw(c,who,x+ox,y+oy+2,{face,walk,special,time:r.time})}
 if(!has(111)&&inReach(r,start,480+gameHUD.wing)){
  sprite(c,'pinkflowers',start.x+ox-12,start.y+oy+6,36)
  child('brown',start.x,start.y,1,0,true)
 }else if(r.littleGuide){
  const p=r.littleGuide
  child('brown',p.x,p.y,p.x<r.px?1:-1,r.walk)
 }
 if(!inReach(r,end,480+gameHUD.wing))return
 child('pale',end.x,end.y,-1,0,true)
 sprite(c,'log',end.x+ox+6,end.y+oy+13,33)
}
function drawRaft(r,dock,cy,built){
 const x=dock.x-r.px+200,y=dock.y-r.py+cy
 if(x< -90-gameHUD.wing||x>490+gameHUD.wing||y< -70||y>gameHUD.height+70)return
 const bob=built?Math.sin(r.time*2.4)*1.8:0
 c.save();c.translate(x,y+bob)
 if(!built){
  c.strokeStyle='#ffde8299';c.lineWidth=2;c.setLineDash([5,4])
  c.beginPath();c.ellipse(0,0,34,17,0,0,Math.PI*2);c.stroke();c.setLineDash([])
  c.restore();return
 }
 c.strokeStyle='rgba(232,252,255,.32)';c.lineWidth=1.5
 c.beginPath();c.ellipse(0,3,38+Math.sin(r.time*2)*3,18+Math.sin(r.time*2)*1.5,0,0,Math.PI*2);c.stroke()
 for(let j=-2;j<=2;j++){
  const ly=j*5.5
  c.fillStyle='#563318';c.beginPath();c.roundRect(-28,ly-2.8,56,5.6,2.5);c.fill()
  c.fillStyle=j%2?'#a97343':'#bc844f';c.beginPath();c.roundRect(-27,ly-2.2,54,4.4,2);c.fill()
  c.fillStyle='#e8be8444';c.fillRect(-24,ly-1.5,48,1.2)
 }
 for(const lx of [-15,15]){
  c.fillStyle='#7c512c';c.fillRect(lx-2,-14,4,28)
  c.strokeStyle='#e8c474';c.lineWidth=1.6
  for(const ly of [-11,0,11]){c.beginPath();c.moveTo(lx-3,ly-2);c.lineTo(lx+3,ly+2);c.stroke()}
 }
 c.strokeStyle='#d4b06a';c.lineWidth=1.5;c.beginPath();c.moveTo(8,12);c.quadraticCurveTo(14,24,10,36);c.stroke()
 c.strokeStyle='#c9b06d';c.lineWidth=2.4;c.beginPath();c.moveTo(-22,8);c.lineTo(20,-13);c.stroke()
 c.restore()
}
function objectiveView(r,q,cy){
 const k=r.land.route,ox=200-r.px,oy=cy-r.py,x=q.point.x+ox,y=q.point.y+oy
 if(q.type==='offer')return drawOffer(r,q,x,y)
 c.save()
 if(q.type==='gather'){
  for(const item of k.materials){
   if(has(item.id))continue
   const mx=item.x+ox,my=item.y+oy
   if(mx< -50-gameHUD.wing||mx>450+gameHUD.wing||my<0||my>gameHUD.height+50)continue
   if(item.kind==='timber'){
    sprite(c,'log',mx,my+10,44)
   }else{
    c.lineWidth=3
    for(let i=-2;i<=2;i++){
     c.strokeStyle=i%2?'#766027':'#c78c2e';c.beginPath();c.moveTo(mx+i*2,my);c.lineTo(mx+i*5,my-34+i*i);c.stroke()
     circle(mx+i*5,my-34+i*i,3,'#ffea99')
    }
    c.fillStyle='#963628';c.fillRect(mx-8,my-14,16,5)
   }
   glint(r,item,mx+9,my-26)
  }
  if(!has(112)&&[80,81,82].every(has))drawRaft(r,k.raftDock,cy,false)
 }
 if(q.type==='escort'&&has(84)&&!has(113)){
  const ax=k.bridgeAmbush.x+ox,ay=k.bridgeAmbush.y+oy
  if(ax>-80-gameHUD.wing&&ax<480+gameHUD.wing&&ay>-60&&ay<gameHUD.height+60){
   for(const dx of [-34,34])drawFoe({x:ax+dx,y:ay-12,region:0,slot:1,hp:1,max:1,heading:dx>0?-1:1,seed:2},{x:200,fxTime:r.fxTime,buff:r.buff})
  }
 }
 if(q.type==='teacher'&&has(85)){
  for(const d of k.dummies){
   if(r.dummyHits?.includes(d.i))continue
   const dx=d.x+ox,dy=d.y+oy
   if(dx>-40-gameHUD.wing&&dx<440+gameHUD.wing&&dy>0&&dy<gameHUD.height+40){
    c.lineWidth=2;circle(dx,dy-18,22+2*Math.sin(r.time*5+d.i),'#9ef6ff',true)
   }
  }
 }
 if(r.trial){
  const z=r.trial,px=z.x+ox,py=z.y+oy
  c.lineWidth=2;circle(x,y,154,'#c1ffeb',true)
  circle(px,py,55,'#c7292455');circle(px,py,55,'#ffce58',true)
  circle(px,py,55*z.left/2,'#fff2af',true)
  if(z.stone>0){circle(200,cy-18,37,'#79cbff66');circle(200,cy-18,37,'#ecfaff',true)}
 }
 if(r.companion&&q.type==='escort'){
  Troop.draw(c,'pale',r.companion.x+ox,r.companion.y+oy+15,{face:r.companion.x<r.px?1:-1,walk:r.walk,time:r.time})
 }
 if(q.type!=='fight'&&!r.trial&&x>-50-gameHUD.wing&&x<450+gameHUD.wing&&y>0&&y<gameHUD.height+50){
  if(q.type==='escort'&&!r.collected.includes(83)){
   Troop.draw(c,'pale',x,y+15,{face:r.px<q.point.x?-1:1,time:r.time})
  }
  if(q.type==='rescue'&&!inReach(r,q.point,68)&&!r.travel.auto){c.restore();return}
  c.lineWidth=2;circle(x,y,22+3*Math.sin(r.time*4),'#ffe787',true)
  c.fillStyle='#ffe787';c.font='bold 19px system-ui';c.textAlign='center';c.fillText('◆',x,y-(q.tall||(q.type==='cave'?84:47)))
 }
 c.restore()
}

function goal(r){return r.fighter?Fighter.target(r):r.land.nodes[r.wave]}

// Which way to go for the quest from where r stands, as [x, y]. Used by auto-walk and by the guiding wind's scout.
function routeAim(r){
 const n=goal(r)
 let u=n.x,v=n.y
 const w=r.land.wild,b=w?.bridge
 const objective=mission(r)
 if(objective){
  const target=routePoint(r,objective)
  u=target.x;v=target.y
 }
 // First map: follow the trail itself (it is kept clear of scenery) by aiming at a
 // point a little ahead on the segment from the last camp to this one.
 let onTrail=false
 if(w&&!objective&&r.wave>0){
  const p0=r.land.nodes[r.wave-1],sx=n.x-p0.x,sy=n.y-p0.y,len=Math.hypot(sx,sy)
  const along=((r.px-p0.x)*sx+(r.py-p0.y)*sy)/len,off=Math.abs((r.px-p0.x)*sy-(r.py-p0.y)*sx)/len
  const t=Math.min(1,Math.max(0,along+(off>50?40:140))/len)
  if(t<1){u=p0.x+sx*t;v=p0.y+sy*t}
  onTrail=off<60
 }
 // On the first map, walk over the bridge when the river lies between Wukong and the camp.
 // Off the trail, head for the bridge when the river is in the way.
 if(b&&!onTrail&&(!objective||objective.route!==r.land.route.eastern)){
  const ends=[-1,1].map(s=>({x:b.x+Math.cos(b.a)*s*(b.len/2+40),y:b.y+Math.sin(b.a)*s*(b.len/2+40)}))
  let wet=false
  const looks=Math.max(24,Math.ceil(Math.hypot(u-r.px,v-r.py)/40))   // close enough together not to miss the river on a long walk
  for(let k=1;k<looks&&!wet;k++){const t=k/looks;wet=w.inRiver(r.px+(u-r.px)*t,r.py+(v-r.py)*t,SunkWater.block)}
  if(wet){
   const d=ends.map(e=>Math.hypot(e.x-r.px,e.y-r.py)),toCamp=ends.map(e=>Math.hypot(e.x-u,e.y-v))
   const onSpan=Math.min(...d)<45||Math.hypot(r.px-b.x,r.py-b.y)<b.len/2
   const e=onSpan?ends[toCamp[0]<toCamp[1]?0:1]:ends[d[0]<d[1]?0:1]
   u=e.x;v=e.y
  }
 }
 // The paths to the bridge and up into the snow (road-life.js).
 const path=w&&RoadLife.follow(r,u,v);if(path){u=path.x;v=path.y}
 // A cliff in the way: use the nearest stairs.
 const climb=w&&MountainLedge.around(r.px,r.py,u,v);if(climb){u=climb.x;v=climb.y}
 return [u-r.px,v-r.py]
}
// One step in a direction: straight if possible, otherwise sliding along whatever is in the way.
// Keep turning the same way while blocked, so Wukong follows an obstacle's edge
// out of a pocket instead of jittering in place.
const WALK_TURNS=[0,.5,1,1.5],AUTO_TURNS=[...WALK_TURNS,2,2.5,3.1]
function slideStep(r,base,step,angles){
 // A guard stands his ground: walking into him stops Wukong instead of steering him round.
 if(!r.travel?.auto&&r.subzone==='palace'&&DragonSea.guarded(r.px+Math.cos(base)*step,r.py+Math.sin(base)*step))return
 const solid=r.land.solid,side=r.slideSide||1,turns=angles.flatMap(t=>t?[t*side,-t*side]:[0])
 for(const turn of turns){
  const nx=Math.max(0,Math.min(edge,r.px+Math.cos(base+turn)*step)),ny=Math.max(0,Math.min(edge,r.py+Math.sin(base+turn)*step))
  if(solid(nx,ny)){
   const f=r.land.wild?.falls
   if(!solid(r.px,r.py)||(f&&cliffSolid(nx-f.x,ny-f.y,has(45))))continue
  }
  r.px=nx;r.py=ny
  if(turn)r.slideSide=Math.sign(turn);else if(Math.random()<.01)r.slideSide=0
  break
 }
}
function mapSpeed(r,push,touch){
 const top=r.land.wild&&!r.trial&&!r.subzone||r.subzone==='underworld'?MAP_RUN:MAP_RUN_INSIDE
 if(!touch)return keys.has('creep')?MAP_WALK:top
 const t=Math.min(1,Math.max(0,(push-STICK_WALK)/(STICK_RUN-STICK_WALK)))
 return MAP_WALK*Math.min(1,push/12)*(1-t)+top*t
}
function explore(r,dt,x,y){
 if(r.den)return WolfCave.explore(r,dt,x,y)   // inside the ice cave (wolf-cave.js)
 if(ShrineTravel.tick(r,dt))return            // on the way to another shrine
 if(window.JadeSeal?.atBank(r))return JadeSeal.walkBank(r,dt,x,y)
 if(!r.mini&&Fighter.enterNearby(r))return;if(r.fighter?.locked){if(Fighter.walkedOut(r))return Fighter.leave(r,true);if((r.regroup=(r.regroup||0)-dt)<=0)return engage(r,goal(r),false)}; southCamp.sync(r); if(window.PeachValley){PeachValley.sync(r);if(!r.mini&&PeachValley.checkEntry&&PeachValley.checkEntry(r))return}
 const a=r.travel
 r.time+=dt;r.fxTime+=dt
 ArenaMist.tick(r,dt)
 window.BridgeSeal?.tick(r)
 window.MonkeyVillage?.sync(r)
 if(r.cool>0)r.cool=Math.max(0,r.cool-dt)
 if(r.dodgeWait>0)r.dodgeWait=Math.max(0,r.dodgeWait-dt)
 if(r.swing>0)r.swing=Math.max(0,r.swing-dt/(r.swingDuration||.32))
 if(r.dodgeTrail){r.dodgeTrail.t-=dt;if(r.dodgeTrail.t<=0)r.dodgeTrail=null}
 if(r.slashFX){r.slashFX.t-=dt;if(r.slashFX.t<=0)r.slashFX=null}
 if(r.callout){r.callout.t-=dt;if(r.callout.t<=0)r.callout=null}
 // Hold-in-place during exploration charges Heavy Attack (no Combat HUD shown)
 if(travelTouch&&(travelTouch.mode==='pending'||travelTouch.mode==='charge')){
  const held=(performance.now()-travelTouch.t)/1000
  if(held>=HEAVY_HOLD_START&&!r.dodge&&!r.trial?.stone){
   travelTouch.mode='charge';a.auto=false;a.path=null;r.pvAuto=false;drag=null
   r.charging=Math.min(1,(held-HEAVY_HOLD_START)/HEAVY_HOLD_FULL)
  }
 }
 // Advance Basic / Heavy animation outside combat
 if(r.punch){
  r.punch.t+=dt
  if(r.punch.heavy&&r.punch.t>=HEAVY_HIT_AT&&!r.punch.hit){
   r.punch.hit=true
   r.slashFX={x:r.px,y:r.py,a:r.punch.a,t:.30,heavy:true}
  }
  if(r.punch.t>(r.punch.heavy?HEAVY_TIME:.21))r.punch=null
 }
 // Advance Directional Dodge Roll outside combat (collision-checked against terrain/water)
 if(r.dodge){
  const v=DODGE_DISTANCE*(r.dodge.tired?TIRED_DISTANCE:1)/DODGE_TIME*Math.min(dt,DODGE_TIME-r.dodge.t)
  const nx=Math.max(0,Math.min(edge,r.px+r.dodge.dx*v)),ny=Math.max(0,Math.min(edge,r.py+r.dodge.dy*v))
  const f=r.land.wild?.falls
  if(!r.land.solid(nx,ny)&&!(f&&cliffSolid(nx-f.x,ny-f.y,has(45)))){r.px=nx;r.py=ny}
  r.dodge.t+=dt;if(r.dodge.t>=DODGE_TIME)r.dodge=null
  r.walk=0;x=0;y=0
 }
 const n=goal(r)
 if(drag||keys.size){a.auto=false;a.path=null;r.pvAuto=false}
 if(r.localGoal&&!southCamp.available(r))southCamp.stop(r)
 const pvStep=window.PeachValley?PeachValley.steer(r):null
 if(pvStep){[x,y]=pvStep;const s=r.pvAuto&&r.pvGoal&&r.land.wild&&MountainLedge.around(r.px,r.py,r.pvGoal.x,r.pvGoal.y);if(s){x=s.x-r.px;y=s.y-r.py}}
 else if(r.localGoal&&a.auto)[x,y]=southCamp.steer(r)
 else if(a.auto){
  [x,y]=routeAim(r)
 }
 if(r.mini)[x,y]=VillageGames.steer(r,x,y)   // a village game is running (village-games.js)
 const d=Math.hypot(x,y)
 if(!r.trial?.stone&&!r.charging&&!r.dodge&&d>(drag?6:0)){
  const speed=window.NorthRoad?.speed(r,d,!!drag)||mapSpeed(r,d,!!drag)*(r.mini?VillageGames.speed(r):1)
  const step=Math.min(a.auto&&(r.localGoal||r.subzone)?d:Infinity,dt*(a.auto?600:speed))
  // Try the straight step, then slide along whatever is in the way.
  const base=Math.atan2(y,x)
  slideStep(r,base,step,a.auto?AUTO_TURNS:WALK_TURNS)
  if(Math.abs(x)>.1)r.face=Math.sign(x)
  r.heading=base
  r.walk+=dt*13*(a.auto?1:.4+.6*speed/210)   // his legs keep up with his speed
 }else r.walk=0
 if(r.mini)return VillageGames.tick(r,dt)
 for(const t of r.land.shrines){
  if(!r.collected.includes(t.id)&&Math.hypot(r.px-t.x,r.py-t.y)<45){
   r.collected.push(t.id);r.power*=1.1;r.message=t.title+' · +10% power · Travel unlocked';r.notice=r.time+3
   saveQuest(r)
  }
 }
 if(r.land.wild)puzzles(r,r.land.wild)
 for(const t of r.land.wild?.secrets||[]){
  if(!r.collected.includes(t.id)&&Math.hypot(r.px-t.x,r.py-t.y)<t.r){
   if(!t.need.every(k=>r.collected.includes(k))){if(!(r.notice>r.time)){r.message=t.hint;r.notice=r.time+3}continue}
   r.collected.push(t.id);r.power*=1.03;r.hp=stats.hp
   r.message='Secret · '+t.title+' · +3% power · healed';r.notice=r.time+4
   saveQuest(r)
  }
 }
 r.land.peaches.forEach((p,i)=>{
  if(!r.collected.includes(i)&&Math.hypot(r.px-p.x,r.py-p.y)<28&&r.hp<stats.hp){
   r.collected.push(i);r.hp=Math.min(stats.hp,r.hp+25);r.message="Peach · +25 HP";r.notice=r.time+1.6;saveQuest(r)
  }
 })
 const task=mission(r)
 if(!task||task.type==='fight')patrol(r,n,dt)
 if(r.land.wild){
  roamTick(r,dt)
  const pack=r.roamers.find(p=>!p.gone&&p.foes.some(f=>Math.hypot(r.px-f.x,r.py-f.y)<(p.name?74:96)))
  if(pack&&!r.fighter?.locked&&!(r.fighter&&a.auto)&&!(a.auto&&task&&task.type!=='fight'))return engageRoam(r,pack)
 }
 const campDistance=Math.hypot(n.x-r.px,n.y-r.py)
 if(!r.fighter?.locked&&(!task||task.type==='fight')&&(r.fighter?campDistance<148:n.pack.some(f=>(!f.returning||campDistance<175)&&Math.hypot(r.px-f.x,r.py-f.y)<106))){
  for(const f of n.pack)f.returning=false
  return engage(r,n,!!a.auto)
 }
 if(task&&!r.localGoal){
  missionTick(r,dt)
  if(a!==r.travel)return
 }
 if(r.land.wild){trailLifeTick(r);Wildlife.tick(r,dt);if(RoadLife.tick(r,dt))return}
 if(r.stops)trailTick(r)
 const f=r.land.folk
 r.nearNpc=f&&!a.auto?f.npcs.find(o=>Math.hypot(r.px-o.x,r.py-o.y)<85):null
 if(f&&has(64)&&!has(65)&&Math.hypot(r.px-f.net.x,r.py-f.net.y)<50){r.collected.push(65);r.message='Found the fisher’s net · Take it back to him';r.notice=r.time+3;saveQuest(r);if(satchel.got('net'))r.notice=0}
 const action=r.trial?(r.trial.used?'Dodge the rings':'Stone · block once'):r.action
 const label=window.JadeSeal?.prompt(r)||(window.PeachValley&&PeachValley.prompt(r))||southCamp.prompt(r)||action||RoadLife.prompt(r)||trailNear(r)?.action|| (r.nearNpc?'Talk · '+people[r.nearNpc.who].name:window.VillageGames?.prompt(r)?VillageGames.prompt(r):a.auto?'Stop walking':GuidingWind.LABEL)
 if($('attack').textContent!==label)$('attack').textContent=label
 if(active&&$('attack').disabled&&!r.stone)$('attack').disabled=false   // walking: the button (Guiding wind) always answers
}
// World signs are collected during painting and composited above the weather.
let signCount=0,collectSigns=false
const worldSigns=[]
// Floating place names and "Cleared" tags on the walking map. Hayden had them removed (PLACE_NAMES at the top).
function placeLabel(...label){if(PLACE_NAMES)mapLabel(...label)}
// A name never sits on Wukong: it moves above his head or below his feet, whichever is nearer.
// y is the middle of the name, w and h its size.
function clearOfWukong(x,y,w,h=20){
 const feet=gameHUD.center(),top=feet-HERO_ROOM.up,low=feet+HERO_ROOM.down
 if(!run?.land?.wild||Math.abs(x-200)>w/2+HERO_ROOM.side||y+h/2<top||y-h/2>low)return y
 return y-top<low-y?top-h/2:low+h/2
}
const HERO_ROOM={up:30,down:28,side:16}
function mapLabel(x,y,text,color='#ffe69d'){
 if(collectSigns){
  const sign=worldSigns[signCount++]??={}
  sign.x=x;sign.y=y;sign.text=text;sign.color=color
  return
 }
 c.save();c.font='bold 12px system-ui';c.textAlign='center'
 const lines=labelLines(text,370),w=Math.max(...lines.map(l=>c.measureText(l).width))+20
 x=Math.min(395+gameHUD.wing-w/2,Math.max(5-gameHUD.wing+w/2,x))
 {const h=7+16*lines.length;y=clearOfWukong(x,y-14+h/2,w,h)+14-h/2}
 // A slip of paper with ink. The callers' light colours were for the old dark label.
 c.fillStyle='#f3e3b8f2';c.beginPath();c.roundRect(x-w/2,y-14,w,7+16*lines.length,4);c.fill();c.strokeStyle='#33200f';c.lineWidth=1.2;c.stroke()
 c.fillStyle='#33200f';lines.forEach((l,i)=>c.fillText(l,x,y+2+16*i));c.restore()
}
// Break a label that is wider than the screen, at a dot if there is one, otherwise between words.
function labelLines(text,max){
 text=String(text??'');if(c.measureText(text).width<=max)return [text]
 for(const gap of [' · ',' ']){
  const parts=text.split(gap),out=[parts[0]]
  for(const p of parts.slice(1)){const joined=out.at(-1)+gap+p;if(c.measureText(joined).width<=max)out[out.length-1]=joined;else out.push(p)}
  if(out.every(l=>c.measureText(l).width<=max))return out
 }
 return [text]
}
// First-map puzzles. Solved steps are saved in r.collected; attempts in progress are not.
function puzzles(r,w){
 const p=r.puzzle||(r.puzzle={lit:[],steps:[],show:-1,on:null})
 const has=k=>r.collected.includes(k),say=(text,s=2.5)=>{r.message=text;r.notice=r.time+s}
 const near=(o,d)=>Math.hypot(r.px-o.x,r.py-o.y)<d
 // Lanterns: sun, moon, star.
 if(!has(45))for(const l of w.lanterns){
  if(!near(l,48)||p.lit.includes(l.i)){continue}
  if(l.i===p.lit.length){p.lit.push(l.i);say(p.lit.length<3?l.mark+' The lantern catches light':'✦ All three burn. The falls part!',3)}
  else{p.lit=[];say('The flames gutter out. Begin again.')}
  if(!r.fighter&&r.land.route&&r.wave===3){
   r.collected=r.collected.filter(id=>id!==89&&id!==90)
   if(p.lit.length<3){for(let i=0;i<p.lit.length;i++)r.collected.push(89+i);saveQuest(r)}
  }
  if(p.lit.length===3){r.partedAt=r.time;r.collected.push(45);saveQuest(r)}
 }
 if(near(w.tablet,70)&&!(r.notice>r.time))say(w.tablet.text,3.5)
 // Golden peaches lost by the troop.
 for(const o of w.lost)if(!has(o.id)&&near(o,36)){
  r.collected.push(o.id);saveQuest(r)
  const n=w.lost.filter(q=>has(q.id)).length
  say(n<5?'Golden peach '+n+' / 5':'All 5 peaches found. Go to the storehouse.',3)
  if(satchel.got('peaches'))r.notice=0
 }
 // Birthplace stone: the marks flash an order when you come near.
 if(!has(46)){
  if(near(w.stone,420)&&p.show<0&&!p.steps.length)p.show=r.time
  if(!near(w.stone,520)){p.show=-1;p.steps=[]}
  const playing=p.show>=0&&r.time-p.show<w.order.length*.8+.4
  let on=null
  for(const m of w.marks)if(near(m,42))on=m.i
  if(!playing&&on!==null&&on!==p.on){
   if(on===w.order[p.steps.length]){
    p.steps.push(on);say('◆ '+p.steps.length+' / 4',1.2)
    if(p.steps.length===4){r.collected.push(46);saveQuest(r);say('✦ The stone wakes and glows warm.',3)}
   }else if(!p.steps.includes(on)){p.steps=[];p.show=r.time+.6;say('Wrong mark. Watch again.')}
  }
  p.on=on
 }
}
function puzzleView(w,r,cy){
 const ox=200-r.px,oy=cy-r.py,p=r.puzzle||{lit:[],steps:[]},has=k=>r.collected.includes(k)
 c.save();c.textAlign='center';c.font='bold 15px system-ui'
 const glow=(x,y,rad,col)=>{const l=c.createRadialGradient(x,y,2,x,y,rad);l.addColorStop(0,col);l.addColorStop(1,'#ffffff00');c.fillStyle=l;c.fillRect(x-rad,y-rad,rad*2,rad*2)}
 // The ridge foreground already carries the tablet, lanterns and cave mouth.
 for(const o of w.lost){
  if(has(o.id)||r.mini)continue
  const x=o.x+ox,y=o.y+oy+Math.sin(r.time*3+o.id)*3;if(x<-40-gameHUD.wing||x>440+gameHUD.wing||y<-40||y>gameHUD.height+40)continue
  glow(x,y-14,30,'#ffe26a99');sprite(c,8,x,y,30);glint(r,o,x+9,y-24)
 }
 const playing=p.show>=0&&r.time-p.show<w.order.length*.8+.4,k=Math.floor((r.time-p.show-.2)/.8)
 for(const m of w.marks){
  const x=m.x+ox,y=m.y+oy;if(x<-60-gameHUD.wing||x>460+gameHUD.wing||y<-60||y>gameHUD.height+60)continue
  const done=has(46)||p.steps?.includes(m.i),flash=playing&&k>=0&&w.order[k]===m.i
  c.fillStyle='#00000030';c.beginPath();c.ellipse(x,y+4,36,14,0,0,7);c.fill()
  sprite(c,'step2',x,y+13,27)
  c.beginPath();c.ellipse(x,y-3,18,7,0,0,7);c.strokeStyle=flash?'#ffeba3':'#fce197';c.lineWidth=1.6;c.stroke()
  if(flash||done){c.fillStyle=flash?'#fff1a0':'#8fe9d6';c.fill()}
  c.fillStyle=flash?'#7a4b00':'#5e584a';c.font='bold 11px system-ui';c.fillText('◆',x,y)
  if(flash)glow(x,y,60,'#fff3a0aa')
 }
 c.restore()
}
// World units relative to the cave. One continuous rim wraps around the sheer slopes and upper pool.
const escarpment=[[-73,18],[-118,12],[-302,26],[-436,27],[-489,95],[-598,149],[-664,42],[-814,40],[-949,-73],[-1206,-128],[-1497,-191],[-1474,-308],[-1203,-362],[-1029,-435],[-787,-491],[-736,-594],[-991,-639],[-950,-717],[-608,-842],[-1078,-793],[-1084,-891],[-715,-1016],[-927,-1029],[-918,-1109],[-603,-1214],[-741,-1224],[-756,-1319],[-479,-1396],[-260,-1442],[0,-1516],[163,-1665],[463,-1660],[712,-1483],[772,-1275],[908,-1203],[715,-1064],[1075,-969],[1021,-859],[763,-854],[966,-727],[942,-654],[719,-611],[855,-473],[1093,-425],[1377,-449],[1450,-294],[1198,-260],[972,-107],[807,-67],[741,83],[571,112],[490,98],[425,20],[294,26],[159,19],[73,18],[40,-70],[-40,-70]]
function cliffSolid(x,y,open){
 if(window.JadeSeal?.ledge(x,y))return false
 if(x< -1500||x>1455||y>151||y< -1670)return false
 if(!open&&Math.abs(x)<=74&&y<=18&&y>=-71)return true
 let inside=false
 for(let i=0,j=escarpment.length-1;i<escarpment.length;j=i++){
  const [ax,ay]=escarpment[i],[bx,by]=escarpment[j]
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside
 }
 return inside
}

// Water Curtain Cave. Terrain layers have transparent edges and share the same origin
// as the collision contour. Cache the ridge in terrain tiles, then draw the moving
// water below the foreground bank and the three interactive lanterns.
const mountainArt=(()=>{
 let ridge=asset('art/ridge.webp'),shore=asset('art/shore.webp'),water=asset('art/water.webp')
 const sw=1240/1440,sh=640/700,TAU=Math.PI*2
 let c,seed=23,world,poolSource,ready=false
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const mix=(a,b,t)=>a+(b-a)*t, frac=x=>x-Math.floor(x)
const art={}
function layer(w,h,draw){
 const prev=c,s=SeaMemory.canvas()
 s.width=w;s.height=h;c=s.getContext('2d');c.imageSmoothingQuality='high';draw();c=prev;return s
}
function cut(name,img,x,y,w,h){
 art[name]=layer(w,h,()=>c.drawImage(img,x,y,w,h,0,0,w,h))
}
function stamp(name,x,y,w,h,opacity=1,flip=false){
 const a=art[name]; h=h||w*a.height/a.width
 c.save();c.globalAlpha*=opacity;c.translate(x,y);if(flip)c.scale(-1,1)
 c.drawImage(a,-w/2,-h,w,h);c.restore()
}
function glow(x,y,w,h,color,end='#ffffff00'){
 c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color);g.addColorStop(1,end);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
const foot=[[720,707,42],[714,735,56],[729,764,59],[742,798,69],[716,828,64],[702,859,72],[720,905,87],[707,935,80],[721,961,92]]
const falls=[{key:'west',x:417,y:79,w:332,h:632},{key:'east',x:1025,y:69,w:337,h:638},{key:'veil',x:720,y:96,w:152,h:596}]
// Light follows accelerating filaments. The crest and rock silhouettes stay anchored.
function prepare(f,index){
 const w=f.w,h=f.h
 f.surface=layer(w,h,()=>{})
 f.clip=layer(w,h,()=>c.drawImage(art[f.key],0,0,w,h))
 f.j=index
 f.ribbons=Array.from({length:108},()=>({
  u:rand(),p:rand(),v:.51+rand()*.38,phase:rand()*TAU,
  len:rand()*.105+.037,thick:.6+Math.pow(rand(),3)*6.1,highlight:rand()>.18
 }))
 f.drops=Array.from({length:index===2?36:82},()=>({
  x:(rand()-.5)*w*.68,y:rand()*25,k:rand(),dx:(rand()-.5)*157,dy:60+rand()*212,s:.58+rand()*1.78
 }))
}
function stream(f,t){
 const {w,h,j}=f,context=c
 c=f.surface.getContext('2d');c.clearRect(0,0,w,h)
 c.drawImage(f.clip,0,0)
 c.globalCompositeOperation='source-atop'
 c.lineCap='round'
 for(const a of f.ribbons){
  const p=frac(t*a.v+a.p),u=a.u
  const y=(p*.31+p*p*.86-.06)
  if(y>1.02)continue
  const xAt=v=>{
   const drift=j===0?.16*Math.exp(-v*3):j===1?-.14*Math.exp(-v*4):0
   const width=.61+.32*Math.sqrt(Math.max(0,v))
   return w*(.5+drift+width*(u-.5))+(3.1*Math.sin(12*v+u*17+t*3)+1.4*Math.sin(30*v+t*4+a.phase))*(.5+v)
  }
  const tail=y-a.len*(.56+p*1.33)
  c.globalAlpha=(a.highlight?.57:.19)*Math.sin(Math.PI*p)
  c.strokeStyle=a.highlight?'#ecffff':'#006c86'
  c.lineWidth=a.thick
  c.beginPath();c.moveTo(xAt(tail),tail*h)
  c.quadraticCurveTo(xAt((y+tail)*.5),(tail+y)*.5*h,xAt(y),y*h);c.stroke()
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 c=context
}
function cascade(f,t,a){
 const {w,h,x,y,j}=f
 stream(f,t)
 if(!a){c.drawImage(f.surface,x-w/2,y);return}
 // A widening gap divides the lower veil, leaving the spring at the top intact.
 const cut=w*.5
 for(let z=0;z<h;z+=2){
  const v=z/h,b=Math.max(0,Math.min(1,(v-.27)/.51)),s=b*b*(3-2*b)*a
  const edge=(96+4*Math.sin(13*v+t*3))*s,d=cut*(1-s*.31)
  for(const side of [-1,1]){
   const src=side<0?0:cut,dest=x+(side<0?-edge-d:edge)
   c.drawImage(f.surface,src,z,cut,2,dest,y+z,d,2)
  }
 }
}
function splash(f,t,open){
 const {j,x,y,w,h}=f
 const ty=y+h
 for(const sign of (j===2?[-1,1]:[0])){
  const split=sign*open,scale=1-Math.abs(split)*.43
  const cx=x+split*138,alpha=sign?.68:1
  for(let k=0;k<3;k++){
   const ph=frac(t*.48+k/3+j*.22)
   stamp('wave',cx,ty+47+ph*87,(w*.55+ph*w*1.22)*scale,65+ph*158,(1-ph)*.65*alpha,!!(k%2))
  }
  glow(cx,ty+11,w*.57*scale,42,'#ddfffbd2','#afffff00')
  stamp('spray',cx,ty+31,w*1.16*scale,123,alpha*.84,j===1)
  for(let i=0;i<5;i++){
   const p=frac(t*(.96+i*.056)+i*.225+j*.23)
   const cx2=cx+(i-2)*w*.173*scale
   const a=.74*Math.sin(p*Math.PI)*alpha
   stamp('spray',cx2,ty+19+p*17,w*(.28+p*.28)*scale,(40+42*Math.sin(p*Math.PI))*(j===2?.7:1),a,!!(i%2))
  }
  // Ballistic droplets launch from the contact band and descend back into the pool.
  c.lineCap='round';c.strokeStyle='#eeffff'
  for(const d of f.drops){
   const life=2*d.dy/645,q=frac(t/life+d.k),age=life*q
   const X=cx+d.x*scale+d.dx*age,Y=ty+d.y-age*(d.dy-322.5*age)
   c.globalAlpha=.91*alpha*Math.sin(q*Math.PI)
   c.lineWidth=d.s;c.beginPath();c.moveTo(X,Y);c.lineTo(X+d.dx*.009,Y+(645*age-d.dy)*.009);c.stroke()
  }
  c.globalAlpha=1
  for(let i=0;i<5;i++){
   const p=frac(t*(.188+i*.012)+i*.203+j*.133)
   const d=(i%2?1:-1)*w*(.15+.53*p)*scale
   stamp('mist',cx+d,ty+42-129*p*p,w*(.75+.89*p)*scale,96+127*p,.28*alpha*Math.sin(p*Math.PI),!!(i%2))
  }
 }
}
let lights
function pool(t){
 // A shallow wave field refracts the caustics beneath the surface.
 for(let y=705;y<920;y+=3){
  const r=Math.sin((y-705)*Math.PI/276)
  const offset=r*(3.2*Math.sin(y*.11-t*3)+1.6*Math.sin(y*.31+t*4.6))
  c.drawImage(poolSource,130+offset,y+1.15*r*Math.cos(.25*y-3*t),1180,3,130,y,1180,3)
 }
 for(const [x,v] of [[417,1],[1025,-1],[720,.5]]){
  const a=x===720?.22:.47
  for(let i=0;i<39;i++){
   const y=737+i*4.5,w=124-i*2.6
   c.globalAlpha=a*(1-i/39)*(.5+.33*Math.cos(i*1.7+t*3))
   c.fillStyle='#c8fffc'
   const dx=11*Math.sin(i*.31-t*3.6)+16*Math.sin(i*2.2+t*2.9*v)
   c.beginPath();c.ellipse(x+dx,y,w*(.7+.2*Math.sin(t*3+i)),2.75,0,0,TAU);c.fill()
  }
 }
 c.globalAlpha=1
 for(const d of lights){
  const p=frac(t*d.speed+d.p),x=d.x+11*Math.sin(p*TAU+d.p),y=d.y+p*14
  c.globalAlpha=.78*Math.pow(Math.sin(p*Math.PI),4)
  c.fillStyle='#eefff5';c.beginPath();c.ellipse(x,y,d.w,.6+randConst(d.p)*.85,0,0,TAU);c.fill()
  if(d.w>8){
   c.beginPath();c.ellipse(x,y,.78,3.35,0,0,TAU);c.fill()
  }
 }
 c.globalAlpha=1
 for(const [i,[x,y,w]] of foot.entries()){
  const p=frac(t*.61+i*.36)
  c.strokeStyle='rgba(209,255,248,'+(.42*(1-p))+')'
  c.beginPath();c.ellipse(x,y-4,w*(.55+.28*p),w*(.12+.08*p),0,0,Math.PI);c.stroke()
 }
}
const randConst=p=>frac(314.1*p)
// Summit tarn. The water changes direction above the crest, splitting around
// two rock spurs. All the little strands follow the same downhill current.
const spillBeds=new Map()
function lakeFlow(t){
 c.save()
 c.scale(1/sw,1/sh);c.translate(-25,-490)
 const edge=new Path2D('M600 283 Q659 272 730 284 L756 310 769 351 831 364 841 401 901 444 961 471 918 496 851 519 800 580 523 573 495 526 402 527 367 465 463 418 468 382 541 345 531 315 Z')
 c.save()
 glow(684,411,294,147,'#2360839c','#48759300')
 glow(607,345,171,94,'#143952af','#083b5d00')
 glow(837,474,220,119,'#579cafa5','#45788300')
 glow(614,481,281,107,'#6fb6c098','#7cd3da00')
 c.clip(edge)
 for(let i=0;i<108;i++){
  const x=650+Math.sin(i*64)*342,y=265+frac(i*.719)*264
  c.fillStyle=i%4?'#d9f6fc30':'#12394635'
  c.beginPath();c.ellipse(x+5*Math.sin(t+i),y,2+frac(.71*i)*23,.5+frac(.6*i),0,0,TAU);c.fill()
 }
 c.restore()
 // The headwater enters from a notch, then runs out into shallow riffles.
 for(let i=0;i<34;i++){
  const d=Math.sin(i*89)*17
  const g=c.createLinearGradient(0,197,0,286)
  g.addColorStop(0,'#9fe4e700');g.addColorStop(.68,i%3?'#ccfffa66':'#61b9b87d');g.addColorStop(1,'#9fe4e700')
  c.strokeStyle=g;c.lineWidth=1.7;c.beginPath();c.moveTo(642+d,197);c.lineTo(645+d*1.67,281);c.stroke()
 }
 glow(648,278,46,24,'#98f2ffd7','#79d6f000')
 for(let i=0;i<52;i++){
  const s=frac(i*.483+t*.65),x=644+Math.sin(i*93)*(13+21*s),y=258+s*39
  c.globalAlpha=(1-s)*.65
  c.fillStyle=i%3?'#f4ffff':'#9ce9ee'
  c.beginPath();c.ellipse(x,y,1+frac(i*.748)*7,1+2*(1-s),0,0,TAU);c.fill()
 }
 c.globalAlpha=1
 stamp('spray',645,286,106,43,.42)
 for(let i=0;i<3;i++){
  const p=frac(.46*t+i/3)
  stamp('wave',644,301+p*65,66+165*p,34+88*p,.43*(1-p))
 }
 function spill(x0,x1,y0,y1,w0,w1){
  const mid=u=>mix(x0,x1,u*u*(3-2*u)),width=u=>mix(w0,w1,u)
  const at=(u,d)=>mid(u)+width(u)*d+Math.sin(u*9+d*3)*5.2+Math.sin(u*39+d*84)*1.6
  const Y=(u,d)=>mix(y0,y1,u)+Math.sin(d*10+u*2)*3
  // Prepaint each outlet once. Many translucent, widening strokes create
  // a feathered boundary that follows the bend, including the outer banks.
  const left=Math.min(x0,x1)-126,top=y0-32
  if(!spillBeds.has(x1)){
   const bed=layer(390,276,()=>{
    c.translate(-left,-top)
    const g=c.createLinearGradient(0,y0,0,y1)
    for(const [p,k] of [[0,'#69b7c100'],[.22,'#69b7c100'],[.38,'#6bbec914'],[.57,'#61b4c232'],[.78,'#4ab9c880'],[.94,'#7dd9e096'],[1,'#8dd8d900']])g.addColorStop(p,k)
    c.strokeStyle=g;c.lineCap='round'
    for(let i=0;i<=104;i++){
     const d=i/52-1
     c.globalAlpha=.52*Math.min(1,Math.max(0,(1-d*d)*2))
     c.lineWidth=8+6*Math.sin(i*3.7)**2
     c.beginPath()
     for(let j=0;j<28;j++){
      const u=j/27
      c.lineTo(at(u,d),Y(u,d))
     }
     c.stroke()
    }
    c.globalAlpha=1
    for(let j=0;j<10;j++){
     const u=.59+.043*j
     stamp('mist',mid(u),Y(u,0)+25,width(u)*2.48,53,.06+j*.025,j%2)
    }
    for(const d of [-.97,.96])for(let j=0;j<8;j++){
     const u=.69+j*.041
     stamp('mist',at(u,d),Y(u,d)+12,55,40,.06+j*.027,j%2)
    }
   })
   spillBeds.set(x1,bed)
  }
  c.drawImage(spillBeds.get(x1),left,top)
  c.save()
  c.lineCap='round'
  for(let i=0;i<112;i++){
   const d=(2*frac(i*.618)-1)*.94,p=frac(.381*i+t*(.54+frac(i*.342)*.44)),u=p*.49+p*p*.56
   c.strokeStyle=i%5?'#efffff':'#0a6476';c.lineWidth=.54+frac(i*.53)*2.1;c.globalAlpha=Math.max(0,u-.42)*.64*(1-d*d*.48)
   c.beginPath()
   for(let j=0;j<7;j++){
    const v=u-j*(.004+.014*frac(i*.672))
    c.lineTo(at(v,d)+2*Math.sin(17*v+5*i+t*4),Y(v,d))
   }
   c.stroke()
  }
  c.restore()
  glow(x1,y1-19,w1*1.34,40,'#c5ffffc5','#99fcfa00')
  stamp('spray',x1,y1-4,w1*2.12,52,.31)
 }
 spill(567,444,388,612,79,80)
 spill(756,860,403,608,88,82)
 spill(647,649,432,648,59,39)
 c.restore()
}
function accents(t,a,r){
 for(const [i,l] of world.lanterns.entries()){
  const x=720+(l.x-world.falls.x)/sw,y=700+(l.y-world.falls.y)/sh
  
  const lit=r.collected.includes(45)||r.puzzle?.lit.includes(i)
  glow(x+1,y+1,13,4,'#272723b8','#221b1a00')
  c.fillStyle='#56382a';c.fillRect(x-2,y-46,4,46)
  c.fillStyle='#452c21';c.beginPath();c.roundRect(x-14,y-64,28,31,8);c.fill()
  c.fillStyle=lit?'#ac4630':'#413442';c.beginPath();c.roundRect(x-12,y-62,24,27,7);c.fill()
  
  c.globalCompositeOperation='lighter'
  if(lit)glow(x,y-51,39+3*Math.sin(t*3+i),43,a>.2?'#ffb53c8a':'#ffb9394e','#ff9b0000')
  c.globalCompositeOperation='source-over'
  c.fillStyle='#f3c675';c.fillRect(x-12,y-64,24,2)
  c.fillStyle='#f0bc65';c.fillRect(x-10,y-35,20,2)
  c.save();c.translate(x,y-49);c.fillStyle='#fff9d0';c.strokeStyle='#fff9d0'
  c.shadowColor='#89401f';c.shadowBlur=2;c.lineWidth=1.7
  c.beginPath()
  if(i===0){
   c.arc(0,0,4.6,0,TAU);c.fill();c.beginPath()
   for(let j=0;j<8;j++){c.rotate(Math.PI/4);c.moveTo(6,0);c.lineTo(9,0)}c.stroke()
  }else if(i===1){
   c.arc(1,0,7.6,-1.09,1.09,true);c.quadraticCurveTo(-5,0,4.5,-6.75);c.fill()
  }else{
   for(let j=0;j<10;j++){c.lineTo(0,j%2?-4:-9);c.rotate(Math.PI/5)}c.fill()
  }
  c.restore()
 }
 // Sparse windblown flakes above the snow ledges.
 c.fillStyle='#f5fcff'
 for(let i=0;i<132;i++){
  const phase=frac(i*.618+t*(.068+(i%5)*.005)),xx=frac(i*.32823)*1750-150+Math.sin(t*1.2+i)*9+phase*21,yy=-164+phase*625
  c.globalAlpha=.7*Math.sin(phase*Math.PI)
  c.beginPath();c.ellipse(xx,yy,1.1+(i%3)*.57,1.6+(i%4)*.6,-.38,0,TAU);c.fill()
 }
 c.globalAlpha=1
 if(a){
  c.globalAlpha=a;c.globalCompositeOperation='lighter'
  glow(720,638,73,66,'#0fafb083','#0bac9100')
  glow(720,652,52,14,'#8afef970','#50abff00')
  for(let n=1;n<18;n++){
   const p=frac(n*.33+t*(.27+.06*Math.cos(n)))
   c.globalAlpha=a*Math.sin(Math.PI*p)
   glow(719+51*Math.sin(n*97+t),655-p*65,3,3,'#b3fff0','#b3fff000')
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
}

function ground(g,f,X,Y){
 const x=Math.round(f.x)-1760,y=Math.round(f.y)-2030
 if(!ridge.naturalWidth||x>X+512||y>Y+512||x+3520<X||y+3030<Y)return
 g.drawImage(ridge,x,y,3520,3030)
}
// The basin picture ends across the stream. Its last stretch fades, so the stream below shows through.
let banks
const softFoot=()=>layer(shore.naturalWidth,shore.naturalHeight,()=>{
 const w=shore.naturalWidth,h=shore.naturalHeight,v=(c.drawImage(shore,0,0),c.createLinearGradient(0,h*.74,0,h*.97))
 v.addColorStop(0,'#0000');v.addColorStop(1,'#000');c.globalCompositeOperation='destination-out';c.fillStyle=v;c.fillRect(0,h*.74,w,h)
})
function animate(g,r,fx,fy,h,width=400){
 if(fx < -952||fx>width+952||fy< -670||fy>h+1650)return
 if(!ridge.complete||!shore.complete||!water.complete||!ridge.naturalWidth||!shore.naturalWidth||!water.naturalWidth)return
 c=g;world=r.land.wild
 if(!ready){
  const w=water
 cut('west',w,0,0,492,746);cut('veil',w,495,0,261,744);cut('east',w,759,0,495,746)
 cut('spray',w,0,755,636,254);cut('mist',w,660,746,592,283)
 cut('jade',w,0,1016,671,238);cut('wave',w,678,1038,576,216)

  poolSource=layer(1440,1024,()=>c.drawImage(ridge,-1140/sw,-1390/sh,3520/sw,3030/sh))
  falls.forEach(prepare)
  lights=Array.from({length:92},()=>({x:243+rand()*940,y:730+rand()*130,w:rand()**3*9+.8,p:rand(),speed:rand()*.7+.27}))
  ready=true
 }
 const t=r.time,open=r.collected.includes(45)
 const u=open?Math.min(1,(t-(r.partedAt??-2))*1.2):0,a=u*u*(3-2*u)
 c.save();c.translate(Math.round(fx),Math.round(fy))
 const local=()=>{c.translate(-620,-640);c.scale(sw,sh)}
 c.save();local()
 if(fy>466)lakeFlow(t)
 if(fy<h+560&&fy>-280){
  if(fy<h+35){
   c.save();c.beginPath();c.ellipse(720,742,600,170,0,0,TAU);c.clip();pool(t);c.restore()
  }
  for(const f of falls){
   const left=fx+(f.x-720)*sw
   if(left< -225||left>width+225)continue
   cascade(f,t,f.j===2?a:0)
   if(fy<h+180)splash(f,t,a)
  }
 }
 c.restore()
 if(fy<h+360)c.drawImage(banks||=softFoot(),-990,-360,1980,1040)
 c.save();local();accents(t,a,r);c.restore()
 c.restore()
}
return {ground,animate,dispose(){
 ridge=shore=water=poolSource=world=banks=null
 spillBeds.clear()
 for(const key in art)delete art[key]
}}
})()

function waterLife(w,r,cy,h){
 const ox=200-r.px,oy=cy-r.py
 c.save();c.lineCap='round'
 for(let i=0;i<w.pts.length-1;i++){
  const a=w.pts[i],b=w.pts[i+1],len=Math.hypot(b.x-a.x,b.y-a.y)
  if(Math.max(a.x,b.x)+ox<-300-gameHUD.wing||Math.min(a.x,b.x)+ox>700+gameHUD.wing||Math.max(a.y,b.y)+oy<-300||Math.min(a.y,b.y)+oy>h+300)continue
  for(let s=0;s<len;s+=46){
   const t=s/len,x=a.x+(b.x-a.x)*t+ox,y=a.y+(b.y-a.y)*t+oy
   if(x<-20-gameHUD.wing||x>420+gameHUD.wing||y<30||y>h+20)continue
   const k=Math.sin(r.time*2.2+s*.07+i*3)
   for(const side of [-1,0,1]){
    const px=x+side*Math.sin(i+s)*44,py=y+34+side*24+Math.sin(s+i)*9   // the far wall hides the upper half
    if(!w.inRiver(px-ox,py-oy,firstMap.riverWidth+36)||SunkWater.onSpan(w,px-ox,py-oy))continue
    c.strokeStyle='rgba(235,252,255,'+(.15+.25*Math.max(0,k))+')';c.lineWidth=2
    c.beginPath();c.moveTo(px-9+k*5,py);c.lineTo(px+9+k*5,py);c.stroke()
   }
  }
 }
 const fx=w.falls.x+ox,fy=w.falls.y+oy
 mountainArt.animate(c,r,fx,fy,h)
 c.restore()
}
// Flower-Fruit Mountain only. The clock is session state, independent of habit dates.
const mountainTime=(()=>{
 const watches={day:12,dusk:18,night:0,'third watch':0,dawn:6}
 let hour=12,paused=false
 function set(value){
  const h=typeof value==='string'?watches[value.trim().toLowerCase()]:value
  if(!Number.isFinite(h))throw RangeError('Use a numeric hour, day, dusk, night, third watch or dawn')
  hour=(h%24+24)%24
  if(run?.land?.wild)paint()
 }
 return {get hour(){return hour},get paused(){return paused},set,
  pause(value=true){paused=!!value},resume(){paused=false},
  advance(dt){if(!paused&&Number.isFinite(dt))hour=((hour+dt/20)%24+24)%24}}
})()
window.mountainTime=mountainTime
// Hour, colour, opacity and light strength. Smooth interpolation across midnight.
const skyKeys=[
 [0,24,31,91,.59,1],[4,24,31,91,.59,1],[5.4,111,87,162,.38,.68],
 [6,215,165,211,.28,.48],[7,255,207,125,.18,.26],[9,255,207,125,0,.08],
 [15,255,183,82,0,.08],[18,247,131,45,.31,.65],[19.5,128,69,127,.4,.85],
 [21,24,31,91,.59,1],[24,24,31,91,.59,1]
]
function lightStamp(color){
 const tile=document.createElement('canvas')
 tile.width=tile.height=192
 const g=tile.getContext('2d'),l=g.createRadialGradient(96,96,0,96,96,96)
 for(const [stop,a] of [[0,1],[.1,.72],[.3,.38],[.6,.14],[1,0]])l.addColorStop(stop,'rgba('+color+','+a+')')
 g.fillStyle=l;g.fillRect(0,0,192,192)
 return tile
}
const fireLight=lightStamp('255,165,53'),spiritLight=lightStamp('106,244,227'),goldLight=lightStamp('255,222,132')
function mountainLight(m,r,cy,h){
 const hour=mountainTime.hour,i=skyKeys.findIndex(k=>k[0]>hour)
 const a=skyKeys[i-1],b=skyKeys[i],u=(hour-a[0])/(b[0]-a[0]),t=u*u*(3-2*u)
 const mix=k=>a[k]+(b[k]-a[k])*t,strength=mix(5)
 c.save()
 MountainRender.sky(c,r,cy,mix)
 c.globalCompositeOperation='screen'
 function glow(o,dy,radius,stamp,intensity){
  const x=o.x-r.px+200,y=o.y-r.py+cy-dy
  if(x< -gameHUD.wing-radius||x>400+gameHUD.wing+radius||y<-radius||y>h+radius)return
  c.globalAlpha=intensity*strength
  c.drawImage(stamp,x-radius,y-radius,2*radius,2*radius)
 }
 if(r.subzone){
  for(const lamp of lingtai.lamps){
   glow(lamp,lamp.size*.72,84,fireLight,.88)
   glow(lamp,lamp.size*.72,17,goldLight,1)
  }
  glow(m.shrines[2],71,135,spiritLight,.75)
  glow({x:r.px,y:r.py},26,126,goldLight,.24)
  c.restore();return
 }
 const w=m.wild,p=r.puzzle,has=id=>r.collected.includes(id)
 if(Math.abs(r.px-w.stone.x)<390+gameHUD.wing&&Math.abs(r.py-w.stone.y)<h+180){
  const step=p&&p.show>=0?Math.floor((r.time-p.show-.2)/.8):-1
  for(const o of w.marks){
   const lit=!has(46)&&w.order[step]===o.i
   glow(o,3,lit?65:32,lit?goldLight:spiritLight,lit?.86:.57)
   c.globalAlpha=.84*strength;c.strokeStyle=lit?'#fff091':'#89f2dd';c.lineWidth=1.5
   c.beginPath();c.ellipse(o.x-r.px+200,o.y-r.py+cy-3,18,7,0,0,7);c.stroke()
   c.fillStyle=lit?'#fffab2':'#a7fffb';c.font='bold 11px system-ui';c.textAlign='center';c.fillText('◆',o.x-r.px+200,o.y-r.py+cy)
  }
 }
 for(const o of w.lamps){
  const y=o.size*.72
  glow(o,y,97,fireLight,.81+.04*Math.sin(r.fxTime*4+o.x))
  glow(o,y,19,goldLight,.98)
 }
 for(const [i,s] of m.shrines.entries())if(has(s.id)){
  const o=PrayerShrines.at(s,i)
  glow(o,34,120,fireLight,.7)
  glow(o,30,44,goldLight,.8)
 }
 for(const o of w.lanterns){
  const lit=has(45)||p?.lit.includes(o.i)
  glow(o,54,lit?105:43,fireLight,lit ? .65 : .17)
 }
 // Broken reflections run along the water, below the three puzzle lanterns.
 const fx=w.falls.x-r.px+200,fy=w.falls.y-r.py+cy
 if(fx>-170-gameHUD.wing&&fx<570+gameHUD.wing&&fy>-105&&fy<h+240){
  glow(w.falls,42,103,spiritLight,.53)
  c.lineWidth=1.6
  for(const lamp of w.lanterns){
   const lit=has(45)||p?.lit.includes(lamp.i)
   c.strokeStyle=lit?'#ffd58b':'#95ffff'
   for(let j=0;j<7;j++){
    const phase=r.time*3+j*2+lamp.i,dx=lamp.i===1?1:-1
    const x=fx+(lamp.i===2?29:dx*(99-j*3))+Math.sin(phase)*4
    const y=fy+(lamp.i===2?72:46)-j*4+Math.cos(phase)
    c.globalAlpha=strength*(lit ? .76 : .32)*(1-j/8)
    c.beginPath();c.moveTo(x-4,y);c.lineTo(x+6+Math.sin(phase)*4,y);c.stroke()
   }
  }
 }
 const k=Math.floor((r.time-p?.show-.2)/.8)
 for(const o of w.marks){
  if(p?.show>=0&&w.order[k]===o.i)glow(o,0,77,goldLight,.94)
  else if(has(46)||p?.steps.includes(o.i))glow(o,0,56,spiritLight,.48)
 }
 for(const o of w.lost)if(!has(o.id))glow(o,14,51,goldLight,.7)
 for(const o of w.secrets)if(!has(o.id)&&o.need.every(has))glow(o,20,104,spiritLight,.74)
 if(r.travel&&!r.travel.full)for(const o of w.life){
  if(Math.abs(o.x-r.px)>330+gameHUD.wing||Math.abs(o.y-r.py)>h+100)continue
  if(o.story&&!has(o.story.id))peachLight(o,r,cy,strength)
  if(o.kind==='wings')glow(o,23,49,goldLight,.37)
 }
 glow({x:r.px,y:r.py},26,126,goldLight,.24)
 c.restore()
 collectSigns=false
 for(let i=0;i<signCount;i++){
  const sign=worldSigns[i]
  mapLabel(sign.x,sign.y,sign.text,sign.color)
 }
 signCount=0
}
// Standing props on the first map, drawn per frame and split at Wukong's feet: those
// whose foot is above his are drawn before him, the rest after, so he walks behind
// canopies and roofs and in front of their bases.
function propsView(m,r,cy,h,front){
 const cam=r.cam,cz=cam?Math.max(.45,Math.min(.998,cam.zoom)):1
 const padX=cz<1?Math.ceil((gameHUD.width/cz-gameHUD.width)/2)+Math.ceil(Math.abs((cam?.x??r.px)-r.px))+80:0
 const padY=cz<1?Math.ceil((h/cz-h)/2)+Math.ceil(Math.abs((cam?.y??r.py)-r.py)+Math.abs(cam.cy-gameHUD.center()))+80:0
 const herd=m.wild?Wildlife.row(r,front):[];let next=0   // the wild animals, drawn in between the scenery (wildlife.js)
 const reach=gameHUD.width/2+180+padX;for(const o of m.tall(r.px-reach,r.py-cy-40-padY,r.px+reach,r.py-cy+h+300+padY)){
  if(front!==undefined&&(o.y>r.py)!==front)continue
  while(next<herd.length&&herd[next].y<o.y)Wildlife.draw(c,r,herd[next++],cy)
  const x=o.x-r.px+200,y=o.y-r.py+cy,extent=o.size*1.25+16
  if(x< -gameHUD.wing-extent-padX||x>400+gameHUD.wing+extent+padX||y< -extent-padY||y>h+2*extent+padY)continue
  // Scenery fades while it covers Wukong. The fade is kept on the prop, so it eases in and out.
  // Camp, Peach Valley and Bamboo Gorge pieces already do this in their own files.
  const hides=front&&!o.pv&&!o.fort&&!o.low&&!String(o.kind).startsWith('bg_')&&y-cy<o.size*.95&&Math.abs(x-200)<o.size*.42+10,goal=hides?PROP_FADE:1
  if(hides||o.seen<1){o.seen=(o.seen??1)+(goal-(o.seen??1))*.16;if(o.seen>.99)o.seen=1}
  const faded=o.seen<1;if(faded){c.save();c.globalAlpha=o.seen}
  if(o.pv&&window.PeachValley)PeachValley.drawProp(o,x,y,r);else if(o.mv)MonkeyVillage.drawProp(o,x,y,r);else if(o.fort)FortArt.draw(o,x,y,r);else sprite(c,o.look??(snowRockArt.naturalWidth?o.look=rockLook(o):rockLook(o)),x,y,o.size,o.flip)   // settle on a rock only once the snowy ones have loaded
  if(faded)c.restore()
 }
 while(next<herd.length)Wildlife.draw(c,r,herd[next++],cy)
  if(front===false)window.BridgeSeal?.draw(c,r,cy)
 if(front!==undefined)window.OpeningTrail?.draw(c,r,cy,h,front)
 window.SnowCamp?.draw(c,r,cy,h,front)
 window.NorthRoad?.draw(c,r,cy,h,front)
 window.WolfCave?.draw(c,r,cy,h,front)
 window.LoadoutSheet?.drawWorld(r,cy,front)
 PrayerShrines.draw(c,r,cy,front)
 RoadLife.draw(c,r,cy,front)
 if(r.mini&&front!==undefined)VillageGames.draw(c,r,cy,front)
 if(front)window.MonkeyVillage?.haze(c,r,h)
}
// An optional overview. The static part is a reduced copy of the real map
// tiles. Reuse the live waterfall, lantern progress and hero coordinates.
let peakTerrain=asset('art/peak.webp')
function nearPeak(r){
 const f=r.land.wild?.falls
 return f&&!r.trial&&Math.hypot(r.px-f.x,r.py-f.y)<480
}
function togglePeak(r){
 r.vista=!r.vista;r.travel.auto=false;keys.clear();drag=null
 deck();paint()
}
function ridgeView(r){
 const h=gameHUD.height,f=r.land.wild.falls,s=Math.min(.215,(h-114)/2550)
 c.save()
 c.fillStyle='#132623';c.fillRect(0,0,400,h)
 c.fillStyle='#ffe5a2';c.font='bold 15px system-ui';c.fillText('Water Curtain Cave',14,28)
 if(peakTerrain.naturalWidth){
  c.save();c.beginPath();c.rect(0,46,400,h-114);c.clip()
  c.translate(0,46);c.scale(s,s)
  const x=200/s,y=1940
  c.drawImage(peakTerrain,x-1680,y-2180,3360,3150)
  mountainArt.animate(c,r,x,y,(h-114)/s,400/s)
  heroSprite({...r,x:x+r.px-f.x,y:y+r.py-f.y})
  c.restore()
 }
 c.restore()
}
function walkView(r){
 if(r.den)return WolfCave.view(r)
 if(r.hall)return LionHall.view(r)
 if(window.JadeSeal?.atBank(r))return JadeSeal.paintBank(r)
 const m=r.land,n=goal(r),h=gameHUD.height,cy=gameHUD.center(),q=mission(r)
 signCount=0;collectSigns=!!m.wild&&!r.subzone
 if(r.subzone){
  zoneMap(r).view(r,q,cy,h)
  return r.travel&&!r.room&&travelHUD(r,m,n,h,cy,q)
 }
 const began=performance.now()
 terrain(m,r.px-200,r.py-cy,h)
 speedMeter.ground=performance.now()-began
 if(window.SnowCamp?.at){c.save();c.translate(200-r.px,cy-r.py);SnowCamp.floor(c,r);window.NorthRoad?.floor(c,r);c.restore()}
 if(m.wild){
  MountainLedge.valley(c,r.px-200,r.py-cy,h,r.time)
  waterLife(m.wild,r,cy,h);puzzleView(m.wild,r,cy)
  if(m.route&&has(112))drawRaft(r,m.route.raftDock,cy,true)
 }
 for(const [i,s] of m.shrines.entries()){
  const t=m.wild?{...s,...PrayerShrines.at(s,i)}:s
  const x=t.x-r.px+200,y=t.y-r.py+cy,lit=r.collected.includes(t.id)
  if(m.wild&&lit)continue   // a lit one has its candles; the light only calls him to one he hasn't prayed at
  if(x< -gameHUD.wing-70||x>470+gameHUD.wing||y< -60||y>h+210)continue
  if(m.wild)MountainRender.shrine(c,x,y,lit)
  else{
  const glow=c.createLinearGradient(x,y-180,x,y)
  glow.addColorStop(0,'#ffffff00');glow.addColorStop(1,lit?'#52ffe599':'#ffdd7099')
  c.fillStyle=glow;c.fillRect(x-14,y-180,28,180)
  }
  for(let j=0;j<14;j++)circle(x+Math.sin(j*5+r.time)*34,y-(j*9+r.time*30)%122,1.6,lit?'#acfff5':'#fff8ad')
  if(!r.trial)placeLabel(x,y+22,(lit?'✦ ':'◇ ')+t.title,lit?'#70ffdc':'#ffe39d')
 }
 if(!m.wild)for(let i=0;i<25;i++){
  const x=(i*129+r.time*13+Math.sin(i+r.time)*9-r.px*.35+12000)%430
  const y=(i*95+r.time*19-r.py*.4+12000)%(h+30)
  c.save();c.translate(x,y);c.rotate(i+r.time);c.fillStyle=fieldTheme(m.id,r.px,r.py)[3]+'cc';c.beginPath();c.ellipse(0,0,2.8,m.id===1?2.8:1.2,0,0,7);c.fill();c.restore()
 }
 if(m.wild&&r.travel&&!r.travel.full)trailLifeView(r,cy,h)
 if(m.folk)folkView(m,r,cy)
 for(const [i,p] of m.peaches.entries())if(!r.collected.includes(i))sprite(c,8,p.x-r.px+200,p.y-r.py+cy+Math.sin(r.time*4)*3,32)
 if(!r.travel){
  if(m.wild){
   propsView(m,r,cy,h)
  }
  return
 }
 for(const [i,o] of (r.fighter?m.wild.forts:m.nodes).entries()){
  const x=o.x-r.px+200,y=o.y-r.py+cy
  if(i!==r.wave&&(x< -180-gameHUD.wing||x>580+gameHUD.wing||y< -120||y>h+150))continue
  if(i<(r.fighter?Fighter.index(r.fighter):r.wave)){placeLabel(x,y,'✓ Cleared','#9cffa9');continue}
  if(i===(r.fighter?Fighter.index(r.fighter):r.wave)&&q&&q.type!=='fight')continue
  if(i===(r.fighter?Fighter.index(r.fighter):r.wave)){
   c.save();c.translate(200-r.px,cy-r.py)
   const viewer={x:r.px,fxTime:r.fxTime,buff:r.buff}
   for(const f of o.pack)if(Math.abs(f.x-r.px)<260+gameHUD.wing&&Math.abs(f.y-r.py)<520)drawFoe(f,viewer)
   c.restore()
  }else placeLabel(x,y,'◇ '+(i+1),'#e4dcc1')
 }
 if(r.roamers){
  c.save();c.translate(200-r.px,cy-r.py)
  const viewer={x:r.px,fxTime:r.fxTime,buff:r.buff}
  for(const p of r.roamers)if(!p.gone)for(const f of p.foes)if(Math.abs(f.x-r.px)<260+gameHUD.wing&&Math.abs(f.y-r.py)<520)drawFoe(f,viewer)
  c.restore()
 }
 const guide=guidePoint(r);guide.y+=cy-260
 if(!(q?.type==='offer'&&r.wave===5)&&guide.x>-50-gameHUD.wing&&guide.x<450+gameHUD.wing&&guide.y>35&&guide.y<450){
  const face=castPortrait(m.id,0)
  if(face)c.drawImage(face,guide.x-36,guide.y-41+Math.sin(r.time*3)*2,72,72)
  mapLabel(guide.x,guide.y+47,'Talk · '+atlas[m.id][3].split('|')[0],'#92ffdc')
 }
 if(m.tall)propsView(m,r,cy,h,false);else window.WolfCave?.draw(c,r,cy,h,false)
 if(m.wild&&window.PeachValley)PeachValley.drawWorld(r,cy,h)
 if(r.stops){drawTrailStops(r,cy,h);southCamp.draw(r,cy,h)}
 if(q?.type==='rescue')childrenView(r,cy)
  if(m.wild&&m.biomeOf){
  const bNow=m.biomeOf(r.px,r.py),surface=bNow.path||'dirt'
  r.stepPrints=r.stepPrints||[];r.stepSparks=r.stepSparks||[]
  const dxStep=r.lastStepX!=null?r.px-r.lastStepX:0,dyStep=r.lastStepY!=null?r.py-r.lastStepY:0
  const distStep=Math.hypot(dxStep,dyStep)
  if(r.walk>0&&distStep>17){
   const ang=Math.atan2(dyStep,dxStep),side=(r.stepCount=(r.stepCount||0)+1)%2?-1:1
   const turn=r.lastStepAng!=null?Math.abs(Math.atan2(Math.sin(ang-r.lastStepAng),Math.cos(ang-r.lastStepAng))):0
   const skid=turn>.75
   const fx=r.px-Math.sin(ang)*side*4.5,fy=r.py+16+Math.cos(ang)*side*2.2
   r.stepPrints.push({x:fx,y:fy,t:r.time,ang,surface,skid,life:surface==='snowstone'?6.5:4.5})
   if(r.stepPrints.length>28)r.stepPrints.shift()
   // Kick up biome-reactive ground particles (dust, petals, water droplets, bamboo leaves, needles, or snow powder).
   const pCount=surface==='snowstone'||surface==='blossom'?4:3
   for(let k=0;k<pCount;k++){
    const spAng=ang+Math.PI+(Math.random()-.5)*1.5,spd=14+Math.random()*24
    r.stepSparks.push({x:fx,y:fy,vx:Math.cos(spAng)*spd,vy:Math.sin(spAng)*spd-(surface==='blossom'?14:8),t:r.time,life:.45+Math.random()*.4,surface,sz:1.6+Math.random()*2.2,rot:Math.random()*6})
   }
   if(r.stepSparks.length>32)r.stepSparks.splice(0,r.stepSparks.length-32)
   r.lastStepX=r.px;r.lastStepY=r.py;r.lastStepAng=ang
  }else if(r.lastStepX==null){r.lastStepX=r.px;r.lastStepY=r.py}
  r.stepPrints=r.stepPrints.filter(p=>r.time-p.t<p.life)
  for(const p of r.stepPrints){
   const age=r.time-p.t,fade=Math.max(0,1-age/p.life),sx=p.x-r.px+200,sy=p.y-r.py+cy
   if(sx<-30-gameHUD.wing||sx>430+gameHUD.wing||sy<30||sy>h+30)continue
   c.save();c.translate(sx,sy);c.rotate(p.ang)
   if(p.surface==='snowstone'){
    // Deep powder monkey-paw footprint (sunlit white rim + cool ice-blue pocket + refreeze glisten).
    if(p.skid){
     c.strokeStyle='rgba(120,148,172,'+(fade*.42)+')';c.lineWidth=4.5;c.lineCap='round'
     c.beginPath();c.moveTo(-10,0);c.lineTo(5,0);c.stroke()
     c.strokeStyle='rgba(248,252,255,'+(fade*.55)+')';c.lineWidth=1.5
     c.beginPath();c.moveTo(-9,-2.5);c.lineTo(4,-2.5);c.stroke()
    }else{
     c.fillStyle='rgba(250,253,255,'+(fade*.52)+')';c.beginPath();c.ellipse(-.6,-.8,5.4,3.1,0,0,7);c.fill()
     c.fillStyle='rgba(104,136,166,'+(fade*.48)+')';c.beginPath();c.ellipse(0,0,4.2,2.2,0,0,7);c.fill()
     // Subtle wet/refreezing glisten as footprint ages.
     if(age>1.6){c.fillStyle='rgba(220,244,255,'+(fade*.35)+')';c.beginPath();c.ellipse(1,-.4,1.6,.8,0,0,7);c.fill()}
    }
   }else if(p.surface==='pebble'){
    // Wet silt footprint + expanding water splash ripple ring.
    c.fillStyle='rgba(58,68,54,'+(fade*.40)+')';c.beginPath();c.ellipse(0,0,4.2,2.3,0,0,7);c.fill()
    if(age<.75){
     const rr=4+age*18
     c.strokeStyle='rgba(220,246,248,'+((1-age/.75)*.55)+')';c.lineWidth=1.1
     c.beginPath();c.ellipse(0,0,rr,rr*.58,0,0,7);c.stroke()
    }
   }else if(p.surface==='blossom'){
    // Pressed petal bed indentation.
    c.fillStyle='rgba(148,96,86,'+(fade*.30)+')';c.beginPath();c.ellipse(0,0,4,2.1,0,0,7);c.fill()
    c.fillStyle='rgba(248,186,206,'+(fade*.45)+')';c.beginPath();c.ellipse(3.6,-1.6,2.1,1.1,.4,0,7);c.fill()
   }else if(p.surface==='moss'){
    // Compressed dark loam breaking through bamboo humus.
    c.fillStyle='rgba(64,54,38,'+(fade*.38)+')';c.beginPath();c.ellipse(0,0,4.3,2.2,0,0,7);c.fill()
   }else if(p.surface==='stone'){
    // Compressed pine-needle / frosted granite scuff.
    c.fillStyle='rgba(110,122,126,'+(fade*.34)+')';c.beginPath();c.ellipse(0,0,3.8,2,0,0,7);c.fill()
    c.fillStyle='rgba(228,242,250,'+(fade*.28)+')';c.beginPath();c.ellipse(-1,-.6,2.2,1,0,0,7);c.fill()
   }else{
    // Southern Foothills: indented warm earth paw-print.
    c.fillStyle='rgba(116,84,52,'+(fade*.34)+')';c.beginPath();c.ellipse(0,0,4.1,2.1,0,0,7);c.fill()
   }
   c.restore()
  }
  r.stepSparks=r.stepSparks.filter(p=>r.time-p.t<p.life)
  for(const p of r.stepSparks){
   const age=r.time-p.t,fade=Math.max(0,1-age/p.life)
   const sx=p.x+p.vx*age-r.px+200,sy=p.y+p.vy*age+age*age*18-r.py+cy
   c.save();c.translate(sx,sy);c.rotate(p.rot+age*4)
   if(p.surface==='snowstone'){c.fillStyle='rgba(246,252,255,'+(fade*.85)+')';c.beginPath();c.arc(0,0,p.sz,0,7);c.fill()}
   else if(p.surface==='blossom'){c.fillStyle='rgba(250,188,208,'+(fade*.85)+')';c.beginPath();c.ellipse(0,0,p.sz*1.3,p.sz*.65,0,0,7);c.fill()}
   else if(p.surface==='pebble'){c.fillStyle='rgba(216,244,250,'+(fade*.8)+')';c.beginPath();c.arc(0,0,p.sz*.8,0,7);c.fill()}
   else if(p.surface==='moss'){c.fillStyle='rgba(138,126,72,'+(fade*.75)+')';c.beginPath();c.ellipse(0,0,p.sz*1.4,p.sz*.5,0,0,7);c.fill()}
   else if(p.surface==='stone'){c.fillStyle='rgba(156,112,72,'+(fade*.72)+')';c.beginPath();c.fillRect(-p.sz,-.5,p.sz*2,1.1)}
   else{c.fillStyle='rgba(196,162,112,'+(fade*.65)+')';c.beginPath();c.arc(0,0,p.sz*.9,0,7);c.fill()}
   c.restore()
  }
 }
 if(r.travel&&r.dodgeTrail){
  const d=r.dodgeTrail,q=Math.max(0,d.t/.42)
  const ox=200+d.ox-r.px,oy=cy+d.oy-r.py,ex=200+d.dx*36,ey=cy+12+d.dy*36
  c.save();c.globalAlpha=q*.88
  const grad=c.createLinearGradient(ox,oy+12,ex,ey)
  grad.addColorStop(0,'rgba(255,232,140,0)');grad.addColorStop(.5,'rgba(255,236,158,.72)');grad.addColorStop(1,'rgba(255,248,210,.95)')
  c.strokeStyle=grad;c.lineWidth=9*q;c.lineCap='round'
  c.beginPath();c.moveTo(ox,oy+12);c.lineTo(ex,ey);c.stroke()
  c.translate(ex,ey);c.rotate(Math.atan2(d.dy,d.dx));c.fillStyle='#fff2b0'
  c.beginPath();c.moveTo(11,0);c.lineTo(-5,-7);c.lineTo(-2,0);c.lineTo(-5,7);c.closePath();c.fill()
  c.restore()
  c.save();c.globalAlpha=q*.55;c.fillStyle='#ebe0c6'
  c.beginPath();c.ellipse(ox,oy+18,16*(1.3-q*.3),8*(1.3-q*.3),0,0,7);c.fill();c.restore()
 }
 if(r.travel&&r.slashFX){
  const s=r.slashFX,q=Math.max(0,s.t/(s.heavy?.30:.20))
  c.save();c.translate(200+s.x-r.px,cy+s.y-r.py);c.globalAlpha=q
  if(s.heavy){
   const rad=HEAVY_RADIUS*(1.05-q*.45)
   c.strokeStyle='#ffe276';c.lineWidth=8*q;c.beginPath();c.arc(0,8,rad,0,Math.PI*2);c.stroke()
   c.fillStyle='rgba(255,212,84,'+(q*.22)+')';c.beginPath();c.arc(0,8,rad,0,Math.PI*2);c.fill()
  }else{
   c.rotate(s.a);if(s.big)c.scale(1.45,1.45);c.strokeStyle='#fff3ba';c.lineWidth=7*q;c.lineCap='round'
   c.beginPath();c.arc(0,0,28,-1.05,1.05);c.stroke()
   c.strokeStyle='#ffb938';c.lineWidth=3.5*q;c.beginPath();c.arc(2,0,32,-.85,.85);c.stroke()
  }
  c.restore()
 }
 if(r.trial?.stone>0)drawStone({...r,x:200,y:cy,stone:r.trial.stone})
 else{const up=ShrineTravel.lift(r,c,cy);heroSprite({...r,x:200,y:cy-up,aloft:up>0})}
 if(r.travel){
  if(r.charging>0){
   c.save();c.font='800 13px system-ui';c.textAlign='center';c.strokeStyle='#381a08';c.lineWidth=3.5
   const txt=r.charging>=.72?'HEAVY READY!':'CHARGING HEAVY...'
   c.fillStyle=r.charging>=.72?'#fff29a':'#ffdf80'
   c.strokeText(txt,200,cy-42);c.fillText(txt,200,cy-42);c.restore()
  }else if(r.callout){
   c.save();c.font='800 14px system-ui';c.textAlign='center';c.strokeStyle='#381a08';c.lineWidth=3.8
   c.globalAlpha=Math.min(1,r.callout.t*2.4);c.fillStyle=r.callout.col||'#ffe684'
   const cx=200+r.callout.x-r.px,cy2=cy+r.callout.y-r.py-(.8-Math.min(.8,r.callout.t))*14
   c.strokeText(r.callout.text,cx,cy2);c.fillText(r.callout.text,cx,cy2);c.restore()
  }
 }
 if(m.tall)propsView(m,r,cy,h,true);else window.WolfCave?.draw(c,r,cy,h,true)
 if(m.wild){
  if(m.biomeOf){
   const b=m.biomeOf(r.px,r.py)
   if(r.zoneName&&r.zoneName!==b.name){r.zoneBanner=b.name+' · '+b.elev+' m';r.zoneUntil=r.time+2.8}
   r.zoneName=b.name
  }
  mountainLight(m,r,cy,h)
 }
 travelHUD(r,m,n,h,cy,q)
}
function travelHUD(r,m,n,h,cy,q){
 if(r.mini){if(drag){circle(drag.a,drag.b,30,'#14221b66');circle(drag.x,drag.y,14,'#ffefc8aa')}return}
 if(!r.travel.full)GuidingWind.draw(c,r,200-r.px,cy-r.py,-gameHUD.wing,400+gameHUD.wing,0,h)
 if(!r.travel.full&&!r.subzone&&m.wild&&!r.hall)MapMatch.names(r,cy)
 if(r.subzone&&r.travel.full)return zoneMap(r).atlasView(r,q,h)
 if(!r.travel.full&&!r.hall)drawGiver(r,cy)
 if(!gameHUD.live&&r.localGoal&&!r.travel.full)mapLabel(200,67,'✦ '+r.localGoal.name,'#a8ffe3')
 else if(q){
  objectiveView(r,q,cy)
  if(!gameHUD.live&&!r.travel.full)mapLabel(200,65,q.label)
 }
 const target=r.localGoal||q?.point||n,dx=target.x-r.px,dy=target.y-r.py,len=Math.hypot(dx,dy)
 // No arrow to the quest: the Guiding wind shows the way when asked (Hayden, 2026-12-23).
 if(gameHUD.live)gameHUD.note(r,q,len);else{ c.fillStyle='#11261ff2';c.fillRect(0,0,400,46);c.fillStyle='#ffdc92';c.font='bold 14px system-ui';c.fillText('♥ '+r.hp+' / '+stats.hp,12,27);c.fillStyle='white';c.fillText(r.localGoal?'Local · '+southCamp.count()+'/3':'Quest '+(q?.type==='palace'||r.uq?q.number.trim():(r.wave+1)+' / 10'),234,27);c.fillStyle='#ffdb6c';c.fillText('◆ '+Math.round(len/unitsPerMetre)+' m',126,27)}
 if(!gameHUD.live&&!r.travel.full&&!drag&&!keys.size&&!r.travel.auto&&!r.trial)storyNote(r,h)
 if(!r.travel.full&&!r.hall&&nearPeak(r))mapLabel(51,gameHUD.live?cy-112:68,'View peak','#fff3d3')
 if(r.pin)trailCompass(r,cy)
 if(r.zoneUntil>r.time&&!(r.notice>r.time))placeLabel(200,gameHUD.live?cy-110:94,r.zoneBanner,'#d6f5ff')
 if(active&&r.notice>r.time&&!(r.subzone&&r.trial)){   // never over the pause screen or a card
  const byStone=m.wild&&Math.hypot(r.px-m.wild.stone.x,r.py-m.wild.stone.y)<245
  mapLabel(200,gameHUD.live?cy+58:byStone?Math.min(430,h-200):310,r.message)
 }
 if(drag){
  const ring=window.NorthRoad?.stick(r),loud=ring&&Math.hypot(drag.x-drag.a,drag.y-drag.b)>ring.walk
  if(ring)circle(drag.a,drag.b,ring.max,'#14221b40')
  circle(drag.a,drag.b,ring?.walk||30,'#14221b66');if(ring)circle(drag.a,drag.b,ring.walk,loud?'#ffb35ccc':'#cfeeffcc',true)
  circle(drag.x,drag.y,14,loud?'#ffb35ccc':'#ffefc8aa')
 }
 if(r.travel.full){
  c.fillStyle='#0a1514c9';c.fillRect(0,46,400,h)
  mapLabel(200,76,r.stops?'Open logbook  ·  '+r.stops.filter(o=>has(o.id)).length+'/'+r.stops.length+'  ›':atlas[m.id][0]+'   ·   5 km²',r.stops?'#a8ffe3':'#ffe69d')
  drawAtlas(m,r)
  mapLabel(200,457,r.localGoal?'✦ '+r.localGoal.name:q?'◆ '+q.label:'Blue · You     Gold · Quest     ◇ Shrine')
  mapLabel(200,486,'Visit shrines for +10% power each. Tap ✦ to travel.','#85ffdb')
  if(r.stops&&h>603)mapLabel(200,516,'5 km²  ·  Mint dots mark optional discoveries','#a8ffe3')
 }
}
function battlefield(){
 const i=run?.site??0,x=i%2*627,y=Math.floor(i/2)*418,h=gameHUD.height
 if(!valleys.naturalWidth)return
 c.drawImage(valleys,x+2,y+2,623,413,0,0,400,276)
 for(let j=276;j<h;j+=123){
  c.save();c.translate(0,j);if((j-276)%246===0){c.translate(0,123);c.scale(1,-1)}
  c.drawImage(valleys,x+2,y+231,623,184,0,0,400,123.5);c.restore()
 }
 for(let k=0;k<7;k++){
  const phase=k*27+(run?.fxTime||0)*11
  const px=k%2?394:5,py=222+k*48
  sprite(c,[1,3,4,2,0,7][i],px,py,35+Math.sin(phase*.01)*4)
 }
}
// Ch. 2 describes the King's duel. Ch. 13 describes the ambush, not a duel with Wukong.
const attacks={
 punch:['Punch',.44,72,.66,1],kick:['Kick',.56,85,1.16,1.15],
 charge:['Rush',.7,225,0,1.4],chop:['Cleave',.77,145,.46,2.1],
 snare:['Bind',.8,48,0,.55],pit:['Pit',.94,58,0,1.3],
 leap:['Pounce',.7,51,0,1.55],paw:['Swipe',.62,112,1.52,1.55],
 feast:['Feast',.96,105,Math.PI,1.7]
}
function nextMove(f){
 if(f.jade)return ['charge','pit','paw'][f.cycle%3]
 if(!f.featured)return f.role
 const list=[
 ['charge','punch','kick','chop'],['snare','pit','snare'],['leap','kick','charge'],
 ['snare','leap','pit','leap'],['paw','charge','pit'],['snare','leap','feast'],
 ['pit','charge','pit'],['charge','chop','paw'],['leap','charge','leap'],['leap','snare','kick']
 ][f.region]
 return list[f.cycle%list.length]
}
function planAttack(f,r){
 const type=nextMove(f),[label,duration,range,arc,power]=attacks[type]
 f.cycle++
 const a=Math.atan2(r.y-f.y,r.x-f.x),d=Math.min(range,dist(f,r)+55)
 const ground=['snare','pit','leap'].includes(type),lane=type==='charge'
 const title=f.featured?['Havoc','Ink','Mirror','Hunt','Gale','Wraith','Flame','Fury','Dive','Moon'][f.region]:
 [['Claw','Bell'],['Rush','Pincer'],['Kick','Drum'],['Swipe','Rush'],['Swipe','Dust'],['Mist','Leap'],['Smoke','Ember'],['Rush','Smash'],['Web','Glare'],['Frost','Heat']][f.region][f.slot-1]
 f.plan={type,label:title,a,arc,power:power*(f.roamer&&onFirstMap()?PATROL_POWER:1),duration,left:duration,ground,lane,ox:f.x,oy:f.y,
 radius:range*(f.boss&&type!=='charge'?1.18:1),width:f.boss?36:25,
 x:lane?clampX(f.x+d*Math.cos(a)):r.x,y:lane?clampY(f.y+d*Math.sin(a)):r.y}
 if(f.jade){
  const p=f.plan
  p.label=lane?'Bell charge':ground?'Stone slam':'Claw sweep'
  p.duration=p.left=lane?1:ground?1.08:.84
  p.radius=ground?58:lane?225:86;p.width=29
  if(lane)confineDuel(p)
  if(rough(r)&&f.hp<=f.max/2){p.duration*=LION_RAGE[0];p.left=p.duration;f.chained=!f.chained}
 }
}
function landAttack(f,r,p,hurt){
 if(f.region===2&&f.slot===2)r.drum=2.8
 if(f.region===0&&f.slot===2&&!f.called&&r.foes.length<7&&!r.summoned){
  f.called=true;r.summoned=true
  const used=new Set(r.foes.map(o=>o.seed))
  const seed=[12,10,8,6,4,2].find(v=>v>=2*(3+Math.floor((r.wave-1)/2))&&!used.has(v))
  if(seed!=null)r.foes.push(reinforcement(r,{...f,skin:null,ma:null,called:true,seed,slot:1,role:'punch',plan:null,t:1.5,homeX:f.homeX+22,x:f.x+22},Math.ceil((f.baseMax??f.max)*.55)))
 }
 if((f.region===6||f.region===1&&f.featured||f.region===8&&f.slot===1)&&p.ground){
  const effect=f.region===6?'ember':f.region===8?'web':'ink'
  r.hazards.push({x:p.x,y:p.y,radius:p.radius*.77,life:2.2,effect})
 }
 const inside=p.ground?dist(r,p)<=p.radius:
 dist(f,r)<=p.radius&&Math.cos(Math.atan2(r.y-f.y,r.x-f.x)-p.a)>=Math.cos(p.arc)
 r.bursts.push({...p,t:.32})
 if(!inside||r.stone||r.inv>0)return
 if(f.region===4||f.region===5)r.haze=1.6
 hurt(p.power)
 if(p.type==='snare'||p.type==='pit')r.bound=p.type==='snare'?1.4:.7
 if(p.type==='feast')f.hp=Math.min(f.max,f.hp+Math.ceil(f.max*.065))
 if(['kick','paw'].includes(p.type)){
  const a=Math.atan2(r.y-f.y,r.x-f.x)
  r.x=clampX(r.x+33*Math.cos(a));r.y=clampY(r.y+33*Math.sin(a))
 }
}
function monsterTick(f,r,dt,hurt)
{
 if(f.guard||f.den||f.pupil||f.sea||f.uw||f.region===0&&f.featured&&f.boss)return HavocBoss.tick(f,r,dt,hurt)
 const rage=f.boss&&!f.jade&&f.hp<=f.max/2
 if(f.dash){
  const p=f.dash,q=Math.min(1,(p.t+=dt)/.32)
  f.x=p.ox+(p.x-p.ox)*q;f.y=p.oy+(p.y-p.oy)*q
  if(p.lane&&dist(f,r)<p.width)hurt(p.power)
  if(q===1){if(!p.lane)landAttack(f,r,p,hurt);else r.bursts.push({...p,t:.32});f.dash=null;f.release=.32}
  return
 }
 if(f.plan){
  const p=f.plan
  if((p.left-=dt)>0)return
  f.lastMove=p.type;f.release=.32;f.plan=null;f.t=(1.55-.075*r.wave)*(rage?.48:f.boss?.75:1)*(f.roamer&&onFirstMap()?PATROL_REST:1)
  if(f.jade&&rough(r)&&f.hp<=f.max/2)f.t=LION_RAGE[f.chained?1:2]
  if(p.lane||p.type==='leap')f.dash={...p,t:0}
  else landAttack(f,r,p,hurt)
  return
 }
 const d=dist(r,f)||1,type=nextMove(f),reach=attacks[type][2]
 const remote=['pit','snare','leap'].includes(type)
 const pace=(64+r.wave*5)*(f.roamer&&onFirstMap()?PATROL_PACE:1)*(rage?1.35:1)*(r.drum>0?1.36:1)
 if(f.region===2&&f.featured&&r.animal)f.t-=dt*.45
 if(f.region===4&&f.slot===1&&!f.fled&&f.hp<f.max*.6){f.fled=true;f.hop=.45}
 if(f.hop>0&&(f.hop-=dt)>0){f.x+=(f.x-r.x)/d*135*dt;f.y+=(f.y-r.y)/d*135*dt;return}
 const stop=remote?150:type==='charge'?95:reach*.62
 if(d>stop){
  f.x=clampX(f.x+(r.x-f.x)/d*dt*pace);f.y=clampY(f.y+(r.y-f.y)/d*dt*pace)
 }
 // Separate attackers so they can surround the player without occupying the same spot.
 for(const e of r.foes)if(e!==f){
  const gap=dist(f,e)||1
  if(gap<46){const push=(46-gap)*dt*4/gap;f.x=clampX(f.x+(f.x-e.x)*push);f.y=clampY(f.y+(f.y-e.y)*push)}
 }
 if(d<28){const sep=(28-d)*dt*6/d;f.x=clampX(f.x+(f.x-r.x)*sep);f.y=clampY(f.y+(f.y-r.y)*sep)}
 if((f.t-=dt)<=0&&(remote||d<=reach*.92)){if(mayStrike(f,r))planAttack(f,r);else circle4turn(f,r,dt)}
}
// Burning patches lie flat on the ground, so their burn area is flat too.
const inHazard=(r,z)=>Math.hypot(r.x-z.x,(r.y-z.y)/(z.flat?MobAnimator.GROUND_FLAT:1))<z.radius
function enemyMagic(p,q,impact){
 if(p.label==='Claw'||p.label==='Bell'||p.label==='Havoc')return mountainCue(p,Math.max(0,Math.min(1,q)),impact)
 c.save()
 q=Math.min(1,Math.max(0,q))
 const a=p.a,R=p.radius,L=p.label,phase=impact?1+q:q
 const hue=({Ink:'#ad81ff',Flame:'#ff6921',Smoke:'#ff8149',Ember:'#ff8723',Mirror:'#92ceff',Gale:'#ffcf66',Dive:'#ffe575',Web:'#f0deff',Glare:'#aaffa3',Moon:'#d5faff',Wraith:'#e5baff',Dust:'#ffdb89',Mist:'#bfaaff',Frost:'#78daff',Heat:'#ff8954',Drum:'#ffc56b'})[L]||'#ffab52'
 const alpha=impact?1-q*q:.4+.6*q
 c.lineCap=c.lineJoin='round'
 function line(x,y,X,Y,col,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function ring(x,y,rad,start,end,col,w){
  c.beginPath();c.arc(x,y,Math.max(.2,rad),start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function sparks(x,y,d,n){
  for(let j=0;j<n;j++){
   const angle=j*2.4+phase*.4,l=d*(.56+.44*Math.sin(j*7+phase)),u=Math.cos(angle),v=Math.sin(angle)
   line(x+u*l,y+v*l,x+u*(l+6),y+v*(l+6),j%2?hue:'#fff6ce',j%3+1)
  }
 }
 c.globalAlpha=alpha
 if(p.lane){
  c.translate(p.ox,p.oy);c.rotate(a)
  const len=Math.hypot(p.x-p.ox,p.y-p.oy)
  if(!impact){
   for(let side of [-1,1])line(0,side*p.width,len,side*p.width,hue+'77',1)
   for(let j=0;j<4;j++){
    const x=len*((j+q*2)%4)/4
    for(let side of [-1,1])line(x,side*10,x+9,0,hue,2)
   }
  }else sparks(len,0,42*q,14)
 }else if(p.ground){
  c.translate(p.x,p.y)
  if(!impact){
   ring(0,0,R,0,7,hue+'92',1.5)
   ring(0,0,R,-1.57,6.283*q-1.57,hue,3)
   const x=p.ox-p.x,y=p.oy-p.y
   if(p.type!=='leap'){
    for(let i=0;i<12;i++){
     const u=Math.min(1,Math.max(0,q*1.28-i*.025))
     circle(x*(1-u),y*(1-u)-Math.sin(u*3.14)*42,5-i*.34,i<3?'#fff9db':hue)
    }
   }
  }
  const d=R*(impact?.9+.2*q:.25+.65*q)
  if(L==='Web'){
   for(let j=0;j<9;j++){
    c.rotate(Math.PI*2/9);line(0,0,d,0,hue,1.6)
    for(let k=1;k<4;k++){
     let r=d*k/3
     line(r,0,r*.766,r*.643,'#f2edff',1)
    }
   }
  }else if(L==='Flame'||L==='Ember'||L==='Smoke'){
   for(let j=0;j<18;j++){
    let x=d*.85*Math.sin(j*4),y=d*.78*Math.cos(j*4),h=(9+10*Math.sin(phase*12+j))*(impact?2.5:1)
    c.beginPath();c.moveTo(x-6,y);c.quadraticCurveTo(x-9,y-9,x+Math.sin(j)*8,y-h-7);c.quadraticCurveTo(x+13,y-8,x+5,y);c.fillStyle=j%2?'#ffbd38':'#fc471e';c.fill()
   }
  }else if(L==='Ink'||L==='Wraith'||L==='Mist'){
   for(let j=0;j<13;j++){
    const u=phase*4+j*2.4,x=Math.sin(u)*d*j/14,y=Math.cos(u)*d*j/14
    circle(x,y,5+j*.62,L==='Ink'?'#1d1037c9':'#ab92e58c')
    ring(x,y,5+j*.62,u,u+2,hue,1.8)
   }
  }else if(L==='Drum'||L==='Gale'||L==='Dust'){
   for(let j=0;j<5;j++){
    const u=(phase*2+j/5)%1
    ring(0,-u*22,u*R,phase*9+j,phase*9+j+(L==='Drum'?6.3:4),hue,3)
   }
  }else if(p.type==='leap'){
   c.save();c.rotate(a)
   for(let k of [-1,1])for(let j=0;j<5;j++){
    const spread=k*(10+j*6)*(1+phase*.25)
    line(12-j*4,spread*.3,-18-j*6,spread,impact?hue:'#3120329c',5-j*.7)
   }
   c.restore()
   if(impact)sparks(0,0,R*q,21)
  }else{
   for(let j=0;j<4;j++)ring(0,0,d*(1-j*.2),phase*6+j,phase*6+j+4,hue,2.4)
   if(L==='Moon')ring(0,0,d*.58,-1.2,2.9,'#ffffff',6)
   if(impact)sparks(0,0,d*q,16)
  }
 }else{
  c.translate(p.ox,p.oy);c.rotate(a)
  if(!impact){
   // A fine broken arc signals reach. The body supplies the wind-up.
   c.setLineDash([4,6]);ring(0,0,R,-p.arc,p.arc,hue,1.7);c.setLineDash([])
   for(let j=0;j<8;j++){
    let u=j*.79+q*6,d=5+25*(1-q)
    circle(24+Math.cos(u)*d,Math.sin(u)*d,1.8+q,hue)
   }
   ring(25,0,11*q,-q*6,2,'#fff5ab',2.4)
  }else{
   const sweep=p.type==='paw'||p.type==='kick'||p.type==='chop'||L==='Gale'
   if(sweep){
    const tip=p.arc*(2*Math.min(1,q*2.2)-1)
    for(let j=0;j<3;j++){
     const rad=R*(.96-.12*j)
     ring(0,0,rad,-p.arc,tip,hue+'88',9)
     ring(0,0,rad,Math.max(-p.arc,tip-1.1),tip,'#fff4cd',3)
    }
   }else if(p.type==='feast'){
    for(let j=0;j<13;j++)circle(Math.cos(j*2.4+q*3)*R*(1-q),Math.sin(j*2.4+q*3)*R*(1-q),4,hue)
   }else{
    const end=R*(.45+.55*Math.min(1,q*4))
    for(let k=-2;k<=2;k++)line(20,k*3,end,k*7,k===0?'#fff7b8':hue,4)
    sparks(end,0,23*q,12)
   }
   if(L==='Bell'||L==='Pincer')for(let j=0;j<3;j++)ring(0,0,R*((q+j/3)%1),-p.arc,p.arc,hue,2)
  }
 }
 c.restore()
}
function rushTrail(f){
 const p=f.dash,u=p.t/.32
 c.save();c.translate(f.x,f.y);c.rotate(p.a)
 for(let j=-3;j<=3;j++){
  const x=-Math.min(90,u*180)*(1-.08*Math.abs(j))
  c.beginPath();c.moveTo(x,j*6);c.quadraticCurveTo(-16,j*8,4,j*4)
  c.strokeStyle=j%2?'#fff2bcc9':p.label==='Frost'?'#69edff':'#ff9b3f';c.lineWidth=3;c.stroke()
 }
 c.restore()
}

function warnings(r){
 const cz=r.cam&&r.cam.zoom<.999?Math.max(.45,r.cam.zoom):1
 const cw=Math.max(gameHUD.width,400)/cz+260,ch=Math.max(gameHUD.height,470)/cz+260
 const cx=r.cam?r.cam.x:r.x,cy=r.cam?r.cam.y:r.y
 c.save();c.beginPath();c.rect(cx-cw/2,cy-ch/2,cw,ch);c.clip()
 for(const f of r.foes){
  if(f.plan&&(DANGER_ZONES||f.plan.ground&&f.plan.type!=='leap'))enemyMagic(f.plan,1-f.plan.left/f.plan.duration,false)
  if(f.dash?.type==='leap'&&DANGER_ZONES)enemyMagic(f.dash,1,false);else if(f.dash)rushTrail(f)
 }
 for(const z of r.hazards||[]){
  c.save();c.globalAlpha=Math.min(.82,z.life)
  circle(z.x,z.y,z.radius,z.effect==='ember'?'#e84617a8':z.effect==='web'?'#e6e5fc99':'#241439bd')
  c.lineWidth=2;circle(z.x,z.y,z.radius,z.effect==='ember'?'#ffbc45':'#f9e8fc',true)
  if(z.effect==='web')for(let j=0;j<6;j++){c.beginPath();c.moveTo(z.x,z.y);c.lineTo(z.x+z.radius*Math.cos(j*1.047),z.y+z.radius*Math.sin(j*1.047));c.stroke()}
  c.restore()
 }
 for(const p of r.bursts)enemyMagic(p,1-p.t/.32,true)
 c.restore()
}
function breakPlans(r){
 for(const f of r.foes)if(f.plan&&!Fighter.sturdy(f)){f.plan=null;f.t=.85}
}
function loreGuide(){
 const id=Math.min(9,arenaWins()),a=atlas[id]
 return '<section class="codexCard codexLore"><small class="codexTag">CURRENT REGION</small><h3>'+a[0]+'</h3><p>'+a[2]+'</p><div class="codexMeta"><b>'+a[3].split('|').join(' · ')+'</b><p>'+tactics[id]+'</p><small>Featured at stage '+themes[id][6]+' · * Created for the game</small></div><p class="codexTip">Tap the guide beside the trail to receive a blessing once per region. Your guide appears near each active camp.</p></section>'
}
window.buildLoreArchiveHTML=function buildLoreArchiveHTML(){
 const unlocked=Math.min(atlas.length,Math.max(1,arenaWins()+1))
 const regions=atlas.slice(0,unlocked).map((a,idx)=>'<div class="loreItem"><div class="loreItemHead"><b>'+esc(a[0])+'</b><small>Arc '+(idx+1)+'</small></div><p>'+esc(a[2])+'</p><div class="loreFoes">'+esc(a[3].split('|').join(' · '))+'</div><p class="loreNote">'+esc(tactics[idx])+'</p></div>').join('')
 return '<div class="loreScroll"><div class="loreIntro"><b>Road to the Boss</b><p>Follow ten story trials inspired by <em>Journey to the West</em>. Blessings unlock after stages 5 and 10, health carries forward across stages, and bosses enrage below half health.</p></div>'+regions+(unlocked<atlas.length?'<small class="loreMore">'+(atlas.length-unlocked)+' further mountain realms unlock as you advance.</small>':'')+'</div>'
}
function finish(win){
 if(run?.fighter){if(!win)return Fighter.reset(run);if(!run.fighter.built||!Fighter.ready(run.fighter))return}; const advice=!win&&run?.combat&&!freeMode?WukongHabitProgression.getDefeatAdvice({
  stageIndex:run.wave-1,totalHabitsDone:habitsDone(),level:db.wins,daysMap:db.days,dateKeyFn:key,gearTable:gear
 }):''
 const limited=!!run?.challenge,cleared=run?.wave;lastFightDamage=Math.round(run?.damage||0);active=false;drag=null;keys.clear();run=null;deck()
 if(win&&mountainReplay){
  paint();panel.innerHTML='<small>QUEST REPLAY · 10 / 10'+(lastFightDamage?' · '+lastFightDamage+' DMG':'')+'</small><h2>Troop rescued</h2><p>Your story save is unchanged.</p><button class=gold onclick="exitMountainReplay()">Return to game menu</button>'
  return
 }
 if(win){
  if(!freeMode)delete db.checkpoint
  if(freeMode){practice++;$('levelPick').value=practice+1}else {
    db.wins++
    db.lastBattleXp=VowFocus.award(25)
    db.focusBattleDelta=(db.focusBattleDelta||0)+db.lastBattleXp-25
  }
  setGift(-1,limited);paint();bossGift();return
 }
 paint();panel.innerHTML='<small>ARENA'+(lastFightDamage?' · '+lastFightDamage+' DMG':'')+'</small><h2>Defeated · Stage '+cleared+'</h2>'+(advice?'<p id="defeatAdvice">'+esc(advice)+'</p>':'')+'<button class=gold onclick="startFight('+limited+')">Retry</button><button onclick="location.hash=&quot;today&quot;">Back to Today</button>' 
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Young forms now have two moves: Basic (4-hit combo) and Heavy (charged slam).
// Hook, Uppercut and Flurry are retired but kept so old saves and loadouts still load.
const moves=['Basic','Heavy','Hook','Uppercut','Flurry'],cost=[0,0,1,3,5],power=[1,HEAVY_POWER,1.3,2.4,1],retiredMove=k=>k>=2&&k<5,delay=[.36,.49,.56,.66,.18]
let selected=0
const beasts=SeaMemory.image(),demons=SeaMemory.image()
beasts.src='art/beasts.webp'
demons.src='art/demons.webp'
const forms72=[
 ['Hawk','#ffdc76',['Dive','Rush the closest foe for triple damage.'],['Gale','Blow enemies back and interrupt enemy attacks.'],['Slipstream','Evade for 2 seconds and attack 50% faster for 4 seconds.']],
 ['Serpent','#96ff93',['Venom','Poison all foes for four ticks.'],['Coil','Trap nearby enemies for 3 seconds.'],['Fang','Bite the nearest foe for double damage, doubled again against poisoned foes.']],
 ['Carp','#7afaff',['Spring','Recover 25% of maximum health.'],['Bubble','Block damage for 3 seconds.'],['Tide','Interrupt enemy attacks and hit every enemy twice as hard.']]
]
const clampX=x=>Math.max(0,Math.min(edge,x)),clampY=y=>Math.max(0,Math.min(edge,y))
const formLock=i=>Abilities.why(i+11)
function formBar(){
 const r=run
 if(r?.animal){
  const a=r.animal,d=forms72[a.i]
  $('skills').innerHTML=d.slice(2).map(([name,desc],i)=>'<button title="'+desc+'" onclick="animalMove('+i+')" '+(!active||a.cd[i]>0?'disabled':'')+'>'+name+'<br>'+ (a.cd[i]?Math.ceil(a.cd[i])+'s':'Ready')+'</button>').join('')+'<button style="grid-column:1/-1" onclick="revert()" '+(!active?'disabled':'')+'>Return to Wukong · '+d[0]+' '+Math.ceil(a.left)+'s</button>'
  return true
 }
 return false
}
function transform(i){
 if(!active||run.travel||run.animal||run.stone||run.cloudTarget||formLock(i)||run.formWait>0)return
 Object.assign(run,{animal:{i,left:Abilities.value(11+i),cd:[0,0,0]},formWait:unlimited()?0:18,punch:null,pending:false,swing:0,pulse:0})
 run.buff[4]=0;if(i!==0||!AbilityArt.ready())flare(run,forms72[i][1],36);deck()
}
function revert(){run.animal=null;deck()}
function flare(r,color,radius){
 r.flare={x:r.x,y:r.y,color,radius,t:.48}
}
function animalMove(i){
 const r=run,a=r?.animal
 if(!active||!a||a.cd[i]||!r.foes.length)return
 const f=r.foes.reduce((a,b)=>dist(a,r)<dist(b,r)?a:b),power=stats.atk*r.power
 a.cd[i]=unlimited()?0:[3,5,6][i]
 const ox=r.x,oy=r.y,to=Math.atan2(f.y-oy,f.x-ox)
 switch(a.i*3+i){
 case 0:{
 const angle=Math.atan2(f.y-r.y,f.x-r.x)
 r.x=clampX(f.x-30*Math.cos(angle));r.y=clampY(f.y-30*Math.sin(angle))
 r.face=Math.sign(f.x-r.x)||1;r.inv=Math.max(r.inv,.4);magicHit(f,power*3);break}
 case 1:
 breakPlans(r)
 for(const e of r.foes){const d=dist(e,r)||1;e.x=clampX(e.x+85*(e.x-r.x)/d);e.y=clampY(e.y+85*(e.y-r.y)/d);magicHit(e,power)}
 break
 case 2:r.haste=4;r.inv=Math.max(r.inv,2);break
 case 3:for(const e of r.foes){e.venom=4;e.nextTick=0}break
 case 4:for(const e of r.foes)if(dist(e,r)<145)e.trap=3;break
 case 5:magicHit(f,power*(f.venom?4:2));break
 case 6:r.hp=Math.min(stats.hp,r.hp+Math.ceil(stats.hp*.25));break
 case 7:r.inv=Math.max(r.inv,3);r.bubble=3;break
 case 8:breakPlans(r);for(const e of r.foes)magicHit(e,power*2);break
 }
 a.act={k:i,t:0,ox,oy,a:to}
 if(a.i!==0||!AbilityArt.ready()){flare(r,forms72[a.i][1],[50,180,55,230,145,48,40,38,240][a.i*3+i]);Object.assign(r.flare,{ox,oy})}   // the painted hawk shows its own move
 skillbar()
}
function tickForms(r,dt){
 const a=r.animal
 let redraw=false
 for(const k of ['formWait','haste','bubble'])if(r[k]>0){
 const before=Math.ceil(r[k]);r[k]=Math.max(0,r[k]-dt)
 if(k==='formWait'&&before!==Math.ceil(r[k]))redraw=true}
 if(r.flare&&(r.flare.t-=dt)<=0)r.flare=null
 for(const e of r.foes){
 if(e.trap>0)e.trap-=dt
 if(e.venom&&(e.nextTick-=dt)<=0){e.venom--;e.nextTick=.7;magicHit(e,stats.atk*r.power*.8)}
 }
 if(a){
 const before=Math.ceil(a.left);a.left-=dt;if(a.act)a.act.t+=dt
 if(a.left<=0){revert();return}
 if(before!==Math.ceil(a.left))redraw=true
 a.cd=a.cd.map(v=>{const n=Math.max(0,v-dt);if(Math.ceil(n)!==Math.ceil(v))redraw=true;return n})
 }
 if(redraw)skillbar()
}
function drawAnimal(r,t){
 if(r.animal.i===0&&AbilityArt.hawk(c,r,t))return
 const i=r.animal.i,size=[70,56,62][i],beat=Math.sin(t*8)
 c.save();c.translate(r.x,r.y);c.scale(r.face||1,1)
 c.fillStyle='#17132855';c.beginPath();c.ellipse(0,20,21,5,0,0,7);c.fill()
 c.translate(Math.max(0,r.pulse-.18)*42,[-10,0,-4][i]+beat*[5,1,3][i])
 c.rotate(beat*[.13,.045,.17][i])
 if(beasts.naturalWidth)c.drawImage(beasts,i*724,0,724,724,-size/2,-size/2,size,size)
 if(r.pulse>.21&&r.foes.some(f=>dist(f,r)<66)){c.strokeStyle=forms72[i][1];c.lineWidth=3;c.beginPath();c.arc(10,0,27,-1,1);c.stroke()}
 c.restore()
}
const foesArt=[[73,88,450,499],[570,0,684,586],[0,631,609,619],[613,598,641,650]]
const chapters=[['Flower-Fruit Mountain','Demon King of Havoc','Ch. 2 · Rescue the captured monkeys'],['Double-Fork Ridge','General Yin','Ch. 13 · Face the tiger spirit'],['The Bear’s Banquet','Mountain Lord','Ch. 13 · Challenge the bear spirit']]
function chapter(){if(underLevel())return ['The Underworld','Ox-Head','Yellow Springs · Map 2 so far'];const [title,num,boss]=volume()
 if((!freeMode||mountainReplay)&&arenaWins()===0){
  if(!freeMode&&(!db.checkpoint||db.checkpoint.fighter))return [title,boss,db.fighter&&Fighter.ready(db.fighter)?'Build the raft at the south bank':Fighter.camps[db.fighter?Fighter.index(db.fighter):0]?.name];const i=mountainReplay?(run?.wave||0):Math.min(9,Math.max(0,db.checkpoint?.wave|0))
  return [title,boss,'Ch. '+num+' · '+mountainStages[Math.min(i,9)][1]]
 }
 return [title,boss,'Ch. '+num+' · '+(arenaWins()>=10?'Epilogue trials':volume()[3+(freeMode?0:Math.min(9,Math.max(0,db.checkpoint?.wave|0)))].split('|')[0])]}
function drawFoe(f,r,deferInfo=false){
 if(HavocBoss.seen(f)<=.05)return
 const size=FortArt.sizes[f.unit]||(f.boss?88:58)
 c.save();c.translate(f.x,f.y);if(!MobAnim.draw(c,f,r,size))if(!f.unit||!r.mobFX||(r.roam&&!r.roam.pack?.pvCamp)||!MobAnimator.body(c,f,size)){if(f.unit)Fighter.cue(f)
 c.fillStyle='#21112855';c.beginPath();c.ellipse(0,size*.4,size*.36,6,0,0,7);c.fill()
 c.save()
 if(f.flash>0){c.globalAlpha=.8;c.shadowColor='#ffffbb';c.shadowBlur=3}
 if(!paintedBody(f,r,size))beastBody(f,r,size)
 c.restore()}
 if(!r.travel&&r.foes&&protection(f)<1){circle(0,0,size*.54,'#ffda7244');circle(0,0,size*.54,'#ffe194',true)}
 if(f.trap>0||f.venom){c.lineWidth=2;circle(0,0,size*.55,f.trap>0?'#91ffc2':'#c0ff46',true)}
 if(!deferInfo)foeInfo(f,size)
 c.restore()
}
// A patrol captain carries a red pennant with a gold star over his head.
function captainMark(top){
 c.save();c.translate(0,top-20);c.lineWidth=2;c.strokeStyle='#5b3714';c.beginPath();c.moveTo(-9,-15);c.lineTo(-9,14);c.stroke()
 c.fillStyle='#b8241c';c.strokeStyle='#ffd873';c.lineWidth=1.2;c.beginPath();c.moveTo(-8,-15);c.lineTo(15,-9);c.lineTo(-8,1);c.closePath();c.fill();c.stroke()
 c.fillStyle='#ffd873';c.beginPath();c.arc(-1,-8,2.6,0,7);c.fill();c.restore()
}
function foeInfo(f,size){
 const big=f.boss&&run&&!run.travel   // a boss has the long bar at the top of the screen (bossBar in game-hud.js)
 const plan=f.plan||HavocBoss.tell(f),wind=!!plan
 const top=MobAnim.top(f,size)??-size*.61-6-(f.dash?.type==="leap"?size*.55*Math.sin(f.dash.t/.32*Math.PI):0)
 if(f.captain&&!f.plan&&!f.returning)captainMark(top)
 if(!big){c.fillStyle='#201520';c.fillRect(-size*.4,top,size*.8,5)
 c.fillStyle=wind?'#ffda60':'#ff7461';c.fillRect(-size*.4+1,top+1,(size*.8-2)*Math.max(0,f.hp/f.max),3)}
 if(f.returning){c.fillStyle='#b7ffe2';c.font='bold 14px system-ui';c.fillText('↩',-6,top-3)}
 if(wind){
  c.font='bold 11px system-ui';c.textAlign='center'
  const wide=Math.max(58,plan.label.length*7.6+10),ny=big?top-17:top-21
  c.fillStyle='#4c1414';c.fillRect(-wide/2,ny,wide,17)
  c.fillStyle='#ffe998';c.fillText(plan.label.toUpperCase(),0,ny+11)
  if(plan.duration>0){
   const prog=Math.max(0,Math.min(1,1-(plan.left||0)/plan.duration))
   c.fillStyle='#240b0b';c.fillRect(-wide/2+1,ny+13,wide-2,3)
   c.fillStyle='#ffda60';c.fillRect(-wide/2+1,ny+13,(wide-2)*prog,3)
  }
 }
}
function launchCloud(r){
 const first=r.foes.reduce((a,b)=>dist(a,r)<dist(b,r)?a:b)
 const rest=r.foes.filter(f=>f!==first&&f.hp>0&&dist(f,first)<=190).sort((a,b)=>dist(a,first)-dist(b,first)).slice(0,2)
 r.from={x:r.x,y:r.y};r.cloudTarget=first;r.inv=Math.max(r.inv,.65)
 r.cloud=[first,...rest].map((f,i)=>({f,i,angle:Math.atan2(f.y-r.y,f.x-r.x)}))
 r.swing=0;r.pending=false;r.punch=null;r.chase=false;r.buff[4]=0
}
function cloudPoint(r,l,q){
 const a=l.angle,bend=[0,-32,32][l.i]*Math.sin(q*Math.PI)
 return {x:r.from.x+(l.x-r.from.x)*q-Math.sin(a)*bend,y:r.from.y+(l.y-r.from.y)*q+Math.cos(a)*bend-18*Math.sin(q*Math.PI)}
}
function tickCloud(r){
 const q=Math.min(1,(.64-r.buff[0])/.34)
 for(const l of r.cloud){
 l.x=clampX(l.f.x-34*Math.cos(l.angle));l.y=clampY(l.f.y-34*Math.sin(l.angle))
 if(q===1){l.hit={x:l.f.x,y:l.f.y};magicHit(l.f,stats.atk*r.power*1.6)}
 }
 Object.assign(r,cloudPoint(r,r.cloud[0],q))
 r.face=Math.cos(r.cloud[0].angle)<0?-1:1
 if(q===1){r.swing=.5;r.swingDuration=.25;r.aim=Math.atan2(Math.sin(r.cloud[0].angle),Math.abs(Math.cos(r.cloud[0].angle)));r.cloudTarget=null;r.haste=Abilities.value(5);r.cool=.13;skillbar()}
}
function drawCloud(r,burst){
 const q=Math.min(1,(.64-r.buff[0])/.34),fade=Math.min(1,r.buff[0]/.30)
 for(const l of [...r.cloud].reverse()){
 const pt=cloudPoint(r,l,q),color=l.i?'#abfaff':'#ffda68',art=AbilityArt.ready()
 c.save()
 if(art)AbilityArt.cloud(c,u=>cloudPoint(r,l,u),q,fade,Math.cos(l.angle)<0?-1:1,l.i)
 else for(let k=0;k<18;k++){
 const u=q-k/22;if(u<0)break
 const v=cloudPoint(r,l,u)
 c.globalAlpha=fade*(1-k/18)*.75
 circle(v.x,v.y+12,9+Math.sin(k*2)*3,color);circle(v.x,v.y+8,7,'#fffbe5')
 }
 if(l.i||r.cloudTarget){
 const face=Math.cos(l.angle)<0?-1:1
 c.globalAlpha=l.i?.78*fade:1
 c.translate(pt.x,pt.y);c.rotate(face*.32*Math.sin(q*Math.PI))
 heroSprite({...r,x:0,y:0,walk:0,face,hand:-1,aim:Math.atan2(Math.sin(l.angle),Math.abs(Math.cos(l.angle))),swing:1-.5*q,punch:{a:l.angle,id:0,t:q*.08}})
 }
 c.restore()
 if(l.hit&&!art)burst(l.hit.x,l.hit.y,1-fade,color)
 }
}

const arts=[
 ['☁','Cloud','Cloud Strike','Dash to the nearest foe. Two cloud doubles strike nearby foes. You attack 50% faster for a while.',7],
 ['毛','Clones','Hair Clones','Pluck a few hairs. Small copies of you run at your foes for 6 seconds.',14],
 ['❄','Bind','Immobilization','Freeze enemies and their attacks.',13],
 ['◉','Sight','Fiery Eyes','Expose weaknesses for double damage.',16],
 ['虎','Tiger','72 Transformations','Take tiger form for speed and contact damage.',18],
 ['✦','Pillar','Ruyi Jingu Bang','Grow the magic staff and strike every foe.',16]
]
function stoneButton(){
 const b=$('stone'),left=Math.ceil(run?.stone||0),wait=Math.ceil(run?.rockWait||0)
 b.disabled=!active||!!run?.cloudTarget||(!left&&wait>0)
 b.innerHTML='<b>'+(left?left+'s':wait?wait+'s':'◆')+'</b>'+(left?'Break':'Stone')
}
function stoneForm(){
 if(!active||run.travel||run.cloudTarget||(!run.stone&&(run.rockWait||!Abilities.knows(14))))return
 if(run.stone){
  run.stone=0;run.shatter=.4
  if(typeof HabitQi!=='undefined')HabitQi.stoneShellBurst(run)
 }
 else{
 run.bound=0;run.animal=null;run.stone=run.stoneFull=Abilities.value(14);run.rockWait=unlimited()?0:12*(run.combat?.cooldownMult??1)
 run.chase=false;run.punch=null;run.buff[4]=0
 }
 deck()
}
function drawStone(r){
 c.save();c.translate(r.x,r.y)
 c.fillStyle='#34251c77';c.beginPath();c.ellipse(0,23,28,6,0,0,7);c.fill()
 const painted=WukongForms.statue(c,formStage,0,25,r.face||1)
 function facet(color,...points){
 c.fillStyle=color;c.beginPath()
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fill()
 }
 if(painted){}
 else if(formStage===0){
 c.save();c.translate(-r.x,-r.y)
 babySprite({...r,walk:0,time:0,punch:null,carved:true})
 c.restore()
 c.scale(r.face||1,1)
 facet('#ffe5a0',-5,-16,0,-12,-2,-9,1,-6,-4,-9,-2,-12)
 c.scale(r.face||1,1)
 }else{
 facet('#313743',-25,12,-19,-15,-7,-27,10,-25,21,-10,25,14,14,24,-16,24)
 facet('#dce0de',-17,-14,-6,-25,9,-23,15,-14,-4,-8)
 facet('#99a6ae',-17,-14,-4,-8,-9,9,-22,12)
 facet('#687788',-4,-8,15,-14,22,9,-9,9)
 facet('#485264',-22,12,-9,9,22,9,13,21,-14,21)
 facet('#ffd570',-7,-25,0,-11,-4,-5,6,8,0,-5,4,-11)
 }
 c.strokeStyle='#ffda75';c.lineWidth=3;c.beginPath();c.arc(0,0,32,-Math.PI/2,Math.PI*2*Math.min(1,r.stone/(r.stoneFull||3))-Math.PI/2);c.stroke()
 c.restore()
}
const lockReason=i=>Abilities.why(i+5)   // when each ability is learned: abilities.js
function skillbar(){
 stoneButton()
 if(formBar())return
 const r=run
 function keyButton(name,icon,lock,wait,action,info,color){
 const note=lock?'🔒':wait?Math.ceil(wait)+'s':icon
 return '<button style="--tint:'+color+'" title="'+(lock?'Requires '+lock:info)+'" onclick="'+action+'" '+(!active||r?.stone||r?.cloudTarget||lock||wait?'disabled':'')+'><b>'+note+'</b>'+name+'</button>'
 }
 $('skills').innerHTML=arts.map(([icon,name,title,desc],i)=>keyButton(name,icon,lockReason(i),r?.cd[i],'cast('+i+')',title+' — '+desc,['#9eeaff','#ffe3a8','#ace0ff','#ffad82','#ffbc72','#ffd067'][i])).join('')+
 forms72.map(([name,color],i)=>keyButton(name,['羽','蛇','魚'][i],formLock(i),r?.formWait,'transform('+i+')','Transform into '+name,color)).join('')
}
function layoutHUD(){
 const field=$('field'),hud=$('hud')
 field.classList.toggle('fighting',!!run)
 hud.hidden=!active
 hud.classList.toggle('animal',!!run?.animal)
 hud.classList.toggle('crossing',!!run?.travel)
 $('quickPause').hidden=!active
 syncViewport(gameHUD.layout(active,run))
}
function syncViewport([width,height,scale]){
 if($('game').hidden)return
 if(gameHUD.width===width&&gameHUD.height===height&&gameHUD.scale===scale)return
 Object.assign(gameHUD,{width,height,scale})
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
 c.setTransform(scale,0,0,scale,gameHUD.wing*scale,0)
 paint()
}
function focusHUD(){
 if(!active)return
 const box=$('field').getBoundingClientRect()
 if(box.bottom>innerHeight-6||box.top<0)$('field').scrollIntoView({block:'nearest',behavior:'instant'})
}
function resizeViewport(){
 if($('game').hidden)return
 if(active&&run)syncViewport(gameHUD.measure(run))
 else if(!active)syncViewport(gameHUD.layout(false,run))
}
new ResizeObserver(resizeViewport).observe($('field'))
window.addEventListener('resize',resizeViewport)
function watchResolution(){
 const query=matchMedia('(resolution: '+window.devicePixelRatio+'dppx)')
 query.addEventListener('change',()=>{resizeViewport();watchResolution()},{once:true})
}
watchResolution()
function codex(){
 if(active)pauseFight()
 // One tile per ability, in the order the story teaches them.
 const tile=k=>{
  const known=Abilities.knows(k),form=k>10&&k<14&&forms72[k-11],wait=k===14?12:k>14?HabitQi.SKILLS[gameHUD.qiSkills[k-15].key].cd:form?18:arts[k-5][4]
  return '<article class="codexTile"><div class="codexTileHead"><b>'+gameHUD.ink(k===14?0:gameHUD.slotInk(k))+' '+Abilities.name(k)+'</b><span>'+(known?'Rank '+(Abilities.rank()+1)+' of 3 · '+wait+'s rest':'Not learned yet')+'</span></div><p>'+(known?Abilities.about(k)+' '+Abilities.grows(k):Abilities.why(k)==='a later map'?'Taught on a later map.':Abilities.why(k)+' to learn it.')+'</p>'+(form&&known?form.slice(2).map(([label,text])=>'<p><strong>'+label+'</strong> — '+text+'</p>').join(''):'')+'</article>'
 }
 const artsHtml='<section class="codexCard"><small class="codexTag">IMMORTAL TECHNIQUES</small><h3>Wukong’s abilities</h3><p class="codexSub">'+(freeMode?'Practice has every ability open.':'The story teaches them. Habits make them stronger, at '+Abilities.RANK_HABITS.slice(1).join(' and ')+' habits kept. You have kept '+many(stats.n,'habit','habits')+'.')+'</p><div class="codexGrid">'+Abilities.list.map(tile).join('')+'</div></section>'
 popup('<div class="codexModal"><h2>Road to the Boss</h2><section class="codexCard"><p>Explore the mountain and follow ten story quests. Battles are game trials inspired by the novel. Choose blessings after stages 5 and 10 — the boss blessing lasts through the next level, and your health carries forward.</p><div class="codexChips"><span>Tap: Basic Combo</span><span>Hold: Heavy Slam</span><span>Drag: Dodge Roll</span><span>Enrage at 50% HP</span></div></section>'+loreGuide()+artsHtml+'</div>')
}
function protection(f){
 const guarded=f.slot===2&&((f.region===1&&f.plan)||(f.region===7&&Math.sin(run.fxTime*2)>0))
 return (guarded ? .55 : 1)*HavocBoss.taken(f)
}
function magicHit(f,amount,basic=false){
 if(f.hp<=0)return
 let [hit,crit]=mindStrike(opening(f)*amount*(run.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*protection(f)*(run.buff[3]>0?2:1))
 if(fortFight(run,f))hit=Fighter.hit(run,f,hit,basic); f.hp-=hit;f.flash=.16;run.damage=(run.damage||0)+hit
 run.pop={x:f.x,y:f.y,value:crit&&hit?hit+'!':hit,life:.5}
 if(f.hp<=0&&stats.n>=5)run.hp=Math.min(stats.hp,run.hp+4)
 return hit
}
function cast(i){
 let r=run
 if(!active||!r.foes.length||r.animal||r.cloudTarget||r.stone||lockReason(i)||r.cd[i]>0)return
 r.cd[i]=unlimited()?0:arts[i][4];r.buff[i]=[.64,6,Abilities.value(7),Abilities.value(8),Abilities.value(9),.85][i]
 if(i===0)launchCloud(r)
 if(i===1)HairClones.begin(r)
 if(i===5)r.sweep=true
 skillbar()
}
function tickArts(r,dt){
 r.fxTime=(r.fxTime||0)+dt;r.shatter=Math.max(0,(r.shatter||0)-dt)
 let was=r.stone,wait=r.rockWait
 r.stone=Math.max(0,was-dt);r.rockWait=Math.max(0,wait-dt)
 if(was&&!r.stone){r.shatter=.4;deck()}
 else if(Math.ceil(was)!==Math.ceil(r.stone)||Math.ceil(wait)!==Math.ceil(r.rockWait))stoneButton()
 for(let i=0;i<arts.length;i++){
 let before=Math.ceil(r.cd[i]);r.cd[i]=Math.max(0,r.cd[i]-dt);r.buff[i]=Math.max(0,r.buff[i]-dt)
 if(before!==Math.ceil(r.cd[i]))skillbar()
 }
 tickForms(r,dt)
 if(r.cloudTarget)tickCloud(r)
 if(r.sweep&&r.buff[5]<=.60){r.foes.forEach(f=>magicHit(f,stats.atk*r.power*Abilities.value(10)));r.sweep=false}
 HairClones.tick(r,dt)
 r.pulse-=dt
 if(r.pulse<=0){
 r.pulse=(r.animal?.i===0 ? .32 : .42)/(r.haste>0?1.5:1)/(r.animal?r.speed:1)
 if(r.animal||r.buff[4]>0)for(let f of r.foes)if(dist(f,r)<66){
 magicHit(f,stats.atk*r.power*(r.animal?[1.1,1.3,.9][r.animal.i]:1.6))
 r.face=Math.sign(f.x-r.x)||1
 }
 }
}
function strokeFX(d,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))
}
function tiger(r,t){
 const ink='#301724',ivory='#fff3d2',gold='#ffd05a'
 const moving=!!r.walk,phase=t*17,bob=moving?Math.sin(phase*2)*1.7:Math.sin(t*4)*.85
 const foe=r.foes.find(f=>dist(f,r)<72),swipe=foe?Math.max(0,(r.pulse-.12)/.3):0
 const face=foe?Math.sign(foe.x-r.x)||1:r.face||1
 const aim=foe?Math.atan2(foe.y-r.y,Math.abs(foe.x-r.x)):0
 function grad(y,h,...colors){
 const g=c.createLinearGradient(-3,y,2,h)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
 function fill(d,color,width=0){
 const p=new Path2D(d);c.fillStyle=color;c.fill(p)
 if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke(p)}}
 c.save();c.translate(r.x,r.y);c.scale(face,1);c.lineCap='round';c.lineJoin='round'
 const fur=grad(-16,14,'#ffdf68','#ff9825','#d4520c','#923012')
 c.fillStyle='#56210966';c.beginPath();c.ellipse(-1,24,32,5,0,0,7);c.fill()
 c.translate(4*swipe,bob)
 // Curled tail with bands following the same curve.
 const tail='M-21 4 C-45 4 -32 '+(-26+bob)+' -47 '+(-20+Math.sin(t*5)*5)
 strokeFX(tail,ink,7);strokeFX(tail,'#ff9426',4)
 c.save();c.setLineDash([2,7]);strokeFX(tail,ink,5);c.restore()
 function leg(front,near){
 const a=phase+(near?0:Math.PI)+(front?2.3:0)
 let stride=moving?Math.sin(a)*10:near?-3:5
 let lift=moving?Math.max(0,Math.cos(a))*9:0
 const attack=front&&near?swipe:0
 c.save();c.translate(front?11:-17,3)
 let x=stride+attack*22,y=17-lift-bob-attack*14
 const knee=front?-3:6
 const d='M0 0 Q'+knee+' 5 '+(x*.4+(front?-2:-4))+' '+(y*.52)+' L'+x+' '+y
 strokeFX(d,ink,11);strokeFX(d,near?'#de6215':'#9e390e',8)
 c.translate(x,y);c.rotate(-attack*.4)
 fill('M-4 -4 Q0 -6 4 -3 Q10 -2 9 3 Q6 6 -4 4 Q-6 2 -4 -4',near?ivory:'#dfaa72',1.4)
 strokeFX('M3 4 Q2 2 4 1 M6 4 Q5 2 7 1','#a76841',.85)
 c.restore()}
 leg(false,false);leg(true,false)
 fill('M-26 4 Q-29 -12 -15 -12 Q-3 -10 9 -16 Q21 -19 23 0 Q24 16 9 13 Q-1 10 -15 13 Q-24 15 -26 4',fur,1.8)
 fill('M-18 7 Q-1 11 12 2 L16 12 Q-3 10 -15 13Z','#ffdf9d')
 fill('M-23 -9 Q-13 -8 -13 3 Q-16 -3 -25 -4 M-14 -12 L-5 -10 L-6 -1Z M-1 -12 L5 -14 L0 1Z M-26 0 Q-20 -2 -17 5 L-25 3',ink)
 leg(false,true)
 // Wukong's wind-blown scarf and gold cloud clasp.
 fill('M10 -9 Q-6 -4 -14 -19 Q-21 -26 -33 -17 Q-27 -19 -22 -13 L-26 -13 Q-16 '+(-5+3*Math.sin(7*t))+' 6 -2Z','#bc2417',1.3)
 strokeFX('M-29 -18 Q-20 -23 -13 -15','#ff7949',1.5)
 fill('M1 -8 L19 -5 L13 11 Q2 9 1 -8','#981516',1)
 circle(7,4,4,ink);circle(7,4,3,gold);circle(7,4,1.4,'#b65014')
 leg(true,true)
 c.save();c.translate(12+2*swipe,-11+bob*.48);c.rotate(aim*.24+swipe*.09)
 for(const k of [-1,1]){
 c.save();c.scale(k,1)
 fill('M9 -12 C10 -27 28 -24 19 -7Z',ink,1)
 fill('M12 -14 Q19 -24 19 -11 L16 -8','#ffa17a')
 strokeFX('M11 -16 Q15 -24 20 -19',gold,1.5);c.restore()}
 fill('M-18 -6 Q-16 -16 -6 -17 L-10 -20 Q-4 -21 0 -18 L-1 -22 Q7 -21 9 -16 Q20 -13 19 0 L23 4 L19 5 L22 10 L16 9 Q11 18 3 19 Q-8 19 -14 13 L-20 14 L-18 9 L-25 7 L-20 3 L-24 0 L-18 -2Z',grad(-20,16,'#ffe684','#ffac25','#e8580e','#a73615'),1.7)
 fill('M-20 3 Q-10 6 -8 1 L0 6 L8 4 L17 1 L20 6 L16 5 L19 9 L13 9 Q11 16 3 18 Q-6 18 -12 11 L-18 12 L-15 8 L-22 7Z',grad(2,18,'#fffbed','#ffdfaa','#e69043'))
 fill('M-18 -9 Q-10 -9 -7 -5 L-19 -5 M-20 -2 L-11 1 L-19 2 M-20 6 L-9 6 L-14 9 M18 -9 L13 -5 L19 -6 M18 -2 L14 2 L20 0 M-6 -16 Q3 -13 10 -16 L5 -12 L4 -6 L0 -12Z M-5 -11 L2 -9 L1 -7Z M10 -11 L6 -7 L6 -9Z',ink)
 for(let k of [-1,1]){
 c.save();c.translate(k===1?11:-4,-1);c.scale(-k*(k===1?.8:1),1)
 fill('M-8 -5 Q-3 -8 5 0 Q-2 -2 -8 -5',ivory)
 fill('M-7 -3 Q-1 -2 5 1 Q4 7 -2 5 Q-6 4 -7 -3',ivory,1.35)
 if(t%4>.1||swipe){
 circle(.2,2,3.4,ink);circle(.5,2.6,2.6,'#ffb613');circle(1,1.8,1.65,ink);circle(0,.6,.95,'white')}
 strokeFX('M-8 -4 Q-2 -3 5 1',ink,2.1);c.restore()}
 fill('M-4 9 Q4 13 12 8 Q8 '+(19+swipe*6)+' 2 '+(15+swipe*2)+'Z',ink)
 fill('M-2 10 L1 10 L0 14 M8 10 L11 9 L9 14','white')
 fill('M-6 9 Q-6 5 3 5 Q13 4 14 9 Q10 13 4 10 Q-2 14 -6 9',ivory)
 fill('M0 6 Q4 4 8 6 L4 10Z',ink)
 strokeFX('M2 6 L5 6','#ff9580',.9)
 strokeFX('M-4 8 L-14 7 M-4 10 L-11 12 M12 8 L19 7','#875533',.7)
 c.restore()
 if(swipe){
 c.save();c.rotate(aim);c.globalAlpha=Math.min(1,swipe*2)
 for(let j=0;j<3;j++){
 c.translate(5,3)
 let arc='M22 -30 Q'+(54+swipe*14)+' -4 24 27 Q48 -5 22 -30'
 fill(arc,'#fff6bf');strokeFX(arc,'#ffb629',.8)}
 c.restore()}
 c.restore()
}
function showArts(r){
 const t=r.fxTime||0,b=r.buff,tau=Math.PI*2,gold='#ffe16b'
 const cz=r.cam&&r.cam.zoom<.999?Math.max(.45,r.cam.zoom):1
 const cw=Math.max(gameHUD.width,400)/cz+260,ch=Math.max(gameHUD.height,470)/cz+260
 const cx=r.cam?r.cam.x:r.x,cy=r.cam?r.cam.y:r.y
 c.save();c.beginPath();c.rect(cx-cw/2,cy-ch/2,cw,ch);c.clip();c.lineCap='round';c.lineJoin='round'
 function burst(x,y,p,color){
 if(p<0||p>1)return
 c.save();c.translate(x,y);c.globalAlpha=1-p
 circle(0,0,14+p*53,color,true)
 for(let i=0;i<15;i++){c.rotate(tau/15);let d=10+p*(38+i%4*10);c.fillStyle=color;c.fillRect(d,-2,8-i%4,4)}
 c.restore()}
 if(b[0]>0&&r.cloud)drawCloud(r,burst)
 if(r.flare){
 const {x,y,ox,oy,color,radius,t}=r.flare,p=1-t/.48
 c.save();c.globalAlpha=1-p;c.lineWidth=4
 if(ox!=null)strokeFX('M'+ox+' '+oy+' L'+x+' '+y,color,9)
 circle(x,y,radius*p,color,true);burst(x,y,p,color);c.restore()}
 if(r.bubble>0){circle(r.x,r.y,38,'#5fdaff44');circle(r.x,r.y,38,'#b7ffff',true)}
 if(b[2]>0){
 burst(r.x,r.y,(Abilities.value(7)-b[2])*1.8,'#c1ffff')
 for(let f of r.foes){
 c.save();c.translate(f.x,f.y);c.rotate(t*.8)
 let d=(f.boss?36:26)+2*Math.sin(t*7)
 circle(0,0,d,'#6affff44');c.lineWidth=2;circle(0,0,d,'#c5ffff',true)
 for(let i=0;i<6;i++){c.rotate(tau/6);c.fillStyle='#e7ffff';c.beginPath();c.moveTo(d-7,-4);c.lineTo(d+9,0);c.lineTo(d-7,4);c.fill()}
 c.restore();burst(f.x,f.y,1-b[2]*4,'#b8ffff')}}
 if(b[3]>0){
 for(let f of r.foes){
 c.save();c.translate(f.x,f.y);c.rotate(t*2)
 for(let i=0;i<4;i++){c.rotate(tau/4);strokeFX('M-8 -22 L0 -28 L8 -22',gold,2)}
 c.restore()}
 if(!r.stone){c.save();c.translate(r.x,r.y-20);c.scale(r.face||1,1);c.shadowBlur=12;c.shadowColor='orange'
 for(let i of [2,11]){strokeFX('M'+i+' 0 q-8 -2 -14 '+(-4+Math.sin(t*16)*3),'#ff8e1499',4);circle(i,0,2.3,'#fff695')}c.restore()}}
 if(typeof HabitQi!=='undefined')HabitQi.drawGround(c,r)
 if(r.dying)heroSprite(r)
 else if(r.stone)drawStone(r)
 else if(b[4]>0){tiger(r,t);burst(r.x,r.y,(Abilities.value(9)-b[4])*2,gold);burst(r.x,r.y,1-b[4]*3,gold)}
 else if(r.animal)drawAnimal(r,t)
 else if(!r.cloudTarget)heroSprite(MobAnimator.hero(r))
 if(typeof HabitQi!=='undefined')HabitQi.drawProps(c,r)
 if(r.stone)burst(r.x,r.y,((r.stoneFull||3)-r.stone)*2.7,'#afbdc8')
 if(r.shatter>0)burst(r.x,r.y,1-r.shatter/.4,'#e3e4d7')
 if(b[5]>0){
 let p=1-b[5]/.85,len=30+490*Math.min(1,p*4,(1-p)*4)
 c.save();c.translate(r.x,r.y);c.rotate(-1+p*tau)
 if(!StaffMoves.giant(c,Math.min(330,len*2),Math.min(1,p*4,(1-p)*4))){   // his own staff, grown; the drawn bar is the backup until its picture has loaded
 for(let j=0;j<5;j++){c.rotate(-.045);c.fillStyle='#ffd95527';c.fillRect(-len,-5,len*2,10)}
 c.shadowColor=gold;c.shadowBlur=9;c.fillStyle=gold;c.fillRect(-len,-7,len*2,14)
 c.fillStyle='#b52211';c.fillRect(-len+19,-5,len*2-38,10)
 c.fillStyle='#fff7b0';c.fillRect(-len,-5,2*len,2)
 for(let i=-len+20;i<len;i+=38)c.fillRect(i,-6,3,12)
 }
 c.restore();for(let f of r.foes)burst(f.x,f.y,(p-.26)*2,gold)}
 c.restore()
}
function deck(){
 Abilities.sync()
 window.VillageGames?.sync(run)
 southCamp.sync(run)
 if(window.PeachValley)PeachValley.sync(run)
 $('sandbox').querySelector('small').textContent=run?.challenge?'CHALLENGE · LIMITED HP · NO XP':'∞ UNLIMITED · NO XP'
 const travel=!!run?.travel
 satchel.sync()
 $('mapBtn').hidden=!active||!travel||!!run?.hall   // out of the cave he walks through the water
 $('mapBtn').textContent=run?.hall?'Leave cave':run?.travel?.full?'Close':'Map'
 $('hint').textContent=travel?'Drag to walk. Walk into a camp to fight. Peaches restore 25 HP.':'Tap for Basic Combo · Hold to Charge Heavy · Tap & Drag to Dodge · Pause to Retreat.'
 $('hud').classList.toggle('young',formStage<2&&!travel)
 layoutHUD()
 const giver=travel&&pendingOffer(run)&&inReach(run,run.land.route.offers[run.wave])
 $('attack').innerHTML=travel?window.JadeSeal?.prompt(run)||(window.PeachValley&&PeachValley.prompt(run))||southCamp.prompt(run)||(giver?'Talk · '+storySpeaker(run)[0]:trailNear(run)?.action||GuidingWind.LABEL):'<b>⚔</b>Attack'
 $('skills').style.display=travel?'none':'grid';$('stone').style.display=travel?'none':''
 skillbar()
 if(stats.n<cost[selected])selected=0
 $('moves').style.display=travel||formStage>=2?'none':'flex'
 if(retiredMove(selected))selected=0
 $('moves').innerHTML=moves.map((name,i)=>'<button class="'+(selected===i?'chosen':'')+'" '+(retiredMove(i)?'style="display:none" ':'')+'onclick="selected='+i+';deck()" '+(stats.n<cost[i]?'disabled':'')+'><strong>'+['➜','✹','↷','↑','⚡'][i]+'</strong>'+name+'<br><small>'+(stats.n<cost[i]?cost[i]+' habits':Math.round((run?.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*stats.atk*power[i]*(stats.n>=3?2:1)*(run?.power||1))+' dmg')+'</small></button>').join('')
 $('attack').disabled=!active||!!run?.stone
 if(run?.hall&&travel)hallLabel(run)
 if(run?.vista)$('attack').textContent='Return to trail'
}
function attackNow(){if(active&&run){if(window.JadeSeal?.act(run))return;if(run.vista)return togglePeak(run);if(run.travel){if(run.hall)return hallAction(run);if(!run.travel.full&&missionAction(run))return;run.travel.path=null;if(run.nearNpc&&!run.travel.full)return run.nearNpc.who==='elder'?talkElder(run):talk(run.nearNpc.who,people[run.nearNpc.who].start());if(run.travel.full)toggleMap();if(run.travel.auto||run.ravine)run.travel.auto=!run.travel.auto;else GuidingWind.blow(run)}else run.chase=true}}
function retreatFight(){
 const r=run
 if(!r||r.travel)return
 combatTouch=null;drag=null;keys.clear();r.charging=0;r.dying=null;r.hitAnim=null
 // Beaten already: leaving is no way out of a defeat.
 if(r.hp<=0&&shrineRises(r))return riseAtShrine(r)
 active=true;panel.innerHTML='';last=performance.now()
 if(r.roam){
  if(r.roam.pack?.pvCamp)r.pvGraceUntil=(r.time||0)+4.5
  return roamDone(r,false)
 }
 return withdraw(r,goal(r))
}
function drinkBrewNow(){
 const r=run
 if(!active||!r||r.travel||r.dying||r.hp<=0||r.hp>=stats.hp)return false
 const wait=r.fighter?r.fighter.wait:(r.brewWait||0)
 if(!brewsLeft(r)||wait>0)return false
 const gain=Math.min(stats.hp-r.hp,Gear.brew(BREW_HEAL_AMOUNT))
 r.hp+=gain
 if(r.fighter)Fighter.drink(r)
 else{setBrewsUsed(r,brewsUsed(r)+1);r.brewWait=BREW_COOLDOWN}
 r.pop={x:r.x,y:r.y-10,value:'+'+gain+' HP',life:.65,col:'#8effb8'}
 r.callout={text:'BREW +'+gain,col:'#98ffc2',t:.75,x:r.x,y:r.y-40}
 if(!r.pvPreview&&!freeMode)saveQuest(r)
 deck()
 return true
}
// Grown forms: which of the four hits comes next, and which fist it uses.
function nextHit(r){
 const step=r.time-(r.comboAt??-99)<COMBO_RESET?((r.combo??-1)+1)%4:0
 r.combo=step;r.comboAt=r.time;r.hand=step%2?-1:1
 return step
}
// Phase C: Intentional targeting — hold the active combo target through an exchange unless
// the player dodges, loses the target, or deliberately steers toward another enemy in range.
function steerVector(){
 const x=drag?drag.x-drag.a:+keys.has('ArrowRight')-keys.has('ArrowLeft')
 const y=drag?drag.y-drag.b:+keys.has('ArrowDown')-keys.has('ArrowUp')
 const m=Math.hypot(x,y)
 return m>(drag?6:0)?{x:x/m,y:y/m}:null
}
function chooseTarget(r){
 const foes=r?.foes?.filter(f=>f.hp>0)
 if(!foes?.length){if(r){r.lockFoe=null;r.lockUntil=0}return null}
 const steer=steerVector()
 const sticky=r.lockFoe&&r.lockFoe.hp>0&&foes.includes(r.lockFoe)&&(r.time||0)<(r.lockUntil||0)&&dist(r.lockFoe,r)<=strikeReach(r.lockFoe)+125?r.lockFoe:null
 // Respect deliberate steering first: if steering strongly toward a different reachable foe while steering away from sticky, switch cleanly.
 if(steer){
  let best=null,bestScore=Infinity
  for(const f of foes){
   const d=dist(f,r)||1
   const dot=((f.x-r.x)*steer.x+(f.y-r.y)*steer.y)/d
   if(dot>=COMBAT_FEEL.targetSwitchAngle&&d<=strikeReach(f)+115){
    const score=d*(1.35-dot*.5)
    if(score<bestScore){bestScore=score;best=f}
   }
  }
  if(sticky){
   const sd=dist(sticky,r)||1,sdot=((sticky.x-r.x)*steer.x+(sticky.y-r.y)*steer.y)/sd
   if(best&&best!==sticky&&sdot<.12)return best
   return sticky
  }
  if(best)return best
 }
 if(sticky)return sticky
 // Otherwise prioritize valid enemies in the player's current facing direction before falling back to closest.
 const face=r.face||1
 const inFront=foes.filter(f=>(f.x-r.x)*face>=-14&&dist(f,r)<=strikeReach(f)+95)
 if(inFront.length)return inFront.reduce((a,b)=>dist(a,r)<dist(b,r)?a:b)
 return foes[0]
}
function triggerBasicTap(r){
 if(!active||!r||r.stone||r.dying||r.travel&&r.dodge||r.cloudTarget||r.animal)return false
 r.charging=0
 if(r.travel&&r.punch?.heavy)return false
 if(r.travel){
  if(r.travel.full||r.vista||r.hall||r.cool>0)return false
  const a=Number.isFinite(r.heading)?r.heading:((r.face||1)<0?Math.PI:0)
  if(Math.abs(Math.cos(a))>.1)r.face=Math.cos(a)<0?-1:1
  if(formStage<2){
   const step=r.time-(r.comboAt??-99)<COMBO_RESET?((r.combo??-1)+1)%4:0
   r.combo=step;r.comboAt=r.time
   r.punch={a,t:0,id:step,mult:BASIC_COMBO_POWER[step],hit:true}
   r.slashFX={x:r.px+Math.cos(a)*28,y:r.py+Math.sin(a)*24,a,t:.20,heavy:false}
   r.cool=BASIC_COMBO_DELAY[step]*.85
  }else{
   r.aim=Math.atan2(Math.sin(a),Math.abs(Math.cos(a)))
   const step=nextHit(r)
   r.swing=1;r.swingDuration=r.cool=.36*GROWN_COMBO_PACE[step]
   r.slashFX={x:r.px+Math.cos(a)*32,y:r.py+Math.sin(a)*26,a,t:.20,heavy:false,big:step>1}
  }
  return true
 }
 if(!r.foes.length)return false
 const f=chooseTarget(r)||r.foes[0]
 r.lockFoe=f;r.lockUntil=(r.time||0)+COMBAT_FEEL.targetStick
 r.tapQueued='basic';r.tapAt=r.time
 if(dist(f,r)>strikeReach(f))r.chase=true
 return true
}
// How far his basic hits reach, per form. A tap always shows a hit: beside an enemy it lands, a little too far away he
// steps in (only within his facing/steering cone, never teleporting), and further away he swings cleanly while steering.
const strikeReach=f=>formStage<2?(f.boss?78:68):[0,0,50,67,78][formStage]+(f.boss?10:0)
function strikeNow(r,f){
 if(!f||r.punch||r.dodge||r.charging||r.cool>0)return false
 const d=dist(f,r),reach=strikeReach(f)
 if(d<=reach)return r.tapQueued==='basic'||r.chase
 if(r.tapQueued!=='basic'||r.chase)return false
 if(d<=reach+STEP_IN){
  const steer=steerVector()
  const fx=(f.x-r.x)/(d||1),fy=(f.y-r.y)/(d||1)
  const headingDot=steer?(fx*steer.x+fy*steer.y):(fx*(r.face||1))
  if(!steer||headingDot>=COMBAT_FEEL.assistCone){
   r.stepIn={x:fx,y:fy,left:Math.min(d-reach+2,COMBAT_FEEL.assistMax)}
  }
 }
 return true
}
function triggerHeavyRelease(r,charge){
 if(!active||!r||r.stone||r.dying||r.dodge||r.cloudTarget||r.animal)return false
 r.charging=0
 if(!r.travel&&r.heavyWait>0)return triggerBasicTap(r)
 r.chase=false;r.tapQueued=null
 if(r.travel){
  if(r.travel.full||r.vista||r.hall)return false
  const a=Number.isFinite(r.heading)?r.heading:((r.face||1)<0?Math.PI:0)
  if(Math.abs(Math.cos(a))>.1)r.face=Math.cos(a)<0?-1:1
  const full=charge>=.72
  r.punch={a,t:HEAVY_CHARGE,id:3,heavy:true,mult:HEAVY_POWER,full,hit:false}
  r.cool=HEAVY_TIME-HEAVY_CHARGE
  r.callout={text:full?'HEAVY SLAM!':'HEAVY!',col:'#ffda64',t:.75,x:r.px,y:r.py-42}
  return true
 }
 if(!r.foes.length)return false
 const f=chooseTarget(r)||r.foes[0],a=Math.atan2(f.y-r.y,f.x-r.x)
 r.lockFoe=f;r.lockUntil=(r.time||0)+COMBAT_FEEL.targetStick
 r.face=Math.cos(a)<0?-1:1
 const d=dist(f,r)
 const leap=d>HEAVY_RADIUS*.72?Math.min(54,d-42):0   // the slam carries him to an enemy further off
 const full=charge>=.72
 const pips=full?(r.focus||0):0
 if(full&&pips>0){
  r.focus=0
  if(pips>=3&&typeof HabitQi!=='undefined')HabitQi.gain(r,10)
 }
 const moving=drag?Math.hypot(drag.x-drag.a,drag.y-drag.b)>6:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].some(k=>keys.has(k))
 const mult=HEAVY_POWER*(moving?HEAVY_ON_MOVE:1)*(.58+.42*Math.min(1,charge))*(1+pips*.22)
 r.punch={a,t:HEAVY_CHARGE,id:3,heavy:true,mult,full,leap}
 r.cool=0;r.heavyWait=Gear.heavyWait(HEAVY_COOLDOWN)*(full?1:.75)/r.speed/(r.haste>0?1.5:1)
 r.callout={text:full?(pips>=3?'MAX HEAVY!':'HEAVY SLAM!'):'HEAVY!',col:'#ffda64',t:.78,x:r.x,y:r.y-42}
 return true
}
// From the start of a basic hit until ATTACK_HOLD after it: slower (paceHeld); hitUntil stays long enough for full walk-and-hit staff/fist animation.
const attackHeld=r=>!r.travel&&(r.time||0)<(r.hitUntil||0)
const paceHeld=r=>!r.travel&&(r.time||0)<(r.paceUntil||0)
// Turns his legs. While he hits they go at the pace he really moves, and backwards when he backs off.
function walkClock(r,dt,move,x,rate){
 r.walk=move?(r.walk||0)+dt*rate:0
 if(!move)r.legs=0
 else r.legs=(r.legs||0)+dt*rate*LEGS*(x*(r.face||1)<-.01?-1:1)
}
const LEGS=.8                     // how fast his feet step while he hits on the move, compared with his run
function infant(r,dt,move,x){
 r.time=(r.time||0)+dt
 walkClock(r,dt,move,x,17)
 if(move&&x&&!r.pending&&!r.charging&&!attackHeld(r))r.face=Math.sign(x)
 let f=chooseTarget(r)||r.foes[0]
 if(strikeNow(r,f)){
  r.lockFoe=f;r.lockUntil=r.time+COMBAT_FEEL.targetStick
  let a=Math.atan2(f.y-r.y,f.x-r.x)
  r.face=Math.cos(a)<0?-1:1
  r.hand=-(r.hand||1)
  r.chase=false;r.tapQueued=null
  const step=r.time-(r.comboAt??-99)<COMBO_RESET?((r.combo??-1)+1)%4:0
  r.combo=step;r.comboAt=r.time
  r.punch={a,t:0,id:step,mult:BASIC_COMBO_POWER[step]*Gear.finish(step),foe:dist(f,r)<=strikeReach(f)+STEP_IN?f:null}
  r.slashFX={x:r.x+Math.cos(a)*28,y:r.y+Math.sin(a)*24,a,t:.20,heavy:false}
  r.cool=(r.fighter?.36:BASIC_COMBO_DELAY[step]*(stats.n>=1?.8:1))/r.speed/(r.haste>0?1.5:1)
  r.hitUntil=r.time+Math.max(.42,r.cool)
  r.paceUntil=r.time+ATTACK_HOLD
 }
 landPunch(r,dt)
}
// Moves a Basic or Heavy blow along and lands it. Every form uses it for Heavy.
function landPunch(r,dt){
 let p=r.punch
 if(!p)return
 p.t+=dt
 if(p.leap&&!r.travel&&p.t<=HEAVY_HIT_AT){
  const k=p.leap*dt/(HEAVY_HIT_AT-HEAVY_CHARGE);r.x=clampX(r.x+Math.cos(p.a)*k);r.y=clampY(r.y+Math.sin(p.a)*k)
 }
 if(p.t>=(p.heavy?HEAVY_HIT_AT:.07)&&!p.hit){
  p.hit=true
  let fist={x:r.x+42*Math.cos(p.a),y:r.y+42*Math.sin(p.a)}
  let landed=false
  for(let e of r.foes){
   if(p.heavy?dist(e,r)>HEAVY_RADIUS+16:p.id===2&&dist(e,r)<=72?false:p.foe===e?dist(e,r)>strikeReach(e)+HIT_GRACE:p.id===2||dist(e,fist)>(e.boss?42:34)&&dist(r,e)>34)continue
   let [damage,crit]=mindStrike(opening(e)*(r.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*protection(e)*(r.buff[3]>0?2:1)*stats.atk*r.power*(p.mult??power[p.id])*strikePower())
   if(fortFight(r,e))damage=Fighter.hit(r,e,damage,!p.heavy);   e.hp-=damage;r.damage=(r.damage||0)+damage
   if(damage>0)e.directHits=(e.directHits||0)+1
   r.pop={x:e.x,y:e.y,value:damage?'+'+damage+(crit?'!':''):'Blocked',life:.52}
   e.flash=.15;landed=true
   const push=p.heavy?34:p.id===3?26:6,pa=p.heavy?Math.atan2(e.y-r.y,e.x-r.x):p.a
   if(!Fighter.sturdy(e)&&damage)e.recoil={dx:Math.cos(pa),dy:Math.sin(pa),left:push,rate:push/.085}
   if(e.hp<=0&&stats.n>=5)r.hp=Math.min(stats.hp,r.hp+4)
  }
  if(p.heavy)r.slashFX={x:r.x,y:r.y,a:p.a,t:.30,heavy:true}
  if(landed&&!p.heavy)window.FightSounds?.hit()
  if(landed&&p.heavy)window.dispatchEvent(new CustomEvent('vow:tap',{detail:'slam'}))
  if(landed&&!p.heavy)r.focus=Math.min(FOCUS_MAX,(r.focus||0)+1)
 }
 if(p.t>(p.heavy?HEAVY_TIME:.21)){
  r.punch=null
  if(p.heavy&&selected===1){selected=0;deck()}
 }
}
const lineup=SeaMemory.image()
lineup.src='art/lineup.webp'
function gallery(initialIdx){
 if(active)pauseFight()
 const startIdx=typeof initialIdx==='number'?initialIdx:formStage
 popup('<div class="evoModal"><h2>Five forms</h2><div class="forms">'+names.map((name,i)=>'<button type="button" onclick="selectPortrait('+i+')">'+name+'</button>').join('')+'</div><div id="detail"></div></div>')
 selectPortrait(startIdx)
}
function selectPortrait(i){
 const cur=stage===i,unlocked=i<=stage
 $('detail').innerHTML='<div class="formStagePreview"><div class="formGlowRing">'+picture(i)+'</div></div><h3>'+names[i]+' · '+(cur?'Active Form':unlocked?'Unlocked':'Unlocks at '+levels[i]+' XP')+'</h3>'+(freeMode?'<button class="gold" onclick="chooseForm('+i+')">Practice as '+names[i]+'</button>':'')
 document.querySelectorAll('.forms button').forEach((button,j)=>button.classList.toggle('chosen',i===j))
}
function chooseForm(i){modal.close();$('formPick').value=i;resetPractice();location.hash='game'}
// Shoulder, elbow and wrist anchors in the approved full-body sheet.
const anchors=[
 [[174,465,35],[154,515,37],[148,560,33]],
 [[463,422,35],[438,484,36],[442,540,30]],
 [[796,397,41],[768,463,45],[770,519,34]],
 [[1104,397,45],[1081,453,49],[1091,514,39]],
 [[1470,399,43],[1456,447,48],[1473,508,37]]
]
// Solve two equal projected bones, with a stable outward elbow pole.
function armPose(side,sx,sy,tx,ty,extension){
 const dx=tx-sx,dy=ty-sy,dist=Math.max(.001,Math.hypot(dx,dy))
 const young=formStage<2
 const length=young?8.2:9.2
 const reach=Math.min(length*2,dist)
 const ux=dx/dist,uy=dy/dist
 const x=sx+reach*ux,y=sy+reach*uy
 const flex=Math.min(Math.sqrt(Math.max(0,length*length-reach*reach*.25)),(young?3.3:4.5)*(1-extension*.8))
 const pole=-side
 return {sx,sy,x,y,ex:(sx+x)/2-uy*flex*pole,ey:(sy+y)/2+ux*flex*pole}
}
// Skin a single tapered contour over both bones. Texture coordinates follow
// the curved shoulder-to-wrist axis, with no outlines at the elbow.
function renderArm(p,stone=false){
 const {sx,sy,ex,ey,x,y}=p
 const young=formStage<2,scale=young?.86:1
 const edge=[],N=16
 for(let j=0;j<=N;j++){
  let t=j/N,u=1-t
  let ax=u*u*sx+2*u*t*ex+t*t*x,ay=u*u*sy+2*u*t*ey+t*t*y
  let a=Math.atan2(u*(ey-sy)+t*(y-ey),u*(ex-sx)+t*(x-ex))
  const w=scale*(3.55-1.44*t+.32*Math.sin(t*3*Math.PI))
  const nx=-Math.sin(a)*w,ny=Math.cos(a)*w
  edge.push({ax,ay,a,w,nx,ny})
 }
 c.save()
 c.beginPath()
 for(let v of edge)c.lineTo(v.ax+v.nx,v.ay+v.ny)
 for(let v of [...edge].reverse())c.lineTo(v.ax-v.nx,v.ay-v.ny)
 c.quadraticCurveTo(sx-3*Math.cos(edge[0].a),sy-3*Math.sin(edge[0].a),sx+edge[0].nx,sy+edge[0].ny)
 c.closePath()
 c.fillStyle=stone?'#8d8e98':['#eba644','#ca6221','#ae4d16','#8a3517','#923116'][formStage];c.fill()
 c.clip()
 if(!stone&&lineup.naturalWidth){
  const points=anchors[formStage]
  for(let j=0;j<N;j++){
   const v=edge[j],z=edge[j+1],i=j<8?0:1
   const [a,b,d]=points[i],[m,n,e]=points[i+1],q=(j%8)/8
   const u=a+(m-a)*q,h=b+(n-b)*q
   const angle=Math.atan2(n-b,m-a),stripe=Math.hypot(n-b,m-a)/8
   c.save();c.translate(v.ax,v.ay);c.rotate(Math.atan2(z.ay-v.ay,z.ax-v.ax))
   c.scale((Math.hypot(z.ax-v.ax,z.ay-v.ay)+.04)/stripe,2.55*v.w/(d+(e-d)*q))
   c.beginPath();c.rect(-2,-d*.44,stripe+4,d*.88);c.clip()
   c.rotate(-angle)
   // Draw only the strip between successive joints.
   c.drawImage(lineup,u-45,h-45,90,90,-45,-45,90,90)
   c.restore()
  }
 }
 c.restore()
}
function paintedHand(x,y,angle,power,stone=false,grip=false){
 c.save();c.translate(x,y);c.rotate(angle)
 const size=(grip?.64:formStage<2?.56:.60)+power*.025
 c.scale(size,size)
 if(!stone&&arms.naturalWidth){
 if(grip)c.drawImage(arms,885,681,450,314,-8.6,-5.6,16,11.2)
 else c.drawImage(arms,307,670,317,334,-5.7,-6.5,12.3,13)
 c.restore();return
 }
 const ink=stone?'#323441':'#492014'
 const skin=c.createLinearGradient(-2,-5,1,5)
 const palette=stone?['#eff2f5','#b1b7bf','#666a79']:['#ffe6b2','#ffb475','#b9532c']
 palette.forEach((v,i)=>skin.addColorStop(i/2,v))
 function draw(d,color,w){let path=new Path2D(d);c.fillStyle=color;c.fill(path);c.lineWidth=w;c.strokeStyle=ink;c.stroke(path)}
 if(grip){
 draw('M-5 1 Q-6 -5 -3 -5 Q-2 -6 0 -5 Q2 -6 3 -4 Q6 -4 5 0 L4 3 Q1 6 -4 4Z',skin,1.2)
 strokeFX('M-2 -4 L-2 0 M1 -4 L1 0 M3 -3 L3 0',ink,.75)
 draw('M-5 0 Q-7 4 -2 5 Q4 4 2 2 Q2 1 -1 2Z',skin,.9)
 }else{
 draw('M-5 -2 Q-3 -5 1 -5 Q5 -6 5 -3 Q7 -2 5 0 Q6 2 4 3 Q4 5 1 5 Q-3 5 -5 2Z',skin,1.15)
 strokeFX('M5 -3 Q3 -2 2 -3 M5 0 L3 0 M4 3 L2 2',stone?'#686771':'#91401c',.7)
 draw('M-4 2 Q-3 -1 0 0 L2 1 Q3 3 0 3 L-1 4 Q-4 5 -4 2Z',skin,.85)
 strokeFX('M-2 -3 Q0 -4 2 -4',palette[0],1)}
 c.restore()
}

const bodies=SeaMemory.image()
bodies.src='art/bodies.webp'
const suitRects=[
 [[30,14,286,320],[345,14,296,329],[653,14,278,329],[944,14,292,330],[1254,14,280,330]],
 [[50,360,218,337],[363,360,216,337],[673,360,213,337],[973,360,225,337],[1280,360,225,337]],
 [[7,716,270,282],[307,716,286,282],[610,716,286,282],[911,716,292,282],[1215,716,316,282]]
]
function suit(row,x,y,w,h){
 if(bodies.naturalWidth)c.drawImage(bodies,...suitRects[row][formStage],x,y,w,h)
}
function lowerBody(t,w,shift=0,up=0){
 const young=formStage<2,king=formStage===4
 c.save();c.translate(-4+shift,young?12:9);c.rotate(.22*Math.sin(t*5)+.14*Math.sin(w))
 suit(2,young?-21:-25,young?-16:-19,young?23:27,young?20:24);c.restore()
 for(let side of [1,-1]){
 const swing=w?Math.sin(w)*side:0,lift=w?Math.max(0,Math.cos(w)*side):0
 c.save();c.translate(side*(young?4:5)+shift,(young?9:6)+up)
 c.rotate(young?-side*.18-.61*swing:-side*.22-.58*swing)
 const h=(young?18:23)-lift*4+(king?side*1.7:0)
 suit(1,young?-5:-6,-2,young?11:13,h)
 c.restore()
 }
}
const faces=SeaMemory.image()
faces.fetchPriority='high';faces.src='art/faces.webp'
const portraits=[
 [46,45,441,399,39,6],[544,27,455,427,38,5],
 [1049,29,465,422,34,-4],[17,534,472,442,36,-4],
 [517,526,503,475,39,-3],[1047,545,467,431,39,6]
]
// The painted heads have a heavy dark outline baked into the artwork. Peel it off at
// load time: flood inward from the transparent edge through dark outline pixels
// (at most 10 source pixels deep), then soften the new edge. faces.webp is unchanged.
const cleanFaces=[]
function cleanFace(i){
 if(cleanFaces[i]!==undefined)return cleanFaces[i]
 if(!faces.complete||!faces.naturalWidth)return null
 const [x,y,w,h]=portraits[i],cv=document.createElement('canvas');cv.width=w;cv.height=h
 const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(faces,x,y,w,h,0,0,w,h)
 let img
 try{img=g.getImageData(0,0,w,h)}catch{return cleanFaces[i]=null}
 const d=img.data,depth=new Int16Array(w*h).fill(-1),queue=[]
 for(let k=0;k<w*h;k++)if(d[k*4+3]<40){depth[k]=0;queue.push(k)}
 if(queue.length===w*h)return null // Never cache an empty decode.
 const dark=k=>{const r=d[k*4],g2=d[k*4+1],b=d[k*4+2];return r<118&&r+g2+b<240}
 for(let q=0;q<queue.length;q++){
  const k=queue[q],px=k%w,py=(k-px)/w,dd=depth[k]
  if(dd>=10)continue
  for(const [nx,ny] of [[px+1,py],[px-1,py],[px,py+1],[px,py-1]]){
   if(nx<0||ny<0||nx>=w||ny>=h)continue
   const n=ny*w+nx
   if(depth[n]>=0||!dark(n))continue
   depth[n]=dd+1;d[n*4+3]=0;queue.push(n)
  }
 }
 // Feather the new edge by one pixel.
 for(let k=0;k<w*h;k++){
  if(d[k*4+3]===0)continue
  const px=k%w,py=(k-px)/w
  if(px>0&&d[(k-1)*4+3]===0||px<w-1&&d[(k+1)*4+3]===0||py>0&&d[(k-w)*4+3]===0||py<h-1&&d[(k+w)*4+3]===0)d[k*4+3]=Math.round(d[k*4+3]*.55)
 }
 g.putImageData(img,0,0)
 return cleanFaces[i]=cv
}
function portrait(r,tilt){
 if(!faces.naturalWidth)return
 const [x,y,w,h,width,chin]=portraits[r.carved?5:formStage]
 const height=width*h/w
 c.save();c.translate(0,chin);c.rotate(tilt)
 const clean=cleanFace(r.carved?5:formStage)
 if(clean)c.drawImage(clean,-width*.54,-height,width,height)
 else c.drawImage(faces,x,y,w,h,-width*.54,-height,width,height)
 c.restore()
}
function babySprite(r){
 const newborn=formStage===0
 const p=r.punch,t=r.time||0,w=r.walk||0,s=Math.sin(w),dir=r.face||1
 const pt=p?.heavy?Math.max(0,p.t-HEAVY_HIT_AT+.08):p?.t,reach=p?Math.max(0,Math.min(1,pt/.08,(.21-pt)/.105)):0
 const dx=p?Math.cos(p.a)*dir:0,dy=p?Math.sin(p.a):0
 c.save();c.translate(r.x,r.y);c.scale(dir,1);c.lineCap='round'
 function line(x,y,u,v,width,color){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function limb(x,y,u,v,size,color){line(x,y,u,v,size+2,(r.carved?'#292c35':'#361709'));line(x,y,u,v,size,color)}
 if(!r.rolling){c.fillStyle='#0005';c.beginPath();c.ellipse(0,23,17,4,0,0,7);c.fill()}
 if(newborn){
 c.translate(0,4-6*Math.abs(s)+1.3*Math.sin(t*4))
 c.scale(.89,.89)
 }else c.translate(0,-Math.abs(s)*3+Math.sin(t*4))
 if(!r.carved)lowerBody(t,w,5*reach*dx,4*reach*dy)
 else{
 for(let [color,width] of [[(r.carved?'#383841':'#421a0c'),6],[(r.carved?'#868e97':'#c4672c'),3.5]]){
 c.beginPath();c.moveTo(-5,10);c.bezierCurveTo(-32,16,-22,-14+Math.sin(t*6)*5,-30,-3+Math.sin(t*6)*5);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 for(let k of [-1,1]){
 let x=k*(6+8*s),y=21-Math.max(0,k*Math.cos(w))*6*(w?1:0)
 limb(k*4,10,x,y,7,newborn?(r.carved?'#818b9b':'#d07b27'):'#553327');limb(x-1,y,x+4,y,5,(r.carved?'#bec0bc':'#ffb36e'))}
 }
 c.translate(13*reach*dx,11*reach*dy)
 const lean=.045*s+.12*reach*dx
 c.rotate(lean)

 function pose(k){
  let q=k===r.hand?reach:0, guard=k<0?-10:12
  let x=(guard+k*3*s)*(1-q)+dx*25*q
  let y=(16+Math.sin(t*4+k)*.6-k*s*2)*(1-q)+(dy*21+4)*q
  if(q&&p){
   let bend=Math.sin(Math.PI*q)
   if(p.id===3)y+=bend*9
   if(p.id===2)x-=bend*7
   if(p.id===1)y-=bend*4
  }
  const sx=k*6.1*(1-q)+dx*8*q
  return {...armPose(k,sx,4+dy*5*q,x,y,q),q}
 }
 const back=pose(1),front=pose(-1)
 renderArm(back,r.carved)
 if(!back.q)hand(back)

 if(newborn){
 if(!r.carved)suit(0,-11,-4,22,22)
 else{
 circle(0,8,10,'#44404a');circle(0,8,9,'#87848a');circle(2,9,6,'#c2bdb7')}
 }else{
 strokeFX('M-4 0 Q-12 -5 -23 '+(6+Math.sin(t*9)*3),'#b42510',5)
 suit(0,-11,-5,23,23)
 }
 renderArm(front,r.carved)
 if(!r.carved){
 c.save();c.beginPath();c.rect(-13,-6,26,9);c.clip()
 if(newborn)suit(0,-11,-4,22,22)
 else suit(0,-11,-5,23,23)
 c.restore()}
 function hand(v){
  const {x,y,q}=v
  const rotation=(Math.atan2(y-v.ey,x-v.ex)-.25)*(1-q)+Math.atan2(dy,dx)*q
  paintedHand(x,y,rotation,q,r.carved)
  if(q>.89){
   c.save();c.translate(x,y);c.rotate(rotation)
   for(let i=-2;i<=2;i++)line(7,i*2.5,11-Math.abs(i),i*4,2,'#ffe487')
   c.restore()
  }
 }
 if(back.q)hand(back)
 hand(front)
 portrait(r,.09*s-.07*reach)
 c.restore()
}

// Visible weapons: the equipped weapon tier changes the staff Wukong carries.
// 0 bare fists keeps the original red-and-gold staff look.
function weaponTier(){return Math.max(0,gear[0].indexOf(equipped(0)))}
// A staff lying along the local x axis, drawn as a shaded, slightly tapered rod
// so it reads as a round object held in the hand rather than a flat stripe.
function rodShape(x0,x1,w0,w1){
 c.beginPath();c.moveTo(x0,-w0/2);c.lineTo(x1,-w1/2);c.arc(x1,0,w1/2,-Math.PI/2,Math.PI/2);c.lineTo(x0,w0/2);c.arc(x0,0,w0/2,Math.PI/2,Math.PI*1.5);c.closePath()
}
function shadedRod(x0,x1,w0,w1,dark,mid,light){
 const w=Math.max(w0,w1),g=c.createLinearGradient(0,-w/2,0,w/2)
 g.addColorStop(0,light);g.addColorStop(.28,mid);g.addColorStop(.75,dark);g.addColorStop(1,dark)
 rodShape(x0,x1,w0,w1);c.fillStyle=g;c.fill()
 c.lineWidth=.55;c.strokeStyle='#2a1410b0';c.stroke()
}
function metalCap(x0,x1,w,dark,mid,light){
 const g=c.createLinearGradient(0,-w/2,0,w/2)
 g.addColorStop(0,'#fffbe6');g.addColorStop(.22,light);g.addColorStop(.6,mid);g.addColorStop(1,dark)
 c.beginPath();c.roundRect(Math.min(x0,x1),-w/2,Math.abs(x1-x0),w,w*.35);c.fillStyle=g;c.fill()
 c.lineWidth=.5;c.strokeStyle='#3a220c';c.stroke()
}
function heldWeapon(tier,t,plain=false){
 // A slight lean away from the body so the staff sits in the hand instead of
 // standing perfectly upright in front of the torso.
 c.rotate(.14)
 // Soft shadow where the staff passes the body and under the grip.
 c.save();c.globalAlpha=.22;c.fillStyle='#1d0d08';c.beginPath();c.ellipse(1.5,1.6,8,2.6,0,0,7);c.fill();c.restore()
 if(tier<=1){
  shadedRod(-22,36,3.2,2.8,'#7d150f','#b52617','#e86a4a')
  metalCap(-22,-15.5,4.2,'#a86a12','#ffbd40','#ffe08a');metalCap(29.5,36.2,4,'#a86a12','#ffbd40','#ffe08a')
  return
 }
 if(tier===2){
  // Willow: pale wood, knots, a green cord wrapped near the top.
  shadedRod(-21,34,3,2.4,'#8a6a3d','#c9a36a','#f2dcae')
  c.fillStyle='#6f5330';for(const k of [-12,8,21]){c.beginPath();c.ellipse(k,.4,.9,.6,0,0,7);c.fill()}
  if(!plain)for(const k of [22.5,24,25.5]){c.beginPath();c.ellipse(k,0,.75,1.5,0,0,7);c.fillStyle='#4e7d2e';c.fill();c.beginPath();c.ellipse(k-.2,-.5,.35,.6,0,0,7);c.fillStyle='#9fd170';c.fill()}
  return
 }
 if(tier===3){
  // Iron: cold dark shaft with bright steel bands and capped ends.
  shadedRod(-23,37,3.4,3.2,'#24282e','#4f5560','#a7b0ba')
  for(const k of [-23,-15,28.6,36.2])metalCap(k-1.6,k+1.6,4.6,'#5d646d','#c3cad2','#eef2f6')
  return
 }
 // Ruyi Jingu Bang: longer red lacquer staff with heavy gold caps and a pulse of light.
 const shine=.5+.5*Math.sin(t*4)
 c.save();c.globalAlpha=.18+.18*shine;rodShape(-28,43,8,8);c.fillStyle='#ffd65a';c.fill();c.restore()
 shadedRod(-27,42,3.4,3.2,'#7d150f','#c0221a','#ff8a5c')
 metalCap(-27.5,-18,4.8,'#a86a12','#ffbd40','#fff0a8');metalCap(33,42.5,4.8,'#a86a12','#ffbd40','#fff0a8')
 c.save();c.globalAlpha=.6*shine;c.fillStyle='#fffbe0';c.fillRect(-26+shine*6,-1.9,2,1.1);c.fillRect(35+shine*5,-1.9,2,1.1);c.restore()
}
// Stone knuckles: a grey stone band across the gripping hand.
function knuckles(x,y,angle){
 c.save();c.translate(x,y);c.rotate(angle)
 const g=c.createLinearGradient(-2.5,0,1.7,0);g.addColorStop(0,'#5f5c55');g.addColorStop(.6,'#9c988c');g.addColorStop(1,'#d2cec2')
 c.fillStyle=g;c.strokeStyle='#2a1410b0';c.lineWidth=.55
 c.beginPath();c.roundRect(-2.5,-3.6,4.2,7.2,1.6);c.fill();c.stroke()
 for(const k of [-2.2,0,2.2]){const s=c.createRadialGradient(1,k-.3,.1,1.2,k,1);s.addColorStop(0,'#f1eee4');s.addColorStop(1,'#8d8a80');c.fillStyle=s;c.beginPath();c.arc(1.2,k,.95,0,7);c.fill()}
 c.restore()
}
const qiPropsArt=SeaMemory.image();qiPropsArt.src='art/qi-stone-props.webp?v=47'

// ===== DAILY HABIT QI & 3 ANIMATED STONE ABILITIES (Sunder Slam · Jade Pillar · Stone Decoy) =====
const HabitQi=(()=>{
 const SKILLS={
  sunder:{cost:25,cd:8,dur:.56,hitAt:.26},
  pillar:{cost:30,cd:10,dur:.48},
  decoy:{cost:20,cd:9,dur:.46}
 }
 function max(r){
  if(freeMode||mountainReplay||r?.pvPreview||r?.ravine?.vow)return 100
  const d=db?.days?.[key()]
  const done=d?.done?.length||0
  const bonus=d?.full?20:0
  return Math.round(Math.min(100,done*20+bonus+wvRoadReward(true))*(WVHealthPower.rested()?1.15:1))
 }
 function refill(r){
  if(!r)return
  r.qi=max(r)
  r.qiCd={sunder:0,pillar:0,decoy:0}
  r.qiCast=null;r.qiPillar=null;r.qiDecoy=null;r.qiCracks=[];r.qiShards=[]
 }
 function gain(r,amt){
  if(!r||amt<=0)return
  const cap=max(r);if(cap<=0)return
  const before=r.qi??cap
  r.qi=Math.min(cap,before+(freeMode||mountainReplay?amt:VowFocus.award(amt)))
  if(r.qi>before&&typeof gameHUD!=='undefined'&&gameHUD.qiSurge)gameHUD.qiSurge()
 }
 function pushShards(r,x,y,count,jadeMix=.5){
  r.qiShards??=[]
  for(let i=0;i<count;i++){
   const ang=Math.random()*Math.PI*2,spd=55+Math.random()*135
   r.qiShards.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd-48-Math.random()*55,
    g:290,life:.45+Math.random()*.35,max:.75,sz:2.6+Math.random()*3.8,
    col:Math.random()<jadeMix?'#5ef5c6':(Math.random()<.5?'#ffe27d':'#a8997c'),rot:Math.random()*6})
  }
 }
 function resolveSunder(r,cast){
  const a=cast.a,cx=r.x+Math.cos(a)*28,cy=r.y+Math.sin(a)*20
  // Build branching jagged earth fissures in a fan cone
  const branches=[]
  for(let b=-2;b<=2;b++){
   const ba=a+b*.24+(Math.random()-.5)*.08
   const len=122+(b===0?38:b===1||b===-1?18:0)
   const pts=[{x:cx,y:cy}]
   for(let s=1;s<=5;s++){
    const distS=len*(s/5),j=(Math.random()-.5)*14
    pts.push({x:cx+Math.cos(ba)*distS-Math.sin(ba)*j,y:cy+Math.sin(ba)*distS+Math.cos(ba)*j})
   }
   branches.push(pts)
  }
  r.qiCracks??=[]
  r.qiCracks.push({x:cx,y:cy,a,branches,t:0,dur:1.35,ringR:142})
  pushShards(r,cx,cy,18,.45)
  if(r.mobFX)r.mobFX.shake=Math.max(r.mobFX.shake||0,.22)
  r.callout={text:'SUNDER SLAM!',col:'#7effd2',t:.85,x:r.x,y:r.y-46}
  let hitCount=0
  for(const f of r.foes){
   if(f.hp<=0)continue
   const dx=f.x-r.x,dy=f.y-r.y,d=Math.hypot(dx,dy)
   if(d>168)continue
   const dot=d>1?(dx/d*Math.cos(a)+dy/d*Math.sin(a)):1
   if(d>64&&dot<.18)continue
   hitCount++
   if(f.unit==='Vanguard')f.broken=Math.max(f.broken||0,4.5)
   if(f.plan&&!f.boss)f.plan=null
   f.stunned=Math.max(f.stunned||0,f.boss?.65:1.25)
   let [dmg,crit]=mindStrike((r.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*stats.atk*r.power*Abilities.value(15)*HavocBoss.taken(f))
   if(fortFight(r,f))dmg=Fighter.hit(r,f,dmg,false)
   f.hp-=dmg;f.flash=.22;r.damage=(r.damage||0)+dmg
   const kb=d>1?28/d:0
   f.x=clampX(f.x+dx*kb);f.y=clampY(f.y+dy*kb)
   r.pop={x:f.x,y:f.y-12,value:'-'+dmg+(crit?' CRIT!':''),life:.65}
  }
 }
 // One Sunder Slam is free in the first foothill camp, once per save, so everyone gets a taste of what habits pay for.
 const free=(r,keyName)=>keyName==='sunder'&&!!r?.fighter&&!r.fighter.taste&&!r.travel&&!r.roam&&!r.gorgeBattle&&!r.ravine&&!unlimited()&&Fighter.index(r.fighter)===0
 function cast(r,keyName){
  const spec=SKILLS[keyName]
  if(!r||!spec||!active||r.travel||r.stone||r.dying||r.cloudTarget||r.animal)return false
  r.qiCd??={sunder:0,pillar:0,decoy:0}
  const cap=max(r)
  if(r.qi==null)r.qi=cap
  if((r.qiCd[keyName]||0)>0)return false
  const gift=free(r,keyName)
  if(!gift&&r.qi<spec.cost){
   r.callout={text:'NEED '+spec.cost+' QI',col:'#8ce9cc',t:.7,x:r.x,y:r.y-40}
   return false
  }
  if(gift){r.fighter.taste=true;Fighter.checkpoint(r)}
  else r.qi=Math.max(0,r.qi-spec.cost)
  r.qiCd[keyName]=unlimited()?1.5:spec.cd
  r.punch=null;r.charging=0;r.chase=false;r.tapQueued=null;r.dodge=null
  const near=r.foes.find(f=>f.hp>0)
  const a=near?Math.atan2(near.y-r.y,near.x-r.x):((r.face||1)<0?Math.PI:0)
  r.face=Math.cos(a)<0?-1:1
  if(keyName==='sunder'){
   r.qiCast={kind:'sunder',t:0,dur:spec.dur,a,hit:false,ox:r.x,oy:r.y}
   r.inv=Math.max(r.inv||0,.32)
  }else if(keyName==='pillar'){
   const px=clampX(r.x+Math.cos(a)*66),py=clampY(r.y+Math.sin(a)*54)
   const arena=getCampArena(r)
   const pObj={x:px,y:py,t:0,life:Abilities.value(16),r:32,shatter:0}
   if(arena)leash(pObj,arena,arena.r*ARENA_CLAMP_RATIO*.92)
   r.qiCast={kind:'pillar',t:0,dur:spec.dur,a}
   r.qiPillar=pObj
   pushShards(r,pObj.x,pObj.y,14,.65)
   if(r.mobFX)r.mobFX.shake=Math.max(r.mobFX.shake||0,.18)
   r.callout={text:'JADE PILLAR!',col:'#76ffcf',t:.85,x:pObj.x,y:pObj.y-52}
   for(const f of r.foes){
    if(f.hp<=0)continue
    const d=dist(f,pObj)
    if(d<98){
     if(f.plan&&!f.boss)f.plan=null
     let [dmg]=mindStrike((r.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*stats.atk*r.power*strikePower()*1.95*HavocBoss.taken(f))
     if(fortFight(r,f))dmg=Fighter.hit(r,f,dmg,false)
     f.hp-=dmg;f.flash=.18;r.damage=(r.damage||0)+dmg
     const nx=d>1?(f.x-pObj.x)/d:Math.cos(a),ny=d>1?(f.y-pObj.y)/d:Math.sin(a)
     f.x=clampX(pObj.x+nx*Math.max(46,d+22));f.y=clampY(pObj.y+ny*Math.max(46,d+22))
     r.pop={x:f.x,y:f.y-10,value:'-'+dmg,life:.55}
    }
   }
  }else if(keyName==='decoy'){
   const dx=-Math.cos(a),dy=-Math.sin(a)
   r.qiDecoy={x:r.x,y:r.y,t:0,life:Abilities.value(17),hp:3,shatter:0,pulse:0}
   r.qiCast={kind:'decoy',t:0,dur:spec.dur,a,dx,dy}
   r.inv=Math.max(r.inv||0,.44)
   r.dodgeTrail={ox:r.x,oy:r.y,dx,dy,t:.42}
   pushShards(r,r.x,r.y,10,.35)
   r.callout={text:'STONE DECOY!',col:'#ffe793',t:.8,x:r.x,y:r.y-42}
  }
  deck()
  return true
 }
 function stoneShellBurst(r){
  if(!r||r.travel||r.dying)return
  if((r.qi??0)<15)return
  r.qi=Math.max(0,r.qi-15)
  pushShards(r,r.x,r.y,14,.6)
  r.qiCracks??=[]
  r.qiCracks.push({x:r.x,y:r.y,a:0,branches:[],t:0,dur:.55,ringR:112})
  r.callout={text:'JADE SHELL!',col:'#7effd2',t:.75,x:r.x,y:r.y-42}
  for(const f of r.foes){
   if(f.hp<=0)continue
   const d=dist(f,r)
   if(d<112){
    let [dmg]=mindStrike((r.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*stats.atk*r.power*.9*HavocBoss.taken(f))
    if(fortFight(r,f))dmg=Fighter.hit(r,f,dmg,false)
    f.hp-=dmg;f.flash=.18;r.damage=(r.damage||0)+dmg
    const nx=d>1?(f.x-r.x)/d:1,ny=d>1?(f.y-r.y)/d:0
    f.x=clampX(f.x+nx*38);f.y=clampY(f.y+ny*38)
   }
  }
 }
 function burstDecoy(r,dec){
  pushShards(r,dec.x,dec.y,16,.4)
  r.qiCracks??=[]
  r.qiCracks.push({x:dec.x,y:dec.y,a:0,branches:[],t:0,dur:.6,ringR:108})
  for(const f of r.foes){
   if(f.hp<=0)continue
   if(dist(f,dec)<112){
    f.stunned=Math.max(f.stunned||0,.75)
    let [dmg]=mindStrike((r.combat?.playerAtkMult??headband('atkMult'))*VowFocus.combat(1)*stats.atk*r.power*1.15*HavocBoss.taken(f))
    if(fortFight(r,f))dmg=Fighter.hit(r,f,dmg,false)
    f.hp-=dmg;f.flash=.2;r.damage=(r.damage||0)+dmg
    r.pop={x:f.x,y:f.y-10,value:'-'+dmg,life:.5}
   }
  }
 }
 function tick(r,dt){
  if(!r)return
  const cap=max(r)
  if(r.qi==null)r.qi=cap
  else if(r.qi>cap)r.qi=cap
  if(r.qiCd){
   for(const k of ['sunder','pillar','decoy']){
    if(r.qiCd[k]>0)r.qiCd[k]=Math.max(0,r.qiCd[k]-dt)
   }
  }
  if(r.qiCast){
   const c0=r.qiCast;c0.t+=dt
   if(c0.kind==='sunder'){
    if(c0.t<.26){
     r.x=clampX(r.x+Math.cos(c0.a)*dt*115);r.y=clampY(r.y+Math.sin(c0.a)*dt*115)
    }
    if(!c0.hit&&c0.t>=SKILLS.sunder.hitAt){c0.hit=true;resolveSunder(r,c0)}
   }else if(c0.kind==='decoy'&&c0.t<.30){
    r.x=clampX(r.x+c0.dx*dt*310);r.y=clampY(r.y+c0.dy*dt*310)
   }
   const arena=getCampArena(r)
   if(arena)leash(r,arena,arena.r*ARENA_CLAMP_RATIO)
   if(c0.t>=c0.dur)r.qiCast=null
  }
  if(r.qiPillar){
   const p=r.qiPillar;p.t+=dt
   if(p.shatter>0){
    p.shatter+=dt;if(p.shatter>=.32)r.qiPillar=null
   }else{
    // Physically push flanking foes around the solid Jade Pillar
    for(const f of r.foes){
     if(f.hp<=0)continue
     const dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy),minD=p.r+(f.boss?24:16)
     if(d<minD){
      const nx=d>.01?dx/d:1,ny=d>.01?dy/d:0
      f.x=clampX(p.x+nx*minD);f.y=clampY(p.y+ny*minD)
     }
    }
    if(p.t>=p.life){p.shatter=.001;pushShards(r,p.x,p.y,16,.7)}
   }
  }
  if(r.qiDecoy){
   const dec=r.qiDecoy;dec.t+=dt;dec.pulse+=dt
   if(dec.shatter>0){
    dec.shatter+=dt;if(dec.shatter>=.35)r.qiDecoy=null
   }else if(dec.t>=dec.life||dec.hp<=0){
    dec.shatter=.001;burstDecoy(r,dec)
   }
  }
  if(r.qiCracks?.length){
   for(let i=r.qiCracks.length-1;i>=0;i--){
    r.qiCracks[i].t+=dt
    if(r.qiCracks[i].t>=r.qiCracks[i].dur)r.qiCracks.splice(i,1)
   }
  }
  if(r.qiShards?.length){
   for(let i=r.qiShards.length-1;i>=0;i--){
    const s=r.qiShards[i];s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=s.g*dt;s.rot+=dt*8
    if(s.life<=0)r.qiShards.splice(i,1)
   }
  }
 }
 function drawGround(ctx,r){
  // 1. Sunder Slam branching molten-gold & emerald-jade earth fissures + shockwave rings
  for(const cr of r.qiCracks||[]){
   const p=Math.min(1,cr.t/cr.dur),fade=p<.65?1:1-(p-.65)/.35
   ctx.save()
   // Expanding shockwave dust & jade ring
   if(p<.42){
    const rp=p/.42,rad=16+cr.ringR*(1-Math.pow(1-rp,3))
    ctx.strokeStyle='rgba('+(AbilityArt.ready()?'243,230,200,':'124,255,208,')+((1-rp)*.65).toFixed(3)+')';ctx.lineWidth=4.5*(1-rp)+1
    ctx.beginPath();ctx.ellipse(cr.x,cr.y,rad,rad*.56,0,0,Math.PI*2);ctx.stroke()
    ctx.strokeStyle='rgba('+(AbilityArt.ready()?'184,116,58,':'255,228,128,')+((1-rp)*.78).toFixed(3)+')';ctx.lineWidth=2.4*(1-rp)+.6
    ctx.beginPath();ctx.ellipse(cr.x,cr.y,rad*.82,rad*.46,0,0,Math.PI*2);ctx.stroke()
   }
   // Branching jagged cracks
   if(cr.branches.length&&!AbilityArt.ready()){
    const grow=Math.min(1,cr.t/.16)
    ctx.lineCap='round';ctx.lineJoin='round'
    for(const pts of cr.branches){
     const segs=Math.max(1,Math.floor((pts.length-1)*grow))
     // Washes of loose earth and jade light, wide at his fists and thin at the tip. No dark outline (Hayden's rule).
     for(const [wide,col,a] of [[15,'150,112,66',.2],[9,'112,196,160',.3],[4.6,'150,226,190',.62],[1.8,'255,246,206',.8]]){
      const half=[],back=[]
      for(let i=0;i<=segs;i++){
       const p=pts[i],q=pts[Math.min(segs,i+1)],o=pts[Math.max(0,i-1)],len=Math.hypot(q.x-o.x,q.y-o.y)||1
       const w=wide/2*(1-i/segs)**.8*(i?1:.7),nx=-(q.y-o.y)/len*w,ny=(q.x-o.x)/len*w
       half.push([p.x+nx,p.y+ny]);back.unshift([p.x-nx,p.y-ny])
      }
      ctx.fillStyle='rgba('+col+','+(fade*a).toFixed(3)+')';ctx.beginPath();for(const [x,y] of half.concat(back))ctx.lineTo(x,y);ctx.closePath();ctx.fill()
     }
    }
    // Impact glow core
    const rg=ctx.createRadialGradient(cr.x,cr.y,2,cr.x,cr.y,36)
    rg.addColorStop(0,'rgba(255,248,186,'+(fade*.75).toFixed(3)+')')
    rg.addColorStop(.5,'rgba(82,245,190,'+(fade*.38).toFixed(3)+')')
    rg.addColorStop(1,'rgba(82,245,190,0)')
    ctx.fillStyle=rg;ctx.beginPath();ctx.ellipse(cr.x,cr.y,36,22,0,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
  }
  // 2. Jade Pillar glowing rotating emerald rune circle
  if(r.qiPillar&&!AbilityArt.ready()){
   const p=r.qiPillar,a=p.shatter>0?1-p.shatter/.32:Math.min(1,p.t/.18)
   ctx.save();ctx.translate(p.x,p.y+12)
   const rg=ctx.createRadialGradient(0,0,6,0,0,46)
   rg.addColorStop(0,'rgba(110,255,212,'+(a*.42).toFixed(3)+')');rg.addColorStop(1,'rgba(36,196,144,0)')
   ctx.fillStyle=rg;ctx.beginPath();ctx.ellipse(0,0,46,24,0,0,Math.PI*2);ctx.fill()
   ctx.strokeStyle='rgba(130,255,218,'+(a*.78).toFixed(3)+')';ctx.lineWidth=2
   ctx.beginPath();ctx.ellipse(0,0,38,19,0,0,Math.PI*2);ctx.stroke()
   ctx.setLineDash([7,6]);ctx.lineDashOffset=-p.t*28
   ctx.strokeStyle='rgba(255,232,140,'+(a*.72).toFixed(3)+')';ctx.lineWidth=1.5
   ctx.beginPath();ctx.ellipse(0,0,28,14,0,0,Math.PI*2);ctx.stroke()
   ctx.restore()
  }
  // 3. Stone Decoy pulsing golden-jade aggro rings
  if(r.qiDecoy&&!r.qiDecoy.shatter){
   const dec=r.qiDecoy
   ctx.save();ctx.translate(dec.x,dec.y+14)
   for(let j=0;j<2;j++){
    const rp=(dec.pulse*1.15+j*.5)%1,rad=16+rp*58
    ctx.strokeStyle='rgba(255,226,118,'+((1-rp)*.72).toFixed(3)+')';ctx.lineWidth=2.4*(1-rp)+.6
    ctx.beginPath();ctx.ellipse(0,0,rad,rad*.52,0,0,Math.PI*2);ctx.stroke()
   }
   ctx.restore()
  }
 }
 function drawProps(ctx,r){
  const t=r.time||0
  // 1. Painted Jade Pillar (erupt -> standing -> shatter)
  if(r.qiPillar&&AbilityArt.pillar(ctx,r.qiPillar));
  else if(r.qiPillar&&qiPropsArt.naturalWidth){
   const p=r.qiPillar,sz=104
   const frame=p.shatter>0?3:(p.t<.22?0:1)
   const pop=p.t<.24?(0.35+0.65*(1-Math.pow(1-p.t/.24,3))):1
   ctx.save();ctx.translate(p.x,p.y+16)
   if(p.shatter>0)ctx.globalAlpha=Math.max(0,1-p.shatter/.32)
   ctx.scale(1,pop)
   ctx.drawImage(qiPropsArt,frame*256,0,256,256,-sz/2,-sz*.88,sz,sz)
   if(!p.shatter){
    for(let j=0;j<5;j++){
     const ph=(t*1.2+j*.41)%1,py=-ph*76,px=Math.sin(t*3+j*2.1)*18
     ctx.fillStyle='rgba(150,255,224,'+(Math.sin(ph*Math.PI)*.85).toFixed(3)+')'
     ctx.beginPath();ctx.arc(px,py,1.8,0,7);ctx.fill()
    }
   }
   ctx.restore()
  }
  // 2. Painted Stone Monkey Decoy (standing -> shatter)
  if(r.qiDecoy&&qiPropsArt.naturalWidth){
   const dec=r.qiDecoy,sz=74
   const frame=dec.shatter>0?3:2
   const pop=dec.t<.15?(0.5+0.5*(dec.t/.15)):1
   ctx.save();ctx.translate(dec.x,dec.y+16)
   if(dec.shatter>0)ctx.globalAlpha=Math.max(0,1-dec.shatter/.35)
   ctx.scale(pop,pop)
   if(dec.shatter>0||!WukongForms.statue(ctx,formStage,0,9,r.face||1))ctx.drawImage(qiPropsArt,frame*256,0,256,256,-sz/2,-sz*.86,sz,sz)
   ctx.restore()
  }
  // 3. Flying rock & jade shards
  for(const s of r.qiShards||[]){
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.rot)
   ctx.globalAlpha=Math.min(1,s.life/.25)
   ctx.fillStyle=s.col
   ctx.fillRect(-s.sz/2,-s.sz/2,s.sz,s.sz*.72)
   ctx.restore()
  }
  // 4. Spinning golden stun stars over stunned foes
  for(const f of r.foes||[]){
   if(f.hp>0&&f.stunned>0){
    ctx.save();ctx.translate(f.x,f.y-(f.boss?54:38))
    for(let j=0;j<3;j++){
     const ang=t*5.2+j*(Math.PI*2/3)
     ctx.fillStyle='#ffe87a'
     ctx.beginPath();ctx.arc(Math.cos(ang)*14,Math.sin(ang)*5,2.6,0,7);ctx.fill()
    }
    ctx.restore()
   }
  }
 }
 return {SKILLS,max,refill,gain,free,cast,stoneShellBurst,tick,drawGround,drawProps}
})()
function heroSprite(r){
 if(!r.legacyStrip&&WukongForms.draw(c,r,formStage,stats?.hp))return
 // Only a shadow while the painted sheet loads: the old drawn body must not flash up.
 if(!r.legacyStrip){c.fillStyle='#0005';c.beginPath();c.ellipse(r.x,r.y+23,17,4,0,0,7);c.fill();return}
 if(formStage<2)return babySprite(r)
 const king=formStage===4,disc=formStage===2,t=r.time||0,w=r.walk||0,
 stride=Math.sin(w),turn=r.face||1,breath=Math.sin(t*3.6),
 phase=Math.min(1,r.swing||0),strike=Math.sin(phase*Math.PI),
 aim=r.aim||0,ax=Math.cos(aim),ay=Math.sin(aim)
 const ink='#421e17',gold='#ffbd40',cloth='#b52617',dark='#462c29',skin='#ffb677'
 function path(d,fill,stroke=ink,width=1.2){
 let p=new Path2D(d);c.fillStyle=fill;c.fill(p)
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}}
 function rod(x,y,u,v,width,color){
 c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function joint(x,y,u,v,width,color){rod(x,y,u,v,width+2,ink);rod(x,y,u,v,width,color)}
 c.save();c.translate(r.x,r.y);c.scale(turn,1);c.lineCap='round';c.lineJoin='round'
 if(!r.rolling){c.fillStyle='#44221f55';c.beginPath();c.ellipse(0,27,19,4,0,0,7);c.fill()}
 if(king){
 let glow=c.createRadialGradient(0,0,7,0,0,42)
 glow.addColorStop(0,'#fff77499');glow.addColorStop(1,'#ffac1500');circle(0,0,42,glow)
 for(let i=0;i<9;i++)circle(Math.cos(i*4+t)*25,27-((i*17+t*24)%58),1.1,'#fff4a1')
 }
 let bob=king?breath*2-4:breath*.7-Math.abs(stride)*3
 c.translate(0,bob)
 let wave=Math.sin(t*7)*5
 if(king){
 path('M-6 -10 Q-23 -7 -37 '+(16+wave)+' Q-25 12 -25 22 Q-8 14 3 17 L7 -4Z',cloth)
 rod(-23,18,-7,12,1.6,gold)
 }else if(!disc){
 path('M-3 -8 C-17 4 -23 '+(-23+wave)+' -35 '+(-5+wave)+' C-25 '+(-13+wave)+' -18 8 -3 -3Z',cloth)}
 lowerBody(t,w,strike*2*ax,strike*ay)
 c.translate(strike*4*ax+(w?2:0),strike*3*ay)
 c.rotate((w?.13:0)+.06*breath)
 const grip=armPose(1,7+strike*ax*2,-3+strike*ay*4,
  (disc?14:17)-stride*3+strike*(ax*22-(disc?14:17)),(disc?6:5)*(1-strike)+ay*21*strike+breath*.6,strike)
 renderArm(grip)
 suit(0,-12,-12,25,26)
 const free=armPose(-1,-7,-4,-9+stride*4+4*strike,11+breath-strike*3,0)
 renderArm(free)
 c.save();c.beginPath();c.rect(-13,-13,26,9);c.clip();suit(0,-12,-12,25,26);c.restore()
 // Awakening (barehanded form) leans on a staff in its free hand: plain wood until a
 // better weapon is equipped. It still punches with the other hand.
 if(disc){c.save();c.translate(free.x,free.y);c.rotate(-1.46-.28);c.translate(5,0);heldWeapon(Math.max(2,weaponTier()),t,weaponTier()<=1);c.restore()}
 paintedHand(free.x,free.y,Math.atan2(free.y-free.ey,free.x-free.ex)-.3,0)
 portrait(r,stride*.07-strike*.09)
 const {x,y}=grip
 const spin=king?-1.46+strike*(aim+1.46):-1.46-2*Math.PI*phase
 if(!disc){
 c.save();c.translate(x,y)

 c.rotate(spin)
 if(phase>0){c.beginPath();c.arc(0,0,31,0,1.4);c.strokeStyle='#fff3a395';c.lineWidth=4;c.stroke()}
 heldWeapon(weaponTier(),t);c.restore()}
 paintedHand(x,y,disc?aim*strike-.3*(1-strike):spin,strike,false,!disc)
 if(weaponTier()===1)knuckles(x,y,disc?aim*strike-.3*(1-strike):spin)
 if(disc&&strike>.85){
 c.save();c.translate(x,y);c.rotate(aim)
 for(let i=-1;i<=1;i++)rod(8,i*3,12,i*5,1.4,'#fff3a1')
 c.restore()}
 c.restore()
}

// Each live foe needs a distinct position in the seven-slot world-4 save.
function spareImpSeed(foes){
 return [12,10,8,6,4,2].find(seed=>!foes.some(f=>f.seed===seed))
}
// First map: every defeat brings Wukong back at the closest shrine. LoadoutSheet.shrines lists them
// (Camp Shrines in land.campShrines, the village, Whispering Spring and the shrines he has lit).
function nearestShrine(r){
 const at=r.gorgeBattle?.site||(r.travel?{x:r.px,y:r.py}:{x:r.x,y:r.y})
 return shrineSpot(r,LoadoutSheet.shrines(r).reduce((a,b)=>dist(b,at)<dist(a,at)?b:a))
}
// Free ground in front of a shrine.
function shrineSpot(r,best){
 const spot={x:best.x,y:best.y+58,name:best.name}
 search:for(let d=0;d<=240;d+=12)for(let k=0;k<(d?24:1);k++){
  const x=clampX(best.x+Math.sin(k*Math.PI/12)*d),y=clampY(best.y+58+Math.cos(k*Math.PI/12)*d)
  if(!r.land.solid(x,y)){spot.x=x;spot.y=y;break search}
 }
 return spot
}
const shrineRises=r=>onFirstMap()&&!!r?.land?.wild&&!r.ravine&&!r.hall&&!r.subzone
const WAKE_WORDS='Shaken · Stand still here to heal. A habit kept now cures it all'
function riseAtShrine(r){
 const home=nearestShrine(r),pv=r.roam?.pack?.pvCamp
 panel.innerHTML='';r.dying=null;keys.clear();drag=null
 if(r.gorgeBattle){const parent=r.gorgeBattle.parent;Fighter.reset(r);panel.innerHTML='';r=parent}
 else if(r.fighter&&!pv){
  Object.assign(r.fighter,{wait:0,locked:null,fighting:false})
  Object.assign(r,{wave:Fighter.target(r).first-1,travel:{},foes:[],combat:null,hazards:[],bursts:[]})
  r.buff.fill(0);Fighter.prepare(r)
 }else if(r.roam)roamDone(r,false)
 else if(!r.travel){
  // A quest battle: the story, Wukong's finds and his power stay; the camp's enemies are back at full health.
  saveQuest(r)
  const spent=brewsUsed(r),cp={...db.checkpoint,wave:r.wave-1};delete cp.survivors;delete cp.summoned
  db.checkpoint=cp;run=null;startFight();r=run;r.healsUsed=spent
 }
 Object.assign(r,{px:home.x,py:home.y,x:home.x,y:home.y,hp:Math.ceil(stats.hp*WAKE_HEALTH),arenaFX:null,cam:null,fallen:null,message:WAKE_WORDS,notice:(r.time||0)+5})
 // Nobody is Shaken by the very first camp.
 if(r.fighter&&!pv&&!Fighter.index(r.fighter)&&!db.wins){r.hp=stats.hp;r.message='Rested. Try the first camp again'}
 else db.shaken=SHAKEN_TIME
 saveQuest(r);active=true;last=performance.now();deck();paint()
}
// Shown only when he has used some: a defeat does not give them back, so say what does.
function brewNote(r){
 if(r.ravine||!brewsUsed(r))return ''
 return '<p>Brews left: '+brewsLeft(r)+' of '+brewCap(r)+'. Keep a habit or '+(shrineRises(r)?'clear a camp to refill them. Beating a patrol gives one back.':'win a fight to refill them.')+'</p>'
}
// The Jade Lion's hall, Mount Lingtai and the Dragon Palace: no instant retry with full health, as on the rest of the first map.
// They follow the same rule as the rest of the map: half health and Shaken, at a shrine close by.
const bossShrine=r=>bossShrines(r).reduce((a,b)=>dist(b,r)<dist(a,r)?b:a)
function wakeByBoss(r,s){
 Object.assign(r,{x:s.x,y:s.y+30,notice:(r.time||0)+5});r.px=r.x;r.py=r.y
 if(onFirstMap()){r.hp=Math.ceil(stats.hp*WAKE_HEALTH);db.shaken=SHAKEN_TIME;r.message=WAKE_WORDS}
 else{r.hp=stats.hp;r.message='Rested · Go back in when you are ready'}
 saveQuest(r)
}
const bossPlace=r=>!!r.hall||r.subzone==='lingtai'||r.subzone==='palace'
function showDefeatCard(r){
 if(!r)return
 const rises=shrineRises(r),sub=rises?'Your spirit wakes at '+nearestShrine(r).name:bossPlace(r)?'Your spirit wakes at '+bossShrine(r).name:'Your spirit returns to the mountain shrine'
 // On the first map there is no instant retry: he walks back from the shrine.
 const retryLbl=(r.roam?.pack?.pvCamp||r.fighter||r.gorgeBattle)?'Retry Camp':'Retry Trial'
 const dealtLine=r.damage>0?'<p class="defeatDmg">Damage dealt: '+Math.round(r.damage)+'</p>':''
 panel.innerHTML='<div class="defeatOverlay" role="dialog" aria-label="Defeated">'+
  '<div class="defeatPlaque">'+
   '<div class="defeatBox">'+
    '<h2>Defeated</h2>'+
    '<p>'+sub+'</p>'+dealtLine+(Fighter.tooEarly(r)?'<p>'+Fighter.tooEarly(r)+'</p>':'')+brewNote(r)+
   '</div>'+
  '</div>'+
  '<div class="defeatSpacer"></div>'+
  '<div class="defeatActions">'+
   '<button type="button" class="defeatBtn primary" onclick="defeatRestAtShrine()">'+
    '<span>Rest at Shrine</span>'+
   '</button>'+
   (rises||bossPlace(r)?'':'<button type="button" class="defeatBtn secondary" onclick="defeatRetryCamp()"><span>'+retryLbl+'</span></button>')+
  '</div>'+
 '</div>'
 if(typeof ArenaMist!=='undefined')ArenaMist.playSFX('exit')
}
window.defeatRestAtShrine=function defeatRestAtShrine(){
 const r=run;if(!r){panel.innerHTML='';return}
 if(shrineRises(r))return riseAtShrine(r)
 const wasPv=r.roam?.pack?.pvCamp
 const wasGorge=r.gorgeBattle
 const wasFighter=!!(r.fighter&&!wasPv)
 const wasRoam=!!r.roam
 panel.innerHTML='';r.dying=null
 if(wasGorge){
  const parent=wasGorge.parent
  Fighter.reset(r)
  panel.innerHTML=''
  if(parent){parent.hp=stats.hp;parent.message='Rested at Bamboo Bridge Shrine';parent.notice=(parent.time||0)+3;active=true;deck();paint()}
  return
 }
 if(wasFighter){
  const f=r.fighter,w=r.land.wild,p=r.travel?{x:r.px,y:r.py}:r
  const village=w.village,fire=w.safeFire,home=dist(p,fire)<=dist(p,village)?fire:{x:village.x-160,y:village.y+58}
  Object.assign(f,{wait:0,locked:null,fighting:false})
  Object.assign(r,{wave:Fighter.target(r).first-1,hp:stats.hp,travel:{},px:home.x,py:home.y,x:home.x,y:home.y,foes:[],combat:null,hazards:[],bursts:[],arenaFX:null,cam:null})
  r.buff.fill(0)
  Fighter.prepare(r);Fighter.checkpoint(r)
  r.message='Rested at '+(home===fire?'Mountain Campfire':'Village Shrine');r.notice=(r.time||0)+3
  active=true;deck();paint();return
 }
 if(wasPv&&window.PeachValley){
  roamDone(r,false)
  const shrine=r.land.wild?.peachValley?.byId?.L5||r.land.wild?.village
  if(shrine){r.px=shrine.x;r.py=shrine.y+52;r.x=r.px;r.y=r.py}
  r.hp=stats.hp;r.arenaFX=null;r.cam=null
  r.message='Spirit restored at Whispering Spring Shrine';r.notice=(r.time||0)+3
  active=true;deck();paint();return
 }
 if(wasRoam){
  const by=bossPlace(r)&&bossShrine(r)
  roamDone(r,false)
  if(by)wakeByBoss(r,by)
  else{r.hp=stats.hp;r.message='Rested at the mountain shrine';r.notice=(r.time||0)+3}
  active=true;deck();paint();return
 }
 r.hp=stats.hp;finish(false)
}
window.defeatRetryCamp=function defeatRetryCamp(){
 const r=run;if(!r){panel.innerHTML='';startFight();return}
 const pvCamp=r.roam?.pack?.pvCamp
 const gorgeBattle=r.gorgeBattle
 const wasFighter=!!(r.fighter&&!pvCamp)
 const roamPack=r.roam?.pack
 panel.innerHTML='';r.dying=null
 if(gorgeBattle&&window.BambooGorge){
  const site=gorgeBattle.site,parent=gorgeBattle.parent
  run=parent;parent.hp=stats.hp;parent.gorgeGraceUntil=0
  if(typeof BambooGorge.fight==='function'){BambooGorge.fight(parent,site);return}
  if(typeof BambooGorge.openCamp==='function'){BambooGorge.openCamp(parent,site);return}
  active=true;deck();paint();return
 }
 if(pvCamp&&window.PeachValley){
  roamDone(r,false)
  r.hp=stats.hp;r.pvGraceUntil=0;r.brewWait=0
  PeachValley.startCampBattle(r,pvCamp)
  active=true;deck();paint();return
 }
 if(wasFighter){
  const f=r.fighter,o=Fighter.target(r)
  Object.assign(f,{wait:0,locked:null,fighting:false})
  Object.assign(r,{wave:o.first-1,hp:stats.hp,travel:{},px:o.x,py:o.y+68,x:o.x,y:o.y+68,foes:[],combat:null,hazards:[],bursts:[],brewWait:0,focus:0,charging:0,hitAnim:null})
  r.buff.fill(0)
  Fighter.prepare(r)
  engage(r,o,false);active=true;deck();paint();return
 }
 if(roamPack){
  roamDone(r,false)
  r.brewWait=0;HabitQi.refill(r)   // a new try starts with his Qi back, but used brews stay used
  r.hp=stats.hp;roamPack.gone=false;roamPack.back=0
  for(const foe of roamPack.foes)foe.hp=foe.max
  engageRoam(r,roamPack);active=true;deck();paint();return
 }
 const limited=!!r.challenge
 active=false;run=null;startFight(limited)
}
function step(dt){
 let r=run,n=stats.n
 shakenTick(r,dt);restTick(r,dt);Gear.tick(r,dt)
 if(r.dying){
  r.time=(r.time||0)+dt;r.fxTime=(r.fxTime||0)+dt
  if(r.mobFX){r.mobFX.stop=0;MobAnimator.tick(r,dt)}
  ArenaMist.tick(r,dt)
  // Whatever cleared the panel, the defeat card comes back: it is the only way on from here.
  if(r.dying.cardShown&&!panel.querySelector('.defeatOverlay'))showDefeatCard(r)
  if(!r.dying.cardShown){
   r.dying.t+=dt
   if(r.dying.t<.42){
    r.x=clampX(r.x+r.dying.dx*dt*44);r.y=clampY(r.y+r.dying.dy*dt*44)
    const da=getCampArena(r);if(da)leash(r,da,da.r*ARENA_CLAMP_RATIO)
   }
   if(r.dying.t>=r.dying.dur){
    r.dying.cardShown=true
    showDefeatCard(r)
   }
  }
  return
 }
 if(r.fighter&&!r.roam?.pack?.pvCamp){Fighter.clock(r,dt);MobAnimator.tick(r,dt)}else if(r.roam?.pack?.pvCamp){Fighter.clock(r,dt);MobAnimator.tick(r,dt)}
 if(!r.travel&&r.mobFX?.stop>0)return
 ArenaMist.tick(r,dt)
 if(typeof HabitQi!=='undefined')HabitQi.tick(r,dt)
 if(r.brewWait>0)r.brewWait=Math.max(0,r.brewWait-dt)
 if(r.dodgeTrail){r.dodgeTrail.t-=dt;if(r.dodgeTrail.t<=0)r.dodgeTrail=null}
 if(r.slashFX){r.slashFX.t-=dt;if(r.slashFX.t<=0)r.slashFX=null}
 if(r.callout){r.callout.t-=dt;if(r.callout.t<=0)r.callout=null}
 if(r.hitAnim){
  r.hitAnim.t+=dt
  if(r.hitAnim.t>.08&&r.hitAnim.t<.30){
   r.x=clampX(r.x+r.hitAnim.dx*dt*65);r.y=clampY(r.y+r.hitAnim.dy*dt*65)
   const ha=getCampArena(r);if(ha)leash(r,ha,ha.r*ARENA_CLAMP_RATIO)
  }
  if(r.hitAnim.t>=r.hitAnim.dur)r.hitAnim=null
 }
 const hitting=combatTouch?.second||combatTouch
 if(!r.travel&&hitting&&(hitting.mode==='pending'||hitting.mode==='charge')){
  const held=(performance.now()-hitting.t)/1000
  // A finger that is down before the next Heavy is ready simply starts charging when it is.
  if(held>=HEAVY_HOLD_START&&!(r.heavyWait>0)&&!r.stone&&!r.dodge&&!r.cloudTarget&&!r.animal&&r.foes.length){
   if(hitting.mode!=='charge'){hitting.mode='charge';hitting.from=Math.max(hitting.t+HEAVY_HOLD_START*1000,performance.now()-17)}
   r.chase=false;r.tapQueued=null
   r.charging=Math.min(1,Math.max(.01,(performance.now()-hitting.from)/1000/HEAVY_HOLD_FULL))
   const nearest=chooseTarget(r)||r.foes[0]
   if(nearest)r.face=nearest.x<r.x?-1:1
  }
 }
 if((r.land?.wild||r.subzone)&&!r.travel?.full)mountainTime.advance(dt)
 let x=drag?drag.x-drag.a:+keys.has('ArrowRight')-keys.has('ArrowLeft'),y=drag?drag.y-drag.b:+keys.has('ArrowDown')-keys.has('ArrowUp'),m=Math.hypot(x,y)
 if(r.vista){r.time+=dt;return}
 if(StaffMoves.tick(r,dt))return   // he is pulling the staff out of his ear
 if(r.hall&&r.travel)return hallWalk(r,dt,x,y)
 if(r.travel)return r.travel.full?undefined:explore(r,dt,x,y)
 tickArts(r,dt)
 if(!r.foes.length){
 if(HavocBoss.falling(r,dt)||r.buff[5]>0||r.buff[0]>0)return
 return fightWon(r)
 }
 if(r.pop)r.pop.life-=dt
 if(drag||keys.size)r.chase=false
 if(r.chase){let target=r.foes.reduce((a,b)=>dist(a,r)<dist(b,r)?a:b)
 x=target.x-r.x;y=target.y-r.y;m=Math.hypot(x,y);if(m<49)m=0}
 let move=!r.cloudTarget&&m>(drag?6:0),speed=r.animal?[290,175,215][r.animal.i]:r.buff[4]>0?260:n>=8?205:165
 r.bound=Math.max(0,r.bound-dt)
 if(drag)speed*=Math.min(1,m/25);if(r.fighter&&r.hazards.some(z=>z.effect==='ember'&&inHazard(r,z)))speed*=.9
 if(r.bound)speed*=.32
 speed*=Gear.pace(r)
 // Hitting slows him down, a Heavy more, and its landing holds him. Frame-rate independent smoothing preserves natural momentum.
 const busy=paceHeld(r)
 const paceTarget=r.punch?.heavy?HEAVY_LEAP:r.charging>0?HEAVY_MOVE:busy?ATTACK_MOVE:1
 r.hitPace=(r.hitPace??1)+(paceTarget-(r.hitPace??1))*(1-Math.exp(-dt*ATTACK_EASE))
 if(r.punch?.heavy&&r.punch.t>=HEAVY_HIT_AT-.03)speed=0   // his feet are on the ground: no sliding
 else if(!r.chase)speed*=r.hitPace
 if(speed<1)move=false
 if(r.tapQueued&&(r.dodge||r.punch?.heavy||r.qiCast))r.tapAt=r.time
 if(r.dodge)r.stepIn=null
 if(r.stepIn){const s=r.stepIn,k=Math.min(s.left,dt*STEP_PACE);r.x=clampX(r.x+s.x*k);r.y=clampY(r.y+s.y*k);if((s.left-=k)<=0)r.stepIn=null}
 if(r.tapQueued&&!r.chase&&r.time-(r.tapAt??r.time)>TAP_KEPT)r.tapQueued=null
 r.heavyWait=Math.max(0,(r.heavyWait||0)-dt)
 if(move&&!r.chase)r.lastDir={x:x/m,y:y/m}
 if(move)r.heading=Math.atan2(y,x)
 r.dodgeWait=Math.max(0,(r.dodgeWait||0)-dt)
 if(r.dodge){
  const v=DODGE_DISTANCE*(r.dodge.tired?TIRED_DISTANCE:1)/DODGE_TIME*Math.min(dt,DODGE_TIME-r.dodge.t)
  r.x=clampX(r.x+r.dodge.dx*v);r.y=clampY(r.y+r.dodge.dy*v)
  r.dodge.t+=dt;if(r.dodge.t>=DODGE_TIME)r.dodge=null
  move=false
 }
 if(move&&!r.stone){r.x=clampX(r.x+x/m*dt*speed);r.y=clampY(r.y+y/m*dt*speed)}
 const arena=getCampArena(r)
 const clampR=arena?arena.r*(r.roam?.pack?.room||ARENA_CLAMP_RATIO):ARENA_LOCK_R
 if(r.hall)confineDuel(r)
 else if(r.land.wild){
  const f=r.land.wild.falls
  if(cliffSolid(r.x-f.x,r.y-f.y,has(45))){r.x=r.px;r.y=r.py}
 }
 // Strict 92% arena clamp for Wukong (walking + tap-and-drag dodge targets stay crisp inside golden mist rim!)
 if(r.roam?.pack?.pvCamp&&!r.cloudTarget&&!r.stone)window.PeachValley?.resolveCombat(r,r,12)
 if(arena&&!r.cloudTarget&&!r.stone){
  leash(r,arena,clampR)
 }
 r.cool-=dt;r.inv-=dt
 if(formStage>=2&&!r.stone){
 r.time=(r.time||0)+dt;walkClock(r,dt,move,x,14)
 if(move&&x&&!r.pending&&!r.charging&&!attackHeld(r))r.face=Math.sign(x)
 r.swing=Math.max(0,(r.swing||0)-dt/(r.swingDuration||.32))
 }
 function hurt(scale,unblockable=false,lethal=false){
 if(unlimited()||(!unblockable&&(r.stone||r.inv>0))||r.dying)return
 const damage=Gear.soften(r,lethal&&!equipped(1)[2]&&!r.guard&&!r.combat.king&&n<12?Math.max(r.hp,stats.hp):Math.ceil((8+r.wave+Math.min(15,arenaWins()))*scale*damageKept()*(r.guard?.75:1)*(r.combat?.enemyDmgMult??1)*(r.combat?.playerDmgTakenMult??headband('dmgTakenMult'))*VowFocus.combat(-1)*(1-pillarBonus().armor)))
 r.hp=Math.max(0,r.hp-damage);window.FightSounds?.yelp(r);r.inv=Gear.safe(r,.62);r.hurt=.28;r.charging=0
 const src=r.foes[0],ang=src?Math.atan2(r.y-src.y,r.x-src.x):((r.face||1)>0?Math.PI:0)
 const dx=Math.cos(ang),dy=Math.sin(ang)
 if(src)r.face=src.x>=r.x?1:-1
 if(r.hp<=0&&window.StoryScenes?.struck(r))return
 if(r.hp<=0){
  combatTouch=null;drag=null;r.punch=null;r.dodge=null;r.chase=false;r.hitAnim=null
  r.stone=0;r.animal=null;r.cloudTarget=null;if(r.buff)r.buff[4]=0
  if(r.mobFX)r.mobFX.stop=0
  r.dying={t:0,dur:2.15,dx,dy,cardShown:false}
 }else{
  // Only Awakening is small enough to be pushed back by a blow.
  r.hitAnim={t:0,dur:.44,dx:formStage?0:dx,dy:formStage?0:dy}
 }
 }
 r.drum=Math.max(0,r.drum-dt);r.haze=Math.max(0,r.haze-dt)
 r.hazards=r.hazards.filter(z=>(z.life-=dt)>0)
 for(const z of r.hazards)if(!r.stone&&inHazard(r,z)){
  if(z.effect==='ember')hurt(.35)
  else r.bound=Math.max(r.bound,.35)
 }
 r.hurt=Math.max(0,r.hurt-dt)
 if(r.dying)return
 r.bursts=r.bursts.filter(p=>(p.t-=dt)>0)
 r.foes.sort((a,b)=>dist(a,r)-dist(b,r))
 if(r.cloudTarget||r.animal||r.buff[4]>0){r.pending=false;r.punch=null}
 else if(!r.stone&&formStage<2)infant(r,dt,move,x)
 else if(!r.stone){
 const range=[0,0,50,67,78][formStage]
 const near=f=>dist(f,r)<=range+(f.boss?10:0)
 landPunch(r,dt)
 const chosen=chooseTarget(r)||r.foes[0]
 if(strikeNow(r,chosen)){
 r.pending=true;r.chase=false;r.tapQueued=null
 const target=chosen;r.lockFoe=target;r.lockUntil=r.time+COMBAT_FEEL.targetStick;r.aimed=dist(target,r)<=strikeReach(target)+STEP_IN?target:null
 r.face=target.x<r.x?-1:1;r.aim=Math.atan2(target.y-r.y,Math.abs(target.x-r.x))
 const pace=GROWN_COMBO_PACE[nextHit(r)],even=(n>=1?.36:.48)/r.speed/(r.haste>0?1.5:1)
 r.swing=1;r.swingDuration=even*pace
 r.hitUntil=r.time+Math.max(.42,even*pace)
 r.paceUntil=r.time+ATTACK_HOLD
 r.cool=(r.fighter?.38/r.speed/(r.haste>0?1.5:1):even)*pace}
 if(r.pending&&r.swing<=.55){
 r.pending=false
 let hitAny=false
 const step=r.combo||0,sweep=step===2,a=Math.atan2(Math.sin(r.aim),r.face*Math.cos(r.aim))
 for(const f of r.foes){
 if(!(near(f)||f===r.aimed&&dist(f,r)<=range+(f.boss?10:0)+HIT_GRACE||sweep&&dist(f,r)<=GROWN_SWEEP)||f.hp<=0)continue
 const dot=(f.x-r.x)*r.face*Math.cos(r.aim)+(f.y-r.y)*Math.sin(r.aim)
 if(formStage!==3&&!sweep&&f!==r.aimed&&dot<0)continue
 const hurt=magicHit(f,stats.atk*r.power*strikePower()*GROWN_COMBO_POWER[step]*Gear.finish(step),true);hitAny=true
 if(hurt>0)f.directHits=(f.directHits||0)+1
 if(step===3&&hurt&&!f.boss&&!Fighter.sturdy(f))f.recoil={dx:Math.cos(a),dy:Math.sin(a),left:26,rate:26/.085}
 if(formStage===2&&!sweep)break
 }
 r.slashFX={x:r.x+Math.cos(a)*32,y:r.y+Math.sin(a)*26,a,t:.20,heavy:false,big:step>1}
 if(hitAny)window.FightSounds?.hit()
 if(hitAny)r.focus=Math.min(FOCUS_MAX,(r.focus||0)+1)
 }
 }
 HavocBoss.flight(r,dt,hurt)
 for(let f of r.foes){
 f.flash=(f.flash||0)-dt
 if(f.recoil){
  const k=Math.min(f.recoil.left,dt*f.recoil.rate)
  f.x=clampX(f.x+f.recoil.dx*k);f.y=clampY(f.y+f.recoil.dy*k)
  if(arena)leash(f,arena,clampR)
  if((f.recoil.left-=k)<=0)f.recoil=null
 }
 if(f.stunned>0){f.stunned=Math.max(0,f.stunned-dt);continue}
 if(f.hp<=0||(!Fighter.sturdy(f)&&(f.trap>0||r.buff[2]>0)))continue
 const ox=f.x,oy=f.y
 f.release=Math.max(0,(f.release||0)-dt)
 const dec=r.qiDecoy&&!r.qiDecoy.shatter?r.qiDecoy:null
 if(dec){
  const rx=r.x,ry=r.y
  r.x=dec.x;r.y=dec.y
  const decoyHurt=()=>{dec.hp=Math.max(0,dec.hp-1);HabitQi.gain(r,0)}
  foeTick(f,r,dt,()=>f.unit?Fighter.tick(f,r,dt,decoyHurt):monsterTick(f,r,dt,decoyHurt))
  r.x=rx;r.y=ry
 }else{
  const act=hurt=>foeTick(f,r,dt,()=>f.unit?Fighter.tick(f,r,dt,hurt):monsterTick(f,r,dt,hurt)),copy=HairClones.target(f,r)
  if(copy)HairClones.decoy(f,r,copy,act);else act(hurt)
 }
 if(r.roam?.pack?.pvCamp&&!f.dash)window.PeachValley?.resolveCombat(r,f,12)
 if(arena)leash(f,arena,clampR);if(r.hall)confineDuel(r)
 stride(f,f.x-ox,f.y-oy,dt)
 }
 const beaten=r.foes.find(f=>f.hp<=0&&(f.hv||f.gv))
 if(beaten)HavocBoss.fall(beaten,r)
 r.foes=r.foes.filter(f=>f.hp>0)
 if(r.fallen&&r.foes.length)HavocBoss.falling(r,dt)
 if(!r.fighter&&!r.roam&&r.land.route&&r.wave===5&&!has(115)&&r.foes.length<=1){
  const c5=r.land.nodes[4],hp5=Math.ceil((40+8*arenaWins())*(1+.18*4+.016*16)*.75)
  for(const [j,[dx,dy]] of [[-95,-55],[95,-55]].entries()){
   r.foes.push(reinforcement(r,{region:0,slot:1+j,featured:false,kind:0,role:j?'kick':'punch',seed:spareImpSeed(r.foes),called:true,homeX:c5.x+dx,homeY:c5.y+dy,x:c5.x+dx*1.4,y:c5.y+dy*1.4,boss:false,t:.7+j*.3,cycle:0},hp5))
  }
  markStory(r,115)
  r.message='Ambush reinforcements leap from the trees!';r.notice=r.time+2.6
 }
 if(!r.fighter&&!r.roam&&r.land.route&&r.wave===10){
  const king=r.foes.find(f=>f.featured&&f.boss)
  if(king&&!king.phase2&&king.hp<=king.max/2){
   king.phase2=true
   if(r.foes.length<5){
    const hpG=Math.ceil((king.baseMax??king.max)*.18)
    r.foes.push(reinforcement(r,{region:0,slot:1,featured:false,kind:0,role:'punch',seed:spareImpSeed(r.foes),called:true,homeX:king.x+65,homeY:king.y+35,x:king.x+85,y:king.y+35,boss:false,t:.9,cycle:0},hpG))
   }
   r.message='Demon King of Havoc · Phase 2!';r.notice=r.time+2.8
  }
 }
 if(r.hp<=0&&!r.dying){if(window.StoryScenes?.struck(r))return;r.stone=0;r.animal=null;r.cloudTarget=null;if(r.buff)r.buff[4]=0;if(r.mobFX)r.mobFX.stop=0;r.dying={t:0,dur:2.15,dx:-(r.face||1),dy:0,cardShown:false};return}
 if(!r.foes.length&&!r.fallen&&!r.buff[0]&&!r.buff[5]&&!r.dying)fightWon(r)
}
function circle(x,y,r,color,outline=false){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=c.strokeStyle=color;outline?c.stroke():c.fill()}
const courts=SeaMemory.image(),arms=SeaMemory.image()
courts.src='art/courts.webp'
arms.src='art/arms.webp'
// The painted map he is on inside the first map: Mount Lingtai (lingtai.js) or the Dragon Palace (dragon-sea.js).
const zoneMap=r=>r.subzone==='palace'?DragonSea:r.subzone==='underworld'?Underworld:lingtai
function locationName(){return run?.subzone?(run.subzone==='palace'?DragonSea.NAME:run.subzone==='underworld'?Underworld.NAME:LingtaiInterlude.MAP_LAYOUT.name):chapter()[0]}
function scenery(){
 const winter=arenaWins()%2
 if(courts.naturalWidth)c.drawImage(courts,winter?819:0,0,815,962,0,0,400,470)
 battlefield()
 const t=run?.fxTime||0
 c.save()
 for(let i=0;i<(winter?44:12);i++){
 let x=(i*131+Math.sin(t+i)*9+t*8)%400,y=(i*81+t*(13+i%18))%470
 if(winter)circle(x,y,.6+i%3*.45,'#ffffff99')
 else{c.save();c.translate(x,y);c.rotate(i+t);c.fillStyle='#ecd77b99';c.beginPath();c.ellipse(0,0,3,1,0,0,7);c.fill();c.restore()}
 }
 c.restore()
}
courts.onload=()=>paint()
// Logical Camp Arena Anchor (aligned directly to each camp's dirt clearing!)
function getCampArena(r){
 if(!r)return null
 if(r.gorgeBattle?.site){
  const o=r.gorgeBattle.site
  return {x:o.x,y:o.y+(o.i===8?40:0),r:Math.max(ARENA_MIN_R,o.i===8?356:(o.r||295)),wide:o.i===8}
 }
 if(r.roam){
  return {x:r.roam.x,y:r.roam.y,r:Math.max(ARENA_MIN_R,r.roam.r||ARENA_LOCK_R),wide:!!r.roam.wide,square:!!r.roam.square,flat:r.hall&&HALL_ARENA.flat}
 }
 if(r.fighter){
  const o=goal(r)
  if(o)return {x:o.x,y:o.y-4,r:o.id===3?356:316,wide:o.id===3}
 }
 const n=r.land?.nodes?.[Math.max(0,(r.wave||1)-1)]
 return n?{x:n.x,y:n.y,r:r.wave===10&&n===window.SnowCamp?.at?SnowCamp.ARENA:278,wide:false}:null
}

// Swirling Mountain Mist Barrier + Spacious Combat Camera Framing + Qi Veil Ignition & Dissolve VFX + Video SFX
const ArenaMist=(()=>{
 const FADE_IN=.42,FADE_OUT=.65
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const quietMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.anim==='off'
 let clouds=null,innerCloud=null,leadX=0,leadY=0
 const veilRings=[]
 // Painted rings (tools/cut-arena-rings.py). The fits are ring image half-width / arena radius.
 const MIST_FIT=1.45,QI_FIT=1.24
 const ringArt=['arena-mist-ring','arena-qi-ring'].map(n=>{const i=new Image();i.src='art/'+n+'.webp';return i})
 const painted=i=>i.complete&&i.naturalWidth>0

 // Low-latency WebAudio SFX extracted from Hayden's veil transition videos (iOS Safari unlock + HTMLAudio fallback)
 const VEIL_LOUD=.12                     // the mist closing and opening around a fight (it was .75, far louder than everything else)
 const sfxSrc={enter:'art/sfx/veil-enter.m4a',exit:'art/sfx/veil-exit.m4a'}
 const sfxBuf={}   // never an <audio> element: the iPhone shows one longer than a second as a media player
 let actx=null,sfxLoading=false,activeSrc=null

 function initAudio(){
  if(!actx){
   const AC=window.AudioContext||window.webkitAudioContext
   if(AC)try{actx=new AC()}catch{}
  }
  if(actx&&actx.state==='suspended')actx.resume().catch(()=>{})
  if(!sfxLoading){
   sfxLoading=true
   for(const [k,url] of Object.entries(sfxSrc)){
    fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(ab=>{
     if(ab&&actx)actx.decodeAudioData(ab.slice(0),buf=>{sfxBuf[k]=buf},()=>{})
    }).catch(()=>{})
   }
  }
 }
 // Unlock audio on first user touch/click/key (required by iOS Safari)
 ;['pointerdown','touchstart','keydown'].forEach(ev=>window.addEventListener(ev,initAudio,{passive:true,once:true}))

 function playSFX(kind){
  try{
   initAudio()
   if(activeSrc){try{activeSrc.stop()}catch{} activeSrc=null}
   const buf=sfxBuf[kind]
   if(actx&&buf){
    if(actx.state==='suspended')actx.resume().catch(()=>{})
    const src=actx.createBufferSource(),gain=actx.createGain()
    src.buffer=buf
    const now=actx.currentTime,dur=buf.duration||2.4
    gain.gain.setValueAtTime(0.001,now)
    gain.gain.linearRampToValueAtTime(VEIL_LOUD,now+0.03)
    gain.gain.setValueAtTime(VEIL_LOUD,Math.max(now+0.04,now+dur-0.25))
    gain.gain.linearRampToValueAtTime(0.001,now+dur)
    src.connect(gain);gain.connect(actx.destination)
    src.start(now);activeSrc=src
    return true
   }
  }catch{}
  return false
 }

 // Combat-end golden Qi dissolve wave (sweeps outward pushing the storm veil away)
 function spawnVeilDissolveRing(x,y,maxRadius){
  const sparks=Array.from({length:18},(_,i)=>({
   a:(i/18)*Math.PI*2+((i*17)%11)*.04,
   lift:18+((i*23)%26),
   sz:1.8+((i*7)%4)*.65
  }))
  veilRings.push({
   kind:'dissolve',x,y,
   radius:maxRadius*.25,
   maxRadius:maxRadius*1.15,
   alpha:1,duration:.65,elapsed:0,sparks
  })
 }

 // Combat-start golden Qi ignition flame-ring (flares along arena perimeter as storm clouds roll in)
 function spawnVeilIgniteRing(x,y,maxRadius){
  const sparks=Array.from({length:20},(_,i)=>({
   a:(i/20)*Math.PI*2+((i*13)%9)*.05,
   lift:24+((i*19)%32),
   sz:2.0+((i*11)%4)*.6
  }))
  veilRings.push({
   kind:'ignite',x,y,
   radius:maxRadius*.98,
   maxRadius:maxRadius*1.02,
   alpha:1,duration:.82,elapsed:0,sparks
  })
 }

 // Pre-render 2 lush volumetric mountain-storm cloud ring canvases ONCE (60 FPS on iPhone!)
 // Organic scalloped storm banks curl around the clearing with zero hard compass-circle cut!
 function makeCloudRing(seed,outerLayer){
  const S=512,H=S/2,R0=112 // R0 maps to 1.0 * arenaR; canvas spans up to 2.28 * arenaR
  const cv=SeaMemory.canvas();cv.width=S;cv.height=S
  const g=cv.getContext('2d')
  let st=seed>>>0
  const rand=()=>((st=Math.imul(1664525,st)+1013904223>>>0)/4294967296)

  function puff(x,y,r,col,a){
   const gr=g.createRadialGradient(x,y,r*.05,x,y,r)
   gr.addColorStop(0,col+a.toFixed(3)+')')
   gr.addColorStop(.45,col+(a*.68).toFixed(3)+')')
   gr.addColorStop(.78,col+(a*.22).toFixed(3)+')')
   gr.addColorStop(1,col+'0)')
   g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }

  // Volumetric storm-cloud cumulus bank: deep brooding thunderhead shadow + slate-jade body + silver-mist crest
  function stormBank(cx,cy,rot,len,thick,dir,isInner){
   g.save();g.translate(cx,cy);g.rotate(rot)
   const steps=10
   for(let k=0;k<steps;k++){
    const u=k/(steps-1),arch=Math.sin(u*Math.PI)
    const x=(u-.5)*len
    const y=Math.sin(u*Math.PI*1.3)*thick*.32*dir
    const rad=thick*(.42+.78*arch)
    // Heavy storm thunderhead shadow
    puff(x-2,y+rad*.24,rad*1.18,'rgba(6,17,22,',isInner?.42:.56)
    // Mid brooding slate-jade storm body
    puff(x,y,rad,'rgba(24,54,60,',isInner?.46:.54)
    // Misty silver-jade lit cloud crest
    puff(x+rad*.08,y-rad*.28,rad*.68,'rgba(76,120,122,',isInner?.32:.28)
    // Subtle warm golden spirit-light underglow kissing the inner edge of storm clouds
    if(isInner&&arch>.45){
     puff(x,y+rad*.34,rad*.58,'rgba(255,204,104,',.16*arch)
    }
   }
   // Soft wind-blown vapor tail curling smoothly into the storm
   const tipX=len*.5,tipY=Math.sin(Math.PI*1.3)*thick*.32*dir
   for(let j=0;j<6;j++){
    const p=j/5,a=p*Math.PI*1.15*dir
    const sr=thick*(.40*(1-p*.65))
    const rx=tipX+Math.cos(a)*thick*.38*(1-p*.4)
    const ry=tipY+Math.sin(a)*thick*.38*(1-p*.4)
    puff(rx,ry,sr*1.15,'rgba(16,40,46,',.34*(1-p*.35))
    puff(rx,ry-sr*.18,sr*.72,'rgba(94,142,140,',.24*(1-p*.4))
   }
   g.restore()
  }

  // 1. Deep outer storm foundation clouds (dense, overlapping, irregular edge)
  const baseCount=outerLayer?72:54
  for(let i=0;i<baseCount;i++){
   const ang=(i/baseCount)*Math.PI*2+(rand()-.5)*.26
   const rad=R0*(outerLayer?1.10+rand()*.98:1.02+rand()*.66)
   const pr=outerLayer?38+rand()*54:26+rand()*40
   const x=H+Math.cos(ang)*rad,y=H+Math.sin(ang)*rad
   const tone=rand()
   const col=tone<.38?'rgba(8,22,27,':tone<.74?'rgba(20,48,54,':'rgba(40,78,84,'
   puff(x,y,pr,col,outerLayer?.58+rand()*.28:.44+rand()*.24)
  }

  // 2. Scalloped billowing storm-cloud banks rolling organically inward & outward around the perimeter!
  const bankCount=outerLayer?20:18
  for(let i=0;i<bankCount;i++){
   const ang=(i/bankCount)*Math.PI*2+(rand()-.5)*.22
   // Vary radial reach organically so storm clouds billow unevenly around the clearing (not a compass circle!)
   const wave=Math.sin(i*2.3+seed)*.07+(rand()-.5)*.08
   const rad=R0*(outerLayer?1.24+rand()*.56+wave:1.09+rand()*.24+wave)
   const dir=(i%2?1:-1)
   const len=outerLayer?72+rand()*44:54+rand()*34
   const thick=outerLayer?28+rand()*18:20+rand()*13
   stormBank(H+Math.cos(ang)*rad,H+Math.sin(ang)*rad,ang+Math.PI/2+(rand()-.5)*.30,len,thick,dir,!outerLayer)
  }

  // 3. Soft inner-rim rolling cloud puffs (breaks up any circular silhouette into natural fluffy cloud lobes!)
  if(!outerLayer){
   for(let i=0;i<26;i++){
    const ang=(i/26)*Math.PI*2+(rand()-.5)*.18
    const rad=R0*(1.04+.11*Math.sin(i*1.9)+(rand()-.5)*.08)
    const pr=22+rand()*18
    const x=H+Math.cos(ang)*rad,y=H+Math.sin(ang)*rad
    puff(x,y,pr*1.08,'rgba(12,30,36,',.48)
    puff(x,y-pr*.18,pr*.74,'rgba(44,84,88,',.32)
    puff(x-Math.cos(ang)*pr*.26,y-Math.sin(ang)*pr*.26,pr*.52,'rgba(255,212,118,',.16)
   }
  }

  // 4. Gentle center clear-zone safeguard (0%–84% strictly 100% clear; soft wide feather so cloud puffs stay fluffy!)
  g.globalCompositeOperation='destination-out'
  const hole=g.createRadialGradient(H,H,R0*.80,H,H,R0*.95)
  hole.addColorStop(0,'rgba(0,0,0,1)');hole.addColorStop(.52,'rgba(0,0,0,.88)');hole.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=hole;g.beginPath();g.arc(H,H,R0*.97,0,Math.PI*2);g.fill()
  g.globalCompositeOperation='source-over'
  return cv
 }

 function ensureClouds(){
  if(!clouds)clouds=makeCloudRing(4109,true)
  return clouds
 }

 function targetCam(r){
  const h=gameHUD.height,w=gameHUD.width,baseCy=gameHUD.center()
  const arena=!r.travel&&getCampArena(r)
  if(!arena){
   const canLead=!quietMotion()&&r.land?.wild&&!r.travel?.full&&!r.vista&&!r.hall&&!r.den&&!r.mini
   const lx=canLead?leadX:0,ly=canLead?leadY:0
   return {x:clamp(r.px+lx,0,edge),y:clamp(r.py+ly,0,edge),zoom:1,cy:baseCy,active:false}
  }
  const landscape=innerWidth>innerHeight
  // Safe vertical framing: reserve the actual occupied bottom-centred arch strip in both portrait and landscape
  const topSafe=gameHUD.live?(landscape?56:96):(landscape?28:52)
  const fieldH=Math.max(1,($('field')?.getBoundingClientRect?.().height)||innerHeight||1)
  const safeBottom=parseFloat(getComputedStyle($('hud'))?.bottom)||0
  const archCssH=gameHUD.live?(landscape?80:84)+safeBottom+10:(landscape?10:70)
  const archWorldH=gameHUD.live?Math.round(archCssH*h/fieldH):archCssH
  const botSafe=landscape
   ?Math.max(topSafe+130,h-archWorldH)
   :Math.max(topSafe+220,h-archWorldH)
  const availH=botSafe-topSafe
  const safeCy=(topSafe+botSafe)*.5
  const zW=(w*(landscape?.86:.90))/(2*arena.r)
  const zH=(availH*(landscape?.96:.90))/(2*arena.r)
  const minZ=landscape?(arena.wide?.82:.80):(arena.wide?.64:.62)
  const maxZ=landscape?.98:.94
  const far=clamp(Math.min(zW,zH),minZ,maxZ)
  // Everybody still in the fight, held inside the ring (a beaten pack runs out of it)
  const crowd=r.foes.filter(f=>f.hp>0);if(r.fallen?.x)crowd.push(r.fallen)
  if(!crowd.length&&r.cam?.goal)return {...r.cam.goal,cy:safeCy}   // the last one is down: hold the picture
  const side=landscape?1:0,boss=crowd.some(f=>f.boss),room=boss?1.5:1
  let L=r.x,R=r.x,T=r.y,B=r.y
  for(const f of crowd){
   const d=Math.hypot(f.x-arena.x,f.y-arena.y),q=d>arena.r?arena.r/d:1,x=arena.x+(f.x-arena.x)*q,y=arena.y+(f.y-arena.y)*q
   L=Math.min(L,x);R=Math.max(R,x);T=Math.min(T,y);B=Math.max(B,y)
  }
  L-=FIGHT_ROOM[0]*room;R+=FIGHT_ROOM[0]*room;T-=FIGHT_ROOM[1]*room;B+=FIGHT_ROOM[2]*room
  const seenW=w*(landscape?.84:.96),fit=Math.min(seenW/(R-L),availH/(B-T))
  const zoom=clamp(fit,far,Math.max(far,(boss?FIGHT_ZOOM_BOSS:FIGHT_ZOOM)[side]))
  // Centred arch is symmetric: frame the group cleanly with gentle damped directional lead
  const halfW=seenW/2/zoom,halfH=availH/2/zoom
  const clx=quietMotion()?0:leadX,cly=quietMotion()?0:leadY
  const cx=(L+R)/2+clx,cy=(T+B)/2+cly
  const x=clamp(cx,r.x+FIGHT_ROOM[0]-halfW,r.x-FIGHT_ROOM[0]+halfW),y=clamp(cy,r.y+FIGHT_ROOM[2]-halfH,r.y-FIGHT_ROOM[1]+halfH)
  return {x,y,zoom,cy:safeCy,active:true}
 }

 function enter(r){
  const arena=getCampArena(r)
  if(!arena)return
  r.arenaFX={x:arena.x,y:arena.y,r:arena.r,wide:arena.wide,square:arena.square,state:'in',t:0,alpha:0,expand:1.14}
  if(!arena.square)spawnVeilIgniteRing(arena.x,arena.y,arena.r)
  playSFX('enter')
  if(!r.cam)r.cam={x:r.px,y:r.py,zoom:1,cy:gameHUD.center()}
 }

 function leave(r){
  if(!r?.arenaFX)return
  if(r.arenaFX.state==='out')return
  r.arenaFX.state='out';r.arenaFX.t=0;r.arenaFX.fromAlpha=r.arenaFX.alpha??1
  if(!r.arenaFX.square)spawnVeilDissolveRing(r.arenaFX.x,r.arenaFX.y,r.arenaFX.r)
  playSFX('exit')
 }

 function snap(r){
  veilRings.length=0
  const arena=getCampArena(r)
  if(arena){
   r.arenaFX={x:arena.x,y:arena.y,r:arena.r,wide:arena.wide,state:'in',t:FADE_IN,alpha:1,expand:1}
  }
  const tg=targetCam(r)
  r.cam={x:tg.x,y:tg.y,zoom:tg.zoom,cy:tg.cy}
 }

 function demoIgnite(r){
  const arena=getCampArena(r)
  if(!arena)return
  veilRings.length=0
  spawnVeilIgniteRing(arena.x,arena.y,arena.r)
  veilRings[0].elapsed=.24
 }

 function demoDissolve(r){
  const arena=getCampArena(r)
  if(!arena)return
  veilRings.length=0
  r.travel={};r.foes=[];r.fallen=null
  r.arenaFX={x:arena.x,y:arena.y,r:arena.r,wide:arena.wide,state:'out',t:.22,fromAlpha:1,alpha:.62,expand:1.14}
  spawnVeilDissolveRing(arena.x,arena.y,arena.r)
  veilRings[0].elapsed=.22
 }

 function tick(r,dt){
  if(!r)return
  // Advance active Qi ignition & dissolve rings
  for(let i=veilRings.length-1;i>=0;i--){
   const ring=veilRings[i]
   ring.elapsed+=dt
   const t=Math.min(ring.elapsed/ring.duration,1)
   const ease=1-Math.pow(1-t,3)
   if(ring.kind==='dissolve'){
    ring.radius=ring.maxRadius*(.25+.75*ease)
    ring.alpha=1-t
   }else{
    ring.radius=ring.maxRadius*(.94+.06*ease)
    ring.alpha=QI_FLASH*(t<.22?t/.22:Math.max(0,1-(t-.22)/.78))
   }
   if(t>=1)veilRings.splice(i,1)
  }
  // Keep arenaFX synced if combat started without explicit enter
  if(!r.travel){
   const arena=getCampArena(r)
   if(arena&&(!r.arenaFX||r.arenaFX.state==='out'))enter(r)
   else if(arena&&r.arenaFX){r.arenaFX.x=arena.x;r.arenaFX.y=arena.y;r.arenaFX.r=arena.r;r.arenaFX.wide=arena.wide}
  }
  // Advance fade-in (0.42s) or expand/fade-out (0.65s synced with Qi dissolve ring)
  const fx=r.arenaFX
  if(fx){
   fx.t+=dt
   if(fx.state==='in'){
    const p=clamp(fx.t/FADE_IN,0,1),e=1-Math.pow(1-p,3)
    fx.alpha=e;fx.expand=1.14-.14*e
   }else{
    const p=clamp(fx.t/FADE_OUT,0,1),e=1-Math.pow(1-p,3)
    fx.alpha=(fx.fromAlpha??1)*(1-e)
    fx.expand=1+.58*e
    if(p>=1)r.arenaFX=null
   }
  }
  // Update damped directional look-ahead (respects Reduce Motion & avoids rapid reversal whipping)
  let wantLX=0,wantLY=0
  if(!quietMotion()){
   if(r.travel){
    if(r.walk>0&&Number.isFinite(r.heading)&&r.land?.wild&&!r.travel.full&&!r.vista&&!r.hall&&!r.den&&!r.mini){
     wantLX=Math.cos(r.heading)*CAM_LEAD_EXPLORE;wantLY=Math.sin(r.heading)*CAM_LEAD_EXPLORE
    }
   }else{
    const st=typeof steerVector==='function'?steerVector():null
    if(st){wantLX=st.x*CAM_LEAD_COMBAT;wantLY=st.y*CAM_LEAD_COMBAT}
    else{wantLX=(r.face||1)*CAM_LEAD_COMBAT*.42;wantLY=0}
   }
  }
  const lk=1-Math.exp(-dt*CAM_LEAD_RATE)
  leadX+=(wantLX-leadX)*lk;leadY+=(wantLY-leadY)*lk
  if(Math.abs(leadX)<.15&&!wantLX)leadX=0
  if(Math.abs(leadY)<.15&&!wantLY)leadY=0
  // Smoothly lerp camera toward combat arena center + auto-zoom (or exploration lead / return to Wukong)
  const tg=targetCam(r)
  const hasLead=Math.hypot(leadX,leadY)>.4
  if(!r.cam){
   if(tg.active||r.arenaFX||hasLead)r.cam={x:r.px,y:r.py,zoom:1,cy:gameHUD.center()}
   else return
  }
  if(tg.active)r.cam.goal={x:tg.x,y:tg.y,zoom:tg.zoom,active:true}
  const quiet=quietMotion()
  const panRate=tg.active?(quiet?FIGHT_PAN*.8:FIGHT_PAN):6.0
  const k=1-Math.exp(-dt*panRate)
  const dx=tg.x-r.cam.x,dy=tg.y-r.cam.y,err=Math.hypot(dx,dy)
  // Soft dead-zone during combat prevents micro-jitters when Wukong shifts footing or throws basic strikes
  if(!tg.active||err>CAM_DEADZONE){
   const scale=tg.active&&err>0?Math.max(0,(err-CAM_DEADZONE*.55)/err):1
   r.cam.x+=dx*scale*k
   r.cam.y+=dy*scale*k
  }
  // Avoid zooming in on every basic staff strike; always allow smooth zoom-out when threats spread apart
  const basicBusy=tg.active&&!r.punch?.heavy&&(attackHeld(r)||!!r.punch)
  if(!(basicBusy&&tg.zoom>r.cam.zoom)){
   const zIn=quiet?FIGHT_IN*.65:FIGHT_IN
   const kz=tg.active?1-Math.exp(-dt*(tg.zoom>r.cam.zoom?zIn:FIGHT_OUT)):k
   r.cam.zoom+=(tg.zoom-r.cam.zoom)*kz
  }
  r.cam.cy+=(tg.cy-r.cam.cy)*k
  if(!tg.active&&!hasLead&&!r.arenaFX&&!veilRings.length&&Math.abs(r.cam.zoom-1)<.003&&Math.hypot(r.cam.x-tg.x,r.cam.y-tg.y)<1&&Math.abs(r.cam.cy-tg.cy)<.5){
   r.cam=null
  }
 }

 function applyCam(ctx,r){
  const cam=r?.cam
  if(!cam)return false
  const baseCy=gameHUD.center()
  ctx.save()
  ctx.translate(200,cam.cy)
  ctx.scale(cam.zoom,cam.zoom)
  ctx.translate(-200+(r.px-cam.x),-baseCy+(r.py-cam.y))
  return true
 }

 function worldToScreen(r,wx,wy){
  const cam=r?.cam
  if(!cam)return {x:wx-r.px+200,y:wy-r.py+gameHUD.center(),zoom:1}
  return {x:200+(wx-cam.x)*cam.zoom,y:cam.cy+(wy-cam.y)*cam.zoom,zoom:cam.zoom}
 }

 function drawVeilRings(ctx,r){
  if(!veilRings.length)return
  for(const ring of veilRings){
   const t=clamp(ring.elapsed/ring.duration,0,1)
   const pt=worldToScreen(r,ring.x,ring.y)
   const sx=pt.x,sy=pt.y,sr=ring.radius*pt.zoom
   if(sr<=1||ring.alpha<=.005)continue
   ctx.save()
   ctx.globalCompositeOperation='lighter'
   if(ring.kind==='dissolve'){
    // Outer soft golden halo (matches Hayden's exact Qi dissolve ring spec)
    ctx.strokeStyle=`rgba(255, 210, 95, ${(ring.alpha*.35).toFixed(3)})`
    ctx.lineWidth=Math.max(2,14*(1-t*.6))
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.stroke()

    // Secondary swirling golden Qi ribbon slightly inside the leading wave
    ctx.strokeStyle=`rgba(255, 224, 128, ${(ring.alpha*.26).toFixed(3)})`
    ctx.lineWidth=Math.max(1.5,7*(1-t*.55))
    ctx.beginPath();ctx.arc(sx,sy,sr*.93,t*2.4,t*2.4+Math.PI*1.35);ctx.stroke()

    // Crisp inner Qi rim
    ctx.strokeStyle=`rgba(255, 244, 190, ${(ring.alpha*.90).toFixed(3)})`
    ctx.lineWidth=Math.max(1,3.5*(1-t*.5))
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.stroke()

    // Rising golden Qi spark motes riding the dissolve shockwave
    for(const sp of ring.sparks){
     const a=sp.a+t*.45
     const px=sx+Math.cos(a)*sr,py=sy+Math.sin(a)*sr-sp.lift*t
     ctx.fillStyle=`rgba(255, 242, 178, ${(ring.alpha*.88).toFixed(3)})`
     ctx.beginPath();ctx.arc(px,py,sp.sz*(1-t*.45),0,Math.PI*2);ctx.fill()
    }
   }else{
    // Combat-start Qi ignition flame-ring along perimeter (matches Video 1 ignition!)
    ctx.strokeStyle=`rgba(255, 196, 72, ${(ring.alpha*.42).toFixed(3)})`
    ctx.lineWidth=Math.max(3,18*(1-t*.5))
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.stroke()

    ctx.strokeStyle=`rgba(255, 246, 196, ${(ring.alpha*.88).toFixed(3)})`
    ctx.lineWidth=Math.max(1.5,4*(1-t*.45))
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.stroke()

    // Soft luminous golden-amber spirit-flame blooms & rising ember sparks around the ignited boundary
    for(const sp of ring.sparks){
     const a=sp.a+t*.32
     const fx0=sx+Math.cos(a)*sr,fy0=sy+Math.sin(a)*sr
     const bloomR=16+sp.sz*5
     const fg=ctx.createRadialGradient(fx0,fy0-6*ring.alpha,0,fx0,fy0-6*ring.alpha,bloomR)
     fg.addColorStop(0,`rgba(255, 246, 196, ${(ring.alpha*.62).toFixed(3)})`)
     fg.addColorStop(.45,`rgba(255, 194, 72, ${(ring.alpha*.32).toFixed(3)})`)
     fg.addColorStop(1,'rgba(255, 148, 32, 0)')
     ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx0,fy0-6*ring.alpha,bloomR,0,Math.PI*2);ctx.fill()
     ctx.fillStyle=`rgba(255, 248, 204, ${(ring.alpha*.92).toFixed(3)})`
     ctx.beginPath();ctx.arc(fx0+Math.sin(a*7+t*8)*5,fy0-sp.lift*t*1.3,sp.sz*.85,0,Math.PI*2);ctx.fill()
    }
   }
   ctx.restore()
  }
 }

 // Speed: the soft storm (shroud, cloud bank, plumes, streaks, mist ring) was three quarters of the work
 // of drawing a fight. It has no fine detail, so it is painted small, on its own canvas,
 // refreshed every STORM_EVERY frames and moved with the camera in between.
 const STORM_RES=1,STORM_DT=.05,P=36   // P: spare border, in game units, for camera moves
 let stormCv=null,shot=null
 function storm(out,sx,sy,sr,t){
  const left=-gameHUD.wing,W=gameHUD.width,H=gameHUD.height
  const w=Math.ceil((W+2*P)*STORM_RES),h=Math.ceil((H+2*P)*STORM_RES)
  if(!stormCv)stormCv=SeaMemory.canvas()
  const old=!shot||stormCv.width!==w||stormCv.height!==h||Math.abs(t-shot.t)>=STORM_DT||
   Math.abs(sx-shot.sx)>P-6||Math.abs(sy-shot.sy)>P-6||Math.abs(sr/shot.sr-1)>.03
  if(old){
   if(stormCv.width!==w||stormCv.height!==h){stormCv.width=w;stormCv.height=h}
   const ctx=stormCv.getContext('2d'),cA=ensureClouds()
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h)
   ctx.setTransform(STORM_RES,0,0,STORM_RES,(P-left)*STORM_RES,P*STORM_RES)
   const maxCorner=Math.max(
    Math.hypot(sx-left,sy),Math.hypot(sx-(left+W),sy),
    Math.hypot(sx-left,sy-H),Math.hypot(sx-(left+W),sy-H)
   )+P*1.5+8
   // 1. Softly-feathered brooding mountain storm shroud (0%–84% strictly transparent, 100% opaque storm beyond 107%)
   const wallR=Math.max(sr*1.18,maxCorner)
   const wall=ctx.createRadialGradient(sx,sy,0,sx,sy,wallR)
   const s84=clamp((sr*.84)/wallR,0,.95)
   const s92=clamp((sr*.92)/wallR,s84+.002,.965)
   const s99=clamp((sr*.99)/wallR,s92+.002,.98)
   const s107=clamp((sr*1.07)/wallR,s99+.002,.994)
   wall.addColorStop(0,'rgba(8,21,26,0)')
   wall.addColorStop(s84,'rgba(8,21,26,0)')
   wall.addColorStop(s92,'rgba(14,34,40,0.20)')
   wall.addColorStop(s99,'rgba(12,30,36,0.72)')
   wall.addColorStop(s107,'rgba(9,24,30,0.99)')
   wall.addColorStop(1,'rgba(5,14,19,1)')
   ctx.fillStyle=wall
   ctx.fillRect(left-P,-P,W+2*P,H+2*P)

   // 2. Outer brooding mountain thunderhead bank (drifts clockwise, shrouding the outer world)
   const scaleA=(sr/112)*(1+.018*Math.sin(t*.62))
   ctx.save();ctx.translate(sx,sy);ctx.rotate(t*.048)
   ctx.drawImage(cA,-256*scaleA,-256*scaleA,512*scaleA,512*scaleA)
   ctx.restore()
   // 5. Rolling outer storm plumes + subtle wind-swept mist wisps & distant storm sheen (strictly outside clear zone)
   ctx.save()
   ctx.beginPath();ctx.rect(left-P,-P,W+2*P,H+2*P);ctx.arc(sx,sy,sr*.91,0,Math.PI*2,true);ctx.clip('evenodd')
   for(let i=0;i<(painted(ringArt[0])?4:7);i++){   // fewer plumes under the painted mist, for speed
    const ang=i*(painted(ringArt[0])?1.571:.898)+t*(i%2?.06:-.05)
    const distR=sr*(1.22+.26*Math.sin(t*.42+i*1.9))
    const mx=sx+Math.cos(ang)*distR,my=sy+Math.sin(ang)*distR
    const mr=sr*(.46+.14*(i%3))
    const mg=ctx.createRadialGradient(mx,my,0,mx,my,mr)
    mg.addColorStop(0,'rgba(56,98,104,0.38)');mg.addColorStop(.58,'rgba(22,50,58,0.22)');mg.addColorStop(1,'rgba(10,26,32,0)')
    ctx.fillStyle=mg;ctx.beginPath();ctx.arc(mx,my,mr,0,Math.PI*2);ctx.fill()
   }
   // Subtle wind-driven diagonal mist streaks drifting across the surrounding storm
   ctx.strokeStyle='rgba(156,204,206,0.12)';ctx.lineWidth=1.3;ctx.lineCap='round'
   for(let j=0;j<14;j++){
    const q=(t*.42+j*.17)%1
    const rx=left+((j*97+t*44)%(W+120))-60
    const ry=(q*(H+140))-70
    ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx-16,ry+32);ctx.stroke()
   }
   ctx.restore()
   if(painted(ringArt[0])){
    const m=sr*MIST_FIT
    ctx.save();ctx.translate(sx,sy);ctx.rotate(-t*.02);ctx.drawImage(ringArt[0],-m,-m,m*2,m*2);ctx.restore()
   }
   shot={sx,sy,sr,t}
  }
  const grow=sr/shot.sr   // the camera moves in and out all the time: stretch the last picture until the next one is painted
  out.save();out.translate(sx,sy);out.scale(grow,grow);out.drawImage(stormCv,left-P-shot.sx,-P-shot.sy,w/STORM_RES,h/STORM_RES);out.restore()
 }

 function draw(ctx,r){
  const fx=r?.arenaFX
  if(!fx||fx.square||fx.alpha<=.005){
   drawVeilRings(ctx,r)
   return
  }
  const pt=worldToScreen(r,fx.x,fx.y)
  const sx=pt.x,sy=pt.y,sr=fx.r*fx.expand*pt.zoom
  const t=r.fxTime||r.time||0
  ctx.save()
  ctx.globalAlpha=fx.alpha

  storm(ctx,sx,sy,sr,t)

  // Painted mist and Qi rings go on after the storm plumes. The drawn glow and clouds are the backup.
  const [mistArt,qiArt]=ringArt,mistOn=painted(mistArt),qiOn=painted(qiArt)
  if(!qiOn){
   // 3. Soft diffused amber-gold chi glow UNDER the inner storm clouds (backlights the storm rim organically!)
   const rimOuter=sr*1.16
   const rim=ctx.createRadialGradient(sx,sy,sr*.83,sx,sy,rimOuter)
   rim.addColorStop(0,'rgba(255,204,96,0)')
   rim.addColorStop(.32,'rgba(255,206,102,0.18)')
   rim.addColorStop(.54,'rgba(255,222,132,0.42)')
   rim.addColorStop(.74,'rgba(232,158,58,0.24)')
   rim.addColorStop(1,'rgba(160,92,26,0)')
   ctx.save()
   ctx.globalCompositeOperation='screen'
   ctx.fillStyle=rim
   ctx.beginPath();ctx.arc(sx,sy,rimOuter,0,Math.PI*2);ctx.fill()
   // Soft drifting golden mist-cloud pockets backlighting the storm edge (no crisp geometric wire!)
   for(let k=0;k<5;k++){
    const ang=t*(k%2?-.18:.14)+k*1.256
    const gr=sr*(.97+.04*Math.sin(t*1.1+k*1.7))
    const gx=sx+Math.cos(ang)*gr,gy=sy+Math.sin(ang)*gr
    const rad=sr*(.24+.06*Math.sin(t*.9+k))
    const gg=ctx.createRadialGradient(gx,gy,0,gx,gy,rad)
    gg.addColorStop(0,'rgba(255,232,156,'+(0.22+0.08*Math.sin(t*1.8+k)).toFixed(3)+')')
    gg.addColorStop(.55,'rgba(244,174,66,0.10)')
    gg.addColorStop(1,'rgba(220,136,36,0)')
    ctx.fillStyle=gg;ctx.beginPath();ctx.arc(gx,gy,rad,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
  }
  if(!mistOn){
   // 4. Inner churning scalloped storm-cloud layer ON TOP of the golden halo — clouds naturally break up the circle!
   innerCloud||=makeCloudRing(8831,false)
   const scaleB=(sr/112)*(1+.014*Math.cos(t*.88))
   ctx.save();ctx.translate(sx,sy);ctx.rotate(-t*.078)
   ctx.drawImage(innerCloud,-256*scaleB,-256*scaleB,512*scaleB,512*scaleB)
   ctx.restore()
  }

  const ringLayer=(img,fit,angle)=>{
   const h=sr*fit
   ctx.save();ctx.translate(sx,sy);ctx.rotate(angle)
   ctx.drawImage(img,-h,-h,h*2,h*2)
   ctx.restore()
  }
  if(qiOn){
   const [low,high]=QI_RING_GLOW,beat=.5+.5*Math.sin(t*QI_RING_PULSE)
   ctx.globalAlpha=fx.alpha*(low+(high-low)*beat)
   ringLayer(qiArt,QI_FIT*(1+.006*beat),t*QI_RING_SPIN)
   ctx.globalAlpha=fx.alpha
  }

  // 6. Boundary-Approach Storm Illumination: warm amber-gold chi flares through the clouds where Wukong nears the edge!
  if(!r.travel&&fx.state==='in'){
   const wd=Math.hypot(r.x-fx.x,r.y-fx.y)
   const prox=clamp((wd/fx.r-.56)/.34,0,1)
   if(prox>.01){
    const wang=Math.atan2(r.y-fx.y,r.x-fx.x)
    const pulse=.82+.18*Math.sin(t*7.5)
    const gx=sx+Math.cos(wang)*sr*.96,gy=sy+Math.sin(wang)*sr*.96
    ctx.save();ctx.globalCompositeOperation='screen'
    const spot=ctx.createRadialGradient(gx,gy,0,gx,gy,sr*.42)
    spot.addColorStop(0,'rgba(255,240,176,'+(prox*.72*pulse)+')')
    spot.addColorStop(.45,'rgba(255,190,78,'+(prox*.38*pulse)+')')
    spot.addColorStop(1,'rgba(235,148,42,0)')
    ctx.fillStyle=spot;ctx.beginPath();ctx.arc(gx,gy,sr*.42,0,Math.PI*2);ctx.fill()
    ctx.restore()
   }
  }
  // 7. Ambient rising golden Qi ember-motes drifting softly around the shrouded arena
  if(fx.state==='in'){
   ctx.save();ctx.globalCompositeOperation='lighter'
   for(let m=0;m<12;m++){
    const q=(t*.26+m*.083)%1
    const ang=m*2.399+t*.12
    const rad=sr*(.72+.26*((m*17)%10)/10)
    const mx=sx+Math.cos(ang)*rad+Math.sin(t*2+m)*5
    const my=sy+Math.sin(ang)*rad-q*28
    const ma=Math.sin(q*Math.PI)*.68*fx.alpha
    ctx.fillStyle=`rgba(255, 232, 148, ${ma.toFixed(3)})`
    ctx.beginPath();ctx.arc(mx,my,1.4+(m%3)*.55,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
  }
  ctx.restore()
  drawVeilRings(ctx,r)
 }

 window.spawnVeilDissolveRing=spawnVeilDissolveRing
 return {enter,leave,snap,demoIgnite,demoDissolve,dissolve:spawnVeilDissolveRing,playSFX,tick,applyCam,worldToScreen,draw}
})()

function releaseMountain(){
 for(const tile of run.land.tiles.values()){tile.width=0;tile.height=0}
 run.land.tiles.clear()
 mountainArt.dispose();castCache.clear()
 grove=valleys=places=castSheets=panels=props2=texArt=envArt=biomeArt=peakTerrain=null
 run.land=null;run=null
 const counts=SeaMemory.release()
 canvas.width=canvas.height=0
 return counts
}
function paint(){
 let r=run;MobAnim.tick(r);gameHUD.frame(r);if(BirdMap.frame(r))return;c.clearRect(-gameHUD.wing,0,gameHUD.width,gameHUD.height)
 if(r?.vista){ridgeView(r);return}
 if(r?.travel){
  $('player').style.display='none'
  const camOn=ArenaMist.applyCam(c,r)
  walkView(r)
  if(camOn)c.restore()
  ArenaMist.draw(c,r)
  return
 }
 $('player').style.display='none'
 if(!r){scenery();return}
 r.px=r.x;r.py=r.y
 const still=c.getTransform()
 c.save();MobAnimator.camera(c,r)
 const camOn=ArenaMist.applyCam(c,r)
 walkView(r)
 // The mist wall goes on before the fighters, so it can never hide Wukong or an enemy at the edge of the ring.
 // It has its own camera, hence the plain transform.
 c.save();c.setTransform(still);ArenaMist.draw(c,r);c.restore()
 c.save();c.translate(200-r.x,gameHUD.center()-r.y)
 AbilityArt.cracks(c,r)   // on the ground, under everybody
 if(r.mobFX&&(!r.roam||r.roam.pack?.pvCamp))MobAnimator.effects(c,r,false);else warnings(r)
 HavocBoss.ground(c,r)
 if(r.dodgeTrail){
  const d=r.dodgeTrail,q=Math.max(0,d.t/.42)
  c.save();c.globalAlpha=q*.88
  const ex=r.x+d.dx*36,ey=r.y+12+d.dy*36
  const grad=c.createLinearGradient(d.ox,d.oy+12,ex,ey)
  grad.addColorStop(0,'rgba(255,232,140,0)');grad.addColorStop(.5,'rgba(255,236,158,.72)');grad.addColorStop(1,'rgba(255,248,210,.95)')
  c.strokeStyle=grad;c.lineWidth=9*q;c.lineCap='round'
  c.beginPath();c.moveTo(d.ox,d.oy+12);c.lineTo(ex,ey);c.stroke()
  const ang=Math.atan2(d.dy,d.dx)
  c.translate(ex,ey);c.rotate(ang);c.fillStyle='#fff2b0'
  c.beginPath();c.moveTo(11,0);c.lineTo(-5,-7);c.lineTo(-2,0);c.lineTo(-5,7);c.closePath();c.fill()
  c.restore()
  c.save();c.globalAlpha=q*.55;c.fillStyle='#ebe0c6'
  c.beginPath();c.ellipse(d.ox,d.oy+18,16*(1.3-q*.3),8*(1.3-q*.3),0,0,7);c.fill();c.restore()
 }
 if(r.slashFX){
  const s=r.slashFX,q=Math.max(0,s.t/(s.heavy?.30:.20))
  c.save();c.translate(s.x,s.y);c.globalAlpha=q
  if(s.heavy){
   const rad=HEAVY_RADIUS*(1.05-q*.45)
   c.strokeStyle='#ffe276';c.lineWidth=8*q;c.beginPath();c.arc(0,8,rad,0,Math.PI*2);c.stroke()
   c.fillStyle='rgba(255,212,84,'+(q*.22)+')';c.beginPath();c.arc(0,8,rad,0,Math.PI*2);c.fill()
  }else{
   c.rotate(s.a);if(s.big)c.scale(1.45,1.45);c.strokeStyle='#fff3ba';c.lineWidth=7*q;c.lineCap='round'
   c.beginPath();c.arc(0,0,28,-1.05,1.05);c.stroke()
   c.strokeStyle='#ffb938';c.lineWidth=3.5*q;c.beginPath();c.arc(2,0,32,-.85,.85);c.stroke()
  }
  c.restore()
 }
 if(r.fallen)drawFoe(r.fallen,r,true)
 HairClones.row(c,r,f=>drawFoe(f,r,!!r.land.wild))
 showArts(r)
 HairClones.over(c,r)
 if(r.charging>0){
  c.save();c.font='800 13px system-ui';c.textAlign='center';c.strokeStyle='#381a08';c.lineWidth=3.5
  const txt=r.charging>=.72?'HEAVY READY!':'CHARGING HEAVY...'
  c.fillStyle=r.charging>=.72?'#fff29a':'#ffdf80'
  c.strokeText(txt,r.x,r.y-42);c.fillText(txt,r.x,r.y-42);c.restore()
 }else if(r.callout){
  c.save();c.font='800 14px system-ui';c.textAlign='center';c.strokeStyle='#381a08';c.lineWidth=3.8
  c.globalAlpha=Math.min(1,r.callout.t*2.4);c.fillStyle=r.callout.col||'#ffe684'
  c.strokeText(r.callout.text,r.callout.x,r.callout.y-(.8-Math.min(.8,r.callout.t))*14)
  c.fillText(r.callout.text,r.callout.x,r.callout.y-(.8-Math.min(.8,r.callout.t))*14);c.restore()
 }
 if(r.land.wild){
  c.restore()
  mountainLight(r.land,r,gameHUD.center(),gameHUD.height)
  c.save();c.translate(200-r.x,gameHUD.center()-r.y)
 }
 MobAnimator.effects(c,r,true)
 HavocBoss.air(c,r)
 if(r.land.wild)for(const f of r.foes){
  if(HavocBoss.seen(f)<.5)continue
  c.save();c.translate(f.x,f.y)
  foeInfo(f,FortArt.sizes[f.unit]||(f.boss?88:58))
  c.restore()
 }
 if(r.bound>0){c.font='bold 12px system-ui';c.fillStyle='#ffdf8c';c.fillText('SLOW',r.x-18,r.y-50)}
 if(r.pop?.life>0){c.font='bold 25px system-ui';c.strokeStyle='#46220b';c.lineWidth=4;c.fillStyle=r.pop.col||'#ffdc5d';let a=[r.pop.value,r.pop.x-12,r.pop.y-58+r.pop.life*55];c.strokeText(...a);c.fillText(...a)}
 c.restore()
 if(camOn)c.restore()
 c.restore()
 for(const f of r.foes){
  const sp=ArenaMist.worldToScreen(r,f.x,f.y)
  if(sp.x>-gameHUD.wing+14&&sp.x<400+gameHUD.wing-14&&sp.y>118&&sp.y<gameHUD.height-140)continue
  const dx=sp.x-200,dy=sp.y-gameHUD.center()
  const k=175/Math.max(Math.abs(dx),Math.abs(dy),1)
  circle(200+k*dx,gameHUD.center()+k*dy,6,'#67212a');circle(200+k*dx,gameHUD.center()+k*dy,4,'#ff9174')
 }
 if(!gameHUD.live){ c.fillStyle='#0e171e';c.fillRect(0,0,400,44);c.fillStyle='#60e3ad';c.fillRect(14,29,148*r.hp/stats.hp,5)
 c.fillStyle='#fff1cb';c.font='bold 14px system-ui';c.fillText('♥ '+r.hp+' / '+stats.hp,14,21);c.fillText('Lv '+(arenaWins()+1)+'    Stage '+r.wave+'/10',180,21)
 for(let j=0;j<10;j++){c.fillStyle=j<r.wave-1||r.travel&&j===r.wave-1?'#60e3ad':j===r.wave-1?'#ffd474':'#465059';c.fillRect(180+j*16,29,13,5)}
 mapLabel(122,64,r.roam?(r.roam.pack.name||'Wandering pack'):r.wave===themes[r.land.id][6]?atlas[r.land.id][3].split('|')[3].replace('*',''):volume()[2+r.wave].split('|')[0])}
 if(r.haste>0||r.animal){mapLabel(200,Math.round(gameHUD.height*.73),r.animal?forms72[r.animal.i][0]+' · '+Math.ceil(r.animal.left)+'s':'Fast attacks · '+Math.ceil(r.haste)+'s')}
 if(r.travel)return
 if(r.haze>0){
  const smoke=c.createRadialGradient(200,260,62,200,260,240)
  smoke.addColorStop(0,'#61464800');smoke.addColorStop(1,r.land.id===4?'#c98b35cc':'#614280cc')
  c.fillStyle=smoke;c.fillRect(0,80,400,380)
 }
 if(r.drum>0)mapLabel(200,gameHUD.center()-99,'Drum · Enemies move faster')
 if(!r.fighter&&r.foes?.some(f=>f.phase2&&f.hv))mapLabel(200,gameHUD.center()-99,'Havoc · Phase 2','#ff9f72')
 if(r.hurt>0){c.strokeStyle='#ff5446';c.lineWidth=5;c.strokeRect(2-gameHUD.wing,2,gameHUD.width-4,gameHUD.height-4)}
 if(!gameHUD.live){ c.fillStyle='#33190ccc';c.fillRect(289,48,111,25);c.fillStyle='#ffe283';c.fillText('Damage '+(r.damage||0),295,65)}
 if(drag){circle(drag.a,drag.b,32,'#ffffff55',true);circle(drag.x,drag.y,13,'#ffffff77')}
}
function point(e){let b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*gameHUD.width/b.width-gameHUD.wing,y:(e.clientY-b.top)*gameHUD.height/b.height}}
// Keep Safari's native page gesture outside the arena. Don't capture button touches.
for(const name of ['touchstart','touchmove']){
 canvas.addEventListener(name,e=>{
  if(active&&e.cancelable)e.preventDefault()
 },{passive:false})
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 // A stick left over from a lost touch must not block new taps.
 if(drag&&!canvas.hasPointerCapture?.(drag.id))drag=null
 if(combatTouch&&!canvas.hasPointerCapture?.(combatTouch.id))combatTouch=null
 if(active&&e.button===0&&strikeDown(e))return
 if(!active||drag||e.button!==0)return
 if(run?.travel&&!run.travel.full&&!run.hall){
  const p=point(e),q=guidePoint(run);p.y-=gameHUD.center()-260
  if(run.subzone&&zoneMap(run).inspect(run,p)){e.preventDefault();return}
  if(run.vista||(nearPeak(run)&&p.x<100&&Math.abs(p.y-(gameHUD.live?148:68))<22)){
   e.preventDefault();togglePeak(run);return
  }
  const stop=trailNear(run)
  if(stop&&!run.action&&Math.abs(p.x-200-stop.x+run.px)<32&&Math.abs(p.y-240-stop.y+run.py)<42){
   e.preventDefault();trailVisit(stop);return
  }
  if(pendingOffer(run)){
   const o=run.land.route.offers[run.wave]
   if(inReach(run,o)&&Math.abs(p.x-o.x+run.px-200)<44&&Math.abs(p.y-o.y+run.py-222)<65){
    e.preventDefault();offerStory(run);return
   }
  }
  if(q.y>35&&q.y<450&&Math.abs(q.x-p.x)<53&&p.y>q.y-43&&p.y<q.y+61){e.preventDefault();talkGuide();return}
 }
 if(run?.travel?.full){
  if(run.subzone){if(!zoneMap(run).tap?.(run,point(e)))toggleMap();return}
  const p=point(e)
  if(!run.land.wild&&run.stops&&p.y>49&&p.y<103&&Math.abs(p.x-200)<138){trailJournal();return}
  const t=run.land.wild?BirdMap.shrine(e):run.land.shrines.find(t=>Math.hypot(p.x-38-324*t.x/edge,p.y-105-324*t.y/edge)<21)
  if(run.land.wild){if(!t)return;ShrineTravel.go(run,t);toggleMap();return}
  if(!run.fighter?.locked&&t&&run.collected.includes(t.id)){
   southCamp.stop(run);run.travel.path=null;run.companion=null;run.trial=null;run.action=''
   run.px=t.x;run.py=t.y+50;run.message='☁ '+t.title;run.notice=run.time+2;saveQuest(run)
  }else if(t){run.message='Visit '+t.title+' to unlock travel';run.notice=run.time+2}
  toggleMap();return
 }
 e.preventDefault()
 canvas.setPointerCapture(e.pointerId)
 const p=point(e)
 if(!run?.travel){
  if(!run?.dying){
   combatTouch={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),mode:'pending'}
  }
  return
 }
 if(!run.travel.full&&!run.hall&&!run.vista){
  travelTouch={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),mode:'pending'}
  return
 }
 drag={...p,a:p.x,b:p.y,id:e.pointerId}
}
// Gesture Combat (in combat AND outside combat!): Tap = Basic, Hold = Heavy, Drag/Flick = Dodge!
// In a fight the first finger steers. A second one, anywhere on the field, hits without stopping him:
// tap = Basic, hold = Heavy, flick = Dodge. It lives in combatTouch.second.
let lastTap=null,combatTouch=null,travelTouch=null
const slowTap=t=>performance.now()-t.t<TAP_LONGEST*1000
function strikeDown(e){
 const first=combatTouch
 if(!first||!run||run.travel||run.dying||first.id===e.pointerId)return false
 e.preventDefault();canvas.setPointerCapture(e.pointerId)
 const p=point(e)
 if(first.second){                                         // the next tap came before the last finger was off the glass
  if(first.second.mode==='charge')return true
  if(first.second.mode==='pending')triggerBasicTap(run)
 }
 if(first.striker){                                        // the hitting finger was alone for a moment: the new one is the stick
  combatTouch={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),mode:'walk',second:first}
  first.striker=false;drag={x:p.x,y:p.y,a:p.x,b:p.y,id:e.pointerId};return true
 }
 if(first.mode==='charge'){first.mode='pending';run.charging=0}
 if(first.mode==='pending'){first.mode='walk';drag={x:first.x,y:first.y,a:first.sx,b:first.sy,id:first.id}}   // a resting thumb is the stick
 first.second={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),mode:'pending'}
 return true
}
function strikeMove(e){
 const s=combatTouch?.second
 if(s?.id!==e.pointerId)return false
 const p=point(e),dx=p.x-s.sx,dy=p.y-s.sy,d=Math.hypot(dx,dy);s.x=p.x;s.y=p.y
 // Clear the strike/charge only when a directional roll actually succeeds.
 if(d>=GESTURE_DODGE_DIST&&(s.mode==='pending'||s.mode==='charge')){
  if(dodgeNow(dx/d,dy/d)){s.mode='dodged';if(run)run.charging=0}
 }
 return true
}
function strikeUp(e){
 const s=combatTouch?.second
 if(s?.id!==e.pointerId)return false
 combatTouch.second=null
 if(run&&!run.travel&&!run.dying&&e.type==='pointerup'){
  if(s.mode==='charge'&&!slowTap(s))triggerHeavyRelease(run,run.charging||0)
  else if(s.mode==='pending'||s.mode==='charge'){triggerBasicTap(run);run.movedHit=true}   // movedHit: he knows how, no tip needed
 }
 if(run)run.charging=0
 return true
}
function dodgeNow(vx,vy){
 const r=run
 if(!active||!r||r.stone||r.dodge||r.dodgeWait>0||r.cloudTarget||r.animal||r.hp<=0||r.dying)return false
 if(r.travel&&(r.travel.full||r.vista||r.hall))return false
 const fallback=r.travel
  ?(Number.isFinite(r.heading)?{x:Math.cos(r.heading),y:Math.sin(r.heading)}:{x:r.face||1,y:0})
  :(r.lastDir||{x:r.face||1,y:0})
 const d=(Number.isFinite(vx)&&Number.isFinite(vy)&&(vx||vy))?{x:vx,y:vy}:fallback
 const len=Math.hypot(d.x,d.y)||1,dx=d.x/len,dy=d.y/len
 const ox=r.travel?r.px:r.x,oy=r.travel?r.py:r.y
 const skill=(onFirstMap()||r.roam?.pack?.uw)&&!r.travel,now=r.fxTime||0
 const threats=r.travel?[]:r.foes.filter(f=>dodgeOpens(f,r))
 const perfect=threats.length>0,tired=skill&&!perfect&&now>=r.rolledAt&&now-r.rolledAt<Gear.rest(DODGE_REST)
 r.rolledAt=perfect?undefined:now
 r.dodge={t:0,dx,dy,tired};r.inv=Math.max(r.inv||0,tired?TIRED_SAFE:DODGE_TIME+.08);r.dodgeWait=DODGE_COOLDOWN
 r.punch=null;r.pending=false;r.swing=0;r.aimed=null;r.chase=false;r.charging=0;r.tapQueued=null;r.hitUntil=0;r.paceUntil=0;r.lockFoe=null;r.lockUntil=0;if(dx)r.face=Math.sign(dx)
 r.heading=Math.atan2(dy,dx)
 r.dodgeTrail={ox,oy,dx,dy,t:.42}
 if(perfect){
  window.FightSounds?.perfect()
  window.dispatchEvent(new CustomEvent('vow:tap',{detail:'dodge'}))
  r.focus=Math.min(FOCUS_MAX,(r.focus||0)+1)
  if(typeof HabitQi!=='undefined')HabitQi.gain(r,Gear.dodgeQi(8))
  Gear.dodged(r)
  if(skill)for(const f of threats)f.open=PERFECT_OPEN+(f.plan?.left||0)
  r.callout={text:'PERFECT DODGE! +'+Gear.dodgeQi(8)+' QI',col:'#82ffd6',t:.95,x:ox,y:oy-40}
 }else{
  r.callout={text:tired?'TIRED ROLL':'DODGE!',col:tired?'#c9b79a':'#ffe684',t:.65,x:ox,y:oy-36}
 }
 return true
}
canvas.onpointermove=e=>{
 if(strikeMove(e))return
 if(combatTouch?.id===e.pointerId){
  const p=point(e)
  combatTouch.x=p.x;combatTouch.y=p.y
  const dx=p.x-combatTouch.sx,dy=p.y-combatTouch.sy,d=Math.hypot(dx,dy)
  // Dragging out of Heavy Charge dodge-cancels only when a roll actually succeeds!
  if(combatTouch.mode==='charge'&&d>=GESTURE_DODGE_DIST){
   if(dodgeNow(dx/d,dy/d)){
    combatTouch.mode='dodged'
    if(run)run.charging=0
    drag={x:p.x,y:p.y,a:p.x,b:p.y,id:e.pointerId}
    return
   }
  }
  // Dragging >= 14px immediately activates smooth thumbstick walking!
  // Releasing quickly (quick swipe/flick <= 0.30s & >= 24px) triggers Directional Dodge on pointerup.
  if(combatTouch.mode==='pending'&&d>=14){
   combatTouch.mode='walk'
   if(run)run.charging=0
   drag={x:p.x,y:p.y,a:combatTouch.sx,b:combatTouch.sy,id:e.pointerId}
  }
 }
 if(travelTouch?.id===e.pointerId){
  const p=point(e)
  travelTouch.x=p.x;travelTouch.y=p.y
  const dx=p.x-travelTouch.sx,dy=p.y-travelTouch.sy,d=Math.hypot(dx,dy)
  if(travelTouch.mode==='charge'&&d>=GESTURE_DODGE_DIST){
   travelTouch.mode='dodged'
   if(run)run.charging=0
   dodgeNow(dx/d,dy/d)
   return
  }
  if(travelTouch.mode==='pending'&&d>=14){
   travelTouch.mode='walk'
   drag={x:p.x,y:p.y,a:travelTouch.sx,b:travelTouch.sy,id:e.pointerId}
  }
 }
 if(drag?.id!==e.pointerId)return
 const p=point(e),dx=p.x-drag.a,dy=p.y-drag.b
 // Let the stick follow a long swipe so a short reversal changes direction.
 const excess=Math.max(0,1-(window.NorthRoad?.stick(run)?.max||36)/(Math.hypot(dx,dy)||1))
 drag.a+=dx*excess;drag.b+=dy*excess
 Object.assign(drag,p)
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(strikeUp(e))return
 if(combatTouch?.id===e.pointerId){
  const ct=combatTouch;combatTouch=ct.second||null;if(combatTouch)combatTouch.striker=true   // the thumb lifts first: the other finger carries on alone
  if(drag?.id===e.pointerId)drag=null
  if(run&&!run.travel&&!run.dying){
   const elapsed=(performance.now()-ct.t)/1000
   const dx=ct.x-ct.sx,dy=ct.y-ct.sy,d=Math.hypot(dx,dy)
   if(e.type!=='pointerup');                               // the phone took the touch away: that is no tap
   else if(ct.mode==='charge'&&!slowTap(ct))triggerHeavyRelease(run,run.charging||0)
   else if(ct.mode==='pending'||ct.mode==='charge'||ct.mode==='walk'&&elapsed<=.2&&d<GESTURE_DODGE_DIST&&!ct.second)triggerBasicTap(run)   // a tap that slipped a little is still a tap
   else if(ct.mode==='walk'&&elapsed<=.28&&d>=GESTURE_DODGE_DIST&&d/Math.max(.04,elapsed)>=COMBAT_FEEL.dodgeFlickSpeed)dodgeNow(dx/d,dy/d)
   if(!combatTouch)run.charging=0
  }
  return
 }
 if(travelTouch?.id===e.pointerId){
  const tt=travelTouch;travelTouch=null
  if(drag?.id===e.pointerId)drag=null
  if(run?.travel&&!run.travel.full&&!run.hall&&!run.vista){
   const elapsed=(performance.now()-tt.t)/1000
   const dx=tt.x-tt.sx,dy=tt.y-tt.sy,d=Math.hypot(dx,dy)
   if(tt.mode==='charge')triggerHeavyRelease(run,run.charging||0)
   else if(tt.mode==='pending')triggerBasicTap(run)
   else if(tt.mode==='walk'&&elapsed<=.34&&d>=26)dodgeNow(dx/d,dy/d)
   run.charging=0
  }
  return
 }
 if(drag?.id===e.pointerId)drag=null
}
// Rotating the phone. iOS can drop the finger-up for a touch that was on the
// screen during the turn, leaving the movement stick "held" so taps are ignored.
// It can also leave the page scrolled, which shifts where taps land. Reset both,
// then re-measure once Safari has settled on the new size.
const rotationFix=(()=>{
 let size=innerWidth>innerHeight,timers=[]
 function reset(){
  if(drag&&!canvas.hasPointerCapture?.(drag.id))drag=null
  if(!document.body.classList.contains('playing'))return
  if(scrollX||scrollY)scrollTo(0,0)
  resizeViewport()
 }
 function turned(){
  drag=null;combatTouch=null;travelTouch=null;keys.clear()
  if(run)run.charging=0
  gameHUD.cancelTouch?.()
  timers.forEach(clearTimeout)
  timers=[0,120,350,700].map(ms=>setTimeout(reset,ms))
 }
 function check(){const now=innerWidth>innerHeight;if(now!==size){size=now;turned()}}
 addEventListener('orientationchange',turned)
 screen.orientation?.addEventListener?.('change',turned)
 addEventListener('resize',check)
 visualViewport?.addEventListener('resize',check)
 return {turned}
})()
// A second finger can use non-diamond HUD buttons without releasing the movement stick (#diamondHud owns its own per-pointer routing).
$('hud').addEventListener('pointerdown',e=>{
 const button=e.target.closest('button')
 if(!drag||e.pointerType!=='touch'||!button||button.disabled||button.closest('#diamondHud'))return
 e.preventDefault()
 button.dataset.fired=String(performance.now())
 button.click()
})
$('hud').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b&&e.isTrusted&&e.detail&&performance.now()-Number(b.dataset.fired)<500)e.stopImmediatePropagation()
},true)
onkeydown=e=>{if(active&&run.travel&&!run.hall&&!run.vista&&e.key.toLowerCase()==="t"&&dist(guidePoint(run),{x:200,y:260})<190){talkGuide();return}if(active&&(run.travel||run.hall)&&!e.repeat&&e.key==='Enter'){e.preventDefault();attackNow();return}if(active&&!e.repeat){if(e.key===' '||e.key.toLowerCase()==='j'){e.preventDefault();triggerBasicTap(run);return}if(e.key.toLowerCase()==='k'){e.preventDefault();triggerHeavyRelease(run,1);return}if(e.key==='Shift'){e.preventDefault();dodgeNow();return}}if(e.key.toLowerCase()==='c')keys.add('creep');if(e.key.startsWith('Arrow')){keys.add(e.key);e.preventDefault()}}
onkeyup=e=>keys.delete(e.key.toLowerCase()==='c'?'creep':e.key)
onblur=()=>{gameHUD.cancelTouch?.();combatTouch=null;travelTouch=null;drag=null;if(run)run.charging=0;if(active)pauseFight()}
onhashchange=route
// Watches the real frame rate in blocks of 90 frames. See SHARPNESS at the top.
const autoSharp={
 level:0,slow:0,n:0,sum:0,before:0,done:navigator.webdriver&&!/[?&]autosharp/.test(location.search),
 limit(){return SHARPNESS[this.level]},
 set(level){this.level=level;resizeViewport()},
 tick(ms){
  if(this.done||!active||ms>250||ms<=0||typeof LoadingScreen!=='undefined'&&LoadingScreen.busy)return
  this.n++;this.sum+=ms;if(ms>SLOW_FRAME)this.slow++
  if(this.n<90)return
  const mean=this.sum/this.n,slow=this.slow>45
  this.n=this.sum=this.slow=0
  if(this.before&&mean>this.before*.9){this.done=true;this.set(this.level-1);return}   // no gain (e.g. Low Power Mode): sharp again
  this.before=0
  if(slow&&this.level<SHARPNESS.length-1){this.before=mean;this.set(this.level+1)}
 }
}
// Settings > Show frame rate: a small line of real numbers from this device, to find out why it stutters.
const speedMeter={
 on:(()=>{try{return localStorage.wukongFps==='1'}catch{return false}})(),t:[],code:[],land:[],ground:0,box:null,at:0,
 set(on){this.on=on;try{localStorage.wukongFps=on?'1':'0'}catch{};this.t=[];this.code=[];this.land=[];if(this.box)this.box.hidden=true},
 tick(gap,code,now){
  const ground=this.ground;this.ground=0
  if(!this.on)return
  if(!active){if(this.box)this.box.hidden=true;return}
  if(gap>0&&gap<1000){this.t.push(gap);this.code.push(code);this.land.push(ground);if(this.t.length>300){this.t.shift();this.code.shift();this.land.shift()}}
  if(now-this.at<1000||this.t.length<30)return
  this.at=now
  if(!this.box){
   this.box=document.createElement('div');this.box.id='speedMeter'
   this.box.style.cssText='position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 100px);z-index:60;padding:6px 9px;border-radius:9px;background:#08150fd9;color:#ffeec2;font:600 11px/1.45 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre'
   document.body.append(this.box)
  }
  const s=[...this.t].sort((a,b)=>a-b),mean=l=>l.reduce((a,b)=>a+b,0)/l.length,late=s.filter(v=>v>s[s.length>>1]*1.6).length
  const top=this.code.indexOf(Math.max(...this.code))   // the slowest frame, and how much of it was painting ground
  this.box.hidden=false
  this.box.textContent=Math.round(1000/mean(this.t))+' fps, usual frame '+s[s.length>>1].toFixed(0)+' ms\nlate frames '+late+' of '+s.length+', worst '+s.at(-1).toFixed(0)+' ms\ngame code '+mean(this.code).toFixed(1)+' ms, worst '+this.code[top].toFixed(0)+' (ground '+this.land[top].toFixed(0)+')\n'+c.canvas.width+'x'+c.canvas.height+', sharpness '+autoSharp.limit()+', x'+devicePixelRatio
 }
}
function frame(t){
 const began=performance.now()
 // The start screen is its own painting and covers the canvas, so nothing is drawn behind it (it used to be, 30 times a second).
 try{if(active){if(modal.open)pauseFight();else{if(!gameHUD.picking){step(Math.max(0,Math.min(.04,(t-last)/1000)));window.Footsteps?.tick(run);window.FightSounds?.tick(run)}paint()}}}
 catch(err){gameFault(err)}
 autoSharp.tick(t-last)
 speedMeter.tick(t-last,performance.now()-began,t)
 last=t;requestAnimationFrame(frame)}
// An unexpected error pauses the game instead of freezing it.
function gameFault(err){
 console.error('Wukong game error',err)
 active=false;drag=null;keys.clear()
 try{deck()}catch{}
 panel.innerHTML='<small>UNEXPECTED ERROR</small><h2>Game paused</h2><p>Your saved progress is safe. Try resuming. If it happens again, restart from your last checkpoint.</p><button class=gold onclick="startFight()">Resume</button><button onclick="run=null;startFight()">Restart from checkpoint</button>'
}
grove.onload=()=>{if(run?.land)repaintGround(run.land,()=>true);paint()};valleys.onload=()=>paint()
// The satchel is a view of the real loadout and checked-off objectives.
// Only copper, consumable counts and the HUD pin need separate storage.
// Southern Foothills. Fixed sites share the map's layout cache. Temporary quest
// state lives on the run. Only story inventory and the checkpoint are written.
const southCamp=(()=>{
 const sheet=asset('art/foothill-camp.webp'),things=asset('art/start-camp.webp')   // plants and menu icons; people and camp things (tools/cut-start-camp.py)
 // START CAMP TUNING (map units, from the spot where the game starts; Wukong is about 70 tall)
 const YARD={x:-160,y:672,rx:196,ry:162}     // the trodden yard
 const PEOPLE=91                             // height of Lin and Mei
 const NEAR=150                              // how close Wukong is when they look up and talk
 // What stands there: [what, across, down, height, mirrored]. A foot is a spot he cannot walk through: [across, down, size].
 const THINGS=[
  ['garden',-398,528,62],['rack',-306,512,74],                       // Lin's herb garden and her drying rack, behind her
  ['cart',-306,742,122],                                             // Mei's cart, Mei beside it
  ['bench',8,726,36],['bench',10,640,36,true]                        // two seats turned to the fire
 ]
 const FEET={garden:[[-34,-14,17],[0,-14,17],[34,-14,17],[-24,-42,17],[24,-42,17]],rack:[[-24,-6,9],[0,-6,9],[24,-6,9]],
  cart:[[-42,-12,17],[-14,-12,17],[14,-12,17],[42,-12,17]],bench:[[-16,-8,9],[0,-10,9],[16,-14,9]],
  pot:[[0,-10,22]],board:[[-22,-5,8],[0,-5,8],[22,-5,8]],lin:[[0,-4,11]],mei:[[0,-4,11]]}
 // ========================
 const CUT={cart:[0,624,452,366],pot:[456,624,202,252],board:[662,624,226,252],bench:[0,994,197,108],rack:[201,994,229,222],garden:[434,994,320,186]}
 const ROW={lin:0,mei:1}
 // What makes things sit on the ground: a shadow thrown to the lower right, a dark spot under every foot, a darker
 // base, worn ground around it, and grass or loose earth over the feet.
 const CAST={right:.4,down:.2,dark:.46},BASE_DARK=.5
 // Where each thing touches the ground: [across, up, half width], in parts of its width and height.
 const STANDS={cart:[[-.185,0,.09],[.225,0,.09]],pot:[[-.46,.07,.05],[.46,.07,.05],[0,.02,.27]],board:[[-.32,0,.05],[.34,0,.05]],
  bench:[[-.25,0,.13],[.31,.3,.13]],rack:[[-.45,0,.04],[.43,0,.04]],garden:[[0,0,.5]]}
 // Worn ground under it: [half width, half depth, how far up, colour, how strong]
 const WORN={cart:[88,26,6,'#6f4720',.3],pot:[62,30,10,'#2b1c12',.4],board:[52,18,2,'#6f4720',.3],bench:[50,20,6,'#6f4720',.3],
  rack:[56,22,6,'#7d5a31',.6],garden:[84,48,30,'#5f4527',.55],wood:[44,18,6,'#6a4a28',.6]}
 const ON_GRASS={garden:1,rack:1}
 const names=['A Cure for the Climb','The Red Sash Bandits','The Cicada’s Secret']
 const flags=[141,146,148]
 const button=document.createElement('button')
 button.id='foothillGuide';button.textContent='Foothills ›';button.hidden=true
 button.onclick=()=>guide(run)
 $('taskActions').append(button)
 function setup(w,n){
  w.localOrigin=n;const spots=w.local={}
  function place(id,dx,dy,name,action,art,size){
   const o=spots[id]={id,x:n.x+dx,y:n.y+dy,name,action,art,size}
   w.keep.push({x:o.x,y:o.y,r:id==='den'?175:70})
   if(FEET[id])w.features.push({...o,kind:'camp'+id,feet:FEET[id]})
  }
  place('lin',-244,584,'Herbalist Lin','Talk to Lin',4,PEOPLE)
  place('pot',-46,684,'Campfire','Brew tonic',3,84)
  place('mei',-216,752,'Mei’s caravan','Trade · Mei',0,PEOPLE)
  place('board',-82,790,'Bounty board','Read bounty',5,84)
  place('track1',-546,664,'Torn red sash','Read tracks')
  place('track2',-824,332,'Muddy prints','Read tracks')
  place('den',-1150,160,'Bandit camp','Confront')
  place('chest',-1500,-417,'Cicada chest','Open chest',6,61)
  ;[[-431,338],[117,643],[-619,137],[-964,-295],[-1360,70],[-560,987]].forEach(([x,y],i)=>{
   place('plant'+i,x,y,i%2?'Silvergrass':'Jujube bush',i%2?'Cut grass':'Pick berries',i%2?2:1,52)
   spots['plant'+i].patch=i
  })
  for(const [id,dx,dy,size,flip] of THINGS)w.features.push({kind:'camp'+id,x:n.x+dx,y:n.y+dy,size,flip,localProp:true,feet:flip?FEET[id].map(([x,y,r])=>[-x,y,r]):FEET[id]})
  for(const [kind,dx,dy,size,flip] of [
   ['env_cherry',-470,450,133],['env_dwarfpine',-446,685,143],['env_peach',84,500,110],
   ['pinkflowers',-464,540,22],['wood_fern',-352,540,20],
   // Firewood within reach of the fire.
   ['firewood',62,690,34],
   // Two lanterns where the road leaves the camp, both hanging over the road.
   [7,-240,878,61],[7,-92,878,61,true],
   ['env_jujube',58,790,51],['env_silvergrass',12,862,46],['pinkflowers',-368,816,30],['wood_bush',-352,862,34],['env_cherry',-1396,-470,123],
   ['env_petals',-1446,-393,58],['firewood',-1270,105,58],['wood_log',-1070,57,44]
  ])w.features.push({kind,x:n.x+dx,y:n.y+dy,size,flip,localProp:true})
 }
 // The camp has one road in and one road out, both through its yard. The road south used to run beside the
 // road in and straight under Lin and Mei.
 function roads(w){
  const n=w.localOrigin,sp=w.spurs.find(s=>s.to==='map-southroad');if(!n||!sp)return
  w.campYard={x:n.x+YARD.x,y:n.y+YARD.y,rx:YARD.rx,ry:YARD.ry}
  const from=sp.pts.findIndex(p=>p.y>n.y+950);if(from<0)return
  let pts=[[-170,650],[-170,700],[-170,750],[-170,800],[-168,850],[-158,900],[-120,945]].map(([x,y])=>({x:n.x+x,y:n.y+y})).concat(sp.pts.slice(from))
  for(let pass=0;pass<4;pass++)for(let i=1;i<12;i++)pts[i]={x:(pts[i-1].x+pts[i].x*2+pts[i+1].x)/4,y:(pts[i-1].y+pts[i].y*2+pts[i+1].y)/4}
  sp.pts=pts;sp.path=new Path2D();pts.forEach(p=>sp.path.lineTo(p.x,p.y))
 }
 function art(g,i,x,y,h,flip){
  if(ROW[i]!==undefined)return person(g,i,x,y,h)
  if(CUT[i])return thing(g,i,x,y,h,flip)
  // Plants and the chest. The recovered sheet has uneven gutters around the central row.
  if(!sheet.naturalWidth)return
  const row=Math.floor(i/3),top=[0,171,350][row],height=[169,174,190][row]
  MountainRender.prop(g,sheet,'camp'+i,(i%3)*180,top,180,height,x,y,h,h*height/180,false)
 }
 const stamps={}
 function dice(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
 // Each thing is made ready once, three pixels to a map unit: its picture with the base worked into the ground, and its shadow.
 function stamp(i,h){
  if(stamps[i])return stamps[i]
  const q=CUT[i],k=3,w=h*q[2]/q[3],pad=12,W=w+pad*2,H=h+pad*2,rand=dice(q[0]*7+q[1]+5)
  const pic=SeaMemory.canvas();pic.width=W*k;pic.height=H*k
  const g=pic.getContext('2d');g.scale(k,k);g.translate(W/2,H-pad);g.imageSmoothingQuality='high'
  g.drawImage(things,...q,-w/2,-h,w,h)
  g.globalCompositeOperation='source-atop'
  for(const [u,v,r] of i==='garden'?[]:STANDS[i]){
   const y=-v*h,up=Math.min(17,h*.24),l=g.createLinearGradient(0,y,0,y-up);l.addColorStop(0,'rgba(38,22,10,'+BASE_DARK+')');l.addColorStop(1,'rgba(38,22,10,0)')
   g.fillStyle=l;g.fillRect((u-r)*w-3,y-up,2*r*w+6,up+3)
  }
  g.globalCompositeOperation='source-over'
  if(ON_GRASS[i]){
   // Grass grows up over the edge and round the legs.
   const spots=[];if(i==='garden')for(let n=0;n<46;n++)spots.push([(-.5+rand())*w*1.02,3-rand()*2]);else for(const [u] of STANDS[i])for(let n=0;n<12;n++)spots.push([u*w+(rand()-.5)*17,3-rand()*3])
   if(i==='garden')for(let n=0;n<26;n++){const v=rand(),m=n%2?1:-1;spots.push([m*(w*.5-v*w*.13+1),-v*h+2])}   // up both slanting sides
   for(const [x,y] of spots)for(let n=0;n<3;n++){
    const tall=3.5+rand()*5,lean=(n-1)*2.2+rand()*2-1
    g.strokeStyle=['#2f4d20','#47692b','#6d8f3c'][Math.floor(rand()*3)];g.lineWidth=.9;g.lineCap='round'
    g.beginPath();g.moveTo(x+n-1,y);g.quadraticCurveTo(x+n-1,y-tall*.6,x+n-1+lean,y-tall);g.stroke()
   }
  }else for(const [u,v,r] of STANDS[i])if(!(i==='pot'&&u===0)){
   // Loose earth pushed up against the foot, with a few stones.
   const x=u*w,y=-v*h+.8,R=r*w+1.5
   g.fillStyle='#966c39';g.beginPath();g.moveTo(x-R,y);for(let n=1;n<8;n++)g.lineTo(x-R+2*R*n/8,y-.5-rand()*1.7);g.lineTo(x+R,y);g.quadraticCurveTo(x,y+1.5,x-R,y);g.fill()
   for(let n=0;n<3;n++){g.fillStyle=n%2?'#8d8a80':'#a99a7c';g.beginPath();g.ellipse(x+(rand()-.5)*R*2.4,y+1.5+rand()*2,1+rand()*1.1,.8+rand()*.5,0,0,7);g.fill()}
  }
  // The shadow: its own outline laid on the ground, made small and drawn large so the edge is soft.
  let cast=null
  if(i!=='garden'){
   cast=SeaMemory.canvas();const f=.5,sw=w+h*CAST.right+24,sh=h*CAST.down+h*.3+24;cast.width=sw*f;cast.height=sh*f
   const s=cast.getContext('2d');s.scale(f,f);s.translate(12+w/2,12+h*.3)
   for(const [u,v,r] of STANDS[i]){const x=u*w,y=-v*h;s.fillStyle='#24160a';s.globalAlpha=.55;s.beginPath();s.ellipse(x+2,y,r*w+4,3.4,0,0,7);s.fill()}
   s.globalAlpha=1;s.save();s.transform(1,0,-CAST.right,-CAST.down,0,0);s.imageSmoothingQuality='high'
   for(let n=0;n<12;n++){s.globalAlpha=.16;const a=n*.524,e=n%2?5:2.5;s.drawImage(pic,0,0,pic.width,(H-pad)*k,-W/2+Math.cos(a)*e,-h-pad+Math.sin(a)*e*3,W,H-pad)}s.restore();s.globalAlpha=1   // drawn a dozen times, a little apart: a soft edge
   s.globalCompositeOperation='source-in';s.fillStyle='#24160a';s.fillRect(-w,-h,4*w,4*h);cast.at=[12+w/2,12+h*.3,sw,sh]
  }
  return stamps[i]={pic,cast,W,H,pad}
 }
 function wear(g,i,x,y){
  const [rx,ry,up,col,dark]=WORN[i],rand=dice(rx*31+ry)
  g.save();g.translate(x,y-up);g.scale(1,ry/rx)
  for(let n=0;n<16;n++){
   const a=rand()*7,d=rand()*rx*.75,R=rx*(.25+rand()*.4),X=Math.cos(a)*d,Y=Math.sin(a)*d,l=g.createRadialGradient(X,Y,0,X,Y,R)
   l.addColorStop(0,col);l.addColorStop(.55,col+'99');l.addColorStop(1,col+'00');g.globalAlpha=dark*.8;g.fillStyle=l;g.fillRect(X-R,Y-R,2*R,2*R)
  }
  g.restore()
 }
 function thing(g,i,x,y,h,flip){
  if(!things.naturalWidth)return
  const t=run?.time||0,{pic,cast,W,H,pad}=stamp(i,h)
  g.save();g.imageSmoothingQuality='high'
  if(cast){const [ax,ay,sw,sh]=cast.at;g.globalAlpha*=CAST.dark;g.drawImage(cast,x-ax,y-ay,sw,sh);g.globalAlpha/=CAST.dark}
  g.translate(x,y);if(flip)g.scale(-1,1)
  g.drawImage(pic,-W/2,-H+pad,W,H);if(i==='pot')fire(g,h,t);g.restore()
  if(i==='pot'){
   const l=g.createRadialGradient(x,y-h*.16,0,x,y-h*.16,h*.5),k=.8+.1*Math.sin(t*7)
   g.save();g.globalAlpha=k;l.addColorStop(0,'#ffb04c66');l.addColorStop(1,'#ff902900');g.fillStyle=l;g.fillRect(x-h/2,y-h*.66,h,h)
   for(let j=0;j<5;j++){const q=(t*.28+j/5)%1;g.fillStyle='rgba(240,235,215,'+.26*Math.sin(Math.PI*q)+')';g.beginPath();g.ellipse(x+4*Math.sin(t*1.4+j*2)+q*7,y-h*(.5+q*.62),2.5+6*q,3.5+8*q,0,0,7);g.fill()}
   g.restore()
  }
 }
 // Low flames between the stones, under the pot.
 function fire(g,h,t){
  for(const [dx,tall,wide,col] of [[-6,.12,4,'#e8622ad8'],[6,.13,4,'#e8622ad8'],[0,.17,5.5,'#f58a34e0'],[.5,.1,3,'#ffd879ee']]){
   const H=h*tall*(1+.14*Math.sin(t*9+dx*3)),b=-h*.12,lean=2*Math.sin(t*5+dx)
   g.fillStyle=col;g.beginPath();g.moveTo(dx-wide,b);g.quadraticCurveTo(dx-wide,b-H*.5,dx+lean,b-H);g.quadraticCurveTo(dx+wide,b-H*.5,dx+wide,b);g.fill()
  }
 }
 // Lin and Mei breathe, blink, and look up and talk when Wukong comes near. Poses across: still, blink, talk, offering.
 function person(g,who,x,y,h){
  if(!things.naturalWidth)return
  const r=run,o=r?.land?.wild?.local?.[who],row=ROW[who],t=(r?.time||0)+row*2.3,close=o&&Math.hypot(r.px-o.x,r.py-o.y)<NEAR
  const pose=t%4.4>4.24?1:close&&t%7<2.6?2:close&&t%7<4.6?3:0,w=h*260/310
  MountainRender.shadow(g,x,y,w*.6,h)
  g.fillStyle='#24160a52';g.beginPath();g.ellipse(x+1,y-2,w*.24,4.2,0,0,7);g.fill()
  g.save();g.translate(x,y);if(close&&r.px<o.x-14)g.scale(-1,1);g.scale(1,1+Math.sin(t*1.8)*.007);g.imageSmoothingQuality='high'
  g.drawImage(things,pose*260,row*310,260,310,-w/2,-h*304/298,w,h*310/298);g.restore()
 }
 function ground(g,m,X,Y){
  const n=m.localOrigin
  if(Math.abs(X+256-n.x+160)<640&&Math.abs(Y+256-n.y-648)<610)
   for(const [id,dx,dy] of [...THINGS,...['pot','board'].map(id=>[id,m.local[id].x-n.x,m.local[id].y-n.y]),['wood',62,690]])wear(g,id,n.x+dx,n.y+dy)
  if(window.PaintedGround?.ready())return
  if(Math.abs(X+256-n.x+160)>640||Math.abs(Y+256-n.y-648)>610)return
  function wash(dx,dy,w,h,color){
   g.save();g.translate(n.x+dx,n.y+dy);g.scale(w,h)
   const t=g.createRadialGradient(0,0,.1,0,0,1)
   t.addColorStop(0,color);t.addColorStop(1,'#ddae6800');g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore()
  }
  wash(-160,655,300,293,'#ffcf83a0')
  // Worn stones carry the end of the existing trail into the camp.
  wash(-170,655,62,87,'#c69146a0')
  for(const [i,dx] of [-158,-165,-172,-168,-173,-170].entries())
   sprite(g,'step'+(i%4+1),n.x+dx,n.y+555+i*33,14+i%3*2)
  for(const o of Object.values(m.local))if(['lin','pot','mei','board'].includes(o.id)){
   wash(o.x-n.x,o.y-n.y,99,66,'#e9ad5eb5')
   wash(o.x-n.x,o.y-n.y-4,o.size*.60,14,'#3b271ca5')
  }
 }
 function bag(r){return freeMode?r.campBag:db.satchel}
 function restock(r){return !!r.campBag||WukongHabitProgression.canRestockCampToday(db.days,key)}
 function ready(r,p){
  const stamp=bag(r).picked[p.patch]
  // First harvest stays available for the opening recipe.
  return !stamp||(stamp<key()&&restock(r))
 }
 function visible(r,p){
  if(p.patch!=null)return ready(r,p)
  if(p.id==='chest')return has(147)&&!has(148)
  if(p.id==='track1')return has(142)&&!has(143)
  if(p.id==='track2')return has(143)&&!has(144)
  if(p.id==='den')return has(144)&&!has(145)
  return true
 }
 function draw(r,cy,h){
  if(!inReach(r,r.land.nodes[0],2450))return
  const loc=r.land.wild.local
  for(const o of Object.values(loc)){
   const x=o.x-r.px+200,y=o.y-r.py+cy
   if(x< -45-gameHUD.wing||x>445+gameHUD.wing||y<20||y>h+108||!visible(r,o))continue
   c.save();c.translate(x,y)
   if(o.patch!=null||o.id==='chest'){
    c.drawImage(goldLight,-54,-75,108,96)
    art(c,o.art,0,0,o.size);glint(r,o,14,-(o.size||52)*.72)
   }else if(o.id==='den'){
    sprite(c,'rack',0,-10,55);sprite(c,'log',-51,3,38)
   }else if(o.id.startsWith('track')){
    for(let j=0;j<5;j++){
     c.beginPath();c.ellipse(j*8-20,-j*6+(j%2)*10,4,8,.7,0,7);c.fillStyle='#56341dc9';c.fill()
    }
    c.fillStyle='#be361e';c.rotate(-.4);c.fillRect(-26,-32,36,7)
   }
   c.restore()
   const top=y-(o.size||57)-13
   // A name shows only beside the thing itself, or when he has chosen to walk there.
   if(x>8&&x<392&&top>103&&top<h-92&&(o.patch==null&&PLACE_NAMES||r.localGoal===o||inReach(r,o,98)))mapLabel(x,top,o.name,r.localGoal===o?'#ffe194':'#bbfce1')
  }
 }
 function available(r){
  return !!(r?.stops&&r.travel&&!r.travel.full&&!r.vista&&!r.hall&&!r.trial&&inReach(r,r.land.nodes[0],2200))
 }
 function sync(r){const hide=!active||!available(r);if(button.hidden!==hide)button.hidden=hide}
 function near(r){
  if(!available(r)||r.travel.auto)return
  return Object.values(r.land.wild.local).find(o=>inReach(r,o,76)&&visible(r,o))
 }
 function count(){return flags.filter(has).length}
 function fresh(r,i){
  const p={x:r.px,y:r.py}
  return Object.values(r.land.wild.local).filter(o=>o.patch!=null&&o.patch%2===i&&ready(r,o))
   .sort((a,b)=>dist(p,a)-dist(p,b))[0]
 }
 function target(r,id){
  const l=r.land.wild.local,b=bag(r)
  if(id===0){
   if(!has(140))return l.lin
   if(!b.berries)return fresh(r,0)||l.mei
   if(!b.grass)return fresh(r,1)||l.mei
   return l.pot
  }
  if(id===1)return !has(142)?l.board:!has(143)?l.track1:!has(144)?l.track2:!has(145)?l.den:l.mei
  if(id===2)return has(147)?l.chest:l.mei
  return l[id]
 }
 function detail(r,o){
  const b=bag(r)
  if(o.patch!=null)return (o.patch%2?'Cut a blade of silvergrass.':'Gather ripe jujube berries.')+(freeMode?' Fresh plants return tomorrow.':' Log a habit on a later day to regrow it.')
  return ({
   lin:'Learn Lin’s recipe for a tonic that heals 35 HP.',
   pot:'Brew one berry with one blade of silvergrass. You have '+many(b.berries,'berry','berries')+' and '+many(b.grass,'blade')+' of silvergrass.',
   mei:r.localJob===1?'Return the stolen pack for 15 copper and a ginseng root.':r.localJob===2?'Ask Mei about the singing chest.':'Trade berries and silvergrass with Mei.',
   board:'Read the bounty beside the caravan. Mei needs her pack back.',
   track1:'Search west of the caravan for a scrap of red silk.',
   track2:'Follow the trail northwest. Inspect the second set of tracks.',
   den:'Confront the Red Sash thieves and recover Mei’s pack.',
   chest:'Open the three seals at dusk. You can wait at the chest.'
  })[o.id]
 }
 // Search only on a guide request. Use short, collision-tested steps to stop
 // within reach of an object, even when its centre is deliberately solid.
 function routeTo(r,o){
  const m=r.land,start={x:r.px,y:r.py,i:0,j:0,d:0},queue=[start],seen=new Set([0])
  const steps=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]
  const station=['lin','pot','mei','board'].includes(o.id),side=['lin','mei'].includes(o.id)?1:-1
  for(let k=0;queue.length&&k<3200;k++){
   let best=0
   for(let j=1;j<queue.length;j++)if(queue[j].cost<queue[best].cost)best=j
   const a=queue.splice(best,1)[0]
   // Stand beside each station so a roof or character cannot hide Wukong.
   const across=(a.x-o.x)*side
   if(dist(a,o)<=68&&(!station||across>=46&&a.y>=o.y-14)){
    const path=[]
    for(let t=a;t.prev;t=t.prev)path.push({x:t.x,y:t.y})
    return path.reverse()
   }
   for(const [u,v] of steps){
    const i=a.i+u,j=a.j+v,id=i*4096+j
    if(seen.has(id))continue
    const x=start.x+i*22,y=start.y+j*22
    if(m.solid(x,y)||m.solid((a.x+x)/2,(a.y+y)/2))continue
    seen.add(id)
    const d=a.d+(u&&v?31:22)
    queue.push({i,j,x,y,prev:a,d,cost:d+1.15*Math.hypot(x-o.x,y-o.y)})
   }
  }
  return []
 }
 function stop(r){
  r.localGoal=null;r.localJob=null;r.localPath=null
  if(r.travel){r.travel.auto=false;r.travel.path=null}
 }
 function go(r,job){
  const o=target(r,job)
  if(!o||!visible(r,o))return guide(r)
  stop(r);r.pin=null;r.action='';r.notice=0;r.localJob=job;r.localGoal=o
  r.localTimeout=Infinity;r.localPath=routeTo(r,o)
  r.travel.auto=r.localPath.length>0
  if(!r.travel.auto&&!inReach(r,o,76)){r.message='Walk closer and tap Guide again';r.notice=r.time+3}
  trailResume()
 }
 function steer(r){
  const a=r.travel,p=r.localPath

  while(p.length&&inReach(r,p[0],8))p.shift()
  if(!p.length||r.time>r.localTimeout){a.auto=false;return [0,0]}
  const v=p[0]
  if(v!==r.lastLocal){r.lastLocal=v;r.localTimeout=r.time+1.5}
  return [v.x-r.px,v.y-r.py]
 }
 function prompt(r){
  if(!available(r))return ''
  if(r.localGoal?.patch!=null&&!ready(r,r.localGoal))stop(r)
  if(r.localGoal){
   if(inReach(r,r.localGoal,76))return r.localGoal.action
   return r.travel.auto?'Stop walking':'Guide me'
  }
  return near(r)?.action||''
 }
 function action(r){
  if(!available(r))return false
  const o=r.localGoal||near(r)
  if(!o)return false
  if(inReach(r,o,76)){visit(r,o);return true}
  if(r.travel.auto)r.travel.auto=false
  else go(r,r.localJob)
  return true
 }
 function save(r){
  if(freeMode)return
  saveQuest(r);walletView()
 }
 function mark(r,id){
  if(!has(id))r.collected.push(id)
 }
 function card(r,icon,over,title,copy,options,back){
  trailPause()
  panel.innerHTML='<section class="campCard"><header><span></span><div><small></small><h2></h2></div></header><p></p><div class="jobs"></div></section>'
  const box=panel.firstChild
  box.querySelector('header span').innerHTML=picture(icon)
  box.querySelector('small').textContent=over
  box.querySelector('h2').textContent=title
  box.querySelector('p').textContent=copy
  for(const [name,fn,icon,note] of options){
   const b=document.createElement('button')
   b.disabled=!fn
   b.innerHTML=(icon!=null?picture(icon):'')+'<span>'+esc(name)+(note?'<small>'+esc(note)+'</small>':'')+'</span>'+(fn?' ›':' ✓')
   b.onclick=fn;box.lastChild.append(b)
  }
  const exit=document.createElement('button')
  exit.textContent=back?'Back to guide':'Return to trail'
  exit.className='campBack';exit.onclick=back||trailResume;box.append(exit)
  panel.scrollTop=0
 }
 function picture(i){return '<i class="campArt" style="clip-path:inset(0 0 '+(i<6?7:0)+'%);background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>'}
 function guide(r){
  if(!available(r))return
  const range=o=>Math.round(Math.hypot(r.px-o.x,r.py-o.y)/unitsPerMetre)+' m'
  const jobs=names.map((name,i)=>{
   const o=target(r,i),done=has(flags[i])
   return [name,done?null:()=>go(r,i),[4,5,7][i],done?'Complete':o.name+' · '+range(o)]
  })
  const left=Object.values(r.land.wild.local).filter(o=>o.patch!=null&&ready(r,o)).length
  jobs.push(['Camp & gathering',()=>services(r),0,left+'/6 fresh patches · Trade or brew'])
  if(r.localGoal||near(r))jobs.push(['Track main story',()=>{stop(r);trailResume();GuidingWind.blow(r)}])
  card(r,1,'Southern Foothills · '+count()+'/3','Trail guide',freeMode?'Practice · Items and rewards stay in this replay.':'Choose a stop to walk there. Drag to take over.',jobs)
 }
 function services(r){
  const b=bag(r),opts=[['Visit Mei',()=>go(r,'mei'),0,b.copper+' copper'],['Cooking pot',()=>go(r,'pot'),3,has(140)?'Brew a tonic':'Learn the recipe from Lin']]
  for(let i=0;i<2;i++){
   const o=fresh(r,i)
   opts.push([i?'Find silvergrass':'Find jujubes',o?()=>go(r,o.id):null,i?2:1,o?'Nearest fresh patch':freeMode?'Picked · returns tomorrow':restock(r)?'Picked · log a habit tomorrow':'Restock with a daily habit'])
  }
  card(r,0,'Southern Foothills','Camp & gathering','Your bag holds '+b.berries+' berries, '+b.grass+' grass and '+b.tonic+' tonics.',opts,()=>guide(r))
 }
 function trade(r,line){
  const b=bag(r)
  function deal(id,price){
   if(price>0&&b.copper<price)return trade(r,'You need more copper.')
   if(price<0&&!b[id])return trade(r,'You have none to sell.')
   b.copper-=price;b[id]+=price>0?1:-1
   save(r);trade(r,price>0?'Bought one.':'Sold one.')
  }
  card(r,0,'Mei’s caravan','Trade supplies',(line?line+' ':'')+b.berries+' berries · '+b.grass+' grass · '+b.copper+' copper',[
   ['Buy berry · 4 copper',()=>deal('berries',4)],['Buy grass · 3 copper',()=>deal('grass',3)],
   ['Sell berry · +2 copper',()=>deal('berries',-2)],['Sell grass · +2 copper',()=>deal('grass',-2)],
   ['Back to Mei',()=>visit(r,r.land.wild.local.mei)]
  ])
 }
 function visit(r,o){
  if(!visible(r,o)||!inReach(r,o,76))return
  const b=bag(r)
  stop(r)
  const next=i=>['Guide to '+target(r,i).name,()=>go(r,i)]
  const page=(i,title,text,opts,icon=o.art??5)=>card(r,icon,names[i],title,text,opts)
  if(o.patch!=null){
   const grass=o.patch%2,n=grass||!has(148)?1:2
   b.picked[o.patch]=key();b[grass?'grass':'berries']+=n
   save(r)
   return card(r,o.art,'Fresh harvest',grass?'Silvergrass +1':'Jujube '+(n===2?'berries +2':'berry +1'),
    (n===2?'The cicada doubles your harvest. ':'')+'You have '+many(b.berries,'berry','berries')+' and '+many(b.grass,'blade')+' of silvergrass. One of each makes a tonic. '+(freeMode?'This patch regrows tomorrow.':'Log a habit on a later day to regrow this patch.'),[has(140)&&!has(141)?next(0):['Camp & gathering',()=>services(r)]])
  }
  switch(o.id){
  case 'lin':
   if(has(140))return page(0,o.name,'“One red berry, one blade of silvergrass. Simmer them together until the broth shines.”',[next(0)])
   return page(0,o.name,'“A little climber has gone hoarse calling for his troop. Bring a jujube berry and a blade of silvergrass to my pot. We’ll split the brew.”',[
    ['Learn the recipe',()=>{mark(r,140);save(r);go(r,0)},8,'Reward · 8 copper and a tonic']])
  case 'pot':
   if(!has(140))return page(0,'Cooking pot','Ask Lin to teach you her recipe first.',[next(0)])
   if(!b.berries||!b.grass)return page(0,'Cooking pot',detail(r,o),[next(0),['Supplies',()=>services(r)]])
   return page(0,'Cooking pot',detail(r,o),[['Brew tonic',()=>{
    if(!b.berries||!b.grass)return
    b.berries--;b.grass--;b.tonic++
    const first=!has(141)
    if(first){mark(r,141);b.copper+=8}
    save(r)
    page(0,first?'A clear voice':'Tonic brewed',(first?'The little monkey calls out. His troop answers from the ridge!\n+8 copper · ':'')+'+1 tonic · Restores 35 HP. You can brew again with Lin’s recipe.',[['Trail guide',()=>guide(r)]],8)
   },8,'1 berry + 1 silvergrass · 35 HP']])
  case 'board':
   if(has(146))return page(1,'Bounty paid','Mei’s caravan is trading again.',[['Visit Mei',()=>go(r,'mei')]])
   if(has(142))return page(1,'Bounty accepted',detail(r,target(r,1)),[next(1)])
   return page(1,'Missing caravan pack','“Red Sash thieves took my pack. Look for tracks west of camp. Bring it back for 15 copper and a ginseng root.” — Mei',
    [['Accept bounty',()=>{mark(r,142);save(r);go(r,1)}]])
  case 'track1':case 'track2':{
   const first=o.id==='track1'
   return page(1,o.name,first?'Red silk caught on a thorn. Two sets of prints turn northwest through the grass.':'The prints deepen where the thieves lifted the pack. You hear voices beyond the logs.',
    [[first?'Follow the prints':'Find the hideout',()=>{mark(r,first?143:144);save(r);go(r,1)}]])
  }
  case 'den':
   return page(1,'Red Sash hideout','Two thieves guard Mei’s pack. If you retreat, you can challenge them here again.',[['Fight thieves',()=>{
    const foes=roamFoes(2,36)
    foes.forEach((f,i)=>{f.x=o.x+(i?44:-44);f.y=o.y-12})
    save(r);panel.innerHTML='';active=true;last=performance.now()
    engageRoam(r,{cx:o.x,cy:o.y,name:'Red Sash bandits',redSash:true,foes});focusHUD()
   }]])
  case 'mei':{
   const opts=[]
   if(has(145)&&!has(146))opts.push(['Return the pack',()=>{
    if(has(146))return
    mark(r,146);b.copper+=15;b.ginseng++;save(r)
    page(1,'Bounty paid','“Every parcel is here. Even the little packet of seeds!”\n+15 copper · +1 ginseng root',[['Visit Mei',()=>visit(r,o)]])
   }])
   if(!has(148))opts.push([has(147)?'Repeat the clue':'Ask about the cicada',()=>page(2,'Mei’s clue','“A singing chest lies under the western cherry tree. At dusk the sun slips away, the cicada sings, then the moon rises.”',[
    ['Seek the chest',()=>{mark(r,147);save(r);go(r,2)}]],7)])
   opts.push(['Trade supplies',()=>trade(r)])
   return card(r,0,'Southern Foothills','Mei’s caravan',has(145)&&!has(146)?'“You found my pack!”':'“Silvergrass for the trail? Or perhaps a secret?”',opts)
  }
  case 'chest':{
   function lock(i=0,miss=false){
    const symbols=['Sun','Cicada','Moon']
    page(2,'The singing lock','“First the sun slips away. Then the cicada sings. Last the moon rises.”\n'+(miss?'The seals reset. Try again.':symbols.slice(0,i).join(' → ')||'Touch the three seals in order.'),[2,0,1].map(j=>[symbols[j],()=>{
     if(j!==i)return lock(0,true)
     if(i<2)return lock(i+1)
     mark(r,148);save(r)
     page(2,'Golden Cicada','The jade wings hum. You now gather one extra berry from every jujube bush.',[['Visit Mei',()=>go(r,'mei')]],7)
    }]))
   }
   if(mountainTime.hour>=17&&mountainTime.hour<20)return lock()
   return page(2,'Silent until dusk','The seals awaken between 5 and 8 in the evening.',[['Rest until dusk',()=>{mountainTime.set('dusk');lock()}]])
  }
  }
 }
 function afterFight(r,won){
  if(won){mark(r,145);r.message='Pack recovered · Return to Mei'}
  else r.message='Regroup · Retry at the hideout'
  r.localJob=1;r.localGoal=target(r,1);r.action=''
 }
 return {roads,available,art,setup,ground,draw,sync,near,guide,action,prompt,detail,steer,stop,afterFight,count}
})()

const satchel=(()=>{
 const box=$('satchel'),ui=$('satchelHost').attachShadow({mode:'open'})
 ui.append($('satchelTemplate').content.cloneNode(true))
 const get=id=>ui.getElementById(id),wallet=()=>db.satchel
 const categories=['All','Gear','Herbs','Quest']
 let tab=0,selected='',resume=null,items=[]
 // SATCHEL WORDS. Where things are, by landmark. If a camp, road or plant moves, check its line here too.
 const NEEDED_MAX=3                       // how many lines "Needed now" may have; the rest wait under Quest
 const herbs=[
  ['berries','Jujube Berries',7,'',10,5,'A small snack. Also half of Lin’s tonic.','Pick them from the bushes around the start camp, or buy them.'],
  ['lingzhi','Mountain Lingzhi',1,'jade',25,10,'A red mushroom for a medium wound.','You can buy it here.'],
  ['ginseng','Ginseng Root',4,'green',40,15,'A bitter root. The strongest herb you can buy.','You can buy it here. Mei gives you one for her stolen pack.']
 ]
 const CAMP_AT=['West of the start camp. Follow the black smoke.','At the west end of the road, past Smoldering Foothill.','Straight north of the Hollow Grove.','North-east of the Timber Quarry, where the road ends.']
 const COURTS=[[120,'Peach Court, in the River Hamlet'],[124,'Bamboo Court, south-east of Jade Falls'],[129,'Pine Court, in the north-west pines'],[130,'Blossom Court, in the far north snow']]
 const SEALED='Over the river. The bridges are still sealed.'
 // Everything that belongs in the satchel. count = how many he has, need = how many are wanted.
 // now = his quest or a job he took wants it, find = it is still out there. The rest is simply in the bag.
 function inventory(){
  const cp=db.checkpoint
  const story=run?.land?.route&&!freeMode?run:cp?.level===0?cp:null
  const ids=Array.isArray(story?.collected)?story.collected:[]
  const have=i=>ids.includes(i),sum=a=>a.filter(have).length
  const out=[],camps=!!story?.fighter&&!!db.fighter&&!freeMode,sealed=camps&&!db.bridges
  // what = what it is for, where = where to find it, use = what to do once he has it
  function quest(key,name,icon,rank,count,need,what,where,use,now){
   const short=count<need
   out.push({key,name,icon,rank,count,need,desc:what,where,hint:short?where:use,now:short&&!!now,find:short&&!now,category:'Quest'})
  }
  // The raft parts leave the bag once the raft is built.
  if(db.fighter&&!freeMode&&!db.fighter.built&&!have(112))for(const o of Fighter.camps){
   const got=db.fighter.materials.includes(o.item)
   if(got||camps)quest('fort'+o.id,o.item,25+o.id,'jade',+got,1,'One of four parts for the raft. The camp’s leader has it.',o.name+'. '+CAMP_AT[o.id],'Collect all four, then build the raft at the river landing.',o.id===db.fighter.materials.length)
  }
  if(story){
   if(!story.fighter&&story.wave===1&&have(101)&&!have(112)){
    quest('reeds','River Reeds',2,'',sum([80,81]),2,'They tie the raft together.','On the south bank of the river, either side of the main bridge.','Take them to the landing, just west of the bridge.',true)
    quest('log','Fallen Timber',3,'',+have(82),1,'Dry wood for the raft.','By the trees, south of the main bridge.','Take it to the landing, just west of the bridge.',true)
   }
   if(have(140)&&!have(141)&&wallet().berries&&wallet().grass)out.push({key:'brew',name:'Lin’s Tonic',need:1,count:0,now:true,category:'Quest',desc:'You have a berry and a blade of silvergrass.',where:'Brew them in the pot at the start camp.'})
   if(!have(146))quest('sashPack','Mei’s Stolen Pack',16,'',+have(145),1,'Mei pays 15 copper and a ginseng root for it.',
    !have(142)?'Read the bounty board at the start camp.':have(144)?'The bandit camp, north-west of the start camp.':'Follow the tracks west of the start camp.','Take it back to Mei at the start camp.',have(142))
   if(!have(31)){const n=sum([40,41,42,43,44]);quest('peaches','Golden Peach',0,'celestial',n,5,'The troop lost five. They open the storehouse.','All around the monkey village, east of the start camp.','Take all five to the storehouse in the monkey village.',n)}
   if(!have(123)){const n=sum([121,122]);quest('mint','River Mint',13,'green',n,2,'Two sprigs heal the limping scout by the main bridge.',
    have(121)?sealed?SEALED:'North bank, west of the main bridge, by the cherry tree.':'South bank, just west of the main bridge. Look for blue flowers.','Take it to the scout, just east of the bridge on the south bank.',n||run?.pin?.kind==='herb')}
   const jade=sum(jadeIds)
   if(jade===4)quest('jade','Jade Crown',15,'jade',1,1,'The restored crown of the troop.','','Its 5% power blessing is always on.')
   else quest('jade','Jade Fragment',5,'jade',jade,4,'Four pieces make the Jade Crown: +5% power.',sealed?SEALED:COURTS.find(([id])=>!have(id))[1]+'.','')
   quest('shard','Birthplace Stone Shard',5,'celestial',+have(32),1,'A keepsake from the stone you were born from.','West of Smoldering Foothill. Step on the marks in the order they shine.','Visit the pale flame beside the stone after dusk.')
   if(!have(148))quest('cicada','Golden Cicada',23,'celestial',0,1,'Gives one extra berry every time you pick jujubes.',have(147)?'In the chest under the western cherry tree. It opens at dusk.':'Ask Mei at the start camp about the cicada.','',have(147))
   else quest('cicada','Golden Cicada',23,'celestial',1,1,'Gives one extra berry every time you pick jujubes.','','Always working. Nothing to do.')
   quest('recipe','Lin’s Recipe',19,'jade',+have(140),1,'One berry and one blade of silvergrass make a tonic.','Ask Herbalist Lin at the start camp.','Brew at the pot in the start camp.')
   if(have(103)||have(45))quest('tablet','Water Curtain Tablet',6,'',1,1,'The order of the lanterns at Jade Falls.','','Sun first, then moon, then star.')
   if(!have(66)&&have(64))quest('net','Fishing Net',6,'',+have(65),1,'Old Fisher lost it.','South bank of the river, west of the main bridge.','Take it back to Old Fisher by the bridge.',true)
   if(have(107)&&story.wave>7)quest('seal','Crescent Seal',8,'jade',1,1,'A keepsake from the shrine trial.','','A memory. Nothing to do.')
  }
  const tonicJob=!!story&&have(140)&&!have(141)
  for(const [key,name,icon,rank,heal,price,desc,where] of herbs)
   out.push({key,name,icon,rank,heal,price,desc,where,category:'Herbs',count:wallet()[key],...(key==='berries'&&tonicJob&&!wallet().berries?{now:true,need:1}:{})})
  out.push({key:'grass',name:'Silvergrass',icon:18,rank:'green',category:'Herbs',count:wallet().grass,desc:'Half of Lin’s tonic. The other half is a berry.',where:'Cut it around the start camp, or buy it from Mei.',...(tonicJob&&!wallet().grass?{now:true,need:1}:{})})
  out.push({key:'tonic',name:'Lin’s Tonic',icon:24,rank:'jade',category:'Herbs',count:wallet().tonic,heal:35,desc:'One berry and one blade of silvergrass, brewed together.',where:have(140)?'Brew it in the pot at the start camp.':'Ask Herbalist Lin at the start camp for the recipe.'})
  const n=habitsDone()
  gear.forEach((list,slot)=>{
   let next=false
   list.forEach(([,need,value],index)=>{
    const name=Gear.name(gearSlots[slot],index),have=index<=WukongHabitProgression.loadoutCap(gearSlots[slot],n,db.wins,true,Gear.gifts())
    if(!have&&index>WukongHabitProgression.getMaxGearIndex(db.wins,gearSlots[slot])||!slot&&!index||next)return   // bare fists are not a thing in a bag
    next=!have                                              // one step ahead is enough
    out.push({key:'gear'+slot+index,name,icon:slot?11:index<2?9:10,rank:index>=4?'celestial':index>=2?'jade':'',
     slot,index,category:'Gear',count:+!next,left:need-n,desc:(slot?'Armour':'Weapon')+' · +'+value+(slot?' maximum HP':' attack'),where:next?'Opens at '+many(need,'habit check')+'.':''})
   })
  })
  return out
 }
 function art(i){
  if(i>=25&&i<=28)return '<i class="art" aria-hidden="true" style="background-image:url(art/fort-details.webp);background-size:400% 300%;background-position:'+(i-25)*100/3+'% 100%"></i>';if(i>=16)return '<i class="art" aria-hidden="true" style="background-image:url(art/foothill-camp.webp);background-size:300% 300%;background-position:'+(i-16)%3*50+'% '+Math.floor((i-16)/3)*50+'%"></i>'
  return '<i class="art" aria-hidden="true" style="--x:'+(i%4)*100/3+'%;--y:'+Math.floor(i/4)*100/3+'%"></i>'}
 function tile(o,qty=false){
  const worn=o.slot!=null&&equipped(o.slot,true)===gear[o.slot][o.index]
  return '<span class="tile '+o.rank+'">'+art(o.icon)+(qty&&(o.heal||o.count>1||worn||o.need>1)?'<span class="qty">'+(worn?'✓':o.need>1?o.count+'/'+o.need:'×'+o.count)+'</span>':'')+'</span>'
 }
 function inField(){return !!(resume&&resume===run&&run.travel&&!freeMode)}
 // A thing he has none of never shows its picture, only how many are wanted (Hayden's rule).
 const amount=o=>o.need?o.count+'/'+o.need:o.slot!=null?o.left:o.count
 const face=(o,qty)=>o.count?tile(o,qty):'<span class="tile none"><b>'+amount(o)+'</b></span>'
 function row(o,on){
  return '<button class="row'+(o.now?' now':'')+'" aria-pressed="'+on+'" data-key="'+o.key+'">'+(o.count&&o.now?tile(o):'')+'<span class="say"><b>'+o.name+'</b><small>'+o.where+'</small></span><span class="count">'+
   (o.price&&!o.now?o.price+' copper':o.need?o.count+'/'+o.need:o.slot!=null?o.left+' to go':'')+'</span></button>'
 }
 function render(msg,reset=false){
  items=inventory()
  const mine=items.filter(o=>tab===0||o.category===categories[tab])
  const now=mine.filter(o=>o.now).slice(0,tab?99:NEEDED_MAX),bag=mine.filter(o=>o.count&&!now.includes(o)),rest=tab?mine.filter(o=>!o.count&&!now.includes(o)):[]
  const more=tab?0:items.filter(o=>o.find&&!o.count).length
  const visible=[...now,...bag,...rest],o=visible.find(q=>q.key===selected)||visible[0]
  selected=o?.key||''
  const grid=get('grid'),oldY=grid.scrollTop,head=t=>'<h3>'+t+'</h3>'
  get('money').textContent=wallet().copper
  ui.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-selected',i===tab))
  grid.innerHTML=(now.length?head('Needed now')+now.map(q=>row(q,q===o)).join(''):!tab?window.EasyStart?.bagLine()?head('What comes next')+'<p class="calm">'+EasyStart.bagLine()+'</p>':head('Needed now')+'<p class="calm">Your quest needs no items right now.</p>':'')+
   (bag.length?head('In your bag'):'')+bag.map(q=>'<button class="item" aria-pressed="'+(q===o)+'" data-key="'+q.key+'" aria-label="'+q.name+', '+q.count+'">'+tile(q,true)+'<span class="name">'+({shard:'Stone Shard',tablet:'Tablet Note'}[q.key]||q.name.replace('Waterproof','Water\u00adproof'))+'</span></button>').join('')+
   (rest.length?head(['','Next','Get more','Still to find'][tab])+rest.map(q=>row(q,q===o)).join(''):'')+
   (more?'<button class="row more" data-tab="3"><span class="say"><b>Still to find on the mountain</b></span><span class="count">'+more+' ›</span></button>':'')
  grid.scrollTop=reset?0:oldY
  const use=get('use'),buy=get('buy')
  get('picture').innerHTML=o?face(o):art(6)
  get('title').textContent=o?.name||'Nothing here yet'
  get('rarity').textContent=o?(o.count?({celestial:'Celestial',jade:'Spirit',green:'Fine','':'Common'})[o.rank]+' · '+(o.category==='Quest'?'Quest item':o.category):o.category==='Gear'?'Locked':'Not in your bag'):'Empty'
  get('desc').textContent=o?.desc||'Things you pick up on Flower-Fruit Mountain are kept here.'
  use.hidden=!o||!(o.heal&&o.count||o.category==='Gear'&&!window.EasyStart?.bagLine())   // nothing to change into yet: no button
  buy.hidden=!o?.price
  let effect=o?.hint||o?.where||''
  if(o?.heal&&o.count){
   const field=inField()
   effect='Heals '+o.heal+' HP · '+o.count+' in bag'+(field?' · '+run.hp+' / '+stats.hp+' HP':' · Use while exploring')
   use.textContent=field&&run.hp>=stats.hp?'Full HP':'Use one'
   use.disabled=!field||run.hp>=stats.hp
   if(field&&Fighter.blocked(run)){use.disabled=true;use.textContent=run.fighter.drinks>=brewLimit()?'No brews left':Math.ceil(run.fighter.wait)+'s'}
  }else if(o?.heal)effect='Heals '+o.heal+' HP. '+o.where
  else if(o?.category==='Gear'){
   if(o.count)effect=equipped(o.slot,true)===gear[o.slot][o.index]?'You are wearing this.':'Change into it at a Camp Shrine.'
   use.textContent='Open loadout';use.disabled=false
  }
  if(o?.price){buy.textContent='Buy · '+o.price+' copper';buy.disabled=wallet().copper<o.price}
  get('effect').textContent=msg||effect
 }
 function sync(){
  const button=$('packField')
  button.hidden=!(active&&run?.travel&&run.land?.route&&!freeMode&&!run.vista&&!run.travel.full)
 }
 function open(){
  if(box.open||db.wins!==0)return
  if(location.hash==='#game'&&(!active||!run?.travel||!run.land.route||freeMode||run.vista||run.travel.full))return
  resume=active?run:null
  if(resume){active=false;keys.clear();drag=null}
  tab=0;selected=''
  render('',true);box.showModal()
  get('grid').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 function close(){
  if(!box.open)return
  box.close()
  if(resume&&resume===run&&location.hash==='#game'){
   last=performance.now();active=true
   deck();paint();focusHUD()
  }
  resume=null
 }
 function commit(msg){
  if(inField())saveQuest(run)
  else persist()
  walletView()
  render(storageProblem?'Could not save. Export a backup in Settings.':msg)
 }
 function current(){return items.find(o=>o.key===selected)}
 get('buy').onclick=()=>{
  const o=current(),w=wallet()
  if(!o?.price||w.copper<o.price)return
  w.copper-=o.price;w[o.key]++
  commit(o.name+' +1 · '+w[o.key]+' in bag · Heals '+o.heal+' HP')
 }
 get('use').onclick=()=>{
  const o=current(),w=wallet()
  if(!o||get('use').disabled)return
  if(o.heal){
   if(Fighter.blocked(run)||!inField()||!w[o.key]||run.hp>=stats.hp)return
   const gain=Math.min(stats.hp-run.hp,o.heal)
   run.hp+=gain;w[o.key]--;if(run.fighter)Fighter.drink(run)
   if(w[o.key]===0&&w.pin===o.key)w.pin=null
   commit('+'+gain+' HP · '+run.hp+' / '+stats.hp+' HP · '+w[o.key]+' remaining')
  }else if(o.category==='Gear'){
   close();LoadoutSheet.open(gearSlots[o.slot],o.index)
  }
 }
 ui.querySelector('nav').innerHTML=categories.map((n,i)=>'<button role="tab">'+(i?art([0,10,1,6][i]):'<span class="all"><b></b><b></b><b></b><b></b></span>')+n+'</button>').join('')
 ui.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{tab=i;selected='';render('',true)})
 get('grid').onclick=e=>{
  const {key,tab:to}=e.target.closest('button')?.dataset||{}
  if(to){tab=+to;selected='';return render('',true)}
  if(key){selected=key;render();get('grid').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 }
 box.oncancel=e=>{e.preventDefault();close()}
 get('close').onclick=close
 // The existing pause panel doubles as the battle kit. Only consume owned
 // supplies here. Do not open the store or replace the pre-fight checkpoint.
 function battlePanel(r){
  const cap=brewCap(r),left=brewsLeft(r)
  const kit=document.createElement('div')
  kit.id='battleKit'
  kit.innerHTML='<b>'+r.hp+' / '+stats.hp+' HP · '+r.combat.aura.label+'</b>'+
    '<p>Camp brews · '+left+' / '+cap+' left · Rucksack supplies heal separately'+(r.fighter?.wait?' · Brew ready in '+Math.ceil(r.fighter.wait)+'s':'')+'</p>'
  const stock=inventory().filter(o=>o.heal&&o.count)
  if(!stock.length)kit.insertAdjacentHTML('beforeend','<span>Bring herbs or a tonic from the Rucksack.</span>')
  for(const o of stock){
   const b=document.createElement('button')
   b.textContent=o.name+' ×'+o.count+' · +'+o.heal+' HP'
   b.disabled=r.hp>=stats.hp
   b.onclick=()=>{
    if(active||run!==r||r.travel||freeMode||!r.combat||!wallet()[o.key]||r.hp>=stats.hp)return
    r.hp=Math.min(stats.hp,r.hp+o.heal)
    if(--wallet()[o.key]===0&&wallet().pin===o.key)wallet().pin=null
    if(r.fighter)saveQuest(r);else persist();menu()
   }
   kit.append(b)
  }
  panel.append(kit)
 }
 // The small card when something for a quest is picked up: what it is, how many are left and what for.
 let gotTimer=0
 function got(key){
  const o=!freeMode&&inventory().find(q=>q.key===key)
  if(!o||!o.count)return false
  let card=$('gotItem')
  if(!card){card=document.createElement('div');card.id='gotItem';card.setAttribute('role','status');$('field').append(card)}
  const left=o.need-o.count
  card.innerHTML=tile(o).replace(/ aria-hidden="true"/,'')+'<div><b>+1 '+o.name+'</b><small>'+(left>0?left+' to go. ':'')+(left>0?o.where:o.hint)+'</small></div>'
  card.classList.remove('show');void card.offsetWidth;card.classList.add('show')
  clearTimeout(gotTimer);gotTimer=setTimeout(()=>card.classList.remove('show'),GOT_SHOWS*1000)
  return true
 }
 return {open,close,sync,battlePanel,got}
})()

draw();route();requestAnimationFrame(frame)
// Offline support and Home Screen install. Only works when served over http(s).
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{})
navigator.storage?.persist?.().catch(()=>{})
setInterval(()=>{if(db.days[key()]!==day){satchel.close();modal.close();draw()}},15000)

;window.addEventListener('wv:roadAward',()=>{if(!active)draw()})
