// Level 1 presentation. All distances here are visual only.
const MountainRender=(()=>{
 const cache=new WeakMap()
 const wildlife=new Set(['pheasant','hare','heron','duck','kingfisher','rivercrab','civet','deer','owl'])
 function surface(w,h){
  const s=SeaMemory.canvas()
  s.width=w;s.height=h
  return s
 }
 // Cut out only the requested static cell. Never read a character sheet or
 // run a colour key on the composed game. Snow, fire and blossom highlights
 // keep their opaque whites. The fence sheet has ivory paper between slats.
 function cutout(img,id,x,y,w,h){
  let cells=cache.get(img)
  if(!cells){cells=new Map();cache.set(img,cells)}
  if(cells.has(id))return cells.get(id)
  // Work on a sheet kept in plain memory: reading pixels back from the graphics chip stalls the game.
  const tile=surface(w,h),raw=document.createElement('canvas');raw.width=w;raw.height=h
  const g=raw.getContext('2d',{willReadFrequently:true})
  g.drawImage(img,x,y,w,h,0,0,w,h)
  const pixels=g.getImageData(0,0,w,h),p=pixels.data
  const ivory=/fence|barricade|spikes|^pal$|^cage$|^rope$|^rack$/.test(id)
  const plant=/^(env_)?(cherry|redpine|dwarfpine|peach|pine|juniper|cypress|willow|bamboogrove|bamboo|jujube|wisteriarock|mossboulder|cliffedge|graniterock|terracewall)$/.test(id)
  const preserve=/^snow_|^home_|fire$|^pot$|^brazier$|^forge$|^lantern$|^camp3$|^lichen$|^env_petals$/.test(id)||id===5
  for(let j=0;j<p.length;j+=4){
   const a=p[j+3]
   if(!a)continue
   const r=p[j],b=p[j+2],lo=Math.min(r,p[j+1],b),spread=Math.max(r,p[j+1],b)-lo
   const pinkBlossom=(r-p[j+1]>8||r-b>12)&&r>180
   const gap=!pinkBlossom&&(lo>236&&spread<16||ivory&&lo>204&&spread<34&&r>220)
   const yFrac=j/(w*h*4)
   if(!preserve&&gap){
    p[j+3]=0
   }else if((plant||ivory)&&!preserve&&!pinkBlossom&&yFrac>.76&&lo>138&&spread<52&&(p[j+1]>145||(r>152&&b>148))){
    // Dissolve pale painted ground skirts at tree roots & fence bases without touching pink blossoms.
    const fade=Math.min(1,(yFrac-.76)*8.5)*Math.min(1,(lo-138)/42)
    p[j+3]=Math.round(a*(1-fade))
   }else if(a<252&&lo>178&&spread<36&&!pinkBlossom){
    // Partially transparent pixels can still carry a white matte.
    const matte=(255-a)*.8
    for(let k=j;k<j+3;k++)p[k]=(p[k]-matte)*255/(255-matte)
    p[j+3]=a*(.45+.55*a/255)
   }
  }
  if(!preserve){
   const row=w*4
   for(let i=1;i<h-1;i++)for(let j=i*row+4;j<(i+1)*row-4;j+=4){
    if(!p[j+3]||p[j]<176||p[j+1]<171||p[j+2]<155)continue
    if(p[j-1]&&p[j+7]&&p[j-row+3]&&p[j+row+3])continue
    if(Math.abs(p[j]-p[j+2])>45)continue
    p[j+3]*=.58
    p[j]*=.8;p[j+1]*=.8;p[j+2]*=.8
   }
  }
  tile.getContext('2d').putImageData(pixels,0,0);cells.set(id,tile)
  return tile
 }
 function stamp(center,mid){
  const s=surface(128,128),g=s.getContext('2d'),v=g.createRadialGradient(64,64,0,64,64,64)
  v.addColorStop(0,center);v.addColorStop(.53,mid);v.addColorStop(1,'rgba(38,34,22,0)')
  g.fillStyle=v;g.fillRect(0,0,128,128)
  return s
 }
 const footprint=stamp('rgba(38,34,22,.32)','rgba(38,34,22,.15)')
 const fog=stamp('#eef7fc66','#eef7fc33'),cloud=stamp('#18262c22','#18262c11')
 function shadow(g,x,y,w,h){
  const rx=w*.51,ry=Math.max(2,Math.min(h*.16,w*.155))
  g.drawImage(footprint,x-rx,y-ry*1.24,rx*2,ry*2)
 }
 function prop(g,img,id,sx,sy,sw,sh,x,y,w,h,flip){
  const tile=cutout(img,id,sx,sy,sw,sh)
  if(id!=='env_petals'&&id!=='snow_yardside')shadow(g,x,y,w,h)
  if(flip){g.save();g.translate(x,0);g.scale(-1,1);x=0}
  g.drawImage(tile,x-w/2,y-h,w,h)
  if(flip)g.restore()
 }
 function beamStamp(on){
  const s=surface(140,210),g=s.getContext('2d')
  // Feather the sides independently at every height. Both ends fade to zero.
  for(let j=0;j<210;j++){
   const t=j/210,r=16+53*(1-t),a=Math.sin(Math.PI*t)**.74*(.18+.35*t)
   const v=g.createLinearGradient(70-r,0,70+r,0)
   v.addColorStop(0,'transparent');v.addColorStop(.5,on?'#84ffe4':'#ffde85');v.addColorStop(1,'transparent')
   g.globalAlpha=a;g.fillStyle=v;g.fillRect(0,j,140,1)
  }
  return s
 }
 const beams=[beamStamp(false),beamStamp(true)]
 function shrine(g,x,y,on){
  g.save();g.globalCompositeOperation='screen'
  g.drawImage(beams[+on],x-70,y-203)
  g.globalAlpha=on?.6:.38
  g.drawImage(on?spiritLight:goldLight,x-60,y-63,120,120)
  g.restore()
 }
 // Stable, independent start phases avoid diagonal rows when the screen widens.
 const phaseX=new Float32Array(1024),phaseY=new Float32Array(1024)
 let seed=9731
 for(let i=0;i<phaseX.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;phaseX[i]=seed/4294967296
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;phaseY[i]=seed/4294967296
 }
 const wrap=(x,n)=>x-n*Math.floor(x/n)
 // Speed: a flake or petal is a small picture, not a shape. Shapes spread over the whole screen are slow on graphics chips.
 function dot(col,rx,ry){const s=surface(24,24),g=s.getContext('2d');g.fillStyle=col;g.beginPath();g.ellipse(12,12,rx,ry,0,0,7);g.fill();return s}
 const flake=dot('#f8fcff',10,10),petals={},petalOf=(col,ry)=>petals[col+ry]||=dot(col,10,ry)
 // Drifting petals and snowflakes. The clouds and mist are in veil().
 function weather(g,r,b,W,H){
  const t=r.time,period=t%95,front=Math.max(0,Math.min(1,(period-70)/4,(95-period)/4))
  const snow=b?.snow||0,density=Math.min(4,Math.max(1,W*H/360000))
  const x0=r.px,y0=r.py
  g.globalAlpha=1
  const blossom=b?.detail==='blossom'||b?.detail==='petals'
  const dust=fieldTheme(r.land.id,x0,y0)[3]+'cc'
  for(let i=0;i<(blossom?39:25)*density;i++){
   const petal=blossom&&i%3===0
   const x=wrap(phaseX[i+300]*(W+12)+t*(13+i%5)+Math.sin(i+t)*9-x0*.35,W+12)-6
   const y=wrap(phaseY[i+300]*(H+12)+t*(18+i%7)-y0*.4,H+12)-6
   const s=(petal?3.2:2.8)/10,a=i+t,q=petal?petalOf(i%2?'#f8bfd0aa':'#fff2f6bb',5):petalOf(dust,4.3)
   g.save();g.translate(x,y);g.rotate(a);g.drawImage(q,-12*s,-12*s,24*s,24*s);g.restore()
  }
  if(!front&&snow<.35)return
  const flurry=snow>=.35
  if(!flurry){
   g.strokeStyle='#d2e6ff';g.globalAlpha=.45*front;g.lineWidth=1.2;g.beginPath()
   for(let i=0;i<90*density;i++){
    const x=wrap(phaseX[i]*(W+20)+t*60-x0*.2,W+20)-10,y=wrap(phaseY[i]*(H+40)+t*620,H+40)-20
    g.moveTo(x,y);g.lineTo(x-5,y+16)
   }
   g.stroke()
  }
  if(!snow)return
  const count=(flurry?55+snow*95+front*55:24)*density
  for(let z=0;z<3;z++){
   const speed=(z===0?28:z===1?52:82)+front*32,rad=1.1+z*.82
   g.globalAlpha=flurry?Math.min(1,snow*.82+front*.38)*(.45+z*.21):.4*front
   for(let i=z;i<count;i+=3){
    const sway=Math.sin(t*(1.1+z*.45)+i*1.9)*(10+z*8)
    const x=wrap(phaseX[i]*(W+12)-(16+z*12+front*26)*t+sway-x0*(.16+z*.08),W+12)-6
    const y=wrap(phaseY[i]*(H+12)+t*speed-y0*(.12+z*.05),H+12)-6
    g.drawImage(flake,x-rad*1.2,y-rad*1.2,rad*2.4,rad*2.4)
   }
  }
 }
 // The soft layers, on a small sheet: clouds, mist and the pale air of a snowfall.
 function mistInto(g,r,b,W,H){
  const t=r.time,period=t%95,front=Math.max(0,Math.min(1,(period-70)/4,(95-period)/4))
  const snow=b?.snow||0,density=Math.min(4,Math.max(1,W*H/360000)),x0=r.px,y0=r.py
  if(!trailNight()){
   g.globalAlpha=.83
   for(let i=0;i<3*density;i++){
    const rx=120+i%3*34,ry=58+i%3*16
    const x=wrap(i*211+t*(7+i%3*1.8)-x0*.24,W+2*rx)-rx
    const y=wrap(i*163+t*(3+i%3*.8)-y0*.2,H+2*ry)-ry
    g.drawImage(cloud,x-rx,y-ry,2*rx,2*ry)
   }
  }
  if(b?.mist>0){
   g.globalAlpha=Math.min(1,b.mist*.58)
   for(let i=0;i<8*density;i++){
    const rx=96+i%8*14,ry=22+i%8*3.5
    const x=wrap(i*157+t*(11+i%8*2)-x0*.2,W+2*rx)-rx
    const y=wrap(i*79-y0*.14,H+2*ry)-ry
    g.drawImage(fog,x-rx,y-ry,rx*2,ry*2)
   }
  }
  if(!front&&snow<.35){g.globalAlpha=1;return}
  const flurry=snow>=.35
  g.fillStyle=flurry?'#daeaf8':'#283c55'
  g.globalAlpha=flurry?snow*.12+front*.10:.22*front;g.fillRect(0,0,W,H)
  g.globalAlpha=1
 }
 // Screen-space passes are independent of arena shake, the legacy 400-unit
 // camera origin and any world translation. One radial wash includes vignette.
 const VEIL=4,veil=surface(1,1)
 const wash=surface(1,1),shade=wash.getContext('2d')
 let prevColor,prevAlpha,prevY,prevScale,prevW,prevH,prevTravel
 function sky(g,r,cy,mix){
  const W=g.canvas.width,H=g.canvas.height,s=gameHUD.scale
  g.save();g.resetTransform()
  if(!r.subzone){
   g.save();g.scale(s,s)
   weather(g,r,r.land.biomeOf?.(r.px,r.py),W/s,H/s)
   g.restore()
  }
  // Cache the tint at native resolution on phones. Cap the scratch
  // buffer on larger screens, with a one-texel gutter for interpolation.
  const d=Math.max(1,Math.sqrt(W*H/2100000))
  const alpha=Math.round(mix(4)*1000)/1000,rgb=alpha?[1,2,3].map(k=>Math.round(mix(k))).join(','):'23,28,50'
  if(prevTravel!==!!r.travel||prevColor!==rgb||prevAlpha!==alpha||prevY!==cy||prevW!==W||prevH!==H||prevScale!==s){
   prevTravel=!!r.travel;prevColor=rgb;prevAlpha=alpha;prevY=cy;prevW=W;prevH=H;prevScale=s
   const w=Math.ceil(W/d)+2,h=Math.ceil(H/d)+2
   if(wash.width!==w||wash.height!==h){wash.width=w;wash.height=h}
   const x=W*.5/d+1,y=(cy-29)*s/d+1,outer=Math.hypot(x,Math.max(y,h-y))
   const tint=shade.createRadialGradient(x,y,0,x,y,outer)
   tint.addColorStop(0,'rgba('+rgb+','+alpha*.24+')')
   tint.addColorStop(Math.min(.68,(r.travel?126:166)*s/d/outer),'rgba('+rgb+','+alpha+')')
   tint.addColorStop(.74,'rgba('+rgb+','+alpha+')')
   const edge=alpha+.13*(1-alpha)
   const color=[1,2,3].map(k=>Math.round((mix(k)*alpha*.87+[0,23,28,50][k]*.13)/edge)).join(',')
   tint.addColorStop(1,'rgba('+color+','+edge+')')
   shade.clearRect(0,0,w,h);shade.fillStyle=tint;shade.fillRect(0,0,w,h)
  }
  const biome=r.land.biomeOf?.(r.px,r.py)
  if(d===1){   // phone-sized screens: straight on
   if(!r.subzone){g.save();g.scale(s,s);mistInto(g,r,biome,W/s,H/s);g.restore()}
   g.drawImage(wash,-1,-1);g.restore();return
  }
  // Clouds, mist and the sky's tint go on in one go, from a sheet VEIL times smaller. All of it is soft, so it looks the same.
  const vw=Math.ceil(W/VEIL)+2,vh=Math.ceil(H/VEIL)+2,v=veil.getContext('2d')
  if(veil.width!==vw||veil.height!==vh){veil.width=vw;veil.height=vh}else v.clearRect(0,0,vw,vh)
  v.save();v.translate(1,1);v.scale(1/VEIL,1/VEIL)
  if(!r.subzone){v.save();v.scale(s,s);mistInto(v,r,biome,W/s,H/s);v.restore()}
  v.drawImage(wash,-d,-d,wash.width*d,wash.height*d);v.restore()
  g.imageSmoothingEnabled=true;g.drawImage(veil,-VEIL,-VEIL,vw*VEIL,vh*VEIL)
  g.restore()
 }
 return {cutout,prop,shadow,shrine,sky,wildlife}
})()
