// Painted HP staff, jade Qi bar, portrait medallion and the menu at the top right.
// Display only: game-hud.js still owns the numbers. If the art doesn't load, the old CSS
// bars stay. The styles are at the end of style.css, the look of the buttons in game-buttons.css; the art is cut by tools/cut-hud.py.
;(()=>{
 const LOW_HP=.25             // the HP bar pulses below this share of health
 const GHOST_DELAY=350        // ms before the pale damage trail follows
 const crown=$('crown'),staff=$('staff'),qiBar=$('qiBar'),field=$('field')
 const make=(tag,id,html='')=>{const n=document.createElement(tag);n.id=id;n.innerHTML=html;if(tag==='button')n.type='button';return n}
 function releaseInput(){
  drag=null;combatTouch=null;travelTouch=null;keys.clear()
  if(run)run.charging=0
 }

 const ghost=make('u','staffGhost');staff.prepend(ghost)
 const medal=make('button','hudMedal','<img alt="">')
 medal.setAttribute('aria-label','Character and equipment')
 // A future character sheet only has to define window.LoadoutSheet={toggle(){}}.
 medal.onclick=e=>{
  e.stopPropagation();releaseInput()
  if(window.LoadoutSheet?.toggle)LoadoutSheet.toggle()
  else armory()
 }
 const pills=make('div','pillBar','<button type="button" id="pillToggle" aria-expanded="true" aria-controls="pillList"></button><div id="pillList"></div>')
 const list=pills.lastChild,toggle=pills.firstChild
 const habitsPill=make('button','habitsPill','Habits')
 habitsPill.onclick=()=>{releaseInput();location.hash='today'}
 $('packField').textContent='Rucksack'
 list.append($('packField'))
 list.append(habitsPill)
 function expand(on){
  pills.classList.toggle('shut',!on)
  toggle.setAttribute('aria-expanded',String(on))
  toggle.setAttribute('aria-label',on?'Hide menu':'Show menu')
  toggle.textContent=on?'›':'☰'   // game-buttons.css shows a stamp instead
 }
 toggle.onclick=()=>{releaseInput();expand(pills.classList.contains('shut'))}
 list.addEventListener('click',()=>expand(false))
 for(const n of [medal,pills])n.addEventListener('pointerdown',e=>e.stopPropagation())
 crown.append(medal,pills);document.body.classList.add('pillHud');expand(false)
 // The staff stamp: takes the staff out of his ear or puts it away on the map (StaffMoves.toggle). pointerdown, not
 // click: a second finger that taps while the first one steers gives no click on a phone.
 const staffBtn=make('button','staffBtn','Take out the staff');staffBtn.hidden=true
 const useStaff=()=>{if(active&&StaffMoves.toggle(run))window.staffButtonUsed=true}
 staffBtn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();useStaff()})
 staffBtn.addEventListener('click',e=>{if(!e.detail)useStaff()})   // keyboard and screen readers
 addEventListener('keydown',e=>{if(!staffBtn.hidden&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))useStaff()})
 $('hud').append(staffBtn)
 let staffOut=null
 const mapBtn=$('mapBtn')
 let mapWord=''

 const sheets=['medal','hp-full','hp-empty','qi-full','qi-empty','qi-ready']
 Promise.all(sheets.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=ok;i.onerror=no;i.src='art/hud/'+n+'.webp'})))
  .then(()=>crown.classList.add('hudArt')).catch(()=>{})

 const base=gameHUD.frame
 let hp=-1,qi=-1,low=null,ready=null,travel=null,form=-1,timer=0
 gameHUD.frame=function(r){
  base.apply(this,arguments)
  if(!active||!r)return
  const share=Math.min(1,Math.max(0,r.hp/stats.hp))
  if(share!==hp){
   const fell=share<hp
   hp=share;staff.style.setProperty('--p',share)
   clearTimeout(timer)
   if(fell)timer=setTimeout(()=>ghost.style.setProperty('--p',hp),GHOST_DELAY)
   else ghost.style.setProperty('--p',share)
  }
  const cap=HabitQi.max(r),part=cap?Math.min(1,Math.max(0,(r.qi??cap)/cap)):0
  if(part!==qi){qi=part;qiBar.style.setProperty('--p',part)}
  const isLow=share>0&&share<LOW_HP
  if(isLow!==low)staff.classList.toggle('low',low=isLow)
  let can=false
  if(!r.travel&&!r.qiCast)for(const q of gameHUD.qiSkills)if(gameHUD.loadout().includes(q.id)&&(r.qi??cap)>=q.cost&&!(r.qiCd?.[q.key]>0))can=true
  if(can!==ready)qiBar.classList.toggle('ready',ready=can)
  if(!!r.travel!==travel){travel=!!r.travel;expand(false)}
  if(mapBtn.textContent!==mapWord){mapWord=mapBtn.textContent;mapBtn.classList.toggle('stamp',mapWord==='Map')}   // 'Leave cave' stays in words
  const mayStaff=StaffMoves.canToggle(r)
  if(staffBtn.hidden===mayStaff)staffBtn.hidden=!mayStaff
  if(mayStaff){const out=StaffMoves.carrying(r);if(out!==staffOut){staffOut=out;staffBtn.classList.toggle('out',out);staffBtn.textContent=out?'Put the staff away':'Take out the staff'}}
  const mine=WukongForms.face(formStage);if(form!==mine)medal.firstChild.src=form=mine
 }

 // Phase 05: Restrained cached soft contrast halo behind Wukong over busy scenery (zero ctx.filter, zero per-frame allocations)
 if(typeof heroSprite==='function'&&typeof c!=='undefined'){
  const halo=(typeof SeaMemory!=='undefined'?SeaMemory.canvas():document.createElement('canvas'))
  halo.width=halo.height=64
  const hg=halo.getContext('2d'),gr=hg.createRadialGradient(32,32,6,32,32,32)
  gr.addColorStop(0,'rgba(255,248,224,0.34)')
  gr.addColorStop(0.55,'rgba(255,242,204,0.14)')
  gr.addColorStop(1,'rgba(255,242,204,0)')
  hg.fillStyle=gr;hg.fillRect(0,0,64,64)
  const heroBase=heroSprite
  heroSprite=function(r){
   if(r&&!r.dying&&!r.flight&&Number.isFinite(r.x)&&Number.isFinite(r.y)){
    c.save()
    c.globalAlpha=.72
    c.drawImage(halo,r.x-34,r.y-56,68,68)
    c.restore()
   }
   return heroBase.apply(this,arguments)
  }
 }
})()
