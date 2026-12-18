// Mount Lingtai Fangcun. The scene borrows Level 1's quest dispatcher and art.
// Keep the active map and route references stable for follow, HUD and overlays.
const lingtai=(()=>{
 const spec=LingtaiInterlude,layout=spec.MAP_LAYOUT,L=layout.landmarks
 const {width,height}=layout.bounds
 const pt=(x,y)=>({x,y})
 const bridge=[pt(365,680),pt(481,584)]
 const path=[layout.spawn,L.woodcutter,...bridge,pt(515,565),L.cavernGate,pt(639,525),L.yard,pt(930,439),L.backGate,pt(1060,320),L.shrine]
 const overlook=[path[10],pt(1158,382),L.departure]
 const dummies=[712,787,862].map((x,i)=>({x,y:419,i}))
 const offers=[pt(585,553),pt(884,488),pt(1056,331)]
 const lamps=[],props=[],blocks=[]
 const top=[[0,710],[160,644],[297,563],[376,596],[464,417],[590,384],[757,327],[885,334],[970,228],[1110,85],[1330,144],[1400,210]]
 const bottom=[[0,951],[130,911],[200,868],[307,804],[376,767],[464,689],[545,691],[689,621],[896,613],[975,550],[1130,512],[1277,508],[1400,450]]
 function edgeAt(points,x){
  const i=points.findIndex(p=>p[0]>=x)
  if(i<=0)return points[i===0?0:points.length-1][1]
  const [a,b]=points[i-1],[u,v]=points[i]
  return b+(x-a)/(u-a)*(v-b)+Math.sin(x*.074)*3+Math.cos(x*.144)*2
 }
 function put(key,x,y,size,radius=0,flip=false){
  const p={key,x,y,size,flip}
  props.push(p)
  if(key==='lantern'||key==='env_stonelantern')lamps.push(p)
  if(radius)blocks.push({x,y:y-5,radius})
 }
 function solid(x,y){
  if(x<45||x>width-45||y<60||y>height-46)return true
  if(x>376&&x<465)return Math.abs(y-680+(x-365)*96/116)>30
  if(y<edgeAt(top,x)+16||y>edgeAt(bottom,x)-20)return true
  if(x>=466&&x<653&&y<500-(Math.abs(x-560)*.12))return true
  if(x>655&&x<948&&(Math.abs(y-364)<8||(Math.abs(y-565)<8&&(x<759||x>804))))return true
  return blocks.some(p=>(x-p.x)**2+(y-p.y)**2<p.radius**2)
 }
 for(const d of dummies)put(d.i===1?'dummy2':'dummy',d.x,d.y,65,18)
 put('rack',675,417,51,14)
 put('gong',908,394,53,13)
 put('table',843,548,42,22)
 put('cavern',560,521,176)
 put('gate',978,297,112,32)
 put('pavilion',1140,171,133,29)
 put('signpost',1220,414,52,14)
 put('log',305,648,43,18)
 put('firewood',273,658,30)
 put('env_stele',510,545,47)
 put('basin',720,510,35)
 put('incense',615,519,33)
 for(const [x,y] of [[189,736],[341,650],[482,551],[644,554],[944,311],[1018,307],[1087,177],[1199,172],[1266,415]])put('env_stonelantern',x,y,49,10)
 for(const [x,y,s] of [[136,687,139],[228,635,96],[357,591,154],[478,460,115],[714,339,117],[949,269,101],[1016,210,128],[1299,226,132],[1313,455,105],[583,666,102],[95,850,161]]){
  put('env_redpine',x,y,s,23,x%2===1)
  put('env_mossboulder',x-27,y+9,38,17)
 }
 put('cherry',823,362,117,15)
 put('cherry',1283,366,107,16,true)
 put('shrine',1263,380,73,23)
 for(const [x,y] of [[162,828],[311,774],[530,636],[643,602],[787,588],[929,573],[1051,511],[1193,477],[288,597],[1333,203]]){
  put('env_juniper',x+18,y,35)
  put('fernrock',x-17,y+2,27)
 }
 for(const [x,y] of [[236,804],[359,741],[284,615],[495,645],[514,507],[623,580],[673,539],[878,557],[941,455],[1056,257],[1223,298],[1255,447]]){
  put('pinkflowers',x,y,22);put('silvergrass',x-19,y-2,22)
 }
 props.sort((a,b)=>a.y-b.y)
 function place(r,p){
  r.x=r.px=p.x;r.y=r.py=p.y;r.walk=0;r.face=1;r.travel={}
  r.action='';r.nearNpc=null;r.notice=r.zoneUntil=0;r.offered=null;r.slideSide=0
  r.localGoal=r.localPath=r.localJob=r.trial=r.dummyTarget=null
  r.lastStepX=r.lastStepY=null;r.stepPrints=[];r.stepSparks=[]
  drag=null;keys.clear()
 }
 function enter(r,saved){
  const m=r.land,k=m.route
  r.home={map:{...m},route:{...k},stops:r.stops,pin:r.pin,roamers:r.roamers}
  r.stops=r.pin=r.roamers=null
  r.subzone=layout.id
  const nodes=m.nodes.slice(),shrines=m.shrines.slice()
  const shrine={...shrines[2],...L.shrine,title:L.shrine.label}
  shrines[2]=shrine
  const localOffers=k.offers.slice()
  for(const [i,p] of [L.yard,L.backGate,shrine].entries()){
   nodes[i+5]={...p,pack:[],region:0};localOffers[i+5]=offers[i]
  }
  Object.assign(k,{offers:localOffers,guide:offers[0],yard:L.yard,dummies,gate:L.backGate,training:[],door:[],shrine:[]})
  Object.assign(m,{nodes,shrines,tiles:new Map(),render,solid,wild:null,folk:null})
  const valid=saved&&Number.isFinite(saved.px)&&Number.isFinite(saved.py)&&!solid(saved.px,saved.py)
  place(r,valid?pt(saved.px,saved.py):layout.spawn)
  $('arenaTitle').textContent=layout.name
 }
 function home(r){
  if(r.home){
   r.returnedFromLingtai=true
   const {map,route,stops,pin,roamers}=r.home
   Object.assign(map.route,route)
   Object.assign(r.land,map)
   Object.assign(r,{stops,pin,roamers,home:null,subzone:null})
   for(const n of r.land.nodes.slice(0,8))n.pack=[]
  }
  const m=r.land,k=m.route,p=k.scout
  const landing=[pt(p.x-58,p.y+24),pt(p.x+42,p.y+28),p].find(o=>!m.solid(o.x,o.y))||p
  place(r,landing);$('arenaTitle').textContent=locationName()
 }
 function transition(r){
  if(!r.land.route||(r.wave!==5&&r.wave!==8))return
  const isReplay=!!mountainReplay||freeMode
  const change=spec.checkTransition(r.wave-1,r.wave,isReplay)
  if(!change.swap)return
  const visited=!!r.home
  if(change.subzone===layout.id)enter(r)
  else if(change.returnPoint==='scout')home(r)
  r.journeyCard=(visited||r.subzone)?change.card:null
 }
 function showCard(r,reward=''){
  const card=r.journeyCard
  if(!card)return false
  r.journeyCard=null;active=false;drag=null;keys.clear();deck();paint()
  const away=card.targetSubzone===layout.id
  panel.innerHTML='<div class="journeyCard"><small>'+(away?'MOUNT LINGTAI FANGCUN':'SHRINE TRIAL · COMPLETE')+'</small><h2>'+esc(card.title)+'</h2><canvas width="600" height="202" aria-hidden="true"></canvas><p>'+esc(card.caption)+'</p>'+(reward?'<b>'+esc(reward)+'</b>':'')+'<button class="gold" onclick="startFight()">'+(away?'Climb the stone steps':'Find Monkey Scout')+'</button></div>'
  // Reuse the living player sprite and raft drawing. The blueprint's two
  // storyboard WebPs are not shipped with Wukong 23.
  const g=panel.querySelector('canvas').getContext('2d')
  g.scale(2,2)
  const sky=g.createLinearGradient(0,0,0,101)
  sky.addColorStop(0,away?'#87c6cc':'#544d82');sky.addColorStop(.72,away?'#ffe4aa':'#ffb583');sky.addColorStop(1,'#96c5bd')
  g.fillStyle=sky;g.fillRect(0,0,300,101)
  g.fillStyle='#fff4c9';g.beginPath();g.arc(218,29,16,0,7);g.fill()
  for(let i=0;i<3;i++){
   g.fillStyle=['#68849377','#455d7177','#274e56bb'][i]
   g.beginPath();g.moveTo(0,102)
   for(let x=0;x<=300;x++)g.lineTo(x,46+i*17+Math.sin(x*.05+i*4)*11+Math.cos(x*.13+i)*4+Math.sin(x*.34)*1.4)
   g.lineTo(300,102);g.fill()
  }
  g.globalAlpha=.6;art(g,1,66,88,135,82);g.globalAlpha=1
  if(away){
   g.fillStyle='#437b85';g.fillRect(0,73,300,28)
   for(let j=0;j<42;j++){g.fillStyle='#ffe6a577';g.fillRect(j*71%300,74+j*13%26,8+j%8,1)}
  }else{
   for(let j=0;j<26;j++){
    g.fillStyle='#fff4cfcc';g.beginPath();g.arc(31+5*j,72+Math.sin(j*.46)*6,3+j*.42,0,7);g.fill()
   }
  }
  // Game sprite helpers use the main canvas. Copy just the vignette and
  // restore the world immediately, without retaining a second animation loop.
  c.save();c.beginPath();c.rect(0,0,128,104);c.clip();c.clearRect(0,0,128,104)
  if(away)drawRaft({...r,px:200,py:0},pt(64,83),0,true)
  heroSprite({...r,x:64,y:away?61:49,face:1,walk:0})
  c.restore();g.drawImage(canvas,0,0,256,208,86,0,128,104);paint()
  return true
 }
 // Local navigation is bounded. Compute once per Follow tap, never per frame.
 function follow(r,q){
  const a=r.travel
  if(a.target!==q.point||!a.path){
   const start=pt(r.px,r.py)
   // Approach the bridge along its centre, even if Follow is pressed mid-span.
   const [left,right]=bridge
   const cross=start.x<465&&q.point.x>right.x
   const entry=cross&&start.x<left.x?left:cross?right:q.point
   const queue=[start],seen=new Set([Math.round(r.px)*1024+Math.round(r.py)])
   let found=start,best=dist(start,entry)
   for(let i=0;i<queue.length&&best>20;i++){
    const from=queue[i]
    for(const [dx,dy] of [[18,0],[0,-18],[-18,0],[0,18],[18,-18],[18,18],[-18,18],[-18,-18]]){
     const x=from.x+dx,y=from.y+dy,id=Math.round(x)*1024+Math.round(y)
     if(seen.has(id)||solid(x,y)||solid(x-dx/2,y-dy/2))continue
     const p={x,y,from};seen.add(id);queue.push(p)
     const d=dist(p,entry)
     if(d<best){found=p;best=d}
    }
   }
   a.path=[]
   for(let p=found;p!==start;p=p.from)a.path.push(pt(p.x,p.y))
   a.path.reverse()
   if(cross){
    if(entry===left)a.path.push(left)
    a.path.push(right)
   }else a.path.push(q.point)
   a.target=q.point
  }
  while(a.path.length>1&&inReach(r,a.path[0],6))a.path.shift()
  if(a.path[0]===bridge[1]&&inReach(r,bridge[1],6)){
   a.path=null
   return follow(r,q)
  }
  return a.path[0]
 }
 // Sheet order is cavern, distant peaks, cliff and pavilion. Feet, terrain and
 // collision are in world units. Only the decorative distant layer sits below.
 const sheet=new Image()
 sheet.onload=()=>{if(typeof run!=='undefined'&&run?.subzone){run.land.tiles.clear();paint()}}
 sheet.src='art/lingtai.png'
 function art(g,i,x,y,w,h,flip=false){
  if(!sheet.naturalWidth)return
  g.save();g.translate(x,y);if(flip)g.scale(-1,1)
  g.drawImage(sheet,i%2*768,Math.floor(i/2)*512,768,512,-w/2,-h,w,h)
  g.restore()
 }
 function item(g,o,x,y){
  if(o.key==='cavern'||o.key==='pavilion'){
   const arch=o.key==='cavern'
   art(g,arch?0:3,x+(arch?-12:-16),y+10,o.size*1.5,o.size)
  }else if(o.key==='basin'||o.key==='incense'){
   const bronze=o.key==='incense'
   g.save();g.translate(x,y)
   g.lineWidth=3;g.strokeStyle=bronze?'#634528':'#737348'
   if(!bronze){
    g.beginPath();g.moveTo(11,-10);g.lineTo(11,-32);g.lineTo(-2,-28);g.stroke()
    g.strokeStyle='#bcecf1';g.lineWidth=1.3;g.beginPath();g.moveTo(-2,-28);g.lineTo(-2,-10);g.stroke()
   }else{
    for(const i of [-1,0,1]){
     g.lineWidth=1.6;g.beginPath();g.moveTo(i*2,-11);g.lineTo(5*i,-28);g.stroke()
     g.fillStyle='#f5a54b';g.fillRect(5*i-1,-29,2,2)
    }
   }
   for(const [dy,rx,ry,color] of [[-5,15,6,'#403523'],[-9,16,7,bronze?'#99682f':'#898675'],[-12,16,6,bronze?'#e1b866':'#d0c8a8'],[-12,12,4,bronze?'#66472f':'#6ea7aa']]){
    g.fillStyle=color;g.beginPath();g.ellipse(0,dy,rx,ry,0,0,7);g.fill()
   }
   g.restore()
  }else sprite(g,o.key,x,y,o.size,o.flip)
 }
 function plankBridge(g){
  const [a,b]=bridge,len=dist(a,b)
  g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  for(let i=0;i<19;i++){
   const x=i*len/19
   g.fillStyle='#503524';g.fillRect(x,-26,8.6,52)
   g.fillStyle=i%3?'#ba8151':'#c9985f';g.fillRect(x+.5,-25,6.9,50)
   g.fillStyle='#ffdf916e';g.fillRect(x+1,-24,1,47)
   g.fillStyle='#684424';g.fillRect(x+3,-20,2,2);g.fillRect(x+3,19,2,2)
  }
  g.restore()
  for(const dy of [-30,30]){
   for(const offset of [0,13]){
    g.beginPath()
    g.moveTo(a.x,a.y+dy-31+offset);g.quadraticCurveTo(423,632+dy+2+offset,b.x,b.y+dy-31+offset)
    g.strokeStyle='#5f4027';g.lineWidth=3;g.stroke()
    g.strokeStyle='#d8b07a';g.lineWidth=1;g.stroke()
   }
   for(const o of bridge){
    g.fillStyle='#593725';g.fillRect(o.x-4,o.y+dy-39,9,42)
    g.fillStyle='#b37036';g.fillRect(o.x-3,o.y+dy-38,4,37)
    g.fillStyle='#e1bc83';g.fillRect(o.x-5,o.y+dy-34,11,5)
   }
  }
 }
 function terrace(g){
  const l=658,t=364,w=281,h=201
  g.save();g.translate(l,t)
  g.fillStyle='#5f5842';g.fillRect(-3,0,w+6,h+8)
  g.fillStyle='#c1ad80';g.fillRect(-2,-2,w+4,h+2)
  g.fillStyle=tex(g,'pine',.56)||'#b7b396';g.fillRect(0,0,w,h)
  for(let j=0;j<8;j++)for(let i=0;i<6;i++){
   const x=i*47,y=j*25
   g.fillStyle=['#fff7d157','#fff4cc66','#eff7e538','#dfc59377'][(i*11+j*7+i*j)%4]
   g.fillRect(x,y,46,24);g.strokeStyle='#786d525c';g.lineWidth=.9;g.strokeRect(x,y,47,25)
   g.fillStyle='#fffbe185';g.fillRect(x+1,y+1,45,1)
  }
  for(const [y,a,b] of [[0,0,w],[h,0,91],[h,153,w]]){
   g.fillStyle='#603a26';g.fillRect(a,y-21,b-a,6);g.fillRect(a,y-9,b-a,4)
   for(const x of [a,...Array.from({length:Math.floor((b-a-10)/39)},(_,i)=>a+39*(i+1)),b]){
    g.fillStyle='#4a3826';g.fillRect(x-4,y-28,9,31)
    g.fillStyle='#a66c3b';g.fillRect(x-3,y-26,5,26)
    g.fillStyle='#ddad62';g.fillRect(x-5,y-29,11,4)
   }
  }
  g.restore()
 }
 function render(X,Y){
  const tile=document.createElement('canvas');tile.width=tile.height=512
  const g=tile.getContext('2d');g.translate(-X,-Y)
  const sky=g.createLinearGradient(X,0,X,990)
  sky.addColorStop(0,'#ffe8ba');sky.addColorStop(.47,'#f1f0dd');sky.addColorStop(1,'#b2d0cd')
  g.fillStyle=sky;g.fillRect(X,Y,512,512)
  g.globalAlpha=.79
  for(const [x,y,w] of [[-85,792,648],[387,715,633],[795,467,595],[1198,342,548],[1530,563,578],[345,1093,781],[962,998,738],[1446,854,585]]){
   art(g,1,x,y,w,w*.74,x%2===0)
  }
  g.globalAlpha=1
  const rim=(a,b,offset=0)=>{
   g.beginPath()
   for(let x=a;x<=b;x+=2)g.lineTo(x,edgeAt(top,x))
   for(let x=b;x>=a;x-=2)g.lineTo(x,edgeAt(bottom,x)+offset)
   g.closePath()
  }
  for(const [a,b] of [[-60,376],[464,1500]]){
   for(const [pad,color] of [[31,'#858572'],[14,'#9b9068'],[7,'#827950']]){
    rim(a,b,pad);g.fillStyle=color;g.fill()
   }
   g.save();rim(a,b);g.clip()
   g.fillStyle=tex(g,'grass',.64)||'#aeb581';g.fillRect(X,Y,512,512)
   g.fillStyle='#c7bb7954';g.fillRect(X,Y,512,512)
   for(const o of props)if(o.size>90){
    const grad=g.createRadialGradient(o.x,o.y,0,o.x,o.y,97)
    grad.addColorStop(0,'#305038b8');grad.addColorStop(1,'#334b2c00')
    g.fillStyle=grad;g.fillRect(o.x-98,o.y-98,196,196)
   }
   const pine=tex(g,'pine',.56)||'#c6c7b2'
   for(const line of [path,overlook]){
    g.lineCap='round';g.lineJoin='round';g.beginPath()
    for(const p of line)g.lineTo(p.x,p.y)
    for(const [size,col] of [[92,'#76663330'],[81,'#a0926766'],[73,'#9e8966'],[68,pine],[68,'#ffe7ad6e']]){
     g.strokeStyle=col;g.lineWidth=size;g.stroke()
    }
   }
   for(const [p,rx,ry] of [[L.shrine,143,105],[L.departure,79,52]]){
    for(const [pad,colour] of [[8,'#58604444'],[4,'#99855c'],[0,pine],[0,'#ffe6ac50']]){
     g.beginPath();g.ellipse(p.x,p.y,rx+pad,ry+pad,0,0,7);g.fillStyle=colour;g.fill()
    }
   }
   for(const [i,j] of [[0,1],[3,4],[8,9],[10,11]]){
    const p=path[i],q=path[j]
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x))
    for(let s=4;s<dist(p,q)-5;s+=11){
     const hw=30+Math.sin(s*7)*1.6
     g.fillStyle='#635b48';g.fillRect(s,-hw,11,hw*2)
     g.fillStyle=pine;g.fillRect(s+3,-hw,8,hw*2)
     g.fillStyle='#fff3c844';g.fillRect(s+3,-hw,8,hw*2)
     g.fillStyle='#fff2c9ad';g.fillRect(s+3,-hw,1.7,hw*2)
    }
    g.restore()
   }
   for(let i=0;i<250;i++){
    const x=(i*379)%1457,y=(i*233)%989
    if(x<X-30||y<Y-30||x>X+542||y>Y+542||path.some(p=>Math.hypot(x-p.x,y-p.y)<85))continue
    sprite(g,['pebble','yellowflowers','silvergrass','lichen'][i%4],x,y,10+i%15,i%3===0)
   }
   g.restore()
  }
  // Anchor stone faces below the meadow edge, leaving the pass and bridge clear.
  for(const [x,w,flip] of [[52,286,0],[235,315,1],[571,265,1],[796,303,0],[1050,294,1],[1271,295,0],[1470,258,1]]){
   const y=edgeAt(bottom,x)
   g.save();g.translate(x,y)
   g.rotate(Math.atan2(edgeAt(bottom,x+90)-edgeAt(bottom,x-90),180))
   art(g,2,0,w*.36,w,w*.64,flip)
   g.restore()
  }
  // Low foliage breaks up the joins between rock shelves.
  for(let x=48;x<1400;x+=27){
   if(x>340&&x<493)continue
   const y=edgeAt(bottom,x)+Math.sin(x)*6
   sprite(g,['env_mossboulder','fernrock','env_juniper','silvergrass'][x%4],x,y,25+8*Math.sin(x*.45),x%2===0)
  }
  // Stone and low bushes on the bridge abutments.
  for(const [x,y,size] of [[367,761,45],[479,664,53],[470,543,37],[365,620,36]]){
   sprite(g,'env_mossboulder',x,y,size)
   sprite(g,'lichen',x+6,y-12,19)
  }
  plankBridge(g);terrace(g)
  for(const o of props){
   if(o.x<X-130||o.x>X+642||o.y<Y-30||o.y>Y+590)continue
   g.fillStyle='#132c2838';g.beginPath();g.ellipse(o.x,o.y-3,o.size*.34,o.size*.087,-.04,0,7);g.fill()
  }
  return tile
 }
 function atlasView(r,q,h){
  c.save();c.fillStyle='#101e21ef';c.fillRect(0,46,400,h)
  mapLabel(200,91,layout.name)
  c.font='13px system-ui';c.textAlign='center';c.fillStyle='#dfebd8';c.fillText(layout.subtitle,200,122)
  // A miniature of the actual terrace, including the two banks and bridge.
  c.save();c.beginPath();c.roundRect(10,142,380,267,12);c.clip()
  c.translate(11,143);c.scale(.266,.275)
  for(let y=0;y<960;y+=512)for(let x=0;x<1400;x+=512){
   const id=x/512+','+y/512
   if(!r.land.tiles.has(id)){
    if(r.land.tiles.size>=12)r.land.tiles.delete(r.land.tiles.keys().next().value)
    r.land.tiles.set(id,render(x,y))
   }
   c.drawImage(r.land.tiles.get(id),x,y)
  }
  for(const o of props)item(c,o,o.x,o.y)
  c.restore()
  const ax=x=>11+x*.266,ay=y=>143+y*.275
  c.strokeStyle='#ffda7cbb';c.lineWidth=2;c.lineJoin='round'
  for(const line of [path,overlook]){
   c.beginPath()
   for(const o of line)c.lineTo(ax(o.x),ay(o.y))
   c.stroke()
  }
  for(const [o,title,dx,dy] of [[L.woodcutter,'Woodcutter',-28,-16],[L.cavernGate,'Moon arch',-44,-11],[L.yard,'Yard',8,26],[L.backGate,'Back gate',-55,-8],[L.shrine,'Shrine',12,-19],[L.departure,'Overlook',-9,29]]){
   circle(ax(o.x),ay(o.y),5,'#c9dec9');mapLabel(ax(o.x)+dx,ay(o.y)+dy,title,'#dbf9ed')
  }
  circle(ax(q.point.x),ay(q.point.y),10,'#ffd161',true)
  circle(ax(r.px),ay(r.py),6,'#50cafa')
  mapLabel(200,432,'Blue · You     Gold · Quest','#cdeefa')
  mapLabel(200,466,q.label)
  c.restore()
 }
 function view(r,q,cy,h){
  const m=r.land,ox=200-r.px,oy=cy-r.py
  terrain(m,-ox,-oy,h)
  function layer(front){
   for(const o of props){
    const x=o.x+ox,y=o.y+oy
    if((o.y>r.py)!==front||x< -130||x>530||y<0||y>h+160)continue
    c.save()
    if(front&&Math.abs(o.x-r.px)<o.size*.42&&o.y-r.py<o.size+30)c.globalAlpha=.42
    item(c,o,x,y);c.restore()
   }
  }
  layer(false)
  if(r.trial?.stone>0)drawStone({...r,x:200,y:cy,stone:r.trial.stone})
  else heroSprite({...r,x:200,y:cy})
  layer(true)
  for(let j=0;j<21;j++)circle(((j*107+r.time*9-r.px*.59)%440+440)%440-20,((j*71-r.time*6-r.py*.6)%h+h)%h,1.5,'#ffffc88c')
  mountainLight(m,r,cy,h)
  if(!r.trial&&!r.travel.full){
   const clue=layout.props.find(o=>inReach(r,o,54))
   if(clue&&!r.action&&!r.travel.auto)mapLabel(200,110,'Tap · '+clue.title,'#b2f8df')
   else if(inReach(r,L.woodcutter,141))mapLabel(200,111,'♪ Follow the song to the moon arch','#b2f8df')
   else if(inReach(r,L.departure,78))mapLabel(200,108,L.departure.label,'#b2f8df')
  }
 }
 function inspect(r,p){
  const o=layout.props.find(v=>inReach(r,v,54))
  if(!o||r.action||r.travel.auto||r.trial||p.y<87||p.y>130||Math.abs(p.x-200)>125)return false
  active=false;drag=null;keys.clear();deck()
  panel.innerHTML='<div class="journeyCard"><small>MOUNT LINGTAI FANGCUN</small><h2>'+esc(o.title)+'</h2><p>'+esc(o.lore)+'</p><button class="gold" onclick="startFight()">Continue</button></div>'
  return true
 }
 return {enter,transition,showCard,follow,view,atlasView,inspect,lamps}
})()
