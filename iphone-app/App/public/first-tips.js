// One short tip the first time each thing comes up, instead of explaining it all at the start (Hayden, 2026-12-23).
// Each shows once per save and is remembered in db.tips. Moving and fighting are taught in the Misty Ravine,
// and the bridge seal explains itself, so neither has a tip here. The opening screens are in onboarding.js.
const FirstTips=(()=>{
 // TIPS TUNING
 const CHECK=500          // ms between looks at what is happening
 const HURT=.6            // the healing tips wait until he is below this share of his health
 const SHOP_NEAR=130      // how close to Mei's cart the shop tip comes up
 const FIGHT_SECONDS=7    // in a fight a tip leaves by itself, so it never sits on the action
 const walking=r=>!!r?.travel&&!r.subzone&&!r.hall&&!r.travel.full&&!r.vista&&!r.travel.auto
 const hurt=r=>r.hp>0&&r.hp<stats.hp*HURT
 // when: it is time to show it. used: the player has already done it, so the tip goes away.
 const TIPS=[
  {id:'brew',fight:true,text:'Hurt? Tap <b>Brew</b> to heal.',when:r=>!!r&&!r.travel&&!r.ravine&&hurt(r)&&!$('dBrew').disabled,used:r=>(r.fighter?.drinks||r.healsUsed||0)>0},
  {id:'sunder',fight:true,text:'Your first <b>Sunder Slam</b> is free. Tap it when they crowd you. After that, <b>habits</b> pay for it.',when:r=>HabitQi.free(r,'sunder')&&r.foes.length>0&&gameHUD.loadout().includes(15),used:()=>!!run?.fighter?.taste},
  {id:'moveHit',fight:true,text:'Hit <b>while you move</b>: one thumb steers, the other one taps.',when:r=>!!r&&!r.travel&&!r.ravine&&navigator.maxTouchPoints>1&&r.foes.length>0&&!!drag,used:r=>!!r.movedHit},
  {id:'counter',fight:true,text:'Enemies <b>hit back</b> after three blows in a row. Roll away, then strike while they are open.',when:r=>!!r&&!r.travel&&!!r.countered},
  // The first meeting with each kind of patrol mob.
  ...[['Scout','<b>Rusher.</b> He charges in a line. Step to the side.'],['Faker','<b>Faker.</b> He holds his blow. Wait for it, then dodge.'],
   ['Vanguard','<b>Shield.</b> Break it with a Heavy: hold, then let go.'],['Slinger','<b>Thrower.</b> Keep moving and reach him first.'],
   ['Captain','<b>Captain.</b> He cleaves, fakes, then charges. Beat him for copper.']].map(([kind,text])=>(
   {id:'mob'+kind,fight:true,text,when:r=>!!r&&!r.travel&&!!r.roam&&r.foes.some(f=>f.kindOf===kind)})),
  // Each ability, once the story has taught it (abilities.js). It goes into an empty slot by itself.
  ...Abilities.list.filter(k=>k!==15).map(k=>({id:'art'+k,
   get text(){return 'New ability: <b>'+Abilities.name(k)+'</b>. '+(k===14?'It has its own button at the top in a fight.':gameHUD.loadout().includes(k)?'It is ready in your next fight.':'Your two slots are full. In a fight, <b>hold a slot</b> to swap it.')},
   when:r=>!!r?.travel&&!r.hall&&!r.travel.full&&!r.travel.auto&&!r.ravine&&!!db.learned?.includes(k)})),
  {id:'satchel',text:'Hurt? Open your <b>Rucksack</b> in the red menu stamp and eat something.',when:r=>walking(r)&&hurt(r)&&db.satchel.berries+db.satchel.lingzhi+db.satchel.ginseng+db.satchel.tonic>0},
  {id:'pickup',text:'Things that <b>twinkle</b> can be picked up. Your <b>Rucksack</b> says what they are for and what else is out there.',when:r=>walking(r)&&r.time-r.pickupAt<.5},
  {id:'shop',text:'Mei <b>sells supplies</b>. Habits earn you copper. Buy food here or in your <b>Rucksack</b> to heal on the road.',when:r=>{const m=walking(r)&&r.land.wild?.local?.mei;return !!m&&inReach(r,m,SHOP_NEAR)}},
  {id:'loadout',text:'New gear is ready. Tap <b>his portrait</b> to put it on.',when:r=>walking(r)&&LoadoutSheet.canUpgrade()&&LoadoutSheet.atShrine(),used:()=>LoadoutSheet.shown},
  {id:'wind',text:'Lost the way? Tap the <b>red wind stamp</b> and it blows again.',when:r=>walking(r)&&!r.firstWind&&!r.wind&&$('attack').textContent===GuidingWind.LABEL,used:()=>GuidingWind.used},
  {id:'staffbtn',text:'The staff is yours. Tap the <b>staff stamp</b> to take it out or put it back in his ear.',when:r=>walking(r)&&!r.wind&&StaffMoves.canToggle(r),used:()=>window.staffButtonUsed},
  {id:'logbook',text:'Forgot what you were doing? Tap the <b>red menu stamp</b>. Your <b>Logbook</b> has what was said and the way there.',when:r=>walking(r)&&!r.wind&&Logbook.can(r)&&(!r.fighter||Fighter.index(r.fighter)>0),used:()=>Logbook.used},
  {id:'travel',text:'You can <b>travel</b> between shrines. Open the red <b>map stamp</b> and tap a <b>✦</b>.',when:r=>walking(r)&&!r.wind&&!r.flight&&ShrineTravel.here(r)&&ShrineTravel.count(r)>1,used:()=>ShrineTravel.used},
  {id:'grace',today:true,text:'You earned a <b>Grace Scroll</b>. Use it on a day you need to rest, and your streak is safe.',when:()=>!$('today').hidden&&db.grace.scrolls>0}
 ]
 // Automated tests drive the game directly, so tips only start there with ?tips.
 const quiet=navigator.webdriver&&!/[?&]tips\b/.test(location.search)
 const card=document.createElement('div')
 card.id='firstTip';card.hidden=true;card.setAttribute('role','status')
 card.innerHTML='<p></p><button type="button">Got it</button>'
 document.body.append(card)
 for(const t of ['pointerdown','touchstart'])card.addEventListener(t,e=>e.stopPropagation(),{passive:true})
 card.querySelector('button').onclick=e=>{e.stopPropagation();finish()}
 let now=null,since=0

 const seen=id=>db.tips.includes(id)
 function finish(){
  if(!now)return
  if(!seen(now.id)){db.tips=db.tips.concat(now.id);persist()}
  now=null;card.hidden=true
 }
 const covered=()=>!!document.querySelector('dialog[open],#vowSheet,#wukongGuide,#wukongSplash,#loadScreen')||StoryScenes.busy||StoryScenes.filming||!$('choices').hidden   // never over the list of skills
 function look(){
  if(freeMode||mountainReplay||document.hidden)return
  const r=active?run:null,ok=t=>t.today?t.when():!!r&&!$('game').hidden&&t.when(r)
  if(now){
   if(now.used?.(r||run||{})||now.fight&&performance.now()-since>FIGHT_SECONDS*1000)return finish()
   // Something else came up: put it away and offer it again later.
   if(covered()||!ok(now)){now=null;card.hidden=true}
   return
  }
  if(covered())return
  now=TIPS.find(t=>!seen(t.id)&&ok(t))||null
  if(!now)return
  if(now.used?.(r||{}))return finish()
  since=performance.now()
  card.firstChild.innerHTML=now.text
  card.className=now.fight?'fight':now.today?'today':''
  card.hidden=false
 }
 if(!quiet)setInterval(look,CHECK)
 return {look,TIPS}
})()
window.FirstTips=FirstTips
