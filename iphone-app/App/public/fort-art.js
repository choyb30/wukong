// World-space art for the four Fighter outposts. All sprite origins are at the feet.
const FortArt=(()=>{
 const images=['forts','fort-details','foes-foothills','peach-valley-foes'].map(name=>{
  const img=SeaMemory.image()
  img.src='art/'+name+'.webp'
  return img
 })
 const atlas={},bodies=new Map()
 function sheet(id,rects){
  for(const [key,box] of Object.entries(rects)){
   const [x,y,right,bottom]=box
   atlas[key]={img:images[id],x,y,w:right-x,h:bottom-y}
  }
 }
 sheet(0,{
  lean:[10,14,340,281],fire:[365,18,605,282],rope:[628,34,924,279],spikes:[938,54,1236,277],
  sentry:[0,287,330,629],tent:[336,340,622,603],pot:[641,296,884,609],store:[946,317,1252,598],
  hoist:[4,633,340,924],gate:[341,631,664,917],tower:[706,613,925,935],forge:[956,631,1237,933],
  hall:[12,924,395,1240],cage:[420,969,652,1228],brazier:[719,936,942,1238],banner:[1024,935,1244,1237]
 })
 sheet(1,{
  pal:[18,89,353,304],logs:[382,74,700,325],ledge:[716,55,1091,332],stairs:[1120,34,1423,350],
  arms:[20,365,349,725],wheel:[376,408,692,726],goods:[720,382,1084,699],bamboo:[1093,359,1442,722],
  coil:[19,767,348,1046],pitch:[373,768,686,1051],timber:[729,749,1076,1063],cleats:[1095,781,1436,1031]
 })
 sheet(2,{
  Scout:[23,90,448,424],Raider:[463,90,853,423],Slinger:[946,16,1291,428],Brute:[1366,0,1734,429],
  Vanguard:[8,489,433,868],Chieftain:[440,444,891,870],Shaman:[922,429,1291,872],Havoc:[1343,433,1774,887]
 })
 sheet(3,{
  PV_Raider:[0,0,300,300],PV_Slinger:[300,0,600,300],PV_Smuggler:[600,0,900,300],PV_Brute:[900,0,1200,300],PV_Commander:[1200,0,1500,300]
 })
 function body(unit){
  if(bodies.has(unit))return bodies.get(unit)
  const a=atlas[unit]
  if(!a?.img.naturalWidth)return
  const tile=SeaMemory.canvas()
  tile.width=tile.height=240
  const g=tile.getContext('2d'),s=224/Math.max(a.w,a.h)
  g.imageSmoothingQuality='high'
  g.drawImage(a.img,a.x,a.y,a.w,a.h,120-a.w*s/2,232-a.h*s,a.w*s,a.h*s)
  const mesh=rigMesh('fort-'+unit,tile,false)
  if(!mesh)return
  const rig=autoRig(0,mesh.box)
  rig.height=.89/(mesh.box.y1-mesh.box.y0)
  // The raised weapon sits above the head in these silhouettes.
  const head=rig.bones.find(b=>b.n==='head')
  const pos={Scout:[.58,.22],Raider:[.58,.19],Slinger:[.5,.32],Brute:[.55,.37],Vanguard:[.53,.2],Chieftain:[.44,.2],Shaman:[.5,.29],Havoc:[.36,.27],
   PV_Raider:[.52,.22],PV_Slinger:[.46,.28],PV_Smuggler:[.48,.24],PV_Brute:[.52,.26],PV_Commander:[.48,.24]}[unit]
  head.cx=head.px=mesh.box.x0+(mesh.box.x1-mesh.box.x0)*pos[0]
  head.cy=mesh.box.y0+(mesh.box.y1-mesh.box.y0)*pos[1]
  head.py=head.cy+.12
  const entry={mesh,rig,tile}
  bodies.set(unit,entry)
  return entry
 }
 const sizes={Scout:57,Raider:61,Slinger:60,Brute:79,Vanguard:67,Chieftain:83,Shaman:74,Havoc:101,
  PV_Slinger:56,PV_Raider:63,PV_Smuggler:70,PV_Brute:86,PV_Commander:96}
 // Each perimeter has openings where its actual spurs cross the clearing.
 function place(w,o){
  const pieces=[]
  function put(key,x,y,size,flip=false,angle=0){
   const a=atlas[key]
   const width=a?size*a.w/a.h:size
   pieces.push({kind:'fort-'+key,key,fort:true,x:o.x+x,y:o.y+y,size,width,flip,angle,site:o.id})
  }
  function flank(x,y,dx,dy,count){
   for(let i=0;i<count;i++){
    put('pal',x+dx*i,y+dy*i,67)
    pieces.at(-1).side=[dx,dy]
   }
  }
  function foliage(points){
   points.forEach(([x,y,h],i)=>put('bamboo',x,y,h,i%2))
  }
  function wall(x,y,count,slope=0,size=70){
   for(let j=0;j<count;j++)put('pal',x+j*size*1.49,y+slope*j,size,!!(j%2),Math.atan(slope/(size*1.49)))
  }
  if(o.id===0){
   foliage([[-333,-173,172],[-289,-180,145],[-175,-258,156],[130,-274,146],[245,-190,179],[322,-204,131],[351,152,160],[-312,160,185],[-245,241,129],[237,274,94]])
   put('ledge',-230,-155,124);put('ledge',190,-199,114,true)
   put('lean',-101,-165,128);put('tent',37,-186,110,true)
   put('rope',133,-130,91);put('goods',208,-151,54)
   put('fire',-151,-75,63);put('fire',98,111,54)
   put('spikes',-245,24,66);put('spikes',-181,131,64,true)
   put('spikes',-72,223,63);put('rope',183,179,86,true)
   put('coil',148,207,34);put('arms',-183,41,67);put('logs',238,72,56)
   put('banner',264,24,119)
  }else if(o.id===1){
   foliage([[-306,-201,173],[-250,-257,196],[51,-264,178],[131,-267,126],[288,-213,168],[354,-120,141],[341,161,202],[289,278,117],[-330,259,152],[-388,115,114]])
   put('sentry',-243,-69,233);put('tent',46,-175,126);put('lean',165,-182,116,true)
   put('store',258,-109,110);put('banner',219,-200,105)
   put('goods',-200,77,86,true);put('pot',88,-86,88)
   put('lean',-193,216,134,true);put('tent',-63,280,130)
   put('arms',146,139,81);put('goods',240,103,75);put('spikes',159,203,61)
   put('store',-333,31,112,true);put('pitch',132,-82,26)
  }else if(o.id===2){
   for(const [i,x] of [-285,-135,26,345].entries())put('ledge',x,-199-[11,60,8,25][i],164,!!(i%2))
   put('ledge',-75,-145,118,true);put('stairs',36,-136,99)
   put('tower',319,-180,179);put('hoist',-191,-86,154)
   put('forge',234,-46,124);put('wheel',161,-43,61)
   put('logs',-74,-103,56);put('logs',-207,59,64)
   flank(-324,-148,-22,82,2);flank(-346,16,22,82,1);flank(-305,94,34,78,2)
   // Attach Camp 3 south palisade walls flush into both posts of the Stockade Gate!
   wall(-194,258,1,0,78)
   wall(76,260,3,-22,72);put('gate',-56,266,148)
   put('arms',-187,184,77);put('spikes',-223,278,62)
   put('timber',110,170,63);put('wheel',195,150,60)
   put('banner',-278,77,138);put('goods',304,-8,67)
  }else{
   wall(-286,-183,6,-7,74)
   flank(-344,-146,-15,82,2);flank(-359,18,27,80,3)
   flank(346,38,-16,68,3);flank(318,-173,28,72,2)
   put('hall',64,-143,223);put('tower',-244,-103,191)
   put('banner',-304,-147,133);put('banner',243,-200,135)
   put('banner',-98,-152,109)
   put('cage',-190,-45,77);put('cage',-246,-9,82)
   put('goods',274,95,71);put('cleats',181,139,28)
   for(const [x,y] of [[-130,-83],[132,-77],[-141,114],[130,112]])put('brazier',x,y,65)
   put('tower',-307,60,141,true)
   // Stronghold Gate seated flush into the south palisade wall (joined cleanly to west flank & south wall!)
   put('gate',-192,262,144)
   wall(-58,266,3,-10,74)
   wall(244,230,1,0,78)
   put('banner',-274,232,99);put('banner',228,236,112)
   put('arms',271,157,74);put('spikes',206,184,53)
  }
  w.features.push(...pieces)
  o.pieces=pieces
  o.spikes=pieces.filter(p=>p.key==='spikes')
 }
 function blocks(o,list){
  if(o.side){
   for(let i=-2;i<=2;i++)list.push({x:o.x+i*o.side[0]/5,y:o.y+i*o.side[1]/5-6,r:10})
   return
  }
  if(o.key==='gate'){
   for(const s of [-1,1])list.push({x:o.x+s*o.width*.39,y:o.y-o.size*.07,r:o.width*.068})
   return
  }
  if(['banner','coil','pitch','spikes','stairs','brazier','fire','pot'].includes(o.key))return
  const k=o.key==='pal',rad=k?8:Math.min(28,o.width*.21)
  const span=o.width*(k?.43:o.key==='bamboo'||o.key==='sentry'?.06:.24)
  const steps=Math.max(1,Math.ceil(span/rad))
  for(let i=0;i<=steps;i++){
   const dx=span*(2*i/steps-1)
   list.push({x:o.x+dx,y:o.y-o.size*.09+dx*Math.tan(o.angle),r:rad})
  }
 }
 // A hit beside low bamboo shatters it. The load-bearing palisades stay put.
 // Debris belongs to this map visit and carries no reward or save flag.
 function impact(r,point,radius){
  if(!r.fighter||r.roam)return
  for(const stake of Fighter.target(r).spikes){
   if(stake.brokenAt!=null||dist(point,stake)>radius)continue
   stake.brokenAt=r.fxTime
  }
 }
 // A hillside palisade uses thirteen upright slats. Cache the assembled
 // segment at double density once, retaining its original slope and origin.
 const stockades=new WeakMap()
 function stockade(o,cut,atlasCell){
  let panel=stockades.get(o)
  if(!panel){
   const [dx,dy]=o.side,h=o.size,rx=Math.ceil(Math.abs(dx)*.5+16),ry=Math.ceil(Math.abs(dy)*.5+1)
   panel=SeaMemory.canvas()
   panel.width=4*rx;panel.height=2*(h+2*ry)
   const g=panel.getContext('2d')
   g.scale(2,2)
   const n=o.posts||6,wide=n<6?30:20   // a long wall gets fewer, thicker posts
   for(let i=-n;i<=n;i++){
    const q=i/(2*n+1)
    g.drawImage(cut,24-atlasCell.x,89-atlasCell.y,44,215,rx+q*dx-wide/2,ry+q*dy,wide,h)
   }
   stockades.set(o,panel)
  }
  c.drawImage(panel,-panel.width/4,-panel.height/4-o.size/2,panel.width/2,panel.height/2)
 }
 function draw(o,x,y,r){
  if(o.brokenAt!=null){
   const t=Math.min(1,(r.fxTime-o.brokenAt)/.42)
   c.save();c.translate(x,y)
   for(let i=0;i<8;i++){
    c.save();c.translate((i-3.5)*t*9,-(1-t)*11-45*t*(1-t)+Math.cos(5*i)*5)
    c.rotate(i*2.4+3*t);c.fillStyle='#604321';c.fillRect(-7,-2,16,4)
    c.fillStyle='#cfa661';c.fillRect(-6,-2,14,2);c.restore()
   }
   c.restore();return
  }
  const a=atlas[o.key]
  if(!a?.img.naturalWidth)return
  const h=o.size,w=o.width,t=r.fxTime||0
  const cut=MountainRender.cutout(a.img,o.key,a.x,a.y,a.w,a.h)
  c.save();c.translate(x,y)
  if(o.side){stockade(o,cut,a);c.restore();return}
  if(o.angle)c.rotate(o.angle)
  if(o.flip)c.scale(-1,1)
  if(o.y>r.py+8&&o.y-r.py<h+30&&Math.abs(o.x-r.px)<w*.47+14)c.globalAlpha=.35
  if(o.key==='banner')c.transform(1,0,.038*Math.sin(t*2+x*.001),1,0,0)
  // Footprints are already rendered into the underlying terrain tile.
  if(o.key==='spikes')MountainRender.shadow(c,0,0,w,h)
  c.drawImage(cut,-w/2,-h,w,h)
  if(['fire','brazier','pot','forge'].includes(o.key)){
   const hot=o.key==='forge'?.3:o.key==='pot'?.19:.64,origin=-h*hot
   const rad=h*(o.key==='forge'?.32:.93)*(1+.036*Math.sin(t*9))
   const light=c.createRadialGradient(0,origin,0,0,origin,rad)
   light.addColorStop(0,'#fff593ac');light.addColorStop(.4,'#ff902933');light.addColorStop(1,'#ff812100')
   c.fillStyle=light;c.fillRect(-rad,origin-rad,2*rad,2*rad)
   for(let j=0;j<6;j++){
    const q=(t*.63+j*.31)%1,sx=6*Math.sin(j*7+t+q*3)+q*q*9
    c.fillStyle='rgba(255,219,115,'+(1-q)+')';c.fillRect(sx,origin-h*.83*q,1.7,2.5)
   }
   if(o.key==='fire'||o.key==='forge')for(let j=0;j<7;j++){
    const q=(t*.24+j/7)%1
    c.fillStyle='rgba(237,229,203,'+(.22*Math.sin(Math.PI*q))+')'
    c.beginPath();c.ellipse(q*25+7*Math.sin(t*1.5+j),-h*(.94+q*.9),4+10*q,6+11*q,0,0,7);c.fill()
   }
  }
  c.restore()
 }
 // Painted directly into the existing 512-unit ground tiles. Use the same
 // site seed in every tile so the feathered edge and paving cross seams.
 let ridge
 function ground(g,w,X,Y){
  for(const o of w.forts){
   if(Math.abs(o.x-X-256)>770||Math.abs(o.y-Y-256)>770)continue
   const id=o.id
   let state=913+id*17
   const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
   g.save();g.translate(o.x,o.y)
   function ellipse(x,y,rx,ry,color,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill()
   }
   function wash(x,y,w,h,col){
    g.save();g.translate(x,y);g.scale(w,h)
    const l=g.createRadialGradient(0,0,0,0,0,1)
    l.addColorStop(0,col+'ed');l.addColorStop(.57,col+'c4');l.addColorStop(1,col+'00')
    g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
   }
   const painted=window.PaintedGround?.ready()   // the yard is already there
   if(!painted){
   g.globalAlpha=.81
   const soil=['#e3c488','#c7ab70','#baac91','#ba6441'][id]
   wash(0,0,462,378,['#a89e50','#496334','#928575','#a75234'][id])
   wash(1,-5,367,287,soil)
   for(let j=0;j<42;j++){
    let t=j*2.4,s=.58+rand()*.38
    wash(Math.cos(t)*274*s,Math.sin(t)*215*s,76+rand()*51,72+rand()*55,soil)
   }
   g.globalAlpha=1
   // Restore the road through the yard with a worn blend, using the real spur bearings.
   for(const path of w.spurs){
    const i=path.pts.indexOf(o)
    if(i<0)continue
    for(const next of [path.pts[i-1],path.pts[i+1]])if(next){
     g.save();g.rotate(Math.atan2(next.y-o.y,next.x-o.x))
     const l=g.createLinearGradient(0,-34,0,34)
     for(const [k,col] of [[0,'#edc88900'],[.36,'#f5d79f65'],[.63,'#ffdcac66'],[1,'#e6b47600']])l.addColorStop(k,col)
     g.fillStyle=l;g.fillRect(0,-34,399,68);g.restore()
    }
   }
   }
   if(id===3){
    // The low southern face follows the palisade and tapers off at each trail.
    // Tint a single offscreen sprite once, without filtering whole terrain tiles.
    if(!ridge&&props2.naturalWidth){
     ridge=SeaMemory.canvas()
     const [, ,rw,rh]=props2Rects.rock
     ridge.width=rw;ridge.height=rh
     const c=ridge.getContext('2d')
     sprite(c,'rock',rw/2,rh,rh,false)
     c.globalCompositeOperation='source-atop'
     c.fillStyle='#bf50287d';c.fillRect(0,0,rw,rh)
    }
    if(ridge){
     for(let row=0;row<3;row++){
      for(let x=-300+rand()*18;x<286;x+=row===2?12+rand()*30:22+rand()*13){
       if(Math.abs(x+192)<44)continue   // the road comes in through the gate
       const y=236+25*Math.sin(Math.PI*(x+300)/600)-.065*x
       const h=row===2?4+rand()*11:24+rand()*20
       const width=h*(1.35+rand()*.72),base=y+[14,33,39][row]+rand()*9
       g.globalAlpha=.58;wash(x,base-3,width*.74,12,'#59281d');g.globalAlpha=1
       g.save();g.translate(x,base);g.scale(rand()>.5?1:-1,1)
       g.drawImage(ridge,-width/2,-h,width,h);g.restore()
      }
     }
    }
    // Worn fighting circle with segmented stone curb and a low rope at the sides.
    ellipse(0,4,156,114,'#6d321da8');if(painted)PaintedGround.ring(g,0,0,155,114);else ellipse(0,0,155,114,'#e5b97f')
    for(let j=0;j<44;j++){
     const t=j*Math.PI/22
     g.beginPath();g.ellipse(0,0,151,110,0,t,t+.135)
     g.lineWidth=9;g.strokeStyle=j%3?'#a66a48':'#bb8155';g.stroke()
     g.beginPath();g.ellipse(0,-2,151,110,0,t,t+.132)
     g.strokeStyle='#ffdfab';g.lineWidth=2;g.stroke()
    }
    for(const t of [.7,3.77]){
     let prev
     for(let j=0;j<=6;j++){
      const a=t+j*.20,x=Math.cos(a)*157,y=Math.sin(a)*115
      if(prev){
       g.beginPath();g.moveTo(prev.x,prev.y-14);g.quadraticCurveTo((prev.x+x)/2,(prev.y+y)/2-6,x,y-14)
       g.lineWidth=2.2;g.strokeStyle='#65452b';g.stroke()
      }
      g.fillStyle='#6e4124';g.fillRect(x-3,y-19,6,19)
      ellipse(x,y-19,3.5,1.8,'#e4ba78');prev={x,y}
     }
    }
   }
   if(!painted)for(let j=0;j<1420;j++){
    const a=rand()*6.28,d=Math.sqrt(rand()),x=Math.cos(a)*d*340,y=Math.sin(a)*d*245
    const s=rand()
    ellipse(x,y,1+s*8,.4+s*2.2,j%3?'#76412016':'#fff7c931',(rand()-.5)*.6)
    if(j%13===0&&d>.48){
     ellipse(x,y,4,2.1,'#593e2b89');ellipse(x,y-1.5,3.8,1.7,'#b39971');ellipse(x-1,y-2.2,2.2,.9,'#ead7ae')
    }
   }
   // Little clusters start in the ochre transition, leaving the gates bare.
   for(let j=0;j<24;j++){
    const a=rand()*Math.PI*2,x=Math.cos(a)*(331+rand()*45),y=Math.sin(a)*(246+rand()*45)
    const road=w.spurs.some(s=>{
     const i=s.pts.indexOf(o)
     return i>=0&&[s.pts[i-1],s.pts[i+1]].some(v=>v&&((v.x-o.x)*x+(v.y-o.y)*y)>0&&Math.abs((v.x-o.x)*y-(v.y-o.y)*x)<53*dist(o,v))
    })
    if(road||o.pieces.some(p=>Math.hypot(p.x-o.x-x,p.y-o.y-y)<p.width*.5))continue
    sprite(g,j%3?'env_silvergrass':'fernrock',x,y,24+rand()*24,!!(j%2))
   }
   for(const p of o.pieces){
    const x=p.x-o.x,y=p.y-o.y,rx=p.width*.59
    g.save();g.translate(x,y);g.rotate(p.angle)
    if(p.side)g.rotate(Math.atan2(p.side[1],p.side[0]))
    const plant=p.key==='bamboo'||p.key==='sentry'
    if(p.key==='gate'){
     for(const sign of [-1,1])MountainRender.shadow(g,sign*p.width*.38,0,p.width*.32,p.size)
    }else if(p.key!=='spikes'){
     const base=p.side?Math.hypot(...p.side):p.width
     MountainRender.shadow(g,0,0,base,p.size)
    }
    g.globalAlpha=plant?.28:.33
    if(plant)wash(0,-11,rx,35,'#637029')
    g.globalAlpha=1
    g.restore()
   }
   g.restore()
  }
 }
 // One stand-alone piece, for places that are not one of the four camps.
 function piece(key,x,y,size,flip=false){
  const a=atlas[key]
  return a&&{kind:'fort-'+key,key,fort:true,x,y,size,width:size*a.w/a.h,flip,angle:0,site:-1}
 }
 return {piece,place,blocks,draw,body,cutout:unit=>atlas[unit],sizes,ground,images,impact}
})()
