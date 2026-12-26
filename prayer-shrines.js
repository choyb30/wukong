// The three prayer shrines of Map 1 (Flower-Fruit Hill, Water Curtain, Crescent Moon): +10% power and travel.
// Display, yard and collision only. Lighting one and travelling are in app.js (`land.shrines`, ids 10 to 12): that spot is
// the middle of the yard, the building stands beside it, off the road, and faces the viewer.
// Picture: tools/cut-prayer-shrine.py (the cells must match).
const PrayerShrines=(()=>{
 // ---- PRAYER SHRINE TUNING ----
 const HEIGHT=98                                  // of the building, in map steps (small Wukong is about 60)
 const AT=[[126,-14],[-140,-34],[0,-62]]          // where each building stands, from the spot that lights it
 const YARD=[[80,20,142,70],[-62,4,160,68],[0,-20,128,72]]   // its worn earth: middle, half width, half height
 const LAMP=84                                    // a lantern this far to each side of the door
 const FADE=.45                                   // how solid it stays while it hides Wukong
 // -----------------------------
 const CELL=[344,272],art=SeaMemory.image()
 const width=HEIGHT*CELL[0]/CELL[1]
 let seen=[1,1,1]
 const list=w=>w?.prayers||[]
 const place=(t,i)=>({x:t.x+AT[i][0],y:t.y+AT[i][1]})
 function setup(w,shrines){w.prayers=shrines.map((t,i)=>({...place(t,i),id:t.id,snow:i===2}))}
 const lamps=i=>[-LAMP,LAMP].map(x=>[AT[i][0]+x,AT[i][1]+7])
 const yards=w=>list(w).map((o,i)=>({x:o.x-AT[i][0]+YARD[i][0],y:o.y-AT[i][1]+YARD[i][1],rx:YARD[i][2],ry:YARD[i][3]}))
 const solid=(w,x,y)=>list(w).some(o=>Math.abs(x-o.x)<width*.4+9&&y>o.y-HEIGHT*.36&&y<o.y+5)
 function draw(g,r,cy,front){
  const w=r.land?.wild;if(!w||r.subzone||r.hall)return
  list(w).forEach((o,i)=>{
   if(front!==undefined&&(o.y>r.py)!==front)return
   const x=o.x-r.px+200,y=o.y-r.py+cy
   if(x<-460||x>860||y<-80||y>1400)return
   if(!art.src)art.src='art/prayer-shrine.webp'
   if(!art.naturalWidth)return
   const hides=front&&Math.abs(x-200)<width*.5&&y-cy<HEIGHT*.95
   seen[i]+=((hides?FADE:1)-seen[i])*.16
   g.save()
   g.fillStyle='rgba(36,22,10,.16)';g.beginPath();g.ellipse(x+7,y-11,width*.48,13,0,0,7);g.fill()
   g.fillStyle='rgba(36,22,10,.28)';g.beginPath();g.ellipse(x+2,y-6,width*.4,8,0,0,7);g.fill()
   g.globalAlpha=seen[i]>.99?1:seen[i]
   g.drawImage(art,((o.snow?2:0)+(r.collected.includes(o.id)?1:0))*CELL[0],0,CELL[0],CELL[1],x-width/2,y-HEIGHT+2,width,HEIGHT)
   g.restore()
  })
 }
 return {setup,lamps,yards,solid,draw,at:(t,i)=>place(t,i)}
})()
window.PrayerShrines=PrayerShrines
