// The four enemies of Yellow Springs: ghost soldier, White Summoner, Black Summoner, Ox-Head. So far only how they move:
// they walk, notice Wukong, go through their moves and fall, but nobody is hurt and nothing is saved. Seen only with the
// link #underworld-mobs. A fight can use the same clips later: play(mob,'thrust') and draw(g,mob,x,y,t).
// Art: tools/cut-underworld-mobs.py (its rows are explained there), loaded with the link and freed on leaving, so keep it out of sw.js.
const UnderworldMobs=(()=>{
 // ===== YELLOW SPRINGS ENEMY TUNING =====
 const KINDS={
  ghost:{tall:66,body:284,speed:46,near:92,moves:['thrust','slam'],float:5,trail:.13},   // tall: height in map steps; near: how close he comes before he strikes
  white:{tall:78,body:290,speed:40,near:128,moves:['throw','reach'],stride:184,trail:.07},  // stride: sheet dots walked in one whole round of steps
  black:{tall:75,body:290,speed:40,near:128,moves:['throw','reach'],stride:184,trail:.07},
  ox:{tall:136,body:300,speed:44,near:150,moves:['stab','slam','charge'],stride:248,trail:.08}}
 const SEE=190,LOSE=420                    // map steps at which they notice Wukong and give up on him
 const REST=[.7,1.3],ROUNDS=4              // seconds between two moves; after how many moves he is hit, and one round later beaten
 const GONE=2.6                            // seconds before a beaten one comes back
 const LIGHT={ghost:.62,white:.3,black:.55,ox:.6}   // how much each stands out from the dark, 0 to 1
 const GHOST_LIGHT=[95,'#78ffb0']          // the pale light round a ghost: size and colour
 // Every clip: [picture, seconds, dots forward]. Pictures are numbered along the rows of the sheet, four to a row.
 const CLIPS={
  ghost:{notice:[[8,.14],[11,.42]],thrust:[[11,.1],[12,.1,-4],[1,.42,-22],[9,.05,14],[2,.24,52],[10,.12,34],[11,.16,8]],slam:[[11,.1],[12,.12,-4],[4,.16,-10],[13,.34,-20],[14,.05,18],[5,.26,40],[17,.1,30],[15,.15,14],[12,.13,4]],
   hit:[[3,.2,-16],[8,.16,-8],[11,.14]],fall:[[3,.16,-14],[17,.2,-10],[6,.34,-10],[18,.34,-12],[7,.4,-16],[19,.7,-20]]},
  white:{notice:[[19,.75]],throw:[[8,.16],[1,.62,0,'spin'],[9,.13,-8],[10,.06,6,'fly'],[2,.24,10,'fly'],[11,.55,-6,'haul'],[8,.14]],reach:[[12,.14],[4,.32],[13,.3,-10],[5,.36,46],[13,.13,16],[8,.13,4]],
   hit:[[3,.22,-14],[15,.2,-20],[8,.14,-8]],fall:[[3,.16,-14],[16,.34,-10,'hat'],[17,.42,-6],[7,1.7,-2]]},
  ox:{notice:[[0,.2],[12,.55]],stab:[[8,.13],[9,.1,-6],[1,.5,-26],[10,.05,20],[2,.28,44],[10,.12,26],[9,.12,8],[8,.15]],slam:[[12,.15],[4,.16],[13,.46,-10],[14,.06,14],[5,.42,26,'dust'],[15,.22,12],[12,.16,4]],
   charge:[[12,.1],[16,.6,-14],[6,.13,30,'run'],[17,.13,75,'run'],[18,.13,125,'run'],[17,.13,175,'run'],[6,.13,215,'run'],[16,.26,232,'dust'],[8,.2,232]],
   hit:[[3,.24,-12],[11,.18,-6]],fall:[[3,.22,-12],[15,.3,-8],[19,1.9]]}}
 CLIPS.black=CLIPS.white
 // How far each picture moves so his back foot stays on its spot (dots, from the art tool; kneeling, lying and flying ones set by eye).
 const SHIFT={white:[0,55,69,-4,26,92,40,30,29,42,65,30,25,53,0,-5,28,40,14,8],black:[0,55,73,-3,28,92,40,30,31,39,65,31,28,55,0,-5,27,40,16,7],
  ox:[0,26,69,33,2,47,0,30,40,26,69,33,20,13,46,34,29,0,0,30]}
 // Where the throwing hand is in the pictures of the rope throw, and the loose pieces in the spare picture 14.
 const HAND={1:[178,64],10:[334,131],2:[326,124],11:[288,128]},LOOP=[300,60,106,130],HAT=[78,72,84,96]
 const ROPE={white:['#2a201b','#8c7058'],black:['#17120f','#7c524a']}
 // =======================================
 const DRIFT=[0,1,2,3,2,1],CW=440,CH=330,FX=205,FY=306,M=unitsPerMetre,art={}
 let crew=null,last=0,puff=null
 const ready=k=>{const i=art[k];return !!i&&i.complete&&i.naturalWidth>0}
 function load(){for(const k in KINDS)if(!art[k]){const i=art[k]=SeaMemory.image();i.src='art/mob-'+k+'.webp'}}
 function free(){for(const k in art){art[k].removeAttribute('src');delete art[k]}crew=null}
 const ease=u=>u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u
 const length=(k,n)=>CLIPS[k][n].reduce((s,f)=>s+f[1],0)

 function mob(kind,x,y,way){return {kind,x,y,home:{x,y},way,to:0,face:1,clip:null,at:0,gait:Math.random(),rest:1,turn:0,rounds:0,seen:false,see:SEE,seed:Math.random()*9,alpha:1,hero:null}}
 function play(m,name){m.clip=name;m.at=0}
 // Which picture, how long it has been up, and the one before it.
 function frame(m){
  const list=CLIPS[m.kind][m.clip];let t=m.at,i=0
  while(i<list.length-1&&t>=list[i][1]){t-=list[i][1];i++}
  return {f:list[i],before:list[i-1],t,u:Math.min(1,t/list[i][1]),i}
 }
 const pic=(k,n)=>[n%4*CW,Math.floor(n/4)*CH]
 // ---------- One step of time ----------
 function step(m,r,dt){
  const K=KINDS[m.kind],dx=r.px-m.x,dy=r.py-m.y,far=Math.hypot(dx,dy)
  m.moving=0
  if(m.clip){
   m.at+=dt
   if(m.at>=length(m.kind,m.clip)){
    const was=m.clip,end=CLIPS[m.kind][was].at(-1)
    if(was==='fall'){m.clip='fall';m.at=length(m.kind,was)-.001;m.out=(m.out||0)+dt;m.alpha=Math.max(0,1-Math.max(0,m.out-.2)*1.4);if(m.out>GONE){Object.assign(m,{clip:null,out:0,x:m.home.x,y:m.home.y,rounds:0,seen:false,rest:.6,alpha:0})}return}
    if(was==='charge')m.x+=m.face*end[2]*K.tall/K.body
    m.clip=null;m.rest=mix(...REST,Math.random())
   }
   return
  }
  m.alpha=Math.min(1,m.alpha+dt*1.6);m.rest-=dt
  if(m.seen?far>LOSE:false)m.seen=false
  if(!m.seen&&far<m.see&&m.alpha===1){m.seen=true;m.face=Math.sign(dx)||1;play(m,'notice');return}
  let goal,stop=4
  if(m.seen){
   // He strikes from the side, so he lines up with Wukong first.
   const side=Math.sign(m.x-r.px)||1;goal={x:r.px+side*K.near,y:r.py+(m.lane||0)};stop=7
   if(Math.hypot(goal.x-m.x,goal.y-m.y)<stop||m.rest<-3.5&&far<K.near*1.5){
    m.face=Math.sign(dx)||1
    if(m.rest<=0){
     if(m.rounds>ROUNDS){play(m,'fall');return}
     if(m.rounds===ROUNDS){m.rounds++;play(m,'hit');return}
     m.hero={x:r.px,y:r.py};play(m,K.moves[m.rounds++%K.moves.length]);return
    }
    return
   }
  }else{goal=m.way[m.to];if(Math.hypot(goal.x-m.x,goal.y-m.y)<stop){m.to=(m.to+1)%m.way.length;m.rest=1.2+Math.random()}if(m.rest>0)return}
  const a=Math.atan2(goal.y-m.y,goal.x-m.x),go=K.speed*dt,nx=m.x+Math.cos(a)*go,ny=m.y+Math.sin(a)*go
  if(Underworld.solid(nx,ny)){if(!Underworld.solid(nx,m.y))m.x=nx;else if(!Underworld.solid(m.x,ny))m.y=ny;else if(!m.seen)m.to=(m.to+1)%m.way.length}else{m.x=nx;m.y=ny}
  if(m.seen)m.face=Math.sign(dx)||m.face;else if(Math.abs(Math.cos(a))>.15)m.face=Math.sign(Math.cos(a))
  m.moving=1
  // His feet keep pace with the ground; walking backwards turns the steps round.
  if(K.stride)m.gait=(m.gait+(Math.cos(a)*m.face<-.3?-1:1)*go/(K.stride*K.tall/K.body)+1)%1;else m.gait=(m.gait+dt*1.1)%1
 }
 // ---------- Drawing ----------
 function one(g,m,n,forward=0,alpha=1){
  const [sx,sy]=pic(m.kind,n);g.save();g.globalAlpha*=alpha
  g.drawImage(art[m.kind],sx,sy,CW,CH,forward+(SHIFT[m.kind]?.[n]||0)-FX,-FY,CW,CH);g.restore()
 }
 function rope(g,kind,pts,wide){
  const [edge,core]=ROPE[kind];g.save();g.lineCap=g.lineJoin='round'
  const line=()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
  g.strokeStyle=edge;g.lineWidth=wide;line()
  g.strokeStyle=core;g.lineWidth=wide*.55;g.lineCap='butt';g.setLineDash(kind==='black'?[wide*1.1,wide*.75]:[wide*.8,wide*.35]);line();g.restore()
 }
 const hung=(a,b,sag,wave=0)=>Array.from({length:19},(_,i)=>{const u=i/18;return [mix(a[0],b[0],u),mix(a[1],b[1],u)+Math.sin(u*Math.PI)*sag+Math.sin(u*14+wave*20)*wave*5*Math.sin(u*Math.PI)]})
 // The rope of the two Summoners: swung over his head, thrown, hauled back. In sheet dots, from his foot.
 function throwRope(g,m,o,scale,back){
  const what=o.f[3];if(!['spin','fly','haul'].includes(what))return
  const h=HAND[o.f[0]],s=SHIFT[m.kind][o.f[0]]||0,hand=[h[0]-FX+s+(o.f[2]||0),h[1]-FY]
  if(what==='spin'){
   if(back){   // behind his hat, as if it went round behind his head
    const t=m.at*13,grow=ease(Math.min(1,o.t/.25)),R=88*grow,tilt=Math.sin(t*.5)*6,mid=[hand[0]+R*.62,hand[1]-24*grow],pts=Array.from({length:33},(_,i)=>{const a=t+i/32*Math.PI*2;return [mid[0]+Math.cos(a)*R*(1+.05*Math.sin(a*2+t)),mid[1]+Math.sin(a)*R*.27+Math.cos(a)*tilt]})
    rope(g,m.kind,[hand,...pts],7)
   }
   return
  }
  if(back)return
  const aim=m.hero?Math.min(560,Math.max(190,Math.hypot(m.hero.x-m.x,0)/scale)):260,end=[aim-72,-104]
  let tip,sag,wave=0
  if(what==='fly'){const list=CLIPS[m.kind].throw,k=list.findIndex(f=>f[3]==='fly'),t0=list.slice(0,k).reduce((q,f)=>q+f[1],0),u=Math.min(1,(m.at-t0)/.24);tip=[mix(hand[0]+10,end[0],1-(1-u)**2),mix(hand[1],end[1],u)-Math.sin(u*Math.PI)*34];sag=-14*Math.sin(u*Math.PI);wave=1-u}
  else{const u=o.u,pull=ease(Math.max(0,(u-.5)/.5));tip=[mix(end[0],hand[0]+46,pull),mix(end[1],hand[1]+10,pull)];sag=pull*36;wave=u<.5?.25*Math.abs(Math.sin(m.at*46)):0}
  rope(g,m.kind,hung(hand,tip,sag,wave),7)
  const [sx,sy]=pic(m.kind,14);g.save();g.translate(tip[0],tip[1]);g.rotate(what==='fly'?.1:.32);g.drawImage(art[m.kind],sx+LOOP[0],sy+LOOP[1],LOOP[2],LOOP[3],-10,-LOOP[3]*.52,LOOP[2],LOOP[3]);g.restore()
 }
 function dust(g,x,y,u,wide){
  if(!puff){puff=SeaMemory.canvas();puff.width=puff.height=48;const k=puff.getContext('2d'),l=k.createRadialGradient(24,24,1,24,24,24);l.addColorStop(0,'#b9a68cff');l.addColorStop(1,'#b9a68c00');k.fillStyle=l;k.fillRect(0,0,48,48)}
  g.save();for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.3,k=ease(Math.min(1,u*1.3)),s=wide*(.22+.3*k)*(1+.3*Math.sin(i*5));g.globalAlpha=.5*(1-u)*Math.min(1,u*12);g.drawImage(puff,x+Math.cos(a)*wide*k-s/2,y+Math.sin(a)*wide*.3*k-s*.6-k*8,s,s*.8)}g.restore()
 }
 function draw(g,m,x,y,t){
  if(!ready(m.kind)||m.alpha<=0)return
  const K=KINDS[m.kind],s=K.tall/K.body,ghost=m.kind==='ghost',o=m.clip&&frame(m),air=ghost?K.float*(1.1+Math.sin(t*2.1+m.seed)):0
  let n=0,forward=0,lean=0,sx=1,sy=1,alpha=m.alpha
  if(o){
   n=o.f[0];const from=o.before?o.before[2]||0:0,to=o.f[2]||0;forward=o.f[3]==='run'?mix(from,to,o.u):mix(from,to,1-(1-Math.min(1,o.t/Math.min(.14,o.f[1])))**3)
   const kick=Math.exp(-o.t*16);sy=1+(o.f[1]<.08?.035:-.022)*kick;sx=2-sy                       // a small squeeze as a pose lands
   if(o.f[1]>.28&&m.clip!=='fall'){const q=Math.sin(o.t*3.2);sy+=.008*q;lean=-.012*o.u}        // a long wind-up keeps breathing and leans back
   if(ghost&&m.clip==='fall'){alpha*=n===19?1-o.u*.95:1;y-=n===19?o.u*22:0}
  }else if(m.moving){n=ghost?20+DRIFT[Math.floor(m.gait*6)%6]:20+Math.floor(m.gait*8)%8;lean=ghost?.03:0}
  else{const q=Math.sin(t*(m.kind==='ox'?1.7:2.1)+m.seed);sy=1+q*.009;sx=1-q*.004;lean=Math.sin(t*.9+m.seed)*(ghost?.022:.006)}
  g.save();g.globalAlpha*=alpha
  const wide=K.tall*(m.kind==='ox'?.34:.3)
  if(!(ghost&&n===19)){g.fillStyle='#120e1866';g.beginPath();g.ellipse(x+m.face*(forward+(SHIFT[m.kind]?.[n]||0))*s,y-1,wide*(ghost?.8:1),wide*.24,0,0,7);g.fill()}
  if(o&&o.f[3]==='dust')dust(g,x+m.face*(forward+(m.clip==='slam'?150:0))*s,y+2,o.u,K.tall*(m.clip==='slam'?.5:.36))
  g.translate(x,y-air);g.scale(m.face*s,s);if(o)throwRope(g,m,o,s,true);g.save();g.rotate(lean);g.scale(sx,sy);g.imageSmoothingQuality='high'
  // The pose before lingers for a moment, so quick moves flow into each other.
  const trail=K.trail;let old=null,k=0
  if(o&&o.before&&o.t<trail){old=o.before[0];k=1-o.t/trail}
  const melt=ghost&&m.clip==='fall'                                                              // a beaten ghost melts away
  if(old!=null&&!melt)one(g,m,old,o.before[2]||0,.3*k)
  one(g,m,n,forward,melt&&old!=null?1-k*.6:1);if(old!=null&&melt)one(g,m,old,forward,k)
  g.restore()
  if(o){
   throwRope(g,m,o,s,false)
   if(o.f[3]==='hat'){const u=o.u,[hx,hy]=pic(m.kind,14);g.save();g.translate(mix(10,142,u)+forward,mix(-248,-30,u*u)-Math.sin(u*Math.PI)*22);g.rotate(u*2.7);g.drawImage(art[m.kind],hx+HAT[0],hy+HAT[1],HAT[2],HAT[3],-HAT[2]/2,-HAT[3]/2,HAT[2],HAT[3]);g.restore()}
  }
  g.restore()
 }
 // ---------- In the Underworld ----------
 const at=(x,y)=>({x:x*M,y:y*M})
 function enter(){
  load();const go=(k,...p)=>{const w=p.map(q=>at(...q));return mob(k,w[0].x,w[0].y,w)}
  crew=[go('ghost',[1658,1452],[1652,1436]),go('ghost',[1648,1444],[1654,1428]),go('white',[1634,1399],[1642,1402]),go('black',[1657,1400],[1650,1404]),go('ox',[1628,1382],[1614,1370])]
  crew.forEach((m,i)=>{m.lane=[-10,14,-12,12,2][i]});last=0
 }
 function tick(r){
  if(!crew)return []
  const t=r.fxTime||r.time||0,dt=last?Math.min(.05,Math.max(0,t-last)):0;last=t
  // Only one at a time strikes; the others wait their turn, so every move can be seen.
  const busy=crew.find(m=>m.clip&&m.clip!=='notice');for(const m of crew){if(busy&&busy!==m&&m.seen&&!m.clip)m.rest=Math.max(m.rest,.25);step(m,r,dt)}
  return crew
 }
 // Drawn a second time over the dark, faintly, or their dark armour is lost in the night.
 const glow=(g,m,x,y,t)=>{g.save();g.globalAlpha=LIGHT[m.kind];draw(g,m,x,y,t);g.restore()}
 const lights=()=>(crew||[]).filter(m=>m.kind==='ghost'&&m.alpha>.3).map(m=>({x:m.x,y:m.y-34,size:GHOST_LIGHT[0]*m.alpha,col:GHOST_LIGHT[1]}))
 return {KINDS,CLIPS,enter,free,tick,draw,glow,lights,play,mob,frame,ready,load,get crew(){return crew}}
})()
window.UnderworldMobs=UnderworldMobs
