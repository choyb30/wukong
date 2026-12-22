'use strict'
// Reuse the full-resolution plates, with no compositing surfaces in the frame loop.
function SeaDepth(g,plate,shine,player){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function gateBack({x,y,w}){
  const k=w/415
  g.drawImage(plate,0,1260,426,484,x-213*k,y-435*k,426*k,484*k)
 }
 function gateFront({x,y,w},t){
  const k=w/415,motion=!reduced.matches
  const lean=motion?Math.max(-3,Math.min(3,(x-player.x)*.024)):0
  g.save()
  g.translate(x-w/2-lean,y-397*k)
  g.scale(k,k);g.transform(1,0,lean/w,1,0,0)
  g.drawImage(plate,0,0,415,407,0,0,415,407)
  for(let i=0;i<2;i++){
   g.save();g.translate(i?382.5:37.5,147)
   if(motion)g.rotate(.057*Math.sin(t*1.36+i*.78+x))
   g.drawImage(plate,438+i*66,1264,55,141,-27.5,0,55,141)
   g.globalAlpha=motion?.62+.15*Math.sin(2*t+i):.55
   g.drawImage(shine,-69,-22,138,138);g.restore()
  }
  g.restore()
 }
 // Index in the shadow strip, walkable depth as a fraction of width, front UVs.
 const forms={
  wreck:[0,.24,432,1560,140,137],camp:[1,.21,1020,1260,250,246],
  shell:[2,.27,432,1414,140,140],vent:[3,.28,1020,1512,230,230],
  hall:[4,.345,576,1260,438,414],staff:[5,0],pearl:[6,0]
 }
 function prepare(p){
  const form=forms[p.name]
  if(form)p.z=p.y-form[1]*p.w
  return p
 }
 function projection(name,x,y,w){
  const form=forms[name]
  if(!form)return
  g.drawImage(plate,480+76*form[0],1690,72,48,x-w*.60,y-w*.41,w*1.31,w*.48)
 }
 function nearEdge({name,x,y,w,z},h){
  const form=forms[name]
  if(!form||!form[1]||player.y<z||player.y>=y||Math.abs(player.x-x)>w*.5+25)return
  g.drawImage(plate,form[2],form[3],form[4],form[5],x-w/2,y-h,w,h)
 }
 function sway(x,t){
  if(reduced.matches)return 0
  return Math.min(1,Math.max(0,1-Math.abs(x-player.x)/300))*Math.sin(t*.93+x)*.037
 }
 function coral(x,y,w,h,t){
  if(w<68)return
  const k=Math.abs(y-player.y)<300?sway(x,t):0
  g.save();g.translate(x-w*.32,y-h*.25)
  g.transform(1,0,k,1,0,0)
  g.drawImage(plate,721,420,90,132,-w*.31,-h*.45,w*.32,h*.47)
  g.restore()
 }
 // Split each current into a rear and front arc at the staff silhouette.
 function ring(x,y,w,h,t,front){
  if(reduced.matches)t=0
  g.save();g.translate(x,y);g.scale(1,.32)
  const alpha=g.globalAlpha
  for(let i=0;i<2;i++){
   const phase=(t*.19+i*.5)%1,r=w*(.46+.06*Math.sin(phase*Math.PI))
   const cy=-h*(.14+.75*phase)/.32
   const a=front?0:Math.PI
   g.globalAlpha=alpha*.86*Math.sin(Math.PI*phase)
   g.beginPath();g.ellipse(0,cy,r,r*.76,-.23,a,a+Math.PI)
   g.strokeStyle='#ffd96c';g.lineWidth=2.6;g.stroke()
   const angle=(t*1.52+i*Math.PI)%(2*Math.PI)
   if((angle<Math.PI)===front){
    const dx=r*Math.cos(angle),dy=r*.76*Math.sin(angle)
    g.drawImage(shine,dx*.974+dy*.228-17,cy+dy*.974-dx*.228-53,34,106)
   }
  }
  g.restore()
 }
 // Hand-placed foreground fittings use the same coordinates as the 400 x 800 rooms.
 // Position and shadow stay on the landing. Only the upper part shifts with the view.
 const fittings=[
  ['pearl',92,692,39],['light',88,676,42],['chest',89,669,57],
  ['light',91,667,40],['clam',92,673,55],['pearl',89,692,38]
 ].map(([name,x,y,w])=>[{name,x,y,w},{name,x:400-x,y,w}])
 function roomEdge(id,p,t,sprite,front){
  const pair=fittings[id]
  if((p.y<pair[0].y)!==front)return
  const shift=reduced.matches?0:Math.max(-.04,Math.min(.04,(p.x-200)*.0004))
  for(const f of pair){
   g.save()
   g.transform(1,0,shift,1,-shift*f.y,0)
   if(Math.abs(f.x-p.x)<f.w*.42&&p.y<f.y&&p.y>f.y-64)g.globalAlpha=.72
   sprite(f,t)
   g.restore()
  }
 }
 return {gateBack,gateFront,prepare,projection,nearEdge,coral,ring,roomEdge}
}
