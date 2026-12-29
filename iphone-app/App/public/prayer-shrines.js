// The three prayer shrines of Map 1 (Flower-Fruit Hill, Water Curtain, Crescent Moon): +10% power and travel.
// Display, yard and collision only. Lighting one and travelling are in app.js (`land.shrines`, ids 10 to 12): that spot is
// the middle of the yard, the building stands beside it, off the road, and faces the viewer.
// Also the small bell shrine near camp 3 (Three echoes, id 125 in trailStops): `w.bells` is where it stands.
// Pictures: tools/cut-prayer-shrine.py (the cells must match).
const PrayerShrines=(()=>{
 // ---- PRAYER SHRINE TUNING ----
 const HEIGHT=98                                  // of the building, in map steps (small Wukong is about 60)
 const AT=[[126,-14],[-140,-34],[0,-62]]          // where each building stands, from the spot that lights it
 const YARD=[[80,20,142,70],[-62,4,160,68],[0,-20,128,72]]   // its worn earth: middle, half width, half height
 const LAMP=84                                    // a lantern this far to each side of the door
 const FADE=.45                                   // how solid it stays while it hides Wukong
 const BELLS=84,BELL_LAMP=86                      // the bell shrine: height, its lanterns
 const BELL_YARD=[0,16,112,52]                    // its worn earth
 // -----------------------------
 const CELL=[344,272],art=SeaMemory.image(),bellArt=SeaMemory.image()
 const wide=h=>h*CELL[0]/CELL[1]
 let seen=[1,1,1,1]
 const list=w=>w?.prayers||[]
 const place=(t,i)=>({x:t.x+AT[i][0],y:t.y+AT[i][1]})
 function setup(w,shrines){w.prayers=shrines.map((t,i)=>({...place(t,i),id:t.id,snow:i===2,tall:HEIGHT}));if(w.bells)w.prayers.push({...w.bells,id:125,bells:true,tall:BELLS})}
 const lamps=i=>[-LAMP,LAMP].map(x=>[AT[i][0]+x,AT[i][1]+7])
 const bellLamps=o=>[-1,1].map(s=>({x:o.x+s*BELL_LAMP,y:o.y+7}))
 const yards=w=>list(w).map((o,i)=>o.bells?{x:o.x+BELL_YARD[0],y:o.y+BELL_YARD[1],rx:BELL_YARD[2],ry:BELL_YARD[3]}:({x:o.x-AT[i][0]+YARD[i][0],y:o.y-AT[i][1]+YARD[i][1],rx:YARD[i][2],ry:YARD[i][3]}))
 // Runs once every other road lies where it stays.
 function path(w){
  const o=w.bells;if(!o)return
  const a={x:o.x,y:o.y+30},b=[w.mainLine||[],...w.spurs.map(s=>s.pts)].flat().reduce((m,p)=>Math.hypot(p.x-o.x,p.y-o.y)<Math.hypot(m.x-o.x,m.y-o.y)?p:m)
  const m={x:a.x+(b.x-a.x)*.18,y:a.y+(b.y-a.y)*.75},pts=[],line=new Path2D()
  for(let k=0;k<=24;k++){const t=k/24,u=1-t;pts.push({x:u*u*a.x+2*u*t*m.x+t*t*b.x,y:u*u*a.y+2*u*t*m.y+t*t*b.y})}
  pts.forEach((p,i)=>line[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to:'bells',pts,path:line})
 }
 const solid=(w,x,y)=>list(w).some(o=>Math.abs(x-o.x)<wide(o.tall)*.4+9&&y>o.y-o.tall*.36&&y<o.y+5)
 function draw(g,r,cy,front){
  const w=r.land?.wild;if(!w||r.subzone||r.hall)return
  list(w).forEach((o,i)=>{
   if(front!==undefined&&(o.y>r.py)!==front)return
   const x=o.x-r.px+200,y=o.y-r.py+cy
   if(x<-460||x>860||y<-80||y>1400)return
   const pic=o.bells?bellArt:art,high=o.tall,width=wide(high)
   if(!pic.src)pic.src=o.bells?'art/bell-shrine.webp':'art/prayer-shrine.webp'
   if(!pic.naturalWidth)return
   const hides=front&&Math.abs(x-200)<width*.5&&y-cy<high*.95
   seen[i]+=((hides?FADE:1)-seen[i])*.16
   g.save()
   g.fillStyle='rgba(36,22,10,.16)';g.beginPath();g.ellipse(x+7,y-11,width*.48,13,0,0,7);g.fill()
   g.fillStyle='rgba(36,22,10,.28)';g.beginPath();g.ellipse(x+2,y-6,width*.4,8,0,0,7);g.fill()
   g.globalAlpha=seen[i]>.99?1:seen[i]
   g.drawImage(pic,((o.snow?2:0)+(r.collected.includes(o.id)?1:0))*CELL[0],0,CELL[0],CELL[1],x-width/2,y-high+2,width,high)
   g.restore()
  })
 }
 return {setup,path,lamps,bellLamps,yards,solid,draw,at:(t,i)=>place(t,i)}
})()
window.PrayerShrines=PrayerShrines
