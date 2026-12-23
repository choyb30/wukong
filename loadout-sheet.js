// Character Loadout: rice-paper sheet with 8 slots, 5 tiers and a live paper-doll.
// Tier numbers and unlock rules: LOADOUT in habit-progression-addon.js. Styles: end of style.css.
// Art: art/loadout.webp (armour, built by tools/build-loadout-art.py) and art/loadout-ui/ (paper from Hayden's painting,
// frames and buttons, built by tools/build-loadout-paper.py and build-loadout-ui.js). Fonts: fonts/.
const LoadoutSheet=(()=>{
 const FEET=19                // how far Wukong's feet are below his middle; the jade mist ring sits there
 const SHRINE_REACH=150       // how close to a Camp Shrine you must stand to attune
 const VILLAGE_REACH=240      // the whole village square counts as one
 const SWIPE_CLOSE=70         // pixels to drag the sheet down before it closes (a quick flick needs less)
 const WHEEL_CLOSE=60         // the same for two fingers on a trackpad
 const HP=WukongHabitProgression,SLOTS=HP.LOADOUT_SLOTS
 const LEFT=['head','chest','belt','weapon'],RIGHT=['shoulders','gloves','pants','shoes']
 // One line per locked tier (T2-T5). Never a number or a formula.
 const CLUES={
  head:['Thunder marks the band of one who keeps small promises.','Guanyin’s gift of gold tightens only on a wandering mind. Steady yours.','A jade dragon sleeps in a circlet beneath the Eastern Sea.','Four sea kings keep a phoenix crown for the guest who honours them.'],
  chest:['The mountain weaves its vest one faithful morning at a time.','Bronze remembers every dawn its wearer rose to meet.','Cloud mail drifts beyond this shore, past the Eastern Sea.','The West Sea king guards golden mail for the Great Sage.'],
  belt:['A hunter’s belt is earned by the trail walked every day.','Subhuti inks a talisman for each vow a disciple keeps.','Jade cord is braided in the Dragon Palace, for guests who return.','A lion guards this belt at Heaven’s southern gate.'],
  weapon:['River stones grow smooth through patience. So do fists.','The old willow yields a branch to a hand that does not quit.','Iron sleeps in the Dragon King’s armoury, beneath the waves.','The pillar that stilled the seas glows for its true master.'],
  shoulders:['Hunters hand down their hide to those who carry their share.','Bronze sits lightly on shoulders used to daily burdens.','Celestial guards wear cloud plate. Their gate is far from here.','Heaven gilds the shoulders that once held up a mountain.'],
  gloves:['Tough hide suits hands that have found honest work.','Subhuti’s disciples earn bronze by sweeping the same steps.','These bracers were cast where the clouds touch the sea.','Vermilion and gold, for hands that shook the Peach Banquet.'],
  pants:['The foothill weavers dye russet for travellers who come back.','Bronze scales guard the hips of those who train at dawn.','Tide-blue cloth is cut only in the Dragon Palace.','Night silk is woven by the Seven Fairies, between two vows.'],
  shoes:['Good boots are won by walking a little every day.','Bronze greaves ring on the path of an unbroken journey.','Jade wings unfold on a shore you have not seen.','The North Sea king keeps boots that walk upon clouds.']
 }
 const A=/* atlas:start */{"weapon4":[0,0,416,517,17,21],"weapon3":[418,0,363,454,37,51],"weapon2":[783,0,352,450,35,53],"chest4":[1137,0,294,316,10,35],"chest3":[0,519,290,312,6,36],"chest0":[292,519,224,300,27,49],"chest1":[518,519,263,297,9,50],"chest2":[783,519,222,296,33,51],"headbase":[1007,519,280,262,6,6],"belt4":[0,833,249,252,23,66],"tail":[251,833,240,229,2,13],"belt2":[493,833,244,223,15,90],"pants0":[739,833,187,223,10,6],"pants1":[928,833,187,223,10,6],"belt3":[1117,833,240,212,22,105],"shoes4":[1359,833,122,199,17,48],"shoes3":[0,1087,129,195,10,50],"shoes2":[131,1087,117,194,12,52],"gloveL4":[250,1087,122,194,7,32],"belt1":[374,1087,233,192,21,105],"gloveR4":[609,1087,121,191,92,54],"belt0":[732,1087,231,183,15,127],"gloveR3":[965,1087,114,183,89,60],"gloveR2":[1081,1087,107,182,86,60],"shin":[1190,1087,154,180,51,139],"gloveL3":[1346,1087,117,180,8,40],"gloveL2":[0,1284,106,179,14,39],"shoes1":[108,1284,124,173,5,73],"gloveR1":[234,1284,108,168,85,72],"upper":[344,1284,303,166,4,5],"pants2":[649,1284,169,165,15,6],"pants3":[820,1284,169,165,15,6],"pants4":[991,1284,169,165,15,6],"gloveL1":[1162,1284,100,165,13,49],"shoulders2":[1264,1284,142,152,2,1],"shoes0":[1408,1284,123,145,4,98],"gloveR0":[0,1465,98,132,92,73],"strap0":[100,1465,108,130,4,98],"gloveL0":[210,1465,98,128,16,50],"head4":[310,1465,243,123,11,131],"i_belt0":[555,1465,122,122,0,0],"i_chest0":[679,1465,91,122,0,0],"i_chest1":[772,1465,108,122,0,0],"i_gloves1":[882,1465,116,122,0,0],"i_shoes1":[1000,1465,120,122,0,0],"i_belt2":[1122,1465,119,122,0,0],"i_chest2":[1243,1465,92,122,0,0],"i_weapon2":[1337,1465,95,122,0,0],"i_gloves2":[0,1599,107,122,0,0],"i_shoes2":[109,1599,105,122,0,0],"i_belt3":[216,1599,114,122,0,0],"i_chest3":[332,1599,113,122,0,0],"i_weapon3":[447,1599,97,122,0,0],"i_gloves3":[546,1599,118,122,0,0],"i_shoes3":[666,1599,110,122,0,0],"i_belt4":[778,1599,110,122,0,0],"i_chest4":[890,1599,114,122,0,0],"i_weapon4":[1006,1599,96,122,0,0],"i_gloves4":[1104,1599,117,122,0,0],"i_shoes4":[1223,1599,106,122,0,0],"shoulders3":[1331,1599,151,118,1,1],"i_belt1":[0,1723,122,118,0,0],"i_shoes0":[124,1723,122,111,0,0],"shoulders4":[248,1723,134,110,2,1],"shoulders1":[384,1723,150,109,2,2],"i_gloves0":[536,1723,122,108,0,0],"head3":[660,1723,240,106,8,144],"weapon0":[902,1723,128,106,7,49],"shoulders0":[1032,1723,156,105,13,8],"i_weapon1":[1190,1723,122,105,0,0],"weapon1":[1314,1723,119,102,14,49],"i_weapon0":[0,1843,122,101,0,0],"i_head4":[124,1843,122,87,0,0],"head0":[248,1843,209,86,14,145],"head1":[459,1843,209,86,17,146],"head2":[670,1843,211,86,19,146],"i_head3":[883,1843,122,83,0,0],"i_head0":[1007,1843,122,79,0,0],"i_head1":[1131,1843,122,79,0,0],"i_head2":[1255,1843,122,79,0,0],"i_pants0":[1379,1843,122,78,0,0],"i_pants1":[0,1946,122,78,0,0],"ring":[124,1946,68,71,65,49],"i_shoulders2":[194,1946,122,65,0,0],"i_pants2":[318,1946,122,58,0,0],"i_pants3":[442,1946,122,58,0,0],"i_pants4":[566,1946,122,58,0,0],"i_shoulders4":[690,1946,122,49,0,0],"i_shoulders3":[814,1946,122,47,0,0],"i_shoulders1":[938,1946,122,44,0,0],"i_shoulders0":[1062,1946,122,36,0,0]}/* atlas:end */
 const sheetArt=SeaMemory.image()
 function loadArt(){if(sheetArt.src)return;sheetArt.src='art/loadout.webp';floorArt.src='art/shrine-floor.webp';ringArt.src='art/shrine-rings.webp';shrineArt.src='art/shrine-shrine.webp'}
 const el=(tag,cls,html='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.innerHTML=html;if(tag==='button')n.type='button';return n}
 let root,sheet,doll,g,seals,slotName,statusLine,numbers,pill,attuneBtn,closeBtn
 let tiles={},slot='shoulders',tier=0,shown=false,wasActive=false,back=null,raf=0,lastDraw=0,shrineHere=false,bloomAt=-9999,inerted=[],slideTimer=0

 // ----- rules
 const cap=k=>HP.loadoutCap(k,habitsDone(),db.wins,!freeMode)
 const worn=k=>Math.min(db.loadout?.[k]??0,cap(k))
 const canUpgrade=()=>!freeMode&&SLOTS.some(k=>cap(k)>worn(k))
 const fighting=()=>!!(run&&!run.travel&&!run.hall)
 // Shrines you can see on the map. Forts, villages and lit shrines have their own art.
 const SHRINE_SIZE=118,SHRINE_BY_FIRE=[-150,-10]
 const camps=r=>[...(r.land.wild?.safeFire?[{x:r.land.wild.safeFire.x+SHRINE_BY_FIRE[0],y:r.land.wild.safeFire.y+SHRINE_BY_FIRE[1]}]:[]),...(r.land.campShrines||[])]
 // Called from propsView, once behind the hero (front=false) and once in front.
 let glow=0,ringsLeft=0,ringsAt=0
 function drawWorld(r,cy,front){
  if(!r.land||r.subzone||r.hall)return
  for(const s of camps(r)){
   if(front!==undefined&&(s.y>r.py)!==front)continue
   const x=s.x-r.px+200,y=s.y-r.py+cy
   if(x<-260||x>660||y<-80||y>1100)continue
   loadArt();if(!shrineArt.naturalWidth)continue
   const h=SHRINE_SIZE,w=h*shrineArt.width/shrineArt.height;c.drawImage(shrineArt,x-w/2,y-h*.72,w,h)
  }
  if(front)return
  const near=r.travel&&atShrine();glow+=((near?1:0)-glow)*.08
  if(glow<.02&&!ringsLeft)return
  loadArt();c.save()
  if(floorArt.naturalWidth&&glow>=.02){   // jade floor lights up under his feet
   const w=104,h=w*floorArt.height/floorArt.width;c.globalAlpha=glow*(.7+.2*Math.sin((r.time||0)*2.4));c.drawImage(floorArt,200-w/2,cy+FEET-h*.5,w,h)
  }
  if(ringsLeft&&ringArt.naturalWidth){    // golden rings once the sheet closes on a new tier
   const now=performance.now();ringsAt||=now;const q=(now-ringsAt)/1300
   if(q>=1)ringsLeft=ringsAt=0
   else{const w=150*(.6+q*.6),h=w*ringArt.height/ringArt.width;c.globalAlpha=Math.min(1,(1-q)*2);c.drawImage(ringArt,200-w/2,cy-34-h/2,w,h)}
  }
  c.restore()
 }
 function atShrine(){
  const r=run
  if(!r?.travel||!r.land||r.hall||r.subzone)return false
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

 // ----- painted pieces. x,y is where the pivot (in the piece's own box) lands.
 function part(c,name,x,y,s=1,rot=0,px=0,py=0,flip=1){
  const m=A[name];if(!m)return
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*flip,s)
  c.drawImage(sheetArt,m[0],m[1],m[2],m[3],m[4]-px,m[5]-py,m[2],m[3]);c.restore()
 }
 function ready(){return sheetArt.complete&&sheetArt.naturalWidth>0}
 // Doll space is 400 x 620. Order: pants, shoes, belt, chest, gloves, shoulders, head, weapon.
 // Fit points inside each painted piece, per tier: [x,y].
 const NECK=[[153,78],[150,78],[150,78],[162,75],[165,72]]
 const WAIST=[[130,162],[132,151],[136,146],[143,157],[148,137]]
 const BAND=[118,121,124,128,134]
 const CUFF_L=[[86,63],[84,65],[90,55],[97,55],[101,55]],CUFF_R=[[162,86],[160,86],[160,74],[168,76],[168,71]]
 const FINGERS=[150,176,188,186,186]     // the staff passes behind everything below this line
 const ANKLE=[44,44,44,58,48],SOLE=243
 const BOOT_TOP=[0,535,530,520,515]  // the bare leg is slimmed and stops here, inside the boot; 0 = whole leg
 const MANTLE=[[84,34,.5],[96,42,.62],[88,30,.78],[92,34,.76],[78,34,.82]]
 const STAFF=[16,34],STAFF_LEAN=.74,STAFF_UP=92,HEAD=.55   // where the hand meets the staff, its slant, how much sits above the hand; head size
 function drawDoll(c,w,t,o={}){
  const b=Math.sin(t*1.7)*1.6,sway=Math.sin(t*1.1)*.045
  c.save();c.translate(-10,0)
  const shade=c.createRadialGradient(0,0,4,0,0,150)
  shade.addColorStop(0,'#2b1d1070');shade.addColorStop(1,'#2b1d1000')
  c.save();c.translate(205,588);c.scale(1,.14);c.fillStyle=shade;c.fillRect(-150,-150,300,300);c.restore()
  if(o.floor&&floorArt.naturalWidth){c.globalAlpha=.8+.2*Math.sin(t*2);c.drawImage(floorArt,20,505,370,370*floorArt.height/floorArt.width*.62);c.globalAlpha=1}
  if(o.burst>0&&ringArt.naturalWidth){   // golden rings bloom behind him when a tier is attuned
   const q=1-o.burst,k=.72+q*.42,W=420*k,H=W*ringArt.height/ringArt.width
   c.globalAlpha=Math.min(1,o.burst*2.2);c.drawImage(ringArt,205-W/2,350-H/2,W,H);c.globalAlpha=1
  }
  const gripY=302+b*.5
  if(w.weapon>1){   // the staff runs behind him, over one shoulder and down past the other hand
   const mid=[[216,278],[220,283],[226,281]][w.weapon-2]
   c.save();c.translate(302+STAFF[0]-STAFF_UP*Math.sin(STAFF_LEAN),gripY+STAFF[1]-STAFF_UP*Math.cos(STAFF_LEAN))
   if(o.aura){
    c.save();c.rotate(1.571-STAFF_LEAN);c.scale(1,.13)
    const g2=c.createRadialGradient(0,0,20,0,0,290);g2.addColorStop(0,'#7fe0a688');g2.addColorStop(.7,'#7fe0a640');g2.addColorStop(1,'#7fe0a600')
    c.globalAlpha=.75+.25*Math.sin(t*2.2);c.fillStyle=g2;c.fillRect(-290,-290,580,580);c.restore()
   }
   c.rotate(-.56-STAFF_LEAN);part(c,'weapon'+w.weapon,0,0,1,0,...mid);c.restore()
  }
  part(c,'tail',150,420,.6,.12+sway,236,196)
  const L=.72,far=v=>[240-100*L,370,v,1],near=v=>[162+100*L,374,v,-1]
  const leg=(n,low=0)=>{for(const [[x,y,v,f],mid] of [[far(n),240],[near(n),162]]){c.save();if(low){c.beginPath();c.rect(0,0,420,low);c.clip();c.translate(mid,0);c.scale(.6,1);c.translate(-mid,0)}part(c,v,x,y,L,0,0,0,f);c.restore()}}
  const shoe=n=>{for(const [x,y,f] of [[240,592,1],[162,597,-1]])part(c,n,x,y,.74,0,ANKLE[w.shoes],SOLE,f)}
  if(w.shoes===0)shoe('shoes0')   // a sandal needs the foot between its sole and straps
  leg('shin',BOOT_TOP[w.shoes]);leg('pants'+w.pants);shoe(w.shoes?'shoes'+w.shoes:'strap0')
  const wy=b*.5,staff=w.weapon>1,gr=[302,302+wy],a=staff?-.62:-.42
  part(c,'upper',266,236+wy,.34,1.05,50,85)
  part(c,'upper',124,240+wy,.36,1.86,52,82)
  part(c,'chest'+w.chest,200,205+wy,.84,0,...NECK[w.chest])
  part(c,'belt'+w.belt,199,386+wy,.77,0,...WAIST[w.belt])
  const gl=c=>part(c,'gloveR'+w.gloves,gr[0],gr[1],.84,a,...CUFF_R[w.gloves])
  part(c,'gloveL'+w.gloves,100,308+wy,.84,-.12,...CUFF_L[w.gloves]);gl(c)
  if(w.weapon===1)for(const [x,y,r] of [[72,408,.5],[338,392,-.5]])part(c,'ring',x,y+wy,.62,r,99,84)
  const [mx,my,mk]=MANTLE[w.shoulders]
  part(c,'shoulders'+w.shoulders,276,222+wy,mk*.84,.1,mx,my,-1)
  part(c,'shoulders'+w.shoulders,126,222+wy,mk,-.06,mx,my)
  const tilt=Math.sin(t*.9)*.012
  part(c,'headbase',196,216+b,HEAD,tilt,150,250)
  c.save();c.translate(196,216+b);c.rotate(tilt-.07);c.scale(HEAD,HEAD)
  c.translate(34,-154);c.scale(.9,.66);part(c,'head'+w.head,0,0,1,0,BAND[w.head],145);c.restore()
  if(staff){   // fingers close over the shaft
   c.save();c.translate(...gr);c.rotate(a);c.beginPath();c.rect(-200,(FINGERS[w.gloves]-CUFF_R[w.gloves][1])*.84,400,200);c.rotate(-a);c.translate(-gr[0],-gr[1]);c.clip();gl(c);c.restore()
  }
  c.restore()
 }
 const floorArt=SeaMemory.image(),ringArt=SeaMemory.image(),shrineArt=SeaMemory.image()
 const px=n=>Math.max(1,Math.round(n*Math.min(3,devicePixelRatio||1)))
 function drawIcon(k){
  const cv=tiles[k].querySelector('canvas'),size=px(cv.clientWidth||48);if(cv.width!==size)cv.width=cv.height=size
  const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,size,size)
  if(!ready())return
  c.imageSmoothingQuality='high'
  if(k==='pants'){   // both legs, as the doll wears them
   const q=size/222;c.setTransform(q,0,0,q,-90*q,-334*q);for(const [x,y,f] of [[168,370,1],[234,374,-1]])part(c,'pants'+worn(k),x,y,.72,0,0,0,f);return
  }
  const m=A[k==='shoulders'?k+worn(k):'i_'+k+worn(k)],q=size*.96/Math.max(m[2],m[3]);c.drawImage(sheetArt,m[0],m[1],m[2],m[3],(size-m[2]*q)/2,(size-m[3]*q)/2,m[2]*q,m[3]*q)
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
  drawDoll(g,look(),matchMedia('(prefers-reduced-motion: reduce)').matches?0:now/1000,{aura:pill.dataset.aura==='cultivated',floor:shrineHere,burst:Math.max(0,1-(now-bloomAt)/1100)})
 }
 // What the doll wears: the real set, with an unlocked tier tried on.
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
  doll=el('canvas','loDoll');doll.setAttribute('role','img');doll.setAttribute('aria-label','Wukong wearing the chosen gear');g=doll.getContext('2d')
  numbers=el('p','loNumbers');mid.append(doll)
  body.append(col(LEFT),mid,col(RIGHT))
  const foot=el('div','loFoot'),strip=el('div','loStrip')
  seals=[0,1,2,3,4].map(i=>{const b=el('button','loSeal','<b>T'+(i+1)+LOCK+'</b>');b.onclick=()=>{tier=i;learn();render()};strip.append(b);return b})
  const status=el('p','loStatus');status.setAttribute('aria-live','polite')
  slotName=el('p','loSlot');statusLine=el('span');status.append(statusLine)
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
   b.setAttribute('aria-label',k+': '+HP.LOADOUT[k][worn(k)][0]+', tier '+(worn(k)+1)+(up?', higher tier ready':''))
   drawIcon(k)
  }
  seals.forEach((b,i)=>{
   const open=i<=top
   b.classList.toggle('open',open);b.classList.toggle('next',i===top+1&&!freeMode&&i<=(db.wins===0?HP.getMaxGearIndex(0):4));b.classList.toggle('worn',i===on);b.classList.toggle('sel',i===tier)
   b.setAttribute('aria-pressed',i===tier);b.setAttribute('aria-label','Tier '+(i+1)+(open?', '+row[i][0]+(i===on?', attuned':''):', locked'))
  })
  const now=HP.loadoutStats(db.loadout,n,db.wins,!freeMode),next=HP.loadoutStats(look(),n,db.wins,!freeMode)
  numbers.innerHTML=SWORDS+'<span>ATK '+Math.round(stats.atk+next.atk-now.atk)+'</span><span> · </span>'+SHIELD+'<span>DEF '+next.def+'</span>'
  const diff=next.atk+next.def-now.atk-now.def;numbers.dataset.diff=diff>0?'up':diff<0?'down':''
  const locked=tier>top,ok=!locked&&tier!==on
  slotName.textContent=slot;slotName.title=row[tier][0]
  statusLine.className=locked?'clue':''
  const need=row[tier][1]
  statusLine.textContent=locked?CLUES[slot][tier-1]:!ok?row[tier][0]+' · Attuned':freeMode?'Practice keeps your story gear':fighting()?'Not while enemies are near':(need?need+' habits · ':'')+(shrineHere?'Camp Shrine attunement':'Find a Camp Shrine')
  attuneBtn.disabled=!ok||fighting()||freeMode||!shrineHere
 }
 function letGo(){drag=null;combatTouch=null;travelTouch=null;keys.clear();if(run){run.charging=0;run.tapQueued=null}}
 function open(k,t){
  if(shown)return
  if(window.LoadingScreen?.busy)return
  if(!root)build()
  if(modal.open)modal.close()
  loadArt();back=document.activeElement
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
 return {open,close,toggle(){shown?close():open()},attune,atShrine,canUpgrade,drawDoll,drawWorld,get shown(){return shown}}
})()
window.LoadoutSheet=LoadoutSheet
