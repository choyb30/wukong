// Map 1 details that come from Hayden's painting (art/foothills-map.jpg).
// Positions are percent of the painting, across then down, so they can be read straight off it.
// The river, main road, camps and quests stay in firstMap (app.js); this file adds the rest.
const MapMatch=(()=>{
 // ===== PLACEHOLDER BUILDINGS: refine these later =====
 // [id, name, across, down, look, snow]. Looks are drawn by LOOKS below.
 const SITES=[
  [1,'West Bank Hut',7.3,60.6,'hut'],
  [2,'Rock Pavilion',38.1,57.6,'pavilion'],
  [3,'Upper Stream Pavilion',48,49.5,'pavilion'],
  [4,'Lower Stream Pavilion',49.7,54.2,'pavilion'],
  [5,'Greenwood Pagoda',63.9,53,'pagoda'],
  [6,'East Glade Pavilion',78.6,47.9,'pavilion'],
  [7,'East Clearing Camp',90,49,'camp'],
  [8,'Falls Road Lodge',57.6,38.8,'hut'],
  [9,'Blue Hill Hut',48.8,64,'hut'],
  [10,'Valley Gate Shrine',55.9,67.6,'shrine'],
  [11,'Blossom Pagoda',58.8,71,'pagoda'],
  [12,'Peach Fortress',88.2,62.6,'fortress'],
  [13,'Fortress Watch Hut',81,66.6,'hut'],
  [14,'Orchard Pavilion',82.8,70.7,'pavilion'],
  [15,'South Stream Shrine',90,86.2,'shrine'],
  [16,'Terrace Farm',13.9,76.8,'hut'],
  [17,'North Hill Compound',19,80.8,'compound'],
  [18,'West Compound',15.8,87.2,'compound'],
  [19,'East Compound',31.2,86.2,'compound'],
  [20,'Green Hill Pagoda',26.2,81.8,'pagoda'],
  [21,'Hill Road Hut',31.4,81.3,'hut'],
  [22,'South Woods Hut',38.5,88.2,'hut'],
  [23,'Ridge Pagoda',19,28.7,'pagoda',1],
  [24,'Snowfield Lodge',31.7,19.5,'hall',1],
  [25,'Great Snow Hall',43.9,19,'hall',1],
  [26,'Snow Road Tent',42.5,21.4,'camp',1],
  [27,'High Ridge Shrine',45.6,16,'shrine',1],
  [28,'Peak Shrine',49.1,13.1,'shrine',1],
  [29,'Upper Summit Hall',52.8,14.3,'hall',1],
  [30,'Lower Summit Hall',54.3,15.6,'hall',1],
  [31,'East Peak Lodge',58.3,13.9,'hall',1],
  [32,'East Snow Tent',62,19.4,'camp',1],
  [33,'Falls Stair Hall',50.3,20.3,'hall',1],
  [34,'Falls Head Pavilion',48.2,25.1,'pavilion',1]
 ]
 // Streams are shallow: Wukong can wade them, so no quest route is ever cut off.
 // The first one bends round camp 2, because the painting runs it through the camp.
 const STREAMS=[
  {w:56,pts:[[52,58.6],[51.9,61.5],[51.8,64],[50.7,67.2],[51.3,68.5],[52.2,69.1],[53.4,69.7],[53.7,71.3],[53,73],[51.6,74.2],[53.2,76.2],[51.5,78.6],[53.1,80.8],[55.6,81.9],[57,83],[60.4,83.6],[62.2,85.2],[65.1,86.5],[66.8,87.8],[69.5,89.6],[73,91]]},
  {w:56,pts:[[74.6,80.2],[76.1,80.4],[78.8,81.2],[78.3,82.5],[77,83.6],[79.2,85.5],[79,86.9],[76.8,88.4],[74,90.8]]},
  {w:44,pts:[[79.2,85.5],[82.2,86.1],[84.6,88.2]]},
  {w:52,pts:[[78.5,69.9],[81.7,72],[84.4,73.4],[87.5,74],[90.5,74.5],[93.2,76],[95.4,78.2],[93.6,80.8],[94.6,82.8],[92.7,84.7],[88.8,85]]},
  {w:48,pts:[[50.2,89.3],[51.5,90.8],[52.4,91.8],[54.9,91.9],[55.1,93.5],[57.6,94.2]]}
 ]
 // The lake at the southern edge. Its west shore leaves room for Whispering Spring Shrine.
 const LAKE=[[72.7,90.6],[73.6,90.4],[74.1,92],[75.8,93.5],[75.3,96.2],[73.9,99.2],[73.6,101],[64.2,101],[67.5,98.2],[70.6,96.6],[72.3,95.2],[72.7,93.4]]
 const PATHS=[
  ['glade',[[68.5,55],[74.1,54.6],[76.8,53],[77.5,51.8],[75.9,50.7],[73.9,49.8],[73.4,48.3],[75.1,46.9],[78.8,45.8]]],
  ['southroad',[[41.6,86],[41.1,88.1],[44.4,90.2],[47.1,89.1],[50.2,89.3]]],
  ['southexit',[[44.4,90.2],[41.9,92],[39.7,95],[38.8,97.5]]],
  ['westexit',[[21,89.6],[20.9,91.3],[20,93.7],[22.2,96.2],[24.6,98]]],
  ['terrace',[[19.5,76.5],[17.6,77.1],[15.6,77.4],[14.2,77.2]]],
  ['fallstair',[[49.6,18.6],[49.9,20.8],[49.2,22.6],[48.6,24.2]]]
 ]
 // [across, down, 190 for a stream]. No third number: it spans the main river.
 // Angle and length come from the water itself (SunkWater.square).
 const BRIDGES=[[52.2,69.1,190],[75.6,80.3,190],[90.7,74.6,190],[94.3,83.2,190],[28.2,62.9],[43.2,59.9],[70,56.4]]
 const HILLS=[[9.3,68.5],[18.3,70.6],[45.9,65.6],[37.5,73.5],[34.1,79.3],[27.6,83],[34.4,96.5],[13.4,95.6],[8.7,93],[35.6,56.4],[13.2,58.6]]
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
 const pv=(col,row,size,dx=0,dy=0)=>({dx,dy,size,pv:true,sheet:'lm',col,row,kind:'pv-lm-'+col+'-'+row,solidR:Math.round(size*.24),site:''})
 const fort=(key,size,dx=0,dy=0,flip=false)=>({fortKey:key,size,dx,dy,flip})
 const prop=(kind,size,dx=0,dy=0)=>({kind,size,dx,dy,painted:true})
 const lamps=(d,y,snow)=>[-d,d].map(x=>prop(snow?'snow_stonelantern':'lantern',54,x,y))
 const LOOKS={
  hut:s=>({r:230,court:true,items:[prop(6,118,0,-42),...lamps(82,40,s)]}),
  hall:s=>({r:260,court:true,items:[prop(6,168,0,-48),...lamps(92,56,s)]}),
  pavilion:s=>({r:240,court:true,items:[pv(0,0,150,0,-30),...lamps(100,40,s)]}),
  pagoda:s=>({r:270,court:true,items:[pv(0,0,206,0,-34),...lamps(118,52,s),prop(s?'snow_stele':'env_stele',52,-140,4)]}),
  shrine:s=>({r:220,court:true,items:[pv(0,2,132,0,-30),...lamps(84,40,s)]}),
  camp:s=>({r:240,court:true,items:[fort('tent',98,-64,-30),fort('lean',92,72,-24),fort('fire',46,4,52)]}),
  compound:s=>({r:300,court:true,items:[prop(6,150,0,-70),prop(6,104,-150,8),prop(6,104,150,8),...[-190,-130,130,190].map(x=>fort('pal',52,x,112)),...lamps(80,112,s)]}),
  // A ring of walls and towers round The Withered Grove camp, which stands inside it.
  fortress:()=>({r:0,items:[fort('hall',250,0,-560),prop(6,150,-430,-470),prop(6,150,430,-470),
   ...[[-800,-420],[800,-420],[-800,470],[800,470]].map(([x,y])=>fort('tower',170,x,y)),
   ...[-660,-540,-420,-300,-180,180,300,420,540,660].map(x=>fort('pal',74,x,560)),
   ...[-660,-540,-420,-300,-180,-60,60,180,300,420,540,660].map(x=>fort('pal',74,x,-690))]})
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
  const shore=smoothLine([...LAKE,LAKE[0]]).map((p,i)=>({x:p.x+Math.sin(i*1.9)*17,y:p.y+Math.cos(i*1.3)*13}));lake={pts:shore,path:line(shore),box:boxOf(shore,80)};lake.path.closePath()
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
  w.footbridges=BRIDGES.map(([u,v,len])=>{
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
   const over=len?streams.map(s=>({line:s.line,half:s.w/2+SunkWater.STREAM.more})).sort((m,n)=>SunkWater.nearest(m.line,p.on.x,p.on.y).d-SunkWater.nearest(n.line,p.on.x,p.on.y).d)[0]:{line:w.riverLine,half:SunkWater.RIVER.half}
   const b=SunkWater.square({x:p.on.x,y:p.on.y,w:92,wood:true},over.line,over.half)
   const used=w.spurs.filter(sp=>SunkWater.join(b,sp,over.line,over.half)).length
   if(!used&&!len&&p.on.x!==undefined){const l=w.spurs.flatMap(sp=>sp.pts).reduce((m,q)=>Math.hypot(q.x-b.x,q.y-b.y)<Math.hypot(m.x-b.x,m.y-b.y)?q:m);w.spurs.push(SunkWater.link(b,l))}
   return b
  })
  SunkWater.setup(w,streams,lake)
  for(const b of w.footbridges)w.clearings.push({x:b.x,y:b.y,r:110})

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
  for(const [id,name,u,v,look,snow] of SITES){
   const want=at([u,v]),L=LOOKS[look](snow),p=L.r?settle(want,L.r):want
   if(!p){console.warn('Map placeholder has no room',id,name);continue}
   w.placeholders.push({id,name,look,x:p.x,y:p.y,moved:Math.hypot(p.x-want.x,p.y-want.y)})
   if(L.court)w.courts.push({x:p.x,y:p.y,snow:!!snow})
   if(L.r){w.reserved.push({x:p.x,y:p.y,r:L.r});w.clearings.push({x:p.x,y:p.y+95,r:110})}
   for(const it of L.items){
    const x=p.x+it.dx,y=p.y+it.dy
    // The fortress is wide, so leave out any piece that would block a path or the camp inside it.
    if(!L.r&&(toPath(x,y)<150||w.inWater(x,y,firstMap.riverWidth+90)||[...w.clearings,...w.keep].some(o=>Math.hypot(o.x-x,o.y-y)<o.r+it.size*.4)))continue
    const o={...it,x:Math.round(x),y:Math.round(y)};delete o.dx;delete o.dy
    if(it.fortKey){const f=FortArt.piece(it.fortKey,o.x,o.y,it.size,it.flip);if(f)w.features.push(f)}
    else w.features.push(o)
   }
  }
  // Hills: rock shoulders with pines, where the painting shows blue-green peaks.
  w.hills=[]
  for(const h of HILLS){
   const p=settle(at(h),300);if(!p)continue
   w.hills.push(p);w.reserved.push({...p,r:300})
   for(const [dx,dy,kind,size] of [[0,-110,'env_cliffedge',210],[-140,-50,'env_cliffedge',165],[145,-45,'env_cliffedge',170],[-30,20,'env_mossboulder',110],[-215,35,'env_graniterock',92],[210,45,'env_mossboulder',88],[-90,-150,'env_redpine',112],[95,-140,'env_redpine',104]])w.features.push({...prop(kind,size),x:Math.round(p.x+dx),y:Math.round(p.y+dy)})
  }
 }
 function boxOf(pts,pad){const x=pts.map(p=>p.x),y=pts.map(p=>p.y);return [Math.min(...x)-pad,Math.min(...y)-pad,Math.max(...x)+pad,Math.max(...y)+pad]}
 const inside=(b,x,y,m=0)=>x>b[0]-m&&y>b[1]-m&&x<b[2]+m&&y<b[3]+m
 const onCliff=(w,x,y,r)=>[[0,0],[-r,0],[r,0],[0,-r*.7],[0,r*.7]].some(([a,b])=>cliffSolid(x+a-w.falls.x,y+b-w.falls.y,false))

 // Names help match each placeholder to the numbered list while the art is being refined.
 function names(r,cy){
  for(const o of r.land.wild?.placeholders||[])if(Math.hypot(o.x-r.px,o.y-r.py)<NAME_RANGE)placeLabel(200+o.x-r.px,cy+o.y-r.py+30,o.name)
 }
 return {setup,names,SITES}
})()
window.MapMatch=MapMatch
