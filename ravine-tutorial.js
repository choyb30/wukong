// Misty Ravine: The Proving Path. The tutorial that comes before the Southern Foothills.
// It is its own map with its own run object, so the story save (db.checkpoint) is never
// touched. New players start here; anyone can replay it from the game menu.
// Test link: #ravine, or #ravine-3 to start at step 3 (steps are listed in LESSONS).
const Ravine=(()=>{
 // ===== RAVINE TUNING =====
 const HP={scout:30,bell:46,brute:60,keeper:125}  // enemy health
 const TALL={scout:62,bell:66,brute:80,keeper:96}           // enemy height (Wukong is about 55)
 const HURT=.38             // enemy damage compared with a normal camp (softened for tutorial pacing)
 const FOLLOW_SPEED=300     // walking speed of the Follow button
 const TAPS=3               // taps needed on the barricade
 const BRUTE_WINDUP=1.35    // seconds of warning before the Brute's crush
 const BELL_CHANNEL=1.7     // seconds the Bell-Bearer channels before his toll lands
 const BELL_STUN=1.1        // seconds he is stunned when you interrupt him
 const LORE_SECONDS=6       // how long the stone tablet's line stays up
 const RAIN=26              // raindrops on screen
 const FLOOR_LIGHT=.34      // how much lighter and warmer the floor is than the walls (0 to 1)
 const EDGE=22             // how wide the soft blend between the path and the rock is
 const WALL=132            // height of the cliffs along the path
 const CLIFF_LEAN=.8       // how far the side walls lean outwards (0 to 1); higher shows more rock on both sides
 const LIP=40              // height of the mossy lip on the near side, where the cliff face is hidden
 const PLANT_GAP=120       // distance between trees and bushes on top of the cliffs
 const RIVER=230           // width of the painted river
 const SHARP=1.5            // ground detail (higher is sharper and uses more memory)
 // =========================

 // The gorge climbs from bottom left to top right. Points below are written on a straight
 // map and slid right by lean(); the bridge section (y 1480 to 1760) is not slanted.
 const LEAN=.3
 const lean=y=>LEAN*(3655-Math.max(y,1760)+Math.max(0,1480-y))
 const slide=(x,y,...more)=>[x+lean(y),y,...more]
 // The trail from the cave to the light: x, y, half-width of the walkable ground.
 const trail=[[395,3655,80],[520,3560,92],[660,3480,100],[720,3370,92],[715,3240,88],[690,3130,110],[640,3020,118],[605,2900,190],[600,2760,292],[575,2600,190],
  [545,2450,98],[525,2330,190],[520,2170,292],[490,2010,170],[455,1880,96],[462,1780,74],[500,1690,34],[570,1632,25],[640,1592,25],[715,1576,25],[775,1583,34],[840,1530,86],
  [860,1420,190],[850,1270,290],[830,1100,180],[790,960,128],[755,850,112],[690,740,190],[645,570,300],[640,390,170],[640,290,92],[645,235,60]].map(p=>slide(...p))
 const S=[] // the trail sampled every 12 units
 {
  let s=0
  for(let i=1;i<trail.length;i++){
   // A smooth curve through the points, so the walls run in clean lines without corners.
   const a=trail[i-1],b=trail[i],o=trail[i-2]||a,e=trail[i+1]||b,len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/12)
   for(let k=i===1?0:1;k<=n;k++){
    const t=k/n,at=j=>a[j]+.5*t*(b[j]-o[j]+t*(2*o[j]-5*a[j]+4*b[j]-e[j]+t*(3*(a[j]-b[j])+e[j]-o[j]))),u=t*t*(3-2*t)
    S.push({x:at(0),y:at(1),w:a[2]+(b[2]-a[2])*u,s:s+t*len})
   }
   s+=len
  }
 }
 const pt=(x,y)=>({x:x+lean(y),y}),BX=lean(1620)
 const bridge={x0:490+BX,x1:785+BX,left:423+BX,top:1529,w:406,h:238}
 // The near railing in the painting (steps from its top left corner): drawn again over Wukong while he crosses.
 const RAIL=[[110,238],[110,200],[125,175],[138,145],[155,145],[158,122],[200,97],[213,86],[228,86],[230,86],[282,67],[283,50],[299,50],[300,61],[352,61],[355,45],[371,45],[371,80],[406,88],[406,238]]
 const onBridge=p=>p.x>bridge.x0&&p.x<bridge.x1&&p.y>1545&&p.y<1715
 function nearest(x,y){
  let best=0,d=1e9
  for(let i=0;i<S.length;i++){const q=(S[i].x-x)**2+(S[i].y-y)**2;if(q<d){d=q;best=i}}
  return best
 }
 const river=[[250,-120],[190,300],[185,620],[330,900],[400,1150],[470,1400],[640,1640],[860,1830],[1060,2010],[1170,2230],[1330,2480],[1500,2650]].map(p=>slide(...p))
 // The river as a smooth line, sampled every 6 units: position, direction, distance.
 const flow=[]
 for(let i=1,s=0;i<river.length;i++){
  const a=river[i-1],b=river[i],o=river[i-2]||a,e=river[i+1]||b,n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6)
  const at=(j,t)=>a[j]+.5*t*(b[j]-o[j]+t*(2*o[j]-5*a[j]+4*b[j]-e[j]+t*(3*(a[j]-b[j])+e[j]-o[j])))
  for(let k=0;k<n;k++){
   const x=at(0,k/n),y=at(1,k/n),vx=at(0,(k+1)/n)-x,vy=at(1,(k+1)/n)-y
   flow.push({x,y,a:Math.atan2(vy,vx),s});s+=Math.hypot(vx,vy)
  }
 }
 function riverGap(x,y){
  let d=1e9
  for(let i=1;i<river.length;i++){
   const [ax,ay]=river[i-1],[bx,by]=river[i],vx=bx-ax,vy=by-ay
   const t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)))
   d=Math.min(d,Math.hypot(ax+vx*t-x,ay+vy*t-y))
  }
  return d
 }

 // ---- Places and lessons ----
 const spawn=pt(425,3640),lantern=pt(742,3455),gate=pt(548,2450),gateSpot=pt(552,2512),stele=pt(425,2345),steleSpot=pt(490,2362),shrine=pt(880,905),shrineSpot=pt(812,935),exit=pt(645,262)
 const fight=(name,x,y,from,pack,tip)=>({name,...pt(x,y),from,pack,tip,spikes:[]})
 const fights=[
  fight('Ravine Scout',600,2745,pt(610,2990),[['scout',0,-60]],'<b>Tap</b> to strike. Keep tapping for a combo.'),
  fight('Crag Brute',520,2125,pt(500,2375),[['brute',0,-70]],'When <b>CRUSH</b> shows, <b>flick</b> away. Then strike.'),
  fight('Bell-Bearer Channeler',850,1255,pt(850,1530),[['bell',30,-95]],'Gold rings mean he is casting. <b>Hit him</b> to break the spell.'),
  fight('Ravine Gatekeeper',645,560,pt(735,815),[['keeper',0,-70]],'Tap <b>+</b>, pick <b>Sunder Slam</b> and spend your Qi. <b>Brew</b> heals.')
 ]
 // Six beats: walk out, scout and barricade, tablet and brute, bridge ambush, shrine, gatekeeper and exit.
 const LESSONS=[
  {id:'move',title:'Find your feet',at:lantern,tip:'<b>Drag</b> to walk',hand:'drag'},
  {id:'fight',fight:0,title:'Ravine Scout'},
  {id:'tap',title:'Strike the barricade',at:gateSpot,tip:'<b>Tap</b> to strike',hand:'tap'},
  {id:'heavy',title:'Smash through',at:gateSpot,tip:'<b>Hold, then let go</b>',hand:'hold'},
  {id:'stele',title:'Read the stone tablet',at:steleSpot},
  {id:'fight',fight:1,title:'Crag Brute'},
  {id:'fight',fight:2,title:'Bell-Bearer Channeler',far:'Cross the footbridge'},
  {id:'shrine',title:'Make a vow at the shrine',at:shrineSpot,tip:'Walk to the shrine'},
  {id:'fight',fight:3,title:'Ravine Gatekeeper'},
  {id:'exit',title:'Walk into the light',at:exit,tip:'Walk into the light'}
 ]
 const STEP={open:4,vowed:8} // the barricade is down from step 4, the shrine vow is held from step 8
 const LORE={title:'The Stone Egg',line:'On Flower-Fruit Mountain a stone drank sun and moon for ages, split open, and a monkey was born.'}
 const skins={scout:['Scout','RV_Scout'],bell:['Slinger','RV_Bell'],brute:['Brute','RV_Brute'],keeper:['Chieftain','RV_Keeper']}
 const labels={RV_Scout:'Slash',RV_Bell:'Toll',RV_Brute:'Crush',RV_Keeper:'Halberd'}
 function pack(i){
  const o=fights[i]
  return o.pack.map(([k,dx,dy],j)=>({unit:skins[k][0],skin:skins[k][1],x:o.x+dx,y:o.y+dy,homeX:o.x+dx,homeY:o.y+dy,region:0,featured:false,boss:false,
   slot:1,seed:j*2,kind:0,role:'punch',hp:HP[k],max:HP[k],cycle:0,t:1+j*.5,faceAngle:Math.PI/2}))
 }

 // ---- Art ----
 const cliff=SeaMemory.image(),moss=SeaMemory.image(),plants=SeaMemory.image(),stream=SeaMemory.image(),sheet=SeaMemory.image(),ground=SeaMemory.image()
 let wanted=false
 function loadArt(){
  if(wanted)return
  wanted=true
  const redo=()=>{const m=run?.ravine&&run.land;if(m){for(const t of m.tiles.values())t.width=0;m.tiles.clear()}}
  ground.onload=cliff.onload=moss.onload=stream.onload=redo
  sheet.src='art/ravine-props.webp';cliff.src='art/ravine-cliff.webp';moss.src='art/ravine-top.webp';plants.src='art/ravine-plants.webp';stream.src='art/ravine-water.webp';ground.src='art/ravine-ground.webp'
  MobAnim.load('misty')
 }
 // Leaving the ravine frees its pictures, tiles and enemy sheet.
 function dropArt(m){
  if(m){for(const t of m.tiles.values())t.width=0;m.tiles.clear()}
  ground.onload=cliff.onload=moss.onload=stream.onload=null
  for(const [k,cut] of spriteCuts)if(k.includes('art/ravine-')){cut.cv.width=0;spriteCuts.delete(k)}
  for(const i of [sheet,cliff,moss,plants,stream])i.removeAttribute('src');ground.removeAttribute('src');lit.width=mask.width=face.width=tall.width=fringe.width=0
  MobAnim.release('misty');wanted=false
 }
 const R={cave:[0,0,719,560],arch:[725,0,716,564],stele:[0,570,648,538],lantern:[654,570,204,286],cliff:[864,570,706,578],barricade:[0,1154,869,501],bridge:[875,1154,875,509],shrine:[0,1669,523,564]}
 const propSheet=sheet
 // Trees and bushes for the top of the cliffs.
 const PLANTS={pine:[4,4,312,278],bush:[324,4,312,235],fern:[644,4,312,229],boulder:[4,324,312,226],grass:[324,324,312,247],oak:[644,324,312,280]}
 function piece(g,k,x,y,w,flip){
  const sheet=PLANTS[k]?plants:propSheet
  const [a,b,p,q]=PLANTS[k]||R[k],h=w*q/p
  if(!sheet.naturalWidth)return
  if(flip){g.save();g.translate(x,0);g.scale(-1,1);cutImage(g,sheet,a,b,p,q,-w/2,y-h,w,h);g.restore()}
  else cutImage(g,sheet,a,b,p,q,x-w/2,y-h,w,h)
 }
 // The Bell-Bearer, Brute and Gatekeeper have one painted pose, so their four frames are
 // posed copies of it. Replace the rows in art/ravine-mobs.webp when full strips exist.
 MobAnim.FILES.misty={src:'art/ravine-mobs.webp',biome:'misty',rows:4,anchorX:.5,anchorY:.909}
 ;[['RV_Scout',187,TALL.scout],['RV_Bell',200,TALL.bell],['RV_Brute',195,TALL.brute],['RV_Keeper',215,TALL.keeper]].forEach(([k,body,tall],row)=>{
  MobAnim.MOB_SHEETS[k]={file:'misty',row,body,tall,strip:true,idle:row,attack:row,hit:row,fps:0}
 })
 const shotWas=MobAnim.shot
 MobAnim.shot=function(g,f,x,y,u){
  if(f.skin!=='RV_Bell')return shotWas.apply(this,arguments)
  // The toll travels as rings of sound.
  g.save();g.translate(x*(1-u),y*(1-u)-Math.sin(Math.PI*u)*30);g.lineWidth=3
  for(let j=0;j<3;j++){g.globalAlpha=.9-j*.25;g.strokeStyle=j?'#d9a441':'#fff0ae';g.beginPath();g.ellipse(0,0,8+j*8,6+j*6,0,0,7);g.stroke()}
  g.restore();return true
 }
 const stamp=(rgb,soft)=>{
  const t=SeaMemory.canvas();t.width=t.height=128
  const g=t.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64)
  q.addColorStop(0,'rgba('+rgb+',1)');q.addColorStop(soft,'rgba('+rgb+',1)');q.addColorStop(1,'rgba('+rgb+',0)')
  g.fillStyle=q;g.fillRect(0,0,128,128);return t
 }
 const mist=stamp('186,205,203',0),shade=stamp('8,14,16',.2)

 // ---- Scenery ----
 const props=[],blocks=[],lamps=[]
 let seed=7
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 function put(kind,x,y,size,radius=0,flip=false){props.push({kind,x,y,size,flip});if(radius)blocks.push({x,y:y-8,radius})}
 const clear=(x,y)=>{let m=1e9;for(const p of S)m=Math.min(m,Math.hypot(p.x-x,p.y-y)-p.w);return m}
 const place=(k,x,y,...more)=>put(k,x+lean(y),y,...more)
 place('cave',330,3640,300)
 put('stele',stele.x-20,stele.y,180,44);put('lantern',lantern.x+22,lantern.y+8,46,14)
 put('shrine',shrine.x+15,shrine.y+6,170,62)
 place('arch',640,330,330)
 for(const [x,y] of [[470,1790],[905,1500],[500,470],[790,470]])place('lantern',x,y,42,12)
 for(const [x,y,r] of [[lantern.x+22,lantern.y-22,95],[stele.x+14,stele.y-54,60],[stele.x+39,stele.y-26,95],slide(470,1764,85),slide(905,1474,85),slide(500,444,85),slide(790,444,85),slide(826,870,85),slide(640,235,190)])lamps.push({x,y,r})
 {
  // Plants stand on the cliff tops, back from the edge, and never hang over the path.
  const free=(x,y,w,h)=>{for(let u=-1;u<=1;u+=.5)for(let v=0;v<=1;v+=.25)if(clear(x+u*w/2,y-v*h)<34)return false;return true}
  const kinds=['pine','bush','fern','oak','boulder','grass','bush','fern'],wide={pine:165,oak:150,bush:88,boulder:82,fern:62,grass:62}
  let next=[60,120],count=0
  for(let i=1;i<S.length-1;i++){
   const p=S[i],a=S[i-1],b=S[i+1],len=Math.hypot(b.x-a.x,b.y-a.y)
   for(const side of [0,1]){
    if(p.s<next[side])continue
    const k=side?1:-1,nx=-(b.y-a.y)/len*k,ny=(b.x-a.x)/len*k,kind=kinds[count%kinds.length],size=wide[kind]*(.85+rnd()*.3)
    const out=p.w+WALL+20+rnd()*60+size*.3,x=p.x+nx*out,y=p.y+ny*out
    count++
    if(clear(x,y)<WALL+30||!free(x,y,size,size*.85)||riverGap(x,y)<RIVER/2+50)continue
    next[side]=p.s+PLANT_GAP*(.7+rnd()*.6);put(kind,x,y,size,0,rnd()<.5)
   }
  }
  for(let i=0;i<S.length;i+=5){
   const p=S[i];if(onBridge(p)||p.w<60)continue
   const a=rnd()*6.28,x=p.x+Math.cos(a)*p.w*.93,y=p.y+Math.sin(a)*p.w*.93
   if(clear(x,y)>-3||clear(x,y)<-26)continue
   put(['fernrock','silvergrass','lichen','env_juniper'][i%4],x,y,20+rnd()*14,0,rnd()<.5)
  }
 }
 props.sort((a,b)=>a.y-b.y)

 // ---- Ground tiles (512 units, painted once and cached by terrain()) ----
 const lit=SeaMemory.canvas()
 function rough(g,X,Y){
  if(!ground.naturalWidth){g.fillStyle='#4a453b';g.fillRect(X,Y,512,512);return}
  const u=430
  for(let j=Math.floor(Y/u);j*u<Y+512;j++)for(let i=Math.floor(X/u);i*u<X+512;i++)g.drawImage(ground,i*u,j*u,u+1,u+1)
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const mask=SeaMemory.canvas(),face=SeaMemory.canvas()
 function mossy(g,X,Y){
  if(!moss.naturalWidth){g.fillStyle='#525a30';g.fillRect(X,Y,512,512);return}
  const u=520
  for(let j=Math.floor(Y/u);j*u<Y+512;j++)for(let i=Math.floor(X/u);i*u<X+512;i++)g.drawImage(moss,i*u,j*u,u+1,u+1)
 }
 // The edge of the floor as smooth lines, found once: x, y, outward direction, distance along it.
 let rim
 function findRim(){
  const G=16,x0=-300,y0=0,nx=190,ny=260,F=new Float32Array(nx*ny).fill(999),dots=S.filter(p=>!onBridge(p))
  for(const p of dots){
   const r=p.w+90
   for(let j=Math.max(0,Math.ceil((p.y-r-y0)/G));j<ny&&y0+j*G<p.y+r;j++)for(let i=Math.max(0,Math.ceil((p.x-r-x0)/G));i<nx&&x0+i*G<p.x+r;i++){
    const d=Math.hypot(x0+i*G-p.x,y0+j*G-p.y)-p.w-22;if(d<F[j*nx+i])F[j*nx+i]=d
   }
  }
  // Walk the zero line of that distance through the grid (marching squares).
  const at=new Map(),to=new Map()
  const cut=(i,j,k,l)=>{
   const a=F[j*nx+i],b=F[l*nx+k];if(a<0===b<0)return
   const id=(j*nx+i)*2+(l>j?1:0),t=a/(a-b);at.set(id,[x0+(i+(k-i)*t)*G,y0+(j+(l-j)*t)*G]);return id
  }
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
   const e=[cut(i,j,i+1,j),cut(i,j,i,j+1),cut(i+1,j,i+1,j+1),cut(i,j+1,i+1,j+1)].filter(v=>v!==undefined)
   if(e.length!==2)continue
   const [p,q]=e.map(v=>at.get(v)),k=j*nx+i,gx=F[k+1]+F[k+nx+1]-F[k]-F[k+nx],gy=F[k+nx]+F[k+nx+1]-F[k]-F[k+1]
   // Keep the outside on the left of the walking direction.
   const out=(q[1]-p[1])*gx-(q[0]-p[0])*gy>0;to.set(e[out?0:1],e[out?1:0])
  }
  rim=[]
  while(to.size){
   const line=[];let id=to.keys().next().value
   while(to.has(id)){line.push(at.get(id));const n=to.get(id);to.delete(id);id=n}
   if(line.length<20)continue
   line.push(line[0])
   const pts=[];let s=0,left=0
   for(let i=1;i<line.length;i++){
    const [ax,ay]=line[i-1],[bx,by]=line[i],d=Math.hypot(bx-ax,by-ay)
    while(left<=d&&d){pts.push({x:ax+(bx-ax)*left/d,y:ay+(by-ay)*left/d});left+=6}
    left-=d;s+=d
   }
   const n=pts.length,mean=(i,r,k)=>{let v=0;for(let q=-r;q<=r;q++)v+=pts[(i+q+n)%n][k];return v/(2*r+1)}
   const soft=pts.map((_,i)=>({x:mean(i,4,'x'),y:mean(i,4,'y')}))
   const dir=soft.map((_,i)=>{const a=soft[(i-7+n)%n],b=soft[(i+7)%n],l=Math.hypot(b.x-a.x,b.y-a.y)||1;return [(b.y-a.y)/l,-(b.x-a.x)/l]})
   // The rock repeats a whole number of times round the line, so its ends meet.
   const span=WALL*1041/256,k=Math.max(1,Math.round(s/span))*span/s
   soft.forEach((p,i)=>{
    const [u,v]=dir[i],h=WALL*clamp((riverGap(p.x,p.y)-RIVER/2)/150,0,1),lean=CLIFF_LEAN*(1-.9*clamp((v-.2)/.6,0,1))
    rim.push({x:p.x,y:p.y,u,v,s:i*6*k,next:0,h,ox:u*h*lean,oy:v*h*lean-h*(1-CLIFF_LEAN)*1.2,step:6*k})
    rim[rim.length-1].next=rim.length
   })
   rim[rim.length-1].next=rim.length-n
  }
  rim.forEach(p=>p.next=rim[p.next]);rim.sort((a,b)=>a.y-b.y)
 }
 // Two copies of the painted cliff: the whole face with a soft foot, and its mossy top edge alone.
 const tall=SeaMemory.canvas(),fringe=SeaMemory.canvas()
 tall.width=fringe.width=0
 function cutCliff(){
  const W=cliff.naturalWidth
  for(const [cv,h,from] of [[tall,256,236],[fringe,56,14]]){
   cv.width=W;cv.height=h
   const c=cv.getContext('2d'),v=c.createLinearGradient(0,from,0,h)
   c.drawImage(cliff,0,0);v.addColorStop(0,'#0000');v.addColorStop(1,'#000');c.globalCompositeOperation='destination-out';c.fillStyle=v;c.fillRect(0,from,W,h-from)
  }
 }
 // The cliff, laid along the edge in thin slices. "lip" draws only the mossy top edge, which
 // stands in front of the path on the near side.
 const FOOT_IN=9,BANDS=3
 function cliffs(g,X,Y,lip){
  if(!cliff.naturalWidth)return
  if(!rim)findRim()
  if(!tall.width)cutCliff()
  const k=256/WALL,W=tall.width,R=WALL+40
  for(const p of rim){
   if(p.x<X-R||p.x>X+512+R||p.y<Y-R||p.y>Y+512+R||p.h<6)continue
   const q=p.next,dx=q.x-p.x,dy=q.y-p.y,sx=p.s*k%W,fade=clamp(p.h/WALL*2.5,0,1)
   if(lip){
    const a=clamp((p.v-.15)/.4,0,1)*fade;if(!a)continue
    g.save();g.globalAlpha=a;g.translate(p.x-p.u*14,p.y-p.v*14);g.transform(dx/6,dy/6,p.u,p.v,0,0)
    g.drawImage(fringe,sx,0,Math.min(7*k,W-sx),56,-.5,0,7,LIP);g.restore();continue
   }
   if(p.ox*p.u+p.oy*p.v<10)continue // the face is hidden from here
   const tx=q.ox-p.ox,ty=q.oy-p.oy,fx=p.x-p.u*FOOT_IN,fy=p.y-p.v*FOOT_IN,ox=p.ox+p.u*FOOT_IN,oy=p.oy+p.v*FOOT_IN
   // Each slice is drawn in bands, because its top is wider or narrower than its foot.
   for(let b=0;b<BANDS;b++){
    const t=1-b/BANDS,m=1-(b+.5)/BANDS
    g.save();g.globalAlpha=fade;g.translate(fx+ox*t,fy+oy*t);g.transform((dx+tx*m)/6,(dy+ty*m)/6,-ox/WALL,-oy/WALL,0,0)
    g.drawImage(tall,sx,b*256/BANDS,Math.min(p.step*k+1.5,W-sx),256/BANDS,-.4,0,6.8,WALL/BANDS+.6);g.restore()
   }
  }
 }
 // The floor's outline, grown by "more". The mask reaches past the tile: walls rise from
 // floor further down, and shadows fall from walls further up.
 const REACH=130,ABOVE=32
 function floorShape(g,X,Y,more){
  g.beginPath()
  for(const p of S){
   const r=p.w+22+more
   if(onBridge(p)||p.x+r<X||p.x-r>X+512||p.y+r<Y-REACH||p.y-r>Y+512+REACH)continue
   g.moveTo(p.x+r,p.y);g.arc(p.x,p.y,r,0,7)
  }
  g.fill()
 }
 const fresh=(cv,X,Y,h=512)=>{cv.width=512*SHARP;cv.height=h*SHARP;const g=cv.getContext('2d');g.scale(SHARP,SHARP);g.translate(-X,-Y);return g}
 function render(X,Y){
  const tile=SeaMemory.canvas();tile.width=tile.height=512*SHARP
  const g=tile.getContext('2d');g.scale(SHARP,SHARP);g.translate(-X,-Y)
  // The mossy top of the cliffs.
  mossy(g,X,Y)
  g.lineCap=g.lineJoin='round'
  if(river.some(([x,y])=>x>X-420&&x<X+930&&y>Y-420&&y<Y+930)){
   const near=q=>q.x>X-260&&q.x<X+772&&q.y>Y-260&&q.y<Y+772
   if(stream.naturalWidth){
    // The painting is laid along the bends in thin slices.
    const k=stream.naturalHeight/RIVER,span=stream.naturalWidth/k
    for(const q of flow)if(near(q)){
     g.save();g.translate(q.x,q.y);g.rotate(q.a)
     const u=q.s%span,len=Math.min(10,span-u);g.drawImage(stream,u*k,0,len*k,stream.naturalHeight,0,-RIVER/2,len,RIVER)
     // Where the painting ends, the slice carries on from its start.
     if(len<10)g.drawImage(stream,0,0,(10-len+1)*k,stream.naturalHeight,Math.max(0,len-1),-RIVER/2,10-len+1,RIVER)
     g.restore()
    }
   }
   // Wet, dark banks on both sides.
   for(let i=0;i<flow.length;i+=3){
    const q=flow[i];if(!near(q))continue
    for(const side of [-1,1]){
     const r=34+7*Math.sin(i*.31+side),e=RIVER/2+6,x=q.x-Math.sin(q.a)*e*side,y=q.y+Math.cos(q.a)*e*side
     g.globalAlpha=.42;g.drawImage(shade,x-r,y-r,r*2,r*2)
    }
   }
   g.globalAlpha=1
  }
  const H=512+REACH+ABOVE,shape=(more,colour)=>{const m=fresh(mask,X,Y-ABOVE,H);m.fillStyle=colour;floorShape(m,X,Y,more)}
  const lay=(g,k)=>g.drawImage(mask,X,Y-ABOVE-k,512,H)
  // Floor, with the wall's shadow falling on its top edge.
  // Its rim fades out in steps, so the path melts into the rock with no line between them.
  const q=fresh(lit,X,Y)
  for(let i=0;i<8;i++){shape(EDGE*(.55-i/7*1.1),'rgba(0,0,0,.3)');lay(q,0)}
  shape(-EDGE*.55,'#000');lay(q,0);shape(0,'#000')
  q.globalCompositeOperation='source-atop';rough(q,X,Y)
  q.globalAlpha=FLOOR_LIGHT;q.fillStyle='#d3b081';q.fillRect(X,Y,512,512);q.globalAlpha=1
  // Large patches of moss and wet earth hide the texture's repeat.
  for(let j=Math.floor(Y/170)-1;j<=(Y+512)/170+1;j++)for(let i=Math.floor(X/170)-1;i<=(X+512)/170+1;i++){
   const n=Math.abs(Math.sin(i*127.1+j*311.7)*43758.5)%1,x=i*170+n*150,y=j*170+(n*7%1)*150,r=70+n*70
   q.globalAlpha=.2;q.drawImage(n>.5?shade:mist,x-r,y-r,r*2,r*2)
  }
  q.globalAlpha=1
  for(const o of lamps){const v=q.createRadialGradient(o.x,o.y+30,0,o.x,o.y+30,o.r*1.4);v.addColorStop(0,'#ffb75a55');v.addColorStop(1,'#ffb75a00');q.fillStyle=v;q.fillRect(o.x-o.r*1.4,o.y+30-o.r*1.4,o.r*2.8,o.r*2.8)}
  // Where the floor's outline, moved down, no longer covers the floor, the wall is right above.
  const d=fresh(face,X,Y)
  for(const k of [7,15,25]){
   d.globalCompositeOperation='source-over';d.fillStyle='#0a101626';d.clearRect(X,Y,512,512);d.fillRect(X,Y,512,512)
   d.globalCompositeOperation='destination-out';lay(d,-k);q.drawImage(face,X,Y,512,512)
  }
  g.drawImage(lit,X,Y,512,512)
  // The cliffs stand round the floor, with their mossy lip in front of it on the near side.
  cliffs(g,X,Y);cliffs(g,X,Y,true)
  g.globalAlpha=.5
  for(const o of props){
   const w=o.size*.42
   if(o.x+w<X||o.x-w>X+512||o.y+40<Y||o.y-40>Y+512)continue
   g.drawImage(shade,o.x-w,o.y-w*.3,w*2,w*.55)
  }
  g.globalAlpha=1
  return tile
 }
 function solid(x,y){
  const p=S[nearest(x,y)]
  if(clear(x,y)>-12)return true
  if(run?.ravine&&!run.ravine.open&&Math.abs(y-gate.y)<24&&Math.abs(x-gate.x)<150)return true
  return blocks.some(b=>(x-b.x)**2+(y-b.y)**2<b.radius**2)
 }

 // ---- Lesson card ----
 const card=document.createElement('div')
 card.id='ravineTip';card.hidden=true
 card.innerHTML='<i class="rvHand"></i><p></p><button type="button">Skip</button>'
 $('field').append(card)
 card.querySelector('button').onclick=e=>{e.stopPropagation();if(run?.ravine)skip()}
 let shown=''
 function tip(html,hand=''){
  const id=html+hand
  if(id===shown)return
  shown=id;if(!html)document.body.classList.remove('inRavine');card.hidden=!html
  card.classList.toggle('loreCard',hand==='lore')
  card.querySelector('p').innerHTML=hand==='lore'
   ?('<small class="rvLoreKicker">MISTY RAVINE · STONE TABLET</small><strong>'+LORE.title+'</strong>'+html)
   :html
  card.firstChild.className='rvHand '+hand
 }
 const lesson=r=>LESSONS[r.ravine.step]
 function remember(r){if(!r.ravine.replay){db.ravine={...db.ravine,step:r.ravine.step,done:false};persist()}}
 function next(r,message){
  const finishedTitle=lesson(r)?.title
  r.ravine.step++;r.ravine.count=0;r.travel.auto=false
  const l=lesson(r)
  r.ravine.open=r.ravine.step>=STEP.open
  r.ravine.foes=l.fight==null?null:pack(l.fight)
  if(message){r.message=message;r.notice=r.time+2}
  if(finishedTitle&&typeof gameHUD!=='undefined')gameHUD.stepDone?.(finishedTitle)
  remember(r);deck()
 }

 // ---- Start, finish ----
 // Automated tests start in the Foothills unless the address has ?ravine.
 const quiet=navigator.webdriver&&!/[?&]ravine\b/.test(location.search)
 const unseen=()=>!quiet&&!freeMode&&db.wins===0&&!db.checkpoint&&!db.fighter&&!db.ravine?.done
 function begin(replay=false,at=null){
  loadArt();
  const step=Math.max(0,Math.min(LESSONS.length-1,at??(replay?0:db.ravine?.step||0)))
  const nodes=trail.map(([x,y])=>({x,y,region:0,pack:[]}))
  run={ravine:{step,replay,count:0,open:step>=STEP.open,vow:step>=STEP.vowed,foes:null},subzone:'ravine',challenge:false,guard:false,stone:0,rockWait:0,cd:Array(6).fill(0),buff:Array(6).fill(0),pulse:0,
   hp:stats.hp,wave:0,power:1,speed:1,foes:[],cool:0,inv:0,x:200,y:302,walk:0,face:1,travel:{},collected:[],time:0,fxTime:0,message:'',notice:0,
   land:{id:0,ravine:true,nodes,shrines:[],peaches:[],wild:null,folk:null,tiles:new Map(),render,solid}}
  const l=lesson(run)
  if(l.fight!=null)run.ravine.foes=pack(l.fight)
  const from=step===0?spawn:l.fight!=null?fights[l.fight].from:step===9?pt(645,640):step===7?pt(840,1130):step===4?pt(545,2425):pt(560,2610)
  run.px=run.x=from.x;run.py=run.y=from.y
  active=true;panel.innerHTML='';last=performance.now();$('arenaTitle').textContent=locationName();deck();focusHUD()
  if(run.ravine.vow)run.qi=HabitQi.max(run)
 }
 function leave(){
  const replay=run?.ravine?.replay,land=run?.land
  if(!replay){db.ravine={...db.ravine,step:0,done:true};persist()}
  active=false;run=null;drag=null;travelTouch=null;combatTouch=null;keys.clear();tip('');deck();panel.innerHTML=''
  dropArt(land)
  return replay
 }
 // Finishing and skipping both lead here: a replay returns to the menu, a new story starts.
 function skip(){
  if(leave()){paint();menu();return}
  startFight()
  if(run&&!run.ravine)LoadingScreen.show('foothills')
 }

 // ---- Walking ----
 function walk(r,dt,x,y){
  const a=r.travel,z=r.ravine
  r.time+=dt;r.fxTime+=dt;ArenaMist.tick(r,dt)
  r.cool=Math.max(0,(r.cool||0)-dt);r.dodgeWait=Math.max(0,(r.dodgeWait||0)-dt)
  if(r.swing>0)r.swing=Math.max(0,r.swing-dt/(r.swingDuration||.32))
  for(const k of ['dodgeTrail','slashFX','callout'])if(r[k]&&(r[k].t-=dt)<=0)r[k]=null
  if(travelTouch&&(travelTouch.mode==='pending'||travelTouch.mode==='charge')){
   const held=(performance.now()-travelTouch.t)/1000
   if(held>=HEAVY_HOLD_START&&!r.dodge){travelTouch.mode='charge';a.auto=false;drag=null;r.charging=Math.min(1,(held-HEAVY_HOLD_START)/HEAVY_HOLD_FULL)}
  }
  if(r.punch){
   r.punch.t+=dt
   if(r.punch.heavy&&r.punch.t>=HEAVY_HIT_AT&&!r.punch.hit){r.punch.hit=true;r.slashFX={x:r.px,y:r.py,a:r.punch.a,t:.3,heavy:true}}
   if(r.punch.t>(r.punch.heavy?HEAVY_TIME:.21))r.punch=null
  }
  if(r.dodge){
   const v=DODGE_DISTANCE/DODGE_TIME*Math.min(dt,DODGE_TIME-r.dodge.t),nx=r.px+r.dodge.dx*v,ny=r.py+r.dodge.dy*v
   if(!solid(nx,ny)){r.px=nx;r.py=ny}
   
   r.dodge.t+=dt;if(r.dodge.t>=DODGE_TIME)r.dodge=null
   x=y=0
  }
  const l=lesson(r),o=l.at||fights[l.fight]
  if(drag||keys.size)a.auto=false
  if(a.auto){
   const i=nearest(r.px,r.py),j=nearest(o.x,o.y),near=Math.abs(i-j)<7
   if(near&&Math.hypot(o.x-r.px,o.y-r.py)<12)a.auto=false
   else{const q=near?o:S[i+Math.sign(j-i)*6];x=q.x-r.px;y=q.y-r.py}
  }
  const d=Math.hypot(x,y)
  if(!r.charging&&!r.dodge&&d>(drag?6:0)){
   const len=Math.min(a.auto?d:1e9,dt*(a.auto?FOLLOW_SPEED:210)*Math.min(1,d/(drag?26:1))),base=Math.atan2(y,x)
   for(const turn of [0,.5,-.5,1,-1,1.5,-1.5]){
    const nx=r.px+Math.cos(base+turn)*len,ny=r.py+Math.sin(base+turn)*len
    if(solid(nx,ny)&&!solid(r.px,r.py))continue
    r.px=nx;r.py=ny;break
   }
   if(Math.abs(x)>.1)r.face=Math.sign(x)
   r.heading=base;r.walk+=dt*13
  }else r.walk=0
  teach(r,l,o,dt)
  if(run!==r||!r.travel)return
  const label=a.auto?'Stop walking':'Follow path'
  if($('attack').textContent!==label)$('attack').textContent=label
 }
 function teach(r,l,o,dt){
  const z=r.ravine,close=inReach(r,o,95)
  for(const p of z.chips||[]){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt}
  if(z.shake>0)z.shake-=dt
  const swing=r.slashFX!==z.fx?r.slashFX:null
  z.fx=r.slashFX
  if(z.ring!=null&&(z.ring+=dt)>2.2)z.ring=null
  if(z.hint>0){z.hint-=dt;return tip('Your Qi is full. After this, <b>every habit you tick</b> fills it.','')}
  if(l.id==='move'){tip(l.tip,l.hand);if(inReach(r,o,85))next(r,'Good. Something blocks the path ahead.')}
  else if(l.id==='tap'||l.id==='heavy'){
   const reach=inReach(r,gate,130)
   tip(reach?l.tip+(l.id==='tap'?' '+Math.min(z.count,TAPS)+'/'+TAPS:''):'Walk to the barricade',reach?l.hand:'drag')
   if(!swing||!reach)return
   z.shake=.25;chips(r,swing.heavy?26:6)
   if(l.id==='tap'&&!swing.heavy&&++z.count>=TAPS)next(r,'It cracks! Now hit it harder.')
   else if(l.id==='heavy'&&swing.heavy)next(r,'The way is clear.')
  }else if(l.id==='stele'){
   if(!z.lore&&inReach(r,steleSpot,70)){z.lore=LORE_SECONDS;r.travel.auto=false;learn()}
   if(!z.lore)return tip('Walk to the stone tablet','drag')
   tip(LORE.line+' <small>Codex entry unlocked</small>','lore')
   if((z.lore-=dt)<=0||!inReach(r,steleSpot,170)){z.lore=0;next(r,'Something heavy is moving ahead.')}
  }else if(l.id==='shrine'){
   tip(l.tip,'drag')
   if(inReach(r,shrineSpot,70))vow(r)
  }else if(l.id==='exit'){tip(l.tip,'drag');if(inReach(r,exit,42))skip()}
  else{
   const f=fights[l.fight]
   tip(inReach(r,f,420)||!l.far?'<b>'+f.name+'</b> ahead':l.far,'')
   if(inReach(r,f,205))battle(r,l.fight)
  }
 }
 function chips(r,n){
  const z=r.ravine;z.chips=(z.chips||[]).filter(p=>p.t>0).slice(-30)
  for(let i=0;i<n;i++)z.chips.push({x:gate.x+(Math.random()-.5)*150,y:gate.y-20-Math.random()*40,vx:(Math.random()-.5)*190,vy:-60-Math.random()*150,t:.5+Math.random()*.4,s:3+Math.random()*7,a:Math.random()*6})
 }
 function learn(){db.ravine={step:0,done:false,...db.ravine,lore:true};persist()}
 // The shrine heals, fills the Qi bar for this map and sends out a ring of jade ink.
 function vow(r){
  const z=r.ravine
  z.vow=true;z.ring=0;r.hp=stats.hp;r.qi=HabitQi.max(r);r.travel.auto=false
  gameHUD.qiSurge?.()
  next(r,'Vow made. Qi full.')
  z.hint=5
 }

 // ---- Fights use the normal camp combat, inside this map ----
 function battle(r,i){
  const o=fights[i],fighter=Fighter.normalize()
  fighter.locked=gameHUD.loadout().slice()
  if(!fighter.locked.includes(selected))selected=fighter.locked.find(k=>k!==null&&k<5)??0
  drag=null;travelTouch=null;keys.clear()
  Object.assign(r,{fighter,combat:{enemyHpMult:1,aura:{label:'Ravine'},...Fighter.rank(),playerAtkMult:1,playerDmgTakenMult:1,enemyDmgMult:HURT,stagger:2},
   site:0,travel:null,roam:null,wave:i+1,x:r.px,y:r.py,foes:r.ravine.foes||pack(i),animal:null,flare:null,cloudTarget:null,stone:0,haste:0,bubble:0,chase:false,punch:null,
   swing:0,pending:false,cool:0,inv:.7,hazards:[],drum:0,haze:0,bursts:[],bound:0,hurt:0,pop:null,damage:0,healsUsed:0,battleTime:0,focus:0,charging:0,
   hitAnim:null,dying:null,dodge:null,dodgeTrail:null,slashFX:null,callout:null,tapQueued:null,brewWait:0,zoneName:o.name})
  r.ravine.foes=null;r.ravine.site=o
  r.buff.fill(0);HabitQi.refill(r);r.qi=HabitQi.max(r);MobAnimator.begin(r);ArenaMist.enter(r);deck();tip(o.tip,'')
 }
 function resolve(r,won,again=false){
  const l=lesson(r),o=fights[l.fight]
  Object.assign(r,{fighter:null,combat:null,mobFX:null,travel:{},foes:[],hazards:[],bursts:[],wave:0,px:r.x,py:r.y,animal:null,stone:0,cloudTarget:null,haste:0,bubble:0,punch:null,
   swing:0,pending:false,pop:null,hurt:0,bound:0,charging:0,dying:null,hitAnim:null,dodge:null,callout:null,chase:false,tapQueued:null})
  r.buff.fill(0);combatTouch=null;drag=null;keys.clear()
  active=true;panel.innerHTML=''
  if(won){
   ArenaMist.leave(r)
   if(solid(r.px,r.py)){const p=S[nearest(r.px,r.py)];r.px=p.x;r.py=p.y}
   return next(r,o.name+' defeated')
  }
  Object.assign(r,{px:o.from.x,py:o.from.y,hp:stats.hp,arenaFX:null,cam:null,message:'Rested. Try again when you are ready.',notice:r.time+3})
  r.ravine.foes=pack(l.fight)
  if(again){r.px=o.x;r.py=o.y+110;battle(r,l.fight);return}
  deck();paint()
 }

 // ---- Drawing ----
 function scene(r){
  const h=gameHUD.height,cy=gameHUD.center(),wing=gameHUD.wing,ox=200-r.px,oy=cy-r.py,t=r.fxTime||0,z=r.ravine
  signCount=0;collectSigns=false;MobAnim.load('misty')
  terrain(r.land,r.px-200,r.py-cy,h)
  const cz=r.cam&&r.cam.zoom<.999?Math.max(.45,r.cam.zoom):1,padX=wing+(1/cz-1)*(200+wing)+Math.abs((r.cam?.x??r.px)-r.px)+20,padY=(1/cz-1)*h*.5+Math.abs((r.cam?.y??r.py)-r.py)+20
  // White water sliding past the rocks.
  c.save();c.lineCap='round'
  for(let i=1;i<river.length;i++){
   const [ax,ay]=river[i-1],[bx,by]=river[i],len=Math.hypot(bx-ax,by-ay),n=Math.round(len/26)
   for(let k=0;k<n;k++){
    const u=((k/n+t*70/len)%1),side=Math.sin(k*7.3+i*3)*58,ux=(bx-ax)/len,uy=(by-ay)/len
    const x=ax+(bx-ax)*u-uy*side+ox,y=ay+(by-ay)*u+ux*side+oy
    if(x<-padX||x>400+padX||y<-padY||y>h+padY)continue
    c.globalAlpha=.1+.22*Math.abs(Math.sin(k*3+t*2))*Math.sin(u*Math.PI)
    c.strokeStyle='#d4efe9';c.lineWidth=1.5+k%3;c.beginPath();c.moveTo(x,y);c.lineTo(x+ux*(12+k%4*5),y+uy*(12+k%4*5));c.stroke()
   }
  }
  c.restore()
  const span=()=>{if(sheet.naturalWidth){const [a,b,p,q]=R.bridge;cutImage(c,sheet,a,b,p,q,bridge.left+ox,bridge.top+oy,bridge.w,bridge.h)}}
  span()
  function layer(front){
   for(const o of props){
    if((o.y>r.py)!==front)continue
    const x=o.x+ox,y=o.y+oy
    if(x<-padX-o.size*.6||x>400+padX+o.size*.6||y<-padY||y>h+padY+o.size)continue
    c.save()
    if(front&&r.travel&&Math.abs(o.x-r.px)<o.size*.45&&o.y-r.py<o.size*.85)c.globalAlpha=.45
    if(R[o.kind]||PLANTS[o.kind])piece(c,o.kind,x,y,o.size,o.flip);else sprite(c,o.kind,x,y,o.size,o.flip)
    c.restore()
   }
   const barrier=!z.open&&(gate.y+10>r.py)===front
   if(barrier)piece(c,'barricade',gate.x+ox+(z.shake>0?Math.sin(z.shake*90)*4:0),gate.y+34+oy,250)
  }
  layer(false)
  if(z.ring!=null){
   const u=z.ring/2.2
   c.save();c.translate(shrineSpot.x+ox,shrineSpot.y+oy+12);c.scale(1,.5);c.strokeStyle='#7fe0bd'
   for(let i=0;i<3;i++){const q=u*1.25-i*.14;if(q<=0||q>1)continue;c.globalAlpha=(1-q)*.75;c.lineWidth=(1-q)*(20-i*5)+1;c.beginPath();c.arc(0,0,30+q*190,i,i+5.6);c.stroke()}
   c.restore()
  }
  // Rings of sound gather around the bell while he channels.
  if(!r.travel)for(const f of r.foes)if(f.skin==='RV_Bell'&&f.plan){
   const q=1-f.plan.left/f.plan.duration
   c.save();c.translate(f.x+ox,f.y+oy-14);c.lineWidth=2+q*2;c.strokeStyle='#ffd978'
   for(let i=0;i<3;i++){const u=(t*1.3+i/3)%1;c.globalAlpha=(1-u)*(.35+.6*q);c.beginPath();c.arc(0,0,18+u*(26+q*20),0,7);c.stroke()}
   c.restore()
  }
  if(!r.travel)layer(true)
  else{
   if(z.foes){
    c.save();c.translate(ox,oy)
    for(const f of z.foes)drawFoe(f,{x:r.px,fxTime:t,buff:r.buff,travel:{},foes:null})
    c.restore()
   }
   effects(r,cy)
   heroSprite({...r,x:200,y:cy})
   if(onBridge({x:r.px,y:r.py})&&r.py<1690){c.save();c.beginPath();for(const [x,y] of RAIL)c.lineTo(bridge.left+ox+x,bridge.top+oy+y);c.clip();span();c.restore()}
   layer(true)
  }
  for(const p of z.chips||[])if(p.t>0){c.save();c.translate(p.x+ox,p.y+oy);c.rotate(p.a+p.t*9);c.fillStyle='#7c5a3a';c.fillRect(-p.s,-1.6,p.s*2,3.2);c.restore()}
  // Cold rain light, warm lamps, drifting mist.
  c.save()
  c.fillStyle='#17333d2e';c.fillRect(-padX,-padY,400+padX*2,h+padY*2)
  c.globalCompositeOperation='screen'
  for(const o of lamps){
   const x=o.x+ox,y=o.y+oy
   if(x<-padX-o.r||x>400+padX+o.r||y<-padY-o.r||y>h+padY+o.r)continue
   c.globalAlpha=.38+.05*Math.sin(t*5+o.x);c.drawImage(o.r>150?goldLight:fireLight,x-o.r,y-o.r,o.r*2,o.r*2)
  }
  c.globalAlpha=.2;c.drawImage(goldLight,200-110,cy-110,220,220)
  c.globalCompositeOperation='source-over'
  const reach=400+wing*2+500
  for(let i=0;i<5;i++){
   const x=((i*233+t*(9+i*2)-r.px*.9)%reach+reach)%reach-250-wing,y=((i*317-r.py*.95)%(h+300)+h+300)%(h+300)-150,s=170+i%3*60
   c.globalAlpha=.13;c.drawImage(mist,x-s,y-s*.42,s*2,s*.84)
  }
  c.strokeStyle='#cfe3e8';c.lineWidth=1;c.globalAlpha=.26;c.beginPath()
  for(let i=0;i<RAIN;i++){
   const w=400+wing*2+40,x=((i*97.3-t*95-r.px)%w+w)%w-wing-20,y=((i*181.7+t*(560+i%5*40)-r.py)%(h+40)+h+40)%(h+40)-20
   c.moveTo(x,y);c.lineTo(x-3,y+17)
  }
  c.stroke();c.restore()
  if(r.travel)guide(r,cy)
 }
 // Attack, charge and dodge feedback while walking.
 function effects(r,cy){
  c.save();c.translate(200-r.px,cy-r.py)
  if(r.dodgeTrail){
   const d=r.dodgeTrail,q=Math.max(0,d.t/.42);c.globalAlpha=q*.8;c.strokeStyle='#ffeaa0';c.lineWidth=9*q;c.lineCap='round'
   c.beginPath();c.moveTo(d.ox,d.oy+12);c.lineTo(r.px,r.py+12);c.stroke()
  }
  const s=r.slashFX
  if(s){
   const q=Math.max(0,s.t/(s.heavy?.3:.2));c.globalAlpha=q;c.lineCap='round'
   if(s.heavy){c.strokeStyle='#ffe276';c.lineWidth=8*q;c.beginPath();c.arc(s.x,s.y+8,HEAVY_RADIUS*(1.05-q*.45),0,7);c.stroke()}
   else{c.translate(s.x,s.y);c.rotate(s.a);c.strokeStyle='#fff3ba';c.lineWidth=7*q;c.beginPath();c.arc(0,0,28,-1.05,1.05);c.stroke()}
  }
  c.restore()
  if(r.charging>0)mapLabel(200,cy-62,r.charging>=.72?'Let go now!':'Keep holding...',r.charging>=.72?'#fff29a':'#ffdf80')
  else if(r.callout)mapLabel(200,cy-62,r.callout.text)
 }
 function guide(r,cy){
  const l=lesson(r),o=l.at||fights[l.fight],i=nearest(r.px,r.py),j=nearest(o.x,o.y),q=Math.abs(i-j)<9?o:S[i+Math.sign(j-i)*8]
  const len=Math.abs(S[i].s-S[j].s)
  if(Math.hypot(o.x-r.px,o.y-r.py)>120){
   const a=Math.atan2(q.y-r.py,q.x-r.px),b=5*Math.sin(r.time*5)
   c.save();c.translate(200+Math.cos(a)*(92+b),cy+Math.sin(a)*(92+b));c.rotate(a)
   c.fillStyle='#ffdb6c';c.strokeStyle='#60360e';c.lineWidth=2;c.beginPath();c.moveTo(14,0);c.lineTo(-9,-11);c.lineTo(-4,0);c.lineTo(-9,11);c.closePath();c.fill();c.stroke();c.restore()
  }else if(l.at){
   c.save();c.globalAlpha=.55+.3*Math.sin(r.time*4);c.strokeStyle='#ffdb6c';c.lineWidth=3
   c.beginPath();c.ellipse(o.x-r.px+200,o.y-r.py+cy+14,30,12,0,0,7);c.stroke();c.restore()
  }
  if(r.notice>r.time)mapLabel(200,cy+58,r.message)
  if(drag){circle(drag.a,drag.b,30,'#14221b66');circle(drag.x,drag.y,14,'#ffefc8aa')}
  noteRun.time=r.time;noteRun.localGoal=noteGoal
  noteGoal.name=l.title;noteGoal.detail=(l.tip||fights[l.fight]?.tip||'').replace(/<[^>]+>/g,'')
  noteGoal.step=r.ravine.step+1;noteGoal.total=LESSONS.length
  if(gameHUD.live)gameHUD.note(noteRun,null,len)
 }
 const noteGoal={name:'',detail:'',ravine:true},noteRun={fighter:null,wave:0}

 // ---- Hooks into the shared game ----
 const is=r=>!!r?.ravine
 const was={explore,walkView,saveQuest,startFight,menu,locationName,toggleMap,missionAction,deck,
  detail:southCamp.detail,inspect:lingtai.inspect,rest:window.defeatRestAtShrine,retry:window.defeatRetryCamp,f:{...Fighter},frame:gameHUD.frame}
 explore=function(r,dt,x,y){return is(r)?walk(r,dt,x,y):was.explore.apply(this,arguments)}
 walkView=function(r){return is(r)?scene(r):was.walkView.apply(this,arguments)}
 saveQuest=function(r){if(!is(r))return was.saveQuest.apply(this,arguments)}
 toggleMap=function(){if(!is(run))return was.toggleMap.apply(this,arguments)}
 locationName=function(){return is(run)?'Misty Ravine':was.locationName()}
 missionAction=function(r){
  if(!is(r))return was.missionAction.apply(this,arguments)
  return false
 }
 deck=function(){was.deck.apply(this,arguments);if(is(run)){$('mapBtn').hidden=true;if(run.travel)$('attack').textContent='Follow path'}}
 startFight=function(){
  if(!run&&unseen())return begin()
  if(is(run)&&run.dying)return
  return was.startFight.apply(this,arguments)
 }
 menu=function(){
  if(is(run)){
   deck();paint()
   const l=lesson(run),fighting=!run.travel
   panel.innerHTML='<small>MISTY RAVINE · '+(run.ravine.step+1)+' / '+LESSONS.length+'</small><h2>Tutorial paused</h2><p>'+l.title+'</p><button class=gold onclick="startFight()">Resume</button>'+(fighting?'<button onclick="retreatFight()">Retreat</button>':'')+'<button onclick="location.hash=\'today\'">Return to Home</button><button onclick="Ravine.skip()">'+(run.ravine.replay?'Leave tutorial':'Skip tutorial')+'</button>'
   panel.querySelector('button.gold')?.focus({preventScroll:true})
   return
  }
  was.menu.apply(this,arguments)
  if(!run&&!freeMode&&!mountainReplay&&!unseen()&&panel.querySelector('.gold'))panel.insertAdjacentHTML('beforeend','<button id="ravineReplay" onclick="Ravine.replay()">Misty Ravine · Tutorial</button>')
 }
 southCamp.detail=function(r,o){return o?.ravine?o.detail:was.detail.apply(this,arguments)}
 lingtai.inspect=function(r){return is(r)?false:was.inspect.apply(this,arguments)}
 Fighter.target=r=>is(r)?r.ravine.site:was.f.target(r)
 Fighter.cleared=r=>is(r)?resolve(r,true):was.f.cleared(r)
 Fighter.reset=r=>is(r)?resolve(r,false):was.f.reset(r)
 Fighter.checkpoint=r=>{if(!is(r))return was.f.checkpoint(r)}
 // The Gatekeeper never reaches the 25-second rage that real camp chieftains have.
 Fighter.clock=function(r,dt){was.f.clock(r,dt);if(is(r)&&r.battleTime>20)r.battleTime=20}
 Fighter.tick=function(f,r,dt,hurt){
  const plan=f.plan,hp=r.hp;was.f.tick(f,r,dt,hurt)
  if(!is(r))return
  const p=f.plan
  if(p&&p!==plan){
   if(labels[f.skin])p.label=labels[f.skin]
   const wind=f.skin==='RV_Bell'?BELL_CHANNEL:f.skin==='RV_Brute'?BRUTE_WINDUP:0
   if(wind)p.left=p.duration=wind
  }else if(plan&&!p&&f.skin==='RV_Brute'&&!(f.stunned>0)&&r.hp>=hp&&(r.dodge||r.dodgeTrail))shout(r,'GOOD DODGE!')
 }
 // Any hit on the Bell-Bearer while he channels breaks the spell.
 Fighter.hit=function(r,f){
  const casting=is(r)&&f.skin==='RV_Bell'&&f.plan,dealt=was.f.hit.apply(this,arguments)
  if(casting){f.plan=null;f.stunned=BELL_STUN;f.t=1;shout(r,'SPELL BROKEN!')}
  return dealt
 }
 const shout=(r,text)=>{r.callout={text,col:'#7effd2',t:.9,x:r.x,y:r.y-46}}
 const loreWas=loreGuide,archiveWas=window.buildLoreArchiveHTML
 loreGuide=function(){return (db.ravine?.lore?'<section class="codexCard codexLore"><small class="codexTag">MISTY RAVINE · STONE TABLET</small><img class="rvScene" src="art/ravine-scene.webp" alt=""><h3>'+LORE.title+'</h3><p>'+LORE.line+'</p></section>':'')+loreWas()}
 window.buildLoreArchiveHTML=function(){return (db.ravine?.lore?'<div class="loreItem"><div class="loreItemHead"><b>'+LORE.title+'</b><small>Misty Ravine</small></div><p>'+LORE.line+'</p></div>':'')+archiveWas()}
 window.defeatRestAtShrine=function(){return is(run)?resolve(run,false):was.rest()}
 window.defeatRetryCamp=function(){return is(run)?resolve(run,false,true):was.retry()}
 gameHUD.frame=function(r){
  was.frame.apply(this,arguments)
  if(is(r)&&!r.travel){const s=' · '+lesson(r).title,e=$('location').lastChild;if(e.textContent!==s)e.textContent=s}
  document.body.classList.toggle('inRavine',is(r)&&active);card.classList.toggle('fight',!r?.travel)
  const hide=!is(r)||!active||!shown||!!r.dying
  if(card.hidden!==hide)card.hidden=hide
 }
 function link(){
  const m=location.hash.match(/^#ravine(?:-(\d+))?$/)
  if(!m)return
  document.getElementById('wukongSplash')?.remove()
  run=null;history.replaceState(null,'','#game');route();begin(true,m[1]?m[1]-1:0)
 }
 addEventListener('hashchange',link)
 function boot(){link();if(unseen())loadArt()}
 boot()
 return {begin,skip,replay:()=>{if(!run)begin(true)},battle,LESSONS,fights,trail,solid,gate,near:(id,d)=>{const o=LESSONS.find(l=>l.id===id).at;return !!run&&Math.hypot(run.px-o.x,run.py-o.y)<d},get wanted(){return wanted},get step(){return run?.ravine?.step??null}}
})()
window.Ravine=Ravine
