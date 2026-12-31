// The Frost Wolf King on the East Sea floor (dragon_palace.html). He follows Wukong once he has been beaten in the ice
// cave (db.wolf), inside a bubble of air from Wukong's water spell, and waits outside the palace doors.
// How he behaves on land is in wolf-cave.js. This page never writes to the save.
function SeaWolf(g,player){
 // ===== SEA WOLF TUNING =====
 const FOLLOW=[185,105,58],TALL=92,CELL=[310,304],HALF=.5      // how far behind per trust step, his height, one cell of his sheet, kept at half size
 // Which cells are kept: walk, run, towards you, away, then sitting.
 const ROWS={collar:[[0,0],[1,0],[9,0],[10,0],[11,2]],free:[[0,0],[1,0],[0,0],[0,0],[2,1]]}
 // ===========================
 let wolf=null,sheet=null
 try{wolf=JSON.parse(localStorage.getItem('wukong1')||'null')?.wolf}catch{}
 if(!wolf?.won)return {step(){},draw(){},release(){},get at(){return null}}
 const step=Math.min(3,Math.max(1,wolf.step|0)),free=step===3,w=CELL[0]*HALF,h=CELL[1]*HALF
 const p={x:player.x-150,y:player.y+12,face:1,walk:0,still:2,path:[],dir:0,fast:false}
 const art=SeaMemory.image()
 art.onload=()=>{
  // The whole sheet is big. Keep the few poses used here and let the rest go.
  const c=SeaMemory.canvas();c.width=w*4;c.height=h*5;const q=c.getContext('2d');q.imageSmoothingQuality='high'
  ROWS[free?'free':'collar'].forEach(([row,col],i)=>{const n=i===4?1:4;q.drawImage(art,col*CELL[0],row*CELL[1],CELL[0]*n,CELL[1],0,i*h,w*n,h)})
  sheet=c;art.onload=null;art.removeAttribute('src')
 }
 art.src=free?'art/wolf-free.webp':'art/wolf-king.webp'
 function move(dt){
  const d=Math.hypot(player.x-p.x,player.y-p.y),gap=FOLLOW[step-1],P=p.path,tail=P.at(-1)
  if(!tail||Math.hypot(tail.x-player.x,tail.y-player.y)>14)P.push({x:player.x,y:player.y});if(P.length>90)P.shift()
  if(d>1500){p.x=player.x-player.face*260;p.y=player.y+15;p.path=[];return}
  if(d<gap){p.still+=dt;p.moving=false;if(p.still>1&&Math.abs(player.x-p.x)>12)p.face=player.x<p.x?-1:1;return}
  p.still=0;p.moving=true
  while(P.length>1&&Math.hypot(P[0].x-p.x,P[0].y-p.y)<20)P.shift()
  const t=P[0],m=Math.hypot(t.x-p.x,t.y-p.y)||1,v=Math.min(1100,Math.max(90,(d-gap)*2.4+90)),s=Math.min(m,v*dt)
  p.x+=(t.x-p.x)/m*s;p.y+=(t.y-p.y)/m*s;p.fast=v>210;p.walk+=dt*Math.min(v,320)/26;p.dir=(t.y-p.y)/m;if(Math.abs(t.x-p.x)>3)p.face=t.x<p.x?-1:1
 }
 function draw(t){
  if(!sheet)return
  const row=!p.moving?p.still>1.2?4:0:p.fast?1:p.dir>.8?2:p.dir<-.8?3:0,col=row===4||!p.moving?0:Math.floor(p.walk)%4
  const k=TALL/229/HALF,y=p.y+6
  g.save();g.fillStyle='#02202f55';g.beginPath();g.ellipse(p.x,y,38,8,0,0,7);g.fill()
  g.translate(p.x,y);g.save();g.scale(p.face*k,k);g.drawImage(sheet,col*w,row*h,w,h,-155*HALF,-276*HALF,w,h);g.restore()
  // The air he breathes: a thin bubble, brighter along the top, and a few small ones that get away.
  const R=62+Math.sin(t*1.6)*1.5,l=g.createRadialGradient(0,-40,R*.62,0,-40,R)
  l.addColorStop(0,'#c8fbff00');l.addColorStop(.86,'#bff7ff1c');l.addColorStop(1,'#e8ffff66');g.fillStyle=l;g.beginPath();g.ellipse(0,-40,R,R*.86,0,0,7);g.fill()
  g.strokeStyle='#f4ffffb0';g.lineWidth=2;g.lineCap='round';g.beginPath();g.ellipse(0,-40,R*.9,R*.76,0,3.75,4.6);g.stroke()
  g.fillStyle='#e8ffff90';for(let i=0;i<4;i++){const u=(t*.32+i*.27)%1;g.globalAlpha=1-u;g.beginPath();g.arc(p.face*40+Math.sin(t*3+i*2)*5,-70-u*62,1.6+i%2,0,7);g.fill()}
  g.restore()
 }
 return {step:move,draw,release(){sheet=null},at:p}
}
