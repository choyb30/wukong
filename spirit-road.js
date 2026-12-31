// The look and life of the Spirit Road (the map with Wukong's real steps, drawn by `render` in home-ui-v2.js; Hayden, 2026-12-31: "make it
// feel alive without adding colour"): slow mist, pale lanterns that light as he passes and stay lit, faint figures of the spirits he has
// beaten, now and then a lost soul or his own missing half walking ahead, ravens, and the sound of the place. Most of it must stay still.
// Art: art/spirit-road/dusk.webp (Google Flow), figures.webp from tools/pack-road-spirits.js. ROUTE, STOPS and LANTERNS are traced on
// dusk.webp in percent of the picture: a new painting needs them traced again. Test: tools/spirit-road-test.js
window.SpiritRoad=(()=>{
 // ===== SPIRIT ROAD TUNING ===== (seconds; strength 0 to 1)
 const MIST=[                                        // height on the picture, width and height in percent of it, seconds to cross, strength, seconds of a breath
  {y:21,w:120,h:17,cross:150,loud:.80,breath:46},    // hides the gate at the top now and then
  {y:39,w:130,h:12,cross:-110,loud:.55,breath:31},
  {y:57,w:110,h:9,cross:95,loud:.38,breath:27},
  {y:71,w:120,h:9,cross:-125,loud:.42,breath:35},
  {y:88,w:130,h:11,cross:105,loud:.40,breath:24}]
 const LIGHT={from:.8,walk:4,fade:.9,glow:.62,flicker:.05}      // lanterns: wait after opening, time for all new ones, one lighting up, glow
 const ECHO={most:5,apart:.055,behind:.05,strength:.62}         // beaten spirits: how many, how far apart on the road, how far behind him
 const SOUL={first:[5,9],rest:[28,55],lasts:9,strength:.9,half:.4,halfFirst:true}   // half: how often it is his own missing half
 const RAVENS={first:[14,22],rest:[50,95],lasts:13}
 const SOUND={wind:.085,bell:.10,whispers:.11,raven:.045,first:{bell:[3,6],whispers:[14,22]},rest:{bell:[26,48],whispers:[30,60]}}
 const SEALS={grow:5,pink:'#d98a9d',calm:.3}          // what each won seal leaves on the road for good: seconds to appear, the one blossom, how much mist stays above the stair
 const GIFT={bell:[16,87.2],boat:[57,94.2],blossom:[25.2,56.1],smoke:[63,57.2],stair:[62,29],fleet:[[75.5,89.2],[80.5,88],[77,91.4]]}   // where, in percent of dusk.webp
 const TALL=44                                       // height of a figure at the front of the picture, on the phone's screen
 // ===============================
 const ROUTE=[[1.5,97.5],[2.6,97.1],[4.2,96.4],[6.0,95.7],[7.9,95.0],[9.7,94.4],[11.4,93.9],[13.2,93.5],[15.0,93.2],[16.6,92.8],[17.9,92.5],[18.8,92.2],[19.3,92.0],[19.6,91.8],[20.2,91.6],[21.1,91.3],[22.6,90.9],[24.3,90.5],[26.3,90.0],[28.3,89.5],[30.3,89.0],[32.1,88.7],[34.1,88.3],[36.0,87.9],[38.0,87.6],[39.9,87.2],[41.7,86.8],[43.5,86.5],[45.3,86.1],[47.1,85.8],[49.0,85.4],[51.0,84.9],[53.0,84.5],[55.1,84.0],[57.1,83.5],[59.0,83.0],[60.9,82.5],[62.8,82.0],[64.6,81.5],[66.2,81.1],[67.7,80.6],[69.0,80.1],[70.2,79.7],[71.2,79.2],[72.1,78.8],[72.8,78.4],[73.2,78.0],[73.6,77.6],[73.7,77.3],[73.7,76.9],[73.5,76.5],[73.1,76.2],[72.6,75.8],[71.9,75.4],[71.0,75.0],[70.0,74.7],[68.8,74.4],[67.5,74.1],[66.0,73.9],[64.3,73.7],[62.7,73.5],[61.0,73.3],[59.2,73.2],[57.3,73.1],[55.4,73.0],[53.6,72.9],[51.7,72.6],[49.8,72.4],[48.0,72.0],[46.2,71.7],[44.4,71.4],[42.7,71.0],[41.0,70.7],[39.4,70.3],[37.9,69.9],[36.6,69.6],[35.5,69.2],[34.6,68.8],[33.8,68.5],[33.1,68.1],[32.7,67.7],[32.5,67.4],[32.5,67.0],[32.7,66.6],[33.1,66.3],[33.6,65.9],[34.4,65.5],[35.3,65.0],[36.3,64.6],[37.6,64.1],[38.9,63.7],[40.5,63.2],[42.4,62.7],[44.4,62.3],[46.3,61.8],[48.1,61.3],[49.7,60.9],[51.2,60.4],[52.6,60.0],[54.0,59.5],[55.4,59.1],[56.7,58.7],[58.0,58.4],[59.3,58.0],[60.5,57.7],[61.8,57.4],[63.1,57.2],[64.5,56.9],[65.8,56.7],[67.1,56.5],[68.2,56.2],[69.2,55.8],[70.2,55.5],[71.1,55.1],[71.8,54.7],[72.3,54.3],[72.6,53.9],[72.7,53.5],[72.5,53.1],[72.3,52.7],[71.8,52.3],[71.2,51.9],[70.4,51.5],[69.4,51.1],[68.4,50.8],[67.3,50.4],[66.1,50.1],[64.8,49.8],[63.5,49.5],[62.2,49.2],[60.9,49.0],[59.6,48.7],[58.2,48.4],[56.9,48.2],[55.8,47.9],[54.9,47.6],[54.4,47.4],[54.1,47.2],[54.0,46.9],[54.2,46.7],[54.5,46.4],[55.0,46.1],[55.9,45.7],[56.9,45.3],[57.9,45.0],[59.0,44.6],[60.3,44.2],[61.7,43.7],[63.1,43.3],[64.4,42.9],[65.5,42.6],[66.3,42.3],[66.9,42.1],[67.4,41.9],[67.8,41.6],[68.0,41.2],[68.1,40.7],[68.0,40.1],[67.9,39.4],[67.7,38.7],[67.5,37.9],[67.3,37.1],[67.1,36.3],[66.9,35.4],[66.7,34.4],[66.4,33.5],[66.0,32.6],[65.6,31.8],[65.1,30.9],[64.6,30.0],[64.1,29.1],[63.5,28.2],[63.0,27.3],[62.4,26.4],[61.9,25.5],[61.3,24.7],[60.8,23.9],[60.4,23.2],[59.9,22.6],[59.5,21.9],[59.2,21.4],[59.1,20.9],[59.0,20.5],[59.0,20.2],[59.0,19.9],[59.0,19.7]]
 const STOPS=[.063,.133,.522,.669,.874,1]            // Pine Gate, Reed Crossing, Peach Hollow, Shrine of Rain, Cloud Stair, Eastern Sea
 const LANTERNS=[[3.5,95.5],[41.5,84.9],[64.7,84.4],[77.3,76.9],[62.7,72.1],[42.6,75.1],[29.4,68.5],[45.8,60.4],[70.5,57.9],[75.1,52.8],[60.7,52.1],[51.4,46.8],[71.1,42.5],[69.8,35.0],[62.5,21.8]]
 const FOES=['imp','ghost','shaman','demon','chief','briar','boar','antler','frost','crimson'],SOULS=10,HALF=15   // places in figures.webp
 const CELL=130,FOOT=122,COLS=8,tau=Math.PI*2
 const between=([a,b])=>a+Math.random()*(b-a),clamp=x=>Math.max(0,Math.min(1,x))
 const near=y=>.42+.58*clamp((y-20)/72)              // things further up the picture are further away
 const sealKey='vow.road.seals'                      // how many seals he has seen on the road
 const key='vow.road.lit'                            // how far the lanterns burned last time
 // Where on the road each lantern stands.
 const seg=[0];for(let i=1;i<ROUTE.length;i++)seg.push(seg[i-1]+Math.hypot((ROUTE[i][0]-ROUTE[i-1][0])*1.094,(ROUTE[i][1]-ROUTE[i-1][1])*1.36))
 const lamps=LANTERNS.map(([x,y],i)=>{
  let best=0,d=1e9;ROUTE.forEach((p,j)=>{const e=Math.hypot((p[0]-x)*1.094,(p[1]-y)*1.36);if(e<d){d=e;best=j}})
  return {x,y,at:seg[best]/seg[seg.length-1],i,lit:0}
 })
 let sheet=null,fog=null,start=null,last=0,from=0,to=0,front=0,soul=null,soulAt=0,seen=0,birds=null,birdsAt=0,echoes=[],won=0,known=0,kept=true,form=0,forced=null
 function figures(){if(!sheet){sheet=new Image();sheet.src='art/spirit-road/figures.webp'}return sheet.naturalWidth?sheet:null}
 // One soft bank of mist, painted once.
 function bank(){
  if(fog)return fog
  fog=document.createElement('canvas');fog.width=320;fog.height=96;const c=fog.getContext('2d')
  let n=7;const rnd=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<70;i++){
   const x=rnd()*320,r=14+rnd()*30,edge=Math.sin(Math.PI*x/320),y=48+(rnd()-.5)*46*edge
   c.save();c.translate(x,y);c.scale(1.9*edge+.1,.62*edge+.12)
   const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(212,219,223,'+.2*edge+')');g.addColorStop(1,'rgba(212,219,223,0)')
   c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
  }
  return fog
 }
 const keep=unit=>{try{localStorage.setItem(key,String(unit))}catch{}}
 // He opens the road. unit: how far he is, 0 to 1; beaten: [{at: place on the road, who}], newest first; stage: his form; seals: how many he has won.
 function visit(unit,beaten,stage,seals=0){
  won=seals;known=0;try{known=Math.min(won,+localStorage.getItem(sealKey)||0)}catch{}
  form=Math.max(0,Math.min(4,stage||0));start=null;soul=null;birds=null;figures()
  let old=0;try{old=+localStorage.getItem(key)||0}catch{}
  front=from=Math.min(old,unit);to=unit;kept=false
  for(const l of lamps)l.lit=+(l.at<=from)
  echoes=[]
  for(const b of beaten){
   if(echoes.length>=ECHO.most)break
   if(b.at>unit-ECHO.behind||echoes.some(e=>Math.abs(e.at-b.at)<ECHO.apart))continue
   const n=FOES.indexOf(b.who);echoes.push({at:b.at,cell:n<0?Math.floor(b.at*997)%FOES.length:n,side:echoes.length%2?1:-1})
  }
 }
 // He walked on while the road was open.
 function walked(unit){if(unit>to){from=front;to=unit;if(start!==null)start=last-LIGHT.from;kept=false}}
 function paint(c,{t,W,H,unit,at,still}){
  const X=x=>x*W/100,Y=y=>y*H/100
  if(start===null){start=last=t;soulAt=t+between(SOUL.first);birdsAt=t+between(RAVENS.first);seen=0}
  const art=figures(),gone=t-last;last=t
  front=still?to:from+(to-from)*clamp((t-start-LIGHT.from)/LIGHT.walk)
  function figure(cell,x,y,alpha,flip){
   if(!art||alpha<=.01)return
   const h=TALL*near(y)/90*CELL
   c.save();c.globalAlpha=Math.min(1,alpha);c.translate(X(x),Y(y));if(flip)c.scale(-1,1)
   c.drawImage(art,cell%COLS*CELL,Math.floor(cell/COLS)*CELL,CELL,CELL,-h/2,-h*FOOT/CELL,h,h);c.restore()
  }
  echoes.forEach((e,i)=>{
   const [x,y]=at(e.at),breath=still?.8:.72+.28*Math.sin(t*.55+i*2.1)
   figure(e.cell,Math.max(6,Math.min(94,x+e.side*5.5*near(y))),y-.6,ECHO.strength*breath,e.side>0)
  })
  if(!still){
   if(!soul&&t>=soulAt){
    const half=unit<.86&&(forced?forced==='half':seen===0&&SOUL.halfFirst||Math.random()<SOUL.half)
    seen++;soul={half,t0:t,at:half?unit+.05:.1+Math.random()*.72,cell:SOULS+Math.floor(Math.random()*5),dir:Math.random()<.5?-1:1}
   }
   if(soul){
    const k=(t-soul.t0)/SOUL.lasts,alpha=SOUL.strength*clamp(k*5)*clamp((1-k)*3)
    if(k>=1){soul=null;soulAt=t+between(SOUL.rest)}
    else if(soul.half){const [x,y]=at(Math.min(.98,soul.at+k*.085));figure(HALF+form*4+Math.floor(t*3.2)%4,x,y,alpha*1.15)}
    else{const [x,y]=at(soul.at);figure(soul.cell,x+soul.dir*(k-.5)*24*near(y),y-1+Math.sin(t*1.3)*.25,alpha,soul.dir>0)}
   }
  }
  const gift=n=>n>won?0:still||n<=known?1:clamp((t-start-LIGHT.from-(n-known-1)*1.2)/SEALS.grow)   // new ones appear one after the other
  gifts(c,t,X,Y,gift,still)
  // Remembered only once he has seen it: a card over the map or a quick look away must not use up the lighting.
  if(!kept&&front>=to&&gift(won||1)>=(won?1:0)){kept=true;keep(to);try{localStorage.setItem(sealKey,String(won))}catch{}}
  const mist=bank(),calm=1-(1-SEALS.calm)*gift(5)
  MIST.forEach((m,i)=>{
   const run=still?.4:(t/Math.abs(m.cross)+i*.37)%1,breath=still?.6:.5+.5*Math.sin(t*tau/m.breath+i*1.9)
   for(const shift of [0,.5]){                       // two banks follow each other, so there is always one
    const u=(run+shift)%1,x=(m.cross>0?u:1-u)*(100+m.w)-m.w
    c.globalAlpha=(i<2?calm:1)*m.loud*(.25+.75*breath)*Math.min(1,Math.sin(Math.PI*u)*2.2)
    c.drawImage(mist,X(x),Y(m.y-m.h/2),X(m.w),Y(m.h))
   }
  })
  c.globalAlpha=1
  for(const l of lamps){
   if(l.at<=front)l.lit=still?1:Math.min(1,l.lit+gone/LIGHT.fade)
   lantern(c,X(l.x),Y(l.y),24*near(l.y),l.lit,still?1:1+LIGHT.flicker*(Math.sin(t*5.1+l.i*2)+Math.sin(t*8.3+l.i)))
  }
  if(!still){
   if(!birds&&t>=birdsAt){birds={t0:t,dir:Math.random()<.5?-1:1,y:9+Math.random()*9};caw(.9,birds.dir)}
   if(birds){
    const k=(t-birds.t0)/RAVENS.lasts
    if(k>=1){birds=null;birdsAt=t+between(RAVENS.rest)}
    else for(let i=0;i<3;i++){
     const x=X(birds.dir>0?-8+k*116:108-k*116)-birds.dir*[0,15,27][i],y=Y(birds.y+Math.sin(k*5)*1.5)+[0,7,-4][i],f=3.4*Math.sin(t*7+i*1.7)
     c.strokeStyle='#0f151cd9';c.lineWidth=1.6;c.lineCap='round';c.beginPath();c.moveTo(x-6.5,y+f);c.quadraticCurveTo(x-3,y-2.5,x,y);c.quadraticCurveTo(x+3,y-2.5,x+6.5,y+f);c.stroke()
    }
   }
  }
 }
 // What the seals gave back: the bell, a lantern on the water, one blossom, incense, a clear stair, the fleet at sunrise.
 function gifts(c,t,X,Y,gift,still){
  const s=X(100)/390,ink='#1b232d',m=still?0:1
  const put=(n,[x,y],f)=>{const g=gift(n);if(g>0){c.save();c.globalAlpha=g;c.translate(X(x),Y(y));c.scale(s,s);c.lineCap=c.lineJoin='round';f(g);c.restore()}}
  put(6,[62.5,20],g=>{                               // the first light behind the last gate
   c.scale(1.7,1);const l=c.createRadialGradient(0,0,4,0,0,74);l.addColorStop(0,'rgba(246,222,190,.62)');l.addColorStop(.4,'rgba(236,206,180,.26)');l.addColorStop(1,'rgba(236,206,180,0)');c.fillStyle=l;c.fillRect(-74,-74,148,148)
  })
  put(5,GIFT.stair,()=>{const l=c.createRadialGradient(0,0,2,0,0,52);l.addColorStop(0,'rgba(226,231,232,.34)');l.addColorStop(1,'rgba(226,231,232,0)');c.scale(.7,1.5);c.fillStyle=l;c.fillRect(-52,-52,104,104)})
  put(1,GIFT.bell,()=>{
   c.rotate(.07*Math.sin(t*1.1)*m);c.strokeStyle=ink;c.lineWidth=.9;c.beginPath();c.moveTo(0,-1);c.lineTo(0,3);c.stroke()
   c.fillStyle='#4d5a60';c.beginPath();c.moveTo(-2.6,4.4);c.quadraticCurveTo(0,1.6,2.6,4.4);c.lineTo(3.9,12.2);c.quadraticCurveTo(0,13.6,-3.9,12.2);c.closePath();c.fill();c.stroke()
   c.strokeStyle='#a9b3b4';c.lineWidth=.6;c.beginPath();c.moveTo(-3,7.2);c.lineTo(3,7.2);c.moveTo(-1.6,5);c.lineTo(-2.3,11);c.stroke()
  })
  put(2,[GIFT.boat[0]+4*Math.sin(t*.05)*m,GIFT.boat[1]],()=>{
   const bob=.7*Math.sin(t*.9)*m,l=c.createRadialGradient(0,0,0,0,0,24);l.addColorStop(0,'rgba(250,243,222,.7)');l.addColorStop(.4,'rgba(240,236,220,.24)');l.addColorStop(1,'rgba(240,236,220,0)')
   c.fillStyle=l;c.fillRect(-24,-24,48,48);c.fillStyle='rgba(250,243,222,.28)';for(let i=0;i<4;i++)c.fillRect(-4+i*.6+Math.sin(t*1.4+i)*m,7+i*3.2,8-i*1.4,1)   // its light on the water
   c.translate(0,bob);c.strokeStyle=ink;c.lineWidth=.9;c.fillStyle='#fcf5de';c.beginPath();c.moveTo(-4,-6);c.lineTo(4,-6);c.lineTo(3.4,3);c.lineTo(-3.4,3);c.closePath();c.fill();c.stroke()
   c.fillStyle='#4d5a60';c.beginPath();c.moveTo(-7,3);c.lineTo(7,3);c.quadraticCurveTo(4,6.4,0,6.4);c.quadraticCurveTo(-4,6.4,-7,3);c.fill();c.stroke()
  })
  put(3,GIFT.blossom,g=>{
   c.scale(.72*g,.72*g);c.fillStyle=SEALS.pink;c.strokeStyle='#8d4a5c';c.lineWidth=.45
   for(let i=0;i<5;i++){c.save();c.rotate(i*Math.PI*2/5+.3);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3.2,-1.6,-2.6,-5.2,0,-4.8);c.bezierCurveTo(2.6,-5.2,3.2,-1.6,0,0);c.fill();c.stroke();c.restore()}
   c.fillStyle='#f6e3c4';c.beginPath();c.arc(0,0,1.1,0,tau);c.fill()
  })
  put(3,GIFT.blossom,g=>{                             // now and then a petal falls
   const k=(t%19)/6;if(!m||k>1||g<1)return
   c.globalAlpha=Math.min(1,(1-k)*3,k*8);c.translate(k*16+5*Math.sin(k*9),k*46);c.rotate(k*7);c.fillStyle=SEALS.pink;c.beginPath();c.ellipse(0,0,2.1,1.2,0,0,tau);c.fill()
  })
  put(4,GIFT.smoke,()=>{
   c.fillStyle='#f3d9a8';c.beginPath();c.arc(0,-1,.9,0,tau);c.fill()
   for(let i=0;i<16;i++){const k=((m?t*.07:.3)+i/16)%1,x=(2+7*k)*Math.sin(k*5+t*.35*m)*k*1.6,r=1.8+5.5*k,l=c.createRadialGradient(x,-k*62,0,x,-k*62,r);l.addColorStop(0,'rgba(74,86,98,'+.5*(1-k)*Math.min(1,k*9)+')');l.addColorStop(1,'rgba(74,86,98,0)');c.fillStyle=l;c.fillRect(x-r,-k*62-r,2*r,2*r)}
  })
  GIFT.fleet.forEach(([x,y],i)=>put(6,[x+1.6*Math.sin(t*.06+i)*m,y],()=>{
   const z=[.9,.72,1.05][i];c.scale(z,z);c.rotate(.03*Math.sin(t*.8+i*2)*m);c.strokeStyle=ink;c.lineWidth=.8
   c.fillStyle='#c9cdc8';c.beginPath();c.moveTo(0,-15);c.quadraticCurveTo(8,-10,6.5,-2);c.lineTo(0,-2);c.closePath();c.fill();c.stroke()
   c.lineWidth=.4;c.beginPath();c.moveTo(0,-11);c.lineTo(5,-10);c.moveTo(0,-7);c.lineTo(6.6,-6.4);c.stroke()
   c.fillStyle='#39444d';c.lineWidth=.8;c.beginPath();c.moveTo(-8,-1);c.lineTo(9,-1);c.quadraticCurveTo(6,3.4,0,3.4);c.quadraticCurveTo(-5,3.4,-8,-1);c.fill();c.stroke()
  }))
 }
 // A paper lantern hanging from a bent post; (x, y) is the foot of the post, h its height, lit 0 to 1.
 function lantern(c,x,y,h,lit,flick){
  c.save();c.translate(x,y);c.scale(h/20,h/20);c.lineCap='round';c.lineJoin='round'
  if(lit>0){
   const g=c.createRadialGradient(5,-11.5,0,5,-11.5,20),a=LIGHT.glow*lit*flick
   g.addColorStop(0,'rgba(250,243,222,'+a*1.5+')');g.addColorStop(.35,'rgba(240,236,220,'+a*.6+')');g.addColorStop(1,'rgba(240,236,220,0)')
   c.fillStyle=g;c.fillRect(-15,-32,40,40)
  }
  c.strokeStyle='#1b232d';c.lineWidth=.95;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-1,-9,-.3,-17);c.quadraticCurveTo(.6,-20.5,5,-19.2);c.lineTo(5,-16.8);c.stroke()
  const mix=(a,b)=>Math.round(a+(b-a)*lit);c.fillStyle='rgb('+mix(84,252)+','+mix(95,245)+','+mix(106,222)+')'
  c.lineWidth=.75;c.beginPath();c.ellipse(5,-11.8,3.9,4.2,0,0,tau);c.fill();c.stroke()
  c.lineWidth=.35;c.globalAlpha=.55;c.beginPath();c.ellipse(5,-11.8,1.7,4.2,0,0,tau);c.stroke();c.globalAlpha=1                       // the ribs of the paper
  c.lineWidth=1.5;c.beginPath();c.moveTo(3.5,-16);c.lineTo(6.5,-16);c.moveTo(3.7,-7.6);c.lineTo(6.3,-7.6);c.stroke()
  c.lineWidth=.7;c.beginPath();c.moveTo(5,-7);c.lineTo(5,-4.4);c.stroke();c.restore()
 }
 // ---- Sound: the Underworld's hollow wind, bell and whispers, and a raven made here. `out` is the road's own volume in home-ui-v2.js. ----
 let ctx=null,out=null,buf=null,getting=false,wind=null,next={},cry=null
 const AT={bell:[[24.8,9]],whispers:[[43.1,5],[48.4,5]]}   // where the takes lie in the file (as in underworld-sound.js)
 function part(at,long,loud,side,loop){
  const s=ctx.createBufferSource(),g=ctx.createGain(),p=side&&ctx.createStereoPanner?ctx.createStereoPanner():null
  s.buffer=buf;g.gain.value=loud;s.connect(g);if(p){p.pan.value=side;g.connect(p);p.connect(out)}else g.connect(out)
  if(loop){s.loop=true;s.loopStart=at;s.loopEnd=at+long;s.start(0,at)}else s.start(0,at,long)
  return s
 }
 // Called again and again while the road is open and its sound is on.
 function hear(audio,gain){
  if(ctx!==audio||out!==gain){ctx=audio;out=gain;wind=null;cry=null;buf=null}
  if(!ctx||ctx.state!=='running')return
  if(!buf){
   if(getting)return
   getting=true;const mine=ctx
   fetch('art/sfx/underworld.m4a').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>mine.decodeAudioData(d,ok,no))).then(b=>{getting=false;if(mine===ctx)buf=b}).catch(()=>setTimeout(()=>{getting=false},8000))
   return
  }
  const now=ctx.currentTime
  if(!wind){wind=part(.25,24,SOUND.wind,0,true);for(const k in AT)next[k]=now+between(SOUND.first[k])}
  for(const k in AT)if(now>=next[k]){
   part(...AT[k][Math.floor(Math.random()*AT[k].length)],SOUND[k]*(.75+Math.random()*.4),(Math.random()<.5?-1:1)*(.3+Math.random()*.4));next[k]=now+between(SOUND.rest[k])
  }
 }
 // The road closes: the wind stops and the big sound leaves the memory.
 function quiet(){try{wind?.stop()}catch{};wind=null;buf=null}
 // Three hoarse calls, far away between the cliffs.
 function caw(after,side){
  if(!wind||ctx?.state!=='running')return
  if(!cry){
   const r=ctx.sampleRate,n=Math.ceil(r*2.6),d=(cry=ctx.createBuffer(1,n,r)).getChannelData(0),f=2*Math.sin(Math.PI*1250/r);let low=0,b1=0,b2=0,ph=0,top=0
   for(const [at,long] of [[0,.34],[.52,.36],[1.12,.44]])for(let i=0;i<long*r;i++){
    const u=i/r/long,pitch=(430+90*Math.sin(Math.PI*u)-70*u)*(1+.05*Math.sin(i/r*tau*61));ph+=pitch/r
    const raw=(ph%1*2-1)*(.62+.38*Math.sin(i/r*tau*73))+(Math.random()*2-1)*.45
    b2+=f*b1;b1+=f*(raw-b2-.42*b1);low+=(b1-low)*.32
    d[Math.floor(at*r)+i]+=low*Math.min(1,u*14)*Math.pow(1-u,.7)
   }
   for(const [late,share] of [[.13,.34],[.29,.22],[.47,.13]]){const k=Math.floor(late*r);for(let i=n-1;i>=k;i--)d[i]+=d[i-k]*share}
   for(const v of d)top=Math.max(top,Math.abs(v))
   for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/r*4)/top
  }
  const s=ctx.createBufferSource(),g=ctx.createGain(),soft=ctx.createBiquadFilter(),p=ctx.createStereoPanner?.()
  s.buffer=cry;s.playbackRate.value=.92+Math.random()*.12;soft.type='lowpass';soft.frequency.value=2100;g.gain.value=SOUND.raven
  s.connect(soft);soft.connect(g);if(p){p.pan.value=-.5*side;g.connect(p);p.connect(out)}else g.connect(out)
  s.start(ctx.currentTime+after)
 }
 return {ROUTE,STOPS,visit,walked,paint,hear,quiet,
  get state(){return {seals:won,lit:lamps.filter(l=>l.lit>=1).length,lanterns:lamps.length,passed:lamps.filter(l=>l.at<=to).length,echoes:echoes.map(e=>e.cell),soul:soul&&(soul.half?'half':'soul'),birds:!!birds,wind:!!wind}},
  show(what){if(what==='birds')birdsAt=0;else{forced=what;soul=null;soulAt=0}}}   // for tests and videos
})()
