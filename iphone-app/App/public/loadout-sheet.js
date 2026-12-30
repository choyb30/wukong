// Character Loadout: rice-paper sheet with 8 slots, 5 tiers, with Wukong in his present form in the middle.
// Tier numbers and unlock rules: LOADOUT in habit-progression-addon.js. Styles: end of style.css.
// Art: art/gear-icons.webp (the 40 pieces, built by tools/build-gear-icons.py) and art/loadout-ui/ (paper from Hayden's painting,
// frames and buttons, built by tools/build-loadout-paper.py and build-loadout-ui.js). Fonts: fonts/.
const LoadoutSheet=(()=>{
 const FEET=19                // how far Wukong's feet are below his middle; the jade mist ring sits there
 const BOSS_REACH=90          // the same for the shrines beside bosses, which stand in small places
 const SHRINE_REACH=150       // how close to a Camp Shrine you must stand to attune
 const VILLAGE_REACH=240      // the whole village square counts as one
 const SWIPE_CLOSE=70         // pixels to drag the sheet down before it closes (a quick flick needs less)
 const WHEEL_CLOSE=60         // the same for two fingers on a trackpad
 const HP=WukongHabitProgression,SLOTS=HP.LOADOUT_SLOTS
 const LEFT=['head','chest','belt','weapon'],RIGHT=['shoulders','gloves','pants','shoes']
 // One line per locked tier (T2-T5). Never a number or a formula.
 const CLUES={
  head:['Thunder marks the band of one who keeps small promises.','Guanyin’s gift of gold tightens only on a wandering mind. Steady yours.','Jade horns are for a brow that looks before leaping.','Ao Qin of the south keeps a helmet with phoenix feathers.'],
  chest:['The troop sews this tunic one faithful morning at a time.','Bronze remembers every dawn its wearer rose to meet.','A jade dragon wakes for those who keep coming back.','Ao Run of the Western Sea owns the golden dragon mail.'],
  belt:['A red sash is earned by the trail walked every day.','Subhuti ties a sash for each vow a disciple keeps.','A torn sash belongs to the one who keeps coming home.','Its jade buckle waits at Heaven’s southern gate.'],
  weapon:['River stones grow smooth through patience. So do fists.','The old willow yields a branch to a hand that does not quit.','No iron on this mountain is heavy enough for him.','The pillar that stilled the seas glows for its true master.'],
  shoulders:['The troop shares its cloth with those who carry their share.','Spikes sit lightly on shoulders used to daily burdens.','Jade is slow stone. It waits for shoulders that have carried long.','Two dragons guard the shoulders that held up a mountain.'],
  gloves:['Clean linen suits hands that have found honest work.','Subhuti’s disciples earn bronze by sweeping the same steps.','Green scales, one for each day the hands did their work.','Jade and gold, for hands that shook the Peach Banquet.'],
  pants:['The foothill weavers sew these for travellers who come back.','Bronze scales guard the hips of those who train at dawn.','Jade plates, added one by one, a little heavier each day.','The Seven Fairies sew these plates, between two vows.'],
  shoes:['Good sandals are won by walking a little every day.','Bronze greaves ring on the path of an unbroken journey.','Jade guards the legs that have come this far.','Ao Shun of the Northern Sea keeps boots that walk upon clouds.']
 }
 const FIRM=['The village smith makes it stronger for one who keeps coming back.','A master works on it slowly, one kept promise at a time.']   // T4 and T5 while his form is too young for jade or gold
 const CELL=232,COLUMN={head:0,chest:1,belt:2,weapon:3,shoulders:4,gloves:5,pants:6,shoes:7}   // art/gear-icons.webp: a row per tier, a column per slot
 const sheetArt=SeaMemory.image()
 function loadArt(){if(sheetArt.src)return;sheetArt.src='art/gear-icons.webp';floorArt.src='art/shrine-floor.webp';ringArt.src='art/shrine-rings.webp';shrineArt.src='art/camp-shrine.webp'}
 const el=(tag,cls,html='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.innerHTML=html;if(tag==='button')n.type='button';return n}
 let root,sheet,doll,g,seals,slotName,statusLine,perkLine,numbers,pill,attuneBtn,closeBtn
 let tiles={},slot='shoulders',tier=0,shown=false,wasActive=false,back=null,raf=0,lastDraw=0,shrineHere=false,bloomAt=-9999,inerted=[],slideTimer=0

 // ----- rules
 const cap=Gear.cap,worn=Gear.worn
 const canUpgrade=()=>!freeMode&&SLOTS.some(k=>cap(k)>worn(k))
 const fighting=()=>!!(run&&!run.travel&&!run.hall)
 // Shrines you can see on the map. Forts, villages and lit shrines have their own art.
 const SHRINE_SIZE=88,SHRINE_BY_FIRE=[74,-62]
 const camps=r=>[...(r.land.wild?.safeFire?[{x:r.land.wild.safeFire.x+SHRINE_BY_FIRE[0],y:r.land.wild.safeFire.y+SHRINE_BY_FIRE[1]}]:[]),...(r.land.campShrines||[])]
 function drawShrine(x,y,size=1){
  loadArt();if(!shrineArt.naturalWidth)return
  const h=SHRINE_SIZE*size,w=h*shrineArt.width/shrineArt.height;c.drawImage(shrineGround(SHRINE_SIZE*shrineArt.width/shrineArt.height,SHRINE_SIZE),x-110*size,y-54*size,220*size,100*size);c.drawImage(shrineArt,x-w/2,y+6*size-h,w,h)
 }
 // A boss shrine (BOSS_SHRINES in app.js) as a thing in the lists of Lingtai and the Dragon Palace.
 const standing=r=>bossShrines(r).map(s=>({x:s.x,y:s.y,w:70,h:90,draw:(g,x,y)=>drawShrine(x,y)}))
 // Called from propsView, once behind the hero (front=false) and once in front.
 let glow=0,ringsLeft=0,ringsAt=0
 // What makes it stand on the ground, as for the cart and the board: worn earth, a shadow thrown to the lower right, a dark line under the base. Drawn once.
 let under=null
 function shrineGround(w,h){
  if(under)return under
  under=SeaMemory.canvas();under.width=440;under.height=200;const g=under.getContext('2d');g.scale(2,2);g.translate(110,60)
  const spot=(x,y,rx,ry,colour,a)=>{g.save();g.translate(x,y);g.scale(rx,ry);const t=g.createRadialGradient(0,0,.35,0,0,1);t.addColorStop(0,colour);t.addColorStop(1,colour+'00');g.globalAlpha=a;g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore()}
  spot(4,2,68,25,'#5f3b18',.5)
  const cut=SeaMemory.canvas();cut.width=Math.ceil(w*2);cut.height=Math.ceil(h*2);const k=cut.getContext('2d');k.drawImage(shrineArt,0,0,cut.width,cut.height);k.globalCompositeOperation='source-in';k.fillStyle='#24160a';k.fillRect(0,0,cut.width,cut.height)
  for(let i=0;i<9;i++){g.save();g.transform(1,0,-.42,-.24,h*.42+(i%3-1)*2.2,h*.24-3+((i/3|0)-1)*1.8);g.globalAlpha=.07;g.drawImage(cut,-w/2,0,w,h);g.restore()}   // soft edge
  spot(2,0,w*.62,8,'#24160a',.7)
  cut.width=0;return under
 }
 function drawWorld(r,cy,front){
  if(!r.land||r.hall)return
  if(!r.subzone)for(const s of camps(r)){
   if(front!==undefined&&(s.y>r.py)!==front)continue
   const x=s.x-r.px+200,y=s.y-r.py+cy
   if(x<-260-gameHUD.wing||x>660+gameHUD.wing||y<-80||y>1100)continue
   drawShrine(x,y)
  }
  if(front)return
  const near=r.travel&&atShrine();glow+=((near?1:0)-glow)*.08
  if(glow<.02&&!ringsLeft)return
  loadArt();c.save()
  if(floorArt.naturalWidth&&glow>=.02){   // jade floor lights up under his feet
   const w=104,h=w*floorArt.height/floorArt.width;c.globalAlpha=glow*(.6+.15*Math.sin((r.time||0)*2.4));c.drawImage(floorArt,200-w/2,cy+FEET-h*.5,w,h)
  }
  if(ringsLeft&&ringArt.naturalWidth){    // golden rings once the sheet closes on a new tier
   const now=performance.now();ringsAt||=now;const q=(now-ringsAt)/1300
   if(q>=1)ringsLeft=ringsAt=0
   else{const w=150*(.6+q*.6),h=w*ringArt.height/ringArt.width;c.globalAlpha=Math.min(1,(1-q)*2);c.drawImage(ringArt,200-w/2,cy-34-h/2,w,h)}
  }
  c.restore()
 }
 // Every place Wukong can wake up after a defeat, with the name shown to the player.
 function shrines(r){
  const w=r.land.wild,spring=w?.peachValley?.byId?.L5
  return [...(w?.village?[{x:w.village.x-160,y:w.village.y,name:'the Village Shrine'}]:[]),
   ...camps(r).map((t,i)=>({x:t.x,y:t.y,name:t.name||(i||!w?.safeFire?'the Camp Shrine':'the Foothills Camp Shrine')})),
   ...(spring?[{x:spring.x,y:spring.y,name:'Whispering Spring Shrine'}]:[]),
   ...(r.land.shrines||[]).filter(t=>r.collected?.includes(t.id)).map(t=>({x:t.x,y:t.y,name:t.title||'the mountain shrine'}))]
 }
 function atShrine(){
  const r=run
  if(!r?.travel||!r.land)return false
  const at=r.hall?r:{x:r.px,y:r.py}
  if(bossShrines(r).some(s=>Math.hypot(at.x-s.x,at.y-s.y)<=BOSS_REACH))return true
  if(r.hall||r.subzone)return false
  const near=(p,d)=>!!p&&Math.hypot(r.px-p.x,r.py-p.y)<=d
  const w=r.land.wild
  return near(w?.safeFire,SHRINE_REACH)||camps(r).some(t=>near(t,SHRINE_REACH))||near(w?.village,VILLAGE_REACH)||near(w?.peachValley?.byId?.L5,SHRINE_REACH+40)||
   (r.land.shrines||[]).some(t=>r.collected?.includes(t.id)&&near(t,SHRINE_REACH))||
   (w?.forts||[]).some(o=>db.fighter?.cleared?.[o.id]&&near(o,SHRINE_REACH))
 }
 function attune(){
  if(tier>cap(slot)||tier===worn(slot)||fighting()||freeMode||!atShrine())return false
  db.loadout[slot]=tier
  refreshStats(true)
  if(run?.travel)saveQuest(run);else persist()
  tiles[slot].classList.remove('bloom');void tiles[slot].offsetWidth;tiles[slot].classList.add('bloom')
  bloomAt=performance.now();ringsLeft=1;ringsAt=0;render();return true
 }

 function ready(){return sheetArt.complete&&sheetArt.naturalWidth>0}
 // Wukong himself: the painting of his present form (wukong-forms.js), the same one the game uses.
 // Space is 400 x 620. He wears each piece (worn-gear.js), also the tier being tried on;
 // until that picture has loaded his whole painting stands there.
 const BODY=[1.16,1.18,1.06,1.08,1.1],MIDDLE=[.507,.511,.5,.5,.496],GROUND=592   // per form: size, and where his middle is in the painting; then where he stands
 const bodyArt=SeaMemory.image();let bodySrc=''
 function loadBody(){WornGear.load(formStage);const src=WukongForms.portrait(formStage);if(bodySrc!==src)bodyArt.src=bodySrc=src}
 function drawBody(c,t,o={}){
  const breath=1+Math.sin(t*1.7)*.006
  c.save()
  const shade=c.createRadialGradient(0,0,4,0,0,150)
  shade.addColorStop(0,'#2b1d1070');shade.addColorStop(1,'#2b1d1000')
  c.save();c.translate(200,GROUND-6);c.scale(1,.14);c.fillStyle=shade;c.fillRect(-150,-150,300,300);c.restore()
  if(o.floor&&floorArt.naturalWidth){c.globalAlpha=.8+.2*Math.sin(t*2);c.drawImage(floorArt,15,505,370,370*floorArt.height/floorArt.width*.62);c.globalAlpha=1}
  if(o.burst>0&&ringArt.naturalWidth){   // golden rings bloom behind him when a tier is attuned
   const q=1-o.burst,k=.72+q*.42,W=420*k,H=W*ringArt.height/ringArt.width
   c.globalAlpha=Math.min(1,o.burst*2.2);c.drawImage(ringArt,200-W/2,400-H/2,W,H);c.globalAlpha=1
  }
  if(o.aura){   // a strong day: soft jade light behind him
   const g2=c.createRadialGradient(200,400,30,200,400,200);g2.addColorStop(0,'#7fe0a666');g2.addColorStop(1,'#7fe0a600')
   c.globalAlpha=.75+.25*Math.sin(t*2.2);c.fillStyle=g2;c.fillRect(0,200,400,400);c.globalAlpha=1
  }
  const size=400*BODY[formStage]
  if(o.tiers&&WornGear.has(formStage))WornGear.draw(c,200,GROUND,o.tiers,breath,formStage)
  else if(bodyArt.naturalWidth)c.drawImage(bodyArt,200-size*MIDDLE[formStage],GROUND-size*breath,size,size*breath)
  c.restore()
 }
 const floorArt=SeaMemory.image(),ringArt=SeaMemory.image(),shrineArt=SeaMemory.image()
 const px=n=>Math.max(1,Math.round(n*Math.min(3,devicePixelRatio||1)))
 function drawIcon(k){
  const cv=tiles[k].querySelector('canvas'),size=px(cv.clientWidth||48);if(cv.width!==size)cv.width=cv.height=size
  const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,size,size)
  if(!ready())return
  c.imageSmoothingQuality='high'
  const q=size*.98;c.drawImage(sheetArt,COLUMN[k]*CELL,Gear.icon(k,worn(k))*CELL,CELL,CELL,(size-q)/2,(size-q)/2,q,q)
 }
 function loop(now){
  if(!shown)return
  raf=requestAnimationFrame(loop)
  if(now-lastDraw<32||!ready())return   // 30 redraws a second is plenty for breathing
  lastDraw=now
  const w=px(doll.clientWidth),h=px(doll.clientHeight)
  if(!w||!h)return
  if(doll.width!==w||doll.height!==h){doll.width=w;doll.height=h}
  const k=Math.min(w/400,h/620)
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h)
  g.imageSmoothingQuality='high';g.setTransform(k,0,0,k,(w-400*k)/2,h-620*k)
  drawBody(g,matchMedia('(prefers-reduced-motion: reduce)').matches?0:now/1000,{aura:pill.dataset.aura==='cultivated',floor:shrineHere,burst:Math.max(0,1-(now-bloomAt)/1100),tiers:look()})
 }
 // The gear the numbers are for: the real set, with an unlocked tier tried on.
 function look(){
  const w={};for(const k of SLOTS)w[k]=worn(k)
  if(tier<=cap(slot))w[slot]=tier
  return w
 }

 // ----- the sheet
 const LOCK='<svg viewBox="0 0 24 29" aria-hidden="true"><path d="M7 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="#f3e9d2" stroke-width="7"/><path d="M7 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="#33312d" stroke-width="3"/><rect x="2.5" y="12" width="19" height="15" rx="2" fill="#33312d" stroke="#f3e9d2" stroke-width="1.6"/><path d="M12 17v5" stroke="#f3e9d2" stroke-width="2.8" stroke-linecap="round"/></svg>'
 const SWORDS='<svg viewBox="0 0 24 24" aria-hidden="true"><path id="loSw" d="M2 1l4 1L17.600 13.600l1.700-1.700 1.500 1.500-2.300 2.300 3.500 3.700-1.900 1.900-3.700-3.500-2.300 2.300-1.500-1.500 1.700-1.700L3 6z"/><use href="#loSw" transform="matrix(-1 0 0 1 24 0)"/></svg>'
 const SHIELD='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 .8C15 3 18 3.800 21.500 4 21.800 13 19 20 12 23.300 5 20 2.200 13 2.500 4 6 3.800 9 3 12 .8zM12 3.600C9.600 5.100 7.300 5.800 4.700 6 4.800 12.900 6.900 18 12 20.800z"/></svg>'
 function build(){
  root=el('div');root.id='loadout';root.hidden=true
  sheet=el('section','loSheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','loTitle');sheet.tabIndex=-1
  const head=el('header','loHead','<h2 id="loTitle">C<b>haracter</b> L<b>oadout</b></h2>')
  pill=el('span','loPill');head.append(pill)
  const body=el('div','loBody'),mid=el('div','loMid')
  const col=keys=>{const d=el('div','loCol');for(const k of keys){
   const b=tiles[k]=el('button','loTile','<span>'+k+'</span><canvas aria-hidden="true"></canvas><i aria-hidden="true"></i>')
   b.onclick=()=>pick(k);d.append(b)}return d}
  doll=el('canvas','loDoll');doll.setAttribute('role','img');doll.setAttribute('aria-label','Wukong');g=doll.getContext('2d')
  numbers=el('p','loNumbers');mid.append(doll)
  body.append(col(LEFT),mid,col(RIGHT))
  const foot=el('div','loFoot'),strip=el('div','loStrip')
  seals=[0,1,2,3,4].map(i=>{const b=el('button','loSeal','<b>T'+(i+1)+LOCK+'</b>');b.onclick=()=>{tier=i;learn();render()};strip.append(b);return b})
  const status=el('p','loStatus');status.setAttribute('aria-live','polite')
  slotName=el('p','loSlot');statusLine=el('span');perkLine=el('small');status.append(statusLine,perkLine)
  const row=el('div','loActions')
  attuneBtn=el('button','loAttune','<span>Attune / Equip</span>');closeBtn=el('button','loClose','<span>Close</span>')
  attuneBtn.onclick=attune;closeBtn.onclick=()=>close();row.append(attuneBtn,closeBtn)
  foot.append(numbers,slotName,strip,status,row);sheet.append(el('div','loGrip'),head,body,foot);root.append(sheet);document.body.append(root)
  root.addEventListener('click',e=>{if(e.target===root)close()})
  root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()})
  swipe()
 }
 // Drag the sheet down anywhere to close it: touch, mouse, or two fingers on a trackpad.
 function swipe(){
  let id=null,y0=0,t0=0,dy=0,wheel=0,wheelAt=0
  const from=(k,y,t)=>{id=k;y0=y;t0=t;dy=0}
  const to=y=>{dy=Math.max(0,y-y0);if(dy>6){sheet.style.transition='none';sheet.style.transform='translateY('+dy+'px)';root.style.background='rgba(18,16,18,'+(.61*Math.max(0,1-dy/sheet.offsetHeight)).toFixed(3)+')'}}
  const back=()=>{id=null;sheet.style.transition=sheet.style.transform=root.style.background=''}
  const end=t=>{
   const go=dy>SWIPE_CLOSE||dy>28&&dy/Math.max(1,t-t0)>.45,moved=dy>6;back()
   if(moved){   // the finger may have started on a button: a swipe must not also press it
    const stop=c=>{c.stopPropagation();c.preventDefault()}
    addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>removeEventListener('click',stop,true),60)
   }
   if(go)slideOut()
  }
  // Touch has its own path: Safari can cancel a pointer drag to scroll the page, but not one we hold.
  const mine=e=>[...e.changedTouches].find(f=>f.identifier===id)
  root.addEventListener('touchstart',e=>{if(id===null){const f=e.changedTouches[0];from(f.identifier,f.clientY,e.timeStamp)}},{passive:true})
  root.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();const f=mine(e);if(f)to(f.clientY)},{passive:false})
  root.addEventListener('touchend',e=>{if(mine(e))end(e.timeStamp)})
  root.addEventListener('touchcancel',e=>{if(mine(e))back()})
  sheet.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&id===null&&!e.button)from('mouse',e.clientY,e.timeStamp)})
  addEventListener('pointermove',e=>{if(id==='mouse'&&e.pointerType!=='touch')to(e.clientY)})
  addEventListener('pointerup',e=>{if(id==='mouse'&&e.pointerType!=='touch')end(e.timeStamp)})
  root.addEventListener('wheel',e=>{
   e.preventDefault();if(e.timeStamp-wheelAt>250)wheel=0
   wheelAt=e.timeStamp;wheel+=e.deltaY;if(wheel<-WHEEL_CLOSE){wheel=0;slideOut()}
  },{passive:false})
 }
 function slideOut(){   // controls come back at once; the paper finishes sliding away behind them
  if(!shown||matchMedia('(prefers-reduced-motion: reduce)').matches)return close()
  sheet.style.transform='translateY(100%)';root.style.background='#0000';root.style.pointerEvents='none'
  close(true);clearTimeout(slideTimer);slideTimer=setTimeout(()=>{if(!shown)tuck()},240)
 }
 function tuck(){root.classList.remove('in');root.hidden=true;sheet.style.transform=root.style.background=root.style.pointerEvents=''}
 function learn(){   // reading a locked tier's clue records it
  const id=slot+'-'+(tier+1)
  if(freeMode||tier<=cap(slot)||db.loreClues.includes(id))return
  db.loreClues.push(id);persist()
 }
 function pick(k,t){
  slot=k
  tier=Number.isInteger(t)?t:cap(k)>worn(k)?cap(k):worn(k)
  render()
 }
 function render(){
  if(!shown)return
  shrineHere=atShrine();const top=cap(slot),on=worn(slot),row=HP.LOADOUT[slot],n=habitsDone()
  const aura=HP.getDailyAura(db.days,key);const pct=Math.round((aura.atkMult-1)*100);pill.textContent=aura.label+(pct?' · '+(pct>0?'+':'−')+Math.abs(pct)+'%':'');pill.dataset.aura=aura.id
  for(const k of SLOTS){
   const b=tiles[k],up=!freeMode&&cap(k)>worn(k)
   b.classList.toggle('on',k===slot);b.classList.toggle('up',up);b.setAttribute('aria-pressed',k===slot)
   b.setAttribute('aria-label',k+': '+Gear.name(k,worn(k))+', tier '+(worn(k)+1)+(up?', higher tier ready':''))
   drawIcon(k)
  }
  seals.forEach((b,i)=>{
   const open=i<=top
   b.classList.toggle('open',open);b.classList.toggle('next',i===top+1&&!freeMode&&i<=HP.getMaxGearIndex(db.wins,slot));b.classList.toggle('worn',i===on);b.classList.toggle('sel',i===tier)
   b.setAttribute('aria-pressed',i===tier);b.setAttribute('aria-label','Tier '+(i+1)+(open?', '+Gear.name(slot,i)+(i===on?', attuned':''):', locked'))
  })
  const own=Gear.gifts(),now=HP.loadoutStats(db.loadout,n,db.wins,!freeMode,SLOTS,own),next=HP.loadoutStats(look(),n,db.wins,!freeMode,SLOTS,own)
  numbers.innerHTML=SWORDS+'<span>ATK '+Math.round(stats.atk+next.atk-now.atk)+'</span><span> · </span>'+SHIELD+'<span>DEF '+next.def+'</span>'
  const diff=next.atk+next.def-now.atk-now.def;numbers.dataset.diff=diff>0?'up':diff<0?'down':''
  const locked=tier>top,ok=!locked&&tier!==on
  slotName.textContent=slot;slotName.title=Gear.name(slot,tier)
  statusLine.className=locked?'clue':''
  const need=row[tier][1]
  statusLine.textContent=locked?(slot!=='weapon'&&Gear.look(slot,tier)<tier&&!(tier===4&&HP.GIFTS.includes(slot))?FIRM[tier-3]:CLUES[slot][tier-1]):!ok?Gear.name(slot,tier)+(Gear.hidden(slot,tier)?' · Too big to show yet':' · Attuned'):freeMode?'Practice keeps your story gear':fighting()?'Not while enemies are near':(tier===4&&HP.GIFTS.includes(slot)?'Dragon Palace · ':need?need+' habits · ':'')+(shrineHere?'Camp Shrine attunement':'Find a Camp Shrine')
  perkLine.textContent=Gear.perk(slot,tier,!locked);perkLine.hidden=!perkLine.textContent
  attuneBtn.disabled=!ok||fighting()||freeMode||!shrineHere
 }
 function letGo(){drag=null;combatTouch=null;travelTouch=null;keys.clear();if(run){run.charging=0;run.tapQueued=null}}
 function open(k,t){
  if(shown)return
  if(window.LoadingScreen?.busy)return
  if(!root)build()
  if(modal.open)modal.close()
  loadArt();loadBody();back=document.activeElement
  letGo();wasActive=active;active=false
  clearTimeout(slideTimer);tuck();shown=true;root.hidden=false
  inerted=[...document.body.children].filter(n=>n!==root&&!n.inert&&!/^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName));inerted.forEach(n=>n.inert=true)
  const first=SLOTS.find(s=>!freeMode&&cap(s)>worn(s))
  pick(SLOTS.includes(k)?k:first||slot,t)
  sheet.focus({preventScroll:true})
  requestAnimationFrame(()=>root.classList.add('in'))
  cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)
  if(!ready())sheetArt.addEventListener('load',render,{once:true})
 }
 function close(sliding){
  if(!shown)return
  shown=false;cancelAnimationFrame(raf)
  if(sliding!==true)tuck()
  inerted.forEach(n=>n.inert=false);inerted=[]
  letGo()
  if(wasActive&&run&&location.hash==='#game'&&!panel.innerHTML){
   active=true;last=performance.now();resizeViewport();deck();paint();focusHUD()
  }
  wasActive=false;pip()
  if(back?.isConnected)back.focus({preventScroll:true})
 }
 // Gold pip on the portrait, only when something better is ready to attune.
 function pip(){
  const medal=$('hudMedal'),on=canUpgrade()
  if(!medal)return
  medal.classList.toggle('pip',on)
  medal.setAttribute('aria-label','Character loadout'+(on?', higher tier ready':''))
 }
 const base=refreshStats
 refreshStats=function(){const v=base.apply(this,arguments);pip();return v}
 addEventListener('hashchange',()=>{wasActive=false;close()})
 addEventListener('resize',()=>{if(shown)render()})
 addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(loadArt));pip()
 return {open,close,toggle(){shown?close():open()},attune,atShrine,shrines,canUpgrade,drawBody,drawWorld,drawShrine,standing,get shown(){return shown}}
})()
window.LoadoutSheet=LoadoutSheet
