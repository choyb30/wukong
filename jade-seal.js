// Flower-Fruit Mountain. All offsets are relative to the Water Curtain Falls origin.
window.JadeSeal=(()=>{
 'use strict'
 const nodes=[[-240,-728,'Moss-ringed stone lantern'],[-82,-834,'Tide-worn stepping rock'],[231,-700,'Pearl-weed eddy']]
 const tau=Math.PI*2,holdTime=680,tripKey='wukong.eastSea.trip'
 const ledge=(x,y)=>Math.abs(x+75)<=51&&Math.abs(y+546)<=19
 const wild=r=>r?.land?.id===0&&r.land.wild?.falls&&r.travel&&!r.subzone&&!r.hall&&!r.vista&&!r.travel.full&&!r.trial&&!r.fighter?.locked
 const atBank=r=>wild(r)&&ledge(r.px-r.land.wild.falls.x,r.py-r.land.wild.falls.y)
 const owner=r=>freeMode?(r.seaPractice??={sealNodes:[0,0,0],habitQi:30}):db
 const open=r=>owner(r).sealNodes.every(v=>v===1)
 let hold=null,arc=null,leaving=false,message='',until=0
 function hint(msg){message=msg;until=performance.now()+1950}
 function prompt(r){
  if(!wild(r))return ''
  if(atBank(r))return open(r)?'Dive':'Hold a marker · 10 Habit Qi'
  const f=r.land.wild.falls
  return Math.abs(r.px-f.x)<178&&r.py>f.y+90&&r.py<f.y+255&&!r.action?'☁  Upper pool':''
 }
 function move(r,x,y){
  keys.clear();drag=null;r.travel.auto=false;r.travel.path=null;r.action='';r.walk=0
  r.px=x;r.py=y
  if(!freeMode)saveQuest(r)
  deck();paint()
 }
 function act(r){
  if(!prompt(r))return false
  if(leaving||window.LoadingScreen?.busy)return true
  if(!atBank(r)){
   const f=r.land.wild.falls
   move(r,f.x-75,f.y-546)
  }else if(open(r))dive(r)
  else hint('Hold a glowing marker to transfer Qi')
  return true
 }
 let bankHeading=0
 function walkBank(r,dt,x,y){
  r.time+=dt;r.fxTime+=dt
  const f=r.land.wild.falls,d=Math.hypot(x,y)
  if(r.travel.auto||d>(drag?6:0)&&y/d>.55&&r.py>=f.y-530){
   cancel();move(r,f.x+32,f.y+174);return
  }
  if(d>(drag?6:0)){
   r.px=Math.min(f.x-25,Math.max(f.x-125,r.px+100*dt*x/d))
   r.py=Math.min(f.y-528,Math.max(f.y-564,r.py+100*dt*y/d))
   bankHeading=Math.atan2(y,x)
   if(x)r.face=Math.sign(x)
   r.walk+=dt*13
  }else r.walk=0
 }
 const view=()=>({s:Math.min(gameHUD.width/706,gameHUD.height/695),mid:gameHUD.height*.52})
 function cancel(){if(hold)clearTimeout(hold.timer);hold=null}
 function commit(token){
  if(hold!==token)return
  cancel()
  const {r,i}=token
  if(run!==r||!active||!atBank(r)||modal.open||document.hidden)return
  const save=owner(r)
  if(save.sealNodes[i])return
  if(save.habitQi<10)return hint('Need Habit Qi')
  save.habitQi-=10;save.sealNodes[i]=1
  if(!freeMode&&!persist()){
   save.habitQi+=10;save.sealNodes[i]=0;return hint('Unable to save · Qi returned')
  }
  arc={i,start:performance.now()}
  hint(open(r)?'Jade Dragon Seal awakened':nodes[i][2]+'  ✓')
 }
 function begin(e){
  if(e.currentTarget===$('attack'))blockClick=!!(atBank(run)&&!open(run))
  if(!active||!atBank(run)||leaving||open(run)||e.button!==0)return
  const {s,mid}=view(),p=point(e)
  const i=e.target===$('attack')?owner(run).sealNodes.indexOf(0):
   nodes.findIndex(([x,y])=>Math.hypot(p.x-200-x*s,p.y-mid-(y+695)*s)<Math.max(36,46*s))
  if(i<0)return
  e.preventDefault();e.stopImmediatePropagation()
  if(hold||owner(run).sealNodes[i])return
  if(owner(run).habitQi<10)return hint('Need Habit Qi')
  const token=hold={r:run,i,id:e.pointerId,start:performance.now(),x:e.clientX,y:e.clientY}
  e.currentTarget.setPointerCapture(e.pointerId)
  token.timer=setTimeout(()=>commit(token),holdTime)
 }
 for(const el of [canvas,$('attack')]){
  el.addEventListener('pointerdown',begin,true)
  for(const name of ['pointerup','pointercancel','lostpointercapture','pointermove'])
   el.addEventListener(name,e=>{
    if(e.pointerId===hold?.id&&(name!=='pointermove'||Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>16))cancel()
   },true)
 }
 addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',cancel)
 // An early release or failed hold must never activate the newly revealed Dive action.
 let blockClick=false
 $('attack').addEventListener('click',e=>{
  if(blockClick&&e.detail){e.stopImmediatePropagation();e.preventDefault()}
  blockClick=false
 },true)
 const glow=SeaMemory.canvas();glow.width=glow.height=96
 const pen=glow.getContext('2d'),g=pen.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fff9ae');g.addColorStop(.38,'#52ffcb8c');g.addColorStop(1,'#23ffff00')
 pen.fillStyle=g;pen.fillRect(0,0,96,96)
 function ring(x,y,a,b,col,w=2,end=tau){
  c.beginPath();c.ellipse(x,y,a,b,0,-Math.PI/2,end-Math.PI/2);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function shape(d,fill,stroke='#253f41'){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p);c.strokeStyle=stroke;c.lineWidth=2;c.stroke(p)
 }
 function marker(i,t,on){
  const [x,y]=nodes[i]
  c.save();c.translate(x,y);c.drawImage(glow,-62,-57,124,108)
  ring(0,9,42,18,on?'#ffe284':'#bcffe6',3)
  ring(0,9,45+Math.sin(t*2+i)*5,22,'#befdfa85')
  if(i===0){
   shape('M-26 13L-19 4H-7V-14H7V4H18L26 13Z','#83938a')
   shape('M-14 -15V-38H14V-15Z',on?'#ffbb46':'#ffd888')
   shape('M-26 -36Q-6 -40 0 -56Q6 -40 26 -36L19 -31H-19Z','#407467')
   ring(0,8,22,7,'#87964c',6)
   shape('M-21 -18H21L17 -11H-17Z','#668279')
   shape('M-24 -36Q-6 -40 0 -56Q-1 -41 16 -37L-5 -34Z','#83a895','#68917a')
   circle(0,-56,5,'#d1a24b');circle(0,-57,3,'#fff9b7')
   for(const dx of [-19,-12,13,18])circle(dx,6+dx%3,5,'#a0ba60')
   c.drawImage(glow,-24,-51,48,48)
   for(const dx of [-10,10]){c.fillStyle='#304643';c.fillRect(dx-2,-32,4,18)}
  }else if(i===1){
   shape('M-32 3Q-36 -16 -20 -19Q8 -32 27 -14L32 3Q26 16 -10 15Z','#648380')
   shape('M-33 -7Q-21 -32 12 -23Q29 -20 30 -8Q6 5 -33 -7Z','#b9ccc1')
   ring(0,-13,13,7,'#426d61',3);ring(0,-13,6,3,'#fff4bf')
  }else{
   for(let a=-3;a<=3;a++){
    c.save();c.rotate(a*.35);shape('M0 10Q-16 -16 0 -36Q8 -13 0 10','#359f80');c.restore()
   }
   for(let j=0;j<3;j++)circle((j-1)*15,-12-(j%2)*13,8,'#fff3d6')
  }
  if(on){circle(0,-59,8,'#ffe69b');circle(0,-60,4,'#fff')}
  else ring(0,-7,49,49,'#fff6bb',4,hold?.i===i?tau*Math.min(1,(performance.now()-hold.start)/holdTime):0)
  c.restore()
 }
 function seal(t,lit){
  c.save();c.translate(7,-704);c.scale(1,.69);c.globalAlpha=lit?.96:.64
  c.drawImage(glow,-114,-114,228,228)
  const ink=lit?'#fff4ae':'#b7f4e7'
  for(let j=0;j<3;j++){
   const u=(t*.32+j/3)%1
   ring(0,0,68+u*47,68+u*47,'rgba(193,255,247,'+.55*(1-u)+')')
  }
  circle(0,0,64,'#095f67bb')
  ring(0,0,66,66,ink,3);ring(0,0,57,57,ink)
  for(let j=0;j<12;j++){c.rotate(tau/12);c.fillStyle=ink;c.fillRect(-2,58,4,6)}
  // Coiled dragon, swept horns and a tidal pearl.
  shape('M-36 24Q-56 -24 -12 -40Q25 -52 42 -21Q8 -52 -22 -18Q-42 12 -12 30Q12 42 29 17L20 15L40 2L30 -20L19 -12L9 -25L11 -9L-9 2L-5 9L14 8Q7 24 -12 13Q-28 4 -12 -13Q-34 -4 -22 19Z',ink,'#31877b')
  circle(20,-3,3,'#156068');circle(-35,26,8,'#ffe294')
  c.restore()
 }
 function paintBank(r){
  const f=r.land.wild.falls,m=r.land,{s,mid}=view(),t=r.time,h=gameHUD.height
  const wing=gameHUD.wing,cy=mid/s
  c.save();c.translate(200,mid);c.scale(s,s);c.translate(-200,-cy)
  try{
   gameHUD.wing=gameHUD.width/(2*s)-200
   terrain(m,f.x-200,f.y-695-cy,h/s)
   mountainArt.animate(c,r,200,cy+695,h/s)
  }finally{gameHUD.wing=wing}
  c.translate(200,cy+695)
  seal(t,open(r))
  nodes.forEach((_,i)=>marker(i,t,owner(r).sealNodes[i]))
  if(arc){
   const u=Math.min(1,(performance.now()-arc.start)/780),[x,y]=nodes[arc.i]
   const a=x*(1-u)+7*u,b=y*(1-u)-704*u-90*u*(1-u)*4
   c.strokeStyle='#ffde83';c.lineWidth=3;c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo((x+a)/2,y+(-704-y-360)*u/2,a,b);c.stroke()
   c.drawImage(glow,a-38,b-38,76,76);circle(a,b,7,'#ffffe5')
   if(u===1)arc=null
  }
  c.translate(-75,-524)
  shape('M-76 1L-60 -21L-16 -28L46 -24L69 -5L63 16L37 30L-48 27L-75 14Z','#506769')
  shape('M-76 1L-65 -25L-36 -38L39 -35L70 -15L63 8L27 17L-49 16Z','#b4bdb5')
  shape('M-69 3L-42 11L27 13L62 5L60 11L30 19L-41 18Z','#62777b','#506769')
  shape('M-66 -20L-36 -38L39 -35L64 -18L31 -23L2 -21L-42 -25Z','#edf6ee','#ecf7ec')
  shape('M-75 3L-42 16L-35 25L-62 21Z','#789090','#506769')
  shape('M25 18L46 15L39 28L19 27Z','#829393','#506769')
  ring(0,-10,52,17,'#e6f3e1')
  ring(0,-10,46,13,'#7b9490')
  for(const x of [-62,58]){circle(x,-9,5,'#506769');circle(x,-11,3,'#ffde83')}
  c.restore()
  c.save();c.translate(200+(r.px-f.x)*s,mid+(r.py-f.y+695)*s-8);heroSprite({x:0,y:0,walk:r.walk,face:r.face,time:t,heading:typeof bankHeading==='number'?bankHeading:r.heading,hp:r.hp,travel:r.travel,qiSeconds:hold?.r===r?(performance.now()-hold.start)/1000:null});c.restore()
  const info=owner(r),title='Jade Dragon Seal · '+info.sealNodes.reduce((a,b)=>a+b,0)+'/3'
  const a=$('attack'),label=prompt(r)
  if(a.textContent!==label)a.textContent=label
  gameHUD.note(r,{title,detail:'Hold each marker to offer 10 Habit Qi. Walk south to return to the falls.'},0)
  $('location').lastChild.textContent=' · '+info.habitQi+' Habit Qi'
  $('taskToggle').firstChild.lastChild.textContent=' · '+info.habitQi+' Qi'
  mapLabel(200,mid+235*s,performance.now()<until?message:'↓ Walk south to leave the pool','#fff1be')
 }
 // Preserve the equipped form without loading Map 1's renderer in the Palace.
 // Sample its existing animation under the loading curtain, once per crossing.
 function travelFrames(){
  const strip=SeaMemory.canvas();strip.width=160*4;strip.height=180*5
  const pen=strip.getContext('2d')
  c.save();c.setTransform(2,0,0,2,0,0)
  try{
   for(let j=0;j<20;j++){
    c.clearRect(0,0,80,90)
    heroSprite({legacyStrip:true,x:40,y:54,face:1,walk:j<4?0:(j%4+.25)*Math.PI/2,time:j/3,heading:j<8?0:j<12?-1.57:j<16?1.57:0})
    pen.drawImage(canvas,0,0,160,180,j%4*160,Math.floor(j/4)*180,160,180)
   }
   return strip.toDataURL()
  }finally{c.restore();strip.width=strip.height=0}
 }
 async function dive(r){
  if(leaving||!active||!atBank(r)||!open(r))return
  const anchor={returnMap:'flower_fruit_falls',returnX:r.px,returnY:r.py}
  if(!freeMode){
   db.dragonReturn=anchor;saveQuest(r)
   if(storageProblem)return hint('Unable to save the return point')
  }
  leaving=true;active=false;drag=null;keys.clear()
  const curtain=document.createElement('div')
  curtain.style.cssText='position:fixed;inset:0;display:grid;place-content:center;z-index:2147483646;background:radial-gradient(ellipse at top,#297e85,#092736 68%);font:600 clamp(14px,4vw,23px) Georgia;letter-spacing:.1em;color:#ffe3a0;text-align:center'
  curtain.textContent='EAST SEA · DRAGON PALACE'
  document.body.append(curtain)
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000)
  try{
   const start=performance.now()
   const trip={...anchor,practice:freeMode,hp:r.hp,max:stats.hp,form:formStage}
   sessionStorage.setItem(tripKey,JSON.stringify(trip))
   sessionStorage.setItem(tripKey+'.frames',travelFrames())
   const res=await fetch('./dragon_palace.html',{signal:controller.signal})
   if(!res.ok||!(await res.text()).includes('dragon_palace.js'))throw Error('Palace unavailable')
   await new Promise(ok=>setTimeout(ok,Math.max(0,650-performance.now()+start)))
  }catch{
   try{sessionStorage.removeItem(tripKey);sessionStorage.removeItem(tripKey+'.frames')}catch{}
   leaving=false;active=true;curtain.remove();hint('Dive unavailable · try again');paint();return
  }finally{clearTimeout(timeout)}
  releaseMountain()
  location.replace('./dragon_palace.html')
 }
 function resume(){
  const preview=location.hash==='#dragon'
  if(!preview&&location.hash!=='#surface')return
  let trip
  if(!preview){
   try{trip=JSON.parse(sessionStorage.getItem(tripKey));sessionStorage.removeItem(tripKey);sessionStorage.removeItem(tripKey+'.frames')}catch{}
   if(!trip||trip.returnMap!=='flower_fruit_falls')return
  }
  history.replaceState(null,'','#game');route()
  if(run)return
  if(preview||trip.practice)startMountainReplay()
  else{
   const cp=db.checkpoint
   if(freeMode||db.wins!==0||cp?.world!==4||cp.level!==0||cp.px!==trip.returnX||cp.py!==trip.returnY)return
   startFight()
  }
  const f=run.land.wild.falls
  if(preview)move(run,f.x+32,f.y+174)
  else if(ledge(trip.returnX-f.x,trip.returnY-f.y)){
   if(trip.practice)run.seaPractice={habitQi:0,sealNodes:[1,1,1]}
   run.px=trip.returnX;run.py=trip.returnY;deck();paint()
  }
 }
 window.addEventListener('hashchange',resume)
 queueMicrotask(resume)
 return {ledge,atBank,walkBank,paintBank,prompt,act,get leaving(){return leaving}}
})()
