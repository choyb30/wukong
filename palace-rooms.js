"use strict"
// D5 rooms share the East Sea canvas, input and character strip. No story mutations.
function PalaceRooms({tide,depth,ctx:g,canvas,image,drawPlayer,sprite,shadow,shine,stop,sheet,exit}){
 const names=['Grand Courtyard','Imperial Throne Hall','Royal Armory Vault','Tide-Scroll Library','Coral Banquet Hall','Abyssal Royal Ramparts']
 const doors=[
  {x:200,y:274,to:1,title:'Throne Hall'},
  {x:105,y:562,to:2,title:'Armory'},
  {x:105,y:378,to:3,title:'Library'},
  {x:295,y:378,to:4,title:'Banquet Hall'},
  {x:295,y:562,to:5,title:'Ramparts'}
 ]
 const exhibits=[
  null,
  {x:200,y:322,title:'Speak to Ao Guang',text:'“The staff in my northern treasury once held back the floods. Even now, the currents bend around it.”'},
  {x:200,y:311,title:'Lift the trident',text:'The bronze shaft rises with both hands. Its three jade blades hum in the current.'},
  {x:200,y:319,title:'Sound the pearl chimes',text:'Three pearls answer the turning of the bronze sky. Their notes echo the seal at Water Curtain Falls.'},
  {x:200,y:279,title:'Taste coral tea',text:'The tea tastes of salt at first, then of the peaches above the falls.'},
  {x:200,y:305,title:'Inspect the cannons',text:'Carved dragon mouths point over the slate cliffs toward the orange glow of the vent trench.'}
 ]
 const back={x:200,y:663,to:-1,title:'East Sea'}
 const p={x:200,y:490,face:1,dy:-1,walk:0}
 let room=-1,backdrop=null,busy=false,disposed=false,dest=null,start=0,flash=0
 let camera={left:0,top:0,k:1,w:400,h:800}
 const sq=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const nodes=()=>room===0?[...doors,back]:[exhibits[room],back]
 function cancel(){dest=null}
 // Stream the selected room at full resolution. Keep the previous room only
 // until its replacement has decoded, so failed loads leave the exit usable.
 async function go(id){
  if(busy||disposed)return
  stop();cancel();flash=0
  if(id<0){
   backdrop?.removeAttribute('src');backdrop=null;room=-1;exit();return
  }
  busy=true
  const curtain=document.getElementById('veil')
  curtain.textContent='D5 · '+names[id].toUpperCase();curtain.hidden=false
  try{
   const next=await image('art/inside-'+id+'.webp')
   if(disposed)return
   backdrop?.removeAttribute('src');backdrop=next;room=id
   back.to=id?0:-1;back.title=id?'Courtyard':'East Sea'
   Object.assign(p,{x:200,y:id?503:497,walk:0,dy:-1})
   start=performance.now()
  }catch{
   if(!disposed)info('Room unavailable','The artwork could not load. You can explore here, go back or try again.')
  }finally{busy=false;if(!disposed)curtain.hidden=true}
 }
 function open(){return go(0)}
 function release(){disposed=true;backdrop=null}
 function info(title,text){
  stop();cancel()
  sheet.querySelector('h2').textContent=title;sheet.querySelector('p').textContent=text
  document.getElementById('routes').replaceChildren()
  sheet.showModal()
 }
 function menu(map){
  info(map?'Crystal Palace':'Journey paused',map?'Choose a room or return to the sea.':'Tap a golden marker or walk up to it. The south steps lead back.')
  if(!map)return
  for(const id of [0,1,2,3,4,5,-1]){
   const btn=document.createElement('button')
   btn.textContent=id<0?'Leave for East Sea':names[id]
   if(id===room){
    const here=document.createElement('small');here.textContent='Here';btn.append(here)
   }
   btn.onclick=()=>{sheet.close();if(id!==room)go(id)}
   document.getElementById('routes').append(btn)
  }
 }
 function current(){
  return nodes().find(n=>sq(p,n)<=49)
 }
 function prompt(){
  const n=current()
  if(!n)return ''
  return n.to==null?n.title:n.to<0?'Leave Palace':n.to===0?'Return to Courtyard':'Enter '+n.title
 }
 function act(){
  const n=current()
  if(!n)return
  if(n.to!=null)return go(n.to)
  flash=performance.now()
  info(room===1?'Ao Guang':names[room],n.text)
 }
 // A marker tap follows a short route to the trigger. Open floor accepts
 // the usual drag and arrow-key controls; entrance stairs have narrower bounds.
 function tap(e){
  if(sheet.open)return false
  const rect=canvas.getBoundingClientRect(),{w,h,k,left,top}=camera
  const x=((e.clientX-rect.left)*w/rect.width-left)/k
  const y=((e.clientY-rect.top)*h/rect.height-top)/k
  dest=nodes().find(n=>Math.abs(n.x-x)<Math.max(36,n.title.length*3.7)&&y>n.y-42&&y<n.y+20)
  if(dest){stop();e.preventDefault();return true}
  return false
 }
 function step(dt,dx,dy,drag){
  if(dest){dx=dest.x-p.x;dy=dest.y-p.y}
  const length=Math.hypot(dx,dy),stride=dt*190
  if(dest&&length<=stride+1){
   p.x=dest.x;p.y=dest.y;p.walk=0;cancel();act();return
  }
  if(length<=(drag?5:0)){p.walk=0;return}
  p.dy=dy/length
  if(dx)p.face=Math.sign(dx)
  p.walk+=dt*9
  const upper=[245,310,292,296,260,286][room]
  const nextY=clamp(p.y+stride*p.dy,upper,710)
  const side=[79,76,96,99,106,90][room]
  const margin=y=>Math.max(side,143-clamp((y-300)*1.35,0,80),y>677?122:0)
  const nextX=p.x+stride*dx/length
  if(dest||(nextX>=margin(nextY)&&nextX<=400-margin(nextY)))p.y=nextY
  p.x=clamp(nextX,margin(p.y),400-margin(p.y))
 }
 function marker(n,t){
  const active=sq(p,n)<49,alpha=.58+.16*Math.sin(t*2+n.x)
  g.save();g.translate(n.x,n.y)
  g.globalAlpha=active?1:alpha;g.drawImage(shine,-36,-21,72,42)
  g.strokeStyle='#ffefaf';g.lineWidth=1.4
  g.beginPath();g.ellipse(0,0,19,7,0,0,Math.PI*2);g.stroke()
  g.globalAlpha=1
  if(!active){
   const y=-24+Math.sin(t*1.65)*1.8
   g.font='600 11.5px system-ui';g.textAlign='center'
   const w=g.measureText(n.title).width+21
   g.fillStyle='#06242ce8';g.strokeStyle='#e6c57d';g.lineWidth=.9
   g.beginPath();g.roundRect(-w/2,y-12,w,22,9);g.fill();g.stroke()
   g.fillStyle='#fff2c9';g.fillText(n.title,0,y+3)
   g.beginPath();g.moveTo(-4,y+10);g.lineTo(0,y+15);g.lineTo(4,y+10);g.fill()
  }
  g.restore()
 }
 function paint(t,w,h,economy){
  const k=Math.max(h/800,Math.min(w/400,h/363))
  const left=(w-400*k)/2,top=clamp(h*.58-p.y*k,h-800*k,0)
  camera={left,top,k,w,h}
  g.save()
  if(left>0){
   // A darkened continuation beyond the wall edges for short landscape displays.
   g.drawImage(backdrop,0,h/2-w,w,w*2)
   g.fillStyle='#031d2ae0';g.fillRect(0,0,w,h)
   for(const i of [-1,1]){
    const x=w/2+i*(w/2-left*.52)
    g.drawImage(shine,x-95,h*.45-95,190,190)
    sprite({name:'light',x,y:h*.58,w:Math.min(72,left*.52)},t)
   }
  }
  g.translate(left,top);g.scale(k,k)
  g.drawImage(backdrop,0,0,400,800)
  tide.interior(room,t,economy)
  // Small motes rise in front of the architecture, behind the player.
  for(let i=0;i<28;i++){
   const y=800-((i*97+12*t)%800),x=17+(i*131)%362+7*Math.sin(t+i)
   g.fillStyle=i%2?'#fff4c5ba':'#cffbffb0'
   g.beginPath();g.arc(x,y,.6+i%3*.36,0,Math.PI*2);g.fill()
  }
  if(room===1)sprite({name:'king',x:200,y:252,w:81},t)
  if(flash){
   const elapsed=performance.now()-flash
   if(elapsed>1700)flash=0
   else{
    g.globalAlpha=Math.sin(elapsed/1700*Math.PI)*.85
    g.drawImage(shine,100,150,200,170);g.globalAlpha=1
   }
  }
  depth.roomEdge(room,p,t,sprite,false)
  g.drawImage(shadow,p.x-22,p.y-7,44,16)
  drawPlayer(t,p)
  depth.roomEdge(room,p,t,sprite,true)
  for(const n of nodes())marker(n,t)
  g.restore()
  const fade=1-(performance.now()-start)/280
  if(fade>0){g.save();g.globalAlpha=fade;g.fillStyle='#062b34';g.fillRect(0,0,w,h);g.restore()}
 }
 return {open,release,menu,cancel,tap,step,paint,prompt,act,get busy(){return busy},get inside(){return room>=0},get name(){return names[room]||null}}
}
