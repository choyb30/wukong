// Painted ground for all of Map 1: grass, frost, snow, roads and yards in the style of Mount Lingtai.
// Art: tools/build-painted-ground.py. Used by foothills (app.js) in place of the older blurry ground.
window.PaintedGround=(()=>{
 // ===== GROUND TUNING =====
 const SCALE=.5                 // map units per pixel of the paintings: .5 is as sharp as an iPhone can show
 const ROAD=[40,29]             // half the width of the main road and of side roads
 const WANDER=[7,4]             // how far a road's edge wanders: long bends, small bites
 const JOIN=58                  // how roundly roads run into yards and each other
 const RIM=7                    // width of the darker earth along the edge
 const INK='#54401fcc',INK_WIDTH=2.6
 const RIM_EARTH='#a9753f'      // laid thinly over the earth to make the rim
 const MOSS=.34                 // share of the edge that has lit moss on it
 const TUFTS=.42                // how often grass blades stand over the edge
 const FLECKS=9                 // extra blades, flowers and pebbles in each 128 square of grass
 const CLUMPS=[190,.22]         // how wide their clumps are, and how rare (-1 everywhere, 1 nowhere); the rest of the grass stays calm
 // =========================
 // Pictures that arrive late: the ground is painted again, in steps.
 const load=src=>{const i=SeaMemory.image();i.onload=()=>{if(ready()&&run?.land?.wild&&!run.ravine)repaintGround(run.land,()=>true)};i.src=src;return i}
 const pics=['tex-lawn','tex-earth','ground-moss','tex-frost','tex-snowfield','tex-paving'].map(n=>load('art/'+n+'.webp')),[lawn,earth,moss,frost,snowfield,paving]=pics
 const TUFT=[[0,230,130],[234,210,110],[448,260,125],[712,115,120],[831,160,175],[995,215,165],[1214,250,95]]
 const ready=()=>pics.every(i=>i.naturalWidth)
 // The four grounds of the mountain. `road` is its surface, `deep` a colour laid over it, `rim` the darker edge.
 const LOOKS={
  earth:{ground:lawn,road:earth,rim:RIM_EARTH,ink:INK,shade:'#2f4d20'},
  gorge:{ground:lawn,dark:'#8fb9b4',road:earth,deep:'#d6c79c',rim:'#7d5a34',ink:'#40351ccc',shade:'#1d3a1c'},
  'Pine Terrace':{ground:frost,road:paving,rim:'#5d6562',ink:'#3a4340cc',shade:'#33503f',cold:true},
  'Northern Ravine':{ground:snowfield,road:snowfield,deep:'#e2d6c4',rim:'#94867a',ink:'#776b60b8',shade:'#6f8ba8',cold:true,snow:true}
 }
 // How much of a tile a ground covers: 0 none, 1 all, .5 some.
 function share(name,X,Y){
  if(!MountainBorders.touches(name,X,Y))return 0
  const f=MountainBorders.WEIGHT[name];for(let j=0;j<18;j++)for(let i=0;i<18;i++)if(f(X-24+i*33,Y-24+j*33)<1)return .5
  return 1
 }
 function grounds(X,Y){
  let list=[['earth',1]]
  for(const n of ['gorge','Pine Terrace','Northern Ravine']){const s=share(n,X,Y);if(s===1)list=[[n,1]];else if(s)list.push([n,s])}
  return list
 }
 // Runs `paint` for every ground on a tile. One that covers only a part is painted aside and cut along its border.
 let aside=null
 function* each(g,X,Y,paint){
  for(const [n,s] of grounds(X,Y)){
   if(s===1){yield* paint(g,LOOKS[n]);continue}
   aside??=SeaMemory.canvas();const K=TILE_SHARP;if(aside.width!==512*K)aside.width=aside.height=512*K
   const q=aside.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,512*K,512*K)
   q.setTransform(K,0,0,K,-X*K,-Y*K);yield* paint(q,LOOKS[n]);MountainBorders.mask(q,n,X,Y,K);g.drawImage(aside,X,Y,512,512);yield
  }
 }
 function lookAt(x,y){
  const W=MountainBorders.WEIGHT;for(const n of ['Northern Ravine','Pine Terrace','gorge'])if(W[n](x,y)>.5)return LOOKS[n]
  return LOOKS.earth
 }
 function hash(a,b,c=0){let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 // Smooth noise from -1 to 1 over the map, for edges that wander.
 const drift=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y),e=t=>t*t*(3-2*t),u=e(x-i),v=e(y-j);return ((hash(i,j,k)*(1-u)+hash(i+1,j,k)*u)*(1-v)+(hash(i,j+1,k)*(1-u)+hash(i+1,j+1,k)*u)*v)*2-1}
 function fill(g,img){const p=g.createPattern(img,'repeat');p.setTransform(new DOMMatrix([SCALE,0,0,SCALE,0,0]));return p}

 // ----- the shape of roads and yards on one tile. Every point of a fine grid gets its distance to the nearest
 // edge; roads and yards that meet melt into each other (JOIN), so corners are round however they cross.
 // The grid lies on the map, not on the tile, so neighbouring tiles always agree.
 const STEP=6,EDGE=54,N=Math.ceil((512+EDGE*2)/STEP)+2   // EDGE: moss on a neighbouring tile's road can reach this far
 const F=new Float32Array(N*N)
 function near(w,X,Y){
  const M=EDGE+JOIN+50,out=[]
  w.bankRoutes.forEach((q,k)=>{
   const l=[];for(let i=1;i<q.pts.length;i++){
    const a=q.pts[i-1],b=q.pts[i]
    if(Math.max(a.x,b.x)<X-M||Math.min(a.x,b.x)>X+512+M||Math.max(a.y,b.y)<Y-M||Math.min(a.y,b.y)>Y+512+M)continue
    const x=b.x-a.x,y=b.y-a.y;l.push([a.x,a.y,x,y,x*x+y*y||1])
   }
   if(l.length)out.push({l,half:ROAD[q.spur?1:0]})
  })
  // At the foot and the head of cliff stairs the road is as wide as they are.
  for(const l of MountainLedge.list)for(const q of l.stairs||[])if(Math.abs(q.x-X-256)<q.len/2+256+M&&Math.abs(q.y-Y-256)<q.len/2+256+M)for(const k of [-1,1]){
   const c=Math.cos(q.a)*k,z=Math.sin(q.a)*k,d=q.len/2-8;out.push({l:[[q.x+c*d,q.y+z*d,c*34,z*34,34*34]],half:q.w/2-12})
  }
  for(const o of yards(w))if(Math.abs(o.x-X-256)<o.rx+256+M&&Math.abs(o.y-Y-256)<o.ry+256+M)out.push({o})
  return out
 }
 function* shape(w,X,Y,list){
  const x0=Math.floor((X-EDGE)/STEP)*STEP,y0=Math.floor((Y-EDGE)/STEP)*STEP,G=new Float32Array(N*N)   // its own numbers: another tile may be painted between two steps
  for(let j=0;j<N;j++){
   if(j%16===15)yield
   for(let i=0;i<N;i++){
    const x=x0+i*STEP,y=y0+j*STEP;let f=1e3
    for(const s of list){
     let d
     if(s.o){const u=(x-s.o.x)/s.o.rx,v=(y-s.o.y)/s.o.ry;d=(Math.hypot(u,v)-1)*Math.min(s.o.rx,s.o.ry)
      if(s.o.bank&&d<40){let m=1e9,at;for(const p of s.o.bank.pts){const n=(p.x-x)**2+(p.y-y)**2;if(n<m){m=n;at=p}}d=Math.max(d,SunkWater.RIVER.half+12-((x-at.x)*at.v-(y-at.y)*at.u)*s.o.bank.side)}}
     else{
      let m=1e9;for(const e of s.l){const p=x-e[0],q=y-e[1],t=Math.max(0,Math.min(1,(p*e[2]+q*e[3])/e[4])),r=p-e[2]*t,z=q-e[3]*t,n=r*r+z*z;if(n<m)m=n}
      d=Math.sqrt(m)-s.half
     }
     const h=Math.max(0,JOIN-Math.abs(f-d))/JOIN;f=Math.min(f,d)-h*h*JOIN/4
    }
    if(f<40)f+=WANDER[0]*drift(x/64,y/64,1)+WANDER[1]*drift(x/21,y/21,2)
    G[j*N+i]=f
   }
  }
  F.set(G);return [x0,y0]
 }
 // Outline and filling where the grid is below a level.
 function trace(x0,y0,level,rim){
  const area=new Path2D(),line=new Path2D(),P=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
  for(let j=0;j<N-1;j++){
   let from=-1
   for(let i=0;i<N;i++){
    const k=j*N+i,a=F[k]-level,b=i<N-1?F[k+1]-level:1,c=i<N-1?F[k+N+1]-level:1,d=F[k+N]-level
    if(i<N-1&&a<0&&b<0&&c<0&&d<0){if(from<0)from=i;continue}
    if(from>=0){area.rect(x0+from*STEP-.3,y0+j*STEP-.3,(i-from)*STEP+.6,STEP+.6);from=-1}
    if(i===N-1||a>=0&&b>=0&&c>=0&&d>=0)continue
    const v=[a,b,c,d],X=x0+i*STEP,Y=y0+j*STEP,at=[[X,Y],[X+STEP,Y],[X+STEP,Y+STEP],[X,Y+STEP]],cut=[];let n=0
    for(let e=0;e<4;e++){
     const o=(e+1)%4,p=at[e],q=at[o]
     if(v[e]<0){P[n++]=p[0];P[n++]=p[1]}
     if(v[e]<0!==v[o]<0){const t=v[e]/(v[e]-v[o]),x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;P[n++]=x;P[n++]=y;cut.push(x,y)}
    }
    for(let m=0;m<n;m+=2)m?area.lineTo(P[m],P[m+1]):area.moveTo(P[m],P[m+1]);area.closePath()
    for(let m=0;m+3<cut.length;m+=4){line.moveTo(cut[m],cut[m+1]);line.lineTo(cut[m+2],cut[m+3])}
    if(rim&&cut.length===4){const u=b+c-a-d,z=c+d-a-b,l=Math.hypot(u,z)||1;rim.push([(cut[0]+cut[2])/2,(cut[1]+cut[3])/2,u/l,z/l])}
   }
  }
  return {area,line}
 }
 // Every yard on the mountain: buildings, the village, camps and landmarks. A `tint` colours the earth of a camp.
 let known=null
 function yards(w){
  const look=window.MonkeyVillage?.look
  if(known?.w===w&&known.look===look)return known.list
  const list=[]
  if(w.campYard)list.push(w.campYard)
  for(const o of w.courts)list.push({x:o.x,y:o.y,rx:190,ry:132})
  if(w.yard)list.push({x:w.yard.x,y:w.yard.y,rx:236,ry:166})
  if(w.stone)list.push({x:w.stone.x,y:w.stone.y+44,rx:186,ry:142,ring:[132,92,20]})
  for(const [i,o] of (w.forts||[]).entries())list.push({x:o.x,y:o.y-4,rx:338,ry:264,tint:[null,'#6f6a3c40','#8f887a4c','#a8442a8c'][o.id??i]})
  list.push(...(window.MonkeyVillage?.yards?.(w)||[{x:w.village.x,y:w.village.y,rx:345,ry:240}]),...(w.peachValley?PeachValley.yards(w.peachValley):[]),...(w.gorge?.yards||[]))
  list.push(...PrayerShrines.yards(w))
  // A yard by the river stops at the top of its bank.
  if(w.riverLine)for(const o of list){
   const near=SunkWater.nearest(w.riverLine,o.x,o.y);if(near.d>o.rx+200)continue
   o.bank={pts:w.riverLine.filter(p=>Math.hypot(p.x-o.x,p.y-o.y)<o.rx+500),side:Math.sign((o.x-near.x)*near.v-(o.y-near.y)*near.u)||1}
  }
  known={w,look,list};return list
 }
 const own=()=>ready()

 // ----- painting
 function blades(g,x,y,R,col){
  g.strokeStyle=col;g.lineWidth=1;g.beginPath()
  const n=2+Math.floor(R*3);for(let i=0;i<n;i++){const u=x+i*2.6;g.moveTo(u,y);g.quadraticCurveTo(u+.3,y-3,u+(i-n/2)*1.1+1,y-4.5-((R*37+i*3)%3))}
  g.stroke()
 }
 function* meadow(g,X,Y){yield* each(g,X,Y,(q,L)=>field(q,L,X,Y))}
 function* field(g,L,X,Y){
  g.fillStyle=fill(g,L.ground);g.fillRect(X,Y,512,512)
  if(L.dark){g.globalCompositeOperation='multiply';g.fillStyle=L.dark;g.fillRect(X,Y,512,512);g.globalCompositeOperation='source-over'}
  yield
  // Broad, faint light and shade, so the painting never looks repeated.
  const tones=L.snow?['#7f9fc630','#ffffff50','#b9b6d828']:L.cold?['#4f7a7438','#eaf3fa50','#8f9a7a30']:L.dark?['#1c44304a','#8fae5a38','#7a6a3030']:['#2f6b3a3c','#a8b8443a','#c79a5226']
  for(let a=Math.floor(X/256)-1;a<X/256+3;a++)for(let b=Math.floor(Y/256)-1;b<Y/256+3;b++){
   const t=hash(a,b,1),x=(a+hash(a,b,2))*256,y=(b+hash(a,b,3))*256,r=150+hash(a,b,4)*150
   foothills.glow(g,x,y,r,r*.55,tones[t<.4?0:t<.75?1:2],hash(a,b,6)*.8-.4)
  }
  yield
  for(let a=Math.floor(X/128)-1;a<X/128+5;a++)for(let b=Math.floor(Y/128)-1;b<Y/128+5;b++)for(let k=0;k<(L.snow?2:L.cold?4:FLECKS);k++){
   const x=(a+hash(a,b,k*4+10))*128,y=(b+hash(a,b,k*4+11))*128,t=hash(a,b,k*4+12),q=hash(a,b,k*4+13)
   if(x<X-14||x>X+526||y<Y-14||y>Y+526)continue
   if(!L.cold&&drift(x/CLUMPS[0],y/CLUMPS[0],55)<CLUMPS[1])continue
   if(t<.62)blades(g,x,y,q,L.snow?'#8f6c3caa':L.cold?'#3f5c4caa':q<.7?'#22381acc':L.dark?'#a9c46a99':'#dfe48a99')
   else if(t<.9){
    if(L.cold)continue
    if(L.dark){leaf(g,x,y,q);if(q<.5)leaf(g,x+7+q*9,y+4-q*9,1-q);continue}
    g.fillStyle=q<.45?'#f7ef9e':q<.75?'#fffbe6':'#f0b6c2';for(let i=0;i<3+q*4;i++){g.beginPath();g.ellipse(x+hash(a+i,b,k+90)*18,y+hash(a,b+i,k+91)*9,1.7,1.2,0,0,7);g.fill()}
   }else stone(g,x,y,2.2+q*2.6)
  }
 }
 // A fallen bamboo leaf.
 function leaf(g,x,y,q){
  const a=q*6.28,l=5+q*4,c=Math.cos(a)*l,s=Math.sin(a)*l*.7
  g.fillStyle=q<.35?'#b8a552':q<.7?'#8fae4a':'#c8b878';g.strokeStyle='#2c3a1899';g.lineWidth=.7
  g.beginPath();g.moveTo(x-c,y-s);g.quadraticCurveTo(x-s*.45,y+c*.32,x+c,y+s);g.quadraticCurveTo(x+s*.25,y-c*.18,x-c,y-s);g.fill();g.stroke()
 }
 function stone(g,x,y,r){
  g.fillStyle='#2c4a2a55';g.beginPath();g.ellipse(x+1.5,y+r*.5,r*1.3,r*.6,0,0,7);g.fill()
  g.fillStyle='#a69f92';g.strokeStyle='#2b261f';g.lineWidth=.9;g.beginPath();g.ellipse(x,y,r*1.15,r*.8,.2,0,7);g.fill();g.stroke()
  g.fillStyle='#d3cab8';g.beginPath();g.ellipse(x-r*.25,y-r*.25,r*.6,r*.32,.2,0,7);g.fill()
 }
 function* trails(g,X,Y,w){
  const list=near(w,X,Y);if(!list.length)return
  const [x0,y0]=yield* shape(w,X,Y,list),rim=[],out=trace(x0,y0,0,rim),inner=trace(x0,y0,-RIM).area;if(!rim.length&&F[0]>0)return
  yield* each(g,X,Y,(q,L)=>surface(q,L,X,Y,list,out,inner))
  // Moss, blades and pebbles along the edge.
  let n=0
  const one=grounds(X,Y),only=one.length===1&&LOOKS[one[0][0]]
  const spans=[w.bridge,w.westBridge,...(w.footbridges||[])].filter(b=>b&&Math.abs(b.x-X-256)<560&&Math.abs(b.y-Y-256)<560)
  for(const [x,y,u,v] of rim){
   const a=Math.round(x),b=Math.round(y),t=hash(a,b,21)
   if(t>.18&&t<.7||spans.some(b=>Math.hypot(x-b.x,y-b.y)<b.len/2+24))continue   // nothing grows on a bridge
   const L=only||lookAt(x,y)
   if(L.cold){
    if(t<.05)foothills.glow(g,x+u*2,y+v*2,26+hash(a,b,23)*26,9+hash(a,b,24)*7,'#edf4fae8',hash(a,b,25)*.6-.3)   // snow drifted over the edge
    else if(t>.93)blades(g,x+u*4-3,y+v*3+2,hash(a,b,25),L.snow?'#8f6c3cbb':'#3f5c4ccc')
    else if(t>.7&&t<.715)stone(g,x-u*5,y-v*5,2+hash(a,b,26)*2.4)
    if(++n%60===0)yield
    continue
   }
   if(t>.18&&t<.7)continue
   if(t<.18*MOSS&&drift(x/110,y/110,77)>-.2){
    const [mx,mw,mh]=TUFT[Math.floor(hash(a,b,22)*TUFT.length)],k=Math.min(.3+hash(a,b,23)*.16,60/mw)   // no wider than EDGE allows
    const off=Math.abs(u)*mw*k/2+Math.abs(v)*mh*k/2-6   // it lies on the grass and only its tip touches the road
    g.save();g.translate(x+u*off,y+v*off);if(L.dark)g.globalAlpha=.4;if(hash(a,b,24)<.5)g.scale(-1,1);g.drawImage(moss,mx,0,mw,mh,-mw*k/2,-mh*k/2,mw*k,mh*k);g.restore()
   }else if(t>1-.3*TUFTS)blades(g,x+u*2-3,y+v*2+2,hash(a,b,25),'#2c4a1cdd')
   else if(t>.7&&t<.72)stone(g,x-u*7,y-v*7,2+hash(a,b,26)*2.4)
   if(++n%60===0)yield
  }
 }
 let sheet=null
 function* surface(g,L,X,Y,list,out,inner){
  g.save();g.lineJoin=g.lineCap='round'
  // A little shade in the grass, the ink line, then the surface, darker along its edge.
  g.strokeStyle=L.shade;g.globalAlpha=.2;g.lineWidth=13;g.stroke(out.line);g.globalAlpha=1
  g.fillStyle=fill(g,L.road);g.fill(out.area)
  g.save();g.clip(out.area)
  if(L.deep){g.globalCompositeOperation='multiply';g.fillStyle=L.deep;g.fillRect(X,Y,512,512);g.globalCompositeOperation='source-over'}
  for(const {o} of list)if(o?.tint)for(const k of [1.25,.95]){
   g.save();g.translate(o.x,o.y);g.scale(o.rx*k,o.ry*k);const l=g.createRadialGradient(0,0,.35,0,0,1);l.addColorStop(0,o.tint);l.addColorStop(1,o.tint.slice(0,7)+'00');g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
  }
  if(L.cold)for(const {o} of list)if(o)for(let i=0;i<7;i++){   // snow blown over a yard
   const k=Math.round(o.x),t=hash(i,k,41)*6.28,d=.45+hash(i,k,42)*.5,x=o.x+Math.cos(t)*o.rx*d,y=o.y+Math.sin(t)*o.ry*d,r=40+hash(i,k,43)*60
   foothills.glow(g,x,y,r,r*.45,'#edf4fae0',hash(i,k,44)-.5)
  }
  g.restore()
  sheet??=SeaMemory.canvas();if(sheet.width!==512)sheet.width=sheet.height=512
  const q=sheet.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,512,512);q.translate(-X,-Y)
  q.fillStyle=L.rim;q.fill(out.area);q.globalCompositeOperation='destination-out';q.fill(inner);q.setTransform(1,0,0,1,0,0)
  g.globalAlpha=.42;g.drawImage(sheet,X,Y);g.globalAlpha=1
  g.strokeStyle=L.ink;g.lineWidth=INK_WIDTH;g.stroke(out.line)
  yield
  for(const {o} of list)if(o){
   if(o.ring)circle(g,o)
   // A few pebbles and blades in the open earth.
   for(let i=0;i<9;i++){
    const k=Math.round(o.x),t=(i+hash(i,k,31)*.7)*.7,d=.35+hash(i,k,32)*.5,x=o.x+Math.cos(t)*o.rx*d,y=o.y+Math.sin(t)*o.ry*d
    if(i%3)stone(g,x,y,1.6+hash(i,k,33)*1.8);else if(!L.cold)blades(g,x,y,hash(i,k,34),'#4d7a24')
   }
  }
  // Footprints in the trodden snow.
  if(L.snow)for(const s of list)if(s.l)for(const e of s.l)for(let d=20,n=Math.sqrt(e[4]);d<n;d+=26){
   const k=d/n,x=e[0]+e[2]*k,y=e[1]+e[3]*k,h=hash(Math.round(x),Math.round(y),61);if(h>.6||x<X-20||x>X+532||y<Y-20||y>Y+532)continue
   const o=(h/.6-.5)*s.half*1.1;g.fillStyle='#8d7f7455';for(const f of [-1,1]){g.beginPath();g.ellipse(x-e[3]/n*(o+f*4)+e[2]/n*f*5,y+e[2]/n*(o+f*4)+e[3]/n*f*5,3.4,2,Math.atan2(e[3],e[2]),0,7);g.fill()}
  }
  g.restore()
 }
 // A ring of paving stones set in a yard.
 function circle(g,{x,y,ring:[rx,ry,w]}){
  const p=new Path2D();p.ellipse(x,y,rx+w/2,ry+w*.4,0,0,7);p.moveTo(x+rx-w/2,y);p.ellipse(x,y,rx-w/2,ry-w*.4,0,0,7)
  g.fillStyle='#5a4020';g.globalAlpha=.3;g.save();g.translate(0,3);g.fill(p,'evenodd');g.restore();g.globalAlpha=1
  g.fillStyle='#b9ad96';g.fill(p,'evenodd');g.strokeStyle='#4a3a24cc';g.lineWidth=1.6
  for(let i=0;i<30;i++){
   const a=i/30*6.2832,b=(i+1)/30*6.2832,c=hash(i,Math.round(x),51),at=(t,k)=>[x+Math.cos(t)*(rx+k*w/2),y+Math.sin(t)*(ry+k*w*.4)]
   g.fillStyle=c<.33?'#a99d88':c<.66?'#c4b9a2':'#b5a78c';g.beginPath();g.moveTo(...at(a,1));g.lineTo(...at((a+b)/2,1.02));g.lineTo(...at(b,1));g.lineTo(...at(b,-1));g.lineTo(...at(a,-1));g.closePath();g.fill();g.stroke()
  }
 }
 // The swept floor of a fighting ring, inside its stone curb.
 function ring(g,x,y,rx,ry){
  g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=fill(g,earth);g.fill();g.clip()
  g.fillStyle='#ffe9bd55';g.fillRect(x-rx,y-ry,rx*2,ry*2);g.restore()
 }
 return {ready,meadow,trails,own,yards,ring,shape,trace,drift,stone}
})()
