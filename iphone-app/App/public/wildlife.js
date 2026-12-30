// The wild animals of Map 1: deer, ground birds and tree monkeys in the forest, snow hares in the snow, pandas and
// golden pheasants in Bamboo Gorge. Company only: nobody can fight them, they block nothing and they are not saved.
// They look up when Wukong comes near, and bolt sooner when he runs than when he walks. They clear off when a fight starts.
// Art: art/animal-*.webp, cut by tools/cut-animals.py, loaded when the first one is near. Preview (unsaved): #wild, #wild-snow, #wild-gorge.
const Wildlife=(()=>{
 // WILDLIFE TUNING (map units; Wukong walks 125 a second and runs 300)
 const CELL=700                                        // the map is cut into squares this wide, at most one group in each
 const CHANCE={forest:.62,snow:.55,gorge:.4}           // how many of those squares have animals
 const PANDAS=[[4160,15715],[8835,12309]]              // the only two, each beside a bamboo clump and in sight of a road
 const REST=100                                        // seconds before a group that ran off may be back, once he is far away
 const PEACH_HEAL=10,PEACH_CHANCE=.45                  // what a dropped peach heals, and how many monkeys carry one
 const RUNNING=190                                     // Wukong is running above this speed
 // look: how near he is when they look up. walk, run: how near before they bolt. speed: how fast they go. tall: size on the map.
 const KIND={
  deer:    {n:[2,3],look:235,walk:62, run:185,speed:390,size:.43,pace:15,gait:[4,5,6,7,8,9],calm:[0,0,0,1,0,0,2,1],beat:1.5,spread:92},
  bird:    {n:[3,5],look:120,walk:70, run:140,speed:300,size:.25,pace:26,gait:[4,5,6,7,8,9,10,11],calm:[0,1,1,0,2,1,0,3],beat:.62,spread:40,flies:true},
  hare:    {n:[1,3],look:190,walk:66, run:165,speed:375,size:.24,pace:17,gait:[4,5,6,7,8,11],calm:[0,1,1,0,2,2,0,1],beat:.95,spread:52},
  pheasant:{n:[1,2],look:180,walk:78, run:170,speed:330,size:.33,pace:21,gait:[4,5,6,7,8,9,10,11],calm:[0,1,1,2,0,1,3,0],beat:.85,spread:58},
  panda:   {n:[1,1],look:165,walk:66, run:92, speed:62, size:.34,pace:4,gait:[8,9,10,11],calm:[0,1,0,2,0,1,1,2],beat:.7,spread:0},
  monkey:  {n:[1,2],look:260,walk:0,  run:88, speed:350,size:.26,pace:13,gait:[8,9,10,11],calm:[0,1,1,2,0,1],beat:1.7,spread:0}
 }
 const ALERT={deer:[3,2],bird:[3,3],hare:[3,3],pheasant:[3,3],panda:[3,3],monkey:[0,1]}   // the first when facing him, the second when he is off to the side
 const ROLL=[4,5,6,7],ROLL_TIME=1.15,ROLL_FAR=74       // the panda rolls away instead of running
 const LEAP={deer:7,hare:6,pheasant:7,monkey:6}          // the long jump over a stream
 const PERCH=.52                                       // how high up the tree a monkey sits, as a share of the tree
 // The cell sizes and foot lines that tools/cut-animals.py prints.
 const SHEET={deer:{w:246,h:173,foot:168},monkey:{w:252,h:233,foot:152},panda:{w:212,h:189,foot:184},pheasant:{w:174,h:107,foot:103},hare:{w:170,h:130,foot:126},bird:{w:114,h:102,foot:98}}
 const art={}
 const picture=k=>{const a=art[k]||(art[k]=SeaMemory.image());if(!a.src)a.src='art/animal-'+k+'.webp';return a}
 // One soft round shadow, painted once and stretched under each of them.
 let dark=null
 function shade(){
  if(dark)return dark
  dark=SeaMemory.canvas();dark.width=dark.height=64;const g=dark.getContext('2d'),f=g.createRadialGradient(32,32,4,32,32,32)
  f.addColorStop(0,'rgba(16,26,18,.5)');f.addColorStop(.55,'rgba(16,26,18,.27)');f.addColorStop(1,'rgba(16,26,18,0)');g.fillStyle=f;g.fillRect(0,0,64,64);return dark
 }
 const rnd=(a,b,k)=>{const n=Math.sin(a*127.1+b*311.7+k*74.7)*43758.5453;return n-Math.floor(n)}
 const TREE=/pine|willow|cherry|peach|cypress/
 let land=null,herds=null,peaches=[],near=[],last=null,speed=0

 // WHERE THEY LIVE. Worked out once for each square, when he first comes near it.
 const gorge=(x,y)=>x>=0&&x<.48*edge&&y>.39*edge&&y<.66*edge
 function place(m,x,y){
  if(x<120||y<120||x>edge-120||y>edge-120)return null
  const w=m.wild,N=window.SnowCamp?.at
  if(window.NorthRoad?.at&&x>NorthRoad.at.x-250&&x<NorthRoad.at.x+NorthRoad.W+250&&y>NorthRoad.at.y-250&&y<NorthRoad.at.y+NorthRoad.H+250)return null
  if(N&&Math.hypot(x-N.x,y-N.y)<1100)return null
  if(m.nodes.some(o=>Math.hypot(o.x-x,o.y-y)<430)||w.forts?.some(o=>Math.hypot(o.x-x,o.y-y)<430))return null
  const cell=m.cellAt(x,y);if(cell!=='verge'&&cell!=='open')return null
  if(SunkWater.bankGap(x,y,90).d<70||w.inWater(x,y,firstMap.riverWidth+120)||w.inLake?.(x,y))return null
  for(const [a,b] of [[0,0],[34,0],[-34,0],[0,20],[0,-20]])if(m.solid(x+a,y+b))return null
  return m.biomeOf(x,y).snow>=.5?'snow':gorge(x,y)?'gorge':'forest'
 }
 const hidden=(props,x,y)=>props.some(o=>o.size>=30&&Math.abs(o.x-x)<o.size*.42+16&&o.y>y-8&&o.y-o.size*.8<y)
 function settle(m,i,j){
  const site={i,j,x:0,y:0,kind:null,all:[],gone:0},luck=rnd(i,j,1);if(luck>Math.max(CHANCE.forest,CHANCE.snow,CHANCE.gorge))return site
  for(let k=0;k<12;k++){
   const x=(i+.12+.76*rnd(i,j,10+k))*CELL,y=(j+.12+.76*rnd(i,j,40+k))*CELL,zone=place(m,x,y)
   if(!zone||luck>CHANCE[zone])continue
   const props=m.tall(x-190,y-120,x+190,y+230),pick=rnd(i,j,2)
   let kind=zone==='snow'?'hare':zone==='gorge'?(pick<.62?'pheasant':'bird'):pick<.38?'deer':pick<.68?'bird':'monkey'
   Object.assign(site,{x,y,zone})
   if(kind==='monkey'){
    // Up in real trees only, not in one beside another monkey.
    const trees=props.filter(o=>TREE.test(o.kind)&&o.size>78&&!o.fort&&!o.pv&&!o.mv&&!props.some(q=>q!==o&&q.y>o.y&&q.y<o.y+q.size*.8&&Math.abs(q.x-o.x)<q.size*.4)).slice(0,1+(rnd(i,j,3)>.6))
    if(!trees.length)kind='bird'
    else{site.kind=kind;site.all=trees.map((o,n)=>fresh(kind,o.x+(rnd(i,j,20+n)-.5)*o.size*.2,o.y+.5,rnd(i,j,60+n),{perch:o.size*PERCH,peach:rnd(i,j,70+n)<PEACH_CHANCE}));return site}
   }
   if(hidden(props,x,y))continue
   const K=KIND[kind],want=K.n[0]+Math.floor(rnd(i,j,4)*(K.n[1]-K.n[0]+1)),all=[]
   for(let n=0;n<want*4&&all.length<want;n++){
    const a=n*2.4+rnd(i,j,5)*6,d=n?K.spread*(.7+.5*rnd(i,j,80+n)):0,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d*.62
    if(!place(m,u,v)||hidden(props,u,v)||all.some(o=>Math.hypot(o.x-u,(o.y-v)*1.1)<K.spread*.66))continue
    all.push(fresh(kind,u,v,rnd(i,j,60+n)))
   }
   if(all.length<K.n[0])continue
   site.kind=kind;site.all=all;return site
  }
  return site
 }
 const fresh=(kind,x,y,seed,more)=>({kind,x,y,hx:x,hy:y,seed,z:0,face:seed<.5?-1:1,mood:'calm',t:0,wait:0,fade:1,more,...more})
 function open(m){
  land=m;herds=new Map();peaches=[];near=[];last=null
  for(const [x,y] of PANDAS){const i=Math.floor(x/CELL),j=Math.floor(y/CELL);herds.set(i+','+j,{i,j,x,y,kind:'panda',zone:'gorge',all:[fresh('panda',x,y,rnd(i,j,3))],gone:0})}
 }

 // WHAT THEY DO
 // All of one group go the same way, away from him, and spread out a little. Mostly sideways: that is how they are painted.
 function bolt(r,o,delay,from){
  if(o.mood!=='calm'&&o.mood!=='alert')return
  let dx=from.x-r.px,dy=(from.y-r.py)*.5;if(Math.abs(dx)<30)dx=(r.face||1)*30
  const a=Math.atan2(dy,dx)+(o.seed-.5)*.5
  o.mood='startled';o.wait=delay;o.t=0;o.vx=Math.cos(a);o.vy=Math.sin(a)
 }
 function dash(m,o,dt,v){
  // Straight on, or round whatever is in the way.
  const base=Math.atan2(o.vy,o.vx)
  for(const turn of [0,.35,-.35,.75,-.75,1.2,-1.2,1.7,-1.7]){
   const a=base+turn,x=o.x+Math.cos(a)*v*dt,y=o.y+Math.sin(a)*v*dt
   if(m.solid(x+Math.cos(a)*14,y+Math.sin(a)*14))continue
   o.x=x;o.y=y;if(turn){o.vx=Math.cos(base+turn*.3);o.vy=Math.sin(base+turn*.3)}
   if(Math.abs(Math.cos(a))>.25)o.face=Math.sign(Math.cos(a));return true
  }
  return false
 }
 function step(r,o,dt,d){
  const K=KIND[o.kind];o.t+=dt
  if(o.mood==='startled'){if(o.t>=o.wait){o.t=0;o.mood=o.kind==='panda'?'roll':o.kind==='monkey'?'leap':'flee';o.face=Math.sign(o.vx)||1;o.z0=o.perch||0}return}
  if(o.mood==='flee'){
   if(K.flies){const u=Math.min(1,o.t/1.6);o.x+=o.vx*K.speed*(.45+.55*u)*dt;o.y+=o.vy*K.speed*.5*dt;o.z+=(150-60*u)*dt}
   else{
    if(!dash(r.land,o,dt,K.speed*Math.min(1,.45+o.t*2)))o.fade-=dt*3
    // Over a stream they fly in one long jump.
    const wet=SunkWater.bankGap(o.x+o.vx*24,o.y+o.vy*24,30).d<8||SunkWater.bankGap(o.x-o.vx*10,o.y-o.vy*10,30).d<4
    o.jump=wet;o.z+=((wet?17:0)-o.z)*Math.min(1,dt*11)
   }
   if(o.t>7)o.fade-=dt*2                                // he is still being followed: slip out of sight
   if(d>gameHUD.wing+330||Math.abs(o.y-r.py)>gameHUD.height*.75+80||o.z>560||o.fade<=0)o.mood='gone'
   return
  }
  if(o.mood==='leap'){                                    // the monkey jumps down out of the tree, then runs on all fours
   const T=.62,u=Math.min(1,o.t/T);o.x+=o.vx*190*dt;o.y+=(o.vy*60+22)*dt;o.z=o.z0*(1-u*u)+Math.sin(u*Math.PI)*16
   if(u>=1){o.z=0;o.t=0;o.mood='flee'}
   return
  }
  if(o.mood==='roll'){
   if(r.land.solid(o.x+o.vx*22,o.y+o.vy*22))o.vx*=-1
   const u=o.t/ROLL_TIME;if(u<1){o.x+=o.vx*ROLL_FAR/ROLL_TIME*dt;o.y+=o.vy*ROLL_FAR*.5/ROLL_TIME*dt;return}
   o.t=0;o.mood=d<K.run?'shuffle':'alert';return
  }
  if(o.mood==='shuffle'){
   dash(r.land,o,dt,K.speed);if(d>150||o.t>6){o.mood='alert';o.t=0}
   return
  }
  o.mood=d<K.look?'alert':'calm'
  if(o.mood==='alert'&&Math.abs(o.x-r.px)>12)o.face=o.x<r.px?1:-1
 }
 function tick(r,dt){
  const m=r.land;if(!m?.wild||r.subzone||r.den||r.trial){near=[];last=null;return}
  if(land!==m)open(m)
  // How fast he is really going, smoothed. A jump (travel, a scene) counts as standing still.
  if(last&&dt>0){const v=Math.hypot(r.px-last.x,r.py-last.y)/dt;speed+=((v>1200?0:v)-speed)*Math.min(1,dt*9)}
  last={x:r.px,y:r.py}
  near=[];let built=0
  const X=gameHUD.wing+760,Y=gameHUD.height*.6+560
  for(let i=Math.floor((r.px-X)/CELL);i*CELL<r.px+X;i++)for(let j=Math.floor((r.py-Y)/CELL);j*CELL<r.py+Y;j++){
   const key=i+','+j;let s=herds.get(key)
   if(!s){if(built++)continue;herds.set(key,s=settle(m,i,j))}   // one new square a frame at most, so nothing hitches
   if(!s.kind)continue
   if(s.gone){if(r.time-s.gone>REST&&Math.hypot(s.x-r.px,s.y-r.py)>gameHUD.wing+520+gameHUD.height*.5){s.all=s.all.map(o=>fresh(o.kind,o.hx,o.hy,o.seed,o.more));s.gone=0}else continue}
   picture(s.kind)
   const K=KIND[s.kind];let first=null
   for(const o of s.all){
    if(o.mood==='gone')continue
    const d=Math.hypot(o.x-r.px,(o.y-r.py)*1.15);step(r,o,dt,d);near.push(o)
    if(!first&&(o.mood==='calm'||o.mood==='alert')&&(d<K.walk&&speed>20||d<K.run&&speed>RUNNING))first=o
    if(o.perch)gift(r,o,d)
   }
   // One takes fright and the rest go with it, a moment apart.
   if(first){
    const on=s.all.filter(o=>o.mood!=='gone'),from={x:on.reduce((q,o)=>q+o.x,0)/on.length,y:on.reduce((q,o)=>q+o.y,0)/on.length}
    s.all.forEach((o,n)=>bolt(r,o,o===first?0:.07+.32*rnd(s.i,s.j,90+n),from))
   }
   if(s.all.every(o=>o.mood==='gone'))s.gone=r.time
  }
  for(const p of peaches){
   if(p.z>0){p.v-=420*dt;p.z+=p.v*dt;p.x+=p.vx*dt;if(p.z<=0){p.z=0;if(p.v<-90){p.v*=-.3;p.z=.1}}}
   else if(Math.hypot(p.x-r.px,p.y-r.py)<30&&r.hp<stats.hp){
    r.hp=Math.min(stats.hp,r.hp+PEACH_HEAL);p.eaten=true
    r.message='A peach from the monkeys · +'+PEACH_HEAL+' HP';r.notice=r.time+2.4
   }
  }
  peaches=peaches.filter(p=>!p.eaten&&Math.hypot(p.x-r.px,p.y-r.py)<1600)
 }
 // A monkey with a peach lets go of it when he stops by the tree or walks past.
 function gift(r,o,d){
  if(o.toss!=null){if(r.time-o.toss>.9)o.toss=null;return}
  if(!o.peach||o.mood!=='alert'||d>150||speed>RUNNING)return
  o.peach=false;o.toss=r.time;o.face=o.x<r.px?1:-1
  peaches.push({x:o.x+o.face*17,y:o.y+16,z:o.perch+18,v:50,vx:o.face*26})
 }
 // A fight begins: everybody near leaves.
 function scare(r){for(const s of herds?.values()||[])if(s.kind&&!s.gone&&Math.hypot(s.x-r.px,s.y-r.py)<1300){s.all.forEach(o=>o.mood='gone');s.gone=r.time}near=[];last=null;speed=0}

 // DRAWING. propsView asks for everybody on one side of Wukong's feet, sorted, and draws them in between the trees.
 function row(r,front){
  if(!r.travel||r.subzone||!land||land!==r.land)return []
  const out=[]
  for(const o of near)if(o.mood!=='gone'&&(front===undefined||(o.y>r.py)===front))out.push(o)
  for(const p of peaches)if(front===undefined||(p.y>r.py)===front)out.push(p)
  return out.sort((a,b)=>a.y-b.y)
 }
 function frameOf(r,o){
  const K=KIND[o.kind],t=r.time+o.seed*20
  if(o.jump&&o.mood==='flee')return LEAP[o.kind]
  if(o.mood==='flee'||o.mood==='shuffle')return K.gait[Math.floor((o.t+o.seed*.3)*K.pace)%K.gait.length]
  if(o.mood==='leap')return o.t<.1?5:o.t<.5?6:7
  if(o.mood==='roll')return ROLL[Math.min(3,Math.floor(o.t/ROLL_TIME*4))]
  if(o.toss!=null)return 4
  if(o.peach)return 3
  if(o.mood==='calm')return K.calm[Math.floor(t/K.beat+o.seed*8)%K.calm.length]
  return ALERT[o.kind][Math.abs(o.x-r.px)>70?1:0]
 }
 function draw(g,r,o,cy){
  const x=o.x-r.px+200,y=o.y-r.py+cy
  if(x<-gameHUD.wing-90||x>490+gameHUD.wing||y-(o.z||0)>gameHUD.height+90||y-(o.z||0)<-150)return
  if(!o.kind){                                            // a peach on its way down, or waiting in the grass
   g.fillStyle='#1c2a1838';g.beginPath();g.ellipse(x,y,7,2.6,0,0,7);g.fill();sprite(g,8,x,y-o.z+3,20);return
  }
  const a=picture(o.kind),S=SHEET[o.kind],K=KIND[o.kind],k=K.size;if(!a.naturalWidth)return
  const f=frameOf(r,o),up=o.mood==='calm'||o.mood==='alert'||o.mood==='startled'?(o.perch||0):o.z
  g.save();if(o.fade<1)g.globalAlpha=Math.max(0,o.fade)
  if(!o.perch||o.mood==='flee'||o.mood==='leap'){
   const thin=Math.max(0,1-up/170);if(thin){const w=S.w*k*(K.flies?.6:.78),h=S.w*k*.24;g.globalAlpha*=thin;g.drawImage(shade(),x-w/2,y-1-h/2,w,h);g.globalAlpha=Math.max(0,o.fade)}
  }
  const breathe=o.mood==='calm'||o.mood==='alert'?1+Math.sin(r.time*2.1+o.seed*9)*.008:1
  g.translate(x,y-up);g.scale(o.face<0?-1:1,breathe);g.imageSmoothingQuality='high'
  g.drawImage(a,f%4*S.w,Math.floor(f/4)*S.h,S.w,S.h,-S.w/2*k,-S.foot*k,S.w*k,S.h*k);g.restore()
 }

 // Preview links, nothing is saved: Wukong starts a little way from some animals.
 function link(){
  const q=location.hash.match(/^#wild(?:-(snow|gorge|panda|monkey|deer|bird))?$/);if(!q)return
  if(!run)startMountainReplay();const r=run;if(!r?.land?.wild)return
  r.roamers=[];if(land!==r.land)open(r.land)
  const want=q[1]||'deer',s=find(r.land,want);if(s){r.px=s.x-250;r.py=s.y+40;for(let k=0;k<200&&r.land.solid(r.px,r.py);k++)r.px+=5}
  r.fighter=null;active=true
 }
 // The nearest square to the middle of the map with this animal (or in this part of the map).
 function find(m,want){
  if(land!==m)open(m)
  let best=null
  if(want==='panda')return [...herds.values()].find(s=>s.kind==='panda')
  const c=Math.floor(edge/2/CELL)
  for(let d=0;d<c&&!best;d++)for(let i=c-d;i<=c+d;i++)for(let j=c-d;j<=c+d;j++){
   if(Math.max(Math.abs(i-c),Math.abs(j-c))!==d||best)continue
   const key=i+','+j;let s=herds.get(key);if(!s)herds.set(key,s=settle(m,i,j))
   if(s.kind===want||s.zone===want&&s.kind)best=s
  }
  return best
 }
 addEventListener('hashchange',()=>setTimeout(link));addEventListener('load',()=>setTimeout(link))
 return {tick,row,draw,scare,find,settle,KIND,get herds(){return herds},get near(){return near},get peaches(){return peaches}}
})()
window.Wildlife=Wildlife
