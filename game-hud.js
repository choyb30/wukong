// Display only. The original deck owns availability, cooldowns and all actions.
const gameHUD=(()=>{
 const el=id=>document.getElementById(id)
 const field=el('field'), hud=el('hud')
 field.insertAdjacentHTML('beforeend',`<div id="crown"><div id="staff"><i></i><b></b></div>
 <div id="place"><strong></strong><span></span></div><small id="damage"></small></div>`)
 hud.insertAdjacentHTML('beforeend',`<div id="taskCard"><strong></strong><span></span></div><div id="jadeRow"></div><div id="choices" hidden></div>`)
 const row=el('jadeRow'),picker=el('choices'),staff=el('staff'),place=el('place'),task=el('taskCard')
 const text=(node,s)=>{if(node.textContent!==s)node.textContent=s}
 const storage='wukong25_loadout_v1'
 let slots=[],stamp='',lastAnimal,hold
 try{
  const saved=JSON.parse(localStorage.getItem(storage))
  if(Array.isArray(saved)&&saved.length===5&&new Set(saved.filter(k=>k!==null)).size===saved.filter(k=>k!==null).length&&saved.every(k=>k===null||(Number.isInteger(k)&&k>=0&&k<15))&&saved.some(k=>k!==null&&k<5))slots=saved
 }catch{}
 const namesForSlots=()=>[...moves,...arts.map(a=>a[1]),...forms72.map(f=>f[0]),'Stone']
 function requirement(k){
  if(k<5)return formStage>=2&&k?'Early forms only':stats.n<cost[k]?cost[k]+' habits':''
  return k<11?lockReason(k-5):k<14?formLock(k-11):''
 }
 function current(){
  const available=[0,1,2,3,4,14,5,6,7,8,9,10,11,12,13].filter(k=>!requirement(k))
  const set=Array.from({length:5},(_,i)=>available.includes(slots[i])?slots[i]:null)
  const spare=available.filter(k=>!set.includes(k))
  if(!set.some(k=>k!==null&&k<5))set[Math.max(0,set.indexOf(null))]=spare.shift()
  return set.map(k=>k??spare.shift()??null)
 }
 function close(){clearTimeout(hold);picker.hidden=true;row.inert=false}
 function options(i){
  if(!active||run.fighter?.locked||(run.travel&&!run.fighter)||run.animal)return
  const set=current()
  picker.replaceChildren()
  const header=document.createElement('strong')
  header.textContent='Equip slot '+(i+1)+' · Keep one basic attack'
  picker.append(header)
  namesForSlots().forEach((name,k)=>{
   const b=document.createElement('button'),old=set.indexOf(k),next=set.slice()
   if(old>=0)next[old]=next[i]
   next[i]=k
   const why=requirement(k)||(!next.some(n=>n!==null&&n<5)?'Basic required':'')
   b.disabled=!!why
   b.textContent=name+(why?' · '+why:old===i?' ✓':old>=0?' ⇄':'')
   b.onclick=()=>{
    if(run.fighter?.locked)return
    slots=next
    try{localStorage.setItem(storage,JSON.stringify(slots))}catch{}
    close();stamp=''
    if(!run.travel&&formStage<2&&!slots.includes(selected))el('moves').children[slots.find(n=>n!==null&&n<5)].click()
   }
   picker.append(b)
  })
  const done=document.createElement('button')
  done.textContent='Close';done.onclick=close;picker.append(done)
  picker.hidden=false;row.inert=true;done.focus({preventScroll:true})
 }
 picker.setAttribute('role','dialog')
 picker.setAttribute('aria-label','Equip abilities')
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 field.addEventListener('pointerdown',e=>{if(!picker.contains(e.target)&&!row.contains(e.target))close()})
 for(let i=0;i<5;i++){
  const slot=document.createElement('div')
  slot.innerHTML='<button class="use"><b></b><span></span><small></small></button><button class="swap" aria-label="Swap slot '+(i+1)+'">⇄</button>'
  slot.lastChild.onclick=()=>options(i)
  slot.onpointerdown=e=>{if(!drag&&e.target!==slot.lastChild)hold=setTimeout(()=>options(i),460)}
  slot.onpointerup=slot.onpointercancel=slot.onpointerleave=()=>clearTimeout(hold)
  row.append(slot)
 }
 function combat(r){
  const animal=!!r.animal
  if(animal!==lastAnimal){close();lastAnimal=animal}
  const sources=[...el('skills').children,el('stone')]
  if(!el('moves').children.length||sources.length<(animal?5:10))return
  const signature=[!!r.fighter?.locked,animal,selected,formStage,stats.n,stats.atk,el('attack').disabled,...slots,...sources.map(b=>b.textContent+b.disabled+b.title)].join('|')
  if(signature===stamp)return
  stamp=signature
  const set=animal?[0,5,6,7,8]:r.fighter?.locked||current(),labels=namesForSlots()
  ;[...row.children].forEach((slot,i)=>{
   const k=set[i],basic=k!==null&&k<5,empty=k===null
   const source=basic||empty?el('attack'):sources[k-5]
   const b=slot.firstChild
   const label=empty?(r.fighter?.locked?'Empty':'Equip'):animal&&i?(i===4?'Return':forms72[r.animal.i][3+i][0]):k===14?source.lastChild.textContent:labels[k]
   const glyph=empty?'+':basic?['⚔','✧','↷','↑','ϟ'][k]:animal?(i===4?'↶':source.lastChild.textContent):source.firstChild.textContent
   text(b.firstChild,glyph);text(b.children[1],label)
   text(b.lastChild,basic?el('moves').children[k].lastChild.textContent:'')
   slot.classList.toggle('basic',basic)
   b.disabled=empty?!!r.fighter?.locked:source.disabled;b.title=empty?'Equip':basic?label:source.title||label
   b.dataset.ability=empty?'empty':animal?label:labels[k]
   b.onclick=()=>{
    if(!picker.hidden)return
    if(r.travel)return options(i)
    if(empty)return options(i)
    if(basic){
     if(!animal&&formStage<2&&selected!==k)el('moves').children[k].click()
     el('attack').click()
    }else (el('skills').children[k-5]||el('stone')).click()
   }
   slot.lastChild.hidden=animal||!!r.fighter?.locked
  })
 }
 return {
  loadout:current,live:false,wing:0,height:470,width:400,scale:2,
  center(){return this.live?Math.round(this.height/2)+(run.travel?0:24):260},
  layout(on,r){
   document.body.classList.toggle('playing',!!on)
   close();stamp=''
   this.live=!!on;this.wing=0
   if(!on)return [400,r?600:470,2]
   const ratio=field.clientWidth/Math.max(1,field.clientHeight)
   const fort=!!(r?.fighter&&!r.travel&&!r.roam),height=fort?Math.max(945,Math.round(560/ratio)):Math.max(540,Math.round(400/ratio))
   this.wing=Math.max(0,Math.round((height*ratio-400)/2))
   return [400+2*this.wing,height,Math.min(3,devicePixelRatio||1)*field.clientHeight/height]
  },
  frame(r){
   if(!active||!r)return
   const special=!!(r.travel?.full||r.hall||r.vista)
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
   text(place.firstChild,r.subzone?locationName():atlas[r.land.id][0])
   if(!r.travel){
    text(place.lastChild,'Lv '+(arenaWins()+1)+' · Stage '+stage+'/10 · '+(r.roam?.pack?.name||(r.fighter?Fighter.target(r).name:null)||r.zoneName||'Battle'))
    const timer=r.fighter&&!r.roam&&r.wave>=8?(r.wave===10?(r.battleTime>=45?'FURY ×2.5':(r.foes.some(f=>f.phase2)?'ENRAGED · ':'')+Math.ceil(45-r.battleTime)+'s'):(r.battleTime>=25?'RAGE ×1.5':Math.ceil(25-r.battleTime)+'s'))+' · ':''
    text(el('damage'),timer+'Damage  '+(r.damage||0))
    combat(r)
   }
  },
  note(r,q,len){
   const [title,body]=r.localGoal?[r.localGoal.name,southCamp.detail(r,r.localGoal)]:q?[q.title,q.detail]:quest(r)
   text(place.lastChild,'Lv '+(arenaWins()+1)+ (r.fighter?(r.fighter.locked?' · Loadout locked': ' · Map to equip'):' · Quest '+(r.wave+1)+'/10')+' · '+Math.round(len/unitsPerMetre)+' m')
   const follow=el('attack').textContent==='Follow quest'
   if(hud.classList.contains('follow')!==follow)hud.classList.toggle('follow',follow)
   text(task.firstChild,'◆ '+title)
   text(task.children[1],body)
  }
 }
})()
