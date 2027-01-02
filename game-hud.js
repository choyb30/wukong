// Display only. The original deck owns availability, cooldowns and all actions.
// Updated for Gesture Combat (Tap=Basic, Hold=Heavy, Drag=Dodge) + 4-Diamond Combat HUD + Top Focus Bar.
const gameHUD=(()=>{
 const el=id=>document.getElementById(id)
 const field=el('field'), hud=el('hud')
 // The ability symbols: brush drawings in one row (art/ability-ink.webp, order in tools/cut-ability-ink.py),
 // painted in the colour of the text around them. Slot ids 5 to 13 and 15 to 17 follow the same order.
 const ink=n=>'<i class="ink" aria-hidden="true" style="--n:'+n+'"></i>'
 const INK={stone:0,brew:1,plus:14},slotInk=k=>k<14?k-3:k-4

 field.insertAdjacentHTML('beforeend',`<div id="crown">
  <div id="staffRow"><div id="staff"><i></i><b></b></div></div>
  <div id="energyRow">
   <div id="qiBar" role="meter" aria-label="Combat Qi" aria-valuemin="0"><i></i><b></b></div>
   <div id="focusPips" aria-label="Focus"><i></i><i></i><i></i></div>
  </div>
  <div id="place"><div id="location"><strong></strong><span></span></div></div>
  <small id="damage" hidden></small>
  <div id="campBanner" hidden><strong></strong><span></span></div>
  <div id="wvReceipt" role="status" aria-live="polite" hidden><strong></strong><span></span></div>
 </div>`)
 hud.insertAdjacentHTML('beforeend',`<div id="wvObjDone" role="status" aria-live="polite" hidden></div><div id="taskCard">
  <button id="taskToggle" type="button" aria-controls="taskDetail" aria-expanded="false"><span><strong></strong><span></span></span><i aria-hidden="true">⌃</i></button>
  <div id="taskDetail" hidden><small id="taskKicker"></small><strong></strong><div id="taskBody"></div><div id="raftList" hidden><b>Raft Materials</b></div><small id="kitHint"></small><div id="taskActions"></div><button id="taskSkip" type="button" hidden>Skip</button></div>
 </div>
 <div id="diamondHud" aria-label="Combat abilities">
  <button type="button" class="d-btn d-top" id="dStone" aria-label="Stone form"><span class="d-in">${ink(INK.stone)}<span class="d-lbl">Stone</span></span></button>
  <button type="button" class="d-btn d-left emptySlot" id="dSkill0" aria-label="Equip ability slot 1"><span class="d-in"><b class="d-glyph">${ink(INK.plus)}</b><span class="d-lbl"></span></span></button>
  <button type="button" class="d-btn d-right emptySlot" id="dSkill1" aria-label="Equip ability slot 2"><span class="d-in"><b class="d-glyph">${ink(INK.plus)}</b><span class="d-lbl"></span></span></button>
  <button type="button" class="d-btn d-bottom" id="dBrew" aria-label="Drink brew"><span class="d-in">${ink(INK.brew)}<span class="d-lbl">Brew 2/2</span></span></button>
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
  bannerTimer=setTimeout(()=>{campBanner.classList.add('fade');bannerTimer=setTimeout(()=>{campBanner.hidden=true},380)},2100)
 }

 // Phase F: Compact non-blocking parchment reward receipt for ordinary encounter wins (display-only)
 const receiptEl=el('wvReceipt')
 let receiptTimer=0
 function receipt(title,detail){
  if(!receiptEl||!title)return
  clearTimeout(receiptTimer)
  text(receiptEl.firstChild,title)
  text(receiptEl.lastChild,detail||'')
  receiptEl.hidden=false
  receiptEl.classList.remove('fade')
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.anim==='off'
  receiptTimer=setTimeout(()=>{
   if(quiet){receiptEl.hidden=true;return}
   receiptEl.classList.add('fade')
   receiptTimer=setTimeout(()=>{receiptEl.hidden=true},320)
  },3200)
 }

 // The long bar of a boss, under Wukong's own bars, once the title of the fight has gone.
 const bossBox=document.createElement('div');bossBox.id='bossBar';bossBox.hidden=true;bossBox.innerHTML='<strong></strong><div><i></i></div>';campBanner.after(bossBox)
 function bossBar(r){
  const f=!r.travel&&r.foes?.find(f=>f.boss&&f.max>1),show=!!f&&campBanner.hidden
  if(bossBox.hidden===show)bossBox.hidden=!show
  if(!show)return
  text(bossBox.firstChild,r.roam?.pack?.name||(r.wave===10?'Demon King of Havoc':r.zoneName||Fighter.target?.(r)?.name||'Boss'))
  const all=r.roam?.pack?.together,w=Math.max(0,Math.min(100,all?100*r.foes.reduce((s,f)=>s+Math.max(0,f.hp),0)/all:100*f.hp/f.max)).toFixed(1)+'%',i=bossBox.lastChild.firstChild
  if(i.style.width!==w)i.style.width=w
 }

 let savedToggleLabel=''
 const taskSkip=el('taskSkip'),taskKicker=el('taskKicker'),objDoneEl=el('wvObjDone')
 let objDoneTimer=0
 function stepDone(label){
  if(!label||!objDoneEl)return
  clearTimeout(objDoneTimer)
  objDoneEl.textContent='✓ '+label
  objDoneEl.hidden=false
  objDoneEl.classList.remove('fade')
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.anim==='off'
  objDoneTimer=setTimeout(()=>{
   if(quiet){objDoneEl.hidden=true;return}
   objDoneEl.classList.add('fade')
   objDoneTimer=setTimeout(()=>{objDoneEl.hidden=true},180)
  },1600)
 }
 if(taskSkip)taskSkip.onclick=e=>{e.stopPropagation();expand(false);window.Ravine?.skip?.()}
 function expand(open){
  if(open===!details.hidden)return
  details.hidden=!open
  task.setAttribute('aria-expanded',String(open))
  task.lastChild.textContent=open?'':'⌃'
  if(open){
   savedToggleLabel=task.firstChild.firstChild.textContent
   text(task.firstChild.firstChild,'Close objective')
   if(!hud.classList.contains('follow'))el('taskActions').prepend(action)   // the wind button stays beside Map
   refreshDetails()
  }else{
   if(savedToggleLabel)text(task.firstChild.firstChild,savedToggleLabel)
   hud.insertBefore(action,el('taskCard'))
  }
 }
 task.onclick=()=>{
  expand(details.hidden)
  if(!details.hidden)refreshDetails()
 }
 const raft=el('raftList')
 const checks=Array.from({length:4},()=>raft.appendChild(document.createElement('span')))
 let detailTitle='',detailBody='',detailKicker='',detailRavine=false,kit='',materials=null
 function refreshDetails(){
  if(taskKicker){text(taskKicker,detailKicker);taskKicker.hidden=!detailKicker}
  text(details.querySelector('strong'),detailTitle)
  text(el('taskBody'),detailBody)
  if(raft.hidden!==!materials)raft.hidden=!materials
  if(materials)Fighter.camps.forEach((camp,i)=>{
   text(checks[i],(materials.includes(camp.item)?'[✓] ':'[ ] ')+camp.short)
  })
  text(el('kitHint'),kit)
  if(taskSkip)taskSkip.hidden=!detailRavine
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
  ['sunder','Sunder Slam','Q'],
  ['pillar','Jade Pillar','E'],
  ['decoy','Stone Decoy','R']
 ].map(([key,name,shortcut],i)=>({id:15+i,key,name,shortcut,get cost(){return HabitQi.SKILLS[key].cost}}))
 const qiSkill=k=>QI.find(q=>q.id===k)
 // Loadout storage keeps the 2 active skill diamonds (left/right, ids 5..13 and 15..17)
 // plus Basic(0) & Stone(14) in the 5-slot array so Fighter.normalize never rejects saved loadouts!
 const QI_ABOUT={sunder:'Crack the ground ahead. Hits and stuns enemies in front of you.',pillar:'Raise a stone pillar that hurts and blocks enemies.',decoy:'Leave a stone copy that enemies attack instead of you.'}
 const CARD_GAP=16,CARD_MAX=1000 // start screen card: space left under it, tallest it may get
 const storage='wukong25_loadout_v1',PRACTICE_SLOTS='wukong25_loadout_practice_v1'
 let stamp='',lastAnimal,hold
 // Unlimited and replays (where every ability is open) have slots of their own, so trying a skill there never empties a slot of the story.
 const readPair=name=>{
  try{
   const saved=JSON.parse(localStorage.getItem(name))
   if(Array.isArray(saved)){
    const actives=saved.filter(k=>Number.isInteger(k)&&k>=5&&k<18&&k!==14)
    return [actives[0]??null,actives[1]??null]
   }
  }catch{}
  return null
 }
 const pairs={story:readPair(storage)||[null,null],practice:readPair(PRACTICE_SLOTS)}
 const pair=()=>freeMode?pairs.practice??=pairs.story.slice():pairs.story   // the first visit starts with the story's two skills

 const namesForSlots=()=>[...moves,...arts.map(a=>a[1]),...forms72.map(f=>f[0]),'Stone',...QI.map(q=>q.name)]
 function requirement(k){
  if(k<5)return retiredMove(k)?'Retired':formStage>=2&&k?'Early forms only':stats.n<cost[k]?many(cost[k],'habit'):''
  return Abilities.why(k)
 }
 function current(){
  const clean=pair().map(k=>k!==null&&!requirement(k)?k:null)
  return [0,1,14,clean[0],clean[1]]
 }
 function savePair(){
  try{localStorage.setItem(freeMode?PRACTICE_SLOTS:storage,JSON.stringify(current()))}catch{}
 }
 function close(){
  clearTimeout(hold)
  const wasOpen=!picker.hidden
  picker.hidden=true;row.inert=false
  if(wasOpen&&run&&!run.travel&&!run.dying)run.inv=Math.max(run.inv||0,.45)
 }

 // Ability picker for Left (slotIdx 0) or Right (slotIdx 1) Diamond
 function pickSkill(slotIdx){
  // In a camp fight an empty slot can still be filled. A filled one stays until the fight ends.
  const lockedIn=()=>run.fighter?.locked&&pair()[slotIdx]!==null&&!requirement(pair()[slotIdx])
  if(!active||!run||lockedIn()||run.animal)return
  clearDiamondPointers()
  if(typeof dropTouches==='function')dropTouches()
  if(typeof keys!=='undefined'&&keys?.clear)keys.clear()
  picker.replaceChildren()
  const labels=namesForSlots()
  const heading=t=>{const h=document.createElement('strong');h.textContent=t;picker.append(h)}
  const choices=[...QI.map(q=>q.id),5,6,7,8,9,10,11,12,13]
  choices.forEach(k=>{
   if(k===15)heading('Slot '+(slotIdx+1)+' · Choose a skill')
   const b=document.createElement('button')
   if(requirement(k))return
   const cur=pair()[slotIdx]===k,other=pair()[1-slotIdx]===k
   const qi=qiSkill(k),stuck=other&&!!run.fighter?.locked
   b.disabled=stuck
   b.innerHTML=ink(slotInk(k))
   b.append(labels[k]+(qi?' · '+qi.cost+' Qi':'')+(cur?' ✓':stuck?' · In use':other?' ⇄':''))
   const s=document.createElement('small');s.textContent=Abilities.about(k)+' '+Abilities.now(k)+'.';b.append(s)
   b.onclick=()=>{
    if(lockedIn())return
    if(other)pair()[1-slotIdx]=pair()[slotIdx]
    pair()[slotIdx]=cur?null:k
    savePair();close();stamp=''
    combat(run)
   }
   picker.append(b)
  })
  const next=Abilities.next(),more=Abilities.nextRank()
  if(next||more){
   const note=document.createElement('small')
   note.textContent=(next?'Next: '+next.name+'. '+next.how+'. ':'')+(more?'All abilities grow stronger at '+more+' habits.':'')
   picker.append(note)
  }
  if(pair()[slotIdx]!==null&&!run.fighter?.locked){
   const clr=document.createElement('button')
   clr.textContent='Unequip'
   clr.onclick=()=>{pair()[slotIdx]=null;savePair();close();stamp='';combat(run)}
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

 // Per-pointer-ID input ownership for the 4 centred combat diamonds.
 // A touch starting on a visible rotated diamond stays owned by that button until release or cancel:
 // sliding off the diamond cancels cleanly without turning into a strike; lost capture/cancel/rotation/pause never fires a skill.
 const btnPointers=new Map()
 function clearDiamondPointers(){
  for(const entry of btnPointers.values()){
   clearTimeout(entry.timer)
   entry.btn.classList.remove('pressing')
  }
  btnPointers.clear()
  clearTimeout(hold)
 }
 function insideDiamond(btn,clientX,clientY){
  const rect=btn.getBoundingClientRect()
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
  const half=Math.min(rect.width,rect.height)/2
  return Math.abs(clientX-cx)+Math.abs(clientY-cy)<=half+8
 }
 function activateDiamond(kind,idx){
  if(!picker.hidden)return
  if(kind==='stone'){el('stone')?.click();return}
  if(kind==='brew'){if(typeof drinkBrewNow==='function')drinkBrewNow();return}
  if(!run)return
  if(run.animal){
   const src=el('skills').children[idx]
   if(src)src.click()
   return
  }
  const k=pair()[idx]
  if(k===null||requirement(k)){pickSkill(idx);return}
  if(qiSkill(k)){fireQi(k);return}
  const src=el('skills').children[k-5]
  if(src&&!src.disabled)src.click()
 }
 ;[[dStone,'stone',-1],[dSkill0,'skill',0],[dSkill1,'skill',1],[dBrew,'brew',-1]].forEach(([btn,kind,idx])=>{
  btn.addEventListener('pointerdown',e=>{
   e.stopPropagation()
   if(e.button&&e.button!==0)return
   if(e.pointerType==='touch'&&e.cancelable)e.preventDefault()
   if(btn.disabled)return
   try{btn.setPointerCapture(e.pointerId)}catch{}
   btn.classList.add('pressing')
   const entry={btn,kind,idx,timer:0,longPressed:false,cancelled:false}
   if(kind==='skill'&&run&&!run.fighter?.locked&&pair()[idx]!==null&&!requirement(pair()[idx])){
    entry.timer=setTimeout(()=>{
     if(!btnPointers.has(e.pointerId)||entry.cancelled)return
     entry.longPressed=true
     btn.classList.remove('pressing')
     pickSkill(idx)
    },420)
   }
   btnPointers.set(e.pointerId,entry)
  })
  btn.addEventListener('pointermove',e=>{
   const entry=btnPointers.get(e.pointerId)
   if(!entry||entry.cancelled)return
   if(!insideDiamond(btn,e.clientX,e.clientY)){
    clearTimeout(entry.timer)
    entry.cancelled=true
    btn.classList.remove('pressing')
   }
  })
  btn.addEventListener('pointerup',e=>{
   const entry=btnPointers.get(e.pointerId)
   if(!entry)return
   e.stopPropagation()
   clearTimeout(entry.timer)
   btnPointers.delete(e.pointerId)
   btn.classList.remove('pressing')
   // Always stamp ptrHandled so the browser's synthesized follow-up click never fires after a slide-off cancel or long-press!
   btn.dataset.ptrHandled=String(performance.now())
   if(entry.cancelled||entry.longPressed||btn.disabled)return
   if(!insideDiamond(btn,e.clientX,e.clientY))return
   activateDiamond(kind,idx)
  })
  const abort=e=>{
   const entry=btnPointers.get(e.pointerId)
   if(!entry)return
   clearTimeout(entry.timer)
   btnPointers.delete(e.pointerId)
   btn.classList.remove('pressing')
   btn.dataset.ptrHandled=String(performance.now())
  }
  btn.addEventListener('pointercancel',abort)
  btn.addEventListener('lostpointercapture',abort)
  // Keyboard / screen-reader activation (suppress duplicate mouse/touch clicks already handled on pointerup)
  btn.onclick=e=>{
   e.stopPropagation()
   if(performance.now()-Number(btn.dataset.ptrHandled||0)<500)return
   if(btn.disabled)return
   activateDiamond(kind,idx)
  }
 })
 window.addEventListener('blur',clearDiamondPointers)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearDiamondPointers()})
 window.addEventListener('orientationchange',clearDiamondPointers)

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
  if(q&&pair().includes(q.id)&&!requirement(q.id)){e.preventDefault();fireQi(q.id)}
 })
 // What a Qi diamond shows now. A low bar stays tappable, so the game can say NEED 25 QI.
 function qiView(r,q){
  const wait=Math.ceil(Math.max(0,r.qiCd?.[q.key]||0))
  const free=HabitQi.free(r,q.key)
  return {wait,free,low:!free&&lastQi<q.cost,off:wait>0||!!(r.stone||r.dying||r.cloudTarget||r.animal||r.qiCast)}
 }
 function glyph(node,n){
  if(node.dataset.icon===''+n)return
  node.dataset.icon=n
  node.innerHTML=ink(n)
 }
 const waitOf=b=>/^\d+s$/.exec(b?.firstChild?.textContent||'')?.[0]   // the seconds an art still has to rest
 function qiSurge(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   qiBar.animate?.([{boxShadow:'0 0 10px #64ffd6'},{boxShadow:'0 1px 3px #132421ba'}],{duration:360})
 }

 function combat(r){
  const animal=!!r.animal
  if(animal!==lastAnimal){close();lastAnimal=animal}
  const sources=[...el('skills').children,el('stone')]
  const cap=brewCap(r),leftBrews=brewsLeft(r)
  const brewWait=Math.ceil(r.fighter?(r.fighter.wait||0):(r.brewWait||0))
  const stoneLeft=Math.ceil(r.stone||0),stoneWait=Math.ceil(r.rockWait||0)
  const focus=r.focus||0

  // Update 3 golden Focus Diamonds right below Staff Health Bar
  for(let i=0;i<3;i++)focusPips.children[i].classList.toggle('lit',i<focus)

  const signature=[!!r.fighter?.locked,animal,Abilities.knows(14),formStage,stats.n,r.hp,stats.hp,leftBrews,brewWait,stoneLeft,stoneWait,...pair(),...pair().map(k=>{const q=qiSkill(k);return q?Object.values(qiView(r,q)).join():''}),...sources.map(b=>b.textContent+b.disabled)].join('|')
  if(signature===stamp)return
  stamp=signature

  // TOP Diamond: Stone, once he has learned it
  dStone.hidden=!Abilities.knows(14)
  dStone.disabled=!active||!!r.cloudTarget||(!stoneLeft&&stoneWait>0)
  dStone.classList.toggle('active',stoneLeft>0)
  dStone.classList.toggle('cooling',!stoneLeft&&stoneWait>0)
  text(dStone.querySelector('.d-lbl'),stoneLeft?'Break '+stoneLeft+'s':stoneWait?stoneWait+'s':'Stone')

  // BOTTOM Diamond: Brew 2/2
  dBrew.disabled=!active||leftBrews<=0||brewWait>0||r.hp>=stats.hp
  dBrew.classList.toggle('spent',leftBrews<=0)
  dBrew.classList.toggle('cooling',brewWait>0)
  text(dBrew.querySelector('.d-lbl'),brewWait?brewWait+'s':'Brew '+leftBrews+'/'+cap)

  // LEFT & RIGHT Diamonds: + Equip / Active Skills
  const labels=namesForSlots()
  ;[dSkill0,dSkill1].forEach((btn,i)=>{
   const glyphEl=btn.querySelector('.d-glyph'),lblEl=btn.querySelector('.d-lbl')
   if(animal){
    const src=el('skills').children[i]
    const move=forms72[r.animal.i]?.[2+i]?.[0]||'Skill'
    glyph(glyphEl,8+r.animal.i)
    text(lblEl,r.animal.cd[i]>0?Math.ceil(r.animal.cd[i])+'s':move)
    btn.classList.remove('qiLow','emptySlot')
    btn.disabled=!!src?.disabled
    btn.dataset.ability=move
   }else{
    const k=pair()[i]
    const empty=k===null||!!requirement(k)
    const q=empty?null:qiSkill(k),view=q&&qiView(r,q)
    const src=!empty&&!q?el('skills').children[k-5]:null
    glyph(glyphEl,empty?INK.plus:slotInk(k))
    text(lblEl,empty?'':q?(view.wait?view.wait+'s':view.free?'Free':q.cost+' Qi'):waitOf(src)||labels[k])
    btn.classList.toggle('emptySlot',empty)
    btn.classList.toggle('cooling',!!(q?view.wait>0:waitOf(src)))
    btn.disabled=q?view.off:!!src?.disabled
    btn.classList.toggle('qiLow',!!view?.low)
    btn.setAttribute('aria-label',empty?'Equip ability slot '+(i+1):labels[k]+(q?', '+(view.free?'free this time':q.cost+' Qi'):''))
    btn.dataset.ability=empty?'empty':labels[k]
    // Sync Bird's-Eye Map quick-equip buttons
    const mapBtn=row.children[i]?.firstChild
    if(mapBtn){
     glyph(mapBtn.firstChild,empty?INK.plus:slotInk(k))
     text(mapBtn.children[1],empty?'Slot '+(i+1):labels[k])
     text(mapBtn.lastChild,empty?'Tap to equip':'Tap to swap')
    }
   }
  })
 }

 return {
  loadout:current,qiSkills:QI,qiAbout:QI_ABOUT,ink,slotInk,stepDone,receipt,cancelTouch:clearDiamondPointers,
  // Puts a skill into an empty slot; never replaces one the player chose.
  lend(k){const i=pair().findIndex(s=>s===null||!!requirement(s));if(i>=0&&!pair().includes(k)){pair()[i]=k;savePair();stamp=''}},
  live:false,wing:0,height:470,width:400,scale:2,banner,qiSurge,
  // The fight waits while you choose a skill.
  get picking(){return !picker.hidden&&!!run&&!run.travel},
  center(){return this.live?Math.round(this.height/2)+(run.travel?0:16):260},
  layout(on,r){
   document.body.classList.toggle('playing',!!on)
   clearDiamondPointers();expand(false);close();stamp=''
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
   const special=!!(r.travel?.full||r.vista)
   if(special||!r.travel)expand(false)
   this.live=!special
   if(field.classList.contains('special')!==special)field.classList.toggle('special',special)
   const editor=!!(r.travel?.full&&!r.fighter?.locked&&!r.subzone&&!r.ravine&&r.land.id===0&&r.land.wild)   // the mountain map: skills can be changed there, on a camp hunt, on a quest and in a replay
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
   const inCombat=!r.travel
   if(field.classList.contains('inCombat')!==inCombat)field.classList.toggle('inCombat',inCombat)
   if(inCombat){
    const parts=[]
    if(shaken())parts.push('SHAKEN · '+shakenClock())
    if(r.fighter&&!r.roam&&r.wave>=8){
     parts.push(r.wave===10?(r.battleTime>=HavocBoss.FURY?'FURY ×2.5':(r.foes.some(f=>f.phase2)?'ENRAGED · ':'')+Math.ceil(HavocBoss.FURY-r.battleTime)+'s'):(r.battleTime>=25?'RAGE ×1.5':Math.ceil(25-r.battleTime)+'s'))
    }
    const statusText=parts.join(' · ')
    const dmgEl=el('damage')
    if(dmgEl){
     dmgEl.hidden=!statusText
     if(statusText)text(dmgEl,statusText)
    }
    combat(r)
   }else{
    const dmgEl=el('damage');if(dmgEl)dmgEl.hidden=true
    if(!campBanner.hidden){clearTimeout(bannerTimer);campBanner.hidden=true}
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
   savedToggleLabel=label
   if(details.hidden)text(task.firstChild.firstChild,label)
   text(task.firstChild.lastChild,suffix)
   detailTitle=title;detailBody=body||''
   detailRavine=!!r.localGoal?.ravine
   detailKicker=detailRavine
    ?('MISTY RAVINE · '+(r.localGoal.step||1)+' / '+(r.localGoal.total||10))
    :(r.localGoal?'SIDE TASK':(q?.number?'MAIN QUEST · '+q.number:'MAIN QUEST'))
   materials=f&&!r.localGoal?f.materials:null
   if(materials){
    detailBody=q?.type==='fight'?body.split(' · ')[0]:body.split('Raft Materials:')[0]
   }
   kit=f?Math.max(0,(typeof brewLimit==='function'?brewLimit():2)-f.drinks)+' heals left. '+(f.locked?'Equipped skills are locked in':'Tap + to add skills'):''
   if(!details.hidden)refreshDetails()
  }
 }
})()
