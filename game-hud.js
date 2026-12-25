// Display only. The original deck owns availability, cooldowns and all actions.
// Updated for Gesture Combat (Tap=Basic, Hold=Heavy, Drag=Dodge) + 4-Diamond Combat HUD + Top Focus Bar.
const gameHUD=(()=>{
 const el=id=>document.getElementById(id)
 const field=el('field'), hud=el('hud')
 const STONE_SVG=`<svg class="d-ico" viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="stG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".45" stop-color="#e3a83e"/><stop offset="1" stop-color="#8c5416"/></linearGradient></defs><path d="M18 3L30 10L27 28L18 33L9 28L6 10Z" fill="url(#stG)" stroke="#4e2b0d" stroke-width="2" stroke-linejoin="round"/><path d="M18 3L14 16L6 10M18 3L22 16L30 10M14 16L18 33L22 16Z" fill="none" stroke="#fff6cc" stroke-opacity=".62" stroke-width="1.3"/></svg>`
 const BREW_SVG=`<svg class="d-ico" viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="brG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffef9e"/><stop offset=".48" stop-color="#da9c36"/><stop offset="1" stop-color="#7c4614"/></linearGradient></defs><rect x="15.5" y="3" width="5" height="4.5" rx="1.5" fill="#9a5c22" stroke="#47220a" stroke-width="1.3"/><path d="M18 7.2C13.5 7.2 11.5 11.2 13.8 14.8C10 17.4 9.2 24.4 12.2 28.8C14.2 31.6 21.8 31.6 23.8 28.8C26.8 24.4 26 17.4 22.2 14.8C24.5 11.2 22.5 7.2 18 7.2Z" fill="url(#brG)" stroke="#47220a" stroke-width="1.9"/><path d="M13.5 15.2Q18 17.5 22.5 15.2" fill="none" stroke="#a6281c" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="15" cy="21" rx="2.1" ry="3.8" fill="#fff7cc" fill-opacity=".48" transform="rotate(-14 15 21)"/></svg>`

 field.insertAdjacentHTML('beforeend',`<div id="crown">
  <div id="staffRow"><div id="staff"><i></i><b></b></div></div>
  <div id="energyRow">
   <div id="qiBar" role="meter" aria-label="Combat Qi" aria-valuemin="0"><i></i><b></b></div>
   <div id="focusPips" aria-label="Focus"><i></i><i></i><i></i></div>
  </div>
  <div id="place"><div id="location"><strong></strong><span></span></div></div>
  <small id="damage"></small>
  <div id="campBanner" hidden><strong></strong><span></span></div>
 </div>`)
 hud.insertAdjacentHTML('beforeend',`<div id="taskCard">
  <button id="taskToggle" type="button" aria-controls="taskDetail" aria-expanded="false"><span><strong></strong><span></span></span><i aria-hidden="true">▾</i></button>
  <div id="taskDetail" hidden><strong></strong><div id="taskBody"></div><div id="raftList" hidden><b>Raft Materials</b></div><small id="kitHint"></small><div id="taskActions"></div></div>
 </div>
 <div id="diamondHud" aria-label="Combat abilities">
  <button type="button" class="d-btn d-top" id="dStone" aria-label="Stone form"><span class="d-in">${STONE_SVG}<span class="d-lbl">Stone</span></span></button>
  <button type="button" class="d-btn d-left" id="dSkill0" aria-label="Ability slot 1"><span class="d-in"><b class="d-glyph">+</b><span class="d-lbl">Equip</span></span></button>
  <button type="button" class="d-btn d-right" id="dSkill1" aria-label="Ability slot 2"><span class="d-in"><b class="d-glyph">+</b><span class="d-lbl">Equip</span></span></button>
  <button type="button" class="d-btn d-bottom" id="dBrew" aria-label="Drink brew"><span class="d-in">${BREW_SVG}<span class="d-lbl">Brew 2/2</span></span></button>
 </div>
 <div id="jadeRow"></div><div id="choices" hidden></div>`)

 const row=el('jadeRow'),picker=el('choices'),staff=el('staff'),place=el('location'),task=el('taskToggle')
 const qiBar=el('qiBar')
 let lastQi=-1,lastCap=-1
 function showQi(r){
  const cap=HabitQi.max(r)
  const value=Math.max(0,Math.min(cap,r.qi??cap))
  if(lastQi===value&&lastCap===cap)return
  lastQi=value;lastCap=cap
  qiBar.firstChild.style.transform='scaleX('+(cap?value/cap:0)+')'
  qiBar.setAttribute('aria-valuemax',cap||100)
  qiBar.setAttribute('aria-valuenow',value)
  const label=cap?'Qi  '+value+' / '+cap:'Qi 0 · Log a habit'
  qiBar.setAttribute('aria-valuetext',label)
  qiBar.lastChild.textContent=label
 }
 const focusPips=el('focusPips'),campBanner=el('campBanner')
 const dStone=el('dStone'),dSkill0=el('dSkill0'),dSkill1=el('dSkill1'),dBrew=el('dBrew')
 const text=(node,s)=>{if(node&&node.textContent!==s)node.textContent=s}
 el('staffRow').append(el('quickPause'))
 const details=el('taskDetail'),action=el('attack')

 let bannerTimer=0
 function banner(title,sub){
  clearTimeout(bannerTimer)
  text(campBanner.firstChild,title||'')
  text(campBanner.lastChild,sub||'')
  campBanner.hidden=false
  campBanner.classList.remove('fade')
  bannerTimer=setTimeout(()=>{campBanner.classList.add('fade');bannerTimer=setTimeout(()=>{campBanner.hidden=true},380)},2200)
 }

 // The long bar of a boss, under Wukong's own bars, once the title of the fight has gone.
 const bossBox=document.createElement('div');bossBox.id='bossBar';bossBox.hidden=true;bossBox.innerHTML='<strong></strong><div><i></i></div>';campBanner.after(bossBox)
 function bossBar(r){
  const f=!r.travel&&!r.hall&&r.foes?.find(f=>f.boss&&f.max>1),show=!!f&&campBanner.hidden
  if(bossBox.hidden===show)bossBox.hidden=!show
  if(!show)return
  text(bossBox.firstChild,r.roam?.pack?.name||(r.wave===10?'Demon King of Havoc':r.zoneName||Fighter.target?.(r)?.name||'Boss'))
  const all=r.roam?.pack?.together,w=Math.max(0,Math.min(100,all?100*r.foes.reduce((s,f)=>s+Math.max(0,f.hp),0)/all:100*f.hp/f.max)).toFixed(1)+'%',i=bossBox.lastChild.firstChild
  if(i.style.width!==w)i.style.width=w
 }

 function expand(open){
  if(open===!details.hidden)return
  details.hidden=!open
  task.setAttribute('aria-expanded',String(open))
  task.lastChild.textContent=open?'▴':'▾'
  if(open&&!hud.classList.contains('follow'))el('taskActions').prepend(action)   // the wind button stays beside Map
  else hud.insertBefore(action,el('taskCard'))
 }
 task.onclick=()=>{
  expand(details.hidden)
  if(!details.hidden)refreshDetails()
 }
 const raft=el('raftList')
 const checks=Array.from({length:4},()=>raft.appendChild(document.createElement('span')))
 let detailTitle='',detailBody='',kit='',materials=null
 function refreshDetails(){
  text(details.firstChild,detailTitle)
  text(el('taskBody'),detailBody)
  if(raft.hidden!==!materials)raft.hidden=!materials
  if(materials)Fighter.camps.forEach((camp,i)=>{
   text(checks[i],(materials.includes(camp.item)?'[✓] ':'[ ] ')+camp.short)
  })
  text(el('kitHint'),kit)
 }
 field.addEventListener('pointerdown',e=>{
  if(!el('taskCard').contains(e.target))expand(false)
 },true)
 el('taskActions').addEventListener('click',()=>expand(false))
 action.addEventListener('click',()=>expand(false))   // the wind button is outside the card
 el('taskCard').addEventListener('keydown',e=>{
  if(e.key==='Enter')e.stopPropagation()
  if(e.key==='Escape'){expand(false);task.focus({preventScroll:true})}
 })

 // Qi skills share the two diamonds with arts and forms, as ids 15 to 17. HabitQi owns
 // their costs and cooldowns. Fighter.normalize must accept these ids.
 const QI=[
  ['sunder','Sunder Slam','Q','M3 20l7-6 4 5 5-4 10 6-7 6H9z M12 5l4 9 4-12M4 10l6 3m12-1 6-4'],
  ['pillar','Jade Pillar','E','M9 25V7l6-5 7 5v18l-7 4z M9 7l6 4 7-4 M15 11v18M4 27l4-5m16 0 4 5'],
  ['decoy','Stone Decoy','R','M4 18Q0 9 7 12Q15 1 24 12Q31 9 27 18Q26 26 16 28Q6 26 4 18ZM9 14q4-2 7 2 3-4 7-2l-1 6-6 4-6-4z M11 17l2 1m7-1-2 1']
 ].map(([key,name,shortcut,path],i)=>({id:15+i,key,name,shortcut,get cost(){return HabitQi.SKILLS[key].cost},
  icon:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg>'}))
 const qiSkill=k=>QI.find(q=>q.id===k)
 // Loadout storage keeps the 2 active skill diamonds (left/right, ids 5..13 and 15..17)
 // plus Basic(0) & Stone(14) in the 5-slot array so Fighter.normalize never rejects saved loadouts!
 const QI_ABOUT={sunder:'Crack the ground ahead. Hits and stuns enemies in front of you.',pillar:'Raise a stone pillar that hurts and blocks enemies.',decoy:'Leave a stone copy that enemies attack instead of you.'}
 const CARD_GAP=16,CARD_MAX=1000 // start screen card: space left under it, tallest it may get
 const storage='wukong25_loadout_v1'
 let skillPair=[null,null],stamp='',lastAnimal,hold
 try{
  const saved=JSON.parse(localStorage.getItem(storage))
  if(Array.isArray(saved)){
   const actives=saved.filter(k=>Number.isInteger(k)&&k>=5&&k<18&&k!==14)
   skillPair=[actives[0]??null,actives[1]??null]
  }
 }catch{}

 const namesForSlots=()=>[...moves,...arts.map(a=>a[1]),...forms72.map(f=>f[0]),'Stone',...QI.map(q=>q.name)]
 function requirement(k){
  if(k<5)return retiredMove(k)?'Retired':formStage>=2&&k?'Early forms only':stats.n<cost[k]?many(cost[k],'habit'):''
  return k<11?lockReason(k-5):k<14?formLock(k-11):''   // Stone and Qi skills are always open
 }
 function current(){
  const clean=skillPair.map(k=>k!==null&&!requirement(k)?k:null)
  return [0,1,14,clean[0],clean[1]]
 }
 function savePair(){
  try{localStorage.setItem(storage,JSON.stringify(current()))}catch{}
 }
 function close(){clearTimeout(hold);picker.hidden=true;row.inert=false}

 // Ability picker for Left (slotIdx 0) or Right (slotIdx 1) Diamond
 function pickSkill(slotIdx){
  // In a camp fight an empty slot can still be filled. A filled one stays until the fight ends.
  const lockedIn=()=>run.fighter?.locked&&skillPair[slotIdx]!==null&&!requirement(skillPair[slotIdx])
  if(!active||!run||lockedIn()||run.animal)return
  picker.replaceChildren()
  const labels=namesForSlots()
  const heading=t=>{const h=document.createElement('strong');h.textContent=t;picker.append(h)}
  const later=[],choices=[...QI.map(q=>q.id),5,6,7,8,9,10,11,12,13]
  choices.forEach(k=>{
   if(k===15)heading('Slot '+(slotIdx+1)+' · Choose a skill')
   const b=document.createElement('button')
   const why=requirement(k)
   if(why){later.push(labels[k]+' ('+why+')');return}
   const cur=skillPair[slotIdx]===k,other=skillPair[1-slotIdx]===k
   const qi=qiSkill(k),stuck=other&&!!run.fighter?.locked
   b.disabled=stuck
   b.textContent=labels[k]+(cur?' ✓':stuck?' · In use':other?' ⇄':qi?' · '+qi.cost+' Qi':'')
   const about=qi?QI_ABOUT[qi.key]:k<11?arts[k-5]?.[3]:'Take animal form for 10 seconds.'
   if(about){const s=document.createElement('small');s.textContent=about;b.append(s)}
   b.onclick=()=>{
    if(lockedIn())return
    if(other)skillPair[1-slotIdx]=skillPair[slotIdx]
    skillPair[slotIdx]=cur?null:k
    savePair();close();stamp=''
    combat(run)
   }
   picker.append(b)
  })
  if(later.length){
   const note=document.createElement('small')
   note.textContent='Unlocks later: '+later.join(', ')
   picker.append(note)
  }
  if(skillPair[slotIdx]!==null&&!run.fighter?.locked){
   const clr=document.createElement('button')
   clr.textContent='Unequip'
   clr.onclick=()=>{skillPair[slotIdx]=null;savePair();close();stamp='';combat(run)}
   picker.append(clr)
  }
  const done=document.createElement('button')
  done.className='pickClose';done.textContent='Close';done.onclick=close;picker.append(done)
  picker.hidden=false;done.focus({preventScroll:true})
 }

 picker.setAttribute('role','dialog')
 picker.setAttribute('aria-label','Equip abilities')
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 field.addEventListener('pointerdown',e=>{if(!picker.contains(e.target)&&!el('diamondHud').contains(e.target)&&!row.contains(e.target))close()})

 // Wire Top Stone & Bottom Brew Diamonds
 dStone.onclick=e=>{e.stopPropagation();if(picker.hidden)el('stone')?.click()}
 dBrew.onclick=e=>{e.stopPropagation();if(picker.hidden&&typeof drinkBrewNow==='function')drinkBrewNow()}

 // Wire Left & Right Equip/Skill Diamonds (tap to cast or equip; long-press to swap)
 ;[dSkill0,dSkill1].forEach((btn,idx)=>{
  btn.onpointerdown=e=>{
   e.stopPropagation()
   if(run&&!run.fighter?.locked&&skillPair[idx]!==null)hold=setTimeout(()=>pickSkill(idx),420)
  }
  btn.onpointerup=btn.onpointercancel=btn.onpointerleave=()=>clearTimeout(hold)
  btn.onclick=e=>{
   e.stopPropagation()
   if(!picker.hidden)return
   if(!run)return
   if(run.animal){
    const src=el('skills').children[idx]
    if(src)src.click()
    return
   }
   const k=skillPair[idx]
   if(k===null||requirement(k)){pickSkill(idx);return}
   if(qiSkill(k)){fireQi(k);return}
   const src=el('skills').children[k-5]
   if(src&&!src.disabled)src.click()
  }
 })

 // Keep compact editKit row on Bird's-Eye Map working cleanly too
 for(let i=0;i<2;i++){
  const slot=document.createElement('div')
  slot.innerHTML='<button class="use"><b>+</b><span>Equip</span><small></small></button>'
  slot.firstChild.onclick=()=>pickSkill(i)
  row.append(slot)
 }

 function fireQi(k){
  if(!active||!run||run.travel||run.dying||run.qiCast||!picker.hidden||field.classList.contains('special'))return
  if(HabitQi.cast(run,qiSkill(k).key)){showQi(run);combat(run)}
 }
 document.addEventListener('keydown',e=>{
  if(!active||!run||run.travel||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
  const q=QI.find(q=>q.shortcut===e.key.toUpperCase())
  if(q&&skillPair.includes(q.id)){e.preventDefault();fireQi(q.id)}
 })
 // What a Qi diamond shows now. A low bar stays tappable, so the game can say NEED 25 QI.
 function qiView(r,q){
  const wait=Math.ceil(Math.max(0,r.qiCd?.[q.key]||0))
  const free=HabitQi.free(r,q.key)
  return {wait,free,low:!free&&lastQi<q.cost,off:wait>0||!!(r.stone||r.dying||r.cloudTarget||r.animal||r.qiCast)}
 }
 function glyph(node,q,icon){
  const want=q?q.key:icon
  if(node.dataset.icon===want)return
  node.dataset.icon=want
  if(q)node.innerHTML=q.icon
  else node.textContent=icon
 }
 function qiSurge(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   qiBar.animate?.([{boxShadow:'0 0 10px #64ffd6'},{boxShadow:'0 1px 3px #132421ba'}],{duration:360})
 }

 function combat(r){
  const animal=!!r.animal
  if(animal!==lastAnimal){close();lastAnimal=animal}
  const sources=[...el('skills').children,el('stone')]
  const cap=r.fighter?(typeof brewLimit==='function'?brewLimit():2):Math.max(2,WukongHabitProgression.getHealCarryCap(habitsDone()))
  const used=r.fighter?r.fighter.drinks:(r.healsUsed||0)
  const leftBrews=Math.max(0,cap-used)
  const brewWait=Math.ceil(r.fighter?(r.fighter.wait||0):(r.brewWait||0))
  const stoneLeft=Math.ceil(r.stone||0),stoneWait=Math.ceil(r.rockWait||0)
  const focus=r.focus||0

  // Update 3 golden Focus Diamonds right below Staff Health Bar
  for(let i=0;i<3;i++)focusPips.children[i].classList.toggle('lit',i<focus)

  const signature=[!!r.fighter?.locked,animal,formStage,stats.n,r.hp,stats.hp,leftBrews,brewWait,stoneLeft,stoneWait,...skillPair,...skillPair.map(k=>{const q=qiSkill(k);return q?Object.values(qiView(r,q)).join():''}),...sources.map(b=>b.textContent+b.disabled)].join('|')
  if(signature===stamp)return
  stamp=signature

  // TOP Diamond: Stone
  dStone.disabled=!active||!!r.cloudTarget||(!stoneLeft&&stoneWait>0)
  dStone.classList.toggle('active',stoneLeft>0)
  text(dStone.querySelector('.d-lbl'),stoneLeft?'Break '+stoneLeft+'s':stoneWait?stoneWait+'s':'Stone')

  // BOTTOM Diamond: Brew 2/2
  dBrew.disabled=!active||leftBrews<=0||brewWait>0||r.hp>=stats.hp
  dBrew.classList.toggle('spent',leftBrews<=0)
  text(dBrew.querySelector('.d-lbl'),brewWait?brewWait+'s':'Brew '+leftBrews+'/'+cap)

  // LEFT & RIGHT Diamonds: + Equip / Active Skills
  const labels=namesForSlots()
  ;[dSkill0,dSkill1].forEach((btn,i)=>{
   const glyphEl=btn.querySelector('.d-glyph'),lblEl=btn.querySelector('.d-lbl')
   if(animal){
    const src=el('skills').children[i]
    const move=forms72[r.animal.i]?.[4+i]?.[0]||'Skill'
    glyph(glyphEl,null,src?.firstChild?.textContent||'✦')
    text(lblEl,move)
    btn.classList.remove('qiLow')
    btn.disabled=!!src?.disabled
    btn.dataset.ability=move
   }else{
    const k=skillPair[i]
    const empty=k===null||!!requirement(k)
    const q=empty?null:qiSkill(k),view=q&&qiView(r,q)
    const src=!empty&&!q?el('skills').children[k-5]:null
    glyph(glyphEl,q,empty?'+':(src?.firstChild?.textContent||'✦'))
    text(lblEl,empty?'Equip':q?(view.wait?view.wait+'s':view.free?'Free':q.cost+' Qi'):labels[k])
    btn.disabled=q?view.off:!!src?.disabled
    btn.classList.toggle('qiLow',!!view?.low)
    btn.setAttribute('aria-label',empty?'Ability slot '+(i+1)+', empty':labels[k]+(q?', '+(view.free?'free this time':q.cost+' Qi'):''))
    btn.dataset.ability=empty?'empty':labels[k]
    // Sync Bird's-Eye Map quick-equip buttons
    const mapBtn=row.children[i]?.firstChild
    if(mapBtn){
     glyph(mapBtn.firstChild,q,empty?'+':(src?.firstChild?.textContent||'✦'))
     text(mapBtn.children[1],empty?'Slot '+(i+1):labels[k])
     text(mapBtn.lastChild,empty?'Tap to equip':'Tap to swap')
    }
   }
  })
 }

 return {
  loadout:current,qiSkills:QI,
  // Puts a skill into an empty slot; never replaces one the player chose.
  lend(k){const i=skillPair.findIndex(s=>s===null||!!requirement(s));if(i>=0&&!skillPair.includes(k)){skillPair[i]=k;savePair();stamp=''}},
  live:false,wing:0,height:470,width:400,scale:2,banner,qiSurge,
  // The fight waits while you choose a skill.
  get picking(){return !picker.hidden&&!!run&&!run.travel},
  center(){return this.live?Math.round(this.height/2)+(run.travel?0:16):260},
  layout(on,r){
   document.body.classList.toggle('playing',!!on)
   expand(false);close();stamp=''
   this.live=!!on;this.wing=0
   if(!on){
    // The start and pause card reaches down to the bottom of the screen.
    const box=field.getBoundingClientRect(),safe=parseFloat(getComputedStyle(document.body).paddingBottom)||0
    const room=box.width?(innerHeight-box.top-scrollY-CARD_GAP-safe)*400/(box.width-3):0
    return [400,Math.round(Math.max(r?600:470,Math.min(CARD_MAX,room))),2]
   }
   return this.measure(r)
  },
  measure(r){
   const dpr=Math.min(window.devicePixelRatio||1,autoSharp.limit())
   const box=field.getBoundingClientRect()
   const px=Math.max(1,Math.round(box.width*dpr)),py=Math.max(1,Math.round(box.height*dpr))
   const ratio=px/py
   const height=Math.max(540,Math.round(400/ratio))
   const width=height*ratio
   this.wing=(width-400)/2
   return [width,height,py/height]
  },
  frame(r){
   if(!active||!r)return
   const special=!!(r.travel?.full||r.hall||r.vista)
   if(special||!r.travel)expand(false)
   this.live=!special
   if(field.classList.contains('special')!==special)field.classList.toggle('special',special)
   const editor=!!(r.fighter&&r.travel?.full&&!r.fighter.locked)
   if(hud.classList.contains('editKit')!==editor){
    hud.classList.toggle('editKit',editor);close();stamp=''
    if(editor)combat(r)
   }
   if(editor)combat(r)
   if(special)return
   const stage=r.wave+(r.travel?1:0)
   showQi(r);bossBar(r)
   const follow=!!r.travel&&action.textContent===GuidingWind.LABEL   // also inside the palace rooms, where note() doesn't run
   if(hud.classList.contains('follow')!==follow)hud.classList.toggle('follow',follow)
   text(staff.lastChild,r.hp+' / '+stats.hp)
   const pct=Math.min(100,Math.max(0,100*r.hp/stats.hp))+'%'
   if(staff.firstChild.style.width!==pct)staff.firstChild.style.width=pct
   const location=r.subzone?locationName():atlas[r.land.id][0]
   text(place.firstChild,location.replace('Flower-Fruit Mountain','Flower-Fruit Mtn'))
   if(!r.travel){
    const area=r.roam?.pack?.name||(r.fighter?Fighter.target(r).name:null)||r.zoneName||'Battle'
    text(place.lastChild,' · '+(r.roam?.pack?.sea||r.roam?.pack?.uw?'':stage+'/10 · ')+area)
    if(place.title!==area)place.title=area
    const timer=r.fighter&&!r.roam&&r.wave>=8?(r.wave===10?(r.battleTime>=HavocBoss.FURY?'FURY ×2.5':(r.foes.some(f=>f.phase2)?'ENRAGED · ':'')+Math.ceil(HavocBoss.FURY-r.battleTime)+'s'):(r.battleTime>=25?'RAGE ×1.5':Math.ceil(25-r.battleTime)+'s'))+' · ':''
    text(el('damage'),(shaken()?'SHAKEN · ':'')+timer+'Damage  '+(r.damage||0))
    combat(r)
   }else if(!campBanner.hidden){
    clearTimeout(bannerTimer);campBanner.hidden=true
   }
  },
  note(r,q,len){
   const [title,body]=r.localGoal?[r.localGoal.name,southCamp.detail(r,r.localGoal)]:q?[q.title,q.detail]:quest(r)
   if(place.title)place.removeAttribute('title')
   text(place.lastChild,' · Lv '+(arenaWins()+1)+' · '+Math.round(len/unitsPerMetre)+' m'+(shaken()?' · Shaken '+shakenClock():''))
   const f=r.fighter
   let label=title,suffix=''
   if(f&&!r.localGoal){
    const heals=Math.max(0,(typeof brewLimit==='function'?brewLimit():2)-f.drinks)
    if(q?.type==='fight')label=q.label.replace(/^The /,'')+' '+(r.wave+1)+'/10'
    suffix=' · '+heals+' heal'+(heals===1?'':'s')+' · Raft '+f.materials.length+'/4'
   }else if(!r.localGoal) suffix=' · '+(q?.number||(r.wave+1)+'/10')
   text(task.firstChild.firstChild,label)
   text(task.firstChild.lastChild,suffix)
   detailTitle=title;detailBody=body||''
   materials=f&&!r.localGoal?f.materials:null
   if(materials){
    detailBody=q?.type==='fight'?body.split(' · ')[0]:body.split('Raft Materials:')[0]
   }
   kit=f?Math.max(0,(typeof brewLimit==='function'?brewLimit():2)-f.drinks)+' heals left. '+(f.locked?'Equipped skills are locked in':'Tap + Equip to add skills'):''
   if(!details.hidden)refreshDetails()
  }
 }
})()
