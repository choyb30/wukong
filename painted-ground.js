// Painted ground for the south of Map 1: grass, roads and yards in the style of Mount Lingtai.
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
 // =========================
 // Pictures that arrive late: only this ground is painted again, in steps.
 const load=src=>{const i=SeaMemory.image();i.onload=()=>{if(ready()&&run?.land?.wild&&!run.ravine)repaintGround(run.land,(x,y)=>foothills.coverage(x-256,y-256)>0)};i.src=src;return i}
 const lawn=load('art/tex-lawn.webp'),earth=load('art/tex-earth.webp'),moss=load('art/ground-moss.webp')
 const TUFT=[[0,230,130],[234,210,110],[448,260,125],[712,115,120],[831,160,175],[995,215,165],[1214,250,95]]
 const ready=()=>!!(lawn.naturalWidth&&earth.naturalWidth&&moss.naturalWidth)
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
  for(const o of yards(w))if(Math.abs(o.x-X-256)<o.rx+256+M&&Math.abs(o.y-Y-256)<o.ry+256+M)out.push({o})
  return out
 }
 function* shape(w,X,Y,list){
  const x0=Math.floor((X-EDGE)/STEP)*STEP,y0=Math.floor((Y-EDGE)/STEP)*STEP
  for(let j=0;j<N;j++){
   if(j%16===15)yield
   for(let i=0;i<N;i++){
    const x=x0+i*STEP,y=y0+j*STEP;let f=1e3
    for(const s of list){
     let d
     if(s.o){const u=(x-s.o.x)/s.o.rx,v=(y-s.o.y)/s.o.ry;d=(Math.hypot(u,v)-1)*Math.min(s.o.rx,s.o.ry)}
     else{
      let m=1e9;for(const e of s.l){const p=x-e[0],q=y-e[1],t=Math.max(0,Math.min(1,(p*e[2]+q*e[3])/e[4])),r=p-e[2]*t,z=q-e[3]*t,n=r*r+z*z;if(n<m)m=n}
      d=Math.sqrt(m)-s.half
     }
     const h=Math.max(0,JOIN-Math.abs(f-d))/JOIN;f=Math.min(f,d)-h*h*JOIN/4
    }
    if(f<40)f+=WANDER[0]*drift(x/64,y/64,1)+WANDER[1]*drift(x/21,y/21,2)
    F[j*N+i]=f
   }
  }
  return [x0,y0]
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
 // Yards painted here: the start camp, and the plain yards of buildings.
 const yards=w=>[...(w.campYard?[w.campYard]:[]),...w.courts.filter(own).map(o=>({x:o.x,y:o.y,rx:190,ry:132}))]
 const own=o=>ready()&&foothills.coverage(Math.floor(o.x/512)*512,Math.floor(o.y/512)*512)===1&&!o.snow

 // ----- painting
 function blades(g,x,y,R,col){
  g.strokeStyle=col;g.lineWidth=1;g.beginPath()
  const n=2+Math.floor(R*3);for(let i=0;i<n;i++){const u=x+i*2.6;g.moveTo(u,y);g.quadraticCurveTo(u+.3,y-3,u+(i-n/2)*1.1+1,y-4.5-((R*37+i*3)%3))}
  g.stroke()
 }
 function* meadow(g,X,Y){
  g.fillStyle=fill(g,lawn);g.fillRect(X,Y,512,512);yield
  // Broad, faint light and shade, so the painting never looks repeated.
  for(let a=Math.floor(X/256)-1;a<X/256+3;a++)for(let b=Math.floor(Y/256)-1;b<Y/256+3;b++){
   const t=hash(a,b,1),x=(a+hash(a,b,2))*256,y=(b+hash(a,b,3))*256,r=150+hash(a,b,4)*150
   foothills.glow(g,x,y,r,r*.55,t<.4?'#2f6b3a3c':t<.75?'#a8b8443a':'#c79a5226',hash(a,b,6)*.8-.4)
  }
  yield
  for(let a=Math.floor(X/128)-1;a<X/128+5;a++)for(let b=Math.floor(Y/128)-1;b<Y/128+5;b++)for(let k=0;k<FLECKS;k++){
   const x=(a+hash(a,b,k*4+10))*128,y=(b+hash(a,b,k*4+11))*128,t=hash(a,b,k*4+12),q=hash(a,b,k*4+13)
   if(x<X-14||x>X+526||y<Y-14||y>Y+526)continue
   if(t<.62)blades(g,x,y,q,q<.7?'#22381acc':'#dfe48a99')
   else if(t<.9){g.fillStyle=q<.45?'#f7ef9e':q<.75?'#fffbe6':'#f0b6c2';for(let i=0;i<3+q*4;i++){g.beginPath();g.ellipse(x+hash(a+i,b,k+90)*18,y+hash(a,b+i,k+91)*9,1.7,1.2,0,0,7);g.fill()}}
   else stone(g,x,y,2.2+q*2.6)
  }
 }
 function stone(g,x,y,r){
  g.fillStyle='#2c4a2a55';g.beginPath();g.ellipse(x+1.5,y+r*.5,r*1.3,r*.6,0,0,7);g.fill()
  g.fillStyle='#a69f92';g.strokeStyle='#2b261f';g.lineWidth=.9;g.beginPath();g.ellipse(x,y,r*1.15,r*.8,.2,0,7);g.fill();g.stroke()
  g.fillStyle='#d3cab8';g.beginPath();g.ellipse(x-r*.25,y-r*.25,r*.6,r*.32,.2,0,7);g.fill()
 }
 function* trails(g,X,Y,w){
  const list=near(w,X,Y);if(!list.length)return
  const [x0,y0]=yield* shape(w,X,Y,list),rim=[],out=trace(x0,y0,0,rim),inner=trace(x0,y0,-RIM).area;if(!rim.length&&F[0]>0)return
  g.save();g.lineJoin=g.lineCap='round'
  // A little shade in the grass, the ink line, then the earth, darker along its edge.
  g.strokeStyle='#2f4d20';g.globalAlpha=.2;g.lineWidth=13;g.stroke(out.line);g.globalAlpha=1
  g.fillStyle=fill(g,earth);g.fill(out.area)
  sheet??=SeaMemory.canvas();if(sheet.width!==512)sheet.width=sheet.height=512
  const q=sheet.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,512,512);q.translate(-X,-Y)
  q.fillStyle=RIM_EARTH;q.fill(out.area);q.globalCompositeOperation='destination-out';q.fill(inner);q.setTransform(1,0,0,1,0,0)
  g.globalAlpha=.42;g.drawImage(sheet,X,Y);g.globalAlpha=1
  g.strokeStyle=INK;g.lineWidth=INK_WIDTH;g.stroke(out.line)
  yield
  // A few pebbles and blades in the open earth of a yard.
  for(const {o} of list)if(o)for(let i=0;i<9;i++){
   const k=Math.round(o.x),t=(i+hash(i,k,31)*.7)*.7,d=.35+hash(i,k,32)*.5,x=o.x+Math.cos(t)*o.rx*d,y=o.y+Math.sin(t)*o.ry*d
   if(i%3)stone(g,x,y,1.6+hash(i,k,33)*1.8);else blades(g,x,y,hash(i,k,34),'#4d7a24')
  }
  g.restore()
  // Moss, blades and pebbles along the edge.
  let n=0
  for(const [x,y,u,v] of rim){
   const a=Math.round(x),b=Math.round(y),t=hash(a,b,21)
   if(t>.18&&t<.7)continue
   if(t<.18*MOSS&&drift(x/110,y/110,77)>-.2){
    const [mx,mw,mh]=TUFT[Math.floor(hash(a,b,22)*TUFT.length)],k=.3+hash(a,b,23)*.16
    g.save();g.translate(x+u*mh*k*.3,y+v*mh*k*.3);if(hash(a,b,24)<.5)g.scale(-1,1);g.drawImage(moss,mx,0,mw,mh,-mw*k/2,-mh*k/2,mw*k,mh*k);g.restore()
   }else if(t>1-.3*TUFTS)blades(g,x+u*2-3,y+v*2+2,hash(a,b,25),'#2c4a1cdd')
   else if(t>.7&&t<.72)stone(g,x-u*7,y-v*7,2+hash(a,b,26)*2.4)
   if(++n%60===0)yield
  }
 }
 let sheet=null
 return {ready,meadow,trails,own}
})()
