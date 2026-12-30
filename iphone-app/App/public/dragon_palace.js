// Level 1 side map. A separate document keeps the mountain's decoded art out of WebKit.
;(async()=>{
 'use strict'
 const $=id=>document.getElementById(id)
 const key='wukong.eastSea.trip',trip=JSON.parse(sessionStorage.getItem(key)||'null')
 if(trip?.returnMap!=='flower_fruit_falls'){location.replace('./#game');return}
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false})
 const side=Math.sqrt(2e6)*12,tau=2*Math.PI
 const sites=[
  ['Descent Whirlpool',.50,.90],['Coral Garrison',.52,.68],
  ['Pearl-Shell Pavilion',.14,.52],['Abyssal Vent Trench',.86,.54],
  ['Crystal Palace of Ao Guang',.50,.42],['Sea-Calming Treasury',.50,.14]
 ].map(([name,x,y],id)=>({id,name,x:x*side,y:y*side}))
 const [d1,d2,d3,d4,d5,d6]=sites
 const player={x:d1.x,y:d1.y,face:1,walk:0}
 const distance=p=>Math.hypot(player.x-p.x,player.y-p.y)
 const keys=new Set(),sheet=$('sheet')
 let width,height,drag=null,target=null,closing=false,last=0,raf
 const resize=new ResizeObserver(()=>{
  if(closing)return
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio||1)
  if(!w||!h)return
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  width=Math.max(400,490*w/h);height=width*h/w
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
 })
 resize.observe(canvas)
 let depth,bed,props,cast,hero,shadow,shine,vortex,stone,stairs,roadShade,rooms,tide
 function release(){
  closing=true;cancelAnimationFrame(raf);resize.disconnect()
  tide?.release();window.DragonPalace?.wolf.release();SeaMemory.release()
  rooms?.release();rooms=null;tide=null
  depth=bed=props=cast=hero=shadow=shine=vortex=stone=stairs=roadShade=null
  canvas.width=canvas.height=0
 }
 function leave(today=false){
  if(closing)return
  $('veil').textContent='FLOWER-FRUIT MOUNTAIN';$('veil').hidden=false
  release()
  if(today){sessionStorage.removeItem(key);sessionStorage.removeItem(key+'.frames')}
  location.replace(today?'./#today':'./?nosplash#surface')
 }
 $('todayLink').onclick=e=>{e.preventDefault();leave(true)}
 function entrance(){return Math.abs(player.x-d5.x)<97&&player.y>=d5.y-145&&player.y<=d5.y+82}
 function interact(){
  if(closing||sheet.open||!rooms||rooms.busy)return
  if(rooms.inside)return rooms.act()
  if(distance(d1)<=115)return leave()
  if(entrance()){
   target=null;stop()
   rooms.open()
  }
 }
 $('attack').onclick=interact
 // Reload from the anchor if this document is restored from the back-forward cache.
 addEventListener('pagehide',()=>{if(!closing)release()})
 addEventListener('pageshow',e=>{if(e.persisted&&closing)location.reload()})
 async function image(src){
  if(!src)throw Error('Missing crossing data')
  const img=SeaMemory.image();img.src=src;await img.decode();return img
 }
 try{
  ;[bed,props,cast,hero,stone,stairs]=await Promise.all(['art/sea-bed.webp','art/sea-depth.webp','art/sea-cast.webp',sessionStorage.getItem(key+'.frames'),'art/jade-causeway.webp','art/jade-steps.webp'].map(image))
  const [first,reef]=await Promise.all([image('art/seabed-d1.webp').catch(()=>null),image('art/sea-reef.webp').catch(()=>null)])
  if(!closing)tide=SeaFloor(ctx,first,sites,image,props,reef)
 }catch(err){console.error('Dragon Palace asset load failed:',err);leave();return}
 if(closing)return
 $('staff').firstChild.style.width=100*trip.hp/trip.max+'%'
 $('staff').lastChild.textContent=trip.hp+' / '+trip.max
 function radial(stops){
  const c=SeaMemory.canvas();c.width=c.height=192
  const p=c.getContext('2d'),g=p.createRadialGradient(96,96,0,96,96,96)
  for(const [k,v] of stops)g.addColorStop(k,v)
  p.fillStyle=g;p.fillRect(0,0,192,192);return c
 }
 shadow=radial([[0,'#052632bf'],[.5,'#00344388'],[1,'#00394800']])
 shine=radial([[0,'#fffccaeb'],[.23,'#fff1a581'],[1,'#ffe79400']])
 depth=SeaDepth(ctx,props,shine,player)
 vortex=radial([[0,'#ebfffc'],[.10,'#91f9e7'],[.23,'#1dabb2'],[.48,'#066579'],[.7,'#098ca9c9'],[1,'#065b7700']])
 roadShade=SeaMemory.canvas();roadShade.width=256;roadShade.height=4
 const edge=roadShade.getContext('2d'),shade=edge.createLinearGradient(0,0,256,0)
 // 2.5D elevated curb drop-off shadow (deeper on right to match top-left sun) + subtle curb bevels
 for(const [u,col] of [
  [0,'rgba(2,18,26,0)'],[.10,'rgba(2,18,26,0.52)'],[.145,'rgba(1,14,22,0.72)'],
  [.155,'rgba(195,240,234,0.22)'],[.175,'rgba(2,18,26,0.08)'],
  [.825,'rgba(2,18,26,0.08)'],[.845,'rgba(195,240,234,0.18)'],
  [.855,'rgba(1,14,22,0.78)'],[.92,'rgba(2,18,26,0.56)'],[1,'rgba(2,18,26,0)']
 ])shade.addColorStop(u,col)
 edge.fillStyle=shade;edge.fillRect(0,0,256,4)
 // Both atlases keep transparent margins at the edges of the painted silhouettes.
 const atlas={
  gate:[0,0,415,407],reef:[420,0,402,408],wreck:[840,0,414,405],
  shell:[0,417,405,402],pearl:[491,417,225,405],hall:[816,409,438,414],
  camp:[0,842,418,410],vent:[420,831,412,412],staff:[927,825,232,429],
  turtle:[90,15,225,323,1],shrimp:[436,0,270,336,1],crab:[787,3,319,335,1],king:[1179,0,290,339,1],
  kelp:[75,345,255,306,1],coral:[423,350,296,298,1],clam:[791,353,310,296,1],seal:[1163,382,331,238,1],
  light:[110,661,198,338,1],chest:[402,688,324,295,1],star:[783,711,313,258,1],rocks:[1164,704,311,263,1]
 }
 const decor=[]
 function dress(site,items){
  for(const [name,x,y,w] of items)decor.push(depth.prepare({name,x:site.x+x,y:site.y+y,w}))
 }
 dress(d1,[['gate',0,-137,210],['kelp',-178,-78,100],['reef',-144,-50,94],['rocks',-174,-35,76],
  ['coral',168,-112,109],['kelp',184,-35,85],['pearl',-117,-122,36],['pearl',121,-122,36],
  ['star',-109,94,33],['kelp',-190,214,122],['coral',-137,246,121],['rocks',-137,261,73],
  ['wreck',110,240,157],['chest',61,255,54],['star',10,303,29],['reef',166,358,108]])
 dress(d2,[['gate',0,-123,202],['camp',-158,-9,168],['shrimp',-100,43,54],['crab',118,42,85],
  ['camp',170,-34,140],['chest',190,85,55],['coral',-153,194,123],['kelp',144,207,116]])
 dress(d3,[['gate',0,-115,202],['shell',-110,12,111],['clam',114,15,100],['turtle',73,68,53],
  ['shell',-115,158,97],['clam',130,156,92],['reef',160,-125,100],['coral',-171,-114,100]])
 dress(d4,[['vent',-122,19,181],['fumarole',136,-65,129],['rocks',166,63,107],['fumarole',129,220,175],
  ['chest',-96,151,73],['rocks',-133,207,134],['light',-62,-105,44]])
 dress(d5,[['hall',0,-54,282],['coral',-172,40,84],['reef',174,39,76],
  ['pearl',-95,133,56],['pearl',99,133,56],['gate',0,335,203]])
 dress(d6,[['staff',0,-53,141],['gate',0,350,202],['coral',-153,-57,93],['reef',161,-106,120],
  ...[-123,123].flatMap(x=>[['light',x,-5,50],['light',x,138,43],['rocks',x,216,86]])])
 const roads=[[d1,d2],[d2,d5],[d5,d6],[d2,d3],[d2,d4],[d3,d5],[d4,d5]]
 // Main causeways run due north in each gate throat. Shallow shears join
 // parallel sections in open water, keeping the paving continuous on bends.
 const paving=[]
 function pave(a,b,start,end,w=140){
  const length=a.y-b.y-start-end,n=Math.max(1,Math.round(length/(w*3)))
  const rise=length/n
  function center(k){
   if(n<4)return a.x
   const u=Math.max(0,Math.min(1,(k-1)/(n-3)))
   return a.x+(b.x-a.x)*u*u*(3-2*u)
  }
  for(let k=0;k<n;k++){
   const x=center(k),y=a.y-start-k*rise
   paving.push({x,y,w,rise,flip:k%2,slope:(x-center(k+1))/rise})
  }
 }
 pave(d1,d2,146,0)
 pave(d2,d5,0,0)
 pave(d5,d6,0,12)
 // The pavilion's north gate opens onto its own short shrine walk.
 pave(d3,{x:d3.x,y:d3.y-395},0,0)
 function causeway(l,b){
  for(const {x,y,w,rise,flip,slope} of paving){
   if(y<b||y-rise>b+height||x<l-w*1.5||x>l+width+w*1.5)continue
   ctx.save()
   ctx.transform(1,0,slope,1,x,y)
   if(flip){ctx.translate(0,-rise);ctx.scale(1,-1)}
   ctx.drawImage(roadShade,-w*.70,-rise-1,w*1.40,rise+2)
   ctx.drawImage(stone,-w/2,-rise-.75,w,rise+1.5)
   ctx.restore()
  }
  // The landing uses the same sculpted stair as the courtyard's south exit.
  if(distance(d1)<width+height){
   ctx.drawImage(shadow,d1.x-108,d1.y-128,216,59)
   ctx.drawImage(stairs,d1.x-90,d1.y-158,180,60)
  }
 }
 function sideRoad(a,b){
  const angle=Math.atan2(b.y-a.y,b.x-a.x),dx=player.x-a.x,dy=player.y-a.y
  const along=dx*Math.cos(angle)+dy*Math.sin(angle),across=dy*Math.cos(angle)-dx*Math.sin(angle)
  const length=Math.hypot(b.x-a.x,b.y-a.y),r=Math.hypot(width,height)/2+90
  if(Math.abs(across)>r||along< -r||along>length+r)return
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(angle)
  ctx.globalAlpha=.55
  for(let k=Math.max(3,Math.floor((along-r)/57));k*57<Math.min(length-112,along+r);k++){
   const scale=42+5*Math.sin(k*17)
   ctx.drawImage(cast,1163,382,331,238,k*57,10*Math.sin(k*1.6)-16,scale,scale*.78)
  }
  ctx.restore()
 }
 // Reuse each strand and the full bubble ring. Only their rotation changes.
 const strands=Array.from({length:29},(_,k)=>{
  const path=new Path2D(),edge=91+39*Math.sin(k*13.2)
  for(let i=0;i<=32;i++){
   const r=edge*(.14+i/38),a=k*2.4+4.5*i/32
   path.lineTo(Math.cos(a)*r,Math.sin(a)*r)
  }
  return path
 })
 const foam=new Path2D()
 for(let k=1;k<=48;k++){
  const a=k*12.1,r=60+64*Math.cos(k*31.1),x=Math.cos(a)*r,y=Math.sin(a)*r,s=1+k%3*.55
  foam.moveTo(x+s,y);foam.arc(x,y,s,0,tau)
 }
 function spiral(t){
  ctx.save();ctx.translate(d1.x,d1.y+12);ctx.scale(1,.66)
  ctx.drawImage(vortex,-157,-157,314,314)
  ctx.lineCap='round'
  ctx.save();ctx.rotate(-t*.45)
  for(let k=0;k<strands.length;k++){
   if(k)ctx.rotate(-t*.015)
   ctx.strokeStyle='#60f7eb27';ctx.lineWidth=6+k%6;ctx.stroke(strands[k])
   ctx.strokeStyle=k%4?'#b8fff558':'#f0ffffb5';ctx.lineWidth=k%4?1:2.1;ctx.stroke(strands[k])
  }
  ctx.restore()
  ctx.rotate(-t*.61);ctx.fillStyle='#dafff9cc';ctx.fill(foam)
  ctx.restore()
 }
 function sprite({name,x,y,w},t){
  if(name==='fumarole')return tide.fumarole(x,y,w)
  const [u,v,sw,sh,second]=atlas[name],h=w*sh/sw
  const alpha=ctx.globalAlpha
  depth.projection(name,x,y,w)
  ctx.drawImage(shadow,x-w*.62,y-w*.22,w*1.24,w*.34)
  if(name==='staff')depth.ring(x,y,w,h,t,false)
  if(name==='kelp'){
   ctx.save();const near=Math.max(0,1-Math.hypot(player.x-x,player.y-y)/106)
   ctx.transform(1,0,.078*Math.sin(t*1.45+x)+near*.22*Math.sign(player.x-x),1,x,y)
   ctx.drawImage(cast,u,v,sw,sh,-w/2,-h,w,h);ctx.restore()
   if(near)tide.plant(x,y,h,near)
  }else ctx.drawImage(second?cast:props,u,v,sw,sh,x-w/2,y-h,w,h)
  if(name==='staff')depth.ring(x,y,w,h,t,true)
  if(name==='coral')depth.coral(x,y,w,h,t)
  if(name==='shell'||name==='clam'){
   const radius=w*(.4+.08*Math.sin(t*1.65+x))
   ctx.globalAlpha=alpha*.52
   ctx.drawImage(shine,x-radius/2,y-h*.41-radius/2,radius,radius)
   ctx.globalAlpha=alpha
  }
  if(name==='light'||name==='pearl'||name==='vent'){
   const s=w*(1.3+.16*Math.sin(t*3+x))
   ctx.drawImage(shine,x-s/2,y-h*(name==='pearl'?.84:.55)-s/2,s,s)
  }
 }
 function drawPlayer(t,actor=player){
  const bob=actor.stairBobY||0
  if(bob){
   const shifted={...actor,y:actor.y+bob}
   if(window.WukongForms?.drawSea(ctx,shifted,t,trip))return
  }else if(window.WukongForms?.drawSea(ctx,actor,t,trip))return
  const {x,y,walk,face,dy}=actor,sc=actor.scale||1
  ctx.save();ctx.translate(x,y+bob);ctx.scale(face*sc,sc)
  const j=walk? (Math.abs(dy)>.65?dy<0?8:12:4)+Math.floor(walk)%4:Math.floor(t*3)%4
  ctx.drawImage(hero,j%4*160,Math.floor(j/4)*180,160,180,-40,-54,80,90)
  ctx.restore()
 }
 function scene(t){
  const {x,y}=player,l=x-width/2,b=y-height*.54
  ctx.save();ctx.translate(-l,-b)
  const size=760
  for(let i=Math.floor(l/size);i*size<l+width;i++)for(let j=Math.floor(b/size);j*size<b+height;j++){
   ctx.save();ctx.translate((i+(i&1))*size,(j+(j&1))*size);ctx.scale(i&1?-1:1,j&1?-1:1)
   ctx.drawImage(bed,0,0,size+1,size+1);ctx.restore()
  }
  tide.reefBed(l,b,width,height)
  const dark=Math.max(0,1-distance(d4)/3200,1-distance(d6)/3700)
  ctx.globalAlpha=.26+dark*.55;ctx.fillStyle='#022946';ctx.fillRect(l,b,width,height);ctx.globalAlpha=1
  tide.floor(l,b,width,height)
  causeway(l,b)
  tide.court(l,b,width,height)
  for(let i=3;i<roads.length;i++)sideRoad(...roads[i])
  if(d1.x+158>l&&d1.x-158<l+width&&d1.y+118>b&&d1.y-94<b+height)spiral(t)
  for(const s of [d2,d3,d5])if(distance(s)<width+height)ctx.drawImage(cast,1163,382,331,238,s.x-113,s.y-74,226,157)
  const visible=decor.filter(p=>p.x+p.w>l&&p.x-p.w<l+width&&p.y>=b-40&&p.y<b+height+2*p.w)
  // Stable local clusters outside the hand-dressed landmark clearings.
  for(let i=Math.floor((l-160)/195);i*195<l+width+145;i++)for(let j=Math.floor((b-80)/222);j*222<b+height+200;j++){
   const n=Math.abs(Math.sin(i*33+j*23)*103049),px=i*195+n%140,py=j*222+n%170
   if(sites.some(s=>Math.abs(px-s.x)<285&&Math.abs(py-s.y)<355))continue
   if(paving.some(a=>py>=a.y-a.rise-60&&py<=a.y+60&&Math.abs(px-a.x-(py-a.y)*a.slope)<116))continue
   if(roads.some(([a,z])=>{
    const dx=z.x-a.x,dy=z.y-a.y,k=((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy)
    return k>0&&k<1&&Math.hypot(px-a.x-k*dx,py-a.y-k*dy)<115
   }))continue
   visible.push({name:['coral','rocks','kelp','star','reef','rocks','kelp'][Math.floor(n)%7],x:px,y:py,w:43+n%67})
  }
  // The back and its projected shadow sit behind Wukong. The front sorts by its sill.
  for(const p of visible)if(p.name==='gate')depth.gateBack(p)
  if(!economy)tide.light(t,l,b,width,height)
  tide.trail()
  if(wolf.at)visible.push(wolf.at)
  visible.push(player);visible.sort((a,z)=>(a.z??a.y)-(z.z??z.y))
  for(const p of visible){
   if(p===player){
    ctx.drawImage(shadow,p.x-24,p.y-1,48,19);drawPlayer(t)
    // Restore only the lips crossed by the hero, below nearer objects.
    for(const item of visible)if(item.z!=null&&item.z<item.y){
     const uv=atlas[item.name]
     depth.nearEdge(item,item.w*uv[3]/uv[2])
    }
   }
   else if(p===wolf.at)wolf.draw(t)
   else if(p.name==='gate')depth.gateFront(p,t)
   else{
    const dz=(p.z??p.y)-y
    if(dz>0&&dz<p.w*1.2&&Math.abs(p.x-x)<p.w*.54)
     ctx.globalAlpha=1-.57*Math.min(1,dz/28,(p.w*.54-Math.abs(p.x-x))/19)
    sprite(p,t);ctx.globalAlpha=1
   }
  }
  tide.water(t,l,b,width,height)
  ctx.restore()
  ctx.lineWidth=.85;ctx.strokeStyle='#ecffffaa'
  for(let k=0;k<38;k++){
   const a=(k*73.3+10*Math.sin(k+t*.6))%width,h=height-((t*(8+k%15)+k*97)%height)
   ctx.beginPath();ctx.arc(a,h,1+k%4*.68,0,tau);ctx.stroke()
  }
 }
 function stop(){drag=null;keys.clear();player.walk=0}
 rooms=PalaceRooms({tide,depth,ctx,canvas,image,drawPlayer,sprite,shadow,shine,stop,sheet,
  exit(){
   Object.assign(player,{x:d5.x,y:d5.y+12,walk:0,dy:1})
  }
 })
 canvas.onpointerdown=e=>{
  if(drag||rooms.busy)return
  if(rooms?.inside&&rooms.tap(e))return
  target=null;canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y
  const excess=Math.max(0,1-42/Math.hypot(drag.dx,drag.dy))
  drag.x+=drag.dx*excess;drag.y+=drag.dy*excess
 }
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null}
 addEventListener('keydown',e=>{
  if(sheet.open||rooms.busy)return
  if(e.key==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){interact();return}
  if(!e.key.startsWith('Arrow'))return
  rooms?.cancel()
  target=null;keys.add(e.key);e.preventDefault()
 })
 addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',stop)
 function step(dt){
  const dx=target?target.x-player.x:drag?drag.dx:+keys.has('ArrowRight')-keys.has('ArrowLeft')
  const dy=target?target.y-player.y:drag?drag.dy:+keys.has('ArrowDown')-keys.has('ArrowUp')
  if(rooms.inside)return rooms.step(dt,dx,dy,!!drag)
  const len=Math.hypot(dx,dy),amount=dt*(target?940:224)
  if(target&&len<=amount){player.x=target.x;player.y=target.y;target=null;player.walk=0}
  else if(len>(drag?5:0)){
   player.x=Math.max(0,Math.min(side,player.x+dx*amount/len))
   player.y=Math.max(0,Math.min(side,player.y+dy*amount/len))
   player.dy=dy/len;if(dx)player.face=Math.sign(dx)
   player.walk+=dt*9
   const onRiser=paving.some(a=>player.y<=a.y&&player.y>=a.y-a.rise&&Math.abs(player.x-a.x-(player.y-a.y)*a.slope)<a.w*.48&&(Math.abs((a.y-player.y)-a.rise/3)<16||Math.abs((a.y-player.y)-a.rise*2/3)<16))
   player.stairBobY=onRiser?-Math.abs(Math.sin(player.walk*1.4))*2.5:0
  }else{player.walk=0;player.stairBobY=0}
 }
 function menu(map){
  if(rooms?.busy)return
  stop()
  if(rooms?.inside)return rooms.menu(map)
  sheet.querySelector('h2').textContent=map?'East Sea · Dragon Palace':'Journey paused'
  sheet.querySelector('p').textContent=map?'Choose a current to follow. Drag to steer.':'Drag to swim. Follow the current to D1 on your map to return to Flower-Fruit Mountain.'
  $('routes').replaceChildren()
  if(map)for(const s of sites){
   const btn=document.createElement('button'),m=document.createElement('small')
   btn.textContent='D'+(1+s.id)+' · '+s.name
   m.textContent=Math.round(distance(s)/12)+' m';btn.append(m)
   btn.onclick=()=>{target=s;sheet.close()}
   $('routes').append(btn)
  }
  sheet.showModal()
 }
 $('mapBtn').onclick=()=>menu(true);$('quickPause').onclick=()=>menu(false)
 // Drop the secondary reflection and fish shadows after sustained slow frames.
 // The pass above the props stays active. Require steady recovery to avoid toggling.
 const wolf=SeaWolf(ctx,player)
 let slow=0,fast=0,economy=false
 function frame(t){
  if(closing)return
  const elapsed=t-last,dt=Math.max(0,Math.min(.05,elapsed/1000));last=t
  if(width&&!sheet.open&&!rooms.busy){
   if(elapsed>0&&elapsed<240){
    slow=elapsed>23?slow+1:Math.max(0,slow-1)
    fast=elapsed<19?fast+1:0
    if(slow>=10)economy=true
    if(fast>=120)economy=false
   }
   step(dt)
   if(!rooms.inside){tide.move(player,dt);wolf.step(dt)}   // he waits outside the palace doors
   if(rooms.inside)rooms.paint(t/1000,width,height,economy)
   else scene(t/1000)
   const nearest=target||sites.reduce((a,b)=>distance(a)<distance(b)?a:b)
   const label=rooms.inside?' · '+rooms.name:' · D'+(nearest.id+1)+' '+nearest.name+(distance(nearest)>120?' · '+Math.round(distance(nearest)/12)+' m':'')
   const span=$('location').lastChild
   if(span.textContent!==label)span.textContent=label
   const action=rooms.inside?rooms.prompt():distance(d1)<=115?'Surface / Return':entrance()?'Enter Crystal Palace':''
   const button=$('attack')
   if(button.hidden!==!action)button.hidden=!action
   if(action&&button.textContent!==action)button.textContent=action
   const place=$('location').firstChild,title=rooms.inside?'D5':'East Sea'
   if(place.textContent!==title)place.textContent=title
   if(!rooms.busy&&!$('veil').hidden)$('veil').hidden=true
  }
  raf=requestAnimationFrame(frame)
 }
 window.DragonPalace={id:'dragon_palace',wolf,get room(){return rooms?.name},get position(){return {x:player.x/side,y:player.y/side}}}
 raf=requestAnimationFrame(frame)
})()
