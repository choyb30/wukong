// Display only. The original deck owns availability, cooldowns and all actions.
// Updated for Gesture Combat (Tap=Basic, Hold=Heavy, Drag=Dodge) + 4-Diamond Combat HUD + Top Focus Bar.
const gameHUD=(()=>{
 const el=id=>document.getElementById(id)
 const field=el('field'), hud=el('hud')
 const STONE_SVG=`<svg class="d-ico" viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="stG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".45" stop-color="#e3a83e"/><stop offset="1" stop-color="#8c5416"/></linearGradient></defs><path d="M18 3L30 10L27 28L18 33L9 28L6 10Z" fill="url(#stG)" stroke="#4e2b0d" stroke-width="2" stroke-linejoin="round"/><path d="M18 3L14 16L6 10M18 3L22 16L30 10M14 16L18 33L22 16Z" fill="none" stroke="#fff6cc" stroke-opacity=".62" stroke-width="1.3"/></svg>`
 const BREW_SVG=`<svg class="d-ico" viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="brG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffef9e"/><stop offset=".48" stop-color="#da9c36"/><stop offset="1" stop-color="#7c4614"/></linearGradient></defs><rect x="15.5" y="3" width="5" height="4.5" rx="1.5" fill="#9a5c22" stroke="#47220a" stroke-width="1.3"/><path d="M18 7.2C13.5 7.2 11.5 11.2 13.8 14.8C10 17.4 9.2 24.4 12.2 28.8C14.2 31.6 21.8 31.6 23.8 28.8C26.8 24.4 26 17.4 22.2 14.8C24.5 11.2 22.5 7.2 18 7.2Z" fill="url(#brG)" stroke="#47220a" stroke-width="1.9"/><path d="M13.5 15.2Q18 17.5 22.5 15.2" fill="none" stroke="#a6281c" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="15" cy="21" rx="2.1" ry="3.8" fill="#fff7cc" fill-opacity=".48" transform="rotate(-14 15 21)"/></svg>`

 field.insertAdjacentHTML('beforeend',`<div id="crown">
  <div id="staffRow"><div id="staff"><i></i><b></b></div></div>
  <div id="focusPips" aria-label="Focus"><i></i><i></i><i></i></div>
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

 function expand(open){
  if(open===!details.hidden)return
  details.hidden=!open
  task.setAttribute('aria-expanded',String(open))
  task.lastChild.textContent=open?'▴':'▾'
  if(open)el('taskActions').prepend(action)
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
 el('taskCard').addEventListener('keydown',e=>{
  if(e.key==='Enter')e.stopPropagation()
  if(e.key==='Escape'){expand(false);task.focus({preventScroll:true})}
 })

 // Save-compatible loadout storage: keeps 2 active skill diamonds (left/right, indices 5..13)
 // plus Basic(0) & Stone(14) in the 5-slot array so Fighter.normalize never rejects saved loadouts!
 const storage='wukong25_loadout_v1'
 let skillPair=[null,null],stamp='',lastAnimal,hold
 try{
  const saved=JSON.parse(localStorage.getItem(storage))
  if(Array.isArray(saved)){
   const actives=saved.filter(k=>Number.isInteger(k)&&k>=5&&k<14)
   skillPair=[actives[0]??null,actives[1]??null]
  }
 }catch{}

 const namesForSlots=()=>[...moves,...arts.map(a=>a[1]),...forms72.map(f=>f[0]),'Stone']
 function requirement(k){
  if(k<5)return retiredMove(k)?'Retired':formStage>=2&&k?'Early forms only':stats.n<cost[k]?cost[k]+' habits':''
  return k<11?lockReason(k-5):k<14?formLock(k-11):''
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
  if(!active||!run||run.fighter?.locked||run.animal)return
  picker.replaceChildren()
  const header=document.createElement('strong')
  header.textContent='Equip Diamond Slot '+(slotIdx+1)+' · Arts & Forms'
  picker.append(header)
  const labels=namesForSlots()
  const choices=[5,6,7,8,9,10,11,12,13]
  choices.forEach(k=>{
   const b=document.createElement('button')
   const why=requirement(k),cur=skillPair[slotIdx]===k,other=skillPair[1-slotIdx]===k
   b.disabled=!!why
   b.textContent=labels[k]+(why?' · '+why:cur?' ✓':other?' ⇄':'')
   b.onclick=()=>{
    if(run.fighter?.locked)return
    if(other)skillPair[1-slotIdx]=skillPair[slotIdx]
    skillPair[slotIdx]=cur?null:k
    savePair();close();stamp=''
    combat(run)
   }
   picker.append(b)
  })
  if(skillPair[slotIdx]!==null){
   const clr=document.createElement('button')
   clr.textContent='Unequip'
   clr.onclick=()=>{skillPair[slotIdx]=null;savePair();close();stamp='';combat(run)}
   picker.append(clr)
  }
  const done=document.createElement('button')
  done.textContent='Close';done.onclick=close;picker.append(done)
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

  const signature=[!!r.fighter?.locked,animal,formStage,stats.n,r.hp,stats.hp,leftBrews,brewWait,stoneLeft,stoneWait,...skillPair,...sources.map(b=>b.textContent+b.disabled)].join('|')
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
    text(glyphEl,src?.firstChild?.textContent||'✦')
    text(lblEl,move)
    btn.disabled=!!src?.disabled
    btn.dataset.ability=move
   }else{
    const k=skillPair[i]
    const empty=k===null||!!requirement(k)
    const src=!empty?el('skills').children[k-5]:null
    text(glyphEl,empty?'+':(src?.firstChild?.textContent||'✦'))
    text(lblEl,empty?'Equip':labels[k])
    btn.disabled=empty?!!r.fighter?.locked:!!src?.disabled
    btn.dataset.ability=empty?'empty':labels[k]
    // Sync Bird's-Eye Map quick-equip buttons
    const mapBtn=row.children[i]?.firstChild
    if(mapBtn){
     text(mapBtn.firstChild,empty?'+':(src?.firstChild?.textContent||'✦'))
     text(mapBtn.children[1],empty?'Slot '+(i+1):labels[k])
     text(mapBtn.lastChild,empty?'Tap to equip':'Tap to swap')
    }
   }
  })
 }

 return {
  loadout:current,live:false,wing:0,height:470,width:400,scale:2,banner,
  center(){return this.live?Math.round(this.height/2)+(run.travel?0:16):260},
  layout(on,r){
   document.body.classList.toggle('playing',!!on)
   expand(false);close();stamp=''
   this.live=!!on;this.wing=0
   if(!on)return [400,r?600:470,2]
   return this.measure(r)
  },
  measure(r){
   const dpr=window.devicePixelRatio||1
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
   text(staff.lastChild,r.hp+' / '+stats.hp)
   const pct=Math.min(100,Math.max(0,100*r.hp/stats.hp))+'%'
   if(staff.firstChild.style.width!==pct)staff.firstChild.style.width=pct
   const location=r.subzone?locationName():atlas[r.land.id][0]
   text(place.firstChild,location.replace('Flower-Fruit Mountain','Flower-Fruit Mtn'))
   if(!r.travel){
    const area=r.roam?.pack?.name||(r.fighter?Fighter.target(r).name:null)||r.zoneName||'Battle'
    text(place.lastChild,' · Lv '+(arenaWins()+1)+' · '+stage+'/10 · '+area)
    if(place.title!==area)place.title=area
    const timer=r.fighter&&!r.roam&&r.wave>=8?(r.wave===10?(r.battleTime>=45?'FURY ×2.5':(r.foes.some(f=>f.phase2)?'ENRAGED · ':'')+Math.ceil(45-r.battleTime)+'s'):(r.battleTime>=25?'RAGE ×1.5':Math.ceil(25-r.battleTime)+'s'))+' · ':''
    text(el('damage'),timer+'Damage  '+(r.damage||0))
    combat(r)
   }else if(!campBanner.hidden){
    clearTimeout(bannerTimer);campBanner.hidden=true
   }
  },
  note(r,q,len){
   const [title,body]=r.localGoal?[r.localGoal.name,southCamp.detail(r,r.localGoal)]:q?[q.title,q.detail]:quest(r)
   if(place.title)place.removeAttribute('title')
   text(place.lastChild,' · Lv '+(arenaWins()+1)+' · '+Math.round(len/unitsPerMetre)+' m')
   const follow=action.textContent==='Follow quest'
   if(hud.classList.contains('follow')!==follow)hud.classList.toggle('follow',follow)
   const f=r.fighter
   let label=title,suffix=''
   if(f&&!r.localGoal){
    const heals=Math.max(0,(typeof brewLimit==='function'?brewLimit():2)-f.drinks)
    if(q?.type==='fight')label=q.label.replace(/^The /,'')+' '+(r.wave+1)+'/10'
    suffix=' · '+heals+' heal'+(heals===1?'':'s')+' · Raft '+f.materials.length+'/4'
   }else if(!r.localGoal) suffix=' · '+(r.wave+1)+'/10'
   text(task.firstChild.firstChild,'◆ '+label)
   text(task.firstChild.lastChild,suffix)
   detailTitle=title;detailBody=body||''
   materials=f&&!r.localGoal?f.materials:null
   if(materials){
    detailBody=q?.type==='fight'?body.split(' · ')[0]:body.split('Raft Materials:')[0]
   }
   kit=f?(f.locked?'Loadout locked':'Tap + Equip to swap skills'):''
   if(!details.hidden)refreshDetails()
  }
 }
})()
