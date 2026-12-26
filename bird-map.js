// Level 1 Fighter route only. One north-up painting covers the whole mountain and lines up
// with the world (u,v = x/edge, y/edge). Zoom in shows a crop of the same painting (closeView).
// Keep text, navigation and all changing state out of the background images.
const BirdMap=(()=>{
 // Other maps add their places here: functions that take the run and return [{x,y,name,camp,done}].
 const places=[],at=p=>({x:p.x,y:p.y})
 const PRAYER_NAMES={10:'Hill Shrine',11:'Falls Shrine',12:'Moon Shrine'}   // the three shrines he can travel to once lit
 const SITE_NAMES={eastTemple:'Cliff Temple',westShrine:'Pine Hermitage',ridgePagoda:'Ridge Pagoda',snowTemple:'Summit Shrine'}
 const NAME_SIZE=8.2   // smallest text size of the place names on the whole-mountain map
 const CLOSE=9600,MARGIN=.11   // Zoom in: width of the close view in world units (smaller = closer), room kept around you and the goal
 const area={x:1536,y:19456,w:11776,h:6656}   // the close view while you and your goal are both among the four camps
 const near={x:0,y:0,w:CLOSE,h:CLOSE}   // the close view everywhere else, moved by closeView
 const mountain={x:0,y:0}
 // 2048 px square, so iPhone Safari can draw it in one piece. Loaded on first open only.
 const PAINTING='art/foothills-map.webp?v=56'
 // Cloud over the parts not explored yet. The mountain is split into GRID x GRID squares; each row of
 // db.seen is one number whose bits are the squares seen. Walking clears those within SEE units.
 const GRID=30,SEE=1900,CLOUD=.93
 let painting=null,clouds=null,square='',unsaved=false,saved=0
 // Practice has no quests, only the next fight.
 const task=r=>mission(r)||{point:r.land.nodes[Math.min(r.wave,r.land.nodes.length-1)],title:'Next fight',label:'Next fight'}
 const isSeen=o=>freeMode||mountainReplay||!db.seen||!!(db.seen[Math.max(0,Math.min(GRID-1,Math.floor(o.y/edge*GRID)))]>>Math.max(0,Math.min(GRID-1,Math.floor(o.x/edge*GRID)))&1)
 function reveal(x,y,far=SEE){
  const size=edge/GRID
  for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){
   if(Math.hypot((i+.5)*size-x,(j+.5)*size-y)>far||db.seen[j]>>i&1)continue
   db.seen[j]|=1<<i;unsaved=true
  }
 }
 // Clears the clouds around a list of places, such as the road to the first camp after the opening scene.
 function uncover(r,places,far){
  if(freeMode||mountainReplay)return
  explored(r);if(!db.seen)return
  for(const o of places)reveal(o.x,o.y,far)
  save()
 }
 function explored(r){
  if(freeMode||mountainReplay||!r?.travel||r.land?.id!==0||!r.land.wild?.forts||r.subzone||r.hall||r.vista||r.ravine)return
  if(!db.seen){
   // A save from before the clouds: clear the places its progress shows it has been.
   db.seen=Array(GRID).fill(0);unsaved=true
   const w=r.land.wild,f=r.fighter||db.fighter,walk=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/500);for(let k=0;k<=n;k++)reveal(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n)}
   for(let i=1;i<=r.wave&&i<r.land.nodes.length;i++)walk(r.land.nodes[i-1],r.land.nodes[i])
   for(const o of [...r.land.shrines,...w.secrets,...(r.stops||[])])if(r.collected.includes(o.id))reveal(o.x,o.y)
   for(const o of w.forts)if(f?.cleared?.[o.id])reveal(o.x,o.y)
   for(const add of places)for(const o of add(r))if(o.done)reveal(o.x,o.y)
  }
  const at=Math.floor(r.px/300)+','+Math.floor(r.py/300)
  if(at!==square){square=at;reveal(r.px,r.py);if(performance.now()-saved>15000)save()}
 }
 function save(){if(unsaved&&!freeMode){unsaved=false;saved=performance.now();persist()}}
 const veil=document.createElement('canvas'),mask=document.createElement('canvas')
 function drawClouds(left,top,side,height){
  if(freeMode||mountainReplay||!db.seen)return
  mask.width=mask.height=GRID
  const m=mask.getContext('2d'),px=m.createImageData(GRID,GRID)
  for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)px.data[(j*GRID+i)*4+3]=db.seen[j]>>i&1?0:255
  m.putImageData(px,0,0)
  veil.width=veil.height=768
  const g=veil.getContext('2d');g.imageSmoothingQuality='high'
  // Stretching the small mask in stages turns its squares into soft, round edges.
  g.drawImage(mask,0,0,GRID,GRID,0,0,120,120);g.drawImage(veil,0,0,120,120,0,0,768,768)
  if(clouds?.naturalWidth){g.globalCompositeOperation='source-in';g.drawImage(clouds,0,0,768,768)}
  else{g.globalCompositeOperation='source-in';g.fillStyle='#d5dfde';g.fillRect(0,0,768,768)}
  g.globalCompositeOperation='source-over'
  const q=768/edge
  c.save();c.globalAlpha=CLOUD;c.drawImage(veil,scope.x*q,scope.y*q,scope.w*q,scope.h*q,left,top,side,height);c.restore()
 }
 // The screen is a sheet of paper like the other menus (menus.css); names are ink on small slips.
 const PAPER='#e9d5a6',SLIP='#f6e9c6e6'
 const written=col=>({'#91ffe0':'#2c5a3a','#ffc2b5':'#9c2018','#ffe08c':'#86460f'})[col]||'#2b1d14'
 const root=document.createElement('div')
 root.id='birdAtlas';root.hidden=true
 root.innerHTML=`<div class="surveyHead"><div><strong>Flower-Fruit Mountain</strong><span></span></div>
 <button id="birdJournal">Logbook</button></div>
 <div class="surveyTabs"><button id="birdMountain"></button><button id="birdTrack"></button></div>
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
   clouds=SeaMemory.image();clouds.onload=()=>{dirty=true};clouds.src='art/map-clouds.webp'
  }
  map.img=painting
 }
 function inside(o,b){
  return o.x>=b.x&&o.x<=b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h
 }
 // The close view is centred on Wukong, moved just enough to show the goal too when it is near enough.
 function closeView(r){
  const hero={x:r.px,y:r.py},goal=r.localGoal||task(r).point
  if(r.fighter&&inside(hero,area)&&inside(goal,area))return area
  const room=CLOSE*(1-2*MARGIN),fits=Math.abs(goal.x-hero.x)<=room&&Math.abs(goal.y-hero.y)<=room
  for(const k of ['x','y']){
   let mid=hero[k]
   if(fits)mid=Math.max(goal[k]-room/2,Math.min(goal[k]+room/2,mid))
   near[k]=Math.max(0,Math.min(edge-CLOSE,mid-CLOSE/2))
  }
  return near
 }
 function select(map){
  scope=map;dirty=true;load(map)
  root.classList.toggle('entire',map!==area)   // the list of camps only goes with the camps
  el('#birdMountain').textContent=map===mountain?'Zoom in':'Whole mountain'   // one button for both views
 }
 el('#birdTrack').onclick=()=>Fighter.track(current)
 el('#birdJournal').onclick=()=>window.Logbook?.open()
 el('#birdMountain').onclick=()=>select(scope===mountain?closeView(current):mountain)
 function open(r){
  current=r;root.hidden=false;save()
  mountain.w=mountain.h=edge
  const q=task(r),goal=r.localGoal||q.point
  const switcher=el('#birdTrack')
  switcher.hidden=!Fighter.canTrack(r)||(!r.fighter&&db.fighter?.built)
  switcher.textContent=r.fighter?'Track quests':'Track camps'
  const box=closeView(r)
  select(inside(goal,box)?box:mountain)   // opens close up when the goal is in it
  el('.surveyHead span').textContent='♥ '+r.hp+' / '+stats.hp+'   ·   Stage '+(r.wave+1)+'/10   ·   '+Math.round(Math.hypot(goal.x-r.px,goal.y-r.py)/unitsPerMetre)+' m'
  el('#birdJournal').hidden=!r.stops
  const f=r.fighter||db.fighter||Fighter.normalize()
  const list=el('.surveyList')
  list.replaceChildren()
  for(const o of r.land.wild.forts||[]){
   const done=f.cleared[o.id],next=!!r.fighter&&Fighter.index(f)===o.id
   const row=document.createElement('div')
   row.className=next?'next':done?'cleared':''
   row.innerHTML='<b>'+(done?'✓':next?'◆':'·')+'</b><strong>'+o.name+'<small>'+o.item+'</small></strong><span>'+(done?'✓ Cleared':'Stages '+o.first+'–'+o.last)+'</span>'
   list.append(row)
  }
 }
 function frame(r){
  if(active)explored(r)
  if(!active||!r?.travel?.full||!r.land.wild||r.land.id!==0||r.subzone){   // a quest replay and practice have no camps (forts), but the same mountain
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
  // A mark near the edge moves in a little, or the frame cuts it in half.
  const pin=(o,q=8)=>{const [x,y]=project(o);return [Math.max(left+q,Math.min(left+side-q,x)),Math.max(top+q,Math.min(top+height-q,y))]}
  const hero={x:r.px,y:r.py},q=task(r),goal=r.localGoal||q.point
  const f=r.fighter||db.fighter||Fighter.normalize()
  const ready=r.fighter&&Fighter.ready(f),here=inside(hero,scope),onMap=inside(goal,scope)
  const hint=el('.surveyHint')
  hint.textContent=!onMap?'Your goal is further away. Tap Whole mountain to see it.':
   r.localGoal?'◆ '+r.localGoal.name:!r.fighter?'◆ '+q.label:ready?'◆ '+q.title+' · South bank':r.fighter.locked?'Camp in progress · Travel locked':
   whole?(db.seen&&!freeMode&&!mountainReplay?'Explore to clear the clouds. ':'')+'Tap a lit shrine ✦ to travel there. ◇ is not lit yet. Red dots are enemy camps.':'The gold mark is your goal. Lost? Your Logbook has the way.'
  if(ShrineTravel.count(r)&&!hint.textContent.includes('✦')&&!r.fighter?.locked)hint.textContent+=' · Tap a ✦ shrine to travel there.'
  shrines=[]
  const sw=canvas.clientWidth,sh=canvas.clientHeight
  c.save();c.setTransform(canvas.width/sw,0,0,canvas.height/sh,0,0)
  c.fillStyle=PAPER;c.fillRect(0,0,sw,sh)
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
   c.fillStyle=SLIP;c.fill()
   c.fillStyle=written(col);c.fillText(name,x,y)
  }
  c.beginPath();c.roundRect(left,top,side,height,4);c.lineWidth=5;c.strokeStyle='#6b3a1c';c.stroke();c.clip()
  const img=scope.img
  if(!img.naturalWidth){
   label(left+side/2,top+height/2,img.complete?'Map unavailable · Try reconnecting':'Loading terrain…')
   c.restore();return
  }
  c.imageSmoothingQuality='high';
  const k=img.naturalWidth/edge
  c.drawImage(img,scope.x*k,scope.y*k,scope.w*k,scope.h*k,left,top,side,height)
  drawClouds(left,top,side,height)
  c.lineCap='round';c.lineJoin='round'
  // No line along the way to the camps (Hayden, 2026-12-25). The Logbook tells the way in words.
  if(!r.fighter&&q.route?.length)path(q.route.map(project),2.5,mint)
  // Every place gets a dot now and its name at the end, once all the dots are known.
  const names=[],busy=[]
  const keep=(x,y,q)=>busy.push([x-q,y-q,x+q,y+q])
  if(scope!==area){
   const sites=[{...at(w.falls),name:'Jade Falls',big:true},{...at(w.village),name:'Monkey Village',big:true},
    ...(w.mapSites||[]).filter(t=>SITE_NAMES[t.id]).map(t=>({...at(t.pos),name:SITE_NAMES[t.id]})),...places.flatMap(f=>f(r))]
    for(const o of sites){
    if(!isSeen(o)&&!o.done||!inside(o,scope))continue
    const [x,y]=pin(o)
    circle(x,y,5,ink);circle(x,y,3.4,o.done?mint:o.camp?'#ff7f6b':gold)
    keep(x,y,5);names.push({...o,x,y,col:o.done?mint:o.camp?'#ffc2b5':'#fff4da'})
   }
  }
  if(!whole)label(left+side-17,top+17,'↑ N',11,gold)
  if(!whole&&w.safeFire&&inside(w.safeFire,scope)){
   const [x,y]=project(w.safeFire)
   if(y+30<top+height)label(x,y+19,'Campfire',side>490?13:11)
   circle(x,y,4,ink);circle(x,y,2.5,'#ff9b43')
  }
  if(!whole)for(const t of w.mapSites||[])if(inside(t.pos,scope)&&isSeen(t.pos)&&!(scope===near&&SITE_NAMES[t.id])){circle(...pin(t.pos),4,'#993923');circle(...pin(t.pos),2,gold)}
  for(const o of r.stops||[])if(!has(o.id)&&inside(o,scope)&&(isSeen(o)||o===r.pin)){
   const [x,y]=pin(o)
   circle(x,y,4,ink);circle(x,y,2.5,mint)
   if(o===r.pin){c.lineWidth=2;circle(x,y,8,mint,true)}
   keep(x,y,4)
  }
  for(const t of w.secrets)if(r.collected.includes(t.id)&&inside(t,scope))label(...project(t),'★',11,gold)
  for(const t of r.land.shrines)if(inside(t,scope)&&(isSeen(t)||r.collected.includes(t.id))){
   const [x,y]=pin(t,12)
   shrines.push({x,y,t});keep(x,y,11)
   if(PRAYER_NAMES[t.id])names.push({x,y,name:PRAYER_NAMES[t.id],col:r.collected.includes(t.id)?mint:'#fff4da'})
   circle(x,y,9,ink);c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=mint;c.fillText(r.collected.includes(t.id)?'✦':'◇',x,y)
  }
  // The other shrines and fires. Only their mark, with a name where no other name says it.
  for(const s of ShrineTravel.list(r))if(inside(s,scope)&&(isSeen(s)||ShrineTravel.open(r,s))){
   const [x,y]=pin(s,12),open=ShrineTravel.open(r,s)
   shrines.push({x,y,t:s});keep(x,y,9)
   if(ShrineTravel.SHORT[s.name])names.push({x,y,name:ShrineTravel.SHORT[s.name],col:open?mint:'#fff4da'})
   circle(x,y,8,ink);c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=mint;c.fillText(open?'✦':'◇',x,y)
  }
  const rad=whole?6:Math.min(10,side/38)
  const offset=o=>(o.id>1?-1:1)*Math.min(height*(o.id===1?.075:.087),rad+height*.062)
  for(const o of w.forts||[]){
   const [x,fy]=project(o),next=!!r.fighter&&o.id===Fighter.index(f)
   if(!inside(o,scope)||!next&&!f.cleared[o.id]&&!isSeen(o))continue
   const y=fy+(whole?0:offset(o))
   if(!whole)path([[x,fy],[x,y]],1.6,ink)
   const color=f.cleared[o.id]?mint:gold
   circle(x,y,rad+1.6,color);circle(x,y,rad,next?gold:ink)
   c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.round(rad*1.3)+'px system-ui'
   c.fillStyle=next?ink:color;c.fillText(f.cleared[o.id]?'✓':next?'◆':'·',x,y+.5)
   keep(x,y,rad+(next?7:2))
   names.push({x,y,name:o.name.replace(/^The /,''),big:true,col:f.cleared[o.id]?mint:next?gold:'#fff4da'})
  }
  if(onMap){
   const [x,fy]=project(goal)
   const y=fy+(!whole&&w.forts?.includes(goal)?offset(goal):0)
   c.lineWidth=4;circle(x,y,rad+5,'#654a21',true)
   c.lineWidth=2;circle(x,y,rad+5,'#ffd456',true)
   if(ready&&!r.localGoal)label(x,y-24,'Raft',12,gold)
   if(!r.fighter||r.localGoal||ready){circle(x,y,6,ink);circle(x,y,4,gold)}
  }
  if(here){
   const [x,y]=project(hero)
   circle(x,y,8,ink);circle(x,y,6.5,'#fff');circle(x,y,5,'#1689ff');keep(x,y,8)
  }
  if(onMap)keep(...project(goal),rad+6)
  if(!whole){if(w.safeFire&&inside(w.safeFire,scope)){const [x,y]=project(w.safeFire);keep(x,y+10,18)}busy.push([left+side-36,top,left+side,top+28])}
  // A small map (small phone, or held sideways) only has room for the main names.
  const small=whole&&side<320
  if(small)for(const [name,u,v] of [['Bamboo Gorge',.25,.53],['Peach Valley',.76,.78]]){const [x,y]=project({x:u*edge,y:v*edge});if(isSeen({x:u*edge,y:v*edge}))names.push({x,y,name,big:true,area:true,col:'#fff4da'})}
  drawNames(small?names.filter(o=>o.big):names,busy,{left,top,side,height},whole?Math.max(NAME_SIZE,Math.min(11,side/46)):Math.max(9.5,Math.min(13,side/38)))
  c.restore()
 }
 // Puts each name in the nearest free spot around its dot, on one line or two. A thin line
 // joins them when the name had to move away. A few rounds let the names make room for each other.
 function drawNames(names,busy,box,size){
  const hit=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
  const near=(v,a,b)=>Math.max(a,Math.min(b,v))
  const has=(b,p)=>p[0]>b[0]-1&&p[0]<b[2]+1&&p[1]>b[1]-1&&p[1]<b[3]+1
  const line=(o,b)=>{const x=near(o.x,b[0],b[2]),y=near(o.y,b[1],b[3]);return [.2,.4,.6,.8,1].map(u=>[o.x+(x-o.x)*u,o.y+(y-o.y)*u])}
  names.sort((a,b)=>!!b.big-!!a.big)
  for(const o of names){
   o.px=o.big?size+.5:size;c.font='700 '+o.px+'px system-ui'
   const cut=o.name.lastIndexOf(' ')
   o.shapes=[[o.name],...(cut>0?[[o.name.slice(0,cut),o.name.slice(cut+1)]]:[])].map(rows=>({rows,w:Math.max(...rows.map(t=>c.measureText(t).width))+7,h:rows.length*(o.px+1)+4}))
  }
  for(let round=0;round<5;round++)for(const o of names){
   let best=null
   for(const s of o.shapes)for(let gap=0;gap<=54;gap+=4)for(let i=0;i<16;i++){
    const a=i*Math.PI/8,q=(o.big?8:5)+gap,dx=Math.cos(a),dy=Math.sin(a)
    const x=o.x+dx*(s.w/2+q),y=o.y+dy*(s.h/2+q),b=[x-s.w/2,y-s.h/2,x+s.w/2,y+s.h/2]
    if(b[0]<box.left+3||b[2]>box.left+box.side-3||b[1]<box.top+3||b[3]>box.top+box.height-3)continue
    let cost=gap*8+(i%4?3:0)+(s.rows.length>1?4:0)
    for(const p of busy)cost+=hit(b,p)*5
    const path=gap>4&&line(o,b)
    for(const p of names)if(p!==o&&p.b){
     cost+=hit([b[0]-1.5,b[1]-1.5,b[2]+1.5,b[3]+1.5],p.b)*12
     if(path&&path.some(t=>has(p.b,t)))cost+=90
     if(p.gap>4&&line(p,p.b).some(t=>has(b,t)))cost+=90
    }
    if(!best||cost<best.cost)best={cost,b,gap,s}
   }
   if(best)Object.assign(o,{b:best.b,gap:best.gap,s:best.s})
  }
  for(const [w,col] of [[3,SLIP],[1.2,'']])for(const o of names)if(o.gap>4){
   c.lineWidth=w;c.strokeStyle=col||written(o.col);c.beginPath();c.moveTo(o.x,o.y);c.lineTo(near(o.x,o.b[0],o.b[2]),near(o.y,o.b[1],o.b[3]));c.stroke()
  }
  c.textAlign='center';c.textBaseline='middle'
  for(const o of names)if(o.b){
   const [x,y,u,v]=o.b
   c.beginPath();c.roundRect(x,y,u-x,v-y,4);c.fillStyle=SLIP;c.fill()
   c.font='700 '+o.px+'px system-ui';c.fillStyle=written(o.col)
   o.s.rows.forEach((t,i)=>c.fillText(t,(x+u)/2,y+2.5+(i+.5)*(o.px+1)))
  }
  map.names=names
 }
 const map={frame,uncover,seen:isSeen,shrine,places,names:[]}
 // Use the same CSS pixel coordinates for fast travel and rendering.
 function shrine(e){
  const far=p=>Math.hypot(e.clientX-p.x,e.clientY-p.y)
  return shrines.filter(p=>far(p)<20).sort((a,b)=>far(a)-far(b))[0]?.t
 }
 return map
})()
