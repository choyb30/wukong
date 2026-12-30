// What the better gear does in a fight, and the gear that is a gift instead of earned with habits (Hayden, 2026-12-30).
// Names, habits needed, attack and defence of every piece: LOADOUT in habit-progression-addon.js. The sheet: loadout-sheet.js.
// Tiers count from 0 here: 3 is the fourth tier (T4), 4 the last one (T5). A T5 piece keeps what its T4 did.
const Gear=(()=>{
 // ===== GEAR TUNING =====
 const RUN=[1.2,2,3.5]         // boots: speed × after a perfect dodge, seconds with the T4 pair, seconds with the T5 pair
 const REST=1                  // trousers: seconds until a second roll is a rested one (DODGE_REST, 1.2, without them)
 const FINISH=1.2              // gauntlets: damage × of the fourth hit
 const BREW=10                 // belt: extra health from each brew
 const MAIL=[.65,1,2]          // chest: damage × of the first blows of a fight, how many with T4, how many with T5
 const QI=14                   // circlet: Qi for a perfect dodge (8 without it)
 const HEAVY=.75               // pauldrons: wait for the next Heavy ×
 const RISE=1.3                // Phoenix helmet: seconds nothing can hurt him after it saved him
 const JADE=3,GOLD=4           // the form he must have before jade and golden armour show on him (3 Warrior, 4 Monkey King)
 // =======================
 // Per slot: what the piece does, in numbers for one he owns and in words for one still locked.
 const PERKS={
  shoes:{3:['Perfect dodge: run faster for '+RUN[1]+' seconds','They run with you after a perfect dodge'],4:['Perfect dodge: run faster for '+RUN[2]+' seconds','They run even longer after a perfect dodge']},
  pants:{3:['You can roll again sooner','You can roll again sooner']},
  gloves:{3:['The last hit of a combo is '+Math.round(FINISH*100-100)+'% harder','The last hit of a combo is harder']},
  belt:{3:['Brews heal '+BREW+' more','Brews heal more']},
  chest:{3:['The first blow of a fight does a third less','Softens the first blow of a fight'],4:['The first two blows of a fight do a third less','Softens the first two blows of a fight']},
  head:{3:['Perfect dodge: '+QI+' Qi instead of 8','Perfect dodges give more Qi'],4:['Once a fight, a deadly blow leaves you at 1 health','Saves you once a fight']},
  shoulders:{3:['Your next Heavy is ready sooner','Your next Heavy is ready sooner']}
 }
 const perk=(slot,tier,open=true)=>{const p=PERKS[slot],t=p&&(p[tier]||tier>3&&p[3]);return t?t[open?0:1]:''}
 // ---- What it looks like (Hayden, 2026-12-30: no jade armour that early) ----
 // Strength still comes with habits. Before he is a Warrior a T4 piece is hardened bronze; it turns to jade when he evolves.
 // What the dragon kings gave him is worn underneath until he is the Monkey King.
 const FIRM={belt:'Studded'},given=(slot,tier)=>tier===4&&(freeMode||gifts()[slot]===4)&&WukongHabitProgression.GIFTS.includes(slot)
 const look=(slot,tier)=>slot==='weapon'?tier:Math.min(tier,formStage>=GOLD?4:formStage>=JADE?3:2)
 function name(slot,tier){
  const row=WukongHabitProgression.LOADOUT[slot],as=look(slot,tier)
  if(as===tier||given(slot,tier))return row[tier][0]
  const plain=row[as][0];return (tier>3?'Master-made ':(FIRM[slot]||'Hardened')+' ')+plain[0].toLowerCase()+plain.slice(1)
 }
 const icon=(slot,tier)=>given(slot,tier)?tier:look(slot,tier)
 const hidden=(slot,tier)=>given(slot,tier)&&look(slot,tier)<tier
 // The staff is his once the pillar is; the armour once the four kings have handed it over. `gearKept` = what a save wore before v184.
 const STAFF=5,ARMOUR=7        // steps of db.palace (palace-quests.js)
 function gifts(){
  const s=db.palace?.step||0,own={...(db.gearKept||{})}
  if(s>=STAFF)own.weapon=4
  if(s>=ARMOUR)own.shoes=own.chest=own.head=4
  return own
 }
 const cap=slot=>WukongHabitProgression.loadoutCap(slot,habitsDone(),db.wins,!freeMode,gifts())
 const worn=slot=>Math.min(db.loadout?.[slot]??0,cap(slot))
 // Given in the story, so he has it on at once instead of looking for a shrine.
 function dress(...slots){for(const k of slots)db.loadout[k]=4;refreshStats(true);if(run)run.hp=stats.hp}
 // Older saves on a later map keep what they had on, also where the rules for it have changed.
 function keepOld(x){
  if(x.gearKept&&typeof x.gearKept==='object'&&!Array.isArray(x.gearKept)){
   x.gearKept=Object.fromEntries(Object.entries(x.gearKept).filter(([k,v])=>WukongHabitProgression.LOADOUT[k]&&(v===3||v===4)))
   return
  }
  x.gearKept=x.wins>0?Object.fromEntries(Object.entries(x.loadout).filter(([,v])=>v>2)):{}
 }

 // ---- In a fight ----
 function tick(r,dt){
  if(r.travel){r.blows=0;r.risen=false;r.gust=0}
  else if(r.gust>0)r.gust-=dt
 }
 const pace=r=>r.gust>0&&!r.stone?RUN[0]:1
 function dodged(r){const t=worn('shoes');if(t>2)r.gust=RUN[t-2]}
 const rest=v=>worn('pants')>2?REST:v
 const dodgeQi=v=>worn('head')>2?QI:v
 const finish=step=>step===3&&worn('gloves')>2?FINISH:1
 const brew=v=>worn('belt')>2?v+BREW:v
 const heavyWait=v=>worn('shoulders')>2?v*HEAVY:v
 // Every blow that lands on him goes through here. Returns the damage that is left.
 function soften(r,damage){
  const t=worn('chest');r.blows=(r.blows||0)+1
  if(t>2&&r.blows<=MAIL[t-2]){damage=Math.ceil(damage*MAIL[0]);r.callout={text:name('chest',t).toUpperCase()+'!',col:'#d8e6ea',t:.8,x:r.x,y:r.y-40}}
  if(damage>=r.hp&&r.hp>0&&!r.risen&&worn('head')>3){
   r.risen=true;damage=r.hp-1;r.saved=true
   r.callout={text:'PHOENIX CROWN!',col:'#ffda64',t:1.3,x:r.x,y:r.y-40}
  }
  return damage
 }
 const safe=(r,v)=>{const s=r.saved;r.saved=false;return s?RISE:v}
 return {PERKS,perk,look,name,icon,hidden,gifts,cap,worn,dress,keepOld,tick,pace,dodged,rest,dodgeQi,finish,brew,heavyWait,soften,safe}
})()
window.Gear=Gear
