// Bamboo Gorge • Level 1. Install last, after the core and any Valley extension.
;(()=>{
'use strict'
if(window.BambooGorge)return
const sites=[
 ['B1','Bamboo Gorge River Hamlet',.350,.610,280,'Master Shen'],
 ['B2','Western Bamboo Bridge Gate',.180,.605,210,'Read the chimes'],
 ['B3','Whispering Bamboo Dojo Terrace',.238,.480,295,'Meditate'],
 ['B4','Moss-Hollow Ginseng Glade',.340,.550,290,'Mei-Ling'],
 ['B5','Mist-Veil Hidden Cave Shrine',.085,.570,250,'Spring blessing'],
 ['BC1',"Stalker’s Ambush Hollow",.235,.555,262,'Ambush hollow',18],
 ['BC2',"The Poacher’s Lumber Camp",.425,.525,270,'Lumber camp',24],
 ['BC3','Misty Cliffside Watch-Fort',.340,.440,280,'Watch-fort',32],
 ['BC4','Emerald Fang Cavern',.075,.465,393,'Challenge Warlord',48]
].map(([code,name,u,v,r,action,pay],i)=>({code,name,x:u*edge,y:v*edge,r,action,pay,i,flag:pay?166+i:null,spikes:[]}))
const roads=[[1,5,90],[5,3,-195],[3,0,100],[1,4,145],[4,8,166],[2,8,230],[2,5,120],[3,6,176],[3,7,-205],[7,6,-205]]
const [hamlet,gate,dojo,glade,spring]=sites
const camps=sites.slice(5)
const pool={x:spring.x+54,y:spring.y+12,rx:108,ry:66}
const pt=(p,x=0,y=0)=>({x:p.x+x,y:p.y+y})
const pos=r=>({x:r.px,y:r.py})
const inGorge=(x,y)=>x>=0&&x<.48*edge&&y>.39*edge&&y<.66*edge
const onMap=r=>r?.land?.wild?.gorge&&!r.subzone&&!r.hall&&!r.vista&&r.land.id===0&&r.land.route
const inside=r=>onMap(r)&&inGorge(r.px,r.py)
const walking=r=>inside(r)&&!!r.travel&&!r.travel.full
const completed=(r,o)=>r.collected.includes(o.flag)
const off=(w,h)=>Object.assign(SeaMemory.canvas(),{width:w,height:h})
// An incomplete atlas can already have dimensions. Avoid memoizing a blank
// cutout on the first paint while the environment sheet is still decoding.
// BC4 uses the same origin for both layers in exploration and in combat.
// The existing c3 sprite stays available until BOTH transparent layers decode.
const cavern=camps[3],reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let caveBack,caveLip,ringArt,lowParticles=false
const mist=off(128,128),ember=off(128,128)
function bakeBreath(){
 function puff(tile,x,y,w,h,rgb,opacity){
  const g=tile.getContext('2d')
  g.save();g.translate(x,y);g.scale(w,h)
  const fill=g.createRadialGradient(0,0,0,0,0,1)
  fill.addColorStop(0,'rgba('+rgb+','+opacity+')')
  fill.addColorStop(.52,'rgba('+rgb+','+(opacity*.41)+')')
  fill.addColorStop(1,'rgba('+rgb+',0)')
  g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore()
 }
 puff(ember,64,64,64,64,'255,120,30',1)
 for(let j=0;j<38;j++){
  const t=j/37,x=13+t*101,y=64+15*Math.sin(t*7)+7*Math.cos(t*15)
  puff(mist,x,y,12+6*Math.sin(j*4),16+10*Math.cos(j*2.3),'145,255,217',.72*Math.sin(t*3.14))
 }
 puff(mist,64,64,63,47,'102,255,183',.65)
}
bakeBreath()

// One circular stockade centred just south of the dais. Both ends of the
// painted arc tuck behind the same posts that define the walkable threshold.
const radius=330,ringY=60,gateX=36,gateY=ringY+radius
const rimHalf=radius+20,rimTop=radius-ringY+74,rimHeight=radius*2+98
function bakeRing(){
 const tile=off(rimHalf*3,rimHeight*1.5),g=tile.getContext('2d')
 g.scale(1.5,1.5);g.translate(rimHalf,rimTop)
 const cell=sheets.b&&cutImage(sheets.b,8)
 const posts=[]
 const first=Math.acos((gateX-44)/radius),last=2*Math.PI+Math.acos((gateX+44)/radius)
 const count=230
 for(let i=0;i<=count;i++){
  const a=first+(last-first)*i/count
  const x=radius*Math.cos(a),y=ringY+radius*Math.sin(a)
  posts.push({x,y,a,major:i%10===0})
  MountainRender.shadow(g,x,y+1,32,42)
 }
 // Nearer timbers occlude their neighbours along the receding side walls.
 const depth=posts.slice().sort((a,b)=>a.y-b.y)
 for(let i=0;i<depth.length;i++){
  const {x,y,a}=depth[i],h=52+Math.sin(i*31)*2
  const thickness=10+7*Math.pow(Math.abs(Math.cos(a)),6)
  if(cell){
   // The pointed boards are from the left flank of the painted b8 gate.
   const left=i%2?25:42
   g.drawImage(cell,left,74,14,53,x-thickness/2,y-h,thickness,24)
   g.drawImage(cell,69,129,25,69,x-thickness/2,y-h+23,thickness,h-23)
  }else{
   g.fillStyle='#80401d';g.strokeStyle='#442014'
   g.beginPath();g.moveTo(x-5,y);g.lineTo(x-5,y-40);g.lineTo(x,y-h)
   g.lineTo(x+5,y-40);g.lineTo(x+5,y);g.fill();g.stroke()
  }
 }
 // Curve two continuous iron bands and their highlights around the wood.
 g.lineJoin=g.lineCap='round'
 for(const offset of [11,34]){
  for(const [dy,width,color] of [[1,6,'#29170e'],[0,5,'#45392e'],[-1,3,'#725d4a'],[-2,.75,'#c5ad8e']]){
   g.beginPath()
   for(const {x,y,a} of posts)g.lineTo(x+Math.cos(a)*2,y-offset+dy)
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
  for(let i=1;i<posts.length;i+=2){
   const {x,y,a}=posts[i],u=x+Math.cos(a)*2
   oval(g,u,y-offset,1.35,1.35,'#28180e')
   oval(g,u-.2,y-offset-.4,.79,.79,'#c4ad8a')
  }
 }
 for(const {x,y,a,major} of depth)if(major){
  const u=x+2*Math.cos(a)
  if(cell){
   g.drawImage(cell,68,34,27,111,u-8,y-63,16,63)
   // Echo the stone footings on the gate without duplicating its flames.
   if(Math.abs(x-gateX)>62||y<0)g.drawImage(cell,30,208,61,49,u-12,y-10,24,17)
   for(const h of [11,34,50])g.drawImage(cell,65,59,31,16,u-9,y-h-4,18,8)
  }else{g.fillStyle='#613314';g.fillRect(u-7,y-60,14,60)}
 }
 ringArt=tile
}
function ringBlocks(dx,dy){
 if(Math.abs(dx)>radius+13||Math.abs(dy-ringY)>radius+13)return false
 if(dy>gateY-44&&Math.abs(dx-gateX)<26)return false
 // Block the perimeter and the rock shoulders. Leave the stairs open.
 return Math.abs(Math.hypot(dx,dy-ringY)-radius)<12||
  (dy< -100&&dy> -235&&Math.abs(dx)<132)
}
async function loadCavern(listing){
 const pair=await Promise.all(['cave_back','cave_fangs_overlay'].map(async key=>{
  const name=key+'.webp',url='art/'+name
  if(listing&&!listing.includes(name))return
  if(!navigator.onLine&&(!window.caches||!await caches.match(url)))return
  const img=SeaMemory.image()
  img.src=url;await img.decode()
  if(img.naturalWidth===768&&img.naturalHeight===512)return img
 }))
 if(pair.every(Boolean))[caveBack,caveLip]=pair
}
function caveVisible(x,y,h){
 return Math.abs(x-200)<gameHUD.width/2+rimHalf&&y>rimTop-91-rimHeight&&y<h+rimTop-91
}
function cavernGround(g,x,y,h){
 if(!caveVisible(x,y,h))return
 if(ringArt)g.drawImage(ringArt,x-rimHalf,y+91-rimTop,rimHalf*2,rimHeight)
 if(caveBack)g.drawImage(caveBack,x-161,y-194,312,208)
}
// Two wisps, one overhang and two glows. No filters or live gradient builds.
function cavernFront(g,x,y,t){
 const quiet=lowParticles||reduceMotion.matches||navigator.connection?.saveData
 g.save()
 if(!quiet)for(let j=0;j<2;j++){
  const u=(t*.23+j*.5+.24)%1,w=72+u*83
  g.globalAlpha=.35*Math.sin(u*Math.PI)
  g.drawImage(mist,x-w/2+(j?1:-1)*u*30+Math.sin(t+j*4)*5,y-96+u*88,w,63)
 }
 g.globalAlpha=1
 g.drawImage(caveLip,x-161,y-194,312,208)
 g.globalCompositeOperation='lighter'
 for(let i=-1;i<=1;i+=2){
  g.globalAlpha=quiet?.18:.18+.04*Math.sin(6.8*t+i)+.02*Math.sin(13*t+i)
  g.drawImage(ember,x+92*i-51,y-88,102,104)
 }
 g.globalCompositeOperation='source-over'
 g.restore()
}
// Both main draw paths reach this hook after the last actor, before the sky wash.
const originalLight=mountainLight
mountainLight=function(m,r,cy,h){
 if(caveLip&&m.wild?.gorge&&!r.subzone&&!r.hall&&!r.vista){
  const x=cavern.x-(r.px-200),y=cavern.y-(r.py-cy)-91
  if(caveVisible(x,y,h))cavernFront(c,x,y,r.fxTime||0)
 }
 return originalLight.apply(this,arguments)
}

const coreSprite=sprite
function baseSprite(g,id,...args){
 if(!envArt.complete&&envRects[id]&&run?.land?.wild?.gorge&&inGorge(run.px,run.py))return
 return coreSprite(g,id,...args)
}
const baseFeatures=firstMapFeatures,baseMap=mapBuild
const stems={l:'landmarks',b:'camps',c:'cast',t:'trail'},sheets={},cells=new Map()
// Directory-aware discovery avoids missing-resource warnings on first visit.
// Static hosts without listings can also serve the optional images directly.
let loading,attacks,enemies
function ensureArt(){return loading??=loadArt()}
async function loadArt(){
 let listing=''
 try{
  const dir=await fetch('art/',{cache:'no-store'})
  if(dir.ok){const html=await dir.text();if(html.includes('Directory listing')&&/href=["'][^"']+\.(webp|png)["']/i.test(html))listing=html}
 }catch{}
 const depths=loadCavern(listing).catch(()=>{})
 await Promise.all(Object.entries({...stems,a:"attacks",e:"enemies",f:"floor",g:"groves"}).map(async ([k,s])=>{
  const name='bamboo-gorge-'+s+'.webp',url='art/'+name
  if(listing&&!listing.includes(name))return
  try{
   if(!navigator.onLine&&(!window.caches||!await caches.match(url)))return
   const img=SeaMemory.image()
   img.src=url
   await img.decode()
   if(k==='a'){if(img.naturalWidth===948&&img.naturalHeight===1660)attacks=img;return}
   if(k==='e'){if(img.naturalWidth===1120&&img.naturalHeight===224)enemies=img;return}
   if(k==='g'){
    if(img.naturalWidth===1536&&img.naturalHeight===1024)groveArt=prepareGroves(img)
    return
   }
   if(k==='f'){
    if(img.naturalWidth>=1254&&img.naturalHeight>=1254)prepareFloor(img)
   }else{
    if(img.naturalWidth!==900||img.naturalHeight!==900)return
    sheets[k]=img
   }
   if(run?.land?.wild?.gorge)repaintGround(run.land,inGorge)
  }catch{}
 }))
 bakeRing()
 await depths
}
// Level 1 bamboo. Cut each silhouette once. Axes follow the rooted stems,
// not the centre of a leaning canopy. Blend the tips of the roots into moss.
let groveArt
const culms=[
 // left, top, right, bottom, root X, root Y, relative height
 [6,9,448,490,294,473,1.12],[537,12,1005,487,669,468,1.05],
 [1010,2,1530,494,1254,472,1.17],[8,516,454,1009,219,992,.77],
 [505,514,978,1018,716,998,1.01],[1045,512,1535,1008,1156,983,1.08]
]
function prepareGroves(img){
 return culms.map(([x,y,x1,y1,ax,ay,scale])=>{
  const tile=off(320,320),g=tile.getContext('2d')
  const factor=320/512,w=(x1-x)*factor,h=(y1-y)*factor
  g.imageSmoothingQuality='high'
  g.drawImage(img,x,y,x1-x,y1-y,0,0,w,h)
  // Remove the faint translucent matte between individual leaf sprays.
  const pixels=g.getImageData(0,0,320,320),d=pixels.data
  for(let i=3;i<d.length;i+=4)d[i]=Math.max(0,(d[i]-13)*1.11)
  g.putImageData(pixels,0,0)
  const foot=(ay-y)*factor
  const fade=g.createLinearGradient(0,foot-17,0,foot+5)
  fade.addColorStop(0,'#fff');fade.addColorStop(.59,'#ffffffcf');fade.addColorStop(1,'transparent')
  g.globalCompositeOperation='destination-in'
  g.fillStyle=fade;g.fillRect(0,0,320,320)
  return {tile,axis:(ax-x)*factor,foot,scale}
 })
}
function groveSprite(g,n,x,y,h,flip){
 if(n>=6){
  const k=['t0','t1','l3'][n-6]
  if(sheets[k[0]]){
   g.save()
   if(g===c&&Math.abs(x-200)<h*.44&&y>gameHUD.center()&&y<gameHUD.center()+h)g.globalAlpha*=.45
   piece(g,k,x,y,h,flip)
   g.restore()
   return
  }
  n-=6
 }
 const a=groveArt[n],scale=h*a.scale/a.foot
 g.save();g.translate(x,y)
 // Morning light falls from the upper left. Keep the shadow on the soil
 // when reflecting the leaves and soften the canopy as Wukong passes.
 MountainRender.shadow(g,h*.09,2,h*.93,h*.9)
 MountainRender.shadow(g,0,2,h*.52,h*.55)
 if(g===c&&Math.abs(x-200)<h*.42&&y>gameHUD.center()&&y<gameHUD.center()+h*1.16)g.globalAlpha*=.45
 g.scale(flip?-scale:scale,scale)
 // Young growth shelters at the feet of leaner stands.
 if(n===1||n===5||n===4){
  const b=groveArt[n===4?3:n===5?4:0]
  g.save()
  g.translate(n===4?45:-31,6)
  g.scale(n===4?.36:n===5?.5:.65,n===4?.36:n===5?.5:.65)
  g.drawImage(b.tile,-b.axis,-b.foot)
  g.restore()
 }
 g.drawImage(a.tile,-a.axis,-a.foot)
 g.restore()
}
// Only Level 1 maps with the mountain layout install this display pass.
// The sorted array is new per query. Its entries belong to the layout cache,
// so never edit a source prop (the fort and collision systems also use it).
const bambooKinds=new Set(['bg_l3','env_bamboogrove','bamboo','fort-bamboo'])
const shrineRows=[[2,0,3,1,4],[0,4,1,3,5]]
function bambooVariant(o){
 const dx=o.x-spring.x,dy=o.y-spring.y
 // Keep the approved B5 appearance and stable choices across tile evictions.
 let n=Math.abs(Math.imul(Math.round(dx),73856093)^Math.imul(Math.round(dy),19349663))%6
 let flip=o.flip
 if(o.kind==='bg_l3'){
  const site=sites[o.groveSite],left=o.x<site.x,y=o.y-site.y
  const row=y< -132?0:y< -60?1:y<40?2:y<145?3:4
  // Frame each clearing with different ages. Keep windblown tips away
  // from the gate at narrow entrances and retain the shrine composition.
  n=(shrineRows[left?0:1][row]+site.i-spring.i+6)%6
  flip=n===0?left:!left
  if((site===gate||site.i===8)&&(n===1||n===5))flip=left
  // Dense sheltered backs, slim riverside culms and low sunlit saplings.
  if(row===1||row===3||site.i===8){
   n=site===hamlet||site===gate?6:row===3?7:8
   if(site===spring&&row===1&&!left)n=4
   if(site.i===8&&!left)n=6
  }
  if(n===7)flip=left
 }
 // Route only the display copy through the foliage renderer. FortArt keeps
 // the original piece, angle, footprint and breakable spike neighbours.
 // Drop the look settled before the paintings loaded, or the old pale bamboo stays for good.
 return {...o,kind:'bg_grove'+n,look:undefined,flip,fort:false}
}
function mountainBamboo(m){
 const tall=m.tall,variants=new WeakMap()
 m.tall=(x0,y0,x1,y1)=>{
  const list=tall(x0,y0,x1,y1)
  if(!groveArt)return list
  for(let i=0;i<list.length;i++){
   const o=list[i]
   if(!bambooKinds.has(o.kind))continue
   let v=variants.get(o)
   if(!v){
    v=bambooVariant(o)
    variants.set(o,v)
   }
   list[i]=v
  }
  return list
 }
}

function cutImage(img,n){
 const key=img.src+'#'+n
 if(!cells.has(key)){
  const cut=off(300,300)
  const cx=cut.getContext('2d')
  cx.drawImage(img,n%3*300,Math.floor(n/3)*300,300,300,0,0,300,300)
  // Align the visible foot, ignoring transparent gutters in replacement sheets.
  const bytes=cx.getImageData(0,0,300,300).data
  let x0=300,x1=-1,y1=0
  for(let y=0;y<300;y++)for(let x=0;x<300;x++){
   if(bytes[4*(300*y+x)+3]<110)continue
   x0=Math.min(x0,x);x1=Math.max(x1,x);y1=y
  }
  cut.axis=x1<0?150:(x0+x1+1)/2
  cut.sole=y1+1
  cells.set(key,cut)
 }
 return cells.get(key)
}
function oval(g,x,y,a,b,color,line,w=1){
 g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=color;g.fill()
 if(line){g.lineWidth=w;g.strokeStyle=line;g.stroke()}
}
function path(g,d,fill,line,w=1){
 const p=new Path2D(d)
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(line){g.lineWidth=w;g.strokeStyle=line;g.stroke(p)}
}
function stroke(g,x,y,X,Y,color,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
const washes=new Map()
for(const color of ['#2a4c39ad', '#30261c55', '#30261c75', '#32261a5a', '#405f2caa', '#453e2413', '#4b442a66', '#51452f66', '#70835246', '#73603322', '#a1ec4db3', '#a89e68ad', '#c5ad7add', '#e0c98e6b', '#e9c78fbd', '#efffff72', '#f3fffd20', '#fc372ab5', '#fcdfab42', '#fce4a820', '#ffa13566', '#ffab5c59', '#ffb33d55', '#fffce78a']){
 const stamp=off(96,96),g=stamp.getContext('2d')
 const v=g.createRadialGradient(48,48,0,48,48,48)
 v.addColorStop(0,color);v.addColorStop(.55,color);v.addColorStop(1,'transparent')
 g.fillStyle=v;g.fillRect(0,0,96,96);washes.set(color,stamp)
}
function fade(g,x,y,rx,ry,color){
 g.drawImage(washes.get(color),x-rx,y-ry,rx*2,ry*2)
}
function fort(g,k,x,y,h,w){
 const a=FortArt.cutout(k)
 if(!a?.img.complete||!a.img.naturalWidth)return
 w=w||h*a.w/a.h
 g.drawImage(MountainRender.cutout(a.img,k,a.x,a.y,a.w,a.h),x-w/2,y-h,w,h)
}
function roof(g,x,y,w){
 g.save();g.translate(x,y);g.scale(w/130,w/130)
 const ink='#312c1d'
 path(g,'M-64 -8 Q-48 -4 -35 -32 Q0 -28 35 -32 Q48 -4 64 -8 L49 3 Q0 13 -49 3Z','#573a25',ink,2)
 const v=g.createLinearGradient(0,-32,0,1)
 v.addColorStop(0,'#1d4537');v.addColorStop(.68,'#508263');v.addColorStop(1,'#16372c')
 path(g,'M-65 -12 Q-43 -9 -37 -34 Q0 -29 37 -34 Q43 -9 65 -12 Q59 -1 0 1 Q-59 -1 -65 -12Z',v,ink,2)
 for(let i=-8;i<=8;i++){
  const r=i/8
  stroke(g,35*r,-31-2*r*r,56*r,-7*r*r,'#143f32',3.4)
  stroke(g,35*r+1,-31-2*r*r,56*r+1,-7*r*r,'#b1c587',1)
  oval(g,56*r,-7*r*r,2,2,'#d3aa59',ink,.65)
 }
 path(g,'M-45 -41 Q-43 -28 0 -30 Q43 -28 45 -41',null,ink,5)
 path(g,'M-45 -42 Q-43 -29 0 -31 Q43 -29 45 -42',null,'#e8bd69',2)
 for(let i=-2;i<=2;i++)stroke(g,i*19,3,i*19,8-Math.abs(i),'#482917',6)
 g.restore()
}
function beam(g,x,y,X,Y,w){
 stroke(g,x,y,X,Y,'#30221b',w+2);stroke(g,x,y,X,Y,'#84542d',w)
 stroke(g,x-w*.22,y-1,X-w*.22,Y-1,'#c69351',w*.2)
}
function gateArt(g,war){
 const ink='#33271d'
 for(const side of [-1,1]){
  const x=side*43
  beam(g,x,-85,x,-7,10)
  beam(g,x,-46,x-side*19,-74,4)
  for(const y of [-10,-55,-64]){
   stroke(g,x-6,y,x+6,y,ink,6);stroke(g,x-6,y-1,x+6,y-1,war?'#919687':'#e1b664',2)
  }
  oval(g,x,-5,10,4,'#56594b',ink)
  if(war)fort(g,'brazier',side*58,-1,39)
  else{
   path(g,'M'+x+' -68 q'+side*21+' 24 '+side*10+' 53 l-4 -7 -6 3 q11 -25 -3 -48Z','#1a8867','#143e28')
   stroke(g,side*29,-68,side*29,-45,ink,1)
   oval(g,side*29,-46,4,5,'#f3c65f',ink)
   for(let j=-1;j<=1;j++)stroke(g,side*29+j*2,-42,side*29+j*2,-31+j*2,'#eed89b',1.6)
  }
 }
 beam(g,-55,-69,55,-69,6);beam(g,-55,-78,55,-78,7)
 if(!war)roof(g,0,-82,130)
 else for(let j=-5;j<=5;j++)path(g,'M'+j*9+' -83 l4 -16 4 16Z','#ae8046',ink)
 path(g,'M-17 -81H17V-63H-17Z',war?'#612720':'#104738','#dcb469',2)
 path(g,'M-7 -76 Q0 -67 7 -76 M0 -78V-66',null,'#f8dc92',1.8)
}
function cave(g,war){
 const rock=war?'#464440':'#49634e'
 for(const s of [-1,1])baseSprite(g,'env_cliffedge',s*31,-6,81,s<0)
 path(g,'M-53 -7 Q-51 -30 -44 -48 L-36 -72 -7 -99 28 -86 45 -56 54 -9 Q0 -25 -53 -7',rock,'#2a372f',2)
 for(let i=0;i<11;i++){
  let a=Math.PI*i/10
  oval(g,48*Math.cos(a),-22-68*Math.sin(a),11,13,i%2?'#797d63':'#656b5a','#404839')
  oval(g,47*Math.cos(a),-31-68*Math.sin(a),10,4,war?'#968268':'#869048')
 }
 path(g,'M-37 -12 Q-34 -58 -12 -73 L5 -80 27 -56 37 -11Z','#132420','#393d2b',4)
 if(war)for(let s of [-1,1]){
  path(g,'M'+s*33+' -57 q'+(-s*2)+' 25 '+(-s*13)+' 39 l0 -42Z','#e8dab6','#695032')
  fort(g,'brazier',s*44,-7,34)
 }else{
  baseSprite(g,'shrine',0,-12,54)
  for(let s of [-1,1])for(let i=0;i<4;i++){
   const x=s*(27+i*6)
   stroke(g,x,-83+i*4,x-3,-52+i*9,i%2?'#409274':'#75853b',3)
  }
 }
 for(let i=0;i<3;i++)stroke(g,-24-i*4,-14+i*5,24+i*4,-14+i*5,'#ada088',4)
}
function figure(g,mei){
 const ink='#412b23',coat=mei?'#8e4936':'#266459'
 oval(g,0,-5,15,4,'#20291e77')
 for(let s of [-1,1])oval(g,7*s,-6,5,3,'#412b23')
 path(g,'M-12 -30L-19 -12 -11 -14 -14 -7 Q0 -3 14 -7 L11 -17 17 -12 13 -30 0 -36Z',coat,ink,1.6)
 path(g,'M-8 -31L4 -16 M10 -30L-5 -16 M-11 -16H11',null,'#e8bb71',2.7)
 oval(g,0,-43,15,14,'#392c25',ink)
 oval(g,0,-40,12,11,'#f1bb80',ink)
 for(let s of [-1,1]){oval(g,s*5,-41,1.6,2,ink);oval(g,s*8,-37,2.6,1.3,'#df865c')}
 if(mei){
  oval(g,6,-55,7,6,ink);oval(g,11,-52,3.5,3.5,'#eb8b76','#ffca89')
  path(g,'M-12 -39Q-7 -54 0 -48 Q7 -40 13 -43L9 -53 -9 -53Z',ink)
 }else{
  path(g,'M-17 -47Q0 -70 17 -47Z','#c59344',ink,1.8)
  path(g,'M-12 -39Q-4 -31 0 -37 Q4 -31 12 -39 Q10 -23 0 -19 Q-11 -24 -12 -39','#e1dbbb','#69543d')
  beam(g,-18,-38,-18,-2,3)
 }
}

// The fallback pieces use the owner's atlas and fine ink details at the same anchors.
function fallback(g,k){
 const art=(id,x,y,h)=>baseSprite(g,id,x,y,h)
 const piece=(id,x,y,h,w)=>fort(g,id,x,y,h,w)
 const wood=(x,y,X,Y,w=4)=>beam(g,x,y,X,Y,w)
 switch(k){
 case 'l0':
  for(let i=-2;i<=2;i++)wood(21*i,-39,21*i,-5,7)
  piece('hall',0,-14,93,115);roof(g,0,-76,136)
  for(let j=0;j<5;j++)wood(-13-j,-19+4*j,13+j,-19+4*j,3)
  break
 case 'l1':gateArt(g,false);break
 case 'l2':
  piece('lean',1,-6,75,108);piece('arms',-32,-2,44);art('table',20,-1,36)
  roof(g,0,-61,113);break
 case 'l3':art('env_bamboogrove',0,0,128);art('env_shoots',15,0,30);break
 case 'l4':piece('rope',29,-13,54,77);piece('pot',-14,0,69);oval(g,-14,-41,16,5,'#f2ab44a6');break
 case 'l5':
  for(let j=0;j<9;j++)oval(g,33*Math.sin(j*2),-15+13*Math.cos(j*2),14,11,'#858975','#484e38',1.5)
  oval(g,0,-21,35,12,'#619f89','#c7d3a1',2)
  wood(19,-22,19,-64,5);stroke(g,31,-61,-15,-45,'#395026',10);stroke(g,31,-63,-15,-47,'#adb462',4)
  stroke(g,-14,-44,-14,-21,'#b2f2d5',2);oval(g,-14,-21,9,3,'transparent','#cdf9ec')
  break
 case 'l6':cave(g,false);break
 case 'l7':art('log',0,0,43);art('env_lingzhi',-12,-9,32);art('env_ginseng',25,-9,38);break
 case 'l8':{
  for(let j=0;j<33;j++){
   const y=-130+j*4
   stroke(g,-23,y,23,y,'#573e29',4);stroke(g,-22,y,22,y,'#bd975a',3.1)
  }
  for(let s of [-1,1]){
   for(let j=0;j<6;j++)wood(22*s,-26*j,22*s,-26*j-10,3)
   wood(22*s,-8,22*s,-139,2)
  }
  break
 }
 case 'b0':piece('lean',0,-17,68,104);art('env_bamboogrove',-15,-31,65);piece('spikes',0,0,42);break
 case 'b1':
  wood(-15,-102,-15,0,4);wood(-27,-97,24,-97)
  path(g,'M-11 -94H21L19 -50 24 -38 6 -44 -10 -37Z','#195e4b','#252d21',2)
  path(g,'M-7 -87H16V-50H-7Z',null,'#e6c176',1.2)
  oval(g,5,-69,10,11,'#af3727','#f8d589',1.5)
  path(g,'M-2 -75L5 -63 12 -75 M5 -77V-58',null,'#efc577',2)
  break
 case 'b2':piece('logs',-18,-9,47);piece('timber',21,0,51);wood(17,-25,41,-62);path(g,'M33 -54 l-15 -13 -9 15 20 6Z','#787c71','#35342e',2);break
 case 'b3':piece('tower',0,0,125);roof(g,0,-94,99);break
 case 'b4':art('gong',0,0,104);break
 case 'b5':piece('fire',0,0,64);break
 case 'b6':piece('tent',-10,-15,83);art('env_bamboofence',22,0,42);break
 case 'b7':art('env_stonelantern',0,0,80);break
 case 'b8':gateArt(g,true);break
 case 'c0':case 'c1':figure(g,k==='c1');break
 case 'c2':art('env_mossboulder',0,0,50);art('civet',0,-20,40);break
 case 'c3':cave(g,true);break
 case 'c4':piece('Scout',0,0,75);break
 case 'c5':piece('Chieftain',0,0,94);break
 case 'c6':oval(g,0,-21,19,19,'#3d9077','#dab25e',3);wood(0,-36,0,-48,10);break
 case 'c7':stroke(g,-26,-6,24,-52,'#2d5743',10);stroke(g,-26,-6,24,-52,'#87c893',6);for(let j=0;j<4;j++)oval(g,-14+j*8,-17-j*7,2,2,'#3b371f');break
 case 'c8':art('env_ginseng',-9,-8,48);art('env_shoots',11,0,40);break
 default:piece(k,0,0,100)
 }
}
const heights={t0:115,t1:94,t2:41,t3:60,t4:60,t5:55,t6:82,t7:57,t8:60,l0:121,l1:129,l2:104,l3:129,l4:74,l5:72,l6:110,l7:54,l8:140,b0:99,b1:104,b2:71,b3:139,b4:105,b5:66,b6:101,b7:82,b8:103,c0:62,c1:64,c2:62,c3:110,c4:77,c5:95,c6:56,c7:60,c8:58}
function piece(g,k,x,y,h,flip){
 // The optional trail atlas replaces only Gorge dressing.
 if(k[0]==='t'&&k.length===2&&!sheets.t){
  const original=['env_bamboogrove','env_bamboogrove','env_shoots','env_bamboofence','env_stonelantern','signpost','rack','table','firewood'][+k[1]]
  return baseSprite(g,original,x,y,h,flip)
 }
 const img=sheets[k[0]],custom=img&&k.length===2&&Number.isInteger(+k[1])
 if(k==='t8'){
  g.save();g.translate(x,y-h*.09);g.rotate(flip?.28:-.28)
  MountainRender.shadow(g,0,0,h*.91,h*.62);g.restore()
 }else if(!['l1','l8','b8'].includes(k))MountainRender.shadow(g,x,y,h*.95,h)
 g.save();g.translate(x,y);if(flip)g.scale(-1,1)
 if(custom){
  const tile=cutImage(img,+k[1])
  g.drawImage(tile,-h*tile.axis/300,-h*tile.sole/300,h,h)
 }
 else{
  const s=h/(heights[k]||100)
  let stamp=cells.get(k)
  if(!stamp){
   stamp=off(376,300)
   const z=stamp.getContext('2d')
   z.setTransform(2,0,0,2,188,290);z.lineJoin=z.lineCap='round'
   fallback(z,k)
   if([envArt,grove,biomeArt,props2,...FortArt.images].every(i=>i.naturalWidth))cells.set(k,stamp)
  }
  g.scale(s,s);g.drawImage(stamp,-94,-145,188,150)
 }
 g.restore()
}
sprite=function(g,id,x,y,size,flip){
 if(typeof id==='string'&&id.startsWith('bg_')){
  if(g===c&&id==='bg_c3'&&caveBack)return
  if(id.startsWith('bg_grove'))return groveSprite(g,+id.slice(8),x,y,size,flip)
  const front=(id==='bg_b8'||id==='bg_l1')&&g===c&&Math.abs(x-200)<90&&y>gameHUD.center()-8&&y<gameHUD.center()+size*.86+30
  if(front){g.save();g.globalAlpha*=.28}
  piece(g,id.slice(3),x,y,size,flip)
  if(front)g.restore()
  return
 }
 return baseSprite.apply(this,arguments)
}
// Each row gives sprite, offset from survey marker, painted height and solid radius.
// Open axes and walk-through thresholds have no center blocker.
const plans=[
 // The river hamlet. Leave the incoming trail between the workshop and stall.
 [['l0',-118,-111,149,42],['l2',111,-54,125,36],['t8',-103,-6,66,14],['rope',-162,34,49,10],['t5',-131,85,53,8],['c0',79,10,62,10],['b7',-98,108,73],['b7',32,108,73,0,true]],
 // At the chimes the old through-trail crosses 54 units east of its guide pin.
 [['l1',54,-44,166],['t4',-37,9,54,9],['t4',142,6,54,9],['t3',-67,-55,74],['t3',175,-55,74],['t2',-113,-27,39],['t5',-42,104,58,7]],
 // Leave the original four training dummies and their interaction lane open.
 [['l5',7,-221,76,19],['t6',-169,-34,76,13],['t7',154,-31,75,14],['t3',-176,56,64],['t3',-214,40,61],['env_cliffedge',-198,149,69],['t3',180,-229,75],['t3',-184,-232,74],['t2',-161,86,32]],
 // Tea garden. Kettle beside Mei-Ling, civet and berries across the footpath.
 [['l4',-96,-59,131,29],['c1',-54,9,65,11],['c2',105,93,49,14],['l7',-127,97,81,15],['l7',117,-94,71,0,true],['env_ginseng',-98,52,48],['t2',158,84,41],['env_lingzhi',-83,114,40],['t3',-157,57,52],['t7',-158,-47,46]],
 // Paired lanterns mark the banks, leaving the entrance to the shrine visible.
 [['l6',-62,-70,183,48],['env_stele',158,-60,74,15],['env_cliffedge',108,-82,90],['t4',-96,50,60,10],['t4',175,69,55,9],['t3',-160,-40,61],['t2',-148,-1,36]],
 // Ambush in the shelters. Keep the southwest approach free.
 [['b0',-121,-48,120,32],['b0',125,-87,97,27,true],['b1',-160,34,104,8],['b5',110,81,63,15],['goods',-122,8,49,11],['env_barricade',155,0,57],['spikes',145,140,60],['t8',161,92,45]],
 // Bamboo cutting and bundling on the left. Stores under the awning on the right.
 [['b2',-116,-43,115,24],['b6',92,-76,138,42],['logs',-164,-97,46,16],['t8',-143,7,67,15],['b1',167,-56,100,10],['store',148,29,70,20],['goods',133,-38,51,12],['b5',103,109,72,13]],
 // Sentry over the stairs. A clear line from the alarm gong to the lookout.
 [['b3',-124,-41,174,32],['b4',99,-68,111,24],['b6',156,72,94,22],['env_barricade',-146,27,52],['b7',-86,114,80,10],['b7',89,116,80,10],['b1',172,-67,86],['spikes',-139,79,54]],
 // Keep the arena, south threshold and mouth of the cave clear.
 [['c3',0,-91,207,55],['b8',gateX,gateY+2,150],['b1',-168,-45,102],['b1',168,-45,100],['store',-160,151,65,18],['brazier',92,-88,48,10],['brazier',-92,-88,48,10]]
]
// The hamlet's dock runs straight on from the yard: middle, top edge, width, height.
const DOCK={x:-33,y:106,w:114,h:158}
function installSite(w,o){
 // Wukong can walk out along the planks.
 if(o===hamlet)w.dock={...pt(o,DOCK.x,DOCK.y+DOCK.h*.4),a:Math.PI/2,len:DOCK.h*.84,w:DOCK.w*.66}
 const at=(kind,x,y,size,rad=0,flip=false)=>{
  const key=heights[kind]||FortArt.cutout(kind)?'bg_'+kind:kind
  const prop={...pt(o,x,y),kind:key,size,walkable:true,gorge:true,flip}
  if(kind==='l3')prop.groveSite=o.i
  w.features.push(prop)
  if(rad)w.gorge.solids.push({...pt(o,x,y-size*.08),r:rad})
 }
 for(const row of plans[o.i])at(...row)
 for(const side of [-1,1]){
  if(o===gate||o.i===8)w.gorge.solids.push({...pt(o,o===gate?54+side*36:gateX+side*41,o===gate?-52:gateY-5),r:11})
  if(o.i===8){
   at('l3',side*220,-134,130,0,side<0)
  }else{
   if(o!==dojo&&o!==hamlet){
    at('l3',side*(177+Math.sin(o.i*3+side)*14),-168+side*15,129+side*14,0,side===1)
    at('l3',side*(175+side*8),202+side*26,94+o.i*4,0,side<0)
   }
   for(let j=0;j<3;j++){
    const x=side*(o.r*.87+Math.sin(j*5+o.i)*17),y=-100+j*102+side*17
    if(o===gate&&(j===2||side===1&&j===0)||o===dojo&&side>0||o===glade&&side>0&&j===1)continue
    // East of the hamlet the river bank and its path leave room for only two clumps, higher up.
    if(o===hamlet&&side>0&&j===2)continue
    if(o===hamlet&&side>0&&j===1)at('l3',x+38,y-52,119,0,false)
    else at('l3',x,y,98+(j*21+o.i*11)%52,0,side<0)
   }
  }
 }
}
function connect(a,b,bend){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
 // The BC4 spurs share the last stretch to the gate. Store the same points
 // for painting and for the guide in either direction.
 if(b===cavern){
  const approach=connect(a,{...pt(b,gateX,gateY+130),i:b.i,code:b.code},bend)
  const path=new Path2D(),pts=[]
  path.moveTo(a.x,a.y)
  for(let j=0;j<=30;j++){
   const p=approach.pts[Math.round(j*39/30)]
   pts.push(p);path.lineTo(p.x,p.y)
  }
  const last=pts[30],corner=approach.pts[40]
  path.quadraticCurveTo(corner.x,corner.y,corner.x,corner.y-50)
  for(const t of [.25,.5,.75]){
   pts.push({x:corner.x+(last.x-corner.x)*(1-t)**2,y:corner.y+(last.y-corner.y)*(1-t)**2-50*t*t})
  }
  for(let j=1;j<=7;j++){
   const p=pt(b,j<=3?gateX:gateX*(7-j)/4,j<=3?gateY+130-j*50:(gateY-20)*(7-j)/4)
   pts.push(p);path.lineTo(p.x,p.y)
  }
  return {to:'gorge-'+a.code+'-'+b.code,pts,path,a,b}
 }
 const mid=pt(a,dx/2-bend*dy/d,dy/2+bend*dx/d)
 const path=new Path2D(),pts=[]
 path.moveTo(a.x,a.y);path.quadraticCurveTo(mid.x,mid.y,b.x,b.y)
 for(let j=0;j<=40;j++){
  const t=j/40,u=1-t
  pts.push({x:u*u*a.x+2*u*t*mid.x+t*t*b.x,y:u*u*a.y+2*u*t*mid.y+t*t*b.y})
 }
 return {to:'gorge-'+a.code+'-'+b.code,pts,path,a,b}
}
firstMapFeatures=function(){
 const w=baseFeatures.apply(this,arguments)
 const paths=roads.map(([a,b,d])=>connect(sites[a],sites[b],d))
 w.gorge={paths,solids:[]}
 // Replace just the old hall and its courtyard accents. Retain the trail stop.
 w.features=w.features.filter(f=>dist(f,hamlet)>183)
 for(const o of [...sites,{...pool,r:110}]){
  for(const list of [w.reserved,w.clearings,w.keep])list.push({x:o.x,y:o.y,r:o.r})
 }
 for(const o of sites)installSite(w,o)
 w.spurs.push(...paths.map(p=>({...p,pts:p.pts.filter((_,i)=>i%4===0)})))
 // The gate is north of the existing span. Join its walkable deck to the gate.
 const b=w.westBridge
 const ramp=connect(gate,pt(b,0,-76),-12)
 w.gorge.ramp=ramp
 w.reserved.push({...pt(b,0,-98),r:109})
 for(const [j,p] of ramp.pts.entries())if(j%4===0)w.keep.push({...p,r:61})
 return w
}

// All stonework and garden floors are static. Only steam, light and ripples animate.
function paving(g,x,y,w,n){
 fade(g,x,y+n*3,w+31,n*5+10,'#51452f66')
 for(const side of [-1,1]){
  const bx=x+side*(w+n*1.3+17)
  baseSprite(g,'env_mossboulder',bx,y+n*4,28+n*.88,side===1)
  baseSprite(g,'env_waterfern',bx-4,y+n*5,15+n*.62,side===-1)
 }
 for(let j=0;j<n;j++){
  const v=y+7*j,h=w+j*1.5,l=x-h+Math.sin(j*3)*3,r=x+h+Math.cos(j*2)*3
  path(g,`M${l} ${v-3}l${r-l} -1l2 5l-3 5L${l+1} ${v+6}l-2 -3Z`,'#837859','#544d3f')
  path(g,`M${l} ${v-3}L${r} ${v-4}l2 5Q${x-3} ${v+3} ${l-1} ${v+2}Z`,['#cec4a4','#adae90','#bcba9d'][j%3],'#675f4e',.8)
  stroke(g,l+2,v+1,r-2,v,'#fff3ca',.9)
  const a=x+Math.sin(5*j)*w*.65
  stroke(g,a,v-3,a-2,v+3,'#786f56',1)
 }
}
function waterGarden(g){
 g.translate(54,12)
 fade(g,0,0,150,100,'#2a4c39ad')
 const shore=new Path2D('M-104 -8Q-104 -32 -71 -38Q-53 -65 -33 -57Q-6 -75 24 -59Q57 -61 68 -40Q105 -35 100 -12Q122 15 82 30Q67 60 39 51Q21 74 -7 60Q-48 70 -54 53Q-83 57 -80 33Q-116 25 -104 -8Z')
 const blue=g.createRadialGradient(-20,-20,6,0,0,102)
 blue.addColorStop(0,'#216064');blue.addColorStop(.54,'#469b91');blue.addColorStop(.88,'#79c5a9');blue.addColorStop(1,'#b8d1aa')
 g.lineWidth=7;g.strokeStyle='#7a8b63';g.stroke(shore);g.fillStyle=blue;g.fill(shore)
 g.save();g.clip(shore)
 for(let j=0;j<85;j++){
  const a=j*2.43,d=.76+.22*Math.sin(j*23),x=Math.sin(a)*107*d,y=Math.cos(a)*65*d
  oval(g,x,y,4+j%6,2+j%4,j%3?'#d8d8a84d':'#395d5359','#c5edc234')
  stroke(g,x*.8,y*.8,x*.8+3+j%9,y*.8-.6,'#d6fff546',1)
 }
 g.lineWidth=3;g.strokeStyle='#ddfce3bb';g.stroke(shore);g.restore()
 for(const [x,y,h,k] of [[-91,-16,38],[-57,-34,31],[14,-41,63],[48,-37,46],[88,-21,29],[106,18,35],[74,48,24],[27,69,20],[-28,67,19],[-69,52,30],[-100,25,43],[-40,-46,35]]){
  baseSprite(g,h%2?'env_mossboulder':'env_graniterock',x,y,h,x>0)
  if(h%3===1)baseSprite(g,'env_reeds',x-9,y+3,h*.94,x<0)
 }
 baseSprite(g,'env_cliffedge',-19,-39,68)
 for(let i=0;i<10;i++){
  const x=-36+i*2.3,d=i%3
  path(g,`M${x} -75 q7 -2 6 13 Q${x+4} -42 ${x-2} -22 l6 0 Q${x+7} -42 ${x+9} -65 q-1 -11 -9 -10`,['#baf6f2db','#ecfffbd9','#6ab9b8ba'][d])
 }
 for(let j=0;j<25;j++)oval(g,-26+19*Math.sin(j*2.4),-22+Math.sin(j*7)*4,4+j%4,2+j%4,'#ecfffda8')
 for(const [cx,cy,n] of [[-60,14,3],[40,19,5],[60,-18,3]]){
  for(let j=0;j<n;j++){
   const x=cx+Math.cos(j*2.4)*j*6,y=cy+Math.sin(j*2.4)*j*4
   oval(g,x,y+2,10,5,'#164d4d7a')
   oval(g,x,y,9+j%2,4+j%2,j%2?'#779e4a':'#568445','#cbda84')
   stroke(g,x,y,x+7,y-2,'#265347',.9)
  }
  for(let i=-2;i<=2;i++){
   g.save();g.translate(cx,cy);g.rotate(i*.54)
   oval(g,0,-5,2.3,5,cx===40?'#ffaeb6':'#fff1de','#cd937a',.6);g.restore()
  }
  oval(g,cx,cy-3,2,1.5,'#f9cb65')
 }
}
function seal(g,rx,ry){
 g.save();g.scale(1,ry/rx)
 const ink='#716b51',light='#f7e5b8',r=rx
 for(let j=0;j<24;j++){
  g.rotate(Math.PI/12)
  g.beginPath();g.arc(0,0,r,0,Math.PI/12);g.lineTo(0,0)
  g.fillStyle=['#c9ba94','#d7caaa','#cabe9c','#ded0ad'][j%4];g.fill()
  stroke(g,r*.73,0,r,0,ink,1)
 }
 for(const k of [1,.94,.73,.69,.22]){
  oval(g,0,1,r*k,r*k,'transparent',light,2)
  oval(g,0,0,r*k,r*k,'transparent',ink,1.5)
 }
 for(let j=0;j<8;j++){
  g.rotate(Math.PI/4)
  oval(g,0,-.43*r,r*.085,.2*r,'#83937266',ink,1.4)
  stroke(g,-r*.1,-r*.84,r*.1,-r*.84,ink,3)
 }
 g.restore()
}
// Soft packed earth for the hamlet yard and the mouths of its two paths, so nothing leaves a seam:
// centre x and y from the survey marker, half width, half height.
const YARD=[[0,-4,172,118],[135,38,100,56],[-34,-92,46,62]]
function yardPatch(g,color){
 for(const [x,y,rx,ry] of YARD){
  g.save();g.translate(hamlet.x+x,hamlet.y+y);g.scale(rx,ry)
  const v=g.createRadialGradient(0,0,0,0,0,1)
  v.addColorStop(0,color);v.addColorStop(.5,color);v.addColorStop(1,color.slice(0,7)+'00')
  g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore()
 }
}
function garden(g,o,line){
 g.save()
 const painted=window.PaintedGround?.ready()   // its yard is already there
 if(o===hamlet&&!painted){SunkWater.ashore(g,o,line);yardPatch(g,'#c3ac7ed0')}
 g.translate(o.x,o.y)
 if(!painted){
 fade(g,0,0,o.r,o.r*.84,'#70835246')
 if(o===hamlet||o===glade||o.i===5){
  // Dissolve the trail's round end into trampled earth at the meeting point.
  fade(g,0,-8,124,100,o===glade?'#a89e68ad':'#c5ad7add')
  for(let j=0;j<42;j++){
   const x=Math.cos(j*2.1)*((j*13)%103),y=Math.sin(j*4.3)*75
   fade(g,x,y,4+j%13,2+j%5,j%3?'#73603322':'#fcdfab42')
  }
 }
 fade(g,0,0,o.r*.76,o.r*.62,o.pay?'#e9c78fbd':'#e0c98e6b')
 for(let j=0;j<58;j++){
  const a=j*2.4+o.i,d=122+58*Math.sin(j*4+o.i),x=Math.sin(a)*d,y=Math.cos(a)*d
  if(o.i===8&&d<140)continue
  fade(g,x,y,28+j%9,10+j%6,j%3?'#453e2413':'#fce4a820')
  path(g,`M${x} ${y}q3 -3 9 ${j%6-3}q-6 2 -9 ${3-j%6}`,j%3?'#7374366e':'#fdef976e')
 }
 }
 for(const [id,x,y,h] of plans[o.i]){
  if(heights[id]&&id[0]!=='c'&&id!=='b8'&&id!=='l1'&&id!=='t8'){
   fade(g,x,y-1,h*.46,h*.11,'#32261a5a')
   if(h>=75)baseSprite(g,'env_waterfern',x+(x<0?-1:1)*h*.4,y+3,17+o.i,x>0)
  }
 }
 if(o===gate){
  // Continue the worn stone approach under the chime gate.
  for(const [x,y,w,a] of [[54,-84,13,-.08],[55,-72,15,.05],[53,-58,17,-.03],[51,-44,17,.03],[56,-29,14,-.1],[48,-11,13,.07],[53,8,10,-.14],[46,31,8,.18]]){
   g.save();g.translate(x,y);g.rotate(a);g.scale(w/16,.8+w/80)
   fade(g,1,3,21,8,'#4b442a66')
   path(g,'M-16 0L-11 -5L8 -5L16 -2L15 4L8 7L-11 6L-16 4Z','#746d54','#5c543eaa',.7)
   path(g,'M-16 0L-11 -5L8 -5L16 -2L14 2L9 4L-10 4L-15 2Z',x%2?'#b9ae90':'#ada48b')
   stroke(g,-10,-4,7,-4,'#efe5c184',1)
   g.restore()
  }
 }else if(o===hamlet){
  g.restore();g.save();g.translate(o.x,o.y)
  SunkWater.dock(g,DOCK.x,DOCK.y,DOCK.w,DOCK.h)
 }else if(o===dojo){seal(g,64,42)}
 else if(o===glade){
  for(const [x,y] of [[-133,34],[130,93],[-113,109],[117,-94]]){
   for(let j=0;j<5;j++)baseSprite(g,j%2?'env_waterfern':'env_mossboulder',x-42+j*20,y+7+Math.sin(j*1.4)*8,12+(j*5)%9,j%2)
   fade(g,x,y-10,63,24,'#405f2caa')
  }

 }else if(o===spring){
  waterGarden(g)
 }else if(o.i===5){
  for(const x of [-135,80]){
   stroke(g,x,81,x+53,86,'#71502e',2)
   for(let k=1;k<4;k++)oval(g,x+13*k,86+k,3,4,'#e1b450','#603a1f')
  }
 }else if(o.i===7)paving(g,0,77,28,13)
 else if(o===cavern){
  // Worn verge at the foot of the wall leaves the arena edge legible.
  for(let j=0;j<68;j++){
   const a=j*2*Math.PI/68,x=(radius-13)*Math.cos(a),y=ringY+(radius-13)*Math.sin(a)
   if(y>gateY-42&&Math.abs(x-gateX)<47)continue
   fade(g,x,y,37,30,'#405f2caa')
   if(j%3)baseSprite(g,j%4?'env_waterfern':'env_mossboulder',x,y,18+(j*11)%15,!!(j%2))
  }
  paving(g,0,-119,51,6);seal(g,152,98)
 }
 g.restore()
}
// Mix small leaf beds below the mountain's terraces, water, props and light.
// Their centres and orientations depend on world position, never tile order.
const originalGround=paintGround,originalTrail=paintTrail
const floorBounds=[0,.34*edge,.5*edge,.65*edge]
let moss=null
function prepareFloor(img){
 const beds=[]
 // Overlapping samples with different amounts of exposed soil.
 for(const [x,y,w] of [[0,0,690],[505,0,729],[25,548,690],[507,540,700],
                         [118,166,821],[356,321,848],[36,343,801],[370,78,787]]){
  const bed=off(384,384),g=bed.getContext('2d')
  g.drawImage(img,x,y,w,w,0,0,384,384)
  const fade=g.createRadialGradient(192,192,110,192,192,191)
  fade.addColorStop(0,'#fff');fade.addColorStop(.38,'#ffffffcc')
  fade.addColorStop(.77,'#ffffff38');fade.addColorStop(1,'transparent')
  g.globalCompositeOperation='destination-in'
  g.fillStyle=fade;g.fillRect(0,0,384,384)
  beds.push(bed)
 }
 moss={beds,layer:off(512,512),rim:off(512,512)}
}
function blendFloor(X,Y,noise){
 const [left,top,right,bottom]=floorBounds
 if(!moss||X+512<=left||Y+512<=top||X>=right||Y>=bottom)return
 const g=moss.layer.getContext('2d')
 g.clearRect(0,0,512,512)
 const step=179
 for(let j=Math.floor((Y-250)/step);j<=Math.ceil((Y+762)/step);j++){
  for(let i=Math.floor((X-340)/step);i<=Math.ceil((X+762)/step);i++){
   const x=i*step+(j&1)*89+Math.round(noise(i,j,1710)*42)-X
   const y=j*step+Math.round(noise(i,j,1711)*42)-Y
   if(x< -219||y< -219||x>731||y>731)continue
   const bed=moss.beds[Math.floor(noise(i,j,1712)*8)]
   const scale=.95+noise(i,j,1713)*.18
   g.save();g.translate(x,y);g.rotate((noise(i,j,1714)-.5)*1.55)
   g.scale(noise(i,j,1715)<.5?-scale:scale,scale)
   g.drawImage(bed,-192,-192);g.restore()
  }
 }
 // Feather into the neighbouring ground over several hundred world units.
 g.save();g.globalCompositeOperation='destination-in'
 if(!MountainBorders.mask(g,'gorge',X,Y)){g.restore();return}   // up to the cliff, and a wandering edge towards the river basin
 for(const [x,y,dx,dy] of [[0,bottom-Y,0,-560]]){
  if(dx>0&&x+dx<0||dx<0&&x+dx>512||dy>0&&y+dy<0||dy<0&&y+dy>512)continue
  const a=g.createLinearGradient(x,y,x+dx,y+dy)
  a.addColorStop(0,'transparent');a.addColorStop(.24,'#ffffff1f')
  a.addColorStop(.76,'#ffffffde');a.addColorStop(1,'#fff')
  g.fillStyle=a;g.fillRect(0,0,512,512)
 }
 g.restore()
 return moss.layer
}
paintGround=function(g,X,Y,noise){
 originalGround.apply(this,arguments)
 const floor=blendFloor(X,Y,noise)
 if(!floor)return
 g.save();g.globalAlpha=.96;g.drawImage(floor,X,Y);g.restore()
 // Both hooks run synchronously during the same 512-unit tile bake.
 moss.target=g
}
paintTrail=function*(g,X,Y,path,pen,noise,biomeOf,blend,spurs,routes,wild){
 yield* originalTrail.apply(this,arguments)
 yield
 if(moss?.target!==g||!wild?.gorge)return
 moss.target=null
 const r=moss.rim.getContext('2d')
 r.save();r.clearRect(0,0,512,512);r.translate(-X,-Y)
 r.lineJoin=r.lineCap='round'
 // Let moss reclaim the lip of each packed-earth yard before opening
 // the paths through it. The centre remains bare for drills and dialogue.
 for(const site of [wild.yard,...wild.courts]){
  if(Math.abs(site.x-X-256)>560||Math.abs(site.y-Y-256)>500)continue
  r.save();r.translate(site.x,site.y)
  if(site===wild.yard)r.scale(274,198)
  else r.scale(228,167)
  const ring=r.createRadialGradient(0,0,.60,0,0,1)
  ring.addColorStop(0,'transparent');ring.addColorStop(.43,'#ffffff44')
  ring.addColorStop(.78,'#fffffff0');ring.addColorStop(.89,'#fff');ring.addColorStop(1,'transparent')
  r.fillStyle=ring;r.fillRect(-1,-1,2,2);r.restore()
 }
 const branches=new Path2D()
 for(const spur of spurs)branches.addPath(spur.path)
 // Narrow moss lips dissolve both straight margins. Cut all travelled
 // centres out last so junctions stay clear even where several spurs meet.
 const passes=[[path,76],[branches,48],[wild.river,SunkWater.RIVER.half*2+8]]
 for(const [line,width] of passes){
  r.lineWidth=width+9;r.strokeStyle='#fff';r.stroke(line)
 }
 r.globalCompositeOperation='destination-out'
 for(const [line,width] of passes){
  for(const [inset,opacity] of [[0,.25],[4,.35],[9,.46],[15,.64],[20,1]]){
   r.lineWidth=width-inset;r.globalAlpha=opacity;r.stroke(line)
  }
 }
 // No moss lip inside the hamlet yard: its paths run straight into the open earth.
 r.globalAlpha=1;yardPatch(r,'#ffffff')
 // Nor inside the other yards, where the round end of a road would show as a ring.
 for(const site of [wild.yard,...wild.courts]){
  if(Math.abs(site.x-X-256)>560||Math.abs(site.y-Y-256)>500)continue
  r.save();r.translate(site.x,site.y);r.scale(...(site===wild.yard?[178,128]:[148,108]))
  const open=r.createRadialGradient(0,0,.8,0,0,1);open.addColorStop(0,'#fff');open.addColorStop(1,'transparent')
  r.fillStyle=open;r.fillRect(-1,-1,2,2);r.restore()
 }
 r.globalCompositeOperation='source-in'
 r.drawImage(moss.layer,X,Y);r.restore()
 g.save();g.globalAlpha=.87;g.drawImage(moss.rim,X,Y);g.restore()
}

mapBuild=function(){
 const m=baseMap.apply(this,arguments),w=m.wild,z=w?.gorge
 if(!z)return m
 ensureArt()
 mountainBamboo(m)
 // No bamboo standing in a road.
 for(let i=w.features.length;i--;){const o=w.features[i];if(o.kind==='bg_l3'&&w.bankRoutes.some(r=>r.pts.some((q,k)=>{const p=r.pts[k-1];if(!p||Math.min(p.x,q.x)>o.x+70||Math.max(p.x,q.x)<o.x-70||Math.min(p.y,q.y)>o.y+70||Math.max(p.y,q.y)<o.y-70)return false;const x=q.x-p.x,y=q.y-p.y,t=Math.max(0,Math.min(1,((o.x-p.x)*x+(o.y-p.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x+x*t-o.x,p.y+y*t-o.y)<(r.spur?42:54)})))w.features.splice(i,1)}
 const paintTile=m.paintTile,solid=m.solid
 z.yards=sites.flatMap(o=>o===hamlet?YARD.map(([x,y,rx,ry])=>({x:o.x+x,y:o.y+y,rx:rx*.86,ry:ry*.86})):[{x:o.x,y:o.y,rx:o.r*(o.pay?.7:.6),ry:o.r*(o.pay?.56:.46)}])
 m.solid=(x,y)=>solid(x,y)||inGorge(x,y)&&(
  ringBlocks(x-cavern.x,y-cavern.y)||
  ((x-pool.x)/111)**2+((y-pool.y)/69)**2<1||
  z.solids.some(p=>Math.abs(x-p.x)<p.r+7&&Math.hypot(x-p.x,y-p.y)<p.r+7))
 m.paintTile=function*(X,Y){
  const tile=yield* paintTile(X,Y)
  if(!inGorge(X+256,Y+256))return tile
  yield tile
  const g=tile.getContext('2d')
  const K=tile.width/512;g.save();g.setTransform(K,0,0,K,-X*K,-Y*K)
  g.lineCap='round'
  const near=(p,d)=>p.x>X-d&&p.y>Y-d&&p.x<X+512+d&&p.y<Y+512+d
  for(const road of [...z.paths,z.ramp]){
   if(!road.pts.some(p=>near(p,140)))continue
   if(road===z.ramp&&window.PaintedGround?.ready())continue
   // The original north-south trail already spans the approach.
   if(moss&&road===z.ramp)continue
   if(!window.PaintedGround?.ready()){g.strokeStyle=road===z.ramp?'#b7a3689a':'#84964c26';g.lineWidth=48;g.stroke(road.path)}
   if(moss)for(let j=2;j<40;j+=3+(road.a.i+j)%5){
    const p=road.pts[j],q=road.pts[j+1]
    if(!near(p,52)||sites.some(o=>dist(o,p)<140))continue
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x))
    const seed=j*41+road.a.i*233+road.b.i
    g.translate(0,Math.sin(seed)<0?18:-19)
    for(let k=0;k<2+(seed%4);k++){
     const a=seed+17*k
     g.save();g.translate(14*Math.cos(a),7*Math.sin(a*8))
     g.rotate(a);g.scale(.76+.29*Math.sin(a*3),.92)
     path(g,'M-8 1Q-1 -3 8 0Q2 4 -8 1',k%2?'#b89451ce':'#d8ac60cb','#65482591',.7)
     stroke(g,-6,1,5,0,'#ffe1a880',.65)
     g.restore()
    }
    g.restore()
   }
   if(!window.PaintedGround?.ready())for(const [j,p] of road.pts.entries())if(j%3&&near(p,25)&&!sites.some(o=>dist(o,p)<155)){
    const dx=10*Math.cos(j*9+road.a.i),dy=5*Math.sin(j*4)
    oval(g,p.x+dx,p.y+dy,6+j%4,3+j%3,'#b4b194b3','#6b6b5866')
   }
  }
  for(const o of sites)if(near(o,o.r))garden(g,o,w.riverLine)
  const b=w.westBridge
  if(near(b,220)){
   g.translate(b.x,b.y);g.rotate(b.a-Math.PI/2)
   // The bridge itself is painted by SunkWater; these dress its ends.
   SunkWater.piece(g,0,0,0,Math.PI/2,b.len,b.w+6)
   if(sheets.l)for(const side of [-1,1]){
    baseSprite(g,'env_mossboulder',side*67,-108+side*7,37,side>0)
    baseSprite(g,'env_reeds',side*73,-92+side*7,34,side<0)
    baseSprite(g,'env_waterfern',side*69,125,29,side>0)
   }
  }
  g.restore();return tile
 }
 return m
}
// The mountain's own terrain, which paints the next tiles ahead of time, then the cavern on top.
const baseTerrain=terrain
terrain=function(m,x,y,h){
 baseTerrain.apply(this,arguments)
 if(!m.wild?.gorge||!inGorge(x+200,y+h/2))return
 cavernGround(c,cavern.x-x,cavern.y-y-91,h)
}
const baseTravelHUD=travelHUD
travelHUD=function(r,m,n,h,cy,q){
 if(!walking(r))return baseTravelHUD.apply(this,arguments)
 const goal=r.gorgeWalk?.site||(facingGate(r)?gate:null)
 if(nearby(r))r.zoneUntil=0
 if(goal)q={point:goal,title:goal.action,label:goal.name,detail:r.gorgeWalk?'Following the gorge trail. Drag to take control.':'Walk north through the arch or tap Gorge to choose a trail.'}
 return baseTravelHUD(r,m,n,h,cy,q)
}
const baseStops=drawTrailStops
drawTrailStops=function(r,cy,h){
 baseStops.apply(this,arguments)
 if(!walking(r))return
 const t=r.fxTime||0
 if(r.fangEntry!=null&&dist(pos(r),cavern)>535)delete r.fangEntry
 c.save()
 for(let j=0;j<4;j++){
  const x=(j*339+t*13)%(gameHUD.width+450)-gameHUD.wing-220
  fade(c,x,h*(.18+j*.21)+24*Math.sin(t*.25+j),229,29,'#f3fffd20')
 }
 for(const o of sites){
  const x=o.x-r.px+200,y=o.y-r.py+cy
  if(x< -gameHUD.wing-270||x>670+gameHUD.wing||y< -230||y>h+320)continue
  c.save();c.translate(x,y)
  if(o===spring)for(let j=0;j<3;j++){
   const k=(t*.53+j/3)%1
   c.globalAlpha=1-k;oval(c,28,-10,8+k*63,3+k*28,'transparent','#c3fff4',1.8)
  }
  if(o===spring)for(let j=0;j<12;j++){
   const k=(t*.84+j/12)%1
   c.globalAlpha=1-k
   fade(c,28+Math.cos(j*8)*k*34,-10-k*22,8+k*8,5+k*6,'#efffff72')
   oval(c,28+Math.sin(j*3)*k*38,-12-14*Math.sin(k*Math.PI),1.4,1.8,'#ffffff')
  }
  if(o===glade)for(let j=0;j<6;j++){
   const k=(t*.42+j/6)%1
   c.globalAlpha=1-k;fade(c,-120+Math.sin(k*6+t)*8,-119-k*55,8+k*12,12,'#fffce78a')
  }
  c.globalAlpha=1
  for(const [id,a,b,size,,flip] of plans[o.i]){
   if(o===cavern&&id==='brazier'&&caveBack)continue
   if(['b7','brazier','b5','t4','env_stonelantern','lantern'].includes(id)){
    const v=b-size*(id==='b5'?.21:id==='b7'?.53:id==='t4'?.57:.72),d=20+4*Math.sin(t*7+a)
    fade(c,a+(id==='b7'?size*(flip?-.14:.14):0),v,d,d,'#ffb33d55')
   }else if(id==='env_ginseng'||id==='l7')fade(c,a,b-19,19,16,'#ffab5c59')
  }
  if(o.i===8)for(const a of [-11,83])fade(c,a,gateY-46,31,38,'#ffa13566')
  if(o.pay&&!completed(r,o)){
   const u=Math.sin(t*.8)*17
   const [a,b]=[[0,1],[3,2],[5,4],[6,-1]][o.i-5]
   if(o===cavern&&caveLip){
    // One approach per visit. The illustration uses the same clock as walking.
    if(r.fangEntry==null&&Math.abs(y-cy)<Math.min(285,cy-110)&&Math.abs(x-200)<gameHUD.width/2-30)r.fangEntry=t
    const f=r.fangEntry==null?0:Math.min(1,Math.max(0,(t-r.fangEntry-.65)/2.5))
    const v=reduceMotion.matches?1:f*f*(3-2*f)
    c.save();c.globalAlpha=.68+Math.min(1,v*2)*.26
    piece(c,'c5',-10-39*v+Math.sin(v*14)+u*v,-139+149*v+Math.abs(Math.sin(v*29))*2,84+v*3,false)
    c.restore()
   }else idle(c,a,-49+u,10,false)
   if(b<0)fort(c,'Shaman',55-u,22,58)
   else idle(c,b,55-u,22,true)
  }
  c.restore()
  const ly=y+[249,-191,253,249,297,-185,247,255,gateY+34][o.i]
  if((o!==cavern||ly<h-164*h/window.innerHeight)&&Math.abs(x-200)<gameHUD.width/2+30&&Math.abs(ly-cy)>66&&(Math.abs(ly-cy)>169||Math.abs(ly-cy)<100))placeLabel(x,ly,(o.pay&&completed(r,o)?'Secured':o.name),o.pay&&!completed(r,o)?'#ffae91':'#a1ffe1')
 }
 c.restore()
}
function pins(r,x,y,size){
 c.save();c.font='bold 8px system-ui';c.textAlign='center'
 for(const o of sites){
  const a=x+o.x/edge*size,dx=(o.x-r.px)/edge*size,dy=(o.y-r.py)/edge*size
  const offset=Math.abs(dx)<17&&Math.abs(dy)<14?(dy<0?-15:15):0
  const b=y+o.y/edge*size+offset
  c.fillStyle=!o.pay?'#14695b':completed(r,o)?'#8fe4be':'#a43331'
  c.beginPath();c.roundRect(a-9,b-6,18,12,4);c.fill()
  c.fillStyle=completed(r,o)?'#16372c':'#fff8d6';c.fillText(o.code,a,b+3)
 }
 c.restore()
}
const atlasBase=drawAtlas
drawAtlas=function(m,r){atlasBase.apply(this,arguments);if(onMap(r))pins(r,38,105,324)}
// Short names for the mountain map, in the order of the sites above.
const mapNames=['River Hamlet','Bridge Gate','Bamboo Dojo','Ginseng Glade','Cave Shrine','Ambush Hollow','Lumber Camp','Watch-Fort','Fang Cavern']
BirdMap.places.push(r=>onMap(r)?sites.map((o,i)=>({x:o.x,y:o.y,name:mapNames[i],camp:!!o.pay,done:completed(r,o)})):[])

const style=document.createElement('style')
style.textContent=`
#hud #gorgeGuide,#hud #gorgeUse{position:absolute;pointer-events:auto;min-height:0;width:auto;white-space:nowrap;padding:0 10px;height:24px;border-radius:8px;background:linear-gradient(#237663,#104438);border:1px solid #d5bd76;color:#fff1c2;font:bold 11.5px system-ui;inset:3px 7px auto auto}
#hud #gorgeUse{inset:auto auto calc(100% + 6px) 50%;transform:translateX(-50%);height:30px;font-size:12px}
#hud:not(.follow) #gorgeUse{bottom:calc(100% + 42px)}
#taskCard:has(#taskToggle[aria-expanded=true]) #gorgeUse,
#taskCard:has(#gorgeGuide:not([hidden])) :is(#foothillGuide,#valleyGuide,#taskToggle>span>span){display:none!important}
#taskCard:has(#gorgeGuide:not([hidden])) #taskToggle strong{padding-right:78px}
#hud #taskCard:has(#gorgeGuide:not([hidden])) #taskToggle{min-width:155px}
#taskCard:has(#gorgeGuide:not([hidden])) #taskToggle i{position:absolute;right:77px}
#panel:has(.gorgePanel){position:fixed;inset:0;z-index:1001;display:flex;justify-content:center;align-items:center;max-height:none;height:100dvh;background:#091d1bbb;touch-action:pan-y;padding:12px}
#panel .gorgePanel{max-height:min(83dvh,750px);border-radius:18px!important;background:linear-gradient(160deg,#19483d,#0d2622 55%)!important;box-shadow:0 10px 36px #0b211e99;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;color:#fff4da}
.gorgePanel button{min-height:34px;line-height:1.3}
#panel .gorgePanel.list button{display:block;width:calc(100% - 8px);text-align:left;font-size:12px!important;padding:10px 8px!important;border-radius:9px}
#panel .gorgePanel button:not(.gold){background:#235145;border:1px solid #5f8772;color:#fff3ce}
#panel .gorgePanel.list button:nth-child(n+6):nth-child(-n+9){background:#48352b;border-color:#956c4c}
#panel .gorgePanel h2{color:#ffdf95;font-family:Georgia,serif}
#panel .gorgePanel canvas{position:static!important;transform:none!important;max-height:55px;object-fit:contain}
.gorgePanel small{color:#a5efcf}
`.trim()
document.head.append(style)
function button(id,fn){
 const b=document.createElement('button');b.id=id;b.type='button';b.hidden=true
 b.onclick=fn;$('taskCard').append(b);return b
}
const guide=button('gorgeGuide',()=>openGuide(run))
const use=button('gorgeUse',()=>{if(walking(run))visit(run,nearby(run))})
guide.textContent='Gorge ›'
const nearby=r=>sites.find(o=>dist(o,pos(r))<=(o===spring?170:138))
const baseFrame=gameHUD.frame
gameHUD.frame=function(r){
 baseFrame.apply(this,arguments)
 const visible=!!(active&&walking(r)&&!r.fighter?.locked)
 if(guide.hidden===visible)guide.hidden=!visible
 const o=visible&&nearby(r)
 const hide=!o||!!r?.gorgeWalk
 if(use.hidden!==hide)use.hidden=hide
 if(o&&use.textContent!==o.action)use.textContent=o.action
 if(r?.gorgeBattle&&active){
  const z=r.gorgeBattle
  $('location').lastChild.textContent=' · '+(z.root>0?'Snared':z.poison>0?'Poisoned':z.site.name)
 }
}
function card(title,line,buttons,list=false,icon=''){
 trailCard('BAMBOO GORGE　·　950 m',title,line,buttons)
 const box=panel.firstChild
 box.className='gorgePanel'+(list?' list':'')
 if(icon){
  const a=off(130,110);piece(a.getContext('2d'),icon,65,105,90)
  a.style.cssText='width:65px;height:55px;display:block;margin:auto'
  box.prepend(a)
 }
}
const count=r=>camps.filter(o=>completed(r,o)).length
const bag=r=>freeMode?(r.campBag??=freshSave().satchel):db.satchel
function pocket(r){
 const owner=freeMode?r:db
 if(!owner.bambooGorge||typeof owner.bambooGorge!=='object'||Array.isArray(owner.bambooGorge))owner.bambooGorge={antidotes:0}
 const p=owner.bambooGorge
 if(!Number.isSafeInteger(p.antidotes)||p.antidotes<0)p.antidotes=0
 return p
}
function mark(r,id){
 if(r.collected.includes(id))return false
 r.collected.push(id);return true
}
function openGuide(r){
 if(!walking(r)||r.fighter?.locked)return
 r.gorgeWalk=null;trailPause()
 const actions=sites.map(o=>{
  const d=Math.round(dist(o,pos(r))/unitsPerMetre)
  const flag=o.flag||[170,0,176,175,177][o.i]
  return [o.name+' · '+d+' m'+(flag&&r.collected.includes(flag)?' ✓':''),()=>go(r,o)]
 })
 if(pocket(r).antidotes&&r.hp<stats.hp)actions.push(['Drink antidote · +40 HP',()=>{drink(r);openGuide(r)}])
 actions.push(['Return to trail',trailResume,true])
 card('Gorge Guide',count(r)+'/4 camps · '+pocket(r).antidotes+' antidotes'+(r.collected.includes(178)?' · Jade Bamboo Flute':'')+'<br>Tap a stop to walk there. Drag to cancel.',actions,true)
}
// Dijkstra on the authored network. Join the closest point on a trail, then
// use a bounded local grid only when scenery blocks the next short segment.
function itinerary(r,dest){
 const {paths,ramp}=r.land.wild.gorge,start=pos(r)
 let best=Infinity,join,index
 for(const road of [...paths,ramp])road.pts.forEach((p,i)=>{
  const d=dist(start,p)
  if(d<best){join=road;index=i;best=d}
 })
 const next=new Map(),cost=new Map([[dest,0]])
 for(let n=0;n<sites.length;n++)for(const road of paths){
  for(const forward of [true,false]){
   const a=forward?road.a:road.b,b=forward?road.b:road.a
   const d=dist(a,b)+(cost.get(b)??Infinity)
   if(d<(cost.get(a)??Infinity)){next.set(a,{road,b,forward});cost.set(a,d)}
  }
 }
 // A journey from the south bank must approach the deck from downstream.
 const bridge=r.land.wild.westBridge
 if(start.y>gate.y&&start.y>bridge.y-1300){
  let water=false
  for(let y=start.y-35;y>Math.max(.555*edge,start.y-2900);y-=48){
   if(r.land.wild.inWater(start.x,y)){water=true;break}
  }
  if(water){join=ramp;index=40}
 }
 const left=index/40*dist(join.a,join.b)+cost.get(join.a)
 const right=(1-index/40)*dist(join.a,join.b)+(cost.get(join.b)??Infinity)
 let a=left<=right?join.a:join.b
 const route=a===join.a?join.pts.slice(0,index+1).reverse():join.pts.slice(index)
 if(join===ramp&&index===40){
  const b=r.land.wild.westBridge
  route.unshift(pt(b,-24,-136))
  if(start.y>b.y-15||Math.abs(start.x-b.x)>75)route.unshift(pt(b,0,0))
  if(start.y>b.y+70||Math.abs(start.x-b.x)>75)route.unshift(pt(b,26,157))
 }
 while(a!==dest){
  const q=next.get(a)
  route.push(...(q.forward?q.road.pts:q.road.pts.slice().reverse()).slice(1))
  a=q.b
 }
 const out=route.filter((p,i)=>(i%2===0||join===ramp&&i<6)&&dist(p,spring)>185&&dist(p,dest)>125)
 out.push(pt(dest,0,dest===spring?108:53))
 return out
}
function detour(r,points){
 const start=pos(r),target=points.find(p=>dist(start,p)>158)||points.at(-1)
 const open=[{...start,cost:0,d:0}],seen=new Set()
 for(let n=0;n<950&&open.length;n++){
  let best=0
  for(let j=1;j<open.length;j++)if(open[j].cost<open[best].cost)best=j
  const a=open.splice(best,1)[0]
  if(dist(a,target)<24){
   const path=[]
   for(let b=a;b.prev;b=b.prev)path.unshift({x:b.x,y:b.y})
   return path.concat(points.slice(points.indexOf(target)+1))
  }
  for(let i=0;i<8;i++){
   const dx=Math.round(Math.cos(i*Math.PI/4))*20,dy=Math.round(Math.sin(i*Math.PI/4))*20
   const x=a.x+dx,y=a.y+dy,k=Math.round(x)+':'+Math.round(y)
   if(seen.has(k)||x<0||x>edge||r.land.solid(x,y)||r.land.solid(a.x+dx/2,a.y+dy/2))continue
   seen.add(k)
   const d=a.d+Math.hypot(dx,dy)
   open.push({x,y,prev:a,d,cost:d+1.22*Math.hypot(target.x-x,target.y-y)})
  }
 }
}
function go(r,o){
 if(dist(o,pos(r))<=(o===spring?170:138))return visit(r,o)
 r.gorgeWalk={site:o,points:itinerary(r,o)}
 trailResume()
}
const baseExplore=explore
explore=function(r,dt,x,y){
 const a=r.gorgeWalk
 if(r.gorgeArrival&&(a||x||y||r.travel.auto))r.gorgeArrival=false
 if(!a){
  if(walking(r)&&!r.fighter?.locked&&(r.time||0)>=(r.gorgeGraceUntil||0)){
   const camp=camps.find(o=>!completed(r,o)&&dist(pos(r),o)<(o.i===8?155:120))
   if(camp){battle(r,camp);return}
  }
  return baseExplore.apply(this,arguments)
 }
 if(drag||keys.size||!walking(r)||r.travel.auto){
  r.gorgeWalk=null;return baseExplore.apply(this,arguments)
 }
 r.time+=dt;r.fxTime+=dt;r.walk+=dt*13
 let budget=600*dt
 while(budget>0){
  const p=a.points[0],s=pos(r)
  if(dist(s,a.site)<(a.site===spring?131:74)){
   r.gorgeWalk=null;r.walk=0;return visit(r,a.site)
  }
  if(!p){r.gorgeWalk=null;r.message='Move closer and open Gorge.';r.notice=r.time+3;return}
  const d=dist(p,s)
  if(d<1){a.points.shift();continue}
  const len=Math.min(8,d,budget),nx=s.x+(p.x-s.x)*len/d,ny=s.y+(p.y-s.y)*len/d
  if(r.land.solid(nx,ny)&&!r.land.solid(s.x,s.y)){
   const path=detour(r,a.points)
   if(!path||!path.length||a.lastBlock&&dist(a.lastBlock,s)<2){
    r.gorgeWalk=null;r.message='Trail blocked · move to open ground';r.notice=r.time+3;return
   }
   a.points=path;a.lastBlock=s;continue
  }
  if(Math.abs(nx-s.x)>.1)r.face=Math.sign(nx-s.x)
  r.px=nx;r.py=ny;budget-=len
 }
}

const encounters=[
 [['Scout','Coerced Monkey Scout',43,0,'Mist dash'],['Slinger','Yaoguai Blowdart Imp',38,0,'Venom dart']],
 [['Brute','Yaoguai Timber-Brute',96,8,'Poise slam'],['Slinger','Coerced Trapper',52,0,'Root snare']],
 [['Slinger','Gorge Bell-Warden',70,0,'Gong'],['Vanguard','Yaoguai Shield-Guard',82,10,'Shield bash']],
 [['Raider','Bamboo-Fang Warlord',192,12,'Twin blades'],['Shaman','Venom Herbalist',72,0,'Toxic spores']]
]
const tactics=['Sidestep the mist dash. A dart slows and poisons you.','Dodge the snare. The Brute cannot be staggered mid-slam.','Strike the Warden while the gong charges. Flank the shield or break it with a skill.','Watch for the second blade. Below half health the Warlord dashes through a mist clone. Jade-Shoot cures spores.']
const back=['Return to trail',trailResume]
function visit(r,o,msg=''){
 if(!o||r!==run||!walking(r))return
 r.gorgeWalk=null;trailPause()
 const b=bag(r),p=pocket(r),actions=[]
 const show=(title,line,icon)=>card(title,(msg?msg+'<br>':'')+line,[...actions,['Gorge Guide',()=>openGuide(r)],back],false,icon)
 function update(line){saveQuest(r);visit(r,o,line)}
 if(o===gate){
  actions.push(['Walk to Master Shen',()=>go(r,hamlet),true])
  return show('Wind chimes','A hollow note sounds to the north. Four bandit camps hold the gorge. Meet Master Shen on the riverbank.','l1')
 }
 if(o===hamlet){
  if(mark(r,170))saveQuest(r)
  for(const [key,label,price] of [['antidotes','Jade-Shoot Antidote',12],['ginseng','Ginseng Root',15],['lingzhi','Mountain Lingzhi',10]]){
   actions.push([label+' · '+price+' copper',()=>{
    if(b.copper<price)return visit(r,o,'You need '+(price-b.copper)+' more copper.')
    b.copper-=price
    if(key==='antidotes')p.antidotes++;else b[key]++
    update(label+' added to Satchel.')
   }])
  }
  if(count(r)===4&&!r.collected.includes(178))actions.unshift(['Liberate the Gorge',()=>{
   if(count(r)!==4||!mark(r,178))return
   r.power*=1.05;b.copper+=45;b.ginseng++
   saveQuest(r);card('Gorge liberated','+45 copper · +1 ginseng<br>Jade Bamboo Flute · +5% power and faster ability recovery.',[back],false,'c7')
  },true])
  return show('Master Shen’s Workshop',b.copper+' copper · '+p.antidotes+' antidotes<br>'+(r.collected.includes(178)?'The Jade Bamboo Flute sings again.':count(r)+'/4 camps secured. Return after all four.'),'c0')
 }
 if(o===glade){
  const brew=root=>{
   if(root?b.ginseng<1:!b.berries||!b.grass)return visit(r,o,'Gather ingredients first.')
   if(root)b.ginseng--;else{b.berries--;b.grass--}
   mark(r,175);p.antidotes++;update('Brewed a Jade-Shoot Antidote.')
  }
  actions.push(['1 berry + 1 silvergrass',()=>brew(false),true],['1 ginseng root',()=>brew(true)],
   ['Inspect the Cloud Civet',()=>card('Mountain Cloud Civet','It sleeps with a red berry beneath one paw. Mei-Ling whispers, “Even the loudest gong cannot wake this one.”',[['Back to kettle',()=>visit(r,o)],back],false,'c2')])
  return show('Mei-Ling’s Kettle','Jade-Shoot Antidote · +40 HP, clears poison and slow.<br>'+b.berries+' berries · '+b.grass+' silvergrass · '+b.ginseng+' ginseng · '+p.antidotes+' brews','c6')
 }
 if(o===dojo||o===spring){
  const seal=o===dojo,id=seal?176:177,used=r.collected.includes(id)
  if(!used||!seal)actions.push([seal?'Meditate':used?'Rest at the spring':'Receive blessing',()=>{
   if(mark(r,id))r.power*=1.03
   r.hp=stats.hp;update('Fully healed'+(!used?' · +3% power':''))
  },true])
  return show(seal?'Meditation Seal':'Mist-Veil Shrine',used?(seal?'The water chime falls silent. Your training awaits.':'Rest here again whenever you wish.'):'Quiet your breath for +3% power and full health.',seal?'l5':'l6')
 }
 const i=o.i-5
 if(completed(r,o))return show(o.name,'✓ Secured · '+count(r)+'/4 camps. Return to Shen when the trail is safe.','b1')
 actions.push(['Enter camp · '+r.hp+' HP',()=>battle(r,o),true])
 return show(o.name,encounters[i].map(a=>a[1]+(a[3]?' · −'+a[3]+' armor':'')).join('<br>')+'<br><br>'+tactics[i]+'<br><br>Two heals · 8s recovery · Loadout locks<br>Reward · '+o.pay+' copper'+(i===3?' + ginseng':''),'b1')
}
// A camp encounter borrows the live arena and moves. The story object stays
// outside that arena, including its pack, loadout, quest stage and raft state.
function unit(o,j){
 const [kind,name,hp,armor,skill]=encounters[o.i-5][j]
 const {x,y}=pt(o,j?63:-50,j?-58:-3),boss=o.i===8&&!j
 return {unit:kind,name,armor,skill,gorgeUnit:true,x,y,homeX:x,homeY:y,region:0,featured:boss,boss,slot:boss?3:j+1,
  seed:j*2,kind:boss?1:0,role:'punch',hp,max:hp,cycle:0,t:.63+j*.47,faceAngle:Math.PI/2,gong:skill==='Gong'?3:0}
}
function battle(parent,o){
 if(parent!==run||completed(parent,o)||parent.fighter?.locked||!walking(parent))return
 saveQuest(parent)
 const fighter=Fighter.normalize()
 fighter.locked=gameHUD.loadout().slice()
 if(!fighter.locked.includes(selected))selected=fighter.locked.find(k=>k!==null&&k<5)??0
 const z={site:o,parent,poison:0,root:0,pulse:0,immune:0}
 const combat={...(combatModifiers(parent.wave,parent)||{enemyHpMult:1,enemyDmgMult:1,aura:WukongHabitProgression.getDailyAura(db.days,key)}),...Fighter.rank()}
 run={...parent,gorgeBattle:z,fighter,combat,site:0,travel:null,roam:null,wave:o.i-4,
  x:o.x,y:o.y+62,foes:[unit(o,0),unit(o,1)],animal:null,flare:null,cloudTarget:null,
  buff:Array(6).fill(0),cd:parent.cd.slice(),stone:0,haste:0,bubble:0,chase:false,punch:null,
  swing:0,pending:false,cool:0,inv:.7,hazards:[],drum:0,haze:0,bursts:[],bound:0,hurt:0,pop:null,
  damage:0,healsUsed:0,battleTime:0,focus:0,charging:0,hitAnim:null,dying:null,dodgeTrail:null,slashFX:null,callout:null,tapQueued:null,brewWait:0}
 for(const f of run.foes)scaleFoe(run,f)
 MobAnimator.begin(run)
 if(typeof ArenaMist!=='undefined')ArenaMist.enter(run)
 startFight()
 if(typeof gameHUD!=='undefined'&&gameHUD.banner)gameHUD.banner(o.name,'Bamboo Gorge')
}
function resolve(r,won){
 if(run!==r)return
 const {parent,site:o}=r.gorgeBattle,b=bag(parent)
 run=parent
 parent.hp=won?Math.max(1,r.hp):r.hp>0?r.hp:stats.hp
 parent.cd=r.cd.slice()
 parent.gorgeGraceUntil=(parent.time||0)+4.5
 if(won&&mark(parent,o.flag)){b.copper+=o.pay;if(o.i===8)b.ginseng++}
 if(!won){
  parent.px=gate.x;parent.py=gate.y+85
  parent.arenaFX=null;parent.cam=null
  if(typeof ArenaMist!=='undefined')ArenaMist.playSFX('exit')
 }else if(typeof ArenaMist!=='undefined'){
  parent.arenaFX=r.arenaFX;parent.cam=r.cam
  ArenaMist.leave(parent)
 }
 saveQuest(parent)
 trailPause()
 card(won?'Camp secured':'Retreat to the bridge',won?o.name+' · +'+o.pay+' copper'+(o.i===8?' · +1 ginseng':'')+'<br>'+count(parent)+'/4 camps · '+parent.hp+' HP':'The camp is still occupied. Used brews are spent.',
  [['Gorge Guide',()=>openGuide(parent)],back],false,won?'c8':'l1')
}
const old={...Fighter},baseSave=saveQuest,baseArts=tickArts
Fighter.target=r=>r.gorgeBattle?.site||old.target(r)
Fighter.cleared=r=>r.gorgeBattle?resolve(r,true):old.cleared(r)
Fighter.reset=r=>r.gorgeBattle?resolve(r,false):old.reset(r)
Fighter.checkpoint=r=>r.gorgeBattle?saveQuest(r.gorgeBattle.parent):old.checkpoint(r)
saveQuest=function(r){
 if(r.gorgeBattle){r.gorgeBattle.parent.hp=Math.max(1,r.hp);r=r.gorgeBattle.parent}
 return baseSave(r)
}
tickArts=function(r,dt){
 if(onMap(r)&&r.collected.includes(178)){
  for(let j=0;j<r.cd.length;j++)r.cd[j]=Math.max(0,r.cd[j]-.15*dt)
 }
 return baseArts(r,dt)
}
Fighter.hit=function(r,f,raw,basic){
 const damage=old.hit(r,f,raw,basic)
 if(!r.gorgeBattle||!damage)return damage
 if(f.ringing){f.ringing=0;f.gong=6;f.stunned=.65;f.t=.5}
 if(!f.armor||r.combat.king)return damage
 return Math.max(r.buff[3]>0?2:1,damage-f.armor)
}
function poison(r){
 const z=r.gorgeBattle
 if(z.immune>0||r.stone||unlimited())return
 z.poison=4;r.bound=Math.max(r.bound,2)
}
Fighter.clock=function(r,dt){
 old.clock(r,dt)
 const z=r.gorgeBattle
 if(!z)return
 z.immune-=dt;z.root-=dt;z.poison-=dt
 if(z.poison>0&&(z.pulse-=dt)<=0){r.hp=Math.max(0,r.hp-2);z.pulse=1}
 for(const a of r.hazards)if(a.effect==='spore'&&dist(a,r)<a.radius)poison(r)
 for(const f of r.foes){
  if(f.boss&&f.hp<f.max*.5)f.phase2=true
  if(f.skill!=='Gong'||f.hp<=0)continue
  if(f.ringing>0){
   if((f.ringing-=dt)<=0){
    f.ringing=0;f.gong=9;f.poseTime=0
    if(r.foes.length<4){
     const scout=unit(camps[0],0)
     Object.assign(scout,{...pt(z.site,-72,50),homeX:z.site.x,homeY:z.site.y,seed:2*r.foes.length+2})
     r.foes.push(scout);MobAnimator.summon(r,f)
    }
   }
  }else if((f.gong-=dt)<=0){f.ringing=2;f.plan=null}
 }
}
const baseStep=step
step=function(dt){
 const r=run,z=r?.gorgeBattle
 if(!z)return baseStep(dt)
 const {x,y}=r
 baseStep(dt)
 if(z.root>0&&run===r){r.x=x;r.y=y}
}
Fighter.tick=function(f,r,dt,hurt){
 const z=r.gorgeBattle
 if(!z)return old.tick(f,r,dt,hurt)
 f.poseTime=(f.poseTime??10)+dt
 if(f.ringing)return
 const before=f.plan,n=r.hazards.length
 old.tick(f,r,dt,(...args)=>{
  const hp=r.hp;hurt(...args)
  if(hp<=r.hp)return
  if(f.skill==='Venom dart'||f.skill==='Toxic spores')poison(r)
  if(f.skill==='Root snare'){z.root=1.15;r.bound=1.15}
 })
 if(before&&!f.plan&&before.left<=0)f.poseTime=0
 if(r.hazards.length>n&&f.skill==='Toxic spores')r.hazards.at(-1).effect='spore'
 if(!before&&f.plan){
  const p=f.plan
  p.label=f.skill
  if(f.boss){
   p.label=p.follow?'Twin II':'Twin I'
   if(f.phase2&&!p.follow){
    f.clone={x:f.x,y:f.y,time:.84}
    Object.assign(p,{lane:true,label:'Mist dash',type:'charge',x:f.x+161*Math.cos(p.a),y:f.y+161*Math.sin(p.a),duration:.85,left:.85})
   }
  }
 }
 if(f.clone&&(f.clone.time-=dt)<=0)f.clone=null
}
// The combat sheet has uneven margins around weapons and dust. Source bounds
// and foot pivots keep every frame anchored when the enemy turns around.
// [left, top, right, bottom, pivot X, sole Y, body height] in source pixels.
const poses=[
 [[10,50,233,228,121,220,148],[234,67,482,229,330,215,144],[483,49,725,231,579,215,145],[726,61,928,227,840,215,144]],
 [[31,299,232,444,99,437,127],[251,298,476,445,314,437,126],[481,286,723,445,547,437,126],[763,299,909,445,845,435,126]],
 [[10,490,216,668,130,659,142],[216,518,469,666,300,659,144],[470,508,730,666,546,659,144],[731,520,934,663,828,654,144]],
 [[9,698,228,903,142,893,160],[228,702,474,903,322,885,160],[475,725,725,903,562,888,160],[726,732,936,904,857,889,160]],
 [[6,935,220,1118,126,1109,167],[221,927,469,1117,327,1102,167],[470,935,719,1118,553,1107,167],[720,935,932,1118,842,1107,167]],
 [[9,1143,210,1346,127,1336,171],[211,1150,478,1348,342,1318,171],[478,1160,715,1346,590,1324,171],[728,1153,936,1346,839,1330,171]],
 [[15,1380,218,1602,114,1585,175],[219,1380,458,1599,345,1574,175],[459,1384,713,1600,574,1574,175],[714,1380,944,1601,823,1581,175]]
]
const roles=['Mist dash','Venom dart','Root snare','Poise slam','Shield bash','Gong','Twin blades']
const scales=[1,.8,1,1.35,1.15,1.5,1.45]
const times=[[.22,.09,.11,.26],[.28,.08,.12,.24],[.24,.11,.14,.28],[.42,.11,.16,.32],[.26,.12,.15,.32],[.38,.14,.17,.32],[.48,.12,.15,.45]]
// The five transparent PNGs share a 224px cell. Normalize their different
// amounts of padding so standing height matches the action silhouettes.
function idle(g,row,x,y,left){
 if(row===0||row===6)return piece(g,row===0?'c4':'c5',x,y,row===0?65:87,left)
 if(!enemies){
  if(attacks)return paintPose(g,row,row===1||row===4?0:3,x,y,left)
  return fort(g,['Scout','Slinger','Slinger','Brute','Vanguard','Slinger'][row],x,y,55*scales[row])
 }
 const h=55*scales[row],size=h/[0,.74,.86,.89,.91,.93][row]
 g.save();g.translate(x,y)
 if(left!==(row===4||row===5))g.scale(-1,1)
 fade(g,0,0,h*.45,h*.1,'#30261c75')
 g.drawImage(enemies,(row-1)*224,0,224,224,-size/2,-size*[0,.9,.935,.96,.966,.98][row],size,size)
 g.restore()
}
function paintPose(g,row,frame,x,y,left,flash=false,glow=false){
 const [sx,sy,right,bottom,px,py,height]=poses[row][frame]
 const scale=55*scales[row]/height
 g.save();g.translate(x,y);if(left)g.scale(-1,1)
 fade(g,0,1,22*scales[row],6*scales[row],'#30261c55')
 if(flash)g.globalAlpha*=.7
 g.scale(scale,scale)
 MobAnim.lit(g,glow,attacks,sx,sy,right-sx,bottom-sy,sx-px,sy-py,right-sx,bottom-sy)
 g.restore()
}
function fightPose(g,f,size,row){
 const a=f.anim,[wind,active,impact,recover]=times[row]
 const pre=f.plan&&f.plan.left<=wind*(f.phase2?1.75:1)
 const left=(a?.face||1)<0,foot=size*.4
 const t=f.poseTime??10
 const frame=f.ringing>0||pre?0:t<active?1:t<active+impact?2:3
 if(row===4)Fighter.cue(f)
 if(!pre&&!f.ringing&&t>=active+impact+recover){
  if(a?.flash)g.globalAlpha*=.68
  idle(g,row,0,foot,left)
 }else paintPose(g,row,frame,0,foot,left,a?.flash,dodgeOpens(f,run))
 if(pre&&row>=3){
  const x=left?-5:5,y=foot-41*scales[row]
  fade(g,x,y,13,7,'#fc372ab5');stroke(g,x-7,y,x+7,y,'#ffe4aa',1)
 }
 if(a)a.flash=false
}

const body=MobAnimator.body,effects=MobAnimator.effects
MobAnimator.body=function(g,f,size){
 if(!f.gorgeUnit)return body.apply(this,arguments)
 g.save()
 if(f.skill==='Mist dash'&&(f.dash||f.plan))g.globalAlpha*=.55
 const row=roles.indexOf(f.skill)
 if(attacks&&row>=0){fightPose(g,f,size,row);g.restore();return true}
 if(enemies&&row>=0){idle(g,row,0,size*.4,f.anim?.face<0);g.restore();return true}
 const key=f.boss?'c5':['Mist dash','Venom dart'].includes(f.skill)?'c4':null
 let result=true
 if(key&&sheets.c)piece(g,key,0,size*.4,size,f.anim?.face<0)
 else result=body.apply(this,arguments)
 g.restore();return result
}
MobAnimator.effects=function(g,r,front){
 effects.apply(this,arguments)
 if(!r.gorgeBattle||front)return
 for(const z of r.hazards)if(z.effect==='spore'&&!MobAnim.prop(g,'pool',z.x,z.y,z.radius*2.5))fade(g,z.x,z.y,z.radius,z.radius,'#a1ec4db3')
 if(r.gorgeBattle.root>0)MobAnim.prop(g,'net',r.x,r.y+8,72)
 for(const f of r.foes){
  if(f.skill==='Gong'&&f.poseTime<.4){
   const t=f.poseTime/.4
   g.save();g.globalAlpha=1-t
   for(const d of [12,23])oval(g,f.x,f.y+19,d+t*70,6+t*27,'transparent','#ffdb85',2)
   g.restore()
  }
  if(f.clone){g.save();g.globalAlpha=.36;piece(g,'c5',f.clone.x,f.clone.y+30,84);g.restore()}
  if(f.ringing){
   g.save();g.font='bold 13px system-ui';g.textAlign='center';g.fillStyle='#fff69c'
   g.fillText('Interrupt gong · '+f.ringing.toFixed(1),f.x,f.y-61)
   oval(g,f.x,f.y,50,18,'transparent','#ffe47b',3);g.restore()
  }
 }
}
function drink(r){
 const p=pocket(r.gorgeBattle?.parent||r),z=r.gorgeBattle
 if(!p.antidotes||Fighter.blocked(r)||r.hp>=stats.hp&&!(z?.poison>0||r.bound>0))return
 r.hp=Math.min(stats.hp,r.hp+40);p.antidotes--;r.bound=0
 if(z){z.poison=0;z.immune=5;z.pulse=0}
 if(r.fighter&&!r.travel)Fighter.drink(r)
 saveQuest(r)
}
const openBag=satchel.open,baseMenu=menu
satchel.open=function(){
 openBag.apply(this,arguments)
 const ui=$('satchelHost').shadowRoot,b=ui.querySelector('.place')
 if(!b.dataset.gorgeLabel)b.dataset.gorgeLabel=b.textContent
 b.textContent=b.dataset.gorgeLabel
 if(!$('satchel').open||!walking(run)||freeMode)return
 const r=run,p=pocket(r)
 const bottle=document.createElement('button')
 bottle.style.cssText='background:none;border:0;padding:1px;color:inherit;font:inherit'
 bottle.textContent='Jade-Shoot ×'+p.antidotes+' · +40 HP'+(r.collected.includes(178)?'　♫ Jade Flute':'')
 bottle.disabled=!p.antidotes||r.hp>=stats.hp
 bottle.onclick=()=>{if(run===r){drink(r);satchel.close()}}
 b.replaceChildren(bottle)
}
menu=function(){
 const r=run,z=r?.gorgeBattle
 if(!z)return baseMenu.apply(this,arguments)
 deck();paint()
 const b=bag(z.parent),p=pocket(z.parent),f=r.fighter
 const actions=[['Resume',trailResume,true]]
 if(!Fighter.blocked(r)){
  if(p.antidotes&&(r.hp<stats.hp||z.poison>0||r.bound>0))actions.push(['Jade-Shoot ×'+p.antidotes+' · +40 HP & cure',()=>{drink(r);menu()}])
  for(const [k,label,n] of [['tonic','Lin’s Tonic',35],['ginseng','Ginseng',40],['lingzhi','Lingzhi',25],['berries','Jujube',10]]){
   if(b[k]&&r.hp<stats.hp)actions.push([label+' ×'+b[k]+' · +'+n+' HP',()=>{
    if(Fighter.blocked(r)||!b[k]||r!==run||active)return
    b[k]--;if(!b[k]&&b.pin===k)b.pin=null
    r.hp=Math.min(stats.hp,r.hp+n);Fighter.drink(r);saveQuest(r);menu()
   }])
  }
 }
 actions.push(['Retreat to bridge',()=>resolve(r,false)])
 const cap=typeof brewLimit==='function'?brewLimit():2
 card(z.site.name,r.hp+' / '+stats.hp+' HP · '+Math.max(0,cap-f.drinks)+' heals left'+(f.wait?' · '+Math.ceil(f.wait)+'s cooldown':'')+'<br>'+tactics[z.site.i-5],actions)
}

// Only the opening pose needs a rear view. The existing character art has
// left/right portraits. Keep its body and give the first pose a rear silhouette.
const facingGate=r=>r?.gorgeArrival&&r.travel&&r.px===gate.x&&r.py===gate.y+85
const basePortrait=portrait
portrait=function(r,tilt){
 if(!facingGate(r))return basePortrait.apply(this,arguments)
 const [,,,,width,chin]=portraits[formStage]
 c.save();c.translate(0,chin);c.rotate(tilt);c.scale(width/39,width/39)
 const hair=c.createLinearGradient(0,-34,0,1)
 hair.addColorStop(0,'#ffdf86');hair.addColorStop(.48,'#e99331');hair.addColorStop(1,'#99411e')
 for(const side of [-1,1]){
  oval(c,side*14,-11,6,6,'#e89944','#995524')
  oval(c,side*14,-11,4,4,'#f7b36a')
 }
 path(c,'M-14 -8Q-17 -15 -13 -21L-17 -23Q-10 -23 -9 -27L-12 -29Q-6 -28 -2 -34L0 -30Q5 -30 7 -33L6 -29Q14 -26 13 -21L16 -23Q14 -18 15 -13Q16 -6 10 -4L11 -1L5 -3Q1 1 -4 -1L-9 -3L-12 -2L-11 -5Z',hair,'#944416',1)
 path(c,'M-12 -19Q-7 -21 -4 -25L-4 -21Q5 -23 8 -27M-11 -12Q-5 -14 -2 -18M2 -12Q8 -14 11 -19',null,'#ffc262',1.6)
 if(formStage>=2)path(c,'M-14 -15Q0 -10 14 -15',null,'#ffe177',3)
 c.restore()
}
function preview(){
 if(location.hash!=='#gorge')return
 const sp=document.getElementById('wukongSplash');if(sp)sp.remove()
 const params=new URLSearchParams(location.search)
 const start=sites.find(o=>o.code===params.get('view'))
 const fightNow=params.get('fight')==='1'
 const splash=SeaMemory.image()
 splash.alt='Bamboo Gorge · Flower-Fruit Mountain'
 splash.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;z-index:2000;background:#182e28;pointer-events:none;transition:opacity .18s'
 splash.src='art/bamboo-gorge-loading.webp'
 if(!fightNow)splash.decode().then(()=>{
  if(!facingGate(run))return
  document.body.append(splash)
  const hide=()=>{splash.style.opacity='0';setTimeout(()=>splash.remove(),200);window.removeEventListener('pointerdown',hide,true)}
  window.addEventListener('pointerdown',hide,true)
  Promise.race([ensureArt(),new Promise(resolve=>setTimeout(resolve,1800))]).then(()=>setTimeout(hide,470))
 }).catch(()=>{})
 history.replaceState(null,'','#game')
 route()
 if(!run)startMountainReplay()
 if(!run)return
 active=true;panel.innerHTML=''
 if(start&&start!==gate)Object.assign(run,{px:start.x,py:start.y+(start===spring?106:start===cavern?41:60),face:1,walk:0,travel:{}})
 else Object.assign(run,{px:gate.x,py:gate.y+85,face:1,walk:0,travel:{},gorgeArrival:true})
 Object.assign(bag(run),{berries:2,grass:2,copper:30})
 if(fightNow&&start?.pay){
  battle(run,start)
  if(typeof ArenaMist!=='undefined')ArenaMist.snap(run)
 }
 deck();paint()
}
window.BambooGorge={sites,fight:battle,get caveReady(){return !!caveLip&&!!ringArt},set lowParticles(value){lowParticles=!!value},get lowParticles(){return lowParticles},get ready(){return ensureArt()},sheets,get groveCount(){return groveArt?.length||0},get floorReady(){return !!moss},get animations(){return !!attacks},get roster(){return !!enemies}}
window.addEventListener('hashchange',preview)
preview()
})()
