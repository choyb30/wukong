// Map 1 details that come from Hayden's painting (art/foothills-map.webp).
// Positions are percent of the painting, across then down, so they can be read straight off it.
// The river, main road, camps and quests stay in firstMap (app.js); this file adds the rest.
const MapMatch=(()=>{
 // ===== PLACEHOLDER BUILDINGS: refine these later =====
 // [id, name, across, down, look, snow, which buildings]. Looks are drawn by LOOKS below.
 const SITES=[
  [1,'West Bank Hut',7.3,60.6,'hut'],
  [2,'Rock Pavilion',38.1,57.6,'pavilion'],
  [3,'Upper Stream Pavilion',48,49.5,'pavilion'],
  [4,'Lower Stream Pavilion',49.7,54.2,'pavilion'],
  [5,'Greenwood Pagoda',63.9,53,'pagoda'],
  [6,'East Glade Pavilion',78.6,47.9,'pavilion'],
  [7,'East Clearing Camp',90,49,'camp'],
  [8,'Falls Road Lodge',57.6,38.8,'hut',0,'inn'],
  [9,'Blue Hill Hut',48.8,64,'hut'],
  [10,'Valley Gate Shrine',55.9,67.6,'shrine'],
  [11,'Blossom Pagoda',58.8,71,'pagoda'],
  [12,'Peach Fortress',88.2,62.6,'fortress'],
  [13,'Fortress Watch Hut',81,66.6,'hut',0,'shelter'],
  [14,'Orchard Pavilion',82.8,70.7,'pavilion'],
  [15,'South Stream Shrine',90,86.2,'shrine'],
  [16,'Terrace Farm',13.9,76.8,'hut',0,'farm'],
  [17,'North Hill Compound',19,80.8,'compound'],
  [18,'West Compound',15.8,87.2,'compound',0,'inn','farm','cabin'],
  [19,'East Compound',31.2,86.2,'compound',0,'farm','cabin','shelter'],
  [20,'Green Hill Pagoda',26.2,81.8,'pagoda'],
  [21,'Hill Road Hut',31.4,81.3,'hut',0,'farm'],
  [22,'South Woods Hut',38.5,88.2,'hut'],
  [23,'Ridge Pagoda',19,28.7,'pagoda',1],
  [24,'Snowfield Lodge',31.7,19.5,'hall',1,'lodge'],
  [25,'Great Snow Hall',43.9,19,'hall',1,'temple'],
  [26,'Snow Road Tent',42.5,21.4,'camp',1],
  [27,'High Ridge Shrine',45.6,16,'shrine',1],
  [28,'Peak Shrine',49.1,13.1,'shrine',1],
  [29,'Upper Summit Hall',52.8,14.3,'hall',1],
  [30,'Lower Summit Hall',54.3,15.6,'hall',1,'cabin'],
  [31,'East Peak Lodge',58.3,13.9,'hall',1,'inn'],
  [32,'East Snow Tent',62,19.4,'camp',1],
  [33,'Falls Stair Hall',50.3,20.3,'hall',1],
  [34,'Falls Head Pavilion',48.2,25.1,'pavilion',1]
 ]
 // Streams are shallow: Wukong can wade them, so no quest route is ever cut off.
 // The first one bends round camp 2, because the painting runs it through the camp.
 const STREAMS=[
  {w:56,pts:[[52,58.6],[51.9,61.5],[51.8,64],[50.7,67.2],[50.9,68.5],[51.5,68.97],[52.2,69.05],[53,69.2],[53.7,70],[53.7,71.3],[53,73],[51.6,74.2],[53.2,76.2],[51.5,78.6],[53.1,80.8],[55.6,81.9],[57,83],[60.4,83.6],[62.2,85.2],[65.1,86.5],[66.8,87.8],[69.5,89.6],[73,91]]},
  {w:56,pts:[[74.6,80.2],[76.1,80.4],[78.8,81.2],[78.3,82.5],[77,83.6],[79.2,85.5],[79,86.9],[77.2,88.4],[76.7,90.2],[75.9,91.7],[74.4,93.2]]},
  {w:44,pts:[[79.2,85.5],[80.6,87.2],[82.7,88.5],[84.6,90.2],[85.6,92.8],[85.2,96],[86.2,99],[86.6,102]]},   // south of the Blossom Pavilion road, so the road crosses once
  {w:52,pts:[[78.5,69.9],[81.7,72],[84.4,73.4],[87.5,74],[90.5,74.5],[93.2,76],[95.4,78.2],[93.6,80.8],[94.6,82.8],[92.7,84.7],[88.8,85],[86.6,86.2],[85.4,88.3],[84.6,90.2]]},
  {w:48,pts:[[50.2,89.3],[51.5,90.8],[52.4,91.8],[54.9,91.9],[55.1,93.5],[57.6,94.2],[60.2,95.2],[62.8,97.4],[65.2,98.9],[67.6,99.4]]}
 ]
 // The lake at the southern edge. Its west shore leaves room for Whispering Spring Shrine.
 const LAKE=[[72.7,90.6],[73.6,90.4],[74.1,92],[75.8,93.5],[75.3,96.2],[73.9,99.2],[73.6,101],[64.2,101],[67.5,98.2],[70.6,96.6],[72.3,95.2],[72.7,93.4]]
 const PATHS=[
  ['glade',[[68.85,54.95],[74.1,54.6],[76.8,53],[77.5,51.8],[75.9,50.7],[73.9,49.8],[73.4,48.3],[75.1,46.9]]],
  ['southroad',[[41.6,86],[41.1,88.1],[44.4,90.2],[47.1,89.1],[48.7,86.4],[47.8,83],[45.7,79.75]]],
  ['southexit',[[44.4,90.2],[41.9,92],[39.7,95],[38.8,97.5],[38.2,99.5],[38,102]]],
  ['westexit',[[21,89.6],[20.9,91.3],[20,93.7],[22.2,96.2],[23.6,98.2],[24.2,100],[24.4,102]]],
  ['terrace',[[16.35,78.53],[16.2,77.95],[15.4,77.45],[14.2,77.2]]],
  // The way north from the village, trodden by the troop (2026-12-26): to the main bridge, and from there up into the snow.
  ['crossing',[[69.97,68.22],[68.87,66.71],[66.71,64.92],[64.29,64.06],[62.24,62.61],[59.81,61.72],[57.76,60.71],[55.71,60.11],[54.26,59.96],[53.24,59.78]]],
  ['northpath',[[54.11,51.21],[53.74,48.45],[54.30,45.65],[54.49,42.86],[55.16,40.92],[56.39,39.39],[56.76,37.83],[56.61,36.78],[56.12,34.29],[55.60,31.86],[56.16,29.81],[56.83,28.32],[56.83,26.65],[56.16,24.22],[56.40,21.80],[56.10,19.60],[56.35,18.30],[56.75,17.29]]],
  ['fallstair',[[49.6,18.6],[49.9,20.8],[49.2,22.6],[48.6,24.2]]]
 ]
 // [across, down, 190 for a stream]. No third number: it spans the main river.
 // Angle and length come from the water itself (SunkWater.square).
 // Streams need no entry here: every place a road meets a stream gets its own bridge (crossings).
 const BRIDGES=[[52.2,69.1,190],[28.2,62.9],[43.2,59.9],[70,56.4]]
 const MERGE=[110,175]          // a road closer than this to another joins it; it eases apart up to the second number
 const KEEP=/^(gorge|fighter|shrine|stone|court|yard|map-southbank)/   // roads that quests or other files rely on
 const SOUTH_BANK=285           // the south bank road's distance from the middle of the river
 const HILLS=[[9.3,68.5],[18.3,70.6],[45.9,65.6],[37.5,73.5],[34.1,79.3],[27.6,83],[34.4,96.5],[13.4,95.6],[8.7,93],[35.6,56.4],[13.2,58.6]]
 // Rock groups for the hills, used in turn and mirrored on every other hill.
 const ROCKS=[
  [[0,-110,'rock_crag',215],[-165,-60,'rock_ledge',150],[150,-50,'rock_spire',165],[-40,25,'rock_trio',84],[-225,45,'rock_lean',72],[215,40,'rock_round',70],[80,38,'rock_pile',46],[-105,-150,'env_redpine',118],[95,-148,'env_redpine',106]],
  [[-60,-90,'rock_ledge',190],[120,-105,'rock_crag',165],[205,5,'rock_spike',96],[-205,10,'rock_round',72],[55,35,'rock_pile',52],[-95,60,'rock_slab',42],[-190,-130,'env_redpine',122],[30,-160,'env_redpine',100]],
  [[60,-105,'rock_spire',205],[-85,-75,'rock_ledge',148],[-205,5,'rock_spike',104],[10,30,'rock_trio',76],[170,25,'rock_lean',92],[-110,58,'rock_slab',44],[150,-130,'env_redpine',124],[-150,-145,'env_redpine',100]]
 ]
 const TRIM=/^(net|map-farbank|map-glade|map-terrace)$/  // bridge roads that end on another road
 const DETOUR=[['shortcut',6,300]] // a road that would cut through a yard goes round it: road, yard (w.courts), how wide
 const SPRING=[[34,0,'rock_trio',92],[14,46,'rock_round',50],[10,-48,'rock_pile',46]]   // back from the water, to the side, rock, size
 const VISIT=[['glade',6]]      // roads whose last stretch leads to a placeholder's front step, by its number
 const REACH=[['fallstair',34,126,-78]]   // roads that run on into a placeholder's yard: road, its number, where in the yard
 const NAME_RANGE=330           // how close Wukong must be to see a placeholder's name
 // ===== end of the data =====

 const at=([u,v])=>({x:u*edge/100,y:v*edge/100})
 const line=pts=>{const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q.x,q.y):p.moveTo(q.x,q.y));return p}
 // A smooth curve through every point.
 function smoothLine(list){
  const p=list.map(at),out=[]
  for(let i=0;i<p.length-1;i++){
   const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c
   for(let k=0;k<10;k++){
    const t=k/10,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)
    out.push({x:f('x'),y:f('y')})
   }
  }
  out.push(p.at(-1));return out
 }
 const smooth=pts=>smoothLine(pts.map(p=>[p.x*100/edge,p.y*100/edge]))   // the same, for points in map units
 const pv=(col,row,size,dx=0,dy=0)=>({dx,dy,size,pv:true,sheet:'lm',col,row,kind:'pv-lm-'+col+'-'+row,solidR:Math.round(size*.24),site:''})
 const fort=(key,size,dx=0,dy=0,flip=false)=>({fortKey:key,size,dx,dy,flip})
 const prop=(kind,size,dx=0,dy=0)=>({kind,size,dx,dy,painted:true})
 const home=(snow,name,size,dx,dy)=>prop((snow?'snow_':'home_')+name,size,dx,dy)
 const lamps=(d,y,snow)=>[-d,d].map(x=>prop(snow?'snow_stonelantern':'lantern',54,x,y))
 // A low fence round the front edge of a compound's yard, open at the path: the edge's corners, then one piece between each pair.
 const EDGE=[[84,132],[134,114],[180,79],[206,40]],rails=[-1,1].flatMap(m=>EDGE.slice(1).map(([x,y],i)=>{const [u,v]=EDGE[i];return prop('villagerail_'+(m*(y-v)/(x-u)).toFixed(2),(x-u+4)*113/187,m*(x+u)/2,(y+v)/2)}))
 const LOOKS={
  // `main` and `sides` name the paintings in homeRects (app.js), without their home_ or snow_.
  hut:(s,main='cabin')=>({r:230,court:true,items:[home(s,main,124,0,-42),...lamps(82,40,s)]}),
  hall:(s,main='hall')=>({r:260,court:true,items:[home(s,main,168,0,-48),...lamps(92,56,s)]}),
  pavilion:s=>({r:240,court:true,items:[s?home(s,'pavilion',156,0,-30):pv(0,0,150,0,-30),...lamps(100,40,s)]}),
  pagoda:s=>({r:270,court:true,items:[s?home(s,'pagoda',232,0,-34):pv(0,0,206,0,-34),...lamps(118,52,s),prop(s?'snow_stele':'env_stele',52,-140,4)]}),
  shrine:s=>({r:220,court:true,items:[s?home(s,'shrine',128,0,-30):pv(0,2,132,0,-30),...lamps(84,40,s)]}),
  camp:s=>({r:240,court:true,items:[...s?[home(s,'tent',104,-70,-30),home(s,'lean',96,78,-24)]:[fort('tent',98,-64,-30),fort('lean',92,72,-24)],fort('fire',46,4,52)]}),
  compound:(s,main='lodge',a='cabin',b='farm')=>({r:300,court:true,items:[home(s,main,156,0,-70),home(s,a,100,-158,8),home(s,b,100,158,8),...rails,...lamps(80,112,s)]}),
  // A ring of walls and towers round The Withered Grove camp, which stands inside it.
  fortress:()=>({r:0,items:[fort('hall',250,0,-560),prop(6,150,-430,-470),prop(6,150,430,-470),
   ...[[-790,-680],[790,-680],[-790,575],[790,575]].map(([x,y])=>fort('tower',170,x,y)),
   ...[-7,-6,-5,-4,-3,-2,2,3,4,5,6,7].map(k=>fort('pal',74,k*105,560)),
   ...[-7,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7].map(k=>fort('pal',74,k*105,-690)),
   ...[-790,790].flatMap(x=>Array.from({length:16},(_,k)=>({...fort('pal',67,x,-650+k*78),side:[0,82],posts:2})))]})
 }
 let lake=null,streams=[]
 // Speed: plain distance to the stream's line. Asking the browser (isPointInStroke) took a
 // quarter of the time of painting new ground.
 function onStream(pts,x,y,half){
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i]
   if(x<Math.min(a.x,b.x)-half||x>Math.max(a.x,b.x)+half||y<Math.min(a.y,b.y)-half||y>Math.max(a.y,b.y)+half)continue
   const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))),ex=a.x+dx*t-x,ey=a.y+dy*t-y
   if(ex*ex+ey*ey<=half*half)return true
  }
  return false
 }

 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 function dense(pts,step=24){
  const out=[pts[0]]
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.ceil(gap(a,b)/step)||1;for(let k=1;k<=n;k++)out.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n})}
  return out
 }
 function onto(p,l){
  // Runs hundreds of thousands of times when the map is built, so no square roots and no new objects inside.
  const X=p.x,Y=p.y;let far=1e18,bx,by
  for(let i=1;i<l.length;i++){
   const a=l[i-1],b=l[i],dx=b.x-a.x,dy=b.y-a.y;let t=((X-a.x)*dx+(Y-a.y)*dy)/(dx*dx+dy*dy||1);t=t<0?0:t>1?1:t
   const x=a.x+dx*t,y=a.y+dy*t,d=(x-X)*(x-X)+(y-Y)*(y-Y)
   if(d<far){far=d;bx=x;by=y}
  }
  return bx===undefined?{d:1e9}:{d:Math.hypot(bx-X,by-Y),x:bx,y:by}
 }
 // The west bamboo bridge used to end in the grass. A road along the south bank now joins it,
 // the net bridge and the hamlet's far bank to the main road.
 function southBank(w,main){
  const b=w.westBridge,sp=w.spurs.find(s=>s.to==='bambooBridge'),from=sp.pts.at(-1),pts=[from]
  const run=w.riverLine.filter(p=>p.x>b.x+400).sort((p,q)=>p.x-q.x)
  for(let i=0;i<run.length;i+=24){
   const p=run[i],s=p.u<0?-1:1,off=SOUTH_BANK+Math.sin(i*.011)*8,q={x:p.x-p.v*s*off,y:p.y+p.u*s*off},m=onto(q,main)
   if(m.d<200){pts.push({x:m.x,y:m.y});break}
   pts.push(q)
  }
  // Leave the bridge straight on, then sweep round to the east.
  const e=pts[1],foot={x:b.x,y:from.y+40},turn={x:b.x+6,y:e.y+26},sweep=[from]
  for(let k=0;k<=20;k++){const t=k/20,m=1-t;sweep.push({x:m*m*foot.x+2*m*t*turn.x+t*t*e.x,y:m*m*foot.y+2*m*t*turn.y+t*t*e.y})}
  const road=dense([...sweep,...pts.slice(2)]);for(let pass=0;pass<60;pass++)for(let k=1;k<Math.min(70,road.length-1);k++)road[k]={x:(road[k-1].x+road[k].x*2+road[k+1].x)/4,y:(road[k-1].y+road[k].y*2+road[k+1].y)/4}
  w.spurs.push({to:'map-southbank',pts:road,path:line(road)})
 }
 // Two roads running side by side become one: the later road moves on to the earlier one.
 function merge(w,main){
  const done=[main]
  for(const sp of w.spurs){
   if(KEEP.test(sp.to)){done.push(sp.pts);continue}
   const pts=dense(sp.pts),fixed=new Set([0,pts.length-1]),bend=new Set()
   for(const road of done){
    const near=pts.map(p=>onto(p,road))
    for(let i=0;i<pts.length;i++){
     if(near[i].d>=MERGE[1])continue
     let j=i,run=0;while(j+1<pts.length&&near[j+1].d<MERGE[1]){run+=gap(pts[j],pts[j+1]);j++}
     const crossing=i>0&&j<pts.length-1&&run<900   // roads that only cross stay as they are
     if(run>400&&!crossing)for(let k=i;k<=j;k++){
      if(k===0||k===pts.length-1)continue
      const n=near[k],t=Math.max(0,Math.min(1,(MERGE[1]-n.d)/(MERGE[1]-MERGE[0]))),e=t*t*(3-2*t);if(e===1)fixed.add(k)
      for(let q=k-14;q<=k+14;q++)bend.add(q)
      pts[k]={x:pts[k].x+(n.x-pts[k].x)*e,y:pts[k].y+(n.y-pts[k].y)*e}
     }
     i=j
    }
   }
   if(bend.size){
    // Ease the places where the roads part, so there is no notch.
    for(let pass=0;pass<60;pass++)for(const k of bend)if(k>0&&k<pts.length-1&&!fixed.has(k))pts[k]={x:(pts[k-1].x+pts[k].x*2+pts[k+1].x)/4,y:(pts[k-1].y+pts[k].y*2+pts[k+1].y)/4}
    sp.pts=pts;sp.path=line(pts)
   }
   done.push(sp.pts)
  }
 }
 // Bring a road on to its bridge dead straight and centred, easing back to its own line further out.
 function align(b,sp){
  const P=dense(sp.pts,12),ux=Math.cos(b.a),uy=Math.sin(b.a),r=b.len/2+70
  let mid=0;P.forEach((p,i)=>{if(gap(p,b)<gap(P[mid],b))mid=i})
  if(gap(P[mid],b)>30)return
  for(const way of [1,-1])for(let i=way>0?mid:mid-1;P[i];i+=way){
   const dx=P[i].x-b.x,dy=P[i].y-b.y,s=dx*ux+dy*uy,v=dy*ux-dx*uy
   if(Math.abs(s)>r+260||Math.abs(v)>130)break
   const t=Math.max(0,Math.min(1,(Math.abs(s)-r)/260)),k=v*t*t*(3-2*t)
   P[i]={x:b.x+ux*s-uy*k,y:b.y+uy*s+ux*k}
  }
  // Round the corners beyond the straight run.
  for(let pass=0;pass<160;pass++)for(let i=Math.max(1,mid-60);i<Math.min(P.length-1,mid+60);i++){
   if(Math.abs((P[i].x-b.x)*ux+(P[i].y-b.y)*uy)<r-10)continue
   P[i]={x:(P[i-1].x+P[i].x*2+P[i+1].x)/4,y:(P[i-1].y+P[i].y*2+P[i+1].y)/4}
  }
  sp.pts=P;sp.path=line(P)
 }
 // The main road is a set of straight runs that quests rely on, so there the bridge moves on to the road.
 function seat(b,main){
  for(let i=1;i<main.length;i++){
   const a=main[i-1],c=main[i],on=onto(b,[a,c]);if(on.d>40)continue
   let t=Math.atan2(c.y-a.y,c.x-a.x)-b.a;while(t>Math.PI/2)t-=Math.PI;while(t<-Math.PI/2)t+=Math.PI
   if(Math.abs(t)<.095){b.a+=t;b.x=on.x;b.y=on.y}
   return
  }
 }
 // Every place a road meets a stream, as BRIDGES entries. One bridge serves roads that share a crossing.
 function crossings(w,main){
  const found=[]
  for(const l of [main,...w.spurs.map(s=>s.pts)]){
   let wet=[]
   for(const p of dense(l,12)){
    if(!w.inRiver(p.x,p.y,firstMap.riverWidth)&&!w.inLake(p.x,p.y)&&(streams.some(s=>inside(s.box,p.x,p.y)&&onStream(s.pts,p.x,p.y,s.w/2))||onStream(w.outletLine,p.x,p.y,22))){wet.push(p);continue}
    if(wet.length){const m=wet[wet.length>>1];wet=[];if([...found,at(BRIDGES[0])].every(q=>gap(q,m)>190))found.push(m)}
   }
  }
  return found.map(p=>[p.x/edge*100,p.y/edge*100,190])
 }

 function setup(w,nodes){
  const main=[...nodes]
  const lines=()=>[main,...w.spurs.map(s=>s.pts)]
  const toPath=(x,y)=>{
   let best=1e9
   for(const l of lines())for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
    best=Math.min(best,Math.hypot(a.x+dx*t-x,a.y+dy*t-y))
   }
   return best
  }
  // Water first, so props and trees keep off the new banks.
  streams=STREAMS.map(s=>{const pts=smoothLine(s.pts);return {w:s.w,pts,path:line(pts),line:SunkWater.even(pts),box:boxOf(pts,s.w)}})
  let shore=smoothLine([...LAKE,LAKE[0]]).slice(0,-1).map((p,i)=>({x:p.x+Math.sin(i*1.9)*17,y:p.y+Math.cos(i*1.3)*13}));for(let k=0;k<14;k++)shore=shore.map((p,i)=>{const a=shore[(i+shore.length-1)%shore.length],b=shore[(i+1)%shore.length];return {x:(a.x+2*p.x+b.x)/4,y:(a.y+2*p.y+b.y)/4}});lake={pts:shore,path:line(shore),box:boxOf(shore,80)};lake.path.closePath()
  const pen=document.createElement('canvas').getContext('2d')
  w.inRiver=w.inWater
  w.inLake=(x,y)=>inside(lake.box,x,y)&&pen.isPointInPath(lake.path,x,y)
  // Callers pass the river's width plus a margin. Streams keep the same margin.
  w.inWater=(x,y,width=firstMap.riverWidth)=>{
   if(w.inRiver(x,y,width)||w.inLake(x,y))return true
   for(const s of streams){
    const wide=s.w+width-firstMap.riverWidth
    if(wide<=0||!inside(s.box,x,y,Math.max(0,wide)))continue
    if(onStream(s.pts,x,y,wide/2))return true
   }
   return false
  }
  for(const [to,list] of PATHS){const pts=smoothLine(list);w.spurs.push({to:'map-'+to,pts,path:line(pts)})}
   southBank(w,main)
  merge(w,main)
  for(const [to,n,R] of DETOUR){
   const sp=w.spurs.find(q=>q.to===to),o=w.courts[n];let P=dense(sp.pts,12).map(p=>{const d=gap(p,o)||1;return d<R?{x:o.x+(p.x-o.x)*R/d,y:o.y+(p.y-o.y)*R/d}:p})
   P=dense(P,12);for(let pass=0;pass<60;pass++)for(let k=1;k<P.length-1;k++)if(gap(P[k],o)<R+160)P[k]={x:(P[k-1].x+P[k].x*2+P[k+1].x)/4,y:(P[k-1].y+P[k].y*2+P[k+1].y)/4}
   sp.pts=P;sp.path=line(P)
  }
  // Stepping stones wherever a path meets a stream.
  for(const sp of w.spurs){
   if(w.fords.includes(sp))continue
   for(let i=1;i<sp.pts.length;i++){
    const a=sp.pts[i-1],b=sp.pts[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/20)
    let hit=null
    for(let k=0;k<n&&!hit;k++){const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;if(w.inWater(x,y,firstMap.riverWidth-20)&&!w.inLake(x,y))hit={x,y}}
    if(hit){sp.crossing=hit;w.fords.push(sp);break}
   }
  }
  // The hamlet stands on the north bank, so its path stays there.
  for(const sp of w.spurs)if(sp.to==='riverHamlet')SunkWater.northBank(sp,w.riverLine,SunkWater.RIVER.half)
  w.footbridges=[...BRIDGES,...crossings(w,main)].map(([u,v,len])=>{
   const p=at([u,v]);let best=1e9,a=0
   for(const l of lines())for(let i=1;i<l.length;i++){
    const q=l[i-1],n=l[i],dx=n.x-q.x,dy=n.y-q.y,t=Math.max(0,Math.min(1,((p.x-q.x)*dx+(p.y-q.y)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(q.x+dx*t-p.x,q.y+dy*t-p.y)
    if(d<best){best=d;a=Math.atan2(dy,dx);if(d<220)p.on={x:q.x+dx*t,y:q.y+dy*t}}
   }
   if(best>220){ // no path here: span the stream
    let near=1e9
    for(const s of streams)for(let i=1;i<s.pts.length;i++){const q=s.pts[i-1],n=s.pts[i],d=Math.hypot(q.x-p.x,q.y-p.y);if(d<near){near=d;a=Math.atan2(n.y-q.y,n.x-q.x)+Math.PI/2;p.on=q}}
   }
   // Straight across whichever water it spans, and side paths lead on to it.
   const over=len?[...streams,{line:w.outletLine,w:44}].map(s=>({line:s.line,half:s.w/2+SunkWater.STREAM.more})).sort((m,n)=>SunkWater.nearest(m.line,p.on.x,p.on.y).d-SunkWater.nearest(n.line,p.on.x,p.on.y).d)[0]:{line:w.riverLine,half:SunkWater.RIVER.half}
   const b=SunkWater.square({x:p.on.x,y:p.on.y,w:92,wood:true},over.line,over.half)
   const used=w.spurs.filter(sp=>SunkWater.join(b,sp,over.line,over.half)).length
   if(!used&&!len&&p.on.x!==undefined){const l=w.spurs.flatMap(sp=>sp.pts).reduce((m,q)=>Math.hypot(q.x-b.x,q.y-b.y)<Math.hypot(m.x-b.x,m.y-b.y)?q:m);w.spurs.push(SunkWater.link(b,l))}
   return b
  })
  for(const b of [w.bridge,w.footbridges[0]])seat(b,main)
  for(const b of [w.bridge,w.westBridge,...w.footbridges])for(const sp of w.spurs)if(!KEEP.test(sp.to)||sp.to==='map-southbank')align(b,sp)
  // The bridge over the falls stream: the drawn main road eases on to it. Quests keep the straight one.
  for(const b of w.footbridges.slice(BRIDGES.length))if(SunkWater.nearest(w.outletLine,b.x,b.y).d<8&&onto(b,main).d<40){
   const road={pts:w.mainLine||main};align(b,road);w.mainLine=road.pts
  }
  // A side road stops just inside the road it meets, so its round end does not poke out beyond it.
  for(const sp of w.spurs)if(TRIM.test(sp.to)){
   const P=dense(sp.pts,8),roads=lines().filter(l=>l!==sp.pts)
   for(const end of [0,1]){
    if(end)P.reverse()
    const road=roads.find(l=>onto(P[0],l).d<50);if(!road)continue
    let at=0;for(let i=0;i<14&&i<P.length-9;i++)if(onto(P[i],road).d<onto(P[at],road).d)at=i
    while(at<P.length-4&&onto(P[at],road).d<2)at++
    P.splice(0,at)
   }
   P.reverse();sp.pts=P;sp.path=line(P)
  }
  SunkWater.setup(w,streams,lake)
  for(const b of w.footbridges)w.clearings.push({x:b.x,y:b.y,r:110})
  // A stream that starts on dry land rises from between rocks.
  for(const s of streams){
   const p=s.line[0];if(w.inRiver(p.x,p.y)||streams.some(o=>o!==s&&onStream(o.pts,p.x,p.y,o.w)))continue
   for(const [back,over,kind,size] of SPRING)w.features.push({...prop(kind,size),x:Math.round(p.x-p.u*back-p.v*over),y:Math.round(p.y-p.v*back+p.u*over)+14,spring:true})
   w.clearings.push({x:p.x,y:p.y,r:90})
  }

  const taken=[]
  const free=(x,y,r)=>x>500&&y>500&&x<edge-500&&y<edge-500&&toPath(x,y)>r*.55+70&&!w.inWater(x,y,firstMap.riverWidth+r*1.5)&&
   !w.inLake(x,y+r)&&!w.inLake(x,y-r)&&
   nodes.every(n=>Math.hypot(n.x-x,n.y-y)>r+260)&&
   [...w.clearings,...w.keep].every(o=>Math.hypot(o.x-x,o.y-y)>r*.6+o.r)&&w.reserved.every(o=>Math.hypot(o.x-x,o.y-y)>r*.7+o.r*.7)&&
   w.south.zones.every(z=>Math.hypot(z.ref.x-x,z.ref.y-y)>r*.7+z.rad)&&
   Math.hypot((x-w.village.x)/(450+r),(y-w.village.y)/(330+r))>1&&!onCliff(w,x,y,r)
  // Use the painted spot, or the nearest free ground if a road or quest place is in the way.
  function settle(p,r){
   if(free(p.x,p.y,r))return p
   for(let d=60;d<=1200;d+=60)for(let k=0;k<16;k++){
    const a=k*Math.PI/8,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d
    if(free(x,y,r))return {x,y}
   }
   return null
  }
  w.placeholders=[]
  for(const [id,name,u,v,look,snow,...homes] of SITES){
   const want=at([u,v]),L=LOOKS[look](snow,...homes),p=L.r?settle(want,L.r):want
   if(!p){console.warn('Map placeholder has no room',id,name);continue}
   w.placeholders.push({id,name,look,x:p.x,y:p.y,moved:Math.hypot(p.x-want.x,p.y-want.y)})
   if(L.court)w.courts.push({x:p.x,y:p.y,snow:!!snow})
   if(L.r){w.reserved.push({x:p.x,y:p.y,r:L.r});w.clearings.push({x:p.x,y:p.y+95,r:110})}
   for(const it of L.items){
    const x=p.x+it.dx,y=p.y+it.dy
    // The fortress is wide, so leave out any piece that would block a path or the camp inside it.
    if(!L.r&&(toPath(x,y)<105||w.inWater(x,y,firstMap.riverWidth+90)||[...w.clearings,...w.keep].some(o=>Math.hypot(o.x-x,o.y-y)<o.r+it.size*.4)))continue
    const o={...it,x:Math.round(x),y:Math.round(y)};delete o.dx;delete o.dy
    if(it.fortKey){const f=FortArt.piece(it.fortKey,o.x,o.y,it.size,it.flip);if(f&&it.side){f.side=it.side;f.posts=it.posts}if(f)w.features.push(f)}
    else w.features.push(o)
   }
  }
  for(const [to,id] of VISIT){
   const sp=w.spurs.find(q=>q.to==='map-'+to),o=w.placeholders.find(q=>q.id===id);if(!o)continue
   const a=sp.pts.at(-1),b=sp.pts.at(-4),l=gap(a,b)||1,far=gap(a,o)*.55,c={x:a.x+(a.x-b.x)/l*far,y:Math.max(o.y+150,a.y+(a.y-b.y)/l*far)}
   for(let k=1;k<=24;k++){const t=k/24,m=1-t;sp.pts.push({x:m*m*a.x+2*m*t*c.x+t*t*o.x,y:m*m*a.y+2*m*t*c.y+t*t*(o.y+108)})}
   sp.path=line(sp.pts)
  }
  for(const [to,id,dx,dy] of REACH){
   const sp=w.spurs.find(q=>q.to==='map-'+to),o=w.placeholders.find(q=>q.id===id);if(!o)continue
   const a=sp.pts.at(-1),b=sp.pts.at(-4),l=gap(a,b)||1,end={x:o.x+dx,y:o.y+dy},far=gap(a,end)*.5,c={x:a.x+(a.x-b.x)/l*far,y:a.y+(a.y-b.y)/l*far}
   for(let k=1;k<=16;k++){const t=k/16,m=1-t;sp.pts.push({x:m*m*a.x+2*m*t*c.x+t*t*end.x,y:m*m*a.y+2*m*t*c.y+t*t*end.y})}
   sp.path=line(sp.pts)
  }
  // Hills: rock shoulders with pines, where the painting shows blue-green peaks.
  w.hills=[]
  for(const h of HILLS){
   const p=settle(at(h),300);if(!p)continue
   w.hills.push(p);w.reserved.push({...p,r:300})
   const n=w.hills.length,side=n%2?1:-1
   for(const [dx,dy,kind,size] of ROCKS[n%ROCKS.length])w.features.push({...prop(kind,size),x:Math.round(p.x+dx*side),y:Math.round(p.y+dy)})
  }
 }
 // Every yard gets a path from its stepping stones to the nearest road it can reach on open ground.
 const YARD_ROAD={near:175,far:2600}   // a road this close already serves the yard; the longest path worth making
 function yardRoads(w){
  const roads=()=>[w.mainLine,...w.spurs.map(s=>s.pts)].filter(Boolean)
  const bend=(a,b,c)=>{const n=Math.ceil(gap(a,b)/30),out=[];for(let k=0;k<=n;k++){const t=k/n,m=1-t;out.push({x:m*m*a.x+2*m*t*c.x+t*t*b.x,y:m*m*a.y+2*m*t*c.y+t*t*b.y})}return out}
  for(const o of w.courts){
   const door={x:o.x,y:o.y+72},all=roads()
   if(all.some(l=>onto({x:o.x,y:o.y+100},l).d<YARD_ROAD.near)){
    // It has one: make sure it runs in over the edge of the yard.
    for(const sp of w.spurs)if(/^map-/.test(sp.to)){const p=sp.pts.at(-1),d=gap(p,o);if(d>130&&d<290&&Math.abs(p.y-o.y)<190){sp.pts=[...sp.pts,{x:o.x+(p.x-o.x)*.45,y:o.y+20+(p.y-o.y)*.45}];sp.path=line(sp.pts)}}
    continue
   }
   const about=w.features.filter(f=>gap(f,o)<YARD_ROAD.far+800)   // the only ones a path from here can run into
   const clear=pts=>pts.every((p,i)=>i<3||!(about.some(f=>Math.abs(f.x-p.x)<34+(f.size||0)*.2&&Math.abs(f.y-p.y)<30&&gap(f,o)>230)||w.inWater(p.x,p.y,firstMap.riverWidth+60)||w.inLake(p.x,p.y)||onCliff(w,p.x,p.y,40)||MountainLedge.solid(p.x,p.y)||MountainLedge.solid(p.x,p.y-60)||MountainLedge.solid(p.x,p.y+60)||
    w.hills.some(h=>gap(h,p)<250)||Math.abs(p.x-o.x)<200&&p.y<o.y+20&&p.y>o.y-260||w.courts.some(c=>c!==o&&Math.abs(c.x-p.x)<250&&Math.abs(c.y-p.y)<215)||w.keep.some(k=>gap(k,p)<k.r*.9&&gap(k,o)>k.r)))
   const spots=all.flatMap(l=>dense(l,70)).map(p=>({p,d:gap(p,door)+(p.y<o.y+60?300:0)})).filter(q=>q.d<YARD_ROAD.far).sort((a,b)=>a.d-b.d)
   // Straight out of the front if it can, otherwise out of the side of the yard, never round behind the house.
   const ways=b=>[[door,{x:door.x+(b.x-door.x)*.12,y:door.y+Math.max(70,Math.min(260,Math.abs(b.y-door.y)*.55))}],...[-1,1].map(m=>[{x:o.x+m*110,y:o.y+62},{x:o.x+m*330,y:o.y+58}])]
   let made=null;for(const q of spots){made=ways(q.p).map(([a,c])=>bend(a,q.p,c)).find(clear);if(made)break}
   if(made)w.spurs.push({to:'map-yard',pts:made,path:line(made)});else console.warn('No open way to the yard at',Math.round(o.x),Math.round(o.y))
  }
 }
 // Last touches, once every road is in place.
 function tidy(w){
  const to=name=>w.spurs.find(s=>s.to===name),redo=(sp,pts)=>{sp.pts=pts;sp.path=line(pts)}
  w.stairs=[]   // the old stairs lay on flat ground; the cliffs have their own
  // The road to the pagoda goes round the west of Subhuti's yard. The path to his door leaves it below the gate.
  const gate=to('gate'),ridge=to('ridgePagoda'),G=w.features.find(f=>f.kind==='snow_yardgate')
  if(gate&&ridge&&G){
   const at=(x,y)=>({x:G.x+x,y:G.y+y}),near=(x,y)=>{const p=at(x,y);let b=0;ridge.pts.forEach((q,i)=>{if(gap(p,q)<gap(p,ridge.pts[b]))b=i});return b}
   const cut=near(107,247),back=near(-299,-578),fork=at(0,172)
   const start=ridge.pts.slice(0,cut+1)
   redo(ridge,[...start,...dense(smooth([ridge.pts[cut],fork,at(-128,112),at(-232,20),at(-278,-110),at(-286,-260),at(-284,-420),ridge.pts[back]]),12).slice(1),...ridge.pts.slice(back+1)])
   redo(gate,[...start,...dense(smooth([ridge.pts[cut],fork]),12),at(0,155),at(0,138)])
   const pts=dense([fork,at(0,-200)],12);w.spurs.push({to:'map-lodge',pts,path:line(pts)})
  }
  // The training yard's road runs on into the bare earth.
  const drill=to('yard');if(drill)redo(drill,[...drill.pts,...[.35,.7,1].map(t=>({x:drill.pts.at(-1).x-110*t,y:drill.pts.at(-1).y}))])
  // A painted road that stops a few steps short of another one runs on until they meet.
  for(const sp of w.spurs)if(/^(map-|pv-|lookout)/.test(sp.to)){
   const others=[w.mainLine,...w.spurs.filter(s=>s!==sp).map(s=>s.pts)].filter(Boolean),meet=p=>others.map(l=>onto(p,l)).reduce((m,q)=>q.d<m.d?q:m)
   const a=meet(sp.pts[0]),b=meet(sp.pts.at(-1)),pts=[...sp.pts],close=q=>q.d>3&&q.d<55
   if(close(a))pts.unshift({x:a.x,y:a.y});if(close(b))pts.push({x:b.x,y:b.y})
   if(pts.length>sp.pts.length)redo(sp,pts)
  }
  yardRoads(w)
  // One joined fence round the front of the village square, open wherever a road comes in.
  const V=w.village,rim=x=>({x:V.x+x,y:V.y+253*Math.sqrt(1-(x/354)**2)}),STEP=52,roads=[w.mainLine,...w.spurs.map(s=>s.pts)].filter(Boolean)
  for(let x=-5*STEP;x<5*STEP;x+=STEP){
   const a=rim(x),b=rim(x+STEP),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
   if(roads.some(l=>[a,m,b].some(p=>onto(p,l).d<30)))continue
   w.features.push({...prop('villagerail_'+((b.y-a.y)/STEP).toFixed(2),34),x:Math.round(m.x),y:Math.round(m.y)})
  }
  // The bamboo bridge road leaves from the path below the training yard's steps, so the two no longer cross.
  const bridge=to('bambooBridge'),yard=to('gorge-B3-BC1')
  if(bridge&&yard){
   let at=-1;bridge.pts.forEach((p,i)=>{const q=onto(p,yard.pts);if(at<0&&q.d<24&&q.y>w.yard.y+200)at=i})
   if(at>0){const p=onto(bridge.pts[at],yard.pts),q=bridge.pts[at+4],d=gap(p,q)||1;redo(bridge,[{x:p.x+(q.x-p.x)*9/d,y:p.y+(q.y-p.y)*9/d},...bridge.pts.slice(at+3)])}   // its round end stays inside the yard's path
  }
 }
 function boxOf(pts,pad){const x=pts.map(p=>p.x),y=pts.map(p=>p.y);return [Math.min(...x)-pad,Math.min(...y)-pad,Math.max(...x)+pad,Math.max(...y)+pad]}
 const inside=(b,x,y,m=0)=>x>b[0]-m&&y>b[1]-m&&x<b[2]+m&&y<b[3]+m
 const onCliff=(w,x,y,r)=>[[0,0],[-r,0],[r,0],[0,-r*.7],[0,r*.7]].some(([a,b])=>cliffSolid(x+a-w.falls.x,y+b-w.falls.y,false))

 // Names help match each placeholder to the numbered list while the art is being refined.
 function names(r,cy){
  for(const o of r.land.wild?.placeholders||[])if(Math.hypot(o.x-r.px,o.y-r.py)<NAME_RANGE)placeLabel(200+o.x-r.px,cy+o.y-r.py+30,o.name)
 }
 return {setup,tidy,names,SITES}
})()
window.MapMatch=MapMatch
