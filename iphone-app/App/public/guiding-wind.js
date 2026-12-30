// The guiding wind. It took the place of the Follow quest button (Hayden, 2026-12-23): instead of walking Wukong
// there, a gust of petals (snow in the snowfield) blows along the way to the quest, then dies down.
// A tap sends an unseen scout ahead with the same route finding Follow quest had (routeAim, slideStep in app.js),
// so the wind goes round cliffs, up the stairs and over bridges. That is worked out once per tap, never per frame.
const GuidingWind=(()=>{
 // WIND TUNING (distances in world units; the phone screen is 400 wide)
 const LABEL='Guiding wind'       // the button
 const SECONDS=5                  // how long the gust blows
 const PETALS=54                  // petals or flakes in it
 const WISPS=7                    // pale streaks of air
 const SPEED=330                  // how fast petals fly (Wukong walks 210)
 const WIDTH=52                   // how far either side of the way they spread
 const BEHIND=190,AHEAD=560       // how much of the way around Wukong is windy
 const REACH=1500                 // how far ahead one gust knows the way
 const CLOSE=150                  // nearer than this the wind only circles: the quest is on screen
 const GUST=780                   // how fast the front of the gust arrives and its tail leaves
 const STEP=20                    // spacing of the points along the way
 const TEXT={near:'The wind settles here · Look around you',still:'The air is still here'}
 const PINK=[['#f7a3c0','#d9648f'],['#ffd3e0','#e58aac'],['#fff1f4','#e9a3bd']],SNOW=[['#ffffff','#5f93c4'],['#dff0ff','#6d9dcb']]   // fill and edge
 const art={}
 const mod=(a,n)=>a-n*Math.floor(a/n),clamp=v=>Math.max(0,Math.min(1,v))
 const spread=i=>mod(i*.6180339887,1)

 // Each petal and flake is drawn once into a small picture; stamping a picture is much cheaper than drawing a shape.
 function pictures(snow){
  return art[snow]||=(snow?SNOW:PINK).map(([fill,edge])=>{
   const s=document.createElement('canvas');s.width=s.height=40
   const g=s.getContext('2d');g.translate(20,20);g.fillStyle=fill;g.strokeStyle=edge;g.lineWidth=2;g.beginPath()
   if(snow)g.arc(0,0,11,0,7)
   else{g.moveTo(-16,0);g.bezierCurveTo(-8,-13,9,-12,15,-4);g.lineTo(11,0);g.lineTo(15,4);g.bezierCurveTo(9,12,-8,13,-16,0)}
   g.fill();g.stroke();return s
  })
 }
 // Where the wind stops short, so a search or a puzzle is still the player's to solve.
 function hush(r,q){
  if(q?.type==='rescue')return {p:q.point,d:235,help:true}   // tap again inside and it does lead to the child
  if(q?.type==='cave'&&!r.collected.includes(45))return {p:r.land.wild.falls,d:270}
 }
 // Spreads out over open ground from a dead end until somewhere clearly nearer the goal. Returns the points to it.
 function detour(solid,from,to){
  const cell=28,wide=40,seen=new Set(['0,0']),queue=[{i:0,j:0,x:from.x,y:from.y}],enough=Math.hypot(to.x-from.x,to.y-from.y)-240
  for(const a of queue){
   if(Math.hypot(to.x-a.x,to.y-a.y)<enough){const out=[];for(let p=a;p.back;p=p.back)out.unshift({x:p.x,y:p.y});return out}
   for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const i=a.i+u,j=a.j+v,id=i+','+j,x=from.x+i*cell,y=from.y+j*cell
    if(Math.abs(i)>wide||Math.abs(j)>wide||seen.has(id))continue
    seen.add(id)
    if(!solid(x,y)&&!solid((a.x+x)/2,(a.y+y)/2))queue.push({i,j,x,y,back:a})
   }
  }
  return []
 }
 // Sends the scout along the way. Returns the points it passed.
 function scout(r){
  const g={...r,travel:{path:null,route:r.travel.route},slideSide:0},place=!r.subzone&&r.localGoal,q=place?null:mission(r),end=place||q?.point||goal(r),stop=hush(r,q)   // place: a side job he picked himself
  const far=(o,d)=>Math.hypot(o.x-g.px,o.y-g.py)>d
  const pts=[{x:r.px,y:r.py}],holdOff=stop&&far(stop.p,stop.d)
  if(stop&&!holdOff&&!stop.help)return pts
  let to,since=0
  for(let i=0;i<REACH/STEP&&far(end,30)&&!(holdOff&&!far(stop.p,stop.d));i++){
   // Looking for the way takes most of the time, so look every third step, or sooner when nearly there.
   if(!to||i%3===0||!far(to,STEP*3)){if(place)to={x:place.x,y:place.y};else{const [x,y]=routeAim(g);to={x:g.px+x,y:g.py+y}}}
   const x=to.x-g.px,y=to.y-g.py,d=Math.hypot(x,y)
   if(d<1)break
   slideStep(g,Math.atan2(y,x),Math.min(STEP,d),AUTO_TURNS)
   pts.push({x:g.px,y:g.py})
   // Going nowhere: look for a way round the obstacle. If there is none (a sealed bridge), the wind ends here.
   const last=pts.length-1
   if(last-since>12&&Math.hypot(g.px-pts[last-11].x,g.py-pts[last-11].y)<STEP*2){
    pts.length=last-10
    const from=pts[pts.length-1],round=detour(r.land.solid,from,to)
    if(!round.length)break
    pts.push(...round);g.px=pts[pts.length-1].x;g.py=pts[pts.length-1].y;since=pts.length-1;to=null
   }
  }
  return pts
 }
 function hallScout(r){
  const g={x:r.x,y:r.y},end=hallGoal(),pts=[{x:g.x,y:g.y}]
  for(let i=0;i<60&&dist(g,end)>37;i++){
   const to=hallAim(g,end),d=Math.hypot(to.x-g.x,to.y-g.y)||1,l=Math.min(12,d)
   g.x+=(to.x-g.x)/d*l;g.y+=(to.y-g.y)/d*l;pts.push({x:g.x,y:g.y})
  }
  return pts
 }
 // Rounds the corners, spaces the points evenly and adds a stretch behind Wukong for the gust to arrive from.
 function smooth(pts,behind){
  for(let n=0;n<3;n++)pts=pts.map((p,i)=>i&&i<pts.length-1?{x:(pts[i-1].x+p.x*2+pts[i+1].x)/4,y:(pts[i-1].y+p.y*2+pts[i+1].y)/4}:p)
  const k=pts[Math.min(5,pts.length-1)],a=Math.atan2(k.y-pts[0].y,k.x-pts[0].x)
  const line=[{x:pts[0].x-Math.cos(a)*behind,y:pts[0].y-Math.sin(a)*behind},...pts],out=[line[0]]
  let left=STEP
  for(let i=1;i<line.length;i++){
   let p=line[i-1],d=Math.hypot(line[i].x-p.x,line[i].y-p.y)
   while(d>=left){p={x:p.x+(line[i].x-p.x)*left/d,y:p.y+(line[i].y-p.y)*left/d};out.push(p);d-=left;left=STEP}
   left-=d
  }
  return out
 }
 const circle=(x,y,rad)=>Array.from({length:90},(_,i)=>({x:x+Math.cos(i*STEP/rad)*rad*(1-i*.004),y:y+Math.sin(i*STEP/rad)*rad*.62*(1-i*.004)}))
 function say(r,s){if(r.hall){r.hall.note=s;r.hall.until=r.time+2.5}else{r.message=s;r.notice=r.time+2.5}}
 // The button. free: the first gust, which blows by itself (opening-trail.js).
 let used=false   // tapped since the game was opened (first-tips.js)
 function blow(r,free){
  if(!free)used=true
  if(r.wind&&r.time>=r.wind.t&&r.time-r.wind.t<.8)return
  const hall=!!r.hall,scale=hall?.5:1,way=hall?hallScout(r):scout(r)
  let length=0;for(let i=1;i<way.length;i++)length+=dist(way[i],way[i-1])
  const x=hall?r.x:r.px,y=hall?r.y:r.py,place=!r.subzone&&r.localGoal,q=hall||place?null:mission(r),end=hall?hallGoal():place||q?.point||goal(r),stop=hall?null:hush(r,q)
  const near=length<(hall?25:CLOSE)   // the hall is one room, so there it always shows the way
  if(near){
   const there=Math.hypot(end.x-x,end.y-y)<CLOSE*1.5||stop&&Math.hypot(stop.p.x-x,stop.p.y-y)<stop.d+CLOSE
   say(r,there?TEXT.near:TEXT.still)
  }
  r.wind={t:r.time,hall,near,scale,line:near?circle(x,y,62*scale):smooth(way,BEHIND*scale)}
 }
 // Called while drawing. ox and oy turn world positions into canvas positions; the edges are what the screen shows.
 function draw(g,r,ox,oy,x0,x1,y0,y1){
  const w=r.wind
  if(!w||w.hall!==!!r.hall)return
  const t=r.time-w.t,line=w.line,k=w.scale,behind=BEHIND*k,span=(BEHIND+AHEAD)*k
  if(t<0||t>SECONDS+span/(GUST*k)){r.wind=null;return}
  const hx=w.hall?r.x:r.px,hy=w.hall?r.y:r.py,total=(line.length-1)*STEP
  // The gust keeps up with Wukong along the way.
  let at=behind
  if(!w.near){let best=1e9;for(let i=0;i<line.length;i++){const d=Math.hypot(line[i].x-hx,line[i].y-hy);if(d<best){best=d;at=i*STEP}}}
  const from=w.near?0:at-behind,front=t*GUST*k,tail=(t-SECONDS)*GUST*k
  const snow=!w.hall&&(r.land.biomeOf?.(hx,hy)?.snow||0)>=.35
  const spot=(s,off)=>{
   const f=Math.max(0,Math.min(line.length-1.001,s/STEP)),i=Math.floor(f),a=line[i],b=line[i+1]||a,u=f-i,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
   return [a.x+dx*u-dy/d*off+ox,a.y+dy*u+dx/d*off+oy,Math.atan2(dy,dx)]
  }
  const seen=(x,y)=>x>x0-20&&x<x1+20&&y>y0-20&&y<y1+20
  // 0 to 1: in the gust, not yet passed by it, and easing off at both ends of the way.
  const strength=s=>{const d=s-from;return s<0||s>total?0:clamp((front-d)/(90*k))*clamp((d-tail)/(90*k))*clamp(d/(70*k))*clamp((span-d)/(150*k))*clamp((total-s)/(60*k))}
  g.save();g.lineCap='round';g.strokeStyle=snow?'#6f9fcb':'#ffffff'
  for(let i=0;i<WISPS;i++){
   const v=SPEED*k*(1.25+spread(i+3)*.4),s=from+mod(spread(i+1)*span+v*t,span),off=(spread(i*5+2)*2-1)*WIDTH*k*.8,len=(120+spread(i+7)*70)*k
   // Three strokes, each stronger than the last, so the streak thins out behind.
   for(let part=0;part<3;part++){
    const a=strength(s-len*(1-(part+.5)/3))*(.16+part*.15)
    if(a<.03)continue
    g.globalAlpha=a;g.lineWidth=(1+part*.7)*Math.max(.7,k);g.beginPath()
    for(let j=0;j<=4;j++){const q=Math.max(0,s-len*(1-(part+j/4)/3)),[x,y]=spot(q,off+Math.sin(q/(70*k)+i)*9*k);j?g.lineTo(x,y):g.moveTo(x,y)}
    g.stroke()
   }
  }
  const pics=pictures(snow)
  for(let i=0;i<PETALS;i++){
   const v=SPEED*k*(.8+spread(i*3+1)*.5),s=from+mod(spread(i)*span+v*t,span),a=strength(s)
   if(a<.03)continue
   const [x,y,turn]=spot(s,((spread(i*7+4)*2-1)*WIDTH+Math.sin(t*2.6+i*1.7)*13)*k)
   if(!seen(x,y))continue
   const size=(snow?.3+spread(i*11)*.24:.32+spread(i*11)*.26)*Math.max(.7,k)
   g.save();g.globalAlpha=a*.95;g.translate(x,y);g.rotate(turn+Math.sin(t*3+i)*.9);g.scale(size,size*(snow?1:.45+.55*Math.abs(Math.cos(t*4+i))))
   g.drawImage(pics[i%pics.length],-20,-20);g.restore()
  }
  g.restore()
 }
 return {LABEL,blow,draw,scout,get used(){return used}}
})()
window.GuidingWind=GuidingWind
