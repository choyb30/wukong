// Hair Clones: Wukong plucks a few hairs and they turn into small copies of him. Each copy picks an enemy, runs
// at him, hits, and for a moment draws his blows. app.js calls begin (cast), tick (tickArts), target (step) and the drawing.
// How many copies there are is in abilities.js (POWER, row 6).
const HairClones=(()=>{
 // HAIR CLONE TUNING
 const HIT=[.45,.31,.17]    // damage of one blow at rank 1, 2 and 3, as a share of a plain hit of his: more copies hit a little softer each
 const BOSS=.7              // the same against a boss
 const SPEED=330            // how fast they run (Wukong runs about 205 in a fight)
 const REACH=40,BIG=16      // how near they stand to hit, and how much further from a boss
 const SWING=.36,LAND=.45   // seconds one blow takes, and the part of it at which it lands
 const REST=.42             // seconds between two blows
 const LURE=1.7,CALM=1.6    // an enemy goes for a copy this long, then leaves the copies alone this long. Bosses never do
 const NOTICE=105           // how near a copy has to be to draw an enemy
 const LIVES=3              // blows a copy takes before it is a hair again
 const GROW=.22             // seconds from hair to copy
 const SIZE=.86             // their size next to him
 const LAST=6               // seconds they stay (the 6 of Hair Clones in cast, app.js)
 const START=[[-44,8],[44,8],[0,-46],[-66,-34],[66,-34]]   // where the hairs land around him
 // =========================
 const lures=new WeakMap()  // enemy: {c: the copy he goes for, left, calm}
 let striking=false
 const live=r=>r?.buff?.[1]>0&&r.hairs?r.hairs:[]
 const standing=c=>c.age>=GROW&&c.lives>0
 const seen=f=>f.hp>0&&HavocBoss.seen(f)>.5
 const minded=f=>f.boss||f.featured||f.guard||f.den||f.pupil||f.sea||f.uw||f.gv||f.hv   // bosses and everybody with a script of his own
 function inside(r,c){
  if(r.hall)return confineDuel(c)
  const arena=getCampArena(r);if(arena)leash(c,arena,arena.r*(r.roam?.pack?.room||ARENA_CLAMP_RATIO))
 }
 function begin(r){
  r.hairPuffs=[]
  r.hairs=START.slice(0,Abilities.value(6)).map(([x,y],n)=>{
   const c={n,x:r.x+x,y:r.y+y,fromX:r.x,fromY:r.y,age:-.05*n,face:x<0?-1:1,heading:0,walk:0,combo:n%4,hand:n%2?-1:1,swing:0,rest:.05*n,lives:LIVES,hurt:0,foe:null,staff:{t:99,put:null}}
   inside(r,c);return c})
 }
 function puff(r,x,y){(r.hairPuffs??=[]).push({x,y,t:0})}
 // The enemy with the fewest copies on him, then the nearest one.
 function choose(r,c,list){
  let best=null,low=1e9
  for(const f of r.foes){
   if(!seen(f))continue
   const v=dist(f,c)+260*list.filter(o=>o!==c&&o.lives>0&&o.foe===f).length
   if(v<low){low=v;best=f}
  }
  return best
 }
 function strike(r,c,f){
  if(dist(c,f)>REACH+(f.boss?BIG:0)+26)return
  // Shields look at where the blow comes from, so for the blow he stands where the copy stands.
  const {x,y,pop}=r,fx=r.mobFX,stop=fx?.stop,shake=fx?.shake
  r.x=c.x;r.y=c.y;striking=true
  const hit=magicHit(f,stats.atk*r.power*strikePower()*HIT[Abilities.rank()]*(f.boss?BOSS:1),true)||0
  striking=false;r.x=x;r.y=y;r.pop=pop;if(fx){fx.stop=stop;fx.shake=shake}   // no hit stop and no big number for a copy
  c.pop={value:hit||'',x:f.x+(c.n%3-1)*17,y:f.y,t:0};c.spark={x:(c.x+f.x*2)/3,y:(c.y+f.y*2)/3-6,t:0}
  if((r.fxTime||0)-(r.hairSound??-9)>.3){r.hairSound=r.fxTime||0;window.FightSounds?.hit()}
 }
 function tick(r,dt){
  if(r.hairPuffs?.length)r.hairPuffs=r.hairPuffs.filter(p=>(p.t+=dt)<.4)
  if(!(r.buff[1]>0)){if(r.hairs){for(const c of r.hairs)if(standing(c))puff(r,c.x,c.y);r.hairs=null};return}
  if(!r.hairs)begin(r)
  const list=r.hairs
  for(const f of r.foes){const l=lures.get(f);if(l){if(l.c){if((l.left-=dt)<=0&&!swinging(f)||!standing(l.c)&&!swinging(f)){l.c=null;l.calm=CALM}}else l.calm-=dt}}
  for(const c of list){
   if(c.pop&&(c.pop.t+=dt)>.5)c.pop=null
   if(c.spark&&(c.spark.t+=dt)>.16)c.spark=null
   if(c.lives<=0)continue
   const was=c.age;c.age+=dt
   if(c.age<GROW)continue
   if(was<GROW)puff(r,c.x,c.y)
   c.hurt=Math.max(0,c.hurt-dt)
   if(!c.foe||!seen(c.foe)||!r.foes.includes(c.foe)){c.foe=choose(r,c,list);c.swing=0}
   const f=c.foe;let to=null,near=0
   if(c.swing>0){
    const before=1-c.swing;c.swing=Math.max(0,c.swing-dt/SWING);c.walk=0
    if(f&&before<LAND&&1-c.swing>=LAND)strike(r,c,f)
    if(!c.swing){c.rest=REST;c.combo=(c.combo+1)%4;c.hand=-c.hand}
    continue
   }
   c.rest-=dt
   if(f){to=f;near=REACH+(f.boss?BIG:0)}
   else if(dist(c,r)>90){to=r;near=80}           // nobody to hit: he waits near Wukong
   const d=to?dist(c,to):0
   if(to&&d>near&&!c.hurt){
    const a=Math.atan2(to.y-c.y,to.x-c.x),go=Math.min(SPEED*dt,d-near)
    c.x+=Math.cos(a)*go;c.y+=Math.sin(a)*go;c.walk+=dt*16;c.heading=a
    if(Math.abs(Math.cos(a))>.1)c.face=Math.sign(Math.cos(a))
   }else c.walk=0
   // They spread out around an enemy and don't stand in each other or in Wukong.
   for(const o of [...list,r]){
    if(o===c||o!==r&&!standing(o))continue
    const gap=dist(c,o)||1
    if(gap<36){const push=(36-gap)*dt*7/gap;c.x+=((c.x-o.x)||c.n-2.2)*push;c.y+=((c.y-o.y)||1)*push}
   }
   inside(r,c)
   if(f&&d<=near+10&&c.rest<=0&&!c.hurt){c.swing=1;c.walk=0;c.face=f.x<c.x?-1:1;c.aim=Math.atan2(f.y-c.y,Math.abs(f.x-c.x))}
  }
  if(!list.some(c=>c.lives>0))r.buff[1]=0
 }
 // The copy this enemy goes for just now, or null when he goes for Wukong. Never changes in the middle of a blow.
 function target(f,r){
  const l=lures.get(f)
  if(l?.c&&live(r).includes(l.c))return l.c
  if(swinging(f)||minded(f)||l?.calm>0)return null
  let best=null,near=Math.min(NOTICE,dist(f,r))
  if(r.stone)near=NOTICE*2
  for(const c of live(r))if(standing(c)&&dist(c,f)<near){near=dist(c,f);best=c}
  if(!best)return null
  lures.set(f,{c:best,left:LURE,calm:0})
  return best
 }
 const lured=f=>!!lures.get(f)?.c
 // Runs the enemy's own turn with the copy in Wukong's place.
 function decoy(f,r,c,turn){
  const {x,y,inv,stone,bound,haze}=r
  Object.assign(r,{x:c.x,y:c.y,inv:0,stone:0})
  turn(()=>{
   f.touched=true
   if(c.lives<=0||c.hurt>0)return
   c.hurt=.3;c.swing=0;c.rest=Math.max(c.rest,.3)
   if(--c.lives<=0)puff(r,c.x,c.y)
  })
  Object.assign(r,{x,y,inv,stone,bound,haze})
 }
 // ---- Drawing ----
 // One copy, standing on the ground among the enemies.
 function draw(g,r,c){
  if(c.lives<=0)return
  if(c.age<GROW){   // still a hair in the air
   const q=Math.max(0,c.age/GROW),x=c.fromX+(c.x-c.fromX)*q,y=c.fromY-14+(c.y+18-c.fromY+14)*q-30*Math.sin(q*Math.PI)
   if(c.age>0)strand(g,x,y,q*9+c.n,1)
   return
  }
  const q=1-c.swing,young=formStage<2,end=Math.min(1,r.buff[1]*5),grown=Math.min(1,(c.age-GROW)*7+.35)*(.6+.4*end)
  g.save();g.translate(c.x,c.y+25);g.scale(SIZE*grown,SIZE*grown)
  heroSprite({...r,x:0,y:-25,hp:stats.hp,face:c.face,aim:c.aim||0,heading:c.heading,walk:c.walk,time:(r.fxTime||0)+c.n*.7,
   swing:young?0:c.swing,combo:c.combo,hand:c.hand,punch:young&&c.swing>0?{a:c.aim||0,id:c.combo,t:q*.21,hit:true}:null,
   hitAnim:c.hurt>0?{t:.3-c.hurt,dur:.3}:null,staff:r.staff&&r.staff.put==null?c.staff:null,
   charging:0,dodge:null,dying:null,qiCast:null,carved:null,pull:null,travel:null})
  g.restore()
 }
 // A hair: gold-brown with a thin dark line.
 function strand(g,x,y,turn,fade){
  g.save();g.globalAlpha=fade;g.translate(x,y);g.rotate(turn);g.lineCap='round'
  for(const [w,col] of [[4,'#2b1d14'],[2.2,'#b8743a']]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(-7,2);g.quadraticCurveTo(0,-6,7,1);g.stroke()}
  g.restore()
 }
 const PUFF=[[0,0,11],[-13,3,8],[12,4,9],[-6,-10,8],[8,-9,7]]
 // The puff of smoke, painted once.
 let puffArt=null
 function cloud(){
  if(puffArt?.width)return puffArt
  puffArt=SeaMemory.canvas();puffArt.width=136;puffArt.height=104
  const g=puffArt.getContext('2d');g.translate(68,52);g.scale(2,2)
  for(const [col,more] of [['#2b1d14',1],['#f3e6c8',0]]){g.fillStyle=col;for(const [x,y,w] of PUFF){g.beginPath();g.arc(x*1.3,y*1.2,w+more,0,7);g.fill()}}
  return puffArt
 }
 // Over everybody: puffs, sparks and small numbers.
 function over(g,r){
  for(const p of r.hairPuffs||[]){
   const q=p.t/.4,s=.6+.6*q
   g.save();g.globalAlpha=1-q*q;const im=cloud();g.drawImage(im,p.x-34*s,p.y-26*s,68*s,52*s);g.restore()
   for(let i=0;i<3;i++)strand(g,p.x+Math.cos(i*2.1+.4)*(10+26*q),p.y+Math.sin(i*2.1+.4)*(8+18*q)-8*q,i*2+q*4,1-q)
  }
  for(const c of r.hairs||[]){
   if(c.spark){
    const q=c.spark.t/.16;g.save();g.translate(c.spark.x,c.spark.y);g.globalAlpha=1-q*.7;g.fillStyle='#fff3ba';g.strokeStyle='#2b1d14';g.lineWidth=1
    g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5+c.n,d=(i%2?4:12)*(.7+.5*q);g[i?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d)}g.closePath();g.fill();g.stroke();g.restore()
   }
   if(c.pop?.value){
    g.save();g.globalAlpha=Math.min(1,(.5-c.pop.t)*5);g.font='bold 15px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#2b1d14';g.fillStyle='#f3e6c8'
    g.strokeText(c.pop.value,c.pop.x,c.pop.y-60-c.pop.t*34);g.fillText(c.pop.value,c.pop.x,c.pop.y-60-c.pop.t*34);g.restore()
   }
  }
 }
 // Enemies and copies together, from the back to the front.
 function row(g,r,foe){
  const list=live(r)
  if(!list.length)return r.foes.forEach(foe)
  for(const o of [...r.foes,...list].sort((a,b)=>a.y-b.y))o.fromX===undefined?foe(o):draw(g,r,o)
 }
 return {begin,tick,target,lured,decoy,row,over,live,get striking(){return striking}}
})()
window.HairClones=HairClones
