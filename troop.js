// The small monkeys of the troop: the lost children, scouts and the orchard keeper.
// Art: art/troop.webp, cut by tools/cut-troop.py from Hayden's Flow. Until it has loaded only their shadow shows.
const Troop=(()=>{
 // TROOP TUNING
 const HEIGHT={brown:40,pale:40,scout:48,keeper:54}     // height on screen, feet to hair (little Wukong is 52)
 const STEP=2                                          // how long each step is held: bigger is slower
 const ROW={brown:0,pale:1,scout:2,keeper:3},CELL=192,STAND=176,FEET=186,MIDDLE=.58   // the same numbers as in cut-troop.py
 const SPECIAL=3,WALK=[1,0,2,0]                        // special pose: children sit scared, the scout is hurt, the keeper waves
 const art=SeaMemory.image()
 // Feet at (x, y). face 1 looks right. walk is any number that grows while they walk; 0 stands still.
 function draw(c,who,x,y,{face=1,walk=0,special=false,time=0}={}){
  if(!art.src)art.src='art/troop.webp'
  c.save();c.translate(x,y)
  c.fillStyle='#00000040';c.beginPath();c.ellipse(0,0,13,4,0,0,7);c.fill()
  if(art.naturalWidth){
   const k=HEIGHT[who]/STAND,step=Math.floor(walk/STEP)%4,col=special?SPECIAL:walk?WALK[step]:0
   c.scale(face<0?-1:1,walk?1:1+Math.sin(time*2+ROW[who])*.012);c.imageSmoothingQuality='high'
   c.drawImage(art,col*CELL,ROW[who]*CELL,CELL,CELL,-CELL*MIDDLE*k,-FEET*k-(walk&&step%2?1.5:0),CELL*k,CELL*k)
  }
  c.restore()
 }
 return {draw,HEIGHT}
})()
window.Troop=Troop
