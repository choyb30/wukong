// Travelling between the shrines of Map 1 (Hayden's pick, 2026-12-26: the walks back were up to 73 seconds of empty road).
// Every shrine and camp fire he has walked past can be tapped on the Map. The three prayer shrines still have to be lit.
// The way there: mist closes round him. Once Subhuti has taught him (quest 8) he rides there on his cloud.
// The marks on the map and the tap are in bird-map.js, `explore` and `walkView` in app.js call `tick` and `lift`.
// Save: `db.stops`, the names of the places he has been to. Test: tools/shrine-travel-test.js.
const ShrineTravel=(()=>{
 // ===== SHRINE TRAVEL TUNING =====
 const NEAR=480                       // this close to a shrine and it counts as visited (map steps)
 const UP=.75,HOLD=.2,DOWN=.8         // seconds: up into the mist, hidden in it, down again
 const RISE=300                       // how high he goes on his cloud
 const CLOUD=[118,-4,40]              // the cloud: size, how far its middle lies beside and below him
 // Short names for the map; a place without one shows only its mark.
 const SHORT={'the Hollow Grove Shrine':'Grove Shrine','the Red Ridge Shrine':'Ridge Shrine','the Waterfall Shrine':'Waterfall Shrine','the Lingtai Path Shrine':'Path Shrine','the Snowline Shrine':'Snowline Shrine','the North Road Shrine':'North Road Shrine','the Snow Camp Shrine':'Snow Camp Shrine','the Ice Cave Shrine':'Ice Cave Shrine','the Crimson Arbor Shrine':'Arbor Shrine','the Emerald Fang Shrine':'Fang Shrine'}
 // ================================
 const here=r=>!!window.LoadoutSheet&&!!r?.land?.wild&&r.land.id===0&&!r.ravine&&!r.hall&&!r.subzone&&!r.den&&!r.mini
 const prayer=(r,s)=>r.land.shrines.some(t=>t.x===s.x&&t.y===s.y)
 // Everything he can travel to besides the prayer shrines, with the names LoadoutSheet gives them.
 const list=r=>here(r)?LoadoutSheet.shrines(r).filter(s=>!prayer(r,s)):[]
 // A finished mountain has every shrine open. Replays and test links keep their own list and save nothing.
 const all=()=>db.wins>0||!!mountainReplay?.home
 const own=r=>{if(freeMode||mountainReplay)return r.beenTo||=[];older(r);return db.stops||[]}
 const open=(r,s)=>all()||own(r).includes(s.name)
 const count=r=>list(r).filter(s=>open(r,s)).length+r.land.shrines.filter(t=>r.collected.includes(t.id)).length
 // A save from before this: places he has already uncovered on the map count, but nothing beyond a sealed river.
 function older(r){
  if(freeMode||mountainReplay||db.stops||!db.seen)return   // the explored map comes first (bird-map.js)
  const river=r.land.wild.bridge.y
  db.stops=list(r).filter(s=>BirdMap.seen(s)&&(db.bridges||s.y>river)).map(s=>s.name)
 }
 let used=false,mist=null,wait=0
 // Called for every step on the map. True while he is on his way: then nobody else moves him.
 function tick(r,dt){
  if(r.flight)return fly(r,dt)
  if(!here(r)||(wait-=dt)>0)return false
  wait=.25;if(!own(r)||!db.seen&&!freeMode&&!mountainReplay)return false
  for(const s of list(r))if(!open(r,s)&&Math.hypot(s.x-r.px,s.y-r.py)<NEAR){
   own(r).push(s.name)
   if(!(r.notice>r.time)){r.message=s.name[0].toUpperCase()+s.name.slice(1)+' · Travel unlocked';r.notice=r.time+3}
   if(!freeMode&&!mountainReplay)persist()
  }
  return false
 }
 const busy=r=>!!(r.fighter?.locked||r.flight||r.trial?.count!=null&&r.subzone)
 // Tapped on the map. A lit prayer shrine sets him down in its yard, any other one in front of it.
 function go(r,s){
  if(busy(r))return
  if(!(s.id?r.collected.includes(s.id):open(r,s))){r.message='Visit '+(s.title||s.name)+' to unlock travel';r.notice=r.time+2;return}
  const to=s.id?{x:s.x,y:s.y+50}:shrineSpot(r,s)
  southCamp.stop(r);r.travel.path=null;r.travel.auto=false;r.companion=null;r.trial=null;r.action='';r.wind=null;r.dodge=null;r.punch=null
  used=true;r.flight={t:0,x:to.x,y:to.y,name:s.title||s.name,cloud:Abilities.knows(6)}
  if(!mist){mist=document.createElement('div');mist.className='travelMist';document.body.append(mist)}
 }
 const ease=k=>k*k*(3-2*k),part=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
 function fly(r,dt){
  const f=r.flight;f.t+=Math.min(dt,.05)
  if(f.t>=UP&&!f.moved){
   f.moved=true;r.px=r.x=f.x;r.py=r.y=f.y;r.lastStepX=r.lastStepY=null;r.stepPrints=[];r.stepSparks=[]
   r.message='☁ '+f.name[0].toUpperCase()+f.name.slice(1);r.notice=r.time+3;saveQuest(r)
  }
  r.time+=dt;r.fxTime+=dt;r.walk=0
  mist.style.opacity=f.t<UP+HOLD?ease(part(f.t,UP*.35,UP)):1-ease(part(f.t,UP+HOLD,UP+HOLD+DOWN*.7))
  if(f.t>=UP+HOLD+DOWN){r.flight=null;mist.style.opacity=0}
  return true
 }
 // How far above the ground he is drawn, with his cloud under him.
 function lift(r,g,cy){
  const f=r.flight;if(!f?.cloud)return 0
  const up=f.t<UP?(f.t/UP)**2:(1-part(f.t,UP+HOLD,UP+HOLD+DOWN))**2,h=RISE*up
  if(up>.002)AbilityArt.ride(g,200+CLOUD[1],cy-h+CLOUD[2],CLOUD[0])
  return h
 }
 return {tick,go,list,open,count,lift,here,SHORT,get used(){return used}}
})()
window.ShrineTravel=ShrineTravel
