// World-anchored habitats. Stream only the floors within a short swim of the camera.
function SeaFloor(g,first,sites,image,props,reef){
 const art=[first],loading=new Set(),retry=[]
 first=null
 let disposed=false,px=sites[0].x,py=sites[0].y
 const range=i=>Math.hypot(px-sites[i].x,py-sites[i].y)
 function release(){
  disposed=true;art.length=0
 }
 async function fetchBed(i){
  loading.add(i)
  try{
   const floor=await image('art/seabed-d'+(i+1)+'.webp')
   if(!disposed)art[i]=floor
  }catch{
   // Keep the continuous sea bed playable if a request is interrupted.
   retry[i]=performance.now()+5000
  }finally{loading.delete(i)}
 }
 const beds=[
  [520,1040,-505],[614,1228,-614],[562,1124,-562],
  [654,1308,-654],[558,1116,-558],[565,1130,-538]
 ]
 function patch(i,l,b,w,h){
  const [sw,sh,off]=beds[i],x=sites[i].x-sw/2,y=sites[i].y+off
  const gap=Math.max(l-x-sw,x-l-w,b-y-sh,y-b-h)
  if(gap>1650&&art[i]){art[i].removeAttribute('src');art[i]=null}
  if(!art[i]){
   if(gap<1200&&!loading.has(i)&&!(retry[i]>performance.now()))fetchBed(i)
   return
  }
  if(x+sw<l||x>l+w||y+sh<b||y>b+h)return
  // One texel per physical pixel at 2x. Avoid fractional camera shimmer.
  const d=g.getTransform().a
  g.drawImage(art[i],l+Math.round((x-l)*d)/d,b+Math.round((y-b)*d)/d,sw,sh)
 }
 function reefBed(l,b,w,h){
  // Staggered ambient detail wraps the whole sea, including the currents between sites.
  const size=650
  g.save()
  g.globalAlpha=.78
  for(let i=Math.floor(l/size);i*size<l+w;i++)for(let j=Math.floor(b/size);j*size<b+h;j++){
   g.save()
   g.translate((i+(i&1))*size,(j+(j&1))*size)
   g.scale(i&1?-1:1,j&1?-1:1)
   g.drawImage(reef,0,0,size+1,size+1)
   g.restore()
  }
  g.restore()
 }
 function plant(x,y,h,strength){
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=strength*.74
  g.drawImage(spark,x-h*.54,y-h,h,h)
  g.restore()
 }
 function floor(l,b,w,h){
  for(let i=0;i<4;i++)patch(i,l,b,w,h)
 }
 function court(l,b,w,h){
  patch(4,l,b,w,h);patch(5,l,b,w,h)
 }
 // Small cached sprites and a periodic refraction map, generated once per trip.
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos
 function bake(w,h,fn){
  const el=SeaMemory.canvas();el.width=w;el.height=h
  fn(el.getContext('2d'));return el
 }
 const lens=bake(384,384,c=>{
  const field=c.createImageData(384,384),p=field.data
  for(let row=0,j=0;row<384;row++)for(let col=0;col<384;col++,j+=4){
   const x=col*tau/384,y=row*tau/384
   const a=x+.11*sin(3*y+x)+.036*sin(7*y-3*x)
   const b=y+.14*sin(2*x-2*y)+.045*sin(6*x+5*y)
   const v=cos(6*a-3*b)+sin(5*b+2*a)+.65*sin(3*a+6*b)
   p[j]=247;p[j+1]=255;p[j+2]=194
   p[j+3]=(45+30*cos(a-b))*(1/(1+85*v*v)+.34/(1+7*v*v))
  }
  c.putImageData(field,0,0)
 })
 const pattern=g.createPattern(lens,'repeat')
 const beam=bake(300,340,c=>{
  c.transform(1,0,.52,1,0,0)
  const v=c.createLinearGradient(0,0,119,0)
  for(const [x,n] of [[0,0],[.16,.45],[.23,.09],[.28,.55],[.32,.02],[.6,.36],[.76,.05],[.85,.22],[1,0]])v.addColorStop(x,'rgba(255,244,184,'+n+')')
  c.fillStyle=v;c.fillRect(0,0,119,340)
  c.globalCompositeOperation='destination-in'
  const f=c.createLinearGradient(0,0,0,340)
  f.addColorStop(0,'transparent');f.addColorStop(.25,'white');f.addColorStop(1,'transparent')
  c.fillStyle=f;c.fillRect(0,0,120,340)
 })
 function glow(color){
  return bake(80,80,c=>{
   const v=c.createRadialGradient(40,40,0,40,40,40)
   v.addColorStop(0,color);v.addColorStop(1,'transparent')
   c.fillStyle=v;c.fillRect(0,0,80,80)
  })
 }
 const sand=glow('#ffe3a0'),spark=glow('#8cfbff'),lava=glow('#ff7719')
 const fish=bake(64,24,c=>{
  c.fillStyle='#013447'
  c.fill(new Path2D('M 63 11 Q 50 -2 30 6 L 18 3 L 24 8 L 16 11 L 2 2 L 5 12 L 2 22 L 16 13 L 32 17 L 27 22 L 43 18 Q 56 18 63 11'))
 })
 const print=bake(30,38,c=>{
  c.fillStyle='#714927a8'
  for(const [x,y,r] of [[15,23,8],[6,13,2.8],[12,9,3],[19,9,3],[25,12,2.6]]){
   c.beginPath();c.ellipse(x,y,r,r*1.18,0,0,tau);c.fill()
  }
 })
 // Keep ripple coordinates in world space. A second current crosses the first slowly.
 function refract(t,l,b,w,h,strength,first=0,end=2){
  g.save();g.globalCompositeOperation='screen';g.fillStyle=pattern
  for(let j=first;j<end;j++){
   const k=j?1.39:1.05,dx=sin(t*.63+j)*11+(j?-5:8)*t,dy=cos(t*.51-j)*9+t*(j?7:4)
   g.save();g.translate(dx,dy);g.scale(k,k*.73)
   g.globalAlpha=strength*(.61+.23*sin(t*1.45+j*3))
   g.fillRect((l-dx)/k,(b-dy)/(k*.73),w/k,h/(k*.73))
   g.restore()
  }
  g.restore()
 }
 function light(t,l,b,w,h){
  const deep=Math.max(0,1-Math.min(range(3),range(5))/2800)
  refract(t,l,b,w,h,.93-deep*.68,0,1)
  g.save()
  // Shadows are under the actors. Screen-wide drift is continuous while the camera moves.
  const dx=l-180+((t*32-l+140)%(w+380)+w+380)%(w+380)
  const dy=b+h*.22+sin(t*.46)*24
  g.globalAlpha=.26
  for(let i=0;i<9;i++){
   const len=16+(i*13)%12
   g.drawImage(fish,dx-(i%4)*27+sin(i*17+t)*16,dy+(i*37)%86+sin(i+t*2)*4,len,len*.38)
  }
  g.restore()
 }
 function water(t,l,b,w,h){
  // The second existing caustic pass crosses the architecture as well as the stone.
  const deep=Math.max(0,1-Math.min(range(3),range(5))/2800)
  refract(t,l,b,w,h,.93-deep*.68,1,2)
  g.save();g.globalCompositeOperation='screen'
  for(let i=0;i<sites.length;i++){
   const {x,y}=sites[i]
   if(x<l-670||x>l+w+670||y<b-750||y>b+h+750)continue
   if(i===3){
    for(const [u,v] of [[-128,-66],[137,-134],[125,163],[-151,322]]){
     g.globalAlpha=.51+.17*sin(3*t+u)
     g.drawImage(lava,x+u-71,y+v-86,142,160)
     for(let j=0;j<9;j++){
      const phase=(t*.49+j*.372)%1
      g.globalAlpha=.8*sin(phase*Math.PI)
      g.drawImage(sand,x+u+sin(j*7+t)*13,y+v-phase*90,6,6)
     }
    }
   }else{
    g.globalAlpha=(i===5?.24:.52)+.09*cos(t)
    g.drawImage(beam,x-380+sin(t*.47)*34,y-640,604,724)
    if(i===2)for(const [u,v] of [[-110,-32],[114,-31],[-115,116],[130,117]]){
     g.globalAlpha=.47+.22*sin(t*1.6+u)
     g.drawImage(spark,x+u-52,y+v-51,104,104)
    }
    if(i===5){
     g.globalAlpha=.4+.16*sin(t*2.4)
     g.drawImage(sand,x-150,y-186,300,212)
     for(let j=0;j<26;j++){
      const r=122+(j%3)*21,a=j*2.4+t*.16
      g.globalAlpha=.5+.45*sin(j*7+t*2)
      g.drawImage(sand,x+cos(a)*r-7,y-25+sin(a)*r-7,14,14)
     }
    }
   }
  }
  const eddy=sites[0]
  if(range(0)<w+h){
   for(let i=0;i<3;i++){
    const u=(t*.42+i/3)%1
    g.globalAlpha=.33*sin(u*Math.PI)
    g.strokeStyle='#cefff1';g.lineWidth=1
    g.beginPath();g.ellipse(eddy.x,eddy.y+12,97+37*u,64+24*u,sin(t*.62)*.048,0,tau);g.stroke()
   }
  }
  g.restore()
 }
 // Reuse the same few marks for a wake. No footprints on stone, currents or in the eddy.
 const marks=Array.from({length:10},()=>({age:2}))
 let count=0,travel=0
 function move(p,dt){
  for(const m of marks)m.age+=dt
  const dx=p.x-px,dy=p.y-py,dist=Math.hypot(dx,dy)
  px=p.x;py=p.y
  if(!dist||dist>285*dt){travel=0;return}
  travel+=dist
  if(travel<19)return
  travel-=19
  const m=marks[count++%marks.length],sign=count%2?1:-1
  m.x=px-(dx*7+dy*sign*6)/dist;m.y=py+8+(dx*sign*6-dy*7)/dist
  m.angle=Math.atan2(dy,dx)+Math.PI/2;m.age=0
  const atGate=Math.abs(px-sites[0].x)<83&&py<sites[0].y-96
  const inEddy=Math.hypot(px-sites[0].x,(py-sites[0].y)*1.42)<115
  m.sand=(range(0)<570&&!atGate&&!inEddy)||(range(1)<500&&Math.abs(px-sites[1].x)>80)||(range(2)<540&&Math.abs(px-sites[2].x)>105)
  m.jade=range(5)<480||range(4)<480||(atGate&&range(0)<500)
 }
 function trail(){
  g.save()
  for(const m of marks){
   if(m.age>=1.5)continue
   const u=m.age/1.5,f=1-u
   if(m.sand){
    g.save();g.translate(m.x,m.y);g.rotate(m.angle);g.globalAlpha=f
    g.drawImage(print,-6,-7,12,15);g.restore()
   }
   if(m.jade){
    g.globalAlpha=.75*f;g.strokeStyle='#fff3b3';g.lineWidth=1.25
    g.beginPath();g.ellipse(m.x,m.y,6+u*29,3+u*13,0,0,tau);g.stroke()
   }
   if(u>.75)continue
   const size=21+41*u
   g.globalAlpha=f*.65
   g.drawImage(m.sand?sand:spark,m.x-size*.5,m.y-19*u-size*.3,size,size*.57)
   for(let j=0;j<5;j++){
    const x=m.x+sin(m.x+14*j)*(4+25*u),y=m.y-u*(23+12*j)-3
    if(j===0){
     g.strokeStyle='#dfffff';g.lineWidth=.85
     g.beginPath();g.arc(x,y,1.7+u*2,0,tau);g.stroke()
    }else{
     g.fillStyle=j%2?'#dfffff':'#68ffe5';g.fillRect(x,y,1.9,1.9)
    }
   }
  }
  g.restore()
 }
 // Local color and illumination follow each room's painted landmarks.
 const lamps=[
  [[97,257],[307,257],[136,168],[264,168]],
  [[94,234],[304,234],[200,67],[344,328]],
  [[98,207],[291,207],[32,550],[366,550]],
  [[208,107],[61,192],[361,192]],
  [[68,241],[318,236],[74,476],[322,482]],
  [[47,139],[353,139],[79,389],[322,389],[41,529],[359,529]]
 ]
 function interior(id,t,economy){
  g.save()
  refract(t,0,0,400,800,[.49,.45,.17,.24,.56,.43][id],economy?1:0,2)
  g.globalCompositeOperation='screen'
  const points=lamps[id]
  for(const [x,y] of points){
   g.globalAlpha=.30+.085*sin(t*4+x)+.045*sin(t*9-y)
   g.drawImage(id===2?lava:id===3||id===5?spark:sand,x-67,y-65,134,130)
   g.globalAlpha*=.64
   g.drawImage(sand,x-30,y+24,60,127)
  }
  if(id===0){
   for(const x of [97,307])for(let j=0;j<3;j++){
    const u=(t*.62+j/3)%1
    g.globalAlpha=.76*(1-u);g.strokeStyle='#e5ffff';g.lineWidth=1.2
    g.beginPath();g.ellipse(x,276,7+u*31,2+u*9,0,0,tau);g.stroke()
   }
  }
  if(id===1){
   for(let j=0;j<2;j++){
    const y=690-(t*49+300*j)%600
    g.globalAlpha=.29*sin(Math.PI*(690-y)/600)
    for(const a of [-1,1])g.drawImage(sand,200+a*(54+y*.081)-20,y,40,143)
   }
  }
  if(id===3)for(let i=0;i<16;i++){
   const y=720-(t*15+i*119)%620
   g.globalAlpha=.65+.27*sin(i+t*2)
   g.drawImage(spark,22+i*113%348+8*sin(t+i),y,13,13)
  }
  if(id===4){
   g.globalCompositeOperation='source-over'
   for(let i=0;i<13;i++){
    const y=790-((t*13+i*193)%780),x=20+i*107%350+24*sin(t*.67+i)
    g.fillStyle=i%2?'#ffab99':'#ffdddb';g.globalAlpha=.84
    g.beginPath();g.ellipse(x,y,3.4,1.6,t+i*3.7,0,tau);g.fill()
   }
  }
  if(id===5){
   g.globalAlpha=.28
   g.drawImage(beam,-138+sin(t*.32)*60,-78,565,704)
   g.globalCompositeOperation='source-over'
   for(let i=0;i<7;i++){
    const x=(t*21+i*17)%600-126
    if(x<31||x>370)continue
    g.globalAlpha=.58
    g.drawImage(fish,x,72+sin(i*33+t)*18+i*4,20,8)
   }
  }
  g.restore()
 }
 // A feathered fragment of the vent art avoids rectangular crop edges.
 const cone=bake(316,291,c=>{
  c.drawImage(props,420,831,316,291,0,0,316,291)
  c.globalCompositeOperation='destination-in'
  const mask=c.createRadialGradient(146,138,54,146,138,145)
  mask.addColorStop(0,'white');mask.addColorStop(.5,'white');mask.addColorStop(1,'transparent')
  c.fillStyle=mask;c.fillRect(0,0,316,291)
 })
 function fumarole(x,y,w){
  g.save();g.translate(x,y);g.scale(x<sites[3].x||y<sites[3].y?-1:1,1)
  g.drawImage(cone,-w*.6,-w,w*1.2,w*1.1);g.restore()
 }
 return {release,plant,reefBed,floor,court,light,water,move,trail,interior,fumarole}
}
