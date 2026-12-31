// The look and life of the Spirit Road (the map with Wukong's real steps, drawn by `render` in home-ui-v2.js; Hayden, 2026-12-31: "make it
// feel alive without adding colour"): slow mist, pale lanterns that light as he passes and stay lit, faint figures of the spirits he has
// beaten, now and then a lost soul or a hooded pilgrim walking ahead (never named), ravens, and the sound of the place. Most of it must stay still.
// Two roads (ROADS): 0 to the Eastern Sea, 1 through the Underworld, across the drowned lake. `use(n)` changes over.
// Art: art/spirit-road/dusk.webp and lake.webp (Google Flow), figures-2.webp from tools/pack-road-spirits.js. route, stops and lanterns are
// traced on the painting in percent of it: a new painting needs them traced again. Test: tools/spirit-road-test.js
window.SpiritRoad=(()=>{
 // ===== SPIRIT ROAD TUNING ===== (seconds; strength 0 to 1)
 const MIST=[                                        // height on the picture, width and height in percent of it, seconds to cross, strength, seconds of a breath
  {y:21,w:120,h:17,cross:150,loud:.80,breath:46},    // hides the gate at the top now and then
  {y:39,w:130,h:12,cross:-110,loud:.55,breath:31},
  {y:57,w:110,h:9,cross:95,loud:.38,breath:27},
  {y:71,w:120,h:9,cross:-125,loud:.42,breath:35},
  {y:88,w:130,h:11,cross:105,loud:.40,breath:24}]
 const MIST_TILT=[3,5,8,11,14]                      // points each bank drifts on top of the road when the phone is tilted, far to near
 const LIGHT={from:.8,walk:4,fade:.9,glow:.62,flicker:.05}      // lanterns: wait after opening, time for all new ones, one lighting up, glow
 const ECHO={most:5,apart:.055,behind:.05,strength:.62}         // beaten spirits: how many, how far apart on the road, how far behind him
 const SOUL={first:[5,9],rest:[28,55],lasts:9,strength:.9,pilgrim:.4,pilgrimFirst:true}   // pilgrim: how often it is the hooded pilgrim
 const RAVENS={first:[14,22],rest:[50,95],lasts:13}
 const SOUND={wind:.085,bell:.10,whispers:.11,raven:.045,first:{bell:[3,6],whispers:[14,22]},rest:{bell:[26,48],whispers:[30,60]}}
 const SEALS={grow:5,pink:'#d98a9d',calm:.3}          // what each won seal leaves on the road for good: seconds to appear, the one blossom, how much mist stays above the stair
 const GIFT={bell:[16,87.2],lamp:[23.3,91.5],blossom:[25.2,56.1],smoke:[63,57.2],stair:[62,29],fleet:[[75.5,89.2],[80.5,88],[77,91.4]]}   // where, in percent of dusk.webp
 // The drowned lake: still water, so the mist lies flat and slow, more souls are about, and drops fall from the roof of the cave.
 const LAKE={mist:[{y:34,w:130,h:9,cross:-170,loud:.60,breath:41},{y:47,w:120,h:8,cross:140,loud:.55,breath:33},{y:68,w:130,h:9,cross:-150,loud:.45,breath:37},{y:92,w:130,h:9,cross:125,loud:.30,breath:29}],
  soul:{...SOUL,first:[3,6],rest:[12,26]},drops:[3.5,10],dropLasts:3.4,dropLoud:.035,
  water:[[12,90],[30,92],[44,86],[8,62],[52,79],[80,71],[84,63],[60,46],[24,57],[78,47],[46,72]],            // where a drop may land
  lily:'#b5453c',gate:[[80.6,84.4],[94.6,83.4]],bow:[50.6,85.3],
  afloat:[[42,79],[50.5,81],[36,82.5],[56,84],[28,77.5]],lilies:[[53.4,58.3],[60.4,57.2],[73.6,60.4]],pavilion:[53.4,34.2],
  windows:[[21.5,16.9],[23.6,17.9],[33.2,18],[19.6,17.7],[22.3,15.8],[36.4,20],[25.2,20]]}
 // The story's shapes in the mist (spirit-story.js): where the pilgrim and the ferryman wait (the ferryman in the gap of the bridge he broke), and that gap.
 const SHAPE={pilgrim:[17.4,92.6],ferryman:[32.5,90.6],ahead:.05,tall:1.25,dark:'#141c26',blur:2.2,loud:.86}
 const GAP={src:'art/spirit-story/no-bridge.webp',x:[22.852,40.219],y:[85.662,94.485],grow:5}
 const TALL=44                                       // height of a figure at the front of the picture, on the phone's screen
 // ===============================
 const ROADS=[{art:'dusk',key:'',route:[[1.5,97.5],[2.6,97.1],[4.2,96.4],[6.0,95.7],[7.9,95.0],[9.7,94.4],[11.4,93.9],[13.2,93.5],[15.0,93.2],[16.6,92.8],[17.9,92.5],[18.8,92.2],[19.3,92.0],[19.6,91.8],[20.2,91.6],[21.1,91.3],[22.6,90.9],[24.3,90.5],[26.3,90.0],[28.3,89.5],[30.3,89.0],[32.1,88.7],[34.1,88.3],[36.0,87.9],[38.0,87.6],[39.9,87.2],[41.7,86.8],[43.5,86.5],[45.3,86.1],[47.1,85.8],[49.0,85.4],[51.0,84.9],[53.0,84.5],[55.1,84.0],[57.1,83.5],[59.0,83.0],[60.9,82.5],[62.8,82.0],[64.6,81.5],[66.2,81.1],[67.7,80.6],[69.0,80.1],[70.2,79.7],[71.2,79.2],[72.1,78.8],[72.8,78.4],[73.2,78.0],[73.6,77.6],[73.7,77.3],[73.7,76.9],[73.5,76.5],[73.1,76.2],[72.6,75.8],[71.9,75.4],[71.0,75.0],[70.0,74.7],[68.8,74.4],[67.5,74.1],[66.0,73.9],[64.3,73.7],[62.7,73.5],[61.0,73.3],[59.2,73.2],[57.3,73.1],[55.4,73.0],[53.6,72.9],[51.7,72.6],[49.8,72.4],[48.0,72.0],[46.2,71.7],[44.4,71.4],[42.7,71.0],[41.0,70.7],[39.4,70.3],[37.9,69.9],[36.6,69.6],[35.5,69.2],[34.6,68.8],[33.8,68.5],[33.1,68.1],[32.7,67.7],[32.5,67.4],[32.5,67.0],[32.7,66.6],[33.1,66.3],[33.6,65.9],[34.4,65.5],[35.3,65.0],[36.3,64.6],[37.6,64.1],[38.9,63.7],[40.5,63.2],[42.4,62.7],[44.4,62.3],[46.3,61.8],[48.1,61.3],[49.7,60.9],[51.2,60.4],[52.6,60.0],[54.0,59.5],[55.4,59.1],[56.7,58.7],[58.0,58.4],[59.3,58.0],[60.5,57.7],[61.8,57.4],[63.1,57.2],[64.5,56.9],[65.8,56.7],[67.1,56.5],[68.2,56.2],[69.2,55.8],[70.2,55.5],[71.1,55.1],[71.8,54.7],[72.3,54.3],[72.6,53.9],[72.7,53.5],[72.5,53.1],[72.3,52.7],[71.8,52.3],[71.2,51.9],[70.4,51.5],[69.4,51.1],[68.4,50.8],[67.3,50.4],[66.1,50.1],[64.8,49.8],[63.5,49.5],[62.2,49.2],[60.9,49.0],[59.6,48.7],[58.2,48.4],[56.9,48.2],[55.8,47.9],[54.9,47.6],[54.4,47.4],[54.1,47.2],[54.0,46.9],[54.2,46.7],[54.5,46.4],[55.0,46.1],[55.9,45.7],[56.9,45.3],[57.9,45.0],[59.0,44.6],[60.3,44.2],[61.7,43.7],[63.1,43.3],[64.4,42.9],[65.5,42.6],[66.3,42.3],[66.9,42.1],[67.4,41.9],[67.8,41.6],[68.0,41.2],[68.1,40.7],[68.0,40.1],[67.9,39.4],[67.7,38.7],[67.5,37.9],[67.3,37.1],[67.1,36.3],[66.9,35.4],[66.7,34.4],[66.4,33.5],[66.0,32.6],[65.6,31.8],[65.1,30.9],[64.6,30.0],[64.1,29.1],[63.5,28.2],[63.0,27.3],[62.4,26.4],[61.9,25.5],[61.3,24.7],[60.8,23.9],[60.4,23.2],[59.9,22.6],[59.5,21.9],[59.2,21.4],[59.1,20.9],[59.0,20.5],[59.0,20.2],[59.0,19.9],[59.0,19.7]],
  stops:[.063,.133,.522,.669,.874,1],                // Pine Gate, Reed Crossing, Peach Hollow, Shrine of Rain, Cloud Stair, Eastern Sea
  lanterns:[[3.5,95.5],[41.5,84.9],[64.7,84.4],[77.3,76.9],[62.7,72.1],[42.6,75.1],[29.4,68.5],[45.8,60.4],[70.5,57.9],[75.1,52.8],[60.7,52.1],[51.4,46.8],[71.1,42.5],[69.8,35.0],[62.5,21.8]],
  mist:MIST,soul:SOUL,ravens:true,gifts},
 {art:'lake',key:'.2',route:[[96.9,97.8],[95.5,96.7],[93.5,95.2],[91.4,93.8],[89.5,92.4],[87.6,91.1],[85.7,89.9],[83.9,88.6],[82.1,87.4],[80.4,86.3],[79.1,85.5],[78.0,84.7],[76.6,83.9],[74.7,82.8],[72.6,81.7],[70.4,80.6],[68.2,79.7],[66.0,78.8],[64.0,78.1],[62.4,77.5],[61.0,77.0],[59.9,76.5],[58.9,75.8],[58.2,75.0],[57.4,74.3],[56.4,73.6],[55.4,73.0],[54.4,72.4],[53.6,72.0],[52.8,71.7],[52.1,71.5],[51.4,71.2],[50.8,71.1],[50.0,71.0],[49.1,70.9],[48.1,70.9],[47.1,70.9],[46.0,70.9],[45.0,71.0],[43.9,71.1],[42.7,71.2],[41.4,71.2],[40.2,71.2],[39.1,71.0],[38.0,70.7],[37.0,70.4],[36.0,70.0],[35.1,69.5],[34.3,69.0],[33.7,68.4],[33.3,67.8],[33.2,67.3],[33.3,66.7],[33.7,66.2],[34.3,65.7],[35.1,65.1],[36.2,64.6],[37.5,64.1],[39.1,63.6],[41.0,63.1],[43.0,62.6],[45.1,62.2],[47.3,61.7],[49.4,61.2],[51.3,60.8],[53.1,60.4],[54.8,59.9],[56.6,59.5],[58.3,59.1],[59.9,58.6],[61.3,58.1],[62.5,57.6],[63.5,57.0],[64.4,56.4],[65.0,55.8],[65.5,55.1],[66.0,54.6],[66.3,54.0],[66.5,53.5],[66.4,53.0],[66.1,52.5],[65.6,52.1],[65.0,51.6],[64.1,51.1],[63.1,50.7],[61.7,50.4],[60.2,50.1],[58.5,49.9],[56.7,49.6],[54.9,49.3],[53.0,49.0],[51.2,48.8],[49.4,48.5],[47.5,48.2],[45.7,47.8],[43.8,47.5],[42.0,47.1],[40.4,46.8],[38.9,46.5],[37.5,46.1],[36.2,45.7],[35.1,45.2],[34.3,44.8],[33.7,44.4],[33.4,44.1],[33.4,43.8],[33.5,43.4],[33.9,43.0],[34.6,42.6],[35.4,42.3],[36.5,42.0],[37.5,41.7],[38.4,41.4],[39.3,41.2],[40.2,40.9],[41.2,40.4],[42.1,39.9],[43.0,39.3],[43.8,38.8],[44.6,38.4],[45.2,37.9],[45.9,37.6],[46.5,37.3],[46.8,37.1],[46.7,36.9],[46.3,36.7],[45.7,36.6],[44.9,36.5],[44.0,36.3],[43.0,36.2],[41.9,36.0],[40.7,35.7],[39.8,35.5],[39.1,35.3],[38.5,35.1],[37.9,34.8],[37.2,34.2],[36.4,33.5],[35.6,32.7],[34.9,32.0],[34.2,31.3],[33.4,30.5],[32.4,29.7],[31.5,29.0],[30.6,28.3],[29.9,27.8],[29.3,27.3],[28.9,27.0],[28.8,26.7],[28.8,26.6],[29.1,26.3],[29.5,25.9],[30.1,25.5],[30.6,25.0],[31.2,24.6],[31.9,24.1],[32.2,23.7],[32.0,23.3],[31.6,22.9],[31.1,22.5],[30.5,22.2],[29.8,21.8],[29.3,21.5],[28.9,21.3],[28.7,21.0],[28.6,20.8]],
  stops:[0.073, 0.13, 0.286, 0.574, 0.836, 1.0],              // Ghost Gate, Old Ferry, Bridge of No Return, Isle of Graves, Homeward Pavilion, City of Darkness
  lanterns:[[82.7,95.8,1],[73.7,80.0],[67.8,83.1,1],[36.2,72.4,1],[36.7,68.4],[30.5,66.5,1],[43.0,62.6],[54.8,62.0,1],[64.7,54.6,1],[68.8,53.5],[58.5,49.1],[47.5,50.3,1],[38.4,45.7],[31.6,44.0,1],[38.4,41.3],[43.0,35.7],[36.7,32.4],[26.7,26.9,1],[31.7,22.2]],   // a third number: it leans to the left
  mist:LAKE.mist,soul:LAKE.soul,gifts:lakeGifts}]
 const FOES=['imp','ghost','shaman','demon','chief','briar','boar','antler','frost','crimson','white','black','ox','horse','registrar','ferryman'],SOULS=FOES.length,PILGRIM=SOULS+5   // places in figures-2.webp
 const CELL=130,FOOT=122,COLS=8,tau=Math.PI*2
 const between=([a,b])=>a+Math.random()*(b-a),clamp=x=>Math.max(0,Math.min(1,x))
 const near=y=>.42+.58*clamp((y-20)/72)              // things further up the picture are further away
 const sealKey='vow.road.seals'                      // how many seals he has seen on the road
 const key='vow.road.lit'                            // how far the lanterns burned last time
 // Where on the road each lantern stands.
 let R,seg,lamps,road=0
 function use(n){
  road=n;R=ROADS[n];seg=[0];for(let i=1;i<R.route.length;i++)seg.push(seg[i-1]+Math.hypot((R.route[i][0]-R.route[i-1][0])*1.094,(R.route[i][1]-R.route[i-1][1])*1.36))
  lamps=R.lanterns.map(([x,y,left],i)=>{
   let best=0,d=1e9;R.route.forEach((p,j)=>{const e=Math.hypot((p[0]-x)*1.094,(p[1]-y)*1.36);if(e<d){d=e;best=j}})
   return {x,y,left,at:seg[best]/seg[seg.length-1],i,lit:0}
  })
  soul=birds=start=null;echoes=[];rings=[]
 }
 let sheet=null,fog=null,start=null,last=0,from=0,to=0,front=0,soul=null,soulAt=0,seen=0,birds=null,birdsAt=0,echoes=[],won=0,known=0,kept=true,forced=null,tale=null,gap=0,hole=null,dim={},rings=[],ringAt=0
 function figures(){if(!sheet){sheet=new Image();sheet.src='art/spirit-road/figures-2.webp'}return sheet.naturalWidth?sheet:null}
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
 const keep=unit=>{try{localStorage.setItem(key+R.key,String(unit))}catch{}}
 // What the story has waiting on the road: {who, x: steps left, ready, at: his place on the road if not his own, bridge: is it whole}.
 function story(o){if(!tale)gap=+!o.bridge;tale=o}
 // He opens the road. unit: how far he is, 0 to 1; beaten: [{at: place on the road, who}], newest first; seals: how many he has won.
 function visit(unit,beaten,seals=0){
  won=seals;known=0;try{known=Math.min(won,+localStorage.getItem(sealKey+R.key)||0)}catch{}
  start=null;soul=null;birds=null;figures()
  let old=0;try{old=+localStorage.getItem(key+R.key)||0}catch{}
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
 function paint(c,{t,W,H,unit,at,still,tilt=0}){
  const X=x=>x*W/100,Y=y=>y*H/100
  if(start===null){start=last=t;soulAt=t+between(R.soul.first);ringAt=t+between(LAKE.drops);birdsAt=t+between(RAVENS.first);seen=0}
  const art=figures(),gone=t-last;last=t
  front=still?to:from+(to-from)*clamp((t-start-LIGHT.from)/LIGHT.walk)
  function figure(cell,x,y,alpha,flip){
   if(!art||alpha<=.01)return
   const h=TALL*near(y)/90*CELL
   c.save();c.globalAlpha=Math.min(1,alpha);c.translate(X(x),Y(y));if(flip)c.scale(-1,1)
   c.drawImage(art,cell%COLS*CELL,Math.floor(cell/COLS)*CELL,CELL,CELL,-h/2,-h*FOOT/CELL,h,h);c.restore()
  }
  if(!road&&(tale&&!tale.bridge||gap>0)){               // the ferryman's work: until he lets go there is only water
   if(!hole){hole=new Image();hole.src=GAP.src}
   if(tale&&!tale.bridge)gap=1;else if(still)gap=0;else if(t-start>LIGHT.from)gap=Math.max(0,gap-gone/GAP.grow)
   if(hole.naturalWidth&&gap>0){c.globalAlpha=gap;c.drawImage(hole,X(GAP.x[0]),Y(GAP.y[0]),X(GAP.x[1]-GAP.x[0]),Y(GAP.y[1]-GAP.y[0]));c.globalAlpha=1}
  }
  echoes.forEach((e,i)=>{
   const [x,y]=at(e.at),breath=still?.8:.72+.28*Math.sin(t*.55+i*2.1)
   figure(e.cell,Math.max(6,Math.min(94,x+e.side*5.5*near(y))),y-.6,ECHO.strength*breath,e.side>0)
  })
  if(!still){
   if(!soul&&t>=soulAt){
    const pilgrim=unit<.86&&(forced?forced==='pilgrim':seen===0&&SOUL.pilgrimFirst||Math.random()<SOUL.pilgrim)
    seen++;soul={pilgrim,t0:t,at:pilgrim?unit+.05:.1+Math.random()*.72,cell:SOULS+Math.floor(Math.random()*5),dir:Math.random()<.5?-1:1}
   }
   if(soul){
    const k=(t-soul.t0)/SOUL.lasts,alpha=SOUL.strength*clamp(k*5)*clamp((1-k)*3)
    if(k>=1){soul=null;soulAt=t+between(R.soul.rest)}
    else if(soul.pilgrim){const [x,y]=at(Math.min(.98,soul.at+k*.085));figure(PILGRIM+Math.floor(t*3.2)%4,x,y,alpha*1.15)}
    else{const [x,y]=at(soul.at);figure(soul.cell,x+soul.dir*(k-.5)*24*near(y),y-1+Math.sin(t*1.3)*.25,alpha,soul.dir>0)}
   }
  }
  const gift=n=>n>won?0:still||n<=known?1:clamp((t-start-LIGHT.from-(n-known-1)*1.2)/SEALS.grow)   // new ones appear one after the other
  R.gifts(c,t,X,Y,gift,still)
  // Remembered only once he has seen it: a card over the map or a quick look away must not use up the lighting.
  if(!kept&&front>=to&&gift(won||1)>=(won?1:0)){kept=true;keep(to);try{localStorage.setItem(sealKey+R.key,String(won))}catch{}}
  const mist=bank(),calm=road?1:1-(1-SEALS.calm)*gift(5)
  if(road&&!still)drops(c,t,X,Y)
  R.mist.forEach((m,i)=>{
   const run=still?.4:(t/Math.abs(m.cross)+i*.37)%1,breath=still?.6:.5+.5*Math.sin(t*tau/m.breath+i*1.9)
   for(const shift of [0,.5]){                       // two banks follow each other, so there is always one
    const u=(run+shift)%1,x=(m.cross>0?u:1-u)*(100+m.w)-m.w
    c.globalAlpha=(i<2?calm:1)*m.loud*(.25+.75*breath)*Math.min(1,Math.sin(Math.PI*u)*2.2)
    c.drawImage(mist,X(x)+tilt*(MIST_TILT[i]||0),Y(m.y-m.h/2),X(m.w),Y(m.h))
   }
  })
  c.globalAlpha=1
  if(tale?.who)shape(c,t,X,Y,at,unit,still)
  for(const l of lamps){
   if(l.at<=front)l.lit=still?1:Math.min(1,l.lit+gone/LIGHT.fade)
   lantern(c,X(l.x),Y(l.y),24*near(l.y),l.lit,still?1:1+LIGHT.flicker*(Math.sin(t*5.1+l.i*2)+Math.sin(t*8.3+l.i)),l.left)
  }
  if(!still&&R.ravens){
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
 // The shape waiting in the mist: a dark, soft outline, with the steps left above it.
 function shape(c,t,X,Y,at,unit,still){
  const art=figures();if(!art)return
  const who=tale.who,cell=who==='pilgrim'?PILGRIM:FOES.indexOf(who),boat=who==='ferryman'&&!tale.ahead,spot=tale.ahead?at(Math.min(.97,unit+SHAPE.ahead)):SHAPE[who]
  if(!dim[who]){                                     // painted once: many faint copies make it soft (iPhones have no blur here)
   const o=dim[who]=document.createElement('canvas');o.width=o.height=CELL+20;const g=o.getContext('2d');g.globalAlpha=.3
   for(let i=0;i<9;i++)g.drawImage(art,cell%COLS*CELL,Math.floor(cell/COLS)*CELL,CELL,CELL,10+(i?Math.cos(i*tau/8)*SHAPE.blur:0),10+(i?Math.sin(i*tau/8)*SHAPE.blur:0),CELL,CELL)
   g.globalAlpha=1;g.globalCompositeOperation='source-atop';g.fillStyle=SHAPE.dark;g.fillRect(0,0,o.width,o.height)
  }
  const [px,py]=spot,s=X(100)/390,x=X(px),y=Y(py),k=TALL*SHAPE.tall*near(py)/90,breath=still?1:.88+.12*Math.sin(t*.8),sway=boat&&!still?Math.sin(t*.7)*.8:0
  c.save();c.translate(x,y+sway)
  if(boat){                                          // his boat and its lamp
   const l=c.createRadialGradient(19*s,-9*s,0,19*s,-9*s,17*s);l.addColorStop(0,'rgba(250,238,208,.75)');l.addColorStop(.35,'rgba(244,232,206,.25)');l.addColorStop(1,'rgba(240,236,220,0)')
   c.fillStyle=SHAPE.dark;c.globalAlpha=.85*breath;c.beginPath();c.moveTo(-23*s,-5*s);c.quadraticCurveTo(0,1*s,25*s,-7*s);c.quadraticCurveTo(17*s,5*s,2*s,5*s);c.quadraticCurveTo(-15*s,5*s,-23*s,-5*s);c.fill()
   c.globalAlpha=1;c.fillStyle=l;c.fillRect(0,-28*s,38*s,38*s);c.fillStyle='#fcf1d2';c.fillRect(17.4*s,-11.5*s,3.2*s,4.6*s)
  }
  c.globalAlpha=SHAPE.loud*breath;const w=(CELL+20)*k;c.drawImage(dim[who],-w/2,-(FOOT+10)*k+(boat?1.5*s:0),w,w);c.restore()
  const mist=bank();c.globalAlpha=.8*breath;c.drawImage(mist,x-34*s,y-5*s+(boat?4*s:0),68*s,15*s);c.globalAlpha=1
  if(tale.x>0||tale.rest){                           // the steps left, or he is asleep
   const text=tale.rest?'Tomorrow':tale.x.toLocaleString('en-AU')+(tale.x===1?' step away':' steps away');c.save();c.font="400 "+15*s+"px 'Wukong Wei',serif";c.textAlign='center';c.textBaseline='middle'
   const tw=c.measureText(text).width+18*s,ty=y-(TALL*SHAPE.tall*near(py))-16*s,tx=Math.max(tw/2+22,Math.min(X(100)-tw/2-22,x+8*s))
   c.fillStyle='#dfe0dbe6';c.beginPath();c.moveTo(tx-tw/2+11*s,ty-11*s);c.arcTo(tx+tw/2,ty-11*s,tx+tw/2,ty+11*s,11*s);c.arcTo(tx+tw/2,ty+11*s,tx-tw/2,ty+11*s,11*s);c.arcTo(tx-tw/2,ty+11*s,tx-tw/2,ty-11*s,11*s);c.arcTo(tx-tw/2,ty-11*s,tx+tw/2,ty-11*s,11*s);c.fill()
   c.fillStyle='#1c232c';c.fillText(text,tx,ty+.5*s);c.restore()
  }
 }
 // What the seals gave back: the bell, the ferryman's lantern on his bridge, one blossom, incense, a clear stair, the fleet at sunrise.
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
  put(2,GIFT.lamp,()=>{                              // the ferryman's lantern, on the first post of the bridge
   const l=c.createRadialGradient(6,-13,0,6,-13,26);l.addColorStop(0,'rgba(250,238,208,.55)');l.addColorStop(.4,'rgba(244,232,206,.2)');l.addColorStop(1,'rgba(240,236,220,0)');c.fillStyle=l;c.fillRect(-20,-39,52,52)
   lantern(c,0,0,23,1,still?1:1+LIGHT.flicker*Math.sin(t*5.7))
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
 // Rings on the still water where a drop fell.
 function drops(c,t,X,Y){
  if(t>=ringAt){const [x,y]=LAKE.water[Math.floor(Math.random()*LAKE.water.length)];rings.push({x:x+Math.random()*6-3,y:y+Math.random()*2-1,t});ringAt=t+between(LAKE.drops);drip((x-50)/70)}
  rings=rings.filter(r=>t-r.t<LAKE.dropLasts)
  for(const r of rings)for(const late of [0,.45]){
   const k=(t-r.t-late)/(LAKE.dropLasts-.45);if(k<=0||k>=1)continue
   const w=(3+24*Math.sqrt(k))*near(r.y)*X(100)/390;c.strokeStyle='rgba(214,224,230,'+.5*(1-k)*(1-k)+')';c.lineWidth=1;c.beginPath();c.ellipse(X(r.x),Y(r.y),w,w*.27,0,0,tau);c.stroke()
  }
 }
 // What the seals of the lake give back: lamps at the gate, a lamp in the ferry, soul lanterns afloat, three red lilies, a light in the pavilion, the windows of the city.
 function lakeGifts(c,t,X,Y,gift,still){
  const s=X(100)/390,ink='#141b24',m=still?0:1
  const put=(n,[x,y],f)=>{const g=gift(n);if(g>0){c.save();c.globalAlpha=g;c.translate(X(x),Y(y));c.scale(s,s);c.lineCap=c.lineJoin='round';f(g);c.restore()}}
  const glow=(r,a,x=0,y=0)=>{const l=c.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'rgba(250,240,214,'+a+')');l.addColorStop(.35,'rgba(240,232,212,'+a*.4+')');l.addColorStop(1,'rgba(240,232,212,0)');c.fillStyle=l;c.fillRect(x-r,y-r,2*r,2*r)}
  const paper=(w,h)=>{c.fillStyle='#fcf5de';c.strokeStyle=ink;c.lineWidth=.8;c.beginPath();c.ellipse(0,0,w,h,0,0,tau);c.fill();c.stroke();c.lineWidth=1.3;c.beginPath();c.moveTo(-w*.45,-h);c.lineTo(w*.45,-h);c.moveTo(-w*.45,h);c.lineTo(w*.45,h);c.stroke()}
  const shine=(y,n,w)=>{c.fillStyle='rgba(250,243,222,.30)';for(let i=0;i<n;i++){const v=w*(1-i/n*.6);c.fillRect(-v/2+Math.sin(t*1.3+i*1.7)*m,y+i*2.8,v,1)}}
  put(6,[27,18.6],()=>{c.scale(1.7,1);glow(40,.34)})
  put(6,[28.6,20],()=>glow(15,.7))
  LAKE.windows.forEach(([x,y],i)=>put(6,[x,y],g=>{c.globalAlpha=g*(.75+.25*Math.sin(t*.7+i*2.3)*m);glow(6,.6);c.fillStyle='#fbe9bd';c.fillRect(-1,-1.2,2,2.4)}))
  put(5,LAKE.pavilion,g=>{c.globalAlpha=g*(.93+.07*Math.sin(t*2.3)*m);glow(38,.62);c.fillStyle='#fdf0c9';c.beginPath();c.arc(0,-1,1.7,0,tau);c.fill()})
  put(5,[LAKE.pavilion[0]+4,45],()=>shine(0,5,13))
  LAKE.gate.forEach((p,i)=>put(1,p,()=>{c.rotate(.06*Math.sin(t*1.1+i)*m);c.strokeStyle=ink;c.lineWidth=.7;c.beginPath();c.moveTo(0,-1);c.lineTo(0,3);c.stroke();c.translate(0,7.4);glow(19,.7);paper(3.1,3.9)}))
  put(2,LAKE.bow,()=>{glow(26,.62);shine(14,5,9);c.strokeStyle=ink;c.lineWidth=1.1;c.beginPath();c.moveTo(-1.4,9);c.lineTo(-1.4,-6);c.lineTo(1,-6);c.stroke();c.translate(1,-.6);paper(2.9,3.7)})
  LAKE.afloat.forEach(([x,y],i)=>put(3,[x+2.2*Math.sin(t*.045+i*2)*m,y+.35*Math.sin(t*.07+i)*m],()=>{      // small lights the dead let go
   const z=.72+.07*(i%3);c.scale(z,z);c.translate(0,.5*Math.sin(t*.9+i*1.8)*m);glow(20,.6);shine(5,4,8)
   c.strokeStyle=ink;c.lineWidth=.9;c.fillStyle='#fcf5de';c.beginPath();c.moveTo(-3.4,-6);c.lineTo(3.4,-6);c.lineTo(2.8,1.6);c.lineTo(-2.8,1.6);c.closePath();c.fill();c.stroke()
   c.fillStyle='#46525c';c.beginPath();c.moveTo(-6,1.6);c.quadraticCurveTo(0,6,6,1.6);c.closePath();c.fill();c.stroke()
  }))
  LAKE.lilies.forEach((p,i)=>put(4,p,g=>{                                                            // the only colour of this road
   const z=(.95+.15*(i%2))*g;c.scale(z,z);c.rotate(.04*Math.sin(t*.8+i*2)*m);c.strokeStyle='#1c2628';c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-1.2,-7,0,-13);c.stroke()
   c.translate(0,-13);c.strokeStyle=LAKE.lily
   for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.42,x=Math.cos(a),y=Math.sin(a);c.lineWidth=1.05;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*3.6,y*5.6,x*6.2+Math.sign(k-3)*.6,y*5.2+.5);c.stroke()}   // petals, a round head
   for(let k=0;k<6;k++){const a=-Math.PI/2+(k-2.5)*.4;c.lineWidth=.35;c.beginPath();c.moveTo(0,-1);c.lineTo(Math.cos(a)*7.6,Math.sin(a)*8.4);c.stroke()}                                                     // long threads
  }))
 }
 // A paper lantern hanging from a bent post; (x, y) is the foot of the post, h its height, lit 0 to 1.
 function lantern(c,x,y,h,lit,flick,left){
  c.save();c.translate(x,y);c.scale(left?-h/20:h/20,h/20);c.lineCap='round';c.lineJoin='round'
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
 // A drop falling into still water, with one echo from the cave's walls.
 function drip(side){
  if(!wind||ctx?.state!=='running')return
  const now=ctx.currentTime+.02,pitch=760+Math.random()*420,p=ctx.createStereoPanner?.();if(p){p.pan.value=side*.7;p.connect(out)}
  for(const [late,loud] of [[0,1],[.23,.34],[.41,.14]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),a=now+late;o.frequency.setValueAtTime(pitch*.62,a);o.frequency.exponentialRampToValueAtTime(pitch*1.5,a+.055)
   g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(LAKE.dropLoud*loud,a+.006);g.gain.exponentialRampToValueAtTime(.0001,a+.17);o.connect(g);g.connect(p||out);o.start(a);o.stop(a+.2)
  }
 }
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
 use(0)
 return {ROADS,use,visit,story,walked,paint,hear,quiet,
  get state(){return {road,rings:rings.length,seals:won,lit:lamps.filter(l=>l.lit>=1).length,lanterns:lamps.length,passed:lamps.filter(l=>l.at<=to).length,echoes:echoes.map(e=>e.cell),soul:soul&&(soul.pilgrim?'pilgrim':'soul'),birds:!!birds,gap,tale,wind:!!wind}},
  show(what){if(what==='birds')birdsAt=0;else{forced=what;soul=null;soulAt=0}}}   // for tests and videos
})()
