// The mountain rises in steps: a cliff ledge crosses the map, stairs carry the road up through it,
// and a lookout on top looks down into a deep valley. Loaded before app.js.
// Only one ledge so far, on the road from the river footbridge up into Bamboo Gorge.
const MountainLedge=(()=>{
 // LEDGE TUNING (map units; a phone shows about 400 x 866)
 const HEIGHT=135                       // how tall the cliff face is
 const LEDGE={x0:6560,x1:9170,y:15600}  // where it runs, west to east
 const TAPER=300                        // length of the low, broken ends
 const STAIRS={w:124,more:24}           // stair width with its side walls, and how far it runs past the cliff
 const LOOKOUT={x:8330,size:310} // where the lookout juts out, and the width of its platform (FOOT below follows its rail)
 const VALLEY={x0:7900,x1:8850,deep:450}// the drop below the lookout
 const PARALLAX=.3                      // how much slower the valley floor moves than the ledge (0 = painted on)
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t)
 const OX=VALLEY.x0-40,OY=LEDGE.y-60,OW=VALLEY.x1-VALLEY.x0+80,OH=VALLEY.deep+190
 let face,deck,view,world=null,stair=null,hole=null,rim=[],low=null,over=null,mist=null
 const art=()=>{face||=asset('art/ledge.webp');deck||=asset('art/lookout.webp');view||=asset('art/valley.webp')}
 // The edge you would fall from, and how tall the face is below it.
 // Under the lookout the edge follows the foot of its rail, the same on both sides.
 const FOOT=[[0,0],[48,2],[77,10],[97,18],[116,29],[136,45],[150,56],[172,64],[200,66]]
 const foot=d=>{for(let i=1;i<FOOT.length;i++)if(d<FOOT[i][0]){const a=FOOT[i-1],b=FOOT[i];return mix(a[1],b[1],(d-a[0])/(b[0]-a[0]))}return 66}
 const wave=x=>Math.sin(x/310)*20+Math.sin(x/127+2)*8
 const lip=x=>{const d=Math.abs(x-LOOKOUT.x);return LEDGE.y+mix(wave(LOOKOUT.x),wave(x),ease(clamp((d-170)/190,0,1)))+66-foot(d)}
 const tall=x=>HEIGHT*ease(clamp(Math.min(x-LEDGE.x0,LEDGE.x1-x)/TAPER,0,1))
 // The near side of the valley.
 const mid=(VALLEY.x0+VALLEY.x1)/2,half=(VALLEY.x1-VALLEY.x0)/2
 const near=x=>{const t=clamp(Math.abs(x-mid)/half,0,1);return lip(x)+VALLEY.deep*Math.pow(1-Math.pow(t,2.3),.62)+Math.sin(x/70)*9*(1-t)}
 const inValley=(x,y,more=0)=>x>VALLEY.x0-more&&x<VALLEY.x1+more&&y>lip(x)&&y<near(clamp(x,VALLEY.x0+20,VALLEY.x1-20))+more
 function setup(w){
  art();world=w
  // The road that crosses the ledge gets the stairs.
  let best=null
  for(const sp of w.spurs)for(let i=1;i<sp.pts.length;i++){
   const a=sp.pts[i-1],b=sp.pts[i],m=LEDGE.y+HEIGHT/2
   if((a.y-m)*(b.y-m)>0||a.y===b.y)continue
   const x=mix(a.x,b.x,(m-a.y)/(b.y-a.y));if(x<LEDGE.x0||x>LEDGE.x1)continue
   if(!best)best={x,a:Math.atan2(b.y-a.y,b.x-a.x),sp}
  }
  stair=null
  if(best){
   const top=lip(best.x)-STAIRS.more,end=lip(best.x)+HEIGHT+STAIRS.more
   stair={x:best.x,y:(top+end)/2,a:best.a,len:end-top,w:STAIRS.w}
   // A short path along the top, turning straight down into the middle of the lookout.
   const from=best.sp.pts.reduce((m,p)=>Math.abs(p.y-LEDGE.y+270)<Math.abs(m.y-LEDGE.y+270)?p:m),to={x:LOOKOUT.x,y:lip(LOOKOUT.x)-116},pts=[]
   for(let i=0;i<=20;i++){const t=i/20,u=1-t,cx=to.x,cy=from.y+16;pts.push({x:u*u*from.x+2*u*t*cx+t*t*to.x,y:u*u*from.y+2*u*t*cy+t*t*to.y})}
   const path=new Path2D();pts.forEach((p,i)=>path[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to:'lookout',pts,path})
  }
  w.clearings.push({x:LOOKOUT.x,y:lip(LOOKOUT.x)-100,r:130})
  hole=new Path2D();rim=[]
  for(let x=VALLEY.x0;x<=VALLEY.x1;x+=10)hole[x===VALLEY.x0?'moveTo':'lineTo'](x,lip(x))
  for(let i=0;i<=120;i++){const x=mid+half*Math.cos(Math.PI*i/120),p={x,y:near(x)};rim.push(p);hole.lineTo(p.x,p.y)}
  hole.closePath()
  const put=(kind,x,y,size,flip)=>w.features.push({x,y,kind,size,flip,ledge:true})
  const L=LOOKOUT.x,T=lip(L)
  put('pine_twist',L-215,T-78,190);put('wood_bush',L+186,T-84,42);put('wood_grass',L-120,T-116,30);put('wood_grass',L+118,T-112,28);put('wood_fern',L+176,T-108,34)
  put('rock_ledge',LEDGE.x0+70,lip(LEDGE.x0+70)+34,92);put('wood_fern',LEDGE.x0+170,lip(LEDGE.x0)+66,38)
  put('rock_ledge',LEDGE.x1-70,lip(LEDGE.x1-70)+36,96,true);put('wood_bush',LEDGE.x1-175,lip(LEDGE.x1)+74,46)
  for(const [x,k,s] of [[6905,'wood_bush',44],[7065,'wood_fern',34],[7330,'wood_bloom',36],[7480,'wood_fern',38],[7800,'wood_bush',40]])put(k,x,lip(x)+HEIGHT+26,s)
  over=null
 }
 const steps=(x,y)=>{
  if(!stair)return false
  const dx=x-stair.x,dy=y-stair.y,u=dx*Math.cos(stair.a)+dy*Math.sin(stair.a),v=-dx*Math.sin(stair.a)+dy*Math.cos(stair.a)
  return Math.abs(u)<stair.len/2+30&&Math.abs(v)<stair.w/2-22
 }
 // Where Wukong cannot stand: on the face, or in the valley.
 function solid(x,y){
  if(!world||x<LEDGE.x0||x>LEDGE.x1||y<LEDGE.y-60||y>LEDGE.y+VALLEY.deep+90)return false
  const l=lip(x),t=tall(x)
  const rail=Math.abs(x-LOOKOUT.x)<LOOKOUT.size/2?44:24   // the lookout's rail stands on the edge
  if(t>24&&y>l-rail&&y<l+t-14)return !steps(x,y)
  return y>l-rail&&inValley(x,y+10,14)
 }
 // Close enough that other ground marks should stay away.
 const beside=(x,y)=>!!world&&x>LEDGE.x0-80&&x<LEDGE.x1+80&&y>LEDGE.y-130&&y<LEDGE.y+VALLEY.deep+130&&(inValley(x,y,90)||y<lip(x)+HEIGHT+90)
 // Trees and bushes keep clear of the edge and of the view.
 function clear(X,Y,list,isTree){
  if(!world||X>LEDGE.x1||X+512<LEDGE.x0||Y>LEDGE.y+1000||Y+512<LEDGE.y-250)return
  for(let i=list.length-1;i>=0;i--){
   const o=list[i];if(o.ledge||o.x<LEDGE.x0-20||o.x>LEDGE.x1+20)continue
   const s=o.size,l=lip(o.x),t=tall(o.x),foot=o.x>VALLEY.x0-s*.4&&o.x<VALLEY.x1+s*.4?Math.max(near(clamp(o.x,VALLEY.x0+30,VALLEY.x1-30)),l+t):l+t
   if(o.y>l-26&&o.y<foot+(isTree(o)?s*.72:20)||Math.hypot(o.x-LOOKOUT.x,(o.y-l+90)*1.3)<170)list.splice(i,1)
  }
 }
 // Slices of the cliff picture from height a to b (0 to 1), hung "drop" below the edge.
 function cliff(g,x0,x1,a,b,drop=0,scale=1,shift=0){
  const W=face.naturalWidth,H=face.naturalHeight,grass=.11,S=6
  for(let x=Math.floor(x0/S)*S;x<x1;x+=S){
   const t=tall(x);if(t<6)continue
   const k=(t/(1-grass))*scale,y=lip(x)+drop,sx=(((x*H/(HEIGHT/(1-grass))/scale+shift)%W)+W)%W,sw=Math.min((S+.8)*H/(HEIGHT/(1-grass))/scale,W-sx)
   g.save();g.transform(1,clamp((lip(x+S)-lip(x))/S,-1,1),0,1,x,y);g.globalAlpha*=clamp(t/40,0,1)
   g.drawImage(face,sx,a*H,sw,(b-a)*H,0,(a-grass)*k,S+.8,(b-a)*k);g.restore()
  }
 }
 // The upper face, the low wall round the lookout and the stairs. Ground tiles and the valley both use it.
 function front(g,x0,x1){
  if(!face.naturalWidth)return
  cliff(g,Math.max(x0,LEDGE.x0),Math.min(x1,VALLEY.x0+42),0,1)
  cliff(g,Math.max(x0,VALLEY.x1-42),Math.min(x1,LEDGE.x1),0,1)
  cliff(g,Math.max(x0,VALLEY.x0+42),Math.min(x1,VALLEY.x1-42),0,.8)
 }
 // The painted lookout, with its front rail along the edge.
 function terrace(g){
  if(!deck.naturalWidth)return
  const w=LOOKOUT.size,h=w*deck.naturalHeight/deck.naturalWidth
  g.drawImage(deck,LOOKOUT.x-w/2,lip(LOOKOUT.x)-1-h,w,h)
 }
 function paint(g,X,Y){
  if(!world||X>LEDGE.x1+20||X+512<LEDGE.x0-20||Y>LEDGE.y+VALLEY.deep+120||Y+512<LEDGE.y-260||!face.naturalWidth)return
  const x0=X-20,x1=X+532
  g.save()
  // Shade on the low ground at the foot.
  for(const [w,a] of [[46,.1],[26,.14],[12,.2]]){
   g.strokeStyle='rgba(28,34,22,'+a+')';g.lineWidth=w;g.lineCap='butt';g.beginPath();let on=false
   for(let x=Math.max(x0,LEDGE.x0+120);x<Math.min(x1,LEDGE.x1-120);x+=12){if(x>VALLEY.x0-6&&x<VALLEY.x1+6){on=false;continue}g[on?'lineTo':'moveTo'](x,lip(x)+tall(x)-4);on=true}
   g.stroke()
  }
  g.fillStyle='#7fa79a';g.fill(hole)
  if(X<VALLEY.x1+40&&X+512>VALLEY.x0-40)edges(g)
  front(g,x0,x1);terrace(g)
  if(stair&&Math.abs(stair.x-X-256)<450){
   g.save();g.translate(stair.x+7,stair.y+8);g.rotate(stair.a-Math.PI/2);g.fillStyle='#1c221638';for(const m of [10,4])g.fillRect(-stair.w/2-m/2,-stair.len/2+34,stair.w+m,stair.len-38);g.restore()
   SunkWater.piece(g,2,stair.x,stair.y,stair.a,stair.len,stair.w)
  }
  g.restore()
 }
 // The rest of the drop, darker and fading to nothing where the haze begins.
 function lowerCliff(){
  const cv=SeaMemory.canvas();cv.width=OW*2;cv.height=OH*2;const g=cv.getContext('2d');g.scale(2,2);g.translate(-OX,-OY)
  g.filter='brightness(.74) saturate(.8)';cliff(g,VALLEY.x0-20,VALLEY.x1+20,.2,.84,HEIGHT*.58,1.35,310);g.filter='none'
  const along=(drop,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.beginPath();for(let x=VALLEY.x0-60;x<=VALLEY.x1+60;x+=10)g[x===VALLEY.x0-60?'moveTo':'lineTo'](x,lip(x)+drop);g.stroke()}
  g.globalCompositeOperation='source-atop'
  for(let i=0;i<14;i++)along(HEIGHT*.98+i*7+80,160,'rgba(150,178,168,.075)')
  for(let i=0;i<5;i++)along(HEIGHT*.8-8+i*2,18+i*9,'rgba(18,26,20,.11)')
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<16;i++)along(HEIGHT*1.02+i*6.4+90,180,'rgba(0,0,0,'+(.05+i*.022)+')')
  return cv
 }
 // Lower cliff, shade and the grassy near edge of the valley.
 function edges(g){
  g.save();g.clip(hole)
  if(face.naturalWidth)g.drawImage(low||=lowerCliff(),OX,OY,OW,OH)
  g.lineJoin='round';for(const [w,a] of [[70,.1],[40,.14],[18,.22]]){g.strokeStyle='rgba(20,38,34,'+a+')';g.lineWidth=w;g.beginPath();rim.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.y));g.stroke()}
  g.restore()
  if(!face.naturalWidth)return
  // The near edge: the grass of the cliff picture, hanging over the drop.
  const W=face.naturalWidth;let s=0
  for(let i=1;i<rim.length;i++){
   const p=rim[i-1],q=rim[i],len=Math.hypot(q.x-p.x,q.y-p.y);if(len<.1)continue
   const ux=(q.x-p.x)/len,uy=(q.y-p.y)/len
   for(let d=0;d<len;d+=6){
    const n=Math.min(6,len-d),sx=s*2%(W-16),wide=mix(30,15,Math.abs(uy)),out=wide*.42;g.save();g.transform(ux,uy,uy,-ux,p.x+ux*d-uy*out,p.y+uy*d+ux*out);g.drawImage(face,sx,4,n*2+1.6,60,-.4,0,n+.8,wide);g.restore();s+=n
   }
  }
 }
 // The painted valley floor far below. Its size on the map:
 const FW=1240,FH=698
 function buildMist(){
  const cv=SeaMemory.canvas();cv.width=256;cv.height=96;const g=cv.getContext('2d')
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<16;i++){const x=45+rnd()*166,y=36+rnd()*24,r=18+rnd()*24;g.save();g.translate(x,y);g.scale(1.5,.72);const v=g.createRadialGradient(0,0,0,0,0,r);v.addColorStop(0,'#eef6f266');v.addColorStop(1,'#eef6f200');g.fillStyle=v;g.fillRect(-r,-r,2*r,2*r);g.restore()}
  return cv
 }
 // Drawn every frame, so the valley slides slower than the ledge and looks far away.
 function valley(c,vx,vy,h,time){
  if(!world)return
  if(vx+200<OX-2600||vx+200>OX+OW+2600||Math.abs(vy+h/2-OY)>3000){over=null;return}
  const wing=(window.gameHUD?.wing||0)+40
  if(vx-wing>OX+OW||vx+400+wing<OX||vy-60>OY+OH||vy+h+60<OY||!face.naturalWidth||!deck.naturalWidth||!view.naturalWidth)return
  mist||=buildMist()
  if(!over){over=SeaMemory.canvas();over.width=OW*2;over.height=OH*2;const g=over.getContext('2d');g.scale(2,2);g.translate(-OX,-OY);edges(g);front(g,VALLEY.x0-20,VALLEY.x1+20);terrace(g)}
  const mx=vx+200-mid,my=vy+h/2-(LEDGE.y+VALLEY.deep/2)
  c.save();c.translate(-vx,-vy);c.save();c.clip(hole)
  const fx=mid-FW/2+clamp(mx*PARALLAX,-(FW/2-half-6),FW/2-half-6),fy=LEDGE.y+VALLEY.deep/2+20-FH/2+clamp(my*PARALLAX,-95,95)
  c.drawImage(view,fx,fy,FW,FH);c.fillStyle='#8fb3b038';c.fillRect(OX,OY,OW,OH)
  for(let i=0;i<7;i++){const w=300+i%3*90,span=OW+w*2,x=OX-w+((i*287+time*(5+i%3*2.5))%span),y=LEDGE.y+130+i*137%330;c.globalAlpha=.55+.3*Math.sin(time*.3+i);c.drawImage(mist,x+mx*PARALLAX*.6,y+my*PARALLAX*.6,w,w*.36)}
  c.restore();c.drawImage(over,OX,OY,OW,OH);c.restore()
 }
 return {setup,solid,beside,clear,paint,valley,lip,tall,near,LEDGE,LOOKOUT,VALLEY,HEIGHT,get stair(){return stair}}
})()
window.MountainLedge=MountainLedge
