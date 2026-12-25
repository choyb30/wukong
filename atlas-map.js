// Journey atlas: the East to West chapter-select scroll. Opens over the game, starting at
// the East (right) end. The painting loads only while the atlas is open.
const AtlasMap=(()=>{
 // ---- Tuning ----
 const SRC='art/atlas-scroll.webp?v=1',RATIO=2048/876
 // Chapter pins as fractions of the painting (0,0 = top left), in story order.
 const PINS=[[.85,.45],[.935,.80],[.685,.13],[.66,.80],[.49,.76],[.535,.24],[.345,.29],[.385,.80],[.18,.60],[.083,.23]]
 const SWIPE_CLOSE=90        // pixels dragged down to close

 let root,wrap,strip,card,tip,moved=false,tipTimer=0,wasActive=false,back=null
 function releaseInput(){
  drag=null;combatTouch=null;travelTouch=null;keys.clear()
  if(run)run.charging=0
 }
 const reached=()=>mountainReplay?0:db.wins
 // done, here, open (practice only) or locked
 function state(i){
  if(freeMode&&!mountainReplay)return i===practice?'here':'open'
  const n=reached()
  return i<n?'done':i===n||(i===PINS.length-1&&n>=PINS.length)?'here':'locked'
 }
 // In Unlimited mode chapter 2 opens the Underworld (underLevel in app.js), so it carries that name there.
 const under=i=>i===1&&freeMode&&!mountainReplay
 const title=i=>under(i)?'The Underworld':atlas[i][0]
 const about=i=>under(i)?'The dark road through Yellow Springs, up to the Ghost Gate':atlas[i][2].split('. ')[0].replace(/\.$/,'')
 function build(){
  root=document.createElement('div')
  root.id='journeyAtlas';root.hidden=true
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Journey atlas')
  root.innerHTML='<div class="jaScroll" tabindex="-1"><div class="jaStrip"><svg viewBox="0 0 1000 428" preserveAspectRatio="none" aria-hidden="true"><polyline/><polyline/></svg></div></div>'+
   '<div class="jaTitle"><strong>Journey to the West</strong><span>Swipe right to travel West</span></div>'+
   '<button type="button" class="jaClose" aria-label="Close atlas">✕</button><div class="jaTip" role="status"></div><div class="jaCard" hidden></div>'
  wrap=root.querySelector('.jaScroll');strip=root.querySelector('.jaStrip')
  card=root.querySelector('.jaCard');tip=root.querySelector('.jaTip')
  PINS.forEach(([x,y],i)=>{
   const b=document.createElement('button')
   b.type='button';b.className='jaPin';b.style.left=x*100+'%';b.style.top=y*100+'%'
   b.innerHTML='<b></b><span></span>'
   b.onclick=()=>{if(!moved)pick(i)}
   strip.append(b)
  })
  root.querySelector('.jaClose').onclick=close
  root.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='Escape')close()
   if(e.key==='Tab'){
    const all=[...root.querySelectorAll('button')].filter(b=>b.offsetParent),k=all.indexOf(document.activeElement)
    if(e.shiftKey?k<=0:k===all.length-1){e.preventDefault();all[e.shiftKey?all.length-1:0].focus()}
   }
  })
  wrap.addEventListener('wheel',e=>{if(!e.deltaX&&e.deltaY){wrap.scrollLeft-=e.deltaY;e.preventDefault()}},{passive:false})
  // Touch scrolls natively sideways (touch-action: pan-x). A mouse drags the scroll.
  let from=null
  wrap.addEventListener('pointerdown',e=>{from={x:e.clientX,y:e.clientY,left:wrap.scrollLeft,id:e.pointerId,mouse:e.pointerType==='mouse'};moved=false})
  addEventListener('pointermove',e=>{
   if(!from||e.pointerId!==from.id)return
   if(Math.hypot(e.clientX-from.x,e.clientY-from.y)>8)moved=true
   if(from.mouse&&moved)wrap.scrollLeft=from.left-(e.clientX-from.x)
  })
  addEventListener('pointerup',e=>{
   if(!from||e.pointerId!==from.id)return
   const dx=e.clientX-from.x,dy=e.clientY-from.y
   from=null
   if(dy>SWIPE_CLOSE&&dy>2*Math.abs(dx))close()
  })
  addEventListener('pointercancel',()=>{from=null})
  addEventListener('resize',()=>{if(!root.hidden)fit()})
  document.body.append(root)
 }
 function fit(){
  const right=wrap.scrollWidth-wrap.scrollLeft-wrap.clientWidth
  strip.style.width=Math.max(wrap.clientWidth,Math.round(wrap.clientHeight*RATIO))+'px'
  wrap.scrollLeft=wrap.scrollWidth-wrap.clientWidth-right
 }
 function draw(){
  const [all,walked]=root.querySelectorAll('polyline'),n=freeMode&&!mountainReplay?PINS.length:reached()+1
  const line=list=>list.map(([x,y])=>x*1000+','+y*428).join(' ')
  all.setAttribute('points',line(PINS));walked.setAttribute('points',line(PINS.slice(0,n)))
  strip.querySelectorAll('.jaPin').forEach((b,i)=>{
   const s=state(i)
   b.className='jaPin '+s
   b.firstChild.textContent=s==='done'?'✓':String(i+1)
   b.lastChild.textContent=title(i)
   b.setAttribute('aria-label','Chapter '+(i+1)+', '+title(i)+', '+{done:'completed',here:'current',open:'open',locked:'locked'}[s])
  })
 }
 function say(text){
  clearTimeout(tipTimer);tip.textContent=text;tip.classList.add('on')
  tipTimer=setTimeout(()=>tip.classList.remove('on'),2600)
 }
 function pick(i){
  const s=state(i)
  if(s==='locked'){
   card.hidden=true
   say('Ch. '+(i+1)+' · '+atlas[i][0]+' · Finish '+(i===reached()+1?'Ch. '+i:'Ch. '+(reached()+1)+' to '+i)+' to unlock')
   return
  }
  tip.classList.remove('on')
  const fighting=run&&!run.travel
  const label=s==='here'?(run?(fighting?'Back to the fight':'Keep exploring'):'Enter'):s==='open'?'Practise here':i===0&&!run?'Replay quests':''
  card.innerHTML='<small>CHAPTER '+(i+1)+(s==='done'?' · COMPLETED':'')+'</small><strong>'+title(i)+'</strong><p>'+about(i)+'.</p>'
  if(label){
   const go=document.createElement('button')
   go.type='button';go.className='gold';go.textContent=label;go.onclick=()=>enter(i,s)
   card.append(go)
  }
  card.hidden=false
 }
 function enter(i,s){
  const here=s==='here'&&run
  close()
  if(here){if(!active)startFight();return}
  if(s==='open'){$('levelPick').value=i+1;resetPractice()}
  if(location.hash!=='#game'){history.replaceState(null,'','#game');route()}
  if(s==='done')startMountainReplay(false,true)
  else startFight()
  // Only the first map has loading paintings. Other chapters start straight away.
  const key=run&&LoadingScreen.area(run)
  if(key&&!LoadingScreen.busy&&!navigator.webdriver&&!/[?&]noloading\b/.test(location.search))LoadingScreen.show(key)
 }
 function open(){
  if(!root)build()
  if(!root.hidden||modal.open||window.LoadingScreen?.busy)return
  if(run?.travel?.full)toggleMap()
  back=document.activeElement
  releaseInput()
  wasActive=active;active=false
  root.hidden=false;card.hidden=true;tip.classList.remove('on')
  const img=document.createElement('img')
  img.src=SRC;img.alt='';img.draggable=false
  img.onerror=()=>say('The atlas painting did not load. Chapters still work.')
  strip.prepend(img)
  draw();fit();wrap.scrollLeft=wrap.scrollWidth
  // Later chapters: bring the current pin into view, still starting from the East.
  const x=PINS[Math.min(PINS.length-1,freeMode?practice:reached())][0]*strip.offsetWidth
  if(x<wrap.scrollLeft+40)wrap.scrollLeft=x-wrap.clientWidth/2
  root.querySelector('.jaClose').focus({preventScroll:true})
 }
 function close(){
  if(!root||root.hidden)return
  root.hidden=true
  const img=strip.querySelector('img');if(img){img.onerror=null;img.removeAttribute('src');img.remove()}
  releaseInput()
  if(wasActive&&run&&location.hash==='#game'&&!panel.innerHTML){
   active=true;last=performance.now();resizeViewport();deck();paint()
  }
  wasActive=false
  if(back?.isConnected)back.focus({preventScroll:true})
 }
 addEventListener('hashchange',()=>{wasActive=false;close()})
 return {open,close,pins:PINS,get shown(){return !!root&&!root.hidden}}
})()
window.AtlasMap=AtlasMap
