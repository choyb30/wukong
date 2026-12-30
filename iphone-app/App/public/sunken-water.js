// Map 1's river, streams and lake lie below the ground, with a lit rock wall on the far bank
// (art/river-bank.webp) and grass hanging over the near one. Also the painted bridges and steps.
// The same idea as the cliffs in Misty Ravine. Loaded before app.js; map-match.js calls setup().
const SunkWater=(()=>{
 // ===== WATER TUNING =====
 const RIVER={half:74,wall:62,side:24}    // half: centre to the grass edge, wall: how deep it looks,
 const STREAM={more:14,wall:32,side:14}   // side: how much rock shows on banks that run up and down
 const LAKE={wall:60,side:24}
 const RUN=[10,175]                       // how far a stream's own water shows in the lake: fully, and until it is gone
 const LIP=26                             // height of the grass hanging over the near bank
 const BLOCK=8                            // Wukong stops this far inside the river's grass edge
 const MOUTH=95                           // how far a stream's corners are rounded where it meets other water
 const FORD=[60,170]                      // the wall sinks away between these distances from stepping stones
 // ===== end of the numbers =====
 const STEP=6,CELL=64,TOP=.2              // TOP: share of the bank picture that is grass above the edge
 let bank,wood,pier,bodies=[],mouths=[],near=new Map(),rims=new Map(),lakePath=null,shoreLine=[]
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
 const art=()=>{bank||=asset('art/river-bank.webp');wood||=asset('art/river-bridges.webp');pier||=asset('art/river-dock.webp')}

 // Evenly spaced points along a line, each with its direction.
 function even(list,closed,soft=6){
  const out=[];let left=0
  for(let i=1;i<list.length;i++){
   const a=list[i-1],b=list[i],d=Math.hypot(b.x-a.x,b.y-a.y);if(!d)continue
   while(left<=d){out.push({x:a.x+(b.x-a.x)*left/d,y:a.y+(b.y-a.y)*left/d});left+=STEP}
   left-=d
  }
  const n=out.length,at=i=>closed?out[(i+n)%n]:out[clamp(i,0,n-1)]
  out.forEach((p,i)=>{const a=at(i-soft),b=at(i+soft),l=Math.hypot(b.x-a.x,b.y-a.y)||1;p.u=(b.x-a.x)/l;p.v=(b.y-a.y)/l})
  return out
 }
 // The curve that app.js draws the river with.
 function riverLine(p){
  const out=[{...p[0]}];let a=p[0]
  for(let i=1;i<p.length-1;i++){
   const c=p[i],b={x:(c.x+p[i+1].x)/2,y:(c.y+p[i+1].y)/2}
   for(let k=1;k<=60;k++){const t=k/60,s=1-t;out.push({x:s*s*a.x+2*s*t*c.x+t*t*b.x,y:s*s*a.y+2*s*t*c.y+t*t*b.y})}
   a=b
  }
  out.push({...p.at(-1)});return even(out)
 }
 function nearest(line,x,y){let best=line[0],d=Infinity;for(let i=0,n=line.length;i<n;i++){const p=line[i],a=p.x-x,b=p.y-y,e=a*a+b*b;if(e<d){d=e;best=p}}return {...best,d:Math.sqrt(d)}}
 // Set a bridge straight across the water. Bridges within a few degrees of upright stand upright.
 function square(b,line,half,over=34){
  const q=nearest(line,b.x,b.y);let a=Math.atan2(q.u,-q.v)
  if(a<0)a+=Math.PI
  if(Math.abs(a-Math.PI/2)<.09)a=Math.PI/2
  b.x=q.x;b.y=q.y;b.a=a;b.len=2*(half+over);return b
 }
 const soften=l=>{for(let k=0;k<3;k++)l=l.flatMap((p,i)=>{const q=l[i+1];return !i?[p]:!q?[p]:[{x:(l[i-1].x+3*p.x)/4,y:(l[i-1].y+3*p.y)/4},{x:(3*p.x+q.x)/4,y:(3*p.y+q.y)/4}]});return l}
 const pathOf=pts=>{const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q.x,q.y):p.moveTo(q.x,q.y));return p}
 // From here on, draw only on o's side of the river, up to the edge of the bank. Keeps a yard's
 // earth off the rocks. Call between g.save() and g.restore(). Yards far from the river are untouched.
 function ashore(g,o,line){
  if(!line||nearest(line,o.x,o.y).d>420)return
  const run=line.filter(p=>Math.hypot(p.x-o.x,p.y-o.y)<700),m=nearest(run,o.x,o.y),s=Math.sign((o.x-m.x)*m.v-(o.y-m.y)*m.u)||1
  const edge=k=>run.map(p=>[p.x+p.v*s*k,p.y-p.u*s*k])
  g.beginPath();[...edge(RIVER.half+1),...edge(1400).reverse()].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip()
 }
 // Keep a side path on the north bank. It runs on into the middle of the yard.
 function northBank(sp,line,half){
  const clear=half+66,last=sp.pts.at(-1),end={x:last.x+40,y:last.y-56},out=[]
  for(const p of sp.pts){
   if(p.x<end.x+115)continue
   const q=nearest(line,p.x,p.y),up=q.u<0?1:-1,n={x:q.v*-up,y:q.u*up},off=(p.x-q.x)*n.x+(p.y-q.y)*n.y
   out.push(off>=clear||q.d>900?p:{x:q.x+n.x*clear,y:q.y+n.y*clear})
  }
  sp.pts=soften([...out,end]);sp.path=pathOf(sp.pts)
 }
 // A short path over a bridge that no other path uses: from the nearest path to the far bank.
 function link(b,from){
  const ux=Math.cos(b.a),uy=Math.sin(b.a),s=Math.sign((from.x-b.x)*ux+(from.y-b.y)*uy)||-1,end=(k,d)=>({x:b.x+ux*k*d,y:b.y+uy*k*d}),r=b.len/2
  const d0=Math.hypot(from.x-b.x,from.y-b.y),near={x:from.x+(b.x-from.x)*18/d0,y:from.y+(b.y-from.y)*18/d0}
  const pts=[...soften([near,end(s,r+50),end(s,r-10)]),end(-s,r-10),end(-s,r+190)]
  return {to:'map-farbank',pts,path:pathOf(pts)}
 }
 // Lead a side path straight on to its bridge instead of across the bank at a slant.
 function join(b,sp,line,half){
  const P=sp.pts,ux=Math.cos(b.a),uy=Math.sin(b.a),side=p=>(p.x-b.x)*ux+(p.y-b.y)*uy
  let at=-1,best=170
  for(let i=1;i<P.length;i++){
   const s=P[i-1],e=P[i],dx=e.x-s.x,dy=e.y-s.y,t=clamp(((b.x-s.x)*dx+(b.y-s.y)*dy)/(dx*dx+dy*dy||1),0,1),d=Math.hypot(s.x+dx*t-b.x,s.y+dy*t-b.y)
   if(d<best){best=d;at=i}
  }
  if(at<0)return false
  const reach=b.len/2+36,clear=half+70,pre=P.slice(0,at),post=P.slice(at)
  const far=(l,f)=>{const o=f?l:[...l].reverse();return o.find(p=>Math.hypot(p.x-b.x,p.y-b.y)>reach+60)||o.at(-1)}
  if(!pre.length||!post.length)return false
  const s0=Math.sign(side(far(pre,false))),s1=Math.sign(side(far(post,true)))
  if(!s0||s0===s1)return false
  const tidy=(l,s)=>l.filter(p=>Math.hypot(p.x-b.x,p.y-b.y)>reach+40).map(p=>{
   const q=nearest(line,p.x,p.y);if(q.d>=clear||Math.hypot(p.x-b.x,p.y-b.y)>900)return p
   let nx=-q.v,ny=q.u;if((nx*ux+ny*uy)*s<0){nx=-nx;ny=-ny}
   return {x:q.x+nx*clear,y:q.y+ny*clear}
  })
  const end=(s,d)=>({x:b.x+ux*s*d,y:b.y+uy*s*d})
  // Corners are rounded off; the straight run over the deck is not.
  const cut=(l,n)=>[l.slice(0,-n),l.slice(-n)]
  const [h0,t0]=cut(tidy(pre,s0),4),[h1,t1]=cut(tidy(post,s1).reverse(),4)
  sp.pts=[...h0,...soften([...t0,end(s0,reach+70),end(s0,b.len/2-10)]),...[...h1,...soften([...t1,end(s1,reach+70),end(s1,b.len/2-10)])].reverse()]
  sp.path=pathOf(sp.pts);return true
 }

 // How far a point is from the nearest bank's edge (0 or less: in the water), and the way to dry land.
 function bankGap(x,y,reach=220){
  let d=reach,ux=0,uy=0;const i=Math.floor(x/CELL),j=Math.floor(y/CELL),n=Math.ceil((reach+RIVER.half)/CELL)
  for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)for(const p of near.get(a+','+b)||[]){const l=Math.hypot(x-p.x,y-p.y),g=l-p.half;if(g<d){d=g;ux=(x-p.x)/(l||1);uy=(y-p.y)/(l||1)}}
  const L=LAKE.box;if(x>L[0]-reach&&x<L[2]+reach&&y>L[1]-reach&&y<L[3]+reach)for(const p of shoreLine){const l=Math.hypot(x-p.x,y-p.y);if(l<d){d=l;ux=(x-p.x)/(l||1);uy=(y-p.y)/(l||1)}}
  return {d,ux,uy}
 }
 const cellOf=(x,y)=>Math.floor(x/CELL)+','+Math.floor(y/CELL)
 // Is this point inside any water other than the edge it sits on?
 function covered(x,y,slack=2.5){
  const i=Math.floor(x/CELL),j=Math.floor(y/CELL)
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)for(const p of near.get(a+','+b)||[])if((p.x-x)**2+(p.y-y)**2<(p.half-slack)**2)return true
  return false
 }
 function setup(w,streams,lake){
  art();near=new Map();rims=new Map();lakePath=lake.path
  const at=(d,x,y)=>1-clamp((d-Math.hypot(w.falls.x-x,w.falls.y-y))/160,0,1)
  bodies=[{line:w.riverLine,path:w.river,...RIVER},...[{w:44,path:w.outlet,line:w.outletLine},...streams.map(s=>({w:s.w,path:s.path,line:even(s.pts)}))].map(s=>({...s,half:s.w/2+STREAM.more,wall:STREAM.wall,side:STREAM.side}))]
  for(const b of bodies)for(const p of b.line){const k=cellOf(p.x,p.y);if(!near.has(k))near.set(k,[]);near.get(k).push({x:p.x,y:p.y,half:b.half})}
  const boxed=(l,m)=>[Math.min(...l.map(p=>p.x))-m,Math.min(...l.map(p=>p.y))-m,Math.max(...l.map(p=>p.x))+m,Math.max(...l.map(p=>p.y))+m]
  for(const b of bodies)b.box=boxed(b.line,b.half)
  LAKE.box=boxed(lake.pts,0)
  const all=[w.bridge,w.westBridge,...w.footbridges]
  for(const f of w.fords)f.bridged=all.some(b=>Math.hypot(b.x-f.crossing.x,b.y-f.crossing.y)<150)
  const fords=w.fords.filter(f=>!f.bridged).map(f=>f.crossing)
  // Where a stream runs into other water, its two corners are rounded off, so it opens out.
  mouths=[]
  const shoreBody={line:even(lake.pts,true,14),half:0,wall:LAKE.wall,side:LAKE.side}
  for(const b of bodies.slice(1))for(const o of [...bodies,shoreBody])if(o!==b){
   const gapTo=b.line.map(p=>nearest(o.line,p.x,p.y).d*(o===shoreBody&&w.inLake(p.x,p.y)?-1:1)-o.half)
   for(let i=1;i<gapTo.length;i++){
    if(gapTo[i]*gapTo[i-1]>0||gapTo[i]===gapTo[i-1])continue
    // Only a stream that ends in the other water, or crosses the river, opens out. Not inside a third water.
    if(o!==bodies[0]&&(gapTo[i]>0?gapTo.slice(0,i):gapTo.slice(i)).some(d=>d>0))continue
    if(bodies.some(c=>c!==b&&c!==o&&nearest(c.line,b.line[i].x,b.line[i].y).d<c.half-4))continue
    const f=gapTo[i]>0?1:-1,p=b.line[i],q=nearest(o.line,p.x,p.y),reach=Math.min(MOUTH,b.half*2.8)   // f: along the line, away from the other water
    for(const e of [-1,1]){
     const far=b.line[clamp(i+f*Math.round(reach/STEP),0,b.line.length-1)],turn=Math.sign((far.x-p.x)*q.u+(far.y-p.y)*q.v)
     const rim=n=>{const s=b.line[clamp(i+f*n,0,b.line.length-1)];return {x:s.x-s.v*e*b.half,y:s.y+s.u*e*b.half}}
     const A=rim(Math.round(reach/STEP)),way=Math.sign((rim(0).x-p.x)*q.u+(rim(0).y-p.y)*q.v)||1,land=Math.sign((far.x-q.x)*-q.v+(far.y-q.y)*q.u)||1
     const N=o.line.length,spot=n=>o===shoreBody?(n+N)%N:clamp(n,0,N-1),k=o.line.findIndex(s=>s.x===q.x&&s.y===q.y)+way*Math.round((reach+b.half)/STEP),s=o.line[spot(k)]
     const edge=t=>({x:t.x-t.v*land*o.half,y:t.y+t.u*land*o.half}),B=edge(s),near0=o.line[spot(k-way*Math.round(reach/STEP))],C=edge(near0)
     const pts=[];for(let j=0;j<=18;j++){const t=j/18,m=1-t;pts.push({x:m*m*A.x+2*m*t*C.x+t*t*B.x,y:m*m*A.y+2*m*t*C.y+t*t*B.y})}
     const mid={x:q.x,y:q.y},path=pathOf([...pts,{x:s.x,y:s.y},mid,{x:p.x+(far.x-p.x)*.2,y:p.y+(far.y-p.y)*.2},far]);path.closePath()
     // The rock runs on a little past both ends, under the straight banks, so no gap shows.
     const more=[1,2,3,4,5].map(n=>edge(o.line[spot(k+way*n)])),n=Math.round(reach/STEP),less=[5,4,3,2,1].map(m=>rim(n+m))
     mouths.push({pts:[...less,...pts,...more],path,box:boxed(pts,60),aim:p,from:b,to:o})
    }
   }
  }
  const pen=document.createElement('canvas').getContext('2d'),inMouth=(x,y)=>(pen.lineWidth=24)&&mouths.some(m=>x>m.box[0]&&x<m.box[2]&&y>m.box[1]&&y<m.box[3]&&(pen.isPointInPath(m.path,x,y)||pen.isPointInStroke(m.path,x,y)&&m.pts.every(p=>Math.hypot(p.x-x,p.y-y)>20)))
  // ix, iy: from the edge towards the water. D: how far the rock face reaches.
  const lay=(pts,b,skip)=>{
   let last=null,s=0
   for(const p of pts){
    if(skip(p)){last=null;continue}
    let fade=at(330,p.x,p.y);for(const q of fords)fade=Math.min(fade,clamp((Math.hypot(q.x-p.x,q.y-p.y)-FORD[0])/(FORD[1]-FORD[0]),0,1))
    const {wall,side}=b.from?{wall:mix(b.from.wall,b.to.wall,p.t),side:mix(b.from.side,b.to.side,p.t)}:b
    const D=(p.iy>0?mix(side,wall,p.iy):side*clamp(1+p.iy/.4,0,1))*fade
    const q={x:p.x,y:p.y,ix:p.ix,iy:p.iy,D,s,fade}
    if(last){
     last.next=q
     const X0=Math.floor((q.x-110)/512),X1=Math.floor((q.x+110)/512),Y0=Math.floor((q.y-110)/512),Y1=Math.floor((q.y+110)/512)
     for(let a=X0;a<=X1;a++)for(let c=Y0;c<=Y1;c++){const k=a+','+c;if(!rims.has(k))rims.set(k,[]);rims.get(k).push(last)}
    }
    s+=last?Math.hypot(q.x-last.x,q.y-last.y):0;q.s=s;last=q
   }
  }
  for(const b of bodies)for(const e of [-1,1])lay(b.line.map(p=>({x:p.x-p.v*e*b.half,y:p.y+p.u*e*b.half,ix:p.v*e,iy:-p.u*e})),b,p=>covered(p.x,p.y)||w.inLake(p.x,p.y)||inMouth(p.x,p.y))
  // Rounded ends where a stream rises from the ground.
  for(const b of bodies.slice(1))for(const [p,f] of [[b.line[0],-1],[b.line.at(-1),1]]){
   const arc=[],n=Math.ceil(Math.PI*b.half/STEP),a0=Math.atan2(p.v*f,p.u*f)
   for(let i=0;i<=n;i++){const a=a0-Math.PI/2+Math.PI*i/n,c=Math.cos(a),d=Math.sin(a);arc.push({x:p.x+c*b.half,y:p.y+d*b.half,ix:-c,iy:-d})}
   lay(arc,b,p=>covered(p.x,p.y)||w.inLake(p.x,p.y)||inMouth(p.x,p.y))
  }
  for(const m of mouths){
   const l=even(m.pts),c=l[l.length>>1],e=Math.sign((m.aim.x-c.x)*-c.v+(m.aim.y-c.y)*c.u)||1
   // The rock face grows from the stream's height to the height of the water it joins.
   lay(l.map((p,i)=>({x:p.x,y:p.y,ix:-p.v*e,iy:p.u*e,t:clamp(i/l.length*1.3-.15,0,1)})),{from:m.from,to:m.to},p=>covered(p.x,p.y)||w.inLake(p.x-p.ix*10,p.y-p.iy*10))
  }
  const shore=even(lake.pts,true,14);shoreLine=shore;let turn=0;shore.forEach((p,i)=>{const q=shore[(i+1)%shore.length];turn+=p.x*q.y-q.x*p.y})
  const e=turn>0?1:-1;lay([...shore,shore[0]].map(p=>({x:p.x,y:p.y,ix:-p.v*e,iy:p.u*e})),LAKE,p=>covered(p.x,p.y)||inMouth(p.x,p.y))
  for(const l of rims.values())l.sort((a,b)=>a.y-b.y)
 }

 // Smaller copies of the bank picture: the whole face with a soft foot, and its grass alone.
 let face,grass,tint
 function cut(){
  const W=Math.round(bank.naturalWidth*.75),H=144
  const copy=(h,from)=>{const cv=document.createElement('canvas');cv.width=W;cv.height=h;const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(bank,0,0,W,H)
   c.globalCompositeOperation='source-atop';c.fillStyle='#3f7a3022';c.fillRect(0,0,W,46)   // closer to the green of the ground
   const v=c.createLinearGradient(0,from,0,h);v.addColorStop(0,'#0000');v.addColorStop(1,'#000');c.globalCompositeOperation='destination-out';c.fillStyle=v;c.fillRect(0,from,W,h-from);return cv}
  face=copy(H,H-10);grass=copy(48,22)
 }
 // The lake is wide enough to show the water picture repeating, so it gets slow, uneven patches of its own over a deeper middle.
 let still=null
 function calm(out,X,Y){
  if(!still){still=document.createElement('canvas');still.width=still.height=512}
  const g=still.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,512,512);g.translate(-X,-Y)
  g.save();g.clip(lakePath);g.fillStyle='#5b9aa4d8';g.fillRect(X,Y,512,512)
  const rnd=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)}
  for(let j=Math.floor(Y/190)-2;j*190<Y+900;j++)for(let i=Math.floor(X/190)-2;i*190<X+900;i++){
   const x=(i+rnd(i,j,1))*190,y=(j+rnd(i,j,2))*190,r=150+rnd(i,j,3)*190,c=['70,136,146','118,180,182','58,122,136','98,163,168'][Math.floor(rnd(i,j,4)*4)]
   g.save();g.translate(x,y);g.rotate(rnd(i,j,5)*.7-.35);g.scale(1.5,.6);const v=g.createRadialGradient(0,0,0,0,0,r);v.addColorStop(0,'rgba('+c+',.42)');v.addColorStop(1,'rgba('+c+',0)');g.fillStyle=v;g.fillRect(-r,-r,2*r,2*r);g.restore()
   // A few short ripples.
   if(rnd(i,j,6)<.75){g.strokeStyle='rgba(214,240,240,.3)';g.lineWidth=1.6;g.beginPath();const w=20+rnd(i,j,7)*42;g.moveTo(x-w,y);g.quadraticCurveTo(x,y-7,x+w,y+1);g.stroke()}
  }
  g.restore()
  // Where a stream comes in, its water thins out into the lake's instead of stopping at a line.
  g.save();g.globalCompositeOperation='destination-out'
  for(const m of mouths){
   if(m.to.half||m.box[0]>X+900||m.box[2]<X-390||m.box[1]>Y+900||m.box[3]<Y-390)continue
   const v=g.createRadialGradient(m.aim.x,m.aim.y,RUN[0],m.aim.x,m.aim.y,RUN[1]);v.addColorStop(0,'#000');v.addColorStop(.5,'#0007');v.addColorStop(1,'#0000')
   g.fillStyle=v;g.fillRect(m.aim.x-RUN[1],m.aim.y-RUN[1],2*RUN[1],2*RUN[1])
  }
  g.restore();out.drawImage(still,X,Y)
 }
 // Ground tiles call this in place of the old flat water.
 function paint(g,X,Y,water){
  const list=(rims.get(X/512+','+Y/512)||[]).filter(p=>p.next)
  // Speed: skip water that is nowhere near this tile.
  const seen=b=>{const x=b.box;return x[0]<X+530&&x[2]>X-18&&x[1]<Y+530&&x[3]>Y-18},here=bodies.filter(b=>seen(b)),lake=seen(LAKE),open=mouths.filter(m=>seen(m))
  if(!here.length&&!lake)return
  const strokes=(more,col)=>{g.strokeStyle=col;for(const b of here){g.lineWidth=2*(b.half+more);g.stroke(b.path)}g.lineWidth=2*more;if(more>0){if(lake)g.stroke(lakePath);for(const m of open)g.stroke(m.path)}}
  g.save();g.lineCap=g.lineJoin='round'
  strokes(12,'#7f945a55');strokes(4,'#6d5a3c')
  // The tint goes on once over all the water, so there is no paler square where two waters meet.
  const wet=(c,col)=>{c.strokeStyle=c.fillStyle=col;for(const b of here){c.lineWidth=2*b.half;c.stroke(b.path)}if(lake)c.fill(lakePath);for(const m of open)c.fill(m.path)}
  wet(g,water||'#4b9fb8')
  if(lake)calm(g,X,Y)
  if(!tint){tint=document.createElement('canvas');tint.width=tint.height=512}
  const tc=tint.getContext('2d');tc.setTransform(1,0,0,1,0,0);tc.clearRect(0,0,512,512);tc.translate(-X,-Y);tc.lineCap=tc.lineJoin='round';wet(tc,'#3f9db0')
  g.globalAlpha=.133;g.drawImage(tint,X,Y);g.globalAlpha=1
  if(list.length){
   g.lineCap='round'
   const run=(f,wide,col,ok)=>{g.beginPath();for(const p of list)if(ok(p)){const a=f(p),b=f(p.next);g.moveTo(...a);g.lineTo(...b)}g.lineWidth=wide;g.strokeStyle=col;g.stroke()}
   const foot=k=>p=>[p.x+p.ix*(p.D+k),p.y+p.iy*(p.D+k)],deep=p=>p.D>7
   // Shade where the walls meet the water, and under the near bank.
   run(foot(9),30,'#0d3a4a28',deep);run(foot(4),16,'#0b303f3c',deep)
   run(p=>[p.x+p.ix*6,p.y+p.iy*6],16,'#0b303f3a',p=>p.iy<=.1)
   if(bank.naturalWidth){
    if(!face)cut()
    const W=face.width
    for(const p of list){
     if(!deep(p))continue
     const q=p.next,wall=p.D/(1-TOP),k=face.height/(p.iy>0?mix(46,RIVER.wall,clamp(p.D/RIVER.wall,0,1)):46)*(1-TOP)*.8,up=wall*TOP
     const ax=p.x-p.ix*up,ay=p.y-p.iy*up,bx=q.x-q.ix*up,by=q.y-q.iy*up,len=Math.hypot(q.x-p.x,q.y-p.y),sx=p.s*k%W,sw=Math.min(len*k+1.5,W-sx)
     // On a bend the foot can be longer than the top, so each slice is as wide as the wider one.
     const foot=Math.hypot(q.x+q.ix*q.D-p.x-p.ix*p.D,q.y+q.iy*q.D-p.y-p.iy*p.D),wide=Math.max(len,foot)+1.2
     g.save();g.globalAlpha=clamp(p.D/18,0,1)
     g.transform((bx-ax)/len,(by-ay)/len,p.ix,p.iy,ax,ay);g.drawImage(face,sx,0,sw,face.height,(len-wide)/2,0,wide,wall);g.restore()
    }
    // A thin line of foam at the foot.
    run(foot(1),2.2,'#e4f8f552',deep)
    // Grass on the near bank grows up over the water.
    for(const p of list){
     const a=clamp((-p.iy+.1)/.45,0,1)*clamp(p.fade*2,0,1);if(!a)continue
     const q=p.next,len=Math.hypot(q.x-p.x,q.y-p.y),k=1.75,sx=p.s*k%W
     g.save();g.globalAlpha=a;g.transform((q.x-p.x)/len,(q.y-p.y)/len,-p.ix,-p.iy,p.x+p.ix*9,p.y+p.iy*9)
     g.drawImage(grass,sx,0,Math.min(len*k+1.5,W-sx),48,-.5,0,len+1.2,LIP);g.restore()
    }
   }
  }
  g.restore()
 }
 // Column 0 bamboo, 1 timber, 2 stone steps. Drawn lengthwise along angle "a", never upside down.
 const cuts=new Map()
 function piece(g,col,x,y,a,len,w,snow=0){
  art();if(!wood.naturalWidth)return false
  const key=col+'|'+(snow>=.4);let cv=cuts.get(key)
  if(!cv){
   cv=document.createElement('canvas');cv.width=240;cv.height=480;const c=cv.getContext('2d')
   c.drawImage(wood,248*col+4,4,240,480,0,0,240,480)
   if(snow>=.4){c.globalCompositeOperation='source-atop';c.fillStyle=col===2?'#dfeaf35c':'#eaf4fb80';c.fillRect(0,0,240,480)}
   cuts.set(key,cv)
  }
  let t=a-Math.PI/2;while(t>Math.PI/2)t-=Math.PI;while(t<=-Math.PI/2-.001)t+=Math.PI
  g.save();g.translate(x,y);g.imageSmoothingQuality='high'
  if(col<2){g.save();g.translate(7,14);g.rotate(t);g.fillStyle='#06212c4d';g.beginPath();g.roundRect(-w/2+3,-len/2+30,w-6,len-60,6);g.fill();g.restore()}
  g.rotate(t);g.drawImage(cv,-w/2,-len/2,w,len);g.restore();return true
 }
 // A straight dock with its top edge at x, y, and a boat moored beside it.
 function dock(g,x,y,w,h){
  art();if(!pier.naturalWidth)return
  const ring=(cx,cy,r)=>{g.strokeStyle='#e4f8f58c';g.lineWidth=1.6;g.beginPath();g.ellipse(cx,cy,r,r*.38,0,0,7);g.stroke()}
  const shade=(cx,cy,a,b)=>{g.fillStyle='#06212c55';g.beginPath();g.ellipse(cx,cy,a,b,0,0,7);g.fill()}
  g.save();g.imageSmoothingQuality='high'
  g.fillStyle='#06212c4d';g.beginPath();g.roundRect(x-w*.36+8,y+h*.56,w*.74,h*.42,8);g.fill()
  for(const s of [-1,1])ring(x+s*w*.33,y+h*.965,11)
  const bx=x+w*.5+34,by=y+h*.46,bh=h*.54,bw=bh*141/300
  shade(bx+4,by+bh*.55,bw*.56,bh*.47);ring(bx,by+bh*.9,bw*.42)
  g.drawImage(pier,214,4,141,300,bx-bw/2,by,bw,bh)
  // Mooring rope from the dock's front post to the bow.
  g.strokeStyle='#8d6f45';g.lineWidth=2;g.beginPath();g.moveTo(x+w*.42,y+h*.72);g.quadraticCurveTo(x+w*.6,y+h*.86,bx,by+bh*.04+4);g.stroke()
  g.drawImage(pier,4,4,206,300,x-w/2,y,w,h);g.restore()
 }
 // Is this point on the deck of a bridge? Keeps ripples off the planks.
 const onSpan=(w,x,y)=>[w.bridge,w.westBridge,w.dock,...(w.footbridges||[])].some(b=>{if(!b)return false;const dx=x-b.x,dy=y-b.y,c=Math.cos(b.a),d=Math.sin(b.a);return Math.abs(dx*c+dy*d)<b.len/2+12&&Math.abs(dy*c-dx*d)<b.w/2+16})
 return {setup,paint,bankGap,dock,onSpan,northBank,ashore,link,piece,square,join,riverLine,even,nearest,RIVER,STREAM,block:2*(RIVER.half-BLOCK)}
})()
window.SunkWater=SunkWater
