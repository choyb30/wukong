// The Home Screen (look A): puts the Game tab's start screen in one painted scene with a single big button.
// The other ways to play wait under "More ways to play". The Today tab is drawn by draw() in app.js and
// renderInto in habits-first-w25-addon.js; all of the look is in home-screen.css (tuning at its top).
const HomeScreen=(()=>{
 // WORDS · what a button on the start screen says here: [part of its old text, name, short note]
 const WAYS=[
  ['Story · Save','Continue the story','Saves your progress and XP'],
  ['Challenge','Challenge','Limited health'],
  ['Play Flower-Fruit quests','Replay the quests','Your story stays as it is'],
  ['Misty Ravine','Misty Ravine','The tutorial'],
  ['Walk the Underworld','Walk the Underworld','Map 2 so far, nothing is saved']
 ]
 // AREAS · which painting stands behind him (colours in home-screen.css). It follows the story, not his feet: the main
 // quest's number, 0 to 9, then the Dragon Palace and the Underworld. Nothing is saved for it.
 const NAMES={lingtai:'Mount Lingtai',palace:'Dragon Palace',underworld:'The Underworld'}   // the others are Flower-Fruit Mountain
 const AREAS=['foothills','peach','bamboo','bamboo','bamboo','lingtai','lingtai','lingtai','frost','frost']
 function area(){
  const cp=db.checkpoint
  if(db.under&&(db.wins>0||db.palace?.step>6))return 'underworld'   // looking around there in practice doesn't count
  if(db.palace?.step||db.palace?.in)return 'palace'
  if(db.wins>0)return 'frost'          // Havoc is beaten, he is still on the mountain
  if(!cp||cp.fighter)return 'foothills'
  return cp.subzone==='lingtai'?'lingtai':AREAS[cp.wave]||'foothills'
 }
 const place=()=>{const a=area();if(document.body.dataset.area!==a)document.body.dataset.area=a}
 let open=false
 const el=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n}

 function dress(){
  if(run||!panel.querySelector('#idleSpace')||panel.querySelector('.homeGo'))return
  const main=panel.querySelector('button.gold'),title=panel.querySelector('h2'),lines=[...panel.querySelectorAll('p')]
  if(!main||!title)return
  const others=[...panel.querySelectorAll('button')].filter(b=>b!==main)
  const head=el('div','homeTitle'),him=el('div','homeHim'+(formStage===0?' first':'')),go=el('div','homeGo'),more=el('div','homeMore'),mat=el('div','vowMat')
  // The big name is the place he is in. The old text here was the next camp or quest ("Smoldering Foothill"),
  // which read as a wrong place name; the Logbook has the next goal.
  title.textContent=!freeMode&&!mountainReplay&&NAMES[area()]||$('arenaTitle').textContent
  head.append(title)
  him.innerHTML='<img src="'+(formStage===0?'art/home-wukong.webp':WukongForms.portrait(formStage))+'" alt="'+names[formStage]+'">'
  const first=lines.find(p=>/^Demons/.test(p.textContent)),stat=lines[0]
  if(first)go.append(first)
  else if(!freeMode)go.append(el('p','',stat.textContent.replace('♥ ',', ').replace(' max HP',' health').replace('✦ ',', ').replace(/\s+,/g,',').trim()))
  if(freeMode&&/camp fights/.test(main.textContent))main.textContent='Start practice'
  go.append(main)
  for(const b of others){
   const w=WAYS.find(w=>b.textContent.startsWith(w[0]))
   if(w)b.innerHTML='<b class=cut>'+w[1]+'</b><small>'+w[2]+'</small>'
   mat.append(b)
  }
  if(!freeMode&&!mountainReplay&&(db.wins>0||db.checkpoint)){
   const b=el('button','','<b class=cut>Unlimited practice</b><small>Any form and level, no XP</small>')
   b.onclick=()=>{open=false;setFree(true)}
   mat.prepend(b)
  }
  panel.replaceChildren(panel.querySelector('#idleSpace'),him,head,go)
  if(!mat.children.length)return
  const flip=el('button','')
  const show=()=>{more.classList.toggle('open',open);flip.textContent=open?'Close':'More ways to play';flip.setAttribute('aria-expanded',open)}
  flip.onclick=()=>{open=!open;show();if(open){unroll(more);window.HomeSounds?.unroll()}}
  more.append(mat,flip);show();panel.append(more)
 }
 // ---- The strip behind the clock ----
 // On an iPhone the app starts below the clock (see .strip in home-screen.css). Today and Game rest scrolled down by the
 // height of that strip, so the painting shows behind the clock. #today?strip=62 in the address tries it on a computer.
 const TRY=+(location.search.match(/strip=(\d+)/)||[])[1]||0
 function strip(){
  if(TRY)return TRY
  if(!navigator.standalone||innerWidth>innerHeight)return 0
  const probe=el('div','');probe.style.cssText='position:fixed;height:env(safe-area-inset-top,0px)'
  document.body.append(probe);const room=probe.offsetHeight;probe.remove()
  const gap=screen.height-innerHeight
  return room<1&&gap>=20&&gap<=90?gap:0          // room: this phone already lets the page run up there
 }
 let held=false,wait=0
 function rest(smooth){
  const b=document.body,on=!b.classList.contains('playing')&&(!$('today').hidden||!!panel.querySelector('#idleSpace')),h=on?strip():0
  b.classList.toggle('strip',h>0);b.style.setProperty('--strip',h+'px')
  if(h&&!held&&scrollY<h)scrollTo({top:h,behavior:smooth?'smooth':'instant'})
 }
 const settle=()=>{clearTimeout(wait);wait=setTimeout(()=>rest(true),140)}
 addEventListener('scroll',settle,{passive:true})
 addEventListener('touchstart',()=>{held=true},{passive:true})
 for(const e of ['touchend','touchcancel'])addEventListener(e,ev=>{held=ev.touches.length>0;settle()},{passive:true})
 for(const e of ['hashchange','pageshow','resize'])addEventListener(e,()=>rest())
 // ---- The bamboo unrolls ----
 // As you scroll, the rolled-up end turns and gets thinner the more is open (numbers for home-screen.css).
 const TURN=9,THICK=.4   // pixels of scrolling for a quarter turn; how much thicker the roll is while a lot is still rolled up
 let due=0,shown=null
 function turn(){
  due=0
  const box=$('habits'),mat=box.querySelector('.vowMat');if(!mat||$('today').hidden)return
  const left=Math.max(0,mat.getBoundingClientRect().bottom-innerHeight)
  // One clack for each slat that rolls in or out at the bottom of the screen
  const slats=[...mat.children].filter(n=>n.getBoundingClientRect().bottom<innerHeight).length
  if(shown!==null&&slats!==shown)window.HomeSounds?.slat()
  shown=slats
  box.style.setProperty('--turn',(4-Math.ceil(left/TURN)%4)%4)   // stands still once everything is open
  box.style.setProperty('--thick',(1+THICK*Math.min(1,left/300)).toFixed(3))
 }
 const later=()=>{if(!due)due=requestAnimationFrame(turn)}
 addEventListener('scroll',later,{passive:true});addEventListener('resize',later)
 // Once when the app opens, and each time More ways to play opens
 function unroll(box){
  const mat=box.querySelector('.vowMat');if(!mat)return
  const m=mat.getBoundingClientRect(),over=Math.max(0,m.bottom-innerHeight)   // what lies below the screen stays rolled up
  box.style.setProperty('--over',over+'px');box.style.setProperty('--shut',Math.max(0,m.height-over-70)+'px')
  box.classList.add('unroll');setTimeout(()=>box.classList.remove('unroll'),1100)
 }
 const opened=setInterval(()=>{
  if(document.getElementById('wukongSplash')||$('today').hidden||!$('habits').querySelector('.vowMat'))return
  clearInterval(opened);later();if(!document.hidden){unroll($('habits'));window.HomeSounds?.unroll()}
 },60)
 const was=menu
 menu=function(){place();was.apply(this,arguments);dress();rest()}
 const drew=draw
 draw=function(){place();drew.apply(this,arguments);rest()}
 addEventListener('hashchange',()=>{open=false})
 place();dress();rest()
 return {dress,unroll,area}
})()
