// The Underworld, map 2: ground, river, walls, props, light, the map screen and finding the way. Where things are is in
// underworld-map.js. So far only the layout: no quests, no enemies, and no way in from the game but the link #underworld
// (or #underworld-NAME with a place's id, such as #underworld-gate). Nothing there is saved.
// It works like the Dragon Palace (dragon-sea.js): a map of its own with r.subzone 'underworld'. Its ground is painted tile
// by tile, in steps, like the mountain's. Art: tools/cut-underworld.py, loaded on entry and freed on exit, so keep it out of sw.js.
const Underworld=(()=>{
 const D=UnderworldMap,ID='underworld',NAME='The Underworld',M=unitsPerMetre,SIZE=D.SIZE,W=SIZE*M
 // ===== UNDERWORLD TUNING =====
 const ROAD={main:50,last:44,loop:44,ways:42,side:31}     // half the width of each class of road, in map steps
 const LAMPS={main:38,last:46,loop:50,ways:46,side:78}    // metres between the lanterns along it
 const NIGHT=[60,66,92]                                   // how much red, green and blue is left in the dark, out of 255
 const LAMP_LIGHT='#78ff96',LAMP_POOL='#b9dcbf',FIRE='#ff8a3c',GOLD='#ffd070',COLD='#9fd8ff'
 const LAMP_SIZE=.74,FLICKER=.16                          // how far lamps reach (1 = as before), and how unsteady they burn
 const FOG={low:.8,high:.2,hole:135,size:4.6,drift:[13,5]} // fog lying behind things, lit by the lamps, and the pale fog over everything (0 to 1), how far it parts round Wukong, how large its billows are, how fast it crawls
 const FOGGY=1.35                                         // how much thicker in the marsh and at Shade Mountain
 const GRIM={near:.12,open:.03,reach:150}                // hands, bones and chains: how often beside a road, how often further off, and from how far hands turn to Wukong
 const HERO_LIGHT=225                                     // size of the soft light round Wukong
 const WATER='#74383e',BANK=44                            // the river's colour; how high its far bank looks
 const WALL={thick:44,tall:118}                           // the walls, in map steps
 const FLOOR_SIZE=.62                                     // map steps per dot of the ground paintings: smaller = finer
 const LITTER=[210,.62]                                   // things lying on the ash: one spot in so many steps, and how often it holds something
 const FADE=.4                                            // how solid a thing is with Wukong behind it
 const TREES=170,SPIRES=[190,430]                         // height of a tree, and of the rock spires
 // =============================
 const BOX={gate:[0,0,623,567],tower:[627,0,207,524],inn:[838,0,788,508],hall:[0,571,1049,491],spire:[1053,571,216,444],tree:[1273,571,343,424],thin:[0,1066,176,374],wall:[180,1066,1040,325],wheel:[1224,1066,363,307],house:[0,1444,401,300],stall:[405,1444,320,299],hut:[729,1444,398,296],mirror:[1131,1444,208,294],banner:[1343,1444,93,281],shrine:[1440,1444,187,271],grave:[0,1748,155,217],boulder:[159,1748,313,191],lily:[476,1748,225,177]}
 // The first area's own sheet, art/underworld-springs.webp. railL and railR are the terrace's front railings: they stand before him.
 const SPRINGS={terrace:[0,0,1033,525],home:[1037,0,326,471],spring:[0,529,664,399],shrineT:[668,529,246,340],wood:[918,529,482,340],well:[0,932,258,340],lantern:[262,932,99,300],table:[365,932,539,300],lanternT:[908,932,109,300],burner:[1021,932,156,297],cart:[0,1276,520,277],rope:[524,1276,283,245],jars:[811,1276,259,241],railL:[0,205,386,197],railR:[648,205,385,197]}
 for(const [k,b] of Object.entries(SPRINGS))BOX[k]=[...b,'springs']
 // What lies on the ground, art/underworld-floor.webp: the round court of the Ghost Gate, and small things strewn about.
 const FLOOR={court:[0,0,858,670],grass1:[862,0,190,113],grass2:[1056,0,190,145],grass3:[862,149,190,101],grass4:[1056,149,190,111],stones1:[862,264,190,86],stones2:[1056,264,190,96],stones3:[862,364,190,96],stones4:[1056,364,190,87],cracks:[862,464,190,120],clods:[1056,464,190,118],roots:[862,588,190,124],petals:[1056,588,190,106]}
 // Grim things, art/underworld-grim.webp. The upright ones face us, so stand them by a level path or a gate, by hand, in DRESS.
 const GRIM_ART={post:[0,0,114,250],stake:[118,0,170,223],tablet:[292,0,158,223],hand:[454,0,151,211],charms:[609,0,233,190],hands:[0,254,202,182],chain:[206,254,218,147],ribs:[428,254,234,141],skull:[666,254,226,132],arm:[0,440,230,126],bones:[234,440,240,114],claw:[478,440,222,99]}
 for(const [k,b] of Object.entries(GRIM_ART))BOX[k]=[...b,'grim']
 const STREWN=[['hand',62,3],['hands',58,2],['claw',30,3],['arm',40,2],['skull',34,2],['ribs',42,2],['bones',34,3],['chain',40,2]]   // kind, height, how common
 const TURNED={lantern:'lanternT',shrine:'shrineT'},TURN=[20,70],TURN_REACH=7   // turned drawings, used where the nearest road (in metres) slants between these degrees
 const FLAT=['rope','terrace','claw','bones','chain']                            // these lie on the ground: he is always drawn over them
 const pt=(x,y)=>({x,y})
 function hash(a,b,c=0){let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 // A smooth line through the points, one point about every `gap` metres.
 function curve(p,gap=4,closed=false){
  const n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))],out=[]
  for(let i=0;i<(closed?n:n-1);i++){
   const a=g(i-1),b=g(i),c=g(i+1),e=g(i+2),m=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/gap)),q=[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],r=[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6]
   for(let k=0;k<m;k++){const t=k/m,u=1-t;out.push([0,1].map(j=>u*u*u*b[j]+3*u*u*t*q[j]+3*u*t*t*r[j]+t*t*t*c[j]))}
  }
  if(!closed)out.push(p[n-1]);return out
 }
 const area=p=>p.reduce((s,q,i)=>{const o=p[(i+1)%p.length];return s+q[0]*o[1]-o[0]*q[1]},0),sunwise=p=>area(p)<0?p.reverse():p   // all shapes run the same way round, or they would cut holes in each other
 const trace=(p,k=1,closed=false)=>{const o=new Path2D();p.forEach((q,i)=>i?o.lineTo(q[0]*k,q[1]*k):o.moveTo(q[0]*k,q[1]*k));if(closed)o.closePath();return o}

 // ---------- The plan: worked out once, on the first visit ----------
 let P=null
 function plan(){
  if(P)return P
  const rivers=D.RIVER.map(([p,half])=>({pts:curve(p),half}))
  const wet=(x,y)=>{let d=1e9;for(const r of rivers)for(const q of r.pts){const e=Math.hypot(q[0]-x,q[1]-y)-r.half;if(e<d)d=e}return d}
  // Where a road meets the river it goes straight over, on a bridge.
  const bridges=[],roads=[]
  for(const [kind,list] of Object.entries(D.ROADS))for(const raw of list){
   const pts=curve(raw),out=[];let from=-1
   for(let i=0;i<pts.length;i++){
    if(wet(...pts[i])<5){if(from<0)from=Math.max(0,i-1);continue}
    if(from>=0){
     const a=pts[from],b=pts[i],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,look=D.BRIDGES.reduce((m,o)=>Math.hypot(o[0]-x,o[1]-y)<Math.hypot(m[0]-x,m[1]-y)?o:m)[2]
     if(!bridges.some(o=>Math.hypot(o.x-x,o.y-y)<14))bridges.push({x,y,len:Math.hypot(b[0]-a[0],b[1]-a[1])+5,a:Math.atan2(b[1]-a[1],b[0]-a[0]),look,half:look==='thin'?2.3:look==='wood'?3:4.2,ends:[a,b]})
     from=-1
    }
    out.push(pts[i])
   }
   roads.push({kind,half:ROAD[kind]/M,pts:out})
  }
  // The mask: one dot per metre. Red: he can't go there. Green: keep things off it. Blue: rock masses.
  const cv=SeaMemory.canvas();cv.width=cv.height=SIZE
  const g=cv.getContext('2d',{willReadFrequently:true});g.lineJoin=g.lineCap='round';g.fillStyle='#000';g.fillRect(0,0,SIZE,SIZE);g.globalCompositeOperation='lighter'
  const stroke=(p,w,col,closed)=>{g.strokeStyle=col;g.lineWidth=w;g.stroke(trace(p,1,closed))},round=(x,y,a,b,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,7);g.fill()}
  const e=D.EDGE;g.strokeStyle='#00f';g.lineWidth=e[1]*2;g.strokeRect(0,0,SIZE,SIZE)
  for(const [x,y,a,b] of D.PEAKS)round(x,y,a,b,'#00f')
  for(const r of rivers){stroke(r.pts,r.half*2-2.2,'#f00');stroke(r.pts,r.half*2+5,'#0f0')}
  for(const [x,y,a,b] of D.POOLS){round(x,y,a-.6,b-.6,'#f00');round(x,y,a+3,b+3,'#0f0')}
  for(const r of roads)stroke(r.pts,r.half*2+3.5,'#0f0')
  for(const o of D.PLACES)if(o.yard)round(o.at[0],o.at[1],o.yard[0]+2,o.yard[1]+2,'#0f0')
  for(const b of bridges)stroke(b.ends,b.half*2+10,'#0f0')
  g.globalCompositeOperation='source-over'
  // Buildings. One that would stand in a road or in water moves to the nearest free spot.
  let px=g.getImageData(0,0,SIZE,SIZE).data
  const read=(x,y)=>x<0||y<0||x>=SIZE||y>=SIZE?1:px[((y|0)*SIZE+(x|0))*4+1]|px[((y|0)*SIZE+(x|0))*4]
  const roadAt=(x,y,but)=>{let d=1e9;for(const r of roads)if(r!==but)for(const q of r.pts){const n=Math.hypot(q[0]-x,q[1]-y)-r.half;if(n<d)d=n}return d}
  const HOUSES=['hall','inn','house','hut','tower','wheel']
  const things=[],feet=[],moved=[]
  const DEEP={gate:0,hall:9,inn:7,house:6,hut:6,tower:4,stall:3,shrine:3,home:2,table:3.4,jars:2,well:3,cart:3,burner:1.4,wood:2,wheel:4,mirror:3,grave:1,boulder:4,spire:3,tree:1.4,thin:1.2,banner:.6,lantern:1.1,lanternT:1.1,shrineT:3,lily:0}
  const width=(k,h)=>BOX[k][2]/BOX[k][3]*h/M
  const free=(k,x,y,h,own)=>{
   const w=width(k,h)*(k==='tree'||k==='thin'?.12:.47),d=DEEP[k]
   for(const u of [-w,-w/2,0,w/2,w])for(const v of [-d,-d/2,0,1])if(roadAt(x+u,y+v)<1.2||wet(x+u,y+v)<2||own&&((x+u-own.at[0])/(own.yard?.[0]*.72||1))**2+((y+v-own.at[1])/(own.yard?.[1]*.72||1))**2<1)return false
   for(const q of D.POOLS)if(((x-q[0])/(q[2]+w))**2+((y-q[1])/(q[3]+d))**2<1)return false
   if(HOUSES.includes(k)&&things.some(o=>HOUSES.includes(o.k)&&Math.abs(o.x/M-x)<(o.w/M+width(k,h))*.46&&Math.abs(o.y/M-y)<Math.max(9,(o.y/M>y?o.h:h)/M*.8)))return false   // no house hides another
   return !feet.some(f=>x+w>f[0]-1&&x-w<f[2]+1&&y+1>f[1]-1&&y-d<f[3]+1)
  }
  const add=(k,x,y,h,flip,own)=>{
   if(own!==undefined&&!free(k,x,y,h,own)){
    let best=null;for(let r=2;r<40&&!best;r+=2)for(let i=0;i<20;i++){const a=i/20*6.283-1.571,u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;if(free(k,u,v,h,own)){best=[u,v];break}}
    if(best){moved.push([own?.id,k,Math.round(Math.hypot(best[0]-x,best[1]-y))]);[x,y]=best}else{moved.push([own?.id,k,'left out']);return}
   }
   const w=width(k,h);things.push({k,x:x*M,y:y*M,h,w:w*M,flip:!!flip})
   if(DEEP[k]){const q=w*(k==='tree'||k==='thin'?.1:k==='spire'?.4:.46);feet.push([x-q,y-DEEP[k],x+q,y+.3])}
  }
  const sites=D.PLACES.map(o=>({...o}));
  for(const o of sites.slice().sort((a,b)=>(b.main||0)-(a.main||0)))for(const [k,dx,dy,h,flip] of o.things.slice().sort((a,b)=>b[3]-a[3]))add(k,o.at[0]+dx,o.at[1]+dy,h,flip,k==='gate'?undefined:o)
  for(const [k,x,y,h,flip] of D.DRESS)add(k,x,y,h,flip)
  // A terrace he can walk up on: x and y are the foot of its steps, then its width in metres.
  const floors=[]
  for(const [x,y,wide] of D.TERRACES){
   const q=wide/BOX.terrace[2],u=v=>x-wide/2+v*q,top=y-BOX.terrace[3]*q,v=n=>top+n*q,piece=(k,cx,base)=>things.push({k,x:u(cx)*M,y:v(base)*M,h:BOX[k][3]*q*M,w:BOX[k][2]*q*M,flip:false})
   piece('terrace',516,525);piece('railL',193,402);piece('railR',840,402);piece('home',518,135);const m=things[things.length-1];m.h=205;m.w=205*BOX.home[2]/BOX.home[3]
   feet.push([u(0),v(40),u(1033),v(402)],[u(318),v(300),u(716),v(525)])
   floors.push({open:[[235,115],[800,115],[930,262],[646,262],[646,560],[392,560],[392,262],[105,262]].map(([a,b])=>[u(a),v(b)]),shut:[x-m.w/M*.42,v(135)-1.6,m.w/M*.84,1.9]})
  }
  for(const [x,y,a,b,k] of D.POOLS)if(k==='gold'){const h=a*2*M*BOX.spring[3]/BOX.spring[2];things.push({k:'spring',x:x*M,y:y*M+h*.41,h,w:a*2*M,flip:x%2>=1})}
  // Walls, open where a road comes through.
  const walls=[]
  for(const side of D.WALLS.flatMap(w=>w.curve?[w]:w.pts.slice(1).map((b,i)=>({...w,pts:[w.pts[i],b],middle:w.pts.slice(0,4).reduce((s,o)=>s+o[0]/4,0)})))){
   const w=side
   const p=w.curve?curve(w.pts,3):w.pts.flatMap((a,i)=>{const b=w.pts[i+1];if(!b)return [a];const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3);return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
   let run=[],gap=[]
   const close=()=>{if(run.length>1)walls.push(run);run=[]},door=()=>{
    if(!gap.length)return
    const a=gap[0],b=gap[gap.length-1],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;gap=[]
    if(Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0])*.6)things.push({k:'gate',x:x*M,y:y*M+16,h:w.gate,w:width('gate',w.gate)*M,flip:false})
    else for(const q of [a,b])add('lantern',q[0]+(x>(w.middle||0)?5:-5),q[1]+(q===a?-3:3)*Math.sign(b[1]-a[1]),130)
   }
   for(const q of p){const wide=roadAt(...q);if(wide<(Math.abs(w.pts[0][0]-w.pts[w.pts.length-1][0])>9?2.4:4.6)){close();gap.push(q)}else{door();run.push(q)}}
   door();close()
  }
  for(const w of walls)stroke(w,WALL.thick/M+1.2,'#ff0')
  for(const f of feet){g.fillStyle='#ff0';g.fillRect(f[0],f[1],f[2]-f[0],f[3]-f[1])}
  // Lanterns along the roads, left and right in turn.
  const lamps=[]
  const lamp=(x,y,size,col=LAMP_LIGHT,up=70)=>lamps.push({x,y:y-up,size,col})
  for(const b of bridges)for(const [q,s] of [[b.ends[0],-1],[b.ends[1],1]])for(const k of [-1,1])add('lantern',q[0]+Math.cos(b.a)*s*3-Math.sin(b.a)*k*(b.half+2),q[1]+Math.sin(b.a)*s*3+Math.cos(b.a)*k*(b.half+2),110)
  const inYard=(x,y)=>D.PLACES.some(o=>o.yard&&((x-o.at[0])/(o.yard[0]+3))**2+((y-o.at[1])/(o.yard[1]+3))**2<1)
  for(const r of roads){
   let since=LAMPS[r.kind]*.5,side=1
   for(let i=1;i<r.pts.length;i++){
    const a=r.pts[i-1],b=r.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);since+=l;if(since<LAMPS[r.kind]||l>9)continue
    const u=(b[0]-a[0])/l,v=(b[1]-a[1])/l
    for(const s of [side,-side]){const x=b[0]-v*s*(r.half+2.6),y=b[1]+u*s*(r.half+2.6);if(inYard(x,y)||roadAt(x,y)<1.3||roadAt(x,y,r)<4||wet(x,y)<2||feet.some(f=>x>f[0]-2&&x<f[2]+2&&y>f[1]-2&&y<f[3]+2)||things.some(o=>(o.k==='lantern'||o.k==='shrine')&&Math.hypot(o.x/M-x,o.y/M-y)<16||o.k==='burner'&&Math.hypot(o.x/M-x,o.y/M-y)<5))continue;add('lantern',x,y,100);since=0;side=-s;break}
   }
  }
  // What stands beside a slanting road is turned with it: its foot runs along the road's edge and its front looks at the road.
  for(const o of things){
   if(!TURNED[o.k]||o.y/M<0)continue
   const x=o.x/M,y=(o.y-6)/M;let d=TURN_REACH,q=null
   for(const w of roads)for(let i=1;i<w.pts.length;i++){const a=w.pts[Math.max(0,i-2)],b=w.pts[Math.min(w.pts.length-1,i+1)],n=Math.hypot(w.pts[i][0]-x,w.pts[i][1]-y)-w.half;if(n<d&&Math.hypot(b[0]-a[0],b[1]-a[1])<30){d=n;q=[a,b]}}
   if(!q||inYard(x,y)&&!o.free)continue
   const u=q[1][0]-q[0][0],v=q[1][1]-q[0][1],lean=Math.abs(Math.atan(v/(u||1e-6)))*57.3
   if(lean>TURN[0]&&lean<TURN[1]){o.k=TURNED[o.k];o.w=BOX[o.k][2]/BOX[o.k][3]*o.h;o.flip=u*v<0}
  }
  for(const o of things){
   if(o.k==='lantern'||o.k==='lanternT')lamp(o.x,o.y,300,LAMP_LIGHT,o.h*.75)
   else if(o.k==='shrine'||o.k==='shrineT')lamp(o.x,o.y,230,LAMP_LIGHT,o.h*.4)
   else if(o.k==='inn')for(const q of [-.44,-.19,.16,.43])lamp(o.x+o.w*q,o.y,200,GOLD,o.h*.3)
   else if(o.k==='home')lamp(o.x,o.y,430,GOLD,o.h*.65)
   else if(o.k==='mirror')lamp(o.x,o.y,460,GOLD,o.h*.6)
   else if(o.k==='wheel')lamp(o.x,o.y,900,GOLD,o.h*.5)
   else if(o.k==='gate')lamp(o.x,o.y,420,LAMP_LIGHT,o.h*.25)
   else if(o.k==='hall')for(const q of [-.3,0,.3])lamp(o.x+o.w*q,o.y,o.h,'#ff9a78',o.h*.3)
  }
  for(const [x,y,a,b,k] of D.POOLS)if(k!=='marsh')lamp(x*M,y*M,a*M*2.1+130,k==='gold'?GOLD:k==='ice'?COLD:FIRE,0)
  // Graves and knives stand in rows round their place.
  for(const o of sites)for(let i=0,n=o.graves||o.spikes||(o.orchard?26:0);i<n;i++){
   const t=i*2.4,r=(o.yard[0]+3)+Math.sqrt(i)*5.2,x=o.at[0]+Math.cos(t)*r,y=o.at[1]+Math.sin(t)*r*.72
   const k=o.graves?'grave':o.spikes?'spire':'tree',h=o.graves?62+hash(i,3)*30:o.spikes?120+hash(i,4)*150:TREES*(.8+hash(i,5)*.5);if(free(k,x,y,h))add(k,x,y,h,i%2)
  }
  for(const f of feet){g.fillStyle='#ff0';g.fillRect(f[0],f[1],f[2]-f[0],f[3]-f[1])}
  // The bridges and the roads are always open.
  g.globalCompositeOperation='multiply'
  for(const b of bridges)stroke([[b.x-Math.cos(b.a)*b.len/2,b.y-Math.sin(b.a)*b.len/2],[b.x+Math.cos(b.a)*b.len/2,b.y+Math.sin(b.a)*b.len/2]],b.half*2-1.4,'#0ff')
  for(const o of floors){g.fillStyle='#0ff';g.fill(trace(o.open,1,true));g.globalCompositeOperation='lighter';g.fillStyle='#f00';g.fillRect(...o.shut);g.globalCompositeOperation='multiply'}
  px=g.getImageData(0,0,SIZE,SIZE).data;cv.width=0
  const mask=new Uint8Array(SIZE*SIZE);for(let i=0;i<mask.length;i++)mask[i]=(px[i*4]>90?1:0)|(px[i*4+1]>90?2:0)|(px[i*4+2]>90?4:0)
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(x<e[0]||y<e[0]||x>=SIZE-e[0]||y>=SIZE-e[0])mask[y*SIZE+x]|=1
  // Shapes of the ground, cut into short lengths so that a tile only paints what it holds.
  const shapes=[]
  const wob=(i,s,k)=>(hash(Math.floor(i/3),s,k)*(1-(i%3)/3)+hash(Math.floor(i/3)+1,s,k)*((i%3)/3)-.5)
  function ribbon(pts,half,seed,extra,shake){
   const out=[],L=22;for(let s=0;s<pts.length-1;s+=L){
    const to=Math.min(pts.length-1,s+L+1),l=[],r=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9
    for(let i=s;i<=to;i++){
     const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=-(b[1]-a[1])/n,v=(b[0]-a[0])/n,p=[pts[i][0]*M,pts[i][1]*M],hl=half+extra+wob(i,seed,1)*shake,hr=half+extra+wob(i,seed,2)*shake
     l.push([p[0]+u*hl,p[1]+v*hl]);r.push([p[0]-u*hr,p[1]-v*hr]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])
    }
    const path=trace(sunwise(l.concat(r.reverse())),1,true)
    if(s===0||to===pts.length-1){const q=pts[s===0?0:to];path.moveTo(q[0]*M+half+extra,q[1]*M);path.arc(q[0]*M,q[1]*M,half+extra,0,7);if(s===0&&to===pts.length-1){const z=pts[to];path.moveTo(z[0]*M+half+extra,z[1]*M);path.arc(z[0]*M,z[1]*M,half+extra,0,7)}}
    const pad=half+extra+shake;out.push({path,x0:x0-pad,y0:y0-pad,x1:x1+pad,y1:y1+pad})
   }
   return out
  }
  const oval=(x,y,a,b,seed,extra)=>{const p=[];for(let i=0;i<13;i++){const t=i/13*6.2832,k=1+(hash(i,seed,7)-.5)*.07;p.push([x*M+Math.cos(t)*(a*M*k+extra),y*M+Math.sin(t)*(b*M*k+extra)])}return {path:trace(sunwise(curve(p,14,true)),1,true),x0:x*M-a*M*1.1-20,x1:x*M+a*M*1.1+20,y0:y*M-b*M*1.1-20,y1:y*M+b*M*1.1+20}}
  const layers={river:[],bank:[],paved:[],pools:[]}
  rivers.forEach((r,i)=>{layers.river.push(...ribbon(r.pts,r.half*M,900+i,0,46));layers.bank.push(...ribbon(r.pts,r.half*M,900+i,9,46))})
  // Roads and yards as PaintedGround.shape wants them: lines with a half width, and ovals. Roads don't run on under the water.
  const ways=[]
  for(const r of roads){
   const l=[];for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],x=(b[0]-a[0])*M,y=(b[1]-a[1])*M;if(Math.hypot(x,y)<9*M)l.push([a[0]*M,a[1]*M,x,y,x*x+y*y||1])}
   for(let i=0;i<l.length;i+=20){const q=l.slice(i,i+20),xs=q.flatMap(e=>[e[0],e[0]+e[2]]),ys=q.flatMap(e=>[e[1],e[1]+e[3]]),h=r.half*M;ways.push({l:q,half:h,kind:r.kind,x0:Math.min(...xs)-h,x1:Math.max(...xs)+h,y0:Math.min(...ys)-h,y1:Math.max(...ys)+h})}
  }
  D.PLACES.forEach((o,i)=>{if(!o.yard)return;const [a,b,kind]=o.yard,x=o.at[0]*M,y=o.at[1]*M,box={x0:x-a*M,x1:x+a*M,y0:y-b*M,y1:y+b*M};ways.push({o:{x,y,rx:a*M,ry:b*M},...box})
   if(kind==='paved')layers.paved.push({...oval(o.at[0],o.at[1],a,b,i,-26),x,y,a:a*M-26,b:b*M-26,court:o.id==='gate'})})
  D.POOLS.forEach(([x,y,a,b,kind],i)=>layers.pools.push({...oval(x,y,a,b,500+i,0),edge:oval(x,y,a,b,500+i,13).path,kind,x:x*M,y:y*M,a:a*M,b:b*M}))
  // The colour of the country, small and soft: one dot is eight metres.
  const K=8,tint=SeaMemory.canvas();tint.width=tint.height=Math.ceil(SIZE/K)
  const t=tint.getContext('2d');t.scale(1/K,1/K);t.fillStyle=D.COUNTRY[D.COUNTRY.length-1].tint;t.fillRect(0,0,SIZE,SIZE)
  const lands=D.COUNTRY.filter(o=>o.blob).map(o=>({...o,path:trace(curve(o.blob,20,true),1,true)}))
  for(const o of lands.slice().reverse())for(const [w,a] of [[70,.2],[40,.35],[0,1]]){t.globalAlpha=a;t.fillStyle=t.strokeStyle=o.tint;t.lineWidth=w;t.lineJoin='round';if(w)t.stroke(o.path);else t.fill(o.path)}
  // Pieces of wall, each drawn in its turn from north to south.
  const pieces=[]
  for(const w of walls)for(let i=0;i<w.length-1;i+=4){
   const p=w.slice(i,i+5).map(q=>[q[0]*M,q[1]*M]);pieces.push({wall:p,x:(p[0][0]+p[p.length-1][0])/2,y:Math.max(...p.map(q=>q[1]))+WALL.thick/2,w:Math.abs(p[0][0]-p[p.length-1][0])+90,h:WALL.tall+Math.abs(p[0][1]-p[p.length-1][1])+60})
  }
  return P={rivers,bridges,roads,things,lamps,mask,layers,ways,tint,lands,pieces,walls,moved,sites,gates:things.filter(o=>o.k==='gate'),wet,roadAt}
 }
 const bit=(x,y,b)=>{const i=x/M|0,j=y/M|0;return i<0||j<0||i>=SIZE||j>=SIZE?b===1:(P.mask[j*SIZE+i]&b)!==0}

 // ---------- What grows: worked out cell by cell as he gets near (a cell is one ground tile) ----------
 const cells=new Map(),pen=document.createElement('canvas').getContext('2d')
 const landAt=(x,y)=>{for(const o of P.lands)if(pen.isPointInPath(o.path,x/M,y/M))return o;return D.COUNTRY[D.COUNTRY.length-1]}
 function cell(i,j){
  const id=i+','+j;let k=cells.get(id);if(k)return k
  const list=[],feet=[],X=i*512,Y=j*512,put=(k,x,y,h,flip,foot)=>{list.push({k,x,y,h,w:BOX[k][2]/BOX[k][3]*h,flip});if(foot)feet.push([x,y-foot*.35,foot,foot*.55])}
  const keep=P.things.filter(o=>/^(lantern|shrine|burner)/.test(o.k)&&o.x>X-90&&o.x<X+602&&o.y>Y-60&&o.y<Y+780),covers=(x,y)=>keep.some(o=>Math.abs(o.x-x)<62&&y>o.y-24&&y-o.y<190)   // no tree grows up in front of a light
  const near=(x,y,d)=>bit(x-d,y,2)||bit(x+d,y,2)||bit(x,y-d,2)||bit(x,y+d,2)
  const hides=(x,y)=>[60,110,160,220,290].some(d=>bit(x-40,y-d,2)||bit(x+40,y-d,2))   // a tall rock south of a road or a yard would stand in front of him
  const own=P.things.filter(o=>/^(charms|post|stake|tablet|hands?)$/.test(o.k)&&o.x>X-90&&o.x<X+602&&o.y>Y-60&&o.y<Y+650),crowds=(x,y)=>own.some(o=>Math.abs(o.x-x)<62&&y>o.y-26&&y-o.y<95)   // room round the grim things placed by hand
  for(let v=0;v<8;v++)for(let u=0;u<8;u++){
   const a=i*8+u,b=j*8+v,x=X+(u+.15+hash(a,b,1)*.7)*64,y=Y+(v+.15+hash(a,b,2)*.7)*64
   if(x<20||y<20||x>W-20||y>W-20||bit(x,y,2)||bit(x,y,1)&&!bit(x,y,4))continue
   if(crowds(x,y))continue
   const q=hash(a,b,3),s=hash(a,b,4),flip=hash(a,b,5)<.5
   if(bit(x,y,4)){   // rock masses
    if(near(x,y,40)||near(x,y,q<.42?74+s*40:64))continue
    if(q<.42&&!hides(x,y))put('spire',x,y,SPIRES[0]+s*s*(SPIRES[1]-SPIRES[0]),flip,46+s*34)
    else if(q<.6)put('boulder',x,y,70+s*60,flip,44)
    continue
   }
   const o=landAt(x,y),field=D.FIELDS.some(f=>((x/M-f[0])/f[2])**2+((y/M-f[1])/f[3])**2<1)
   if(field&&q<.62){put('lily',x,y,44+s*20,flip,0);continue}
   if(o.grim){   // most of them beside the roads, where he sees them
    const d=bit(x-46,y,2)||bit(x+46,y,2)||bit(x,y-40,2)||bit(x,y+40,2)?GRIM.near:GRIM.open
    if(hash(a,b,61)<d*o.grim&&!near(x,y,26)&&!keep.some(k=>Math.hypot(k.x-x,k.y-y)<70)){let n=hash(a,b,62)*STREWN.reduce((m,k)=>m+k[2],0);const [kind,h]=STREWN.find(k=>(n-=k[2])<0);put(kind,x,y,h*(.9+s*.25),flip,0);continue}
   }
   let t=o.trees*(hash(a>>2,b>>2,8)<.5?1.7:.35);if(q<t){if(!near(x,y,16)&&!covers(x,y))put(s<.6?'tree':'thin',x,y,TREES*(.75+s*.7),flip,11);continue}
   t+=o.rocks*(hash(a>>2,b>>2,9)<.4?1.6:.4);if(q<t){const big=s>.82&&!hides(x,y);if(!near(x,y,big?56:24+s*30)){put(big?'spire':'boulder',x,y,big?150+s*90:30+s*55,flip,big?34:14+s*24)}continue}
   t+=o.lilies||0;if(q<t){put('lily',x,y,38+s*16,flip,0);continue}
   if(q<t+(o.graves||0)&&!near(x,y,16))put('grave',x,y,54+s*24,flip,14)
  }
  k={list,feet,lamps:P.lamps.filter(o=>o.x>=X&&o.x<X+512&&o.y>=Y&&o.y<Y+512)}
  for(const o of P.things)if(o.x>=X&&o.x<X+512&&o.y>=Y&&o.y<Y+512)list.push(o)
  for(const o of P.pieces)if(o.x>=X&&o.x<X+512&&o.y>=Y&&o.y<Y+512)list.push(o)
  if(cells.size>140)cells.delete(cells.keys().next().value)
  cells.set(id,k);return k
 }
 function solid(x,y){
  if(x<0||y<0||x>=W||y>=W)return true
  if(!P)return false
  if(bit(x,y+14,1))return true
  const i=Math.floor(x/512),j=Math.floor(y/512),near=(a,b)=>{for(const f of cell(a,b).feet)if(((x-f[0])/(f[2]+8))**2+((y+14-f[1])/(f[3]+6))**2<1)return true;return false}
  if(near(i,j))return true
  const u=x-i*512,v=y-j*512
  return u<90&&near(i-1,j)||u>422&&near(i+1,j)||v<70&&near(i,j-1)||v>422&&near(i,j+1)
 }

 // ---------- The ground, one tile of 512 steps at a time ----------
 const fill=(g,img,k)=>{const p=g.createPattern(img,'repeat');p.setTransform(new DOMMatrix([k,0,0,k,0,0]));return p}
 // One thing from the floor sheet, lying on the ground.
 const strew=(g,k,x,y,wide,flip,a=1)=>{const b=FLOOR[k];if(!loaded(art.floor))return;g.save();g.globalAlpha=a;g.translate(x,y);g.scale(flip?-1:1,1);g.imageSmoothingQuality='high';g.drawImage(art.floor,...b,-wide/2,-wide*b[3]/b[2]/2,wide,wide*b[3]/b[2]);g.restore()}
 function* paintTile(X,Y){
  const K=TILE_SHARP,tile=SeaMemory.canvas();tile.width=tile.height=512*K
  const g=tile.getContext('2d');g.setTransform(K,0,0,K,-X*K,-Y*K);g.lineJoin=g.lineCap='round'
  const {layers:L,tint}=P,here=(l,m=0)=>l.filter(o=>o.x1>X-m&&o.x0<X+512+m&&o.y1>Y-m&&o.y0<Y+512+m)
  if(!art||!loaded(art.ground)||!loaded(art.road)){g.fillStyle='#8f8576';g.fillRect(X,Y,512,512);return tile}
  g.fillStyle=fill(g,art.ground,FLOOR_SIZE);g.fillRect(X,Y,512,512)
  // Ash blown into broad light and dark patches.
  for(let a=Math.floor(X/256)-1;a<X/256+3;a++)for(let b=Math.floor(Y/256)-1;b<Y/256+3;b++){const s=hash(a,b,11),r=130+hash(a,b,14)*150;foothills.glow(g,(a+hash(a,b,12))*256,(b+hash(a,b,13))*256,r,r*.5,s<.45?'#2c283048':s<.8?'#d8cdbb38':'#5d4a4438',hash(a,b,15)*.8-.4)}
  yield
  // Dry mud, half-buried stones, dead grass and roots, away from roads and water. Petals and spirit money only where the red flowers grow.
  const S=LITTER[0]
  for(let b=Math.floor((Y-80)/S);b*S<Y+512+80;b++)for(let a=Math.floor((X-110)/S);a*S<X+512+110;a++){
   const q=hash(a,b,21),x=(a+.15+hash(a,b,22)*.7)*S,y=(b+.15+hash(a,b,23)*.7)*S,k=hash(a,b,24)
   if(q>LITTER[1]||x<X-110||x>X+622||y<Y-80||y>Y+592||[-70,0,70].some(d=>bit(x+d,y,3)))continue
   const red=landAt(x,y).money,kind=k<.26?'cracks':k<.4?'stones2':k<.5?'stones3':k<.6?'stones4':k<.7?'roots':k<.8?'grass3':k<.9?'grass1':red?'petals':'grass4'
   strew(g,kind,x,y,kind==='cracks'?120+hash(a,b,25)*60:kind==='petals'?64:kind==='grass1'?58+hash(a,b,25)*20:80+hash(a,b,25)*46,hash(a,b,26)<.5,kind==='cracks'?.55:.85)
  }
  yield
  const river=here(L.river,60)
  if(river.length){
   const bank=here(L.bank,60),all=new Path2D();for(const o of river)all.addPath(o.path)
   g.fillStyle='#1c171d';for(const o of bank)g.fill(o.path)
   g.save();g.clip(all)
   g.fillStyle='#57505a';g.fillRect(X,Y,512,512)   // the far bank: a wall of rock down to the water
   for(let x=Math.floor(X/15)-1;x<X/15+36;x++)for(let y=Math.floor(Y/52)-1;y<Y/52+12;y++){const s=hash(x,y,51);g.fillStyle=s<.5?'#3a353f':'#6e6670';g.globalAlpha=.55;g.beginPath();g.moveTo(x*15,y*52+s*30);g.lineTo(x*15+6+s*9,y*52+s*30);g.lineTo(x*15+4+s*6,y*52+s*30+34);g.fill()}
   g.globalAlpha=1;yield
   g.translate(0,BANK)
   g.fillStyle='#17131a';for(const o of here(L.river,60+BANK)){g.save();g.translate(0,-5);g.fill(o.path);g.restore()}
   g.fillStyle=WATER;for(const o of here(L.river,60+BANK))g.fill(o.path)
   g.translate(0,-BANK);yield
   const deep=new Path2D();for(const o of here(L.river,60+BANK))deep.addPath(o.path,new DOMMatrix([1,0,0,1,0,BANK]))
   g.clip(deep)
   for(let a=Math.floor(X/170)-1;a<X/170+4;a++)for(let b=Math.floor(Y/110)-1;b<Y/110+6;b++){const s=hash(a,b,61);foothills.glow(g,(a+hash(a,b,62))*170,(b+hash(a,b,63))*110,70+s*90,16+s*18,s<.5?'#1f121890':'#8a4a4450',hash(a,b,64)*.5-.25)}
   g.strokeStyle='#b9807455';g.lineWidth=1.6
   for(let a=Math.floor(X/90)-1;a<X/90+7;a++)for(let b=Math.floor(Y/46)-1;b<Y/46+12;b++)if(hash(a,b,65)<.4){const x=(a+hash(a,b,66))*90,y=(b+hash(a,b,67))*46,l=14+hash(a,b,68)*34;g.beginPath();g.moveTo(x-l,y);g.quadraticCurveTo(x,y-4,x+l,y+1);g.stroke()}
   g.restore();yield
  }
  for(const o of here(L.pools,20)){
   if(o.kind==='gold')continue   // painted springs stand there
   const c={gold:['#7a6a58','#d9a430','#f6d778'],ice:['#8fa6b8','#a9d2e4','#eefaff'],lava:['#2e2226','#c94a1c','#ffb14a'],marsh:['#3c4640','#3f5a50','#7f9c88']}[o.kind]
   g.fillStyle='#1c171d';g.save();g.lineWidth=5;g.strokeStyle='#1c171d';g.stroke(o.edge);g.fillStyle=c[0];g.fill(o.edge);g.restore()
   g.fillStyle=c[1];g.fill(o.path);g.save();g.clip(o.path)
   foothills.glow(g,o.x,o.y+o.b*.25,o.a*.8,o.b*.55,c[2]+'aa',0)
   g.strokeStyle=c[2]+(o.kind==='marsh'?'66':'bb');g.lineWidth=o.kind==='lava'?3:1.8
   for(let i=0;i<o.a/9;i++){const x=o.x+(hash(i,o.x|0,71)*2-1)*o.a,y=o.y+(hash(i,o.x|0,72)*2-1)*o.b,l=10+hash(i,3,73)*26;g.beginPath();g.moveTo(x-l,y);o.kind==='ice'||o.kind==='lava'?(g.lineTo(x-l*.2,y+(hash(i,1,74)-.5)*20),g.lineTo(x+l,y+(hash(i,2,74)-.5)*18)):g.quadraticCurveTo(x,y-4,x+l,y);g.stroke()}
   g.restore()
  }
  // Roads and yards: trodden dust with one edge round all of them, so corners are round however they cross.
  const ways=P.ways.filter(o=>o.x1>X-170&&o.x0<X+682&&o.y1>Y-170&&o.y0<Y+682)
  if(ways.length){
   const [x0,y0]=yield* PaintedGround.shape(null,X,Y,ways),rim=[],out=PaintedGround.trace(x0,y0,0,rim)
   g.strokeStyle='#2a2120';g.globalAlpha=.05;for(let w=4;w<32;w+=5){g.lineWidth=w;g.stroke(out.line)}g.globalAlpha=1
   g.fillStyle=fill(g,art.road,FLOOR_SIZE);g.fill(out.area);yield
   g.save();g.clip(out.area)
   for(let a=Math.floor(X/170)-1;a<X/170+5;a++)for(let b=Math.floor(Y/110)-1;b<Y/110+6;b++){const s=hash(a,b,81);foothills.glow(g,(a+hash(a,b,82))*170,(b+hash(a,b,83))*110,70+s*70,18+s*24,s<.5?'#5c493840':'#efe0c340',hash(a,b,84)-.5)}
   // Darker, crumbled earth towards the edge, and a thin brown line that comes and goes.
   g.strokeStyle='#5e4634';g.globalAlpha=.045;for(let w=4;w<52;w+=4){g.lineWidth=w;g.stroke(out.line)}
   g.restore()
   const line=new Path2D();for(const [x,y,u,v] of rim)if(PaintedGround.drift(x/34,y/34,41)>-.2){line.moveTo(x-v*3.6,y+u*3.6);line.lineTo(x+v*3.6,y-u*3.6)}
   g.strokeStyle='#3a2c24b0';g.lineWidth=1.7;g.stroke(line);yield
   // Dead grass, clods and pebbles along it.
   let n=0
   for(const [x,y,u,v] of rim){
    const a=Math.round(x),b=Math.round(y),t=hash(a,b,42),z=hash(a,b,43);if(bit(x,y,1)&&!bit(x,y,4)&&P.wet(x/M,y/M)<2)continue
    if(t<.045){const k=['grass1','grass2','grass4','grass3'][z*4|0],w=34+hash(a,b,44)*26;strew(g,k,x+u*w*.3,y+v*w*.18-4,w,hash(a,b,45)<.5)}
    else if(t<.065){const w=48+z*34;strew(g,z<.5?'stones4':'stones2',x+u*w*.42,y+v*w*.24,w,hash(a,b,45)<.5,.9)}
    else if(t>.9)PaintedGround.stone(g,x+u*(hash(a,b,46)*12-3),y+v*(hash(a,b,46)*12-3),1.3+z*2.4)
    if(++n%60===0)yield
   }
   yield
   for(const o of here(L.paved,30)){
    if(o.court&&loaded(art.floor)){   // the court before the Ghost Gate is a painting of its own
     g.fillStyle='#2a212014';for(let i=2;i<17;i+=2){g.beginPath();g.ellipse(o.x,o.y+4,o.a+i,o.b+i,0,0,7);g.fill()};strew(g,'court',o.x,o.y,o.a*2);continue
    }
    g.fillStyle='#2c2522';g.save();g.lineWidth=5;g.strokeStyle='#2c2522cc';g.stroke(o.path);g.clip(o.path)
    if(loaded(art.paving)){g.fillStyle=fill(g,art.paving,.42);g.fillRect(X,Y,512,512);g.fillStyle='#b9b2bc50';g.fillRect(X,Y,512,512)}
    g.lineWidth=4;g.strokeStyle='#3a333899';for(const k of [.84,.5]){g.beginPath();g.ellipse(o.x,o.y,o.a*k,o.b*k,0,0,7);g.stroke()}
    g.restore()
   }
  }
  for(const b of P.bridges)if(Math.hypot(b.x*M-X-256,b.y*M-Y-256)<b.len*M/2+420)deck(g,b)
  yield
  // Ash and dust take the colour of the country they lie in.
  const q=tint.width/W;g.globalCompositeOperation='multiply';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.save();g.beginPath();g.rect(X,Y,512,512);g.clip();const x0=Math.max(0,Math.floor(X*q)-2),y0=Math.max(0,Math.floor(Y*q)-2),n=Math.ceil(512*q)+5;g.drawImage(tint,x0,y0,n,n,x0/q,y0/q,n/q,n/q);g.restore();g.globalCompositeOperation='source-over'
  return tile
 }
 // A bridge lies flat on its tiles: posts, planks or slabs, and a rail on each side.
 function deck(g,b){
  const l=b.len*M/2,h=b.half*M,c={silver:['#aeb6c2','#8b94a2','#e4eaf2'],gold:['#c99a3a','#a87a28','#f4d684'],thin:['#7a5b40','#5e4430','#a5835f'],stone:['#8c8790','#716c77','#bdb6bd'],wood:['#83654a','#694d37','#ad8c68']}[b.look]
  g.save();g.translate(b.x*M,b.y*M);g.rotate(b.a)
  g.fillStyle='#120d1266';g.fillRect(-l,-h+26,l*2,h*2+8)
  g.fillStyle='#211b20';for(let x=-l+30;x<l;x+=96)for(const s of [-1,1]){g.fillRect(x-9,s*h-10,18,38)}
  g.fillStyle='#211b20';g.fillRect(-l-3,-h-6,l*2+6,h*2+12);g.fillStyle=c[0];g.fillRect(-l,-h,l*2,h*2)
  const w=b.look==='stone'||b.look==='silver'||b.look==='gold'?44:15
  g.strokeStyle='#2a222880';g.lineWidth=1.6;for(let x=-l,i=0;x<l;x+=w,i++){g.fillStyle=hash(i,b.x|0,91)<.5?c[1]+'66':c[2]+'40';g.fillRect(x,-h,w,h*2);g.beginPath();g.moveTo(x,-h);g.lineTo(x+(hash(i,1,92)-.5)*3,h);g.stroke()}
  if(b.look!=='thin')for(const s of [-1,1]){g.fillStyle='#211b20';g.fillRect(-l,s*h-6,l*2,12);g.fillStyle=c[2];g.fillRect(-l,s*h-4,l*2,6);for(let x=-l+8;x<l;x+=62){g.fillStyle='#211b20';g.fillRect(x-7,s*h-15,14,26);g.fillStyle=c[2];g.fillRect(x-5,s*h-13,10,18)}}
  g.restore()
 }
 function render(X,Y){const it=paintTile(X,Y);let s;do s=it.next();while(!s.done);return s.value}

 // ---------- Art ----------
 let art=null,began=0
 const loaded=i=>!!i&&i.complete&&i.naturalWidth>0,cuts=new Map()
 function loadArt(){
  if(art)return
  began=performance.now();art={};for(const [n,src] of [['props','underworld-props'],['springs','underworld-springs'],['ground','underworld-ground'],['paving','tex-paving'],['road','underworld-road'],['floor','underworld-floor'],['grim','underworld-grim']]){const i=art[n]=SeaMemory.image();i.onload=()=>{if(run?.subzone===ID&&n!=='props'&&n!=='springs')repaintGround(run.land,()=>true);small=null};i.src='art/'+src+'.webp'}
 }
 function freeArt(){window.OldMonkey?.free();
  UnderworldMobs.free();for(const k of cuts.values())k.width=0
  cuts.clear();for(const i of Object.values(art||{})){i.onload=null;i.removeAttribute('src')}
  art=null;if(small)small.width=0;small=null;cells.clear();shown=null;if(P){P.tint.width=0;P=null}way=null;for(const k of [cloud,veil])if(k)k.width=0;cloud=veil=null
 }
 const ready=()=>!art||performance.now()-began>9000||Object.values(art).every(loaded)
 // Every picture is cut from the sheet once, about as large as it is ever drawn.
 function cutOut(k,h){
  const b=BOX[k],s=Math.min(1,Math.ceil(h*2/b[3]*4)/4),id=k+s;let o=cuts.get(id);if(o)return o
  const from=art?.[b[4]||'props'];if(!loaded(from))return null
  o=SeaMemory.canvas();o.width=Math.ceil(b[2]*s);o.height=Math.ceil(b[3]*s);const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(from,b[0],b[1],b[2],b[3],0,0,o.width,o.height);cuts.set(id,o);return o
 }
 const NOSHADE=['lily','gate','terrace','railL','railR','rope','spring','home','hand','hands','claw','arm','skull','ribs','bones','chain','charms']
 // One grim thing for a fight: `up` = how much of it has come out of the ground.
 function piece(g,k,x,y,h,flip,alpha=1,up=1){const p=cutOut(k,h);if(!p)return;const w=BOX[k][2]/BOX[k][3]*h;g.save();g.globalAlpha*=alpha;g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(p,0,0,p.width,Math.max(1,p.height*up),-w/2,-h*up,w,h*up);g.restore()}
 function thing(g,o,x,y,h=o.h){
  const p=cutOut(o.k,h);if(!p)return
  const w=BOX[o.k][2]/BOX[o.k][3]*h
  if(!NOSHADE.includes(o.k)){g.fillStyle='#120e1866';g.beginPath();g.ellipse(x,y-2,w*(o.k==='tree'||o.k==='thin'?.2:.5),Math.min(16,4+h*.05),0,0,7);g.fill()}
  if(o.flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(p,-w/2,y-h,w,h);g.restore()}else g.drawImage(p,x-w/2,y-h,w,h)
 }
 // A length of wall: its top seen from above, and its face towards us.
 let brick=null
 function rampart(g,o,ox,oy){
  const h=WALL.tall,t=WALL.thick/2,p=o.wall,n=p.length
  if(!brick&&loaded(art?.props)){const b=BOX.wall;brick=SeaMemory.canvas();brick.width=512;brick.height=128;brick.getContext('2d').drawImage(art.props,b[0]+20,b[1]+76,b[2]-40,b[3]-80,0,0,512,128)}
  const side=(k)=>p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let u=-(b[1]-a[1])/l,v=(b[0]-a[0])/l;if(p[n-1][0]<p[0][0]){u=-u;v=-v}return [q[0]+u*t*k+ox,q[1]+v*t*k+oy]})
  const near=side(1),far=side(-1)
  for(const s of [far,near])for(let i=1;i<n;i++){   // both long sides: the one towards us lies on top
   const a=s[i-1],b=s[i],q=new Path2D();q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);q.lineTo(b[0],b[1]-h);q.lineTo(a[0],a[1]-h);q.closePath();g.fillStyle='#6f6a72';g.fill(q)
   if(brick&&s===near){const f=g.createPattern(brick,'repeat'),k=(b[1]-a[1])/((b[0]-a[0])||1);if(Math.abs(k)<4){f.setTransform(new DOMMatrix([.62,.62*k,0,.95,0+ox,a[1]-h-(a[0]-ox)*k]));g.fillStyle=f;g.fill(q)}}
  }
  for(const i of [0,n-1]){const a=near[i],b=far[i];g.fillStyle='#6a656e';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(b[0],b[1]-h);g.lineTo(a[0],a[1]-h);g.closePath();g.fill();if(Math.abs(p[0][0]-p[n-1][0])<30&&p[i][1]>=Math.max(p[0][1],p[n-1][1])-1){g.lineWidth=2;g.strokeStyle='#1f1a20';g.stroke();g.lineWidth=1.2;for(let k=1;k<6;k++){g.beginPath();g.moveTo(a[0],a[1]-h*k/6);g.lineTo(b[0],b[1]-h*k/6);g.stroke()}}}
  const top=trace(near.concat(far.slice().reverse()).map(q=>[q[0],q[1]-h]),1,true);g.fillStyle='#8f8a92';g.fill(top)
  g.lineWidth=2;g.strokeStyle='#1f1a20';for(const s of [near,far])g.stroke(trace(s.map(q=>[q[0],q[1]-h])));g.stroke(trace(near))
  for(const s of [far,near])for(let i=0;i<n-1;i++)for(const f of [.05,.55]){const x=s[i][0]+(s[i+1][0]-s[i][0])*f,y=s[i][1]+(s[i+1][1]-s[i][1])*f-h;g.fillStyle='#6a656e';g.fillRect(x-5,y-10,11,13);g.fillStyle='#a8a2a6';g.fillRect(x-5,y-13,11,6);g.lineWidth=1.3;g.strokeRect(x-5,y-13,11,16)}
 }

 // ---------- Light: the picture is painted by day, then the dark is laid over it with holes for the lamps ----------
 let dark=null;const glows={}
 function glow(col){
  let k=glows[col];if(k)return k
  k=glows[col]=SeaMemory.canvas();k.width=k.height=64;const g=k.getContext('2d'),l=g.createRadialGradient(32,32,1,32,32,32);l.addColorStop(0,col+'ff');l.addColorStop(.35,col+'88');l.addColorStop(1,col+'00');g.fillStyle=l;g.fillRect(0,0,64,64);return k
 }
 // What the screen shows, in the numbers everything here is drawn with. A fight looks from further away (r.cam), so it sees more.
 function frame(r,cy,h){
  const z=r.cam?Math.max(.45,r.cam.zoom):1;if(z>.999)return {left:-gameHUD.wing,top:0,w:gameHUD.width,h}
  const w=gameHUD.width/z+12,x=r.cam.x-r.px+200,y=r.cam.y-r.py+cy;return {left:x-w/2,top:y-r.cam.cy/z-6,w,h:h/z+12}
 }
 function night(r,ox,oy,box,lights,t){
  const S=6,{left,top,w,h}=box,dw=Math.ceil(w/S),dh=Math.ceil(h/S);dark??=SeaMemory.canvas();if(dark.width!==dw||dark.height!==dh){dark.width=dw;dark.height=dh}
  const g=dark.getContext('2d');g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='rgb('+NIGHT+')';g.fillRect(0,0,dw,dh);g.globalCompositeOperation='lighter'
  const spot=(x,y,s,col,a)=>{g.globalAlpha=a;g.drawImage(glow(col),(x-left-s)/S,(y-top-s*.86)/S,s*2/S,s*1.72/S)}
  for(const o of lights){const x=o.x+ox,y=o.y+oy;const k=1-FLICKER*Math.max(0,Math.sin(t*2.3+o.x*.7)*Math.sin(t*7.1+o.y))**2;spot(x,y+20,o.size*(o.col===LAMP_LIGHT?LAMP_SIZE:1)*k,o.col===LAMP_LIGHT?LAMP_POOL:o.col,.72*k)}
  spot(200,r.py+oy-10,HERO_LIGHT,'#fff0d8',.55);g.globalAlpha=1
  c.save();c.globalCompositeOperation='multiply';c.imageSmoothingEnabled=true;c.drawImage(dark,left,top,dw*S,dh*S);c.globalCompositeOperation='screen'
  for(const o of lights){const x=o.x+ox,y=o.y+oy,s=Math.min(o.size*.3,70);c.globalAlpha=.42+.06*Math.sin(t*4+o.x);c.drawImage(glow(o.col),x-s,y-s,s*2,s*2)}
  c.restore()
 }
 let shown=null
 // Everything standing in the cells round the screen, from north to south. Made again when he crosses into another cell.
 function around(ox,oy,{left,top,w,h}){
  const i0=Math.floor((left-ox-360)/512),i1=Math.floor((left+w-ox+360)/512),j0=Math.floor((top-oy-60)/512),j1=Math.floor((top+h-oy+620)/512),id=[i0,i1,j0,j1].join()
  if(shown?.id===id)return shown
  const list=[],lamps=[];for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=cell(i,j);list.push(...k.list);lamps.push(...k.lamps)}
  list.sort((a,b)=>a.y-b.y);return shown={id,list,lamps}
 }
 // Fog: one small cloud picture that repeats without a seam, laid out twice at different speeds, with a hole round Wukong.
 let cloud=null,veil=null
 function billows(){
  if(cloud)return cloud
  const n=192;cloud=SeaMemory.canvas();cloud.width=cloud.height=n;const g=cloud.getContext('2d'),d=g.createImageData(n,n),e=t=>t*t*(3-2*t)
  const noise=(x,y,m,k)=>{const u=x/n*m,v=y/n*m,i=Math.floor(u),j=Math.floor(v),a=e(u-i),b=e(v-j),q=(p,o)=>hash(p%m,o%m,k);return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=noise(x,y,3,201)*.5+noise(x,y,7,202)*.27+noise(x,y,15,203)*.15+noise(x,y,31,204)*.08,k=(y*n+x)*4;d.data[k]=172;d.data[k+1]=188;d.data[k+2]=204;d.data[k+3]=255*e(Math.max(0,Math.min(1,(v-.4)/.26)))}
  g.putImageData(d,0,0);return cloud
 }
 function fog(r,cy,box,t,much,high){
  const S=7,{left,top,w,h}=box,dw=Math.ceil(w/S),dh=Math.ceil(h/S);veil??=SeaMemory.canvas();if(veil.width!==dw||veil.height!==dh){veil.width=dw;veil.height=dh}
  const g=veil.getContext('2d'),p=g.createPattern(billows(),'repeat');g.globalCompositeOperation='source-over';g.clearRect(0,0,dw,dh)
  for(const [k,v,a] of high?[[1.35,-1.2,1]]:[[1,1,.8],[1.6,-.6,.6]]){
   const z=FOG.size*k/S;p.setTransform(new DOMMatrix([z,0,0,z*.42,(t*FOG.drift[0]*v-r.px+200-left)/S,(t*FOG.drift[1]*v-r.py+cy-top)/S]));g.globalAlpha=a;g.fillStyle=p;g.fillRect(0,0,dw,dh)
  }
  // It parts round him, a little behind him as he runs.
  g.globalAlpha=1;g.globalCompositeOperation='destination-out';const R=FOG.hole*(high?1.1:1)/S;g.save();g.translate((200-left)/S,(cy+8-top)/S);g.scale(1,.62);const l=g.createRadialGradient(0,0,R*.25,0,0,R);l.addColorStop(0,'#000');l.addColorStop(.55,'#000a');l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(-R,-R,R*2,R*2);g.restore()
  c.save();c.globalAlpha=Math.min(1,much);c.imageSmoothingEnabled=true;c.drawImage(veil,left,top,dw*S,dh*S);c.restore()
 }
 // A soul's hand sways, and leans towards Wukong when he comes near. Its patch of earth stays where it is.
 function reach(g,o,x,y,r,t){
  const p=cutOut(o.k,o.h);if(!p)return
  const h=o.h,w=o.w,soil=.3,far=Math.hypot(o.x-r.px,o.y-r.py),pull=Math.max(0,1-far/GRIM.reach)*Math.sign(r.px-o.x)*(o.flip?-1:1)*h*.3,n=16
  g.save();g.translate(x,y);if(o.flip)g.scale(-1,1)
  g.drawImage(p,0,p.height*(1-soil),p.width,p.height*soil,-w/2,-h*soil,w,h*soil)
  for(let i=0;i<n;i++){
   const k=(i+1)/n,cut=p.height*(1-soil)/n,off=k*k*(Math.sin(t*1.1+o.x)*h*.05+pull)+k*Math.sin(t*2.6+o.x*1.7+k*2)*h*.012
   g.drawImage(p,0,p.height*(1-soil)-cut*(i+1),p.width,cut+1,-w/2+off,-h*soil-h*(1-soil)*k,w,h*(1-soil)/n+.6)
  }
  g.restore()
 }
 // Steam and incense: pale puffs that rise, widen and fade.
 function smoke(x,y,wide,n,size,t,a){c.save();for(let i=0;i<n;i++){const k=(t*.16+i/n)%1,s=size*(.5+k);c.globalAlpha=a*Math.sin(k*Math.PI);c.drawImage(glow('#f2ead8'),x+Math.sin(i*2.6)*wide+Math.sin(t*.7+i*2)*8*k-s,y-k*85-s*1.5,s*2,s*3)}c.restore()}
 // Spirit money, burnt for the dead, drifts over the first area.
 function money(r,h,t){
  const left=-gameHUD.wing,w=gameHUD.width;c.save()
  for(let i=0;i<9;i++){const x=((i*173+t*(16+i%4*5)-r.px)%(w+60)+w+60)%(w+60)-30+left,y=((i*229+t*(9+i%3*6)+Math.sin(t*.8+i)*18-r.py)%(h+60)+h+60)%(h+60)-30,k=Math.sin(t*1.3+i*1.9);c.save();c.translate(x,y);c.rotate(i+t*.35);c.scale(1,.35+.65*Math.abs(k));c.globalAlpha=.62;c.fillStyle='#c9bfa4';c.fillRect(-4.5,-4.5,9,9);c.fillStyle='#77684e';c.fillRect(-1.5,-1.5,3,3);c.restore()}
  c.restore()
 }
 let dense=1
 const hero=(r,cy)=>heroSprite({...r,x:200,y:cy})
 function view(r,q,cy,h){
  const m=r.land,ox=200-r.px,oy=cy-r.py,box=frame(r,cy,h),{left,top}=box,right=left+box.w,low=top+box.h,t=r.fxTime||r.time||0
  terrain(m,-ox,-oy,h)
  const {list,lamps}=around(ox,oy,box),line=r.py+20,mobs=[...UnderworldMobs.tick(r),...(window.OldMonkey?.folk(r)||[])].sort((a,b)=>a.y-b.y),shut=[];let done=!r.travel
  const troop=y=>{while(mobs.length&&mobs[0].y<=y){const m=mobs.shift();UnderworldMobs.draw(c,m,m.x+ox,m.y+oy,t);shut.push(m)}}   // enemies stand among the props
  for(const o of list)if(FLAT.includes(o.k)&&!(o.k==='rope'&&window.UnderworldQuests?.whole())){const x=o.x+ox,y=o.y+oy;if(x+o.w/2>left&&x-o.w/2<right&&y>top-8&&y-o.h<low)thing(c,o,x,y)}
  const thick=landAt(r.px,r.py).mist?FOGGY:1;dense+=(thick-dense)*.03;fog(r,cy,box,t,FOG.low*dense,false)
  for(const o of list){
   if(FLAT.includes(o.k))continue
   troop(o.y)
   if(!done&&o.y>line){hero(r,cy);done=true}
   const x=o.x+ox,y=o.y+oy;if(x+o.w/2<left-20||x-o.w/2>right+20||y<top-8||y-o.h>low+8)continue
   if(o.wall){const veil=o.y>line&&o.y-r.py<WALL.tall+30&&Math.abs(o.x-r.px)<o.w/2+10;if(veil)c.globalAlpha=FADE;rampart(c,o,ox,oy);c.globalAlpha=1;continue}
   if(o.y>line&&o.h>60&&o.y-r.py<o.h+14&&Math.abs(o.x-r.px)<o.w*.46&&!NOSHADE.slice(3,7).includes(o.k)&&(o.k!=='gate'||o.y-r.py>o.h*.3))c.globalAlpha=FADE
   if(o.h>70&&UnderworldFights.inRing(r,o.x,o.y))c.globalAlpha=Math.min(c.globalAlpha,FADE)   // nothing hides a fight
   if(o.k==='hand'||o.k==='hands')reach(c,o,x,y,r,t);else thing(c,o,x,y)
   if(o.k==='gate')window.UnderworldQuests?.doors(c,o,x,y)
   c.globalAlpha=1
   if(o.k==='spring')smoke(x,y-o.h*.5,o.w*.3,4,30,t+o.x,.2);else if(o.k==='burner')smoke(x,y-o.h*.95,4,5,13,t+o.x,.26)
  }
  troop(done?1e9:line);if(!done)hero(r,cy);troop(1e9)
  window.UnderworldQuests?.ropes(r,ox,oy)
  night(r,ox,oy,box,[...lamps,...UnderworldMobs.lights(),...(window.OldMonkey?.lights(r)||[]),...UnderworldFights.lights(r)].filter(o=>o.x+ox>left-o.size&&o.x+ox<right+o.size&&o.y+oy>top-o.size&&o.y+oy<low+o.size),t)
  if(r.travel)fog(r,cy,box,t,FOG.high*dense,true)   // not in a fight: he must see the blows, and it saves drawing
  for(const m of shut)UnderworldMobs.glow(c,m,m.x+ox,m.y+oy,t)
  if(!r.travel)UnderworldFights.paint(r,ox,oy,t,()=>hero(r,cy))
  if(landAt(r.px,r.py).money)money(r,h,t)
 }

 // ---------- Finding the way: over the roads where it can (a grid of 4 metres) ----------
 const STEP=4,G=Math.ceil(SIZE/STEP);let way=null
 function grid(){
  if(way)return way
  way=new Uint8Array(G*G)
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){let bad=0,road=0;for(const [u,v] of [[2,2],[1,2],[3,2],[2,1],[2,3]]){const k=P.mask[Math.min(SIZE-1,j*STEP+v)*SIZE+Math.min(SIZE-1,i*STEP+u)];bad+=k&1;road+=k>>1&1}const mid=P.mask[Math.min(SIZE-1,j*STEP+2)*SIZE+Math.min(SIZE-1,i*STEP+2)];way[j*G+i]=bad>1||(mid&6)===4||P.mask[Math.min(SIZE-1,j*STEP+2)*SIZE+Math.min(SIZE-1,i*STEP+2)]&1?0:road>2?3:8}
  for(const o of P.roads)for(let n=1;n<o.pts.length;n++){const a=o.pts[n-1],b=o.pts[n];for(let t=0;t<1;t+=.05){const k=((a[1]+(b[1]-a[1])*t)/STEP|0)*G+((a[0]+(b[0]-a[0])*t)/STEP|0);if(way[k])way[k]=2}}   // the middle of the road is the best way
  return way
 }
 function route(from,to){
  const g=grid(),at=p=>Math.max(0,Math.min(G-1,p.y/M/STEP|0))*G+Math.max(0,Math.min(G-1,p.x/M/STEP|0)),goal=at(to),start=at(from)
  const cost=new Int32Array(G*G).fill(1<<30),back=new Int32Array(G*G).fill(-1),rows=[[goal]];cost[goal]=0
  for(let d=0;d<rows.length;d++)for(const k of rows[d]||[]){   // from the goal outwards, so every step knows its next one
   if(cost[k]!==d)continue
   if(k===start){rows.length=0;break}
   const i=k%G,j=k/G|0
   for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=i+u,y=j+v,n=y*G+x;if(x<0||y<0||x>=G||y>=G||!g[n]&&n!==start||u&&v&&(!g[j*G+x]||!g[y*G+i]))continue
    const e=d+(g[n]||8)*(u&&v?3:2);if(e<cost[n]){cost[n]=e;back[n]=k;(rows[e]??=[]).push(n)}
   }
  }
  if(start!==goal&&back[start]<0)return null
  const out=[];for(let k=back[start];k>=0&&k!==goal;k=back[k])out.push(pt((k%G+.5)*STEP*M,((k/G|0)+.5)*STEP*M))
  out.push(pt(to.x,to.y))
  return out.map((p,i)=>i&&i<out.length-1?pt((out[i-1].x+p.x*2+out[i+1].x)/4,(out[i-1].y+p.y*2+out[i+1].y)/4):p)   // rounder corners
 }
 function follow(r,q){
  const a=r.travel,p=a.path?.[0]
  if(a.target!==q.point||!a.path||p&&Math.hypot(p.x-r.px,p.y-r.py)>260){a.path=route(pt(r.px,r.py),q.point)||[q.point];a.target=q.point}
  while(a.path.length>1&&inReach(r,a.path[0],34))a.path.shift()
  return a.path[0]
 }

 // ---------- Map screen. A tap on a place makes the wind show the way there ----------
 let small=null,box=null
 function picture(){
  if(small)return small
  const px=1050,k=px/W,cv=SeaMemory.canvas();cv.width=cv.height=px;const g=cv.getContext('2d'),L=P.layers
  g.drawImage(P.tint,0,0,px,px);g.globalCompositeOperation='multiply';g.fillStyle='#8f8a90';g.fillRect(0,0,px,px);g.globalCompositeOperation='source-over'
  g.scale(k,k);g.fillStyle='#17121a';for(const o of L.bank)g.fill(o.path);g.fillStyle='#6b3338';for(const o of L.river)g.fill(o.path)
  for(const o of L.pools){g.fillStyle={gold:'#e2b040',ice:'#b5dcea',lava:'#e0622a',marsh:'#48665a'}[o.kind];g.fill(o.path)}
  g.lineCap=g.lineJoin='round'
  for(const [w,col] of [[34,'#211a1c'],[0,'#c9b48e']])for(const r of P.roads){g.lineWidth=r.half*M*2+36+w;g.strokeStyle=r.kind==='last'&&!w?'#b7a2cf':col;let on=false;g.beginPath();r.pts.forEach((q,i)=>{const jump=i&&Math.hypot(q[0]-r.pts[i-1][0],q[1]-r.pts[i-1][1])>9;i&&!jump?g.lineTo(q[0]*M,q[1]*M):g.moveTo(q[0]*M,q[1]*M)});g.stroke()}
  for(const b of P.bridges){g.lineCap='butt';g.lineWidth=170;g.strokeStyle='#17121a';const d=(w)=>{g.beginPath();g.moveTo(...b.ends[0].map(v=>v*M));g.lineTo(...b.ends[1].map(v=>v*M));g.lineWidth=w;g.stroke()};d(b.look==='thin'?110:190);g.strokeStyle={silver:'#dfe6ee',gold:'#eebc48',thin:'#a07c58',stone:'#a9a3ab',wood:'#a07c58'}[b.look];d(b.look==='thin'?64:140)}
  g.lineCap='round';for(const [w,col] of [[150,'#17121a'],[84,'#99929f']])for(const p of P.walls){g.lineWidth=w;g.strokeStyle=col;g.stroke(trace(p,M))}
  const rocks=[];for(const [x,y,a,b] of D.PEAKS)for(let i=0;i<a*b/420;i++){const t=hash(i,x,1)*6.283,s=Math.sqrt(hash(i,x,2));rocks.push([x+Math.cos(t)*a*s,y+Math.sin(t)*b*s,540+hash(i,x,3)*420])}
  for(let i=0;i<SIZE;i+=42)for(const [x,y] of [[i,14],[i,SIZE-2],[14,i],[SIZE-14,i]])rocks.push([x+hash(i,x|0,4)*20,y,520+hash(i,y|0,5)*300])
  rocks.sort((a,b)=>a[1]-b[1]);for(const [x,y,h] of rocks)if(P.roadAt(x,y)>9&&P.wet(x,y)>6)thing(g,{k:'spire',flip:x&1},x*M,y*M,h)
  const big={hall:3.2,inn:2.6,wheel:2.4,tower:2.4,mirror:3,shrine:4,hut:3,house:2.4,gate:2.6}
  for(const o of P.things.filter(o=>big[o.k]).sort((a,b)=>a.y-b.y))thing(g,o,o.x,o.y,o.h*big[o.k]*(o.k==='house'?.7:1))
  return small=cv
 }
 function atlasView(r,q,h){
  const wide=Math.min(gameHUD.width-16,h-230,760),k=wide/W,x=200-wide/2,y=Math.max(100,(h-wide)/2-20);box={x,y,k}
  c.save();c.fillStyle='#0f0c14f4';c.fillRect(-gameHUD.wing,46,gameHUD.width,h)
  c.save();c.beginPath();c.roundRect(x,y,wide,wide,12);c.clip();c.drawImage(picture(),x,y,wide,wide);c.restore()
  const X=u=>x+u*M*k,Y=v=>y+v*M*k
  if(q&&r.travel.target===q.point&&r.travel.path){c.strokeStyle='#ffe9a8';c.lineWidth=2;c.setLineDash([3,4]);c.beginPath();c.moveTo(x+r.px*k,y+r.py*k);for(const p of r.travel.path)c.lineTo(x+p.x*k,y+p.y*k);c.stroke();c.setLineDash([])}
  c.textAlign='center';c.lineJoin='round';const taken=[]
  for(const o of P.sites.slice().sort((a,b)=>(b.main||0)-(a.main||0))){
   const u=X(o.at[0]),v=Y(o.at[1]);if(!o.main){c.fillStyle='#ffe08a';c.strokeStyle='#17121a';c.lineWidth=1;c.beginPath();c.arc(u,v,2,0,7);c.fill();c.stroke()}
   const size=Math.min(13,(o.main?9.5:8)*Math.max(1,wide/460));c.font=(o.main?'700 ':'500 ')+size+'px system-ui';const w=c.measureText(o.name).width/2+2,cx=Math.max(x+w+2,Math.min(x+wide-w-2,u)),b=[cx-w,v+3,cx+w,v+5+size]
   if(taken.some(t=>b[0]<t[2]&&b[2]>t[0]&&b[1]<t[3]&&b[3]>t[1]))continue
   taken.push(b);c.lineWidth=2.6;c.strokeStyle='#120e16';c.strokeText(o.name,cx,v+3+size*.85);c.fillStyle=o.main?'#ffe7ae':'#efe9f2';c.fillText(o.name,cx,v+3+size*.85)
  }
  if(q)circle(x+q.point.x*k,y+q.point.y*k,8,'#ffd161',true)
  circle(x+r.px*k,y+r.py*k,4.5,'#50cafa')
  mapLabel(200,y+wide+24,q?'The wind leads to: '+q.label:'Tap a place and the wind shows the way');mapLabel(200,y+wide+50,'Blue · You     Gold · Where you are going','#cdd2ee')
  c.restore()
 }
 function tap(r,p){
  if(!box)return false
  let best=null,d=26;for(const o of D.PLACES){const e=Math.hypot(box.x+o.at[0]*M*box.k-p.x,box.y+o.at[1]*M*box.k-p.y);if(e<d){d=e;best=o}}
  if(!best)return false
  if(window.UnderworldQuests?.tapped(r,best))return true
  aim(r,best);return true
 }
 const aim=(r,o)=>{r.under={goal:o.id,point:pt(o.at[0]*M,o.at[1]*M),name:o.name};r.travel.path=null}
 const on=r=>r?.subzone===ID
 const TOUR=['gate','town','dead','emerald','shade','hells','kings','wheel']
 const missionWas=mission;mission=function(r){
  if(!on(r))return missionWas.apply(this,arguments)
  return r.travel&&r.under?.point?{type:'go',title:r.under.name,number:'Next',label:r.under.name,point:r.under.point,detail:'No quests down here yet. Tap Map, pick a place, and the wind shows the way.',via:[]}:null
 }
 const tickWas=missionTick;missionTick=function(r){
  if(!on(r))return tickWas.apply(this,arguments)
  r.action='';if(!r.under?.point||!inReach(r,r.under.point,60))return
  r.travel.auto=false;r.travel.path=null;r.message=r.under.name;r.notice=r.time+3
  const i=TOUR.indexOf(r.under.goal),next=D.PLACES.find(o=>o.id===(TOUR[i+1]||TOUR[0]));aim(r,next)
 }
 const actWas=missionAction;missionAction=function(r){return on(r)?false:actWas.apply(this,arguments)}

 // ---------- Coming and going ----------
 function place(r,p){
  r.x=r.px=p.x;r.y=r.py=p.y;r.walk=0;r.face=1;r.travel={};r.action='';r.nearNpc=null;r.notice=r.zoneUntil=0;r.offered=null;r.slideSide=0
  r.localGoal=r.localPath=r.localJob=r.trial=r.dummyTarget=null;r.lastStepX=r.lastStepY=null;r.stepPrints=[];r.stepSparks=[];drag=null;keys.clear()
 }
 function enter(r,at=D.START){
  const m=r.land;m.job=null;for(const t of m.tiles.values())t.width=0;m.tiles.clear()   // the mountain's ground leaves the memory
  r.stops=r.pin=r.roamers=r.fighter=null;r.subzone=ID;r.wave=0
  const far=n=>({...n,x:-9000,y:-9000,pack:[]})
  Object.assign(m,{nodes:m.nodes.map(far),shrines:[],peaches:[],tiles:new Map(),render,solid,paintTile,warm:null,layout:null,wild:null,folk:null,ready})
  UnderworldMobs.free();UnderworldFights.enter();loadArt();plan();curtain();place(r,pt(at[0]*M,at[1]*M));aim(r,D.PLACES.find(o=>o.id==='gate'));$('arenaTitle').textContent=NAME
 }
 function curtain(){
  if(navigator.webdriver&&!/[?&]loading\b/.test(location.search))return
  const el=document.createElement('div'),t0=performance.now();el.className='seaCurtain';el.style.background='#120e16';el.textContent='THE UNDERWORLD';document.body.append(el)
  ;(function wait(){if(performance.now()-t0<900||!ready()){setTimeout(wait,60);return}el.classList.add('gone');setTimeout(()=>el.remove(),600)})()
 }
 function preview(id=''){
  const o=D.PLACES.find(o=>o.id===id)||D.PLACES[0]
  if(run){if(!freeMode&&run.travel)saveQuest(run);active=false;run=null}
  if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route$();startMountainReplay()
  const r=run;r.collected=[...new Set([...r.collected,...Array.from({length:10},(_,i)=>100+i),45,110,190,191,192])];r.message=''
  StaffMoves.test();enter(r,o.at);active=true;if(UnderworldFights.POSTS.some(q=>q.id===id))UnderworldFights.preview(r,id)
  const story=/^story(\d)?$/.exec(id);if(story)UnderworldQuests.begin(r,story[1])
  return r
 }
 // What his feet stand on, for footsteps.js: the paved courts are stone, all the rest is dust.
 const underfoot=(x,y)=>P?.layers.paved.some(o=>((x-o.x)/o.a)**2+((y-o.y)/o.b)**2<1)?'stone':'dirt'
 const route$=()=>window.route()
 const hash$=()=>{const m=location.hash.match(/^#underworld(?:-([a-z0-9]+))?$/);if(m)setTimeout(()=>preview(m[1]||''),0)}
 addEventListener('hashchange',hash$);setTimeout(hash$,50)
 return {ID,NAME,enter,follow,view,atlasView,tap,inspect:()=>false,solid,ready,plan,route,preview,place,aim,picture,freeArt,piece,underfoot,get art(){return art}}
})()
window.Underworld=Underworld
