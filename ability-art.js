// The painted pictures of the abilities: the hawk form, the somersault cloud, the Jade Pillar and the Sunder Slam crack.
// Display only: hits, reach and times are in app.js. Until a picture has loaded, app.js draws the old version.
// Pictures: tools/cut-ability-art.py (the cells must match).
const AbilityArt=(()=>{
 // ---- ABILITY ART TUNING ----
 const HAWK_SIZE=96            // one cell of the hawk sheet on the map; the bird itself is about four fifths of it
 const HAWK_LIFT=20            // how high he flies over his shadow
 const WING_BEAT=[3,1,10,2,2,10],BEAT_RATE=11   // pictures of one wing beat, pictures a second
 const WAYS_BEAT=[0,1,1,2,2,1]                  // the same beat seen from the front, from behind and on the slant
 const TURN=[.38,.92]                           // how steeply he flies (0-1) before he shows the slant, then front or back
 const REAR=.13,DIVE=.44,GALE=.46,SLIP=.5,CLAW=.18,CLAW_REACH=72       // seconds each move is shown; REAR = head up at the start of a dive; CLAW = part of a normal attack with the claws out, on a foe this near
 const CLOUD_SIZE=92           // cell of the cloud he stands on
 const PILLAR_SIZE=112         // cell of the Jade Pillar
 const PILLAR_RISE=[.07,.16]   // seconds: tip out of the ground, half risen, then the whole pillar
 const CRACKS=[[26,0,138,0],[90,-.42,76,.06],[90,.42,76,.06],[116,0,88,.12]]   // distance, angle off the blow, size, delay
 // -----------------------------
 const CELL=340,hawkArt=SeaMemory.image(),ways=SeaMemory.image(),fx=SeaMemory.image()
 ways.src='art/hawk-ways2.webp';hawkArt.src='art/hawk-form.webp';fx.src='art/ability-fx.webp'
 const ready=()=>!!(hawkArt.naturalWidth&&fx.naturalWidth)
 const cell=(g,img,n,x,y,size)=>g.drawImage(img,n%4*CELL,(n/4|0)*CELL,CELL,CELL,x,y,size,size)
 const WAY=[340,300],WAY_SIZE=HAWK_SIZE*1.18   // rows: front, back, front slant, back slant (up, spread, down, claws), then the steep dives (down, up, up on the slant), then head up before a dive
 const way=(g,row,n)=>g.drawImage(ways,n*WAY[0],row*WAY[1],WAY[0],WAY[1],-WAY_SIZE/2,-WAY_SIZE*.55,WAY_SIZE,WAY_SIZE*WAY[1]/WAY[0])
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
  const near=r.foes?.length?r.foes.reduce((p,q)=>Math.hypot(p.x-r.x,p.y-r.y)<Math.hypot(q.x-r.x,q.y-r.y)?p:q):null
  const fighting=!!near&&Math.hypot(near.x-r.x,near.y-r.y)<CLAW_REACH,claws=fighting&&(!act||act.t>.5)&&r.pulse>CLAW   // the attack clock also runs with nobody near
  // where he looks: at the foe in a dive, a gale or an attack, else the way he flies
  let a=Number.isFinite(r.heading)?r.heading:(r.face||1)<0?Math.PI:0
  if((dive||gale)&&Number.isFinite(act.a))a=act.a
  else if(fighting&&!slip)a=Math.atan2(near.y-r.y,near.x-r.x)
  const up=Math.sin(a)<0,steep=ways.naturalWidth?Math.abs(Math.sin(a)):0,side=Math.abs(Math.cos(a))<.05?r.face||1:Math.sign(Math.cos(a))
  const row=steep>TURN[1]?up?1:0:steep>TURN[0]?up?3:2:-1,aim=Math.atan2(Math.sin(a),Math.abs(Math.cos(a)))   // aim: the same way with left turned into right
  const beat=Math.floor(t*BEAT_RATE)%WING_BEAT.length
  let x=r.x,y=r.y,lift=HAWK_LIFT,n=row<0?WING_BEAT[beat]:WAYS_BEAT[beat],turn=0,push=0,picked=null   // picked: a row and column of its own
  if(dive){
   const p=Math.max(0,(act.t-REAR)/(DIVE-REAR)),q=Math.min(1,p/.5),rear=act.t<REAR
   x=act.ox+(r.x-act.ox)*q;y=act.oy+(r.y-act.oy)*q;lift+=34*Math.sin(Math.PI*Math.min(1,q*1.15))*(q<1?1:0)+(rear?10*act.t/REAR:0)
   if(row<0)n=rear?8:p<.1?4:p<.44?5:p<.8?6:7
   else if(rear){picked=[5,row]}
   else{n=p<.8?3:1;if(p<.44){picked=[4,up?row===1?1:2:0];if(!up)turn=aim-Math.PI/2}}
  }else if(gale)n=row<0?act.t<.14?8:act.t<.34?9:10:act.t<.14?0:act.t<.34?2:1
  else if(slip)n=row<0?10:1
  else if(r.hurt>0){if(row<0)n=11;else{n=0;turn=.16*Math.sin(t*38)}}
  else if(claws){n=row<0?6:3;push=(r.pulse-CLAW)*42}
  else lift+=beat>2&&beat<5?3:beat%3===2?1:-1        // the body rises on the down stroke
  g.save();g.translate(x,y);g.scale(side,1)
  r.animal.since??=t                   // he changes in a puff of cloud
  const age=t-r.animal.since,s=1-Math.min(.4,(lift-HAWK_LIFT)/90)
  g.fillStyle='rgba(23,19,40,.3)';g.beginPath();g.ellipse(0,20,20*s,5*s,0,0,7);g.fill()
  if(slip){g.save();g.translate(-26*Math.cos(aim),-lift+8-26*Math.sin(aim));g.rotate(aim+Math.PI);gust(g,act.t/SLIP,30);g.restore()}
  g.translate(push*Math.cos(aim),push*Math.sin(aim)-lift)
  g.save();g.rotate(turn)
  if(picked)way(g,...picked)
  else if(row<0)cell(g,hawkArt,n,-HAWK_SIZE*.52,-HAWK_SIZE*.6,HAWK_SIZE)
  else way(g,row,n)
  g.restore()
  if(gale&&act.t>.12){g.translate(4*Math.cos(aim),8);g.rotate(aim);gust(g,(act.t-.12)/(GALE-.12),110)}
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
 // The flying cloud alone, for a picture outside the fights.
 function ride(g,x,y,size){if(fx.naturalWidth)cell(g,fx,2,x-size*.55,y-size/2,size)}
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
 return {ready,hawk,cloud,ride,pillar,cracks}
})()
window.AbilityArt=AbilityArt
