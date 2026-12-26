// The painted pictures of the abilities: the hawk form, the somersault cloud, the Jade Pillar and the Sunder Slam crack.
// Display only: hits, reach and times are in app.js. Until a picture has loaded, app.js draws the old version.
// Pictures: tools/cut-ability-art.py (the cells must match).
const AbilityArt=(()=>{
 // ---- ABILITY ART TUNING ----
 const HAWK_SIZE=96            // one cell of the hawk sheet on the map; the bird itself is about four fifths of it
 const HAWK_LIFT=20            // how high he flies over his shadow
 const WING_BEAT=[3,1,10,2,2,10],BEAT_RATE=11   // pictures of one wing beat, pictures a second
 const DIVE=.34,GALE=.46,SLIP=.5,CLAW=.18       // seconds each move is shown; CLAW = part of a normal attack with the claws out
 const CLOUD_SIZE=92           // cell of the cloud he stands on
 const PILLAR_SIZE=112         // cell of the Jade Pillar
 const PILLAR_RISE=[.07,.16]   // seconds: tip out of the ground, half risen, then the whole pillar
 const CRACKS=[[26,0,138,0],[90,-.42,76,.06],[90,.42,76,.06],[116,0,88,.12]]   // distance, angle off the blow, size, delay
 // -----------------------------
 const CELL=340,hawkArt=SeaMemory.image(),fx=SeaMemory.image()
 hawkArt.src='art/hawk-form.webp';fx.src='art/ability-fx.webp'
 const ready=()=>!!(hawkArt.naturalWidth&&fx.naturalWidth)
 const cell=(g,img,n,x,y,size)=>g.drawImage(img,n%4*CELL,(n/4|0)*CELL,CELL,CELL,x,y,size,size)
 const ease=p=>1-(1-p)**3

 function gust(g,p,reach){   // thin curved strokes of wind
  g.lineCap='round';g.strokeStyle='#f3e6c8'
  for(let i=0;i<7;i++){
   const a=(i-3)*.27,d=26+reach*p*(1-.08*(i%3)),w=.16+.05*(i%2)
   g.globalAlpha=.9*(1-p*p)*(i%2?.7:1);g.lineWidth=3.2*(1-p)+1
   g.beginPath();g.arc(0,0,d,a-w,a+w);g.stroke()
  }
  g.globalAlpha=1
 }
 function hawk(g,r,t){
  if(!hawkArt.naturalWidth)return false
  const act=r.animal.act,dive=act?.k===0&&act.t<DIVE,gale=act?.k===1&&act.t<GALE,slip=act?.k===2&&act.t<SLIP
  let x=r.x,y=r.y,lift=HAWK_LIFT,n=WING_BEAT[Math.floor(t*BEAT_RATE)%WING_BEAT.length],turn=0,push=0
  if(dive){
   const p=act.t/DIVE,q=Math.min(1,p/.5)
   x=act.ox+(r.x-act.ox)*q;y=act.oy+(r.y-act.oy)*q;lift+=34*Math.sin(Math.PI*Math.min(1,q*1.15))*(q<1?1:0)
   n=p<.14?4:p<.44?5:p<.8?6:7
  }else if(gale)n=act.t<.14?8:act.t<.34?9:10
  else if(slip)n=10
  else if(r.hurt>0)n=11
  else if(r.pulse>CLAW){n=6;push=(r.pulse-CLAW)*42}
  else lift+=n===2?3:n===10?1:-1        // the body rises on the down stroke
  g.save();g.translate(x,y);g.scale(r.face||1,1)
  r.animal.since??=t                   // he changes in a puff of cloud
  const age=t-r.animal.since,s=1-Math.min(.4,(lift-HAWK_LIFT)/90)
  g.fillStyle='rgba(23,19,40,.3)';g.beginPath();g.ellipse(0,20,20*s,5*s,0,0,7);g.fill()
  if(slip){g.save();g.translate(-26,-lift+8);g.scale(-1,1);gust(g,act.t/SLIP,30);g.restore()}
  g.translate(push,-lift);g.rotate(turn)
  cell(g,hawkArt,n,-HAWK_SIZE*.52,-HAWK_SIZE*.6,HAWK_SIZE)
  if(gale&&act.t>.12){g.translate(4,8);gust(g,(act.t-.12)/(GALE-.12),110)}
  g.restore()
  if(age<.36){const s=70+90*age/.36;g.save();g.globalAlpha=1-age/.36;cell(g,fx,1,x-s/2,y-HAWK_LIFT-s/2,s);g.restore()}
  return true
 }
 function cloud(g,at,q,fade,face,second){
  const pt=at(q),old=g.globalAlpha
  g.save()
  for(let k=5;k>0;k--){                  // small puffs stay behind on the way
   const u=q-k*.13;if(u<0)continue
   const v=at(u),s=CLOUD_SIZE*(.62-k*.05)
   g.save();g.globalAlpha=fade*(.62-k*.1);g.translate(v.x,v.y+20);g.scale(face,1);cell(g,fx,0,-s/2,-s/2,s);g.restore()
  }
  const n=q<.12?0:q<.3?1:q<1?2:3,s=CLOUD_SIZE*(q<1?1:1+.25*(1-fade))
  g.globalAlpha=fade*(second?.8:1);g.translate(pt.x,pt.y+24);g.scale(face,1)
  cell(g,fx,n,-s*.55,-s/2,s)
  g.restore();g.globalAlpha=old
 }
 function pillar(g,p){
  if(!fx.naturalWidth)return false
  const broken=p.shatter>0,n=broken?7:p.t<PILLAR_RISE[0]?4:p.t<PILLAR_RISE[1]?5:6,s=PILLAR_SIZE
  g.save();g.translate(p.x,p.y+14)
  if(broken)g.globalAlpha=Math.max(0,Math.min(1,(1-p.shatter/.32)*1.6))
  else{const w=p.t-PILLAR_RISE[1];if(w>0&&w<.12)g.scale(1+.06*(1-w/.12),1-.05*(1-w/.12))}   // it settles with a small knock
  cell(g,fx,n,-s/2,-s*304/CELL,s)
  g.restore()
  return true
 }
 function cracks(g,r){if(fx.naturalWidth)for(const cr of r.qiCracks||[])if(cr.branches.length){const p=cr.t/cr.dur;crack(g,cr,Math.max(0,p<.65?1:1-(p-.65)/.35))}}
 function crack(g,cr,fade){
  for(const [d,off,size,late] of CRACKS){
   const t=cr.t-late;if(t<0)continue
   const a=cr.a+off,x=cr.x+Math.cos(a)*(d-26),y=cr.y+Math.sin(a)*(d-26)*.8,s=size*(.7+.3*ease(Math.min(1,t/.12)))
   const draw=(n,al)=>{g.globalAlpha=al;cell(g,fx,n,x-s/2,y+12-s*230/CELL,s)}
   if(t<.05)draw(8,fade)
   else if(t<.34)draw(10,fade)
   else{const m=Math.min(1,(t-.34)/.16);draw(9,fade);draw(10,fade*(1-m));if(t<.75)draw(11,fade*(1-(t-.34)/.41)*.8)}
  }
  g.globalAlpha=1
 }
 return {ready,hawk,cloud,pillar,cracks}
})()
window.AbilityArt=AbilityArt
