// The mountain rises in steps: cliff ledges cross the map, stairs carry every road up through them,
// and two lookouts look down into a deep valley. Loaded before app.js.
const MountainLedge=(()=>{
 // LEDGE TUNING (map units; a phone shows about 400 x 866)
 const HEIGHT=135                       // how tall the cliff face is
 const TAPER=300                        // length of the low, broken ends
 const STAIRS={w:124,more:24}           // stair width with its side walls, and how far it runs past the cliff
 const PARALLAX=.3                      // how much slower the valley floor moves than the ledge (0 = painted on)
 const TURN={most:.5,wide:330,road:420}  // how far a cliff bends to face a road and over what distance; how gently the road curves to the stairs
 // Together they ring the mountain: each curves up at its ends round the Water Curtain Fall, the snow is the summit.
 // x0 to x1: where it runs, west to east. y: its height on the map. snow: snowy rock.
 // way: how far the cliff climbs (minus) or drops (plus) from y along its length.
 // lookout: where the platform juts out and its width. valley: the drop below it. from: the road its path leaves.
 const LEDGES=[
  {name:'gorge',x0:6560,x1:9170,y:15600,lookout:{x:8330,size:310},valley:{x0:7900,x1:8850,deep:450},straight:true},
  {name:'foothills',x0:10900,x1:13880,y:20100},
  {name:'foothills west',x0:600,x1:9600,y:19500,way:[[600,-700],[2600,-350],[4600,0],[9600,120]]},
  {name:'basin',x0:14950,x1:27240,y:11200,way:[[14950,0],[17500,20],[21700,-60],[24500,-900],[27240,-2000]]},
  {name:'pine',x0:500,x1:11800,y:10870,way:[[500,-1170],[3000,-470],[6173,0],[9000,230],[11800,330]]},
  {name:'ravine',x0:1200,x1:12150,y:6500,snow:true,way:[[1200,-1900],[5000,-620],[8684,0],[10300,100],[12150,1180]]},
  {name:'summit',x0:14900,x1:25600,y:6500,way:[[14900,1150],[16700,250],[17900,0],[19500,0],[21500,-350],[25600,-2000]],snow:true,lookout:{x:18680,size:310},valley:{x0:18205,x1:19155,deep:450},from:{x:18300,y:5478}},
  {name:'den',x0:23620,x1:25900,y:3180,way:[[23620,170],[24300,0],[25100,0],[25900,-190]],snow:true,straight:true}   // the ice cave is in this one (wolf-cave.js)
 ]
 // Side roads added so that the long cliffs have stairs people would use: from, through, to.
 const PASSES=[
  {to:'map-ridgepass',pts:[[8050,20661],[8500,18900],[7575,17170]]},
  {to:'map-pinepass',pts:[[9123,11806],[9080,9900],[6728,9776]]},
  {to:'map-templepass',pts:[[21735,10870],[22350,12500],[20900,13900]],join:'map-glade'}
 ]
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t)
 // Under a lookout the edge follows the foot of its rail, the same on both sides.
 const FOOT=[[0,0],[48,2],[77,10],[97,18],[116,29],[136,45],[150,56],[172,64],[200,66]]
 const foot=d=>{for(let i=1;i<FOOT.length;i++)if(d<FOOT[i][0]){const a=FOOT[i-1],b=FOOT[i];return mix(a[1],b[1],(d-a[0])/(b[0]-a[0]))}return 66}
 const wave=x=>Math.sin(x/310)*20+Math.sin(x/127+2)*8
 let mist=null
 function make(LEDGE){
 const LOOKOUT=LEDGE.lookout||null,VALLEY=LEDGE.valley||null,cold=LEDGE.snow?'-snow':''
 const OX=VALLEY?VALLEY.x0-40:0,OY=LEDGE.y-60,OW=VALLEY?VALLEY.x1-VALLEY.x0+80:0,OH=VALLEY?VALLEY.deep+190:0
 let face,deck,view,world=null,stairs=[],turns=[],hole=null,rim=[],low=null,over=null,making=null,top=LEDGE.y-30,bottom=LEDGE.y+HEIGHT+30
 const art=()=>{face||=asset('art/ledge'+cold+'.webp');if(LOOKOUT){deck||=asset('art/lookout'+cold+'.webp');view||=asset('art/valley'+cold+'.webp')}}
 // The edge you would fall from, and how tall the face is below it.
 // Its curve: straight runs between the points of "way", with the corners rounded off.
 const way=x=>LEDGE.way?(run(x-420)+run(x-210)+run(x)+run(x+210)+run(x+420))/5:0
 const run=x=>{
  const W=LEDGE.way
  if(x<=W[0][0])return W[0][1]
  for(let i=1;i<W.length;i++)if(x<W[i][0])return mix(W[i-1][1],W[i][1],(x-W[i-1][0])/(W[i][0]-W[i-1][0]))
  return W[W.length-1][1]
 }
 const lip=x=>{
  let y=LEDGE.y+way(x);for(const t of turns)y+=t.k*TURN.wide*Math.tanh((x-t.x)/TURN.wide)
  if(!LOOKOUT)return y+wave(x)
  const d=Math.abs(x-LOOKOUT.x);return y+mix(wave(LOOKOUT.x),wave(x),ease(clamp((d-170)/190,0,1)))+66-foot(d)
 }
 const tall=x=>HEIGHT*ease(clamp(Math.min(x-LEDGE.x0,LEDGE.x1-x)/TAPER,0,1))
 // The near side of the valley.
 const mid=VALLEY?(VALLEY.x0+VALLEY.x1)/2:0,half=VALLEY?(VALLEY.x1-VALLEY.x0)/2:1
 const near=x=>{const t=clamp(Math.abs(x-mid)/half,0,1);return lip(x)+VALLEY.deep*Math.pow(1-Math.pow(t,2.3),.62)+Math.sin(x/70)*9*(1-t)}
 const inValley=(x,y,more=0)=>!!VALLEY&&x>VALLEY.x0-more&&x<VALLEY.x1+more&&y>lip(x)&&y<near(clamp(x,VALLEY.x0+20,VALLEY.x1-20))+more
 // Curve a road so it runs straight up the middle of the stairs and eases back to its own line beyond.
 function bend(pts,q){
  const P=[],ux=Math.cos(q.a),uy=Math.sin(q.a),room=q.len/2+35,far=TURN.road
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],n=Math.hypot(a.x-q.x,a.y-q.y)>4000&&Math.hypot(b.x-q.x,b.y-q.y)>4000?1:Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12)
   for(let k=0;k<n;k++)P.push({x:mix(a.x,b.x,k/n),y:mix(a.y,b.y,k/n)})
  }
  P.push(pts[pts.length-1])
  return P.map(p=>{
   const dx=p.x-q.x,dy=p.y-q.y,s=dx*ux+dy*uy,v=dy*ux-dx*uy,d=Math.hypot(dx,dy)
   if(d>room+far)return p
   const k=v*ease(clamp((d-room)/far,0,1));return {x:q.x+ux*s-uy*k,y:q.y+uy*s+ux*k}
  })
 }
 function setup(w,nodes){
  art();world=w
  // Every road that crosses the ledge gets stairs, and the cliff bends to face it.
  const roads=[{to:'main',pts:nodes},...w.spurs],found=[]
  for(const sp of roads)for(let i=1;i<sp.pts.length;i++){
   const a=sp.pts[i-1],b=sp.pts[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/30),over=k=>mix(a.y,b.y,k/n)-LEDGE.y-way(mix(a.x,b.x,k/n))-HEIGHT/2
   let k=0;while(k<n&&over(k)*over(k+1)>0)k++
   if(k>=n)continue
   const x=mix(a.x,b.x,(k+over(k)/(over(k)-over(k+1)||1))/n);if(x<LEDGE.x0+TAPER*.7||x>LEDGE.x1-TAPER*.7)continue
   if(!found.some(f=>Math.abs(f.x-x)<60))found.push({x,a:Math.atan2(b.y-a.y,b.x-a.x),sp})
  }
  turns=LEDGE.straight?[]:found.map(f=>({x:f.x,k:clamp(-Math.cos(f.a)/Math.sin(f.a),-TURN.most,TURN.most)}))
  stairs=found.map(f=>{
   // Square to the cliff, from just above the edge to just past the foot. The road curves to meet them.
   if(!LEDGE.straight){const lean=(lip(f.x+40)-lip(f.x-40))/80;f.a=Math.atan2(1,-lean)-(Math.sin(f.a)>0?0:Math.PI)}
   const ux=Math.cos(f.a),uy=Math.sin(f.a),m=LEDGE.y+way(f.x)+HEIGHT/2,at=s=>({x:f.x+ux*s,y:m+uy*s}),down=uy>0?1:-1
   let up=0,end=0
   while(up<400&&at(-down*up).y>lip(at(-down*up).x)-STAIRS.more)up+=2
   while(end<400&&at(down*end).y<lip(at(down*end).x)+HEIGHT+STAIRS.more)end+=2
   const p=at(down*(end-up)/2);return {...p,a:f.a,len:up+end,w:STAIRS.w,main:f.sp.to==='main'}
  })
  if(!LEDGE.straight)found.forEach((f,i)=>{
   const pts=bend(f.sp.to==='main'?w.mainLine||nodes:f.sp.pts,stairs[i])
   if(f.sp.to==='main')w.mainLine=pts
   else{f.sp.pts=pts;f.sp.path=new Path2D();pts.forEach((p,n)=>f.sp.path[n?'lineTo':'moveTo'](p.x,p.y))}
  })
  // Older stairs on this climb make way.
  w.stairs=w.stairs.filter(o=>!stairs.some(q=>Math.hypot(o.x-q.x,o.y-q.y)<1400))
  top=bottom=LEDGE.y
  for(let x=LEDGE.x0;x<=LEDGE.x1;x+=40){top=Math.min(top,lip(x));bottom=Math.max(bottom,lip(x)+HEIGHT)}
  if(VALLEY)bottom=Math.max(bottom,LEDGE.y+VALLEY.deep+90)
  if(LOOKOUT){
   // A short path along the top, turning straight down into the middle of the lookout.
   const from=LEDGE.from||found[0].sp.pts.reduce((m,p)=>Math.abs(p.y-LEDGE.y+270)<Math.abs(m.y-LEDGE.y+270)?p:m),to={x:LOOKOUT.x,y:lip(LOOKOUT.x)-116},pts=[]
   for(let i=0;i<=20;i++){const t=i/20,u=1-t,cx=to.x,cy=from.y+(LEDGE.from?300:16);pts.push({x:u*u*from.x+2*u*t*cx+t*t*to.x,y:u*u*from.y+2*u*t*cy+t*t*to.y})}
   const path=new Path2D();pts.forEach((p,i)=>path[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to:'lookout',pts,path})
   w.clearings.push({x:LOOKOUT.x,y:lip(LOOKOUT.x)-100,r:130})
  }
  hole=null;rim=[]
  if(VALLEY){
  hole=new Path2D()
  for(let x=VALLEY.x0;x<=VALLEY.x1;x+=10)hole[x===VALLEY.x0?'moveTo':'lineTo'](x,lip(x))
  for(let i=0;i<=120;i++){const x=mid+half*Math.cos(Math.PI*i/120),p={x,y:near(x)};rim.push(p);hole.lineTo(p.x,p.y)}
  hole.closePath()
  }
  const put=(kind,x,y,size,flip)=>w.features.push({x,y,kind,size,flip,ledge:true})
  const P=LEDGE.snow?{tree:'snow_pine_twist',end:'snow_graniterock',low:['snow_graniterock','snow_dwarfpine'],size:[50,58,38]}:{tree:'pine_twist',end:'rock_ledge',low:['wood_bush','wood_fern','wood_bloom','wood_fern'],size:[44,34,36,38]}
  if(LOOKOUT){
   const L=LOOKOUT.x,T=lip(L);put(P.tree,L-215,T-78,190)
   if(!LEDGE.snow){put('wood_bush',L+186,T-84,42);put('wood_grass',L-120,T-116,30);put('wood_grass',L+118,T-112,28);put('wood_fern',L+176,T-108,34)}
  }
  put(P.end,LEDGE.x0+70,lip(LEDGE.x0+70)+34,92);put(P.end,LEDGE.x1-70,lip(LEDGE.x1-70)+36,96,true)
  if(!LEDGE.snow){put('wood_fern',LEDGE.x0+170,lip(LEDGE.x0+170)+66,38);put('wood_bush',LEDGE.x1-175,lip(LEDGE.x1-175)+74,46)}
  // Small growth along the foot, unevenly spaced, clear of the stairs and the valley.
  for(let x=LEDGE.x0+345,i=0;x<LEDGE.x1-320;x+=165+(i*i*53+i*97)%290,i++){
   if(VALLEY&&x>VALLEY.x0-60&&x<VALLEY.x1+60||stairs.some(q=>Math.abs(q.x-x)<q.len/2+70))continue
   put(P.low[i%P.low.length],x,lip(x)+HEIGHT+26,P.size[i%P.size.length],i%2>0)
  }
  over=making=null
 }
 const onStair=(q,x,y)=>{
  const dx=x-q.x,dy=y-q.y,u=dx*Math.cos(q.a)+dy*Math.sin(q.a),v=-dx*Math.sin(q.a)+dy*Math.cos(q.a)
  return Math.abs(u)<q.len/2+30&&Math.abs(v)<q.w/2-22
 }
 const steps=(x,y)=>stairs.some(q=>onStair(q,x,y))
 // Where Wukong cannot stand: on the face, or in the valley.
 function solid(x,y){
  if(!world||x<LEDGE.x0||x>LEDGE.x1||y<top-60||y>bottom)return false
  const l=lip(x),t=tall(x)
  const rail=LOOKOUT&&Math.abs(x-LOOKOUT.x)<LOOKOUT.size/2?44:24   // the lookout's rail stands on the edge
  if(t>6&&y>l-rail&&y<l+Math.max(t-14,12))return !steps(x,y)
  return y>l-rail&&inValley(x,y+10,14)
 }
 // Auto-walk goes in straight lines. When this cliff is in the way, aim for the best stairs, or round an end.
 const below=(x,y)=>{const e=clamp(x,LEDGE.x0,LEDGE.x1);return y>lip(e)+HEIGHT/2}
 function around(x,y,tx,ty){
  if(!world||Math.max(x,tx)<LEDGE.x0||Math.min(x,tx)>LEDGE.x1||Math.max(y,ty)<top||Math.min(y,ty)>bottom)return null
  const goal=below(tx,ty),on=stairs.find(q=>onStair(q,x,y))
  const mouths=stairs.map(q=>{const s=(q.len/2+50)*(Math.sin(q.a)>0?1:-1),a={x:q.x+Math.cos(q.a)*s,y:q.y+Math.sin(q.a)*s},b={x:2*q.x-a.x,y:2*q.y-a.y};return {q,near:goal?b:a,far:goal?a:b}})
  if(on){const f=mouths.find(m=>m.q===on).far;if(Math.hypot(f.x-x,f.y-y)>75)return f}   // still on the steps
  const long=Math.hypot(tx-x,ty-y);let hit=false
  for(let d=20;d<long&&!hit;d+=20)hit=solid(x+(tx-x)*d/long,y+(ty-y)*d/long)
  if(!hit)return null
  if(below(x,y)===goal){
   // Same side, but the cliff or the valley bulges into the way: walk past the tip of the bulge.
   let best=null,most=0
   for(let d=20;d<long;d+=20){
    const e=x+(tx-x)*d/long,line=y+(ty-y)*d/long;if(e<LEDGE.x0||e>LEDGE.x1)continue
    const edge=goal?(VALLEY&&inValley(e,near(e)-30)?near(e):lip(e)+tall(e))+50:lip(e)-70,over=goal?edge-line:line-edge
    if(over>most){most=over;best={x:e,y:edge+(goal?25:-25)}}
   }
   return best&&Math.hypot(best.x-x,best.y-y)>45?best:null
  }
  for(const ex of [LEDGE.x0-150,LEDGE.x1+150]){const m=lip(ex)+HEIGHT/2,k=goal?-130:130;if(Math.abs(x-ex)<120&&Math.abs(y-m)<175)return {x:ex,y:m-k};mouths.push({near:{x:ex,y:m+k},far:{x:ex,y:m-k}})}
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),me={x,y},end={x:tx,y:ty}
  let best=null,cost=Infinity
  for(const m of mouths){const c=gap(me,m.near)+gap(m.near,m.far)+gap(m.far,end)+(m.q?0:500);if(c<cost){cost=c;best=m}}
  return gap(me,best.near)<40?best.far:best.near
 }
 // Close enough that other ground marks should stay away.
 const beside=(x,y)=>!!world&&x>LEDGE.x0-80&&x<LEDGE.x1+80&&y>top-130&&y<bottom+130&&(inValley(x,y,90)||y>lip(x)-130&&y<lip(x)+HEIGHT+90)
 // Trees and bushes keep clear of the edge and of the view.
 function clear(X,Y,list,isTree){
  if(!world||X>LEDGE.x1||X+512<LEDGE.x0||Y>bottom+500||Y+512<top-250)return
  for(let i=list.length-1;i>=0;i--){
   const o=list[i];if(o.ledge||o.x<LEDGE.x0-20||o.x>LEDGE.x1+20)continue
   if(Math.min(Math.abs(o.x-LEDGE.x0-70),Math.abs(o.x-LEDGE.x1+70))<90&&Math.abs(o.y-lip(o.x)-20)<110){list.splice(i,1);continue}   // room for the rocks at the ends
   const s=o.size,l=lip(o.x),t=tall(o.x),foot=VALLEY&&o.x>VALLEY.x0-s*.4&&o.x<VALLEY.x1+s*.4?Math.max(near(clamp(o.x,VALLEY.x0+30,VALLEY.x1-30)),l+t):l+t
   if(o.y>l-26&&o.y<foot+(isTree(o)?s*.72:20)||LOOKOUT&&Math.hypot(o.x-LOOKOUT.x,(o.y-l+90)*1.3)<170)list.splice(i,1)
  }
 }
 // Slices of the cliff picture from height a to b (0 to 1), hung "drop" below the edge.
 function cliff(g,x0,x1,a,b,drop=0,scale=1,shift=0,over=.8){
  const W=face.naturalWidth,H=face.naturalHeight,grass=.11,S=6
  for(let x=Math.floor(x0/S)*S;x<x1;x+=S){
   const t=tall(x);if(t<6)continue
   const k=(t/(1-grass))*scale,y=lip(x)+drop,sx=(((x*H/(HEIGHT/(1-grass))/scale+shift)%W)+W)%W,sw=Math.min((S+over)*H/(HEIGHT/(1-grass))/scale,W-sx)
   g.save();g.transform(1,clamp((lip(x+S)-lip(x))/S,-1,1),0,1,x,y);g.globalAlpha*=clamp(t/40,0,1)
   g.drawImage(face,sx,a*H,sw,(b-a)*H,0,(a-grass)*k,S+over,(b-a)*k);g.restore()
  }
 }
 // The upper face, the low wall round the lookout and the stairs. Ground tiles and the valley both use it.
 function front(g,x0,x1){
  if(!face.naturalWidth)return
  if(!VALLEY)return cliff(g,Math.max(x0,LEDGE.x0),Math.min(x1,LEDGE.x1),0,1)
  cliff(g,Math.max(x0,LEDGE.x0),Math.min(x1,VALLEY.x0+42),0,1)
  cliff(g,Math.max(x0,VALLEY.x1-42),Math.min(x1,LEDGE.x1),0,1)
  // Over the drop the face darkens downwards and melts into the lower cliff, so no line shows.
  const l=Math.max(x0,VALLEY.x0+42),e=Math.min(x1,VALLEY.x1-42);if(e<=l)return
  cliff(g,l,e,0,.58)
  for(let i=0;i<10;i++){g.globalAlpha=1-(i+.5)/10;cliff(g,l,e,.58+i*.03,.61+i*.03,0,1,0,.15)}
  g.globalAlpha=1
 }
 // The painted lookout, with its front rail along the edge.
 function terrace(g){
  if(!deck?.naturalWidth)return
  const w=LOOKOUT.size,h=w*deck.naturalHeight/deck.naturalWidth
  g.drawImage(deck,LOOKOUT.x-w/2,lip(LOOKOUT.x)-1-h,w,h)
 }
 function paint(g,X,Y){
  if(!world||X>LEDGE.x1+20||X+512<LEDGE.x0-20||Y>bottom+40||Y+512<top-260||!face.naturalWidth)return
  const x0=X-20,x1=X+532
  g.save()
  // Shade on the low ground at the foot.
  for(const [w,a] of [[64,.035],[54,.045],[44,.055],[34,.065],[24,.08],[14,.12]]){
   g.strokeStyle=(LEDGE.snow?'rgba(40,58,78,':'rgba(28,34,22,')+a+')';g.lineWidth=w;g.lineCap='butt';g.beginPath();let on=false
   for(let x=Math.max(x0,LEDGE.x0+110+w*3);x<Math.min(x1,LEDGE.x1-110-w*3);x+=12){if(VALLEY&&x>VALLEY.x0-6&&x<VALLEY.x1+6){on=false;continue}g[on?'lineTo':'moveTo'](x,lip(x)+tall(x)-4);on=true}
   g.stroke()
  }
  if(hole){g.fillStyle=LEDGE.snow?'#c3d3d6':'#7fa79a';g.fill(hole)}
  if(VALLEY&&X<OX+OW&&X+512>OX&&lookout()){
   if(x0<VALLEY.x0-20)front(g,x0,Math.min(x1,VALLEY.x0-20));if(x1>VALLEY.x1+20)front(g,Math.max(x0,VALLEY.x1+20),x1)
   terrace(g);g.drawImage(over,OX,OY,OW,OH)   // the pillars stand taller than the picture
  }else{front(g,x0,x1);terrace(g)}
  for(const stair of stairs)if(Math.abs(stair.x-X-256)<450&&Math.abs(stair.y-Y-256)<450){
   g.save();g.translate(stair.x+7,stair.y+8);g.rotate(stair.a-Math.PI/2);g.fillStyle='#1c221638';for(const m of [10,4])g.fillRect(-stair.w/2-m/2,-stair.len/2+34,stair.w+m,stair.len-38);g.restore()
   SunkWater.piece(g,2,stair.x,stair.y,stair.a,stair.len,stair.w,LEDGE.snow?.55:0)
  }
  g.restore()
 }
 // The whole lookout in one picture, used by the ground tiles and every frame: the rest of the drop, darker
 // and fading to nothing where the haze begins, the grassy near edge of the valley, the face and the terrace.
 // It is made a strip at a time while Wukong is still far away, so arriving never stops the game.
 const PARTS=12,part=(a,b,k)=>k<=0?a:k>=PARTS?b:Math.floor(mix(a,b,k/PARTS)/6)*6
 const sheet=()=>{const cv=SeaMemory.canvas();cv.width=OW*2;cv.height=OH*2;const g=cv.getContext('2d');g.scale(2,2);g.translate(-OX,-OY);return [cv,g]}
 function* build(){
  const x0=VALLEY.x0-20,x1=VALLEY.x1+20
  if(!low){
   const [cv,g]=sheet()
   for(let k=0;k<PARTS;k++){cliff(g,part(x0,x1,k),part(x0,x1,k+1),.2,.84,HEIGHT*.3,1.6,310);yield cv}
   // Darker, in one go. A filter on every slice froze the game for seconds.
   g.globalCompositeOperation='source-atop';g.fillStyle='#00000042';g.fillRect(OX,OY,OW,OH)
   const along=(drop,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.beginPath();for(let x=VALLEY.x0-60;x<=VALLEY.x1+60;x+=10)g[x===VALLEY.x0-60?'moveTo':'lineTo'](x,lip(x)+drop);g.stroke()}
   for(let i=0;i<14;i++)along(HEIGHT*.98+i*7+80,160,LEDGE.snow?'rgba(178,198,206,.075)':'rgba(150,178,168,.075)')
   yield cv
   for(let i=0;i<6;i++)along(HEIGHT*.72,24+i*17,'rgba(18,26,24,.06)')
   g.globalCompositeOperation='destination-out'
   for(let i=0;i<16;i++)along(HEIGHT*1.02+i*6.4+90,180,'rgba(0,0,0,'+(.05+i*.022)+')')
   low=cv;yield cv
  }
  const [cv,g]=sheet()
  g.save();g.clip(hole);g.drawImage(low,OX,OY,OW,OH)
  g.lineJoin='round';for(const [w,a] of [[70,.1],[40,.14],[18,.22]]){g.strokeStyle='rgba(20,38,34,'+a+')';g.lineWidth=w;g.beginPath();rim.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.y));g.stroke()}
  g.restore();yield cv
  // The near edge: the grass of the cliff picture, hanging over the drop.
  const W=face.naturalWidth;let s=0
  for(let i=1;i<rim.length;i++){
   const p=rim[i-1],q=rim[i],len=Math.hypot(q.x-p.x,q.y-p.y)
   if(i%20===0)yield cv
   if(len<.1)continue
   const ux=(q.x-p.x)/len,uy=(q.y-p.y)/len
   for(let d=0;d<len;d+=6){
    const n=Math.min(6,len-d),sx=s*2%(W-16),wide=mix(30,15,Math.abs(uy)),out=wide*.42;g.save();g.transform(ux,uy,uy,-ux,p.x+ux*d-uy*out,p.y+uy*d+ux*out);g.drawImage(face,sx,4,n*2+1.6,60,-.4,0,n+.8,wide);g.restore();s+=n
   }
  }
  for(let k=0;k<PARTS;k++){front(g,part(x0,x1,k),part(x0,x1,k+1));yield cv}
  terrace(g);over=cv
 }
 // Ready now, whatever it takes. Normally valley() has long finished it.
 function lookout(){
  if(over||!face.naturalWidth||!deck.naturalWidth)return over
  making||=build();while(!making.next().done);making=null;return over
 }
 // The painted valley floor far below. Its size on the map:
 const FW=1240,FH=698
 function buildMist(){
  const cv=SeaMemory.canvas();cv.width=256;cv.height=96;const g=cv.getContext('2d')
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<16;i++){const x=45+rnd()*166,y=36+rnd()*24,r=18+rnd()*24;g.save();g.translate(x,y);g.scale(1.5,.72);const v=g.createRadialGradient(0,0,0,0,0,r);v.addColorStop(0,'#eef6f266');v.addColorStop(1,'#eef6f200');g.fillStyle=v;g.fillRect(-r,-r,2*r,2*r);g.restore()}
  return cv
 }
 // Drawn every frame, so the valley slides slower than the ledge and looks far away.
 function valley(c,vx,vy,h,time){
  if(!world||!VALLEY)return
  if(vx+200<OX-2600||vx+200>OX+OW+2600||Math.abs(vy+h/2-OY)>3000){over=making=null;return}
  if(!over&&face.naturalWidth&&deck.naturalWidth){making||=build();const step=making.next();if(step.value)touch(step.value);if(step.done)making=null}
  const wing=(window.gameHUD?.wing||0)+40
  if(vx-wing>OX+OW||vx+400+wing<OX||vy-60>OY+OH||vy+h+60<OY||!face.naturalWidth||!deck.naturalWidth||!view.naturalWidth)return
  mist||=buildMist()
  lookout()
  const mx=vx+200-mid,my=vy+h/2-(LEDGE.y+VALLEY.deep/2)
  c.save();c.translate(-vx,-vy);c.save();c.clip(hole)
  const fx=mid-FW/2+clamp(mx*PARALLAX,-(FW/2-half-6),FW/2-half-6),fy=LEDGE.y+VALLEY.deep/2+20-FH/2+clamp(my*PARALLAX,-95,95)
  c.drawImage(view,fx,fy,FW,FH);c.fillStyle='#8fb3b038';c.fillRect(OX,OY,OW,OH)
  for(let i=0;i<7;i++){const w=300+i%3*90,span=OW+w*2,x=OX-w+((i*287+time*(5+i%3*2.5))%span),y=LEDGE.y+130+i*137%330;c.globalAlpha=.55+.3*Math.sin(time*.3+i);c.drawImage(mist,x+mx*PARALLAX*.6,y+my*PARALLAX*.6,w,w*.36)}
  c.restore();c.drawImage(over,OX,OY,OW,OH);c.restore()
 }
  return {setup,solid,around,beside,clear,paint,valley,lip,tall,near,LEDGE,LOOKOUT,VALLEY,get stairs(){return stairs}}
 }
 // Roads of its own, drawn like the other side roads.
 function passes(w){
  for(const {to,pts:[a,b,c],join} of PASSES){
   let end={x:c[0],y:c[1]};const pts=[]
   if(join)end=w.spurs.find(s=>s.to===join).pts.reduce((m,p)=>Math.hypot(p.x-end.x,p.y-end.y)<Math.hypot(m.x-end.x,m.y-end.y)?p:m)
   for(let i=0;i<=40;i++){const t=i/40,u=1-t;pts.push({x:u*u*a[0]+2*u*t*b[0]+t*t*end.x,y:u*u*a[1]+2*u*t*b[1]+t*t*end.y})}
   const path=new Path2D();pts.forEach((p,i)=>path[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to,pts,path})
  }
 }
 const list=LEDGES.map(make),any=f=>(...a)=>list.some(l=>l[f](...a)),each=f=>(...a)=>{for(const l of list)l[f](...a)}
 // How far Wukong is from the nearest lookout (music.js).
 const lookoutGap=(x,y)=>Math.min(...list.filter(l=>l.LOOKOUT).map(l=>Math.hypot(x-l.LOOKOUT.x,y-l.LEDGE.y)))
 const around=(...a)=>{for(const l of list){const p=l.around(...a);if(p)return p}return null}
 return {list,HEIGHT,around,setup:(w,nodes)=>{passes(w);for(const l of list)l.setup(w,nodes);window.MountainBorders?.build()},solid:any('solid'),beside:any('beside'),clear:each('clear'),paint:each('paint'),valley:each('valley'),lookoutGap}
})()
window.MountainLedge=MountainLedge
