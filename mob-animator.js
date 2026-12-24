// Visual time only. Fighter owns all hit tests, AI timers, damage and movement.
const MobAnimator=(()=>{
 const ink='#3A2B20',paper='#F6EFE2',dust='#C7A67B',bronze='#D9A441',ember='#E06A2B',red='#B82925'
 const tau=Math.PI*2,deg=Math.PI/180,sat=x=>Math.min(1,Math.max(x,0))
 const profiles={
  Scout:    {wind:.6, tilt:-8,  snap:12, recover:.25},
  Raider:   {wind:.39,tilt:-10, snap:14, recover:.26},
  Slinger:  {wind:.72,tilt:-15, snap:14, recover:.36},
  Brute:    {wind:1.1,tilt:-8,  snap:12, recover:.4, heavy:true},
  Vanguard: {wind:.72,tilt:-8,  snap:12, recover:.32},
  Shaman:   {wind:.72,tilt:-8,  snap:12, recover:.35},
  Chieftain:{wind:.72,tilt:-13, snap:17, recover:.38,heavy:true},
  Havoc:    {wind:.94,tilt:-12, snap:16, recover:.4, heavy:true},
  PV_Raider:   {wind:.42,tilt:-10, snap:14, recover:.26},
  PV_Slinger:  {wind:.72,tilt:-15, snap:14, recover:.36},
  PV_Smuggler: {wind:.64,tilt:-11, snap:15, recover:.30},
  PV_Brute:    {wind:1.05,tilt:-9, snap:13, recover:.40,heavy:true},
  PV_Commander:{wind:.90,tilt:-13, snap:17, recover:.38,heavy:true}
 }
 // Peach Valley camps (roam with pvCamp) get the same effects as story camps; other roaming fights stay plain.
 const noFX=r=>!!(r&&r.roam&&!r.roam.pack?.pvCamp)
 const allowFX=r=>!!(r&&((r.fighter&&!r.roam)||r.roam?.pack?.pvCamp))
 const states=['IDLE','WINDUP','STRIKE','RECOVER','HIT','BLOCKED']
 const sprites=new Map(),sheets=new Map()
 function surface(w,h){
  const img=SeaMemory.canvas()
  img.width=w;img.height=h
  return img
 }
 // Only prepare each cropped, foot-aligned sprite and its opaque flash once.
 function sprite(f){
  const strip=f.spriteStrip
  let img,x,y,w,h,count=1
  if(strip?.frames===4){
   img=strip.image
   if(!img&&strip.src){
    img=sheets.get(strip.src)
    if(!img){img=SeaMemory.image();img.src=strip.src;sheets.set(strip.src,img)}
   }
   if(img&&(img.naturalWidth||img.getContext)&&img.width>=4&&img.height){
    count=4;x=y=0;w=(img.naturalWidth||img.width)/4;h=img.naturalHeight||img.height
   }
  }
  if(count===1){
   const a=FortArt.cutout(f.unit)
   if(!a?.img.naturalWidth)return
   img=a.img;x=a.x;y=a.y;w=a.w;h=a.h
  }
  const key=count===1?f.unit:img
  let art=sprites.get(key)
  if(!art){
   const H=Math.min(h,240),W=Math.round(w*H/h)
   const tile=surface(W*count,H),white=surface(W*count,H)
   const g=tile.getContext('2d'),mask=white.getContext('2d')
   g.imageSmoothingQuality='high';g.drawImage(img,x,y,w*count,h,0,0,W*count,H)
   mask.drawImage(tile,0,0);mask.globalCompositeOperation='source-in';mask.fillStyle='#fff';mask.fillRect(0,0,W*count,H)
   art={tile,white,W,H,count};sprites.set(key,art)
  }
  return art
 }
 function actor(f){
  return f.anim??={state:'IDLE',age:0,clock:f.seed*.3||0,hold:0,flash:false,wind:0,face:1,
   plan:null,follow:false,ang:0,enraged:false,roar:0,nextEmber:0,sx:1,sy:1,dx:0,dy:0,tilt:0}
 }
 function state(a,name){a.state=name;a.age=0}
 function scene(){
  return {time:0,shake:0,strength:0,stop:0,hero:{},punch:{},next:0,
   pool:Array.from({length:40},()=>({life:0,x:0,y:0,vx:0,vy:0,duration:0,size:0,type:'',color:ink}))}
 }
 function begin(r){
  if(!allowFX(r))return
  r.mobFX=scene()
  for(const f of r.foes){actor(f);sprite(f)}
 }
 function emit(s,type,x,y,n,color){
  for(let i=0;i<n;i++){
   const v=s.pool[s.next];s.next=(s.next+1)%s.pool.length
   const z=(i+.5)/n,k=(i*13+s.next*7)%17/17
   v.type=type;v.x=x;v.y=y;v.color=color
   v.vx=(z-.5)*124;v.vy=-35-92*k;v.size=2+3*k;v.life=.19+.16*k
   if(type==='smoke'||type==='dust'){
    v.life=.4+k*.34;v.size=(type==='dust'?7:12)+k*9;v.vy=-15-25*k
   }else if(type==='ember'){
    v.x+=(k-.5)*72;v.vx=16*Math.sin(s.next*7);v.vy=-60-46*k;v.life=.8;v.size=1.5+k
   }else if(type==='scorch'){
    v.vx=v.vy=0;v.life=3.8;v.size=n===1?44:18
    if(n>1)v.x+=(z-.5)*46
   }else if(type==='spark'){v.vx*=1.65;v.life=.12+.13*k}
   v.duration=v.life
  }
 }
 function shake(s,force){
  s.strength=Math.max(force,s.shake>0?s.strength:0);s.shake=.12
 }
 function freeze(r,f,heavy){
  const s=r.mobFX,a=actor(f),delay=heavy?(f.unit==='Brute'||f.unit==='PV_Brute'?.09:f.unit==='Havoc'||f.unit==='PV_Commander'?.085:.075):.045
  a.hold=Math.max(a.hold,delay);s.stop=Math.max(s.stop,delay)
  const hero=s.hero
  hero.time=r.time;hero.walk=r.walk;hero.swing=r.swing;hero.face=r.face;hero.aim=r.aim
  hero.hand=r.hand;hero.combo=r.combo;hero.carved=r.carved;hero.hitAnim=r.hitAnim;hero.dying=r.dying
  hero.staff=r.staff;hero.hp=r.hp;hero.qiCast=r.qiCast;hero.dodge=r.dodge
  hero.punch=r.punch?Object.assign(s.punch,r.punch):null
  if(heavy)shake(s,(f.unit==='Havoc'||f.unit==='PV_Commander')&&f.phase2?4:2.8)
 }
 function hero(r){
  const s=r.mobFX
  if(!s?.stop||r.travel||r.dying||noFX(r))return r
  s.hero.x=r.x;s.hero.y=r.y
  return s.hero
 }
 function hit(r,f,basic,braced){
  if(!r.mobFX||!f.unit||noFX(r)||r.travel)return
  const a=actor(f)
  a.face=r.x>=f.x?1:-1
  state(a,braced?'BLOCKED':'HIT');a.flash=!braced
  freeze(r,f,!basic||r.punch?.id>=2||profiles[f.unit].heavy)
  if(braced)emit(r.mobFX,'spark',f.x+(f.unit==='Vanguard'?-14:17)*a.face,f.y-4,9,bronze)
  else emit(r.mobFX,'spark',f.x+10*a.face,f.y-6,4,paper)
 }
 function contact(r,f){
  if(!r.mobFX||noFX(r))return
  if(f.anim?.state==='STRIKE')f.anim.age=.039
  if(r.dying){r.mobFX.stop=0;shake(r.mobFX,3.2)}else freeze(r,f,profiles[f.unit].heavy)
  emit(r.mobFX,'spark',r.x,r.y-6,5,bronze)
 }
 function strike(r,f,p){
  if(!r.mobFX)return
  const a=actor(f),s=r.mobFX,k=f.unit
  state(a,'STRIKE');a.age=.012;a.plan=p;a.ang=p.a;a.face=Math.cos(p.a)>=0?1:-1;a.follow=!!p.follow
  a.flash=false
  if(k==='Scout'||k==='PV_Smuggler')emit(s,'dust',f.x,f.y+20,5,dust)
  if(k==='Brute'||k==='PV_Brute'){
   emit(s,'dust',f.x+65*Math.cos(p.a),f.y+65*Math.sin(p.a),9,dust)
   emit(s,'pebble',f.x+65*Math.cos(p.a),f.y+65*Math.sin(p.a),7,ink)
  }
  if(k==='Havoc'||k==='Shaman'||k==='PV_Commander'){
   if(k!=='Shaman')emit(s,'scorch',p.x,p.y,k==='Havoc'||k==='PV_Commander'?3:1,ink)
   emit(s,'smoke',p.x,p.y,5,ink)
  }
  if(k==='Havoc'||k==='PV_Commander')shake(s,f.phase2?4:2.5)
 }
 function summon(r,f){if(r.mobFX)emit(r.mobFX,'smoke',f.x,f.y,8,ink)}
 function animate(s,f,r,dt){
  const a=actor(f),k=f.unit,p=f.plan
  const rage=k==='Chieftain'&&(r.battleTime>=25||f.hp<f.max*.5)||(k==='Havoc'||k==='PV_Commander')&&(f.phase2||r.battleTime>=(k==='Havoc'?HavocBoss.FURY:45))
  if(rage&&!a.enraged){a.enraged=true;a.roar=.3}
  if(a.enraged&&(a.nextEmber-=dt)<=0){
   a.nextEmber=.098;emit(s,'ember',f.x,f.y+20,1,s.next%3?red:ember)
  }
  if(a.hold>0){
   const wait=Math.min(dt,a.hold);dt-=wait;a.hold-=wait
   if(!dt)return
  }
  a.age+=dt;a.clock+=dt;a.roar=Math.max(0,a.roar-dt)
  if(a.state==='HIT'||a.state==='BLOCKED'){
   if(a.age<(a.state==='BLOCKED'?.1:.17))return
   a.flash=false;state(a,'IDLE')
  }
  if(p){
   if(a.state!=='WINDUP')state(a,'WINDUP')
   a.wind=sat(1-p.left/p.duration);a.ang=p.a;a.follow=!!p.follow;a.face=Math.cos(p.a)>=0?1:-1
   return
  }
  if(a.state==='STRIKE'&&a.age>=.04){a.state='RECOVER';a.age-=.04}
  if(a.state==='RECOVER'&&a.age>=profiles[k].recover)state(a,'IDLE')
  if(a.state==='WINDUP')state(a,'IDLE')
  if(a.state==='IDLE')a.face=k==='Vanguard'&&Number.isFinite(f.faceAngle)?(Math.cos(f.faceAngle)>=0?1:-1):(r.x>=f.x?1:-1)
 }
 function tick(r,dt){
  const s=r.mobFX
  if(!s||r.travel||noFX(r))return
  s.time+=dt;s.shake=Math.max(0,s.shake-dt);s.stop=Math.max(0,s.stop-dt)
  for(let j=0;j<s.pool.length;j++)if(s.pool[j].life>0)s.pool[j].life-=dt
  for(let j=0;j<r.foes.length;j++)animate(s,r.foes[j],r,dt)
 }
 function pose(f){
  const a=actor(f),k=f.unit,pr=profiles[k],st=a.state
  const breath=.5-.5*Math.cos(a.clock*tau/(a.enraged?.85:1.4))
  const left=a.follow&&(k==='Raider'||k==='PV_Raider')
  let pull=0,push=0,hop=0
  if(st==='WINDUP')pull=a.wind*a.wind*(3-2*a.wind)
  if(st==='STRIKE'){pull=(1-sat(a.age/.04))**3;push=1-pull}
  if(st==='RECOVER'){
   const t=sat(a.age/pr.recover)
   push=1-t*t*(3-2*t)
   if(k==='Slinger'||k==='PV_Slinger')hop=Math.sin(Math.PI*t)
  }
  const rest=1-pull-push
  a.sx=1-.03*breath*rest+(k==='Brute'||k==='PV_Brute'?.14:.08)*pull+.15*push
  a.sy=1+.04*breath*rest-(k==='Brute'||k==='PV_Brute'?.16:.10)*pull-.12*push
  a.tilt=(left?14:pr.tilt)*pull+(left?-12:pr.snap)*push
  const along=18*push-6*pull
  a.dx=along*Math.abs(Math.cos(a.ang))-14*hop
  a.dy=along*Math.sin(a.ang)-6*hop
  if(k==='Shaman')a.dy-=4*pull
  if(k==='Vanguard'&&!f.broken&&st==='IDLE'){a.tilt=3;a.sx+=.035;a.sy-=.025}
  if(st==='BLOCKED')a.dx=2*Math.cos(a.age*150)
  if(st==='HIT')a.dx=(-8+2.5*Math.sin(a.age*130))*(1-sat(a.age/.17))
  if(st==='IDLE')a.dy-=Math.abs(Math.sin(f.gait||0))*(f.moving||0)*2.5
  if(a.roar>0){a.dx+=2*Math.sin(100*a.roar);a.tilt-=7*Math.sin(Math.PI*a.roar/.3)}
  return a
 }
 const GROUND_FLAT=.62,FEET=14
 function oval(g,x,y,w,h,col){
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=col;g.fill()
 }
 function body(g,f,size){
  const art=sprite(f)
  if(!art)return false
  const a=pose(f),st=a.state,foot=size*.4,h=size*.9,w=h*art.W/art.H
  const frame=art.count===1?0:st==='WINDUP'?1:st==='STRIKE'||st==='RECOVER'?2:st==='HIT'||st==='BLOCKED'?3:0
  g.save()
  oval(g,0,foot,size*.4,6,'#3A2B203d');oval(g,0,foot,size*.29,3.7,'#3A2B2044')
  g.translate(a.face*a.dx,foot+a.dy);g.scale(a.face,1);g.rotate(a.tilt*deg);g.scale(a.sx,a.sy)
  MobAnim.lit(g,run&&dodgeOpens(f,run),a.flash?art.white:art.tile,frame*art.W,0,art.W,art.H,-w/2,-h,w,h)
  a.flash=false
  g.restore()
  return true
 }
 // Tapered pigment bands. A dry second edge leaves gaps in the wash.
 function brush(g,r,start,end,width,col){
  g.beginPath()
  for(let j=0;j<=32;j++){
   const u=j/32,a=start+(end-start)*u,d=r+width*Math.sin(Math.PI*u)*(.55+.09*Math.sin(j*5))
   g.lineTo(d*Math.cos(a),d*Math.sin(a))
  }
  for(let j=32;j>=0;j--){
   const u=j/32,a=start+(end-start)*u,d=r-width*Math.sin(Math.PI*u)*(.43+.11*Math.cos(3*j))
   g.lineTo(d*Math.cos(a),d*Math.sin(a))
  }
  g.closePath();g.fillStyle=col;g.fill()
 }
 function glint(g,x,y,d,color){
  g.save();g.translate(x,y);g.rotate(.24);g.fillStyle=color
  g.beginPath()
  for(let i=0;i<4;i++){g.lineTo(d,0);g.lineTo(d*.16,d*.16);g.rotate(Math.PI*.5)}
  g.fill();g.restore()
 }
 function blockFlash(g,f,size){
  const a=f.anim
  if(a.state!=='BLOCKED')return
  const at=f.unit==='Vanguard'?-.21:.2
  glint(g,f.x+(a.dx+at*size)*a.face,f.y-size*.065,12*(1-a.age/.1),paper)
 }
 function streak(g,from,to,y,d,col){
  g.fillStyle=col;g.beginPath();g.moveTo(from,y);g.lineTo(from+(to-from)*.36,y-d)
  g.lineTo(to,y-.4);g.lineTo(from+(to-from)*.54,y+d*.6);g.fill()
 }
 // A thrown shot shows only its shadow on the ground, darker as it comes down.
 // Flat like the hit area itself (GROUND_FLAT), so what you see is what hits.
 let soft=null,glow=null
 function blob(core,edge){
  const t=surface(128,128),g=t.getContext('2d'),fill=g.createRadialGradient(64,64,0,64,64,64)
  fill.addColorStop(0,core);fill.addColorStop(.72,edge);fill.addColorStop(1,edge.slice(0,7)+'00')
  g.fillStyle=fill;g.fillRect(0,0,128,128)
  return t
 }
 function shadow(g,R,q,fire){
  soft=soft||blob('#1d120aff','#1d120aa0');glow=glow||blob('#ff8a2bff','#d2451c90')
  const h=R*GROUND_FLAT
  g.globalAlpha=.28+.5*q*q
  g.drawImage(soft,-R,FEET-h,2*R,2*h)
  if(fire){
   g.globalAlpha=.2+.6*q
   g.drawImage(glow,-R*.75*q,FEET-h*.75*q,1.5*R*q,1.5*h*q)
  }
  g.globalAlpha=1
 }
 function warning(g,f,s){
  const p=f.plan,k=f.unit
  if(!p||!p.ground&&!DANGER_ZONES)return
  const q=sat(1-p.left/p.duration),A=p.arc,R=p.radius,king=k==='Havoc'||k==='PV_Commander',brute=k==='Brute'||k==='PV_Brute'
  const danger=king?red:k==='Shaman'?ember:bronze
  g.save();g.translate(p.ground?p.x:f.x,p.ground?p.y:f.y)
  if(p.lane){
   g.rotate(p.a)
   const len=Math.hypot(p.x-p.ox,p.y-p.oy)
   g.beginPath();g.roundRect(-p.width,-p.width,len+2*p.width,2*p.width,p.width)
   g.fillStyle='#b47c365a';g.fill();g.strokeStyle='#664628ac';g.lineWidth=2;g.stroke()
   g.globalAlpha=.55+q*.45
   streak(g,0,len*q,0,5,ink);streak(g,0,len*q,-1,2,paper)
   for(let j=0;j<2;j++){
    const t=len-25+j*16;g.beginPath();g.moveTo(t,-10);g.lineTo(t+12,0);g.lineTo(t,10)
    g.strokeStyle=paper;g.lineWidth=3;g.stroke()
   }
  }else if(p.ground){
   const shaman=k==='Shaman'
   shadow(g,R,q,shaman)
   if(!shaman){
    const a=actor(f)
    g.translate(0,FEET)
    const x=f.x-p.x-10*a.face,y=f.y-p.y-34-FEET
    if(q>.37&&q<.7)glint(g,x,y,16*Math.sin((q-.37)/.33*Math.PI),paper)
    // The flight finishes on the original damage tick, even after a dodge.
    if(q>=.65){
     const u=sat((q-.65)/.35)
     if(!MobAnim.shot(g,f,x,y,u))for(let j=5;j>=0;j--){
      const t=Math.max(0,u-j*.04),bx=x*(1-t),by=y*(1-t)-Math.sin(Math.PI*t)*47
      g.globalAlpha=1-j*.16;oval(g,bx,by,7-j*.9,6-j*.75,j?dust:ink)
      if(!j)oval(g,bx-1,by-1,4,3,dust)
     }
    }
   }
  }else{
   g.rotate(p.a);g.beginPath();g.moveTo(0,0);g.arc(0,0,R,-A,A);g.closePath()
   g.globalAlpha=.24+.18*q;g.fillStyle=king?red:'#bc752a';g.fill()
   g.globalAlpha=.82;g.strokeStyle=king?red:'#86511f';g.lineWidth=king?5:2;g.stroke()
   g.globalAlpha=1;brush(g,R,-A,A,king?12:7,danger)
   brush(g,R-5,-A,-A+2*A*q,3,paper)
   if(brute||king){
    const reach=R*(.28+.72*q)
    brush(g,reach,-A,A,brute?10:6,brute?bronze:red)
    if(p.left<.11)brush(g,R-3,-A,A,10,paper)
   }
  }
  g.restore()
 }
 function sweep(g,f){
  const a=f.anim,p=a.plan,k=f.unit
  // The painted sheets already carry their own weapon trails.
  if(MobAnim.painted(f)||!p||a.state!=='STRIKE'&&a.state!=='RECOVER')return
  const t=a.state==='STRIKE'?a.age:a.age+.04
  const q=sat(t/.31)
  if(q>=1)return
  g.save();g.globalAlpha=1-q*q;g.translate(f.x,f.y);g.rotate(p.a)
  if(k==='Scout'||k==='Vanguard'||k==='PV_Smuggler'){
   const end=k==='Scout'||k==='PV_Smuggler'?107:93
   streak(g,k==='Scout'||k==='PV_Smuggler'?-80:9,end,0,7,ink)
   streak(g,-20,end+6,-2,4,paper);streak(g,12,end-14,6,2,dust)
  }else if(k==='Brute'||k==='PV_Brute'){
   const rad=p.radius*(.3+.7*Math.sqrt(q))
   brush(g,rad,-p.arc,p.arc,11,dust);brush(g,rad-6,-p.arc,p.arc,3,paper)
   for(let j=0;j<7;j++){g.save();g.rotate((j-3)*.32);streak(g,34,rad+8,0,2,ink);g.restore()}
  }else if(!p.ground){
   const big=k==='Havoc'||k==='Chieftain'||k==='PV_Commander',swing=p.arc
   const tip=-swing+swing*2*sat(.38+t*5.6)
   if(a.follow)g.scale(1,-1)
   const r=p.radius*.91
   brush(g,r,-swing,tip,big?23:13,ink)
   brush(g,r-2,-swing+.07,tip+.06,big?15:6,big?red:paper)
   brush(g,r+8,-swing+.28,tip,3.2,paper)
   brush(g,r-13,-swing,tip-.08,3,big?ember:ink)
  }
  g.restore()
 }
 function floor(g,r,s){
  for(let j=0;j<r.hazards.length;j++){
   const z=r.hazards[j]
   if(z.effect!=='ember')continue
   if(z.blossom&&MobAnim.prop(g,'fire',z.x,z.y,z.radius*3.1,0,sat(z.life*3)))continue
   if(z.flat){
    // Scorched ground with a few low flames, no ring.
    const R=z.radius
    g.save();g.translate(z.x,z.y+FEET);g.globalAlpha=sat(z.life*3)*.8
    soft=soft||blob('#1d120aff','#1d120aa0');glow=glow||blob('#ff8a2bff','#d2451c90')
    g.drawImage(soft,-R,-R*GROUND_FLAT,2*R,2*R*GROUND_FLAT)
    g.drawImage(glow,-R*.8,-R*.8*GROUND_FLAT,1.6*R,1.6*R*GROUND_FLAT)
    for(let i=0;i<7;i++){
     const t=i*2.4,d=R*(.2+.1*i),x=d*Math.cos(t),y=d*Math.sin(t)*GROUND_FLAT,h=8+3*Math.sin(s.time*9+i*2)
     oval(g,x,y-h*.5,3.6,h,ember);oval(g,x,y-h*.3,1.8,h*.55,'#ffd98a')
    }
    g.restore();continue
   }
   g.save();g.translate(z.x,z.y);g.globalAlpha=sat(z.life*3)
   oval(g,0,0,z.radius,z.radius,'#7a2a1b87')
   brush(g,z.radius,0,tau,6,ember)
   g.rotate(s.time*.9)
   for(let i=0;i<4;i++){g.rotate(1.58);brush(g,z.radius*.68,-.82,.64,4,bronze)}
   g.restore()
  }
  for(let j=0;j<r.foes.length;j++){
   const f=r.foes[j],a=actor(f)
   if(a.enraged){
    g.save();g.translate(f.x,f.y+FortArt.sizes[f.unit]*.4);g.scale(1,.42)
    const d=f.unit==='Havoc'||f.unit==='PV_Commander'?58:39
    oval(g,0,0,d,d,'#B829253c')
    for(let i=0;i<3;i++){
     const t=(s.time*1.5+i/3)%1
     g.globalAlpha=(1-t)*.9;g.rotate(2.1);brush(g,d*(.69+.42*t),-.18,5.8,10,red)
    }
    g.restore()
   }
   if(f.unit==='Vanguard'&&!f.broken){
    g.save();g.translate(f.x,f.y);g.rotate(f.faceAngle)
    brush(g,36,-1.42,1.42,6,ink);brush(g,36,-1.42,1.42,3,bronze);g.restore()
   }
   warning(g,f,s)
  }
 }
 function particles(g,s,front){
  for(let i=0;i<s.pool.length;i++){
   const v=s.pool[i]
   if(v.life<=0)continue
   const k=v.type
   if(front!==(k==='spark'||k==='pebble'||k==='ember'))continue
   const u=1-v.life/v.duration,t=u*v.duration,x=v.x+t*v.vx,y=v.y+t*v.vy
   g.globalAlpha=1-u
   if(k==='scorch'){
    g.save();g.translate(x,y);g.scale(1,.61);g.rotate(i)
    brush(g,v.size*.77,-.14,5.88,v.size*.64,ink)
    for(let j=0;j<6;j++){g.rotate(1.047);streak(g,-5,v.size,0,3,red)}
    g.restore()
   }else if(k==='smoke'||k==='dust'){
    const d=v.size*(.5+u)
    g.globalAlpha=(1-u)*.46
    oval(g,x,y,d,d*.77,v.color)
    oval(g,x+d*.5,y-5,d*.6,d*.55,v.color)
   }else if(k==='spark'){
    g.save();g.translate(x,y+125*t*t);g.rotate(Math.atan2(v.vy,v.vx))
    streak(g,-6,v.size*2,0,2.4,v.color);streak(g,-1,v.size,0,1.3,paper);g.restore()
   }else if(k==='pebble')oval(g,x,y+310*t*t,v.size,v.size*.72,ink)
   else oval(g,x+3*Math.sin(t*8),y,v.size*.63,v.size,v.color)
  }
  g.globalAlpha=1
 }
 // Reuse a single bounded transparent Canvas in two passes. No pixel readback.
 let layer,ctx,x0,y0,x1,y1
 function include(x,y,radius){
  x0=Math.min(x0,x-radius);x1=Math.max(x1,x+radius)
  y0=Math.min(y0,y-radius);y1=Math.max(y1,y+radius)
 }
 function effects(g,r,front){
  const s=r.mobFX
  if(!s||r.travel||noFX(r))return
  // Limit clear and composite bandwidth to the region actually carrying ink.
  x0=y0=Infinity;x1=y1=-Infinity
  if(!front)for(let i=0;i<r.hazards.length;i++){
   const z=r.hazards[i]
   if(z.effect==='ember')include(z.x,z.y,z.radius+8)
  }
  for(let i=0;i<r.foes.length;i++){
   const f=r.foes[i],a=f.anim,p=f.plan
   if(front){
    if(a.state==='BLOCKED')include(f.x,f.y,44)
    if(a.plan&&!a.plan.ground&&(a.state==='STRIKE'||a.state==='RECOVER'&&a.age<.27))
     include(f.x,f.y,a.plan.lane?120:a.plan.radius+24)
   }else{
    if(a.enraged)include(f.x,f.y+32,78)
    if(f.unit==='Vanguard'&&!f.broken)include(f.x,f.y,44)
    if(p){
     if(p.lane){
      include(f.x,f.y,36);include(p.x,p.y,36)
     }else if(p.ground){
      include(p.x,p.y,p.radius+10)
      if(f.unit==='Slinger'||f.unit==='PV_Slinger')include(f.x,f.y-42,62)
     }else include(f.x,f.y,p.radius+14)
    }
   }
  }
  for(let i=0;i<s.pool.length;i++){
   const v=s.pool[i]
   if(v.life<=0||front!==(v.type==='spark'||v.type==='pebble'||v.type==='ember'))continue
   const t=v.duration-v.life
   include(v.x+v.vx*t,v.y+v.vy*t+(v.type==='pebble'?310:v.type==='spark'?125:0)*t*t,v.size*1.7+12)
  }
  if(x0===Infinity)return
  if(!layer){layer=surface(1,1);ctx=layer.getContext('2d')}
  const d=Math.min(gameHUD.scale,1.5)
  const w=Math.min(gameHUD.width+14,900),h=Math.min(gameHUD.height+14,900)
  const o=w===900||h===900?(r.roam?.pack?.pvCamp?r.roam.pack.pvCamp:Fighter.target(r)):null
  const left=w===900?o.x-450:r.x-w/2,top=h===900?o.y-450:r.y-gameHUD.center()-7
  const x=Math.max(Math.floor(x0),left),y=Math.max(Math.floor(y0),top)
  const W=Math.ceil((Math.min(x1,left+w)-x)*d),H=Math.ceil((Math.min(y1,top+h)-y)*d)
  if(W<=0||H<=0)return
  const bw=Math.ceil(w*d),bh=Math.ceil(h*d)
  if(layer.width!==bw||layer.height!==bh){layer.width=bw;layer.height=bh}
  ctx.setTransform(d,0,0,d,-x*d,-y*d);ctx.clearRect(x-1,y-1,W/d+2,H/d+2)
  if(!front)floor(ctx,r,s)
  else for(let i=0;i<r.foes.length;i++){
   const f=r.foes[i]
   sweep(ctx,f)
   blockFlash(ctx,f,FortArt.sizes[f.unit])
  }
  particles(ctx,s,front)
  g.drawImage(layer,0,0,W,H,x,y,W/d,H/d)
 }
 function camera(g,r){
  const s=r.mobFX
  if(!s?.shake||r.travel||noFX(r))return
  const d=s.strength*(s.shake/.12)
  g.translate(d*Math.cos(s.shake*180),d*.74*Math.sin(s.shake*146))
 }
 // The console inspector owns a separate foe, clock and particle pool. Never
 // put it in the story roster or dispatch attacks to the live damage handlers.
 let preview
 function debug(id,mode='CYCLE',spriteStrip){
  if(id==null||String(id).toUpperCase()==='STOP'){preview?.close();return}
  const names=Object.keys(profiles),key=String(id).toLowerCase().replace(/[^a-z0-9]/g,'')
  const unit=names.find((n,i)=>n.toLowerCase()===key||String(i+1)===key||Fighter.titles[n].toLowerCase().replace(/[^a-z]/g,'')===key)
  if(!unit)throw Error('Use '+names.join(', '))
  const requested=String(mode).toUpperCase().replace(/[-_ ]/g,'')
  const action=({STAGGER:'HIT',BLOCK:'BLOCKED',POISE:'BLOCKED',ENRAGED:'ENRAGE',PHASE2:'ENRAGE'})[requested]||requested
  if(!states.includes(action)&&!['ENRAGE','CYCLE','SUMMON'].includes(action))throw Error('Use '+states.join(', ')+', ENRAGE, SUMMON or CYCLE')
  preview?.close()
  const box=document.createElement('div'),cv=surface(960,640),g=cv.getContext('2d')
  box.id='mobPreview'
  box.style.cssText='position:fixed;z-index:2147483646;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,110vh,560px);background:#152d28;border:1px solid #d9a441;border-radius:16px;overflow:hidden;box-shadow:0 12px 50px #0009;color:#fff1cb;font:600 15px system-ui'
  box.innerHTML='<div style="padding:13px 15px;display:flex;align-items:center;gap:10px"><b style="flex:1"></b><span style="font-size:11px;color:#ffe494"></span><button type="button" aria-label="Close preview" style="margin:0;padding:3px 9px">✕</button></div>'
  box.querySelector('b').textContent=Fighter.titles[unit]
  const tag=box.querySelector('span')
  cv.style.cssText='width:100%;display:block';box.append(cv);document.body.append(box)
  const slot=box.querySelector('button')
  const f={unit,x:170,y:175,hp:100,max:100,t:0,seed:0,faceAngle:0,spriteStrip}
  const s=scene(),a=actor(f),r={foes:[f],x:unit==='Slinger'||unit==='Shaman'?364:248,y:175,hazards:[],mobFX:s,battleTime:0,preview:true}
  const size=FortArt.sizes[unit]*1.55
  let elapsed=0,prev=0,frameId=0,prevLabel='',frozen=false
  function reset(){
   s.time=s.shake=s.stop=s.next=0
   a.age=a.clock=a.wind=a.ang=0;a.follow=false;a.face=1
   elapsed=0;a.hold=0;a.flash=false;a.roar=0;a.enraged=false;a.nextEmber=0
   state(a,'IDLE');a.plan=null;f.plan=null;f.combo=false;f.phase2=false;f.t=0
   r.hazards.length=0;r.battleTime=0
   for(const v of s.pool)v.life=0
   if(action==='ENRAGE'){f.phase2=unit==='Havoc';r.battleTime=46;a.enraged=true;a.roar=.30}
   if(action==='HIT'||action==='BLOCKED')hit(r,f,true,action==='BLOCKED')
   if(action==='SUMMON')summon(r,f)
  }
  function wind(){
   f.t=0
   Fighter.tick(f,r,0,()=>{})
   // Let the preview linger on the same anticipation even for short attacks.
   if(f.plan&&action==='WINDUP')f.plan.left=f.plan.duration
  }
  function release(){
   const p=f.plan
   f.plan=null;strike(r,f,p)
   if(profiles[unit].heavy&&action!=='RECOVER'){a.age=.039;freeze(r,f,true)}
   if(unit==='Shaman'||unit==='Havoc')r.hazards.push({x:p.x,y:p.y,radius:unit==='Havoc'?26:49,life:1.4,effect:'ember'})
  }
  function advance(dt){
   const before=elapsed
   elapsed+=dt
   const cycle=action==='CYCLE'||action==='ENRAGE'
   if(cycle){
    if(before<.38&&elapsed>=.38)wind()
    const rate=f.phase2?1.75:unit==='Chieftain'&&r.battleTime>=25?1.5:1
    if(f.plan&&(f.plan.left-=dt*rate)<=0)release()
    const second=.38+(profiles[unit].wind+.12)/rate
    if(f.combo&&before<second&&elapsed>=second)wind()
   }else if(action==='WINDUP'){
    if(!f.plan)wind()
    if(f.plan)f.plan.left=f.plan.duration*(1-sat(elapsed/.95))
   }else if(!before&&(action==='STRIKE'||action==='RECOVER')){
    wind();release()
    if(action==='RECOVER'){state(a,'RECOVER')}
   }
   for(const z of r.hazards)z.life-=dt
   tick(r,dt)
   if(elapsed>(cycle?2.7:action==='WINDUP'?1.45:action==='IDLE'?3:.98))reset()
  }
  function render(){
   g.setTransform(2,0,0,2,0,0)
   g.fillStyle='#dfcea6';g.fillRect(0,0,480,320)
   g.save();camera(g,r)
   for(let i=0;i<240;i++)oval(g,(i*89.73)%480,(i*137.1)%320,1.2+i%6,.8,i%2?'#7c57391c':'#f6efe254')
   floor(g,r,s);particles(g,s,false)
   g.save();g.translate(f.x,f.y);body(g,f,size);g.restore()
   sweep(g,f);particles(g,s,true)
   blockFlash(g,f,size)
   g.restore()
   const label=a.enraged?'ENRAGED · '+a.state:a.state
   if(label!==prevLabel){tag.textContent=prevLabel=label}
  }
  function loop(now){
   if(!frozen){advance(prev?Math.min(.04,(now-prev)/1000):.001);render()}
   prev=now;frameId=requestAnimationFrame(loop)
  }
  function close(){
   cancelAnimationFrame(frameId);document.removeEventListener('keydown',escape);box.remove()
   if(preview?.close===close)preview=null
  }
  function escape(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',escape);slot.onclick=close
  reset();frameId=requestAnimationFrame(loop)
  return preview={close,play(){frozen=false},seek(seconds){
   frozen=true;reset()
   const end=Math.max(0,Math.min(3,Number(seconds)||0))
   for(let t=0;t<end;t+=.01)advance(Math.min(.01,end-t))
   if(end>1/60)a.flash=false
   render();return a.state
  }}
 }
 window.debugTestMobAnim=debug
 return {GROUND_FLAT,begin,tick,hit,contact,strike,summon,hero,body,effects,camera}
})()
