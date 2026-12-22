// Level 1 Fighter route only. One north-up painting covers the whole mountain and lines up
// with the world (u,v = x/edge, y/edge). The camps tab shows a crop of the same painting.
// Keep text, navigation and all changing state out of the background images.
const BirdMap=(()=>{
 const area={x:1536,y:19456,w:11776,h:6656}
 const mountain={x:0,y:0}
 // 2048 px square, so iPhone Safari can draw it in one piece. Loaded on first open only.
 const PAINTING='art/foothills-map.jpg?v=56'
 let painting=null
 const root=document.createElement('div')
 root.id='birdAtlas';root.hidden=true
 root.innerHTML=`<div class="surveyHead"><div><strong>Flower-Fruit Mountain</strong><span></span></div>
 <button id="birdJournal">Trail journal</button></div>
 <div class="surveyTabs"><button id="birdCamps">Foothill camps</button><button id="birdMountain">Whole mountain</button><button id="birdJourney">Journey atlas</button><button id="birdTrack"></button></div>
 <div class="surveyBody"><div id="birdView" role="img" aria-label="North-up map of Flower-Fruit Mountain"></div>
 <div class="surveyKey"><div class="surveyLegend"><span>● You</span><span>◆ Goal</span><span>◇ Shrine</span></div>
 <div class="surveyList"></div><div class="surveyHint"></div></div></div>`
 const hud=document.getElementById('hud')
 hud.before(root)
 const el=s=>root.querySelector(s),view=el('#birdView')
 let current,scope,dirty=true,shrines=[],pixelWidth=0,pixelHeight=0
 const resize=new ResizeObserver(()=>{dirty=true})
 for(const node of [view,hud,root])resize.observe(node)
 function load(map){
  if(!painting){
   painting=SeaMemory.image()
   painting.onload=painting.onerror=()=>{dirty=true}
   painting.src=PAINTING
  }
  map.img=painting
 }
 function inside(o,b){
  return o.x>=b.x&&o.x<=b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h
 }
 function select(map){
  scope=map;dirty=true;load(map)
  root.classList.toggle('entire',map===mountain)
  el('#birdCamps').setAttribute('aria-pressed',map===area)
  el('#birdMountain').setAttribute('aria-pressed',map===mountain)
 }
 el('#birdTrack').onclick=()=>Fighter.track(current)
 el('#birdJourney').onclick=()=>window.AtlasMap?.open()
 el('#birdJournal').onclick=()=>trailJournal()
 el('#birdCamps').onclick=()=>select(area)
 el('#birdMountain').onclick=()=>select(mountain)
 function open(r){
  current=r;root.hidden=false
  mountain.w=mountain.h=edge
  const q=mission(r),goal=r.localGoal||q.point
  const switcher=el('#birdTrack')
  switcher.hidden=!Fighter.canTrack(r)||(!r.fighter&&db.fighter?.built)
  switcher.textContent=r.fighter?'Track quests':'Track camps'
  select([goal,{x:r.px,y:r.py}].every(o=>inside(o,area))?area:mountain)
  el('.surveyHead span').textContent='♥ '+r.hp+' / '+stats.hp+'   ·   Stage '+(r.wave+1)+'/10   ·   '+Math.round(Math.hypot(goal.x-r.px,goal.y-r.py)/unitsPerMetre)+' m'
  el('#birdJournal').hidden=!r.stops
  if(r.stops)el('#birdJournal').textContent='Journal '+r.stops.filter(o=>has(o.id)).length+'/'+r.stops.length
  const f=r.fighter||db.fighter||Fighter.normalize()
  const list=el('.surveyList')
  list.replaceChildren()
  for(const o of r.land.wild.forts){
   const done=f.cleared[o.id],next=!!r.fighter&&Fighter.index(f)===o.id
   const row=document.createElement('div')
   row.className=next?'next':done?'cleared':''
   row.innerHTML='<b>'+(o.id+1)+'</b><strong>'+o.name+'<small>'+o.item+'</small></strong><span>'+(done?'✓ Cleared':'Stages '+o.first+'–'+o.last)+'</span>'
   list.append(row)
  }
 }
 function frame(r){
  if(!active||!r?.travel?.full||!r.land.wild?.forts||r.land.id!==0||r.subzone){
   if(current){current=null;root.hidden=true;shrines=[]}
   return false
  }
  if(current!==r)open(r)
  if(dirty||canvas.width!==pixelWidth||canvas.height!==pixelHeight){
   pixelWidth=canvas.width;pixelHeight=canvas.height
   dirty=false
   const rect=hud.getBoundingClientRect()
   root.style.bottom=Math.round(innerHeight-rect.top+12)+'px'
   draw(r)
  }
  return true
 }
 function draw(r){
  const b=view.getBoundingClientRect(),whole=scope===mountain,w=r.land.wild
  if(!b.width||!b.height)return
  const ratio=scope.w/scope.h,side=Math.min(b.width,ratio*b.height)
  const height=side/ratio,left=b.x+(b.width-side)/2,top=b.y+(b.height-height)/2
  const scale=side/scope.w,px=x=>left+(x-scope.x)*scale,py=y=>top+(y-scope.y)*scale
  const project=o=>[px(o.x),py(o.y)]
  const hero={x:r.px,y:r.py},q=mission(r),goal=r.localGoal||q.point
  const f=r.fighter||db.fighter||Fighter.normalize()
  const ready=r.fighter&&Fighter.ready(f),here=inside(hero,scope),onMap=inside(goal,scope)
  const hint=el('.surveyHint')
  hint.textContent=!here||!onMap?'Open Whole mountain to see '+(!here?'your position.':'your goal.'):
   r.localGoal?'◆ '+r.localGoal.name:!r.fighter?'◆ '+q.label:ready?'◆ '+q.title+' · South bank':r.fighter.locked?'Camp in progress · Travel locked':
   whole?'Tap a lit shrine to travel. Mint dots mark discoveries.':'Follow the gold arrows from the blue dot.'
  shrines=[]
  const sw=canvas.clientWidth,sh=canvas.clientHeight
  c.save();c.setTransform(canvas.width/sw,0,0,canvas.height/sh,0,0)
  const bg=c.createLinearGradient(0,0,0,sh)
  bg.addColorStop(0,'#183b37');bg.addColorStop(1,'#091c1d')
  c.fillStyle=bg;c.fillRect(0,0,sw,sh)
  const ink='#102b26',gold='#ffe08c',mint='#91ffe0'
  const path=(points,width,color)=>{
   c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function label(x,y,name,size=12,col='#fff4da'){
   c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle'
   const width=c.measureText(name).width+14
   x=Math.max(left+width/2+2,Math.min(left+side-width/2-2,x))
   c.beginPath();c.roundRect(x-width/2,y-size/2-4,width,size+9,6)
   c.fillStyle='#0a2524eb';c.fill()
   c.fillStyle=col;c.fillText(name,x,y)
  }
  c.beginPath();c.roundRect(left,top,side,height,12);c.lineWidth=3;c.strokeStyle='#ccae6d';c.stroke();c.clip()
  const img=scope.img
  if(!img.naturalWidth){
   label(left+side/2,top+height/2,img.complete?'Map unavailable · Try reconnecting':'Loading terrain…')
   c.restore();return
  }
  c.imageSmoothingQuality='high';
  const k=img.naturalWidth/edge
  c.drawImage(img,scope.x*k,scope.y*k,scope.w*k,scope.h*k,left,top,side,height)
  c.lineCap='round';c.lineJoin='round'
  const road=ready?[...w.fortRoad,...r.fortPath.slice(1)]:w.fortRoad
  const route=road.map(project)
  path(route,whole?3.5:5,'#402607c9');path(route,whole?1.75:2.6,gold)
  if(!r.fighter&&q.route?.length)path(q.route.map(project),2.5,mint)
  if(!whole)for(let j=1;j<route.length;j++){
   const [x,y]=route[j-1],[u,v]=route[j]
   if(Math.hypot(u-x,v-y)<33)continue
   c.save();c.translate((x+u)/2,(y+v)/2);c.rotate(Math.atan2(v-y,u-x))
   const tip=[[-3,-4],[3,0],[-3,4]]
   path(tip,5,'#392816');path(tip,2.5,'#fff1b7');c.restore()
  }
  if(whole)for(const [p,name] of [[w.falls,'Falls · Jade Seal'],[w.village,'Village']]){
   const [x,y]=project(p);label(x,y-16,name);circle(x,y,4,ink);circle(x,y,2,gold)
  }
  else{
   label(left+side-17,top+17,'↑ N',11,gold)
   const [x,y]=project(w.safeFire)
   label(x,y+19,'Campfire',side>490?13:11)
   circle(x,y,4,ink);circle(x,y,2.5,'#ff9b43')
  }
  for(const t of w.mapSites||[])if(inside(t.pos,scope)){circle(...project(t.pos),4,'#993923');circle(...project(t.pos),2,gold)}
  for(const o of r.stops||[])if(!has(o.id)&&inside(o,scope)){
   const [x,y]=project(o)
   circle(x,y,4,ink);circle(x,y,2.5,mint)
   if(o===r.pin){c.lineWidth=2;circle(x,y,8,mint,true)}
  }
  for(const t of w.secrets)if(r.collected.includes(t.id)&&inside(t,scope))label(...project(t),'★',11,gold)
  for(const t of r.land.shrines)if(inside(t,scope)){
   const [x,y]=project(t)
   shrines.push({x,y,t})
   circle(x,y,9,ink);c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=mint;c.fillText(r.collected.includes(t.id)?'✦':'◇',x,y)
  }
  const rad=Math.min(13,side/(whole?36:32))
  const offset=o=>(o.id>1?-1:1)*Math.min(height*(o.id===1?.075:.087),rad+height*.062)
  for(const o of w.forts){
   const [x,fy]=project(o),next=!!r.fighter&&o.id===Fighter.index(f)
   const y=fy+(whole?0:offset(o))
   if(!whole)path([[x,fy],[x,y]],1.6,ink)
   const color=f.cleared[o.id]?mint:gold
   circle(x,y,rad+1.6,color);circle(x,y,rad,next?gold:ink)
   c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.max(10,rad*1.22)+'px system-ui'
   c.fillStyle=next?ink:color;c.fillText(String(o.id+1),x,y+.5)
   if(!whole&&side>=550)label(x+91,y,o.name,12)
  }
  if(whole&&window.PeachValley)PeachValley.drawBirdMap(c,r,project,inside,scope,label,circle)
  if(onMap){
   const [x,fy]=project(goal)
   const y=fy+(!whole&&w.forts.includes(goal)?offset(goal):0)
   c.lineWidth=4;circle(x,y,rad+5,'#654a21',true)
   c.lineWidth=2;circle(x,y,rad+5,'#ffd456',true)
   if(ready&&!r.localGoal)label(x,y-24,'Raft',12,gold)
   if(!r.fighter||r.localGoal||ready){circle(x,y,6,ink);circle(x,y,4,gold)}
  }
  if(here){
   const [x,y]=project(hero)
   circle(x,y,8,ink);circle(x,y,6.5,'#fff');circle(x,y,5,'#1689ff')
  }
  c.restore()
 }
 // Use the same CSS pixel coordinates for fast travel and rendering.
 function shrine(e){
  return shrines.find(p=>Math.hypot(e.clientX-p.x,e.clientY-p.y)<18)?.t
 }
 return {frame,shrine}
})()
