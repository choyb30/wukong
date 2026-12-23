// Wukong's five painted forms.
// Frames are cut from Hayden's 4x4 sheets (idle, run, attack, hit; Awakening has
// three sheets, with walking in eight directions, a fighting crouch and a defeat) by
// tools/cut-forms.py.
// Used by the game and by the Dragon Palace page. It only draws: no input,
// saves or fight rules live here.
const WukongForms=(()=>{
 // ===== LOOK TUNING · one number per form: Awakening, Infant, Disciple, Warrior, Monkey King =====
 const HEIGHT=[52,58,64,68,72]     // height on screen, feet to hair (plumes come on top)
 const IDLE_FPS=[1.4,3,3,3,2.6]    // breathing speed when standing still
 const RUN_SPEED=[1,.7,1,1,.5]     // leg speed (1 = matches walking pace)
 const RUN_FROM=[165,135]          // little Wukong breaks into a run above the first speed and drops to a walk below the second (full stick is 210)
 const RUN_SIZE=.97                // size of his running pictures next to the walking ones
 const TURN=[.38,.92]              // how steeply he moves (0-1) before he turns diagonal, then fully front or back
 const DEATH_FALL=[.25,.6]         // seconds: when he starts to fall, when he is flat on his back

 const names=['awakening','infant','disciple','warrior','monkeyking']
 const packed=[208,232,256,272,288]    // the same heights inside the art files
 // Which frames play, in order. The sheets are not perfect loops: Infant has two
 // real walking poses and Disciple's 2nd and 3rd running poses are twins. Monkey King's
 // cape is missing from idle0 and run2 and his staff from run3, so those are left
 // out or they would blink on and off.
 const idle=[[0,0,3,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[1,2,3]]
 const run=[[0,1,2,3],[1,2],[0,1,3,1],[0,1,2,3],[0,1]]
 // Diagonal walking. Upright 3 shows his chest and upleft 2 turns his head away, so they are left out.
 const diagonal={upright:[0,1,2,1],upleft:[0,3,1,3],downright:[0,1,2,3],downleft:[0,1,2,3]}
 // How far through a staff swing (0-1) the 2nd, 3rd and 4th attack frames start.
 // The blow lands at .45, so frame 3 must be showing by then.
 const swingAt=[[.2,.42,.8],[.2,.42,.8],[.2,.42,.8],[.22,.42,.8],[.2,.42,.8]]
 // Each frame: [x, y, width, height, feet x, feet y] in art/form-<name>.webp.
 const table={
  awakening:{"idle0":[871,880,152,211,58.6,209.9],"idle1":[950,1307,178,193,83.8,192.9],"idle2":[713,0,194,219,82.6,218.1],"idle3":[499,1307,158,201,63.0,200.4],"down0":[813,225,156,216,57.4,214.9],"down1":[197,664,155,213,81.9,213.7],"down2":[759,446,160,214,104.0,213.0],"down3":[189,446,165,215,96.4,214.3],"up0":[971,225,170,216,105.9,215.6],"up1":[1143,225,139,216,51.1,215.6],"up2":[356,446,171,215,61.8,214.3],"up3":[921,446,161,214,59.2,213.7],"run0":[1025,880,211,211,139.3,213.0],"run1":[0,446,187,216,126.7,215.6],"run2":[0,880,205,212,138.0,212.4],"run3":[207,880,204,212,134.9,214.9],"ready0":[543,1513,184,183,119.8,182.8],"ready1":[934,1513,215,173,143.7,172.7],"attack0":[1054,1094,232,204,119.8,204.8],"jab0":[0,1703,258,172,156.9,174.6],"attack1":[0,1307,254,204,158.8,210.5],"attack2":[659,1307,289,200,170.8,204.2],"jab1":[0,1513,291,188,180.3,204.2],"attack3":[729,1513,203,176,120.4,174.6],"hit0":[154,1094,233,210,114.1,211.2],"hit1":[293,1513,248,185,115.3,197.9],"hit2":[354,664,238,213,111.6,211.2],"hit3":[260,1703,219,166,140.6,167.0],"fall0":[1130,1307,235,193,153.2,192.2],"fall1":[481,1703,298,129,175.9,129.8],"fall2":[781,1703,333,88,191.6,91.4],"fall3":[333,0,378,221,191.6,202.3],"upright0":[413,880,231,212,150.4,211.7],"upright1":[529,446,228,215,152.2,213.5],"upright2":[646,880,223,212,145.9,210.8],"upright3":[594,664,246,213,163.0,213.5],"downright0":[188,225,208,218,136.0,219.8],"downright1":[909,0,189,219,123.4,221.6],"downright2":[1084,446,197,214,136.0,218.0],"downright3":[1100,0,199,219,122.5,218.9],"upleft0":[842,664,236,213,75.7,210.8],"upleft1":[1080,664,219,213,74.8,212.6],"upleft2":[389,1094,200,210,56.8,209.9],"upleft3":[591,1094,222,209,78.4,211.7],"downleft0":[398,225,210,218,72.1,218.0],"downleft1":[0,225,186,219,61.3,218.9],"downleft2":[0,664,195,214,61.3,215.3],"downleft3":[610,225,201,218,76.6,217.1],"dash0":[256,1307,241,203,161.2,200.0],"dash1":[815,1094,237,206,162.1,205.4],"climb0":[0,0,160,223,77.5,221.6],"climb1":[162,0,169,223,77.5,222.5],"stone":[1238,880,152,211,58.6,209.9],"ghost":[0,1094,152,211,58.6,209.9]},
  infant:{"idle0":[402,0,190,234,100.9,233.0],"idle1":[0,0,199,239,108.2,238.8],"idle2":[201,0,199,239,107.2,238.8],"idle3":[978,0,190,233,100.9,232.5],"run0":[1170,0,189,232,100.4,232.0],"run1":[574,241,198,229,115.0,228.9],"run2":[774,241,208,227,116.0,226.8],"run3":[984,241,199,226,103.5,225.8],"attack0":[0,241,189,232,100.9,231.5],"attack1":[419,475,231,223,122.8,223.2],"attack2":[652,475,232,222,116.5,221.1],"attack3":[191,241,190,232,100.4,231.5],"hit0":[1185,241,178,226,96.2,225.8],"hit1":[0,475,215,226,110.8,226.8],"hit2":[217,475,200,226,109.8,225.8],"hit3":[383,241,189,231,100.4,231.0],"stone":[594,0,190,234,100.9,233.0],"ghost":[786,0,190,234,100.9,233.0]},
  disciple:{"idle0":[283,272,287,260,129.8,259.6],"idle1":[257,0,287,266,131.3,266.2],"idle2":[546,0,282,264,142.2,264.8],"idle3":[293,537,283,253,127.6,253.1],"run0":[348,796,338,226,164.1,225.4],"run1":[0,796,346,233,168.5,231.9],"run2":[578,537,352,238,168.5,235.6],"run3":[932,537,349,238,177.2,237.8],"attack0":[830,0,309,263,164.1,262.6],"attack1":[0,0,255,270,175.8,267.7],"attack2":[688,796,330,218,149.5,216.6],"attack3":[0,1031,344,213,161.9,212.2],"hit0":[0,272,281,263,141.5,263.3],"hit1":[1020,796,330,216,157.5,215.9],"hit2":[346,1031,303,206,138.6,200.6],"hit3":[0,537,291,257,130.6,256.0],"stone":[572,272,287,260,129.8,259.6],"ghost":[861,272,287,260,129.8,259.6]},
  warrior:{"idle0":[0,0,294,303,126.8,301.2],"idle1":[349,608,315,285,149.3,284.5],"idle2":[0,305,325,301,149.3,300.4],"idle3":[296,0,294,303,127.7,301.2],"run0":[786,1178,277,264,170.2,262.0],"run1":[719,897,321,269,184.4,267.0],"run2":[433,897,284,278,173.5,276.2],"run3":[666,608,350,285,172.7,283.7],"attack0":[657,305,305,293,175.2,292.0],"attack1":[0,1178,437,269,214.4,267.0],"attack2":[0,897,431,279,205.3,277.8],"attack3":[439,1178,345,268,161.9,267.0],"hit0":[0,608,347,287,149.3,286.2],"hit1":[1018,608,300,280,154.4,277.0],"hit2":[964,305,295,290,135.2,285.3],"hit3":[327,305,328,294,150.2,293.7],"stone":[592,0,294,303,126.8,301.2],"ghost":[888,0,294,303,126.8,301.2]},
  monkeyking:{"idle0":[0,1005,364,317,170.2,316.5],"idle1":[788,1631,390,293,173.0,293.5],"idle2":[392,344,417,327,188.6,326.6],"idle3":[809,0,391,332,176.7,332.2],"run0":[434,1631,352,296,210.7,291.7],"run1":[366,1005,485,315,233.7,314.7],"run2":[0,1324,459,305,251.2,304.6],"run3":[853,1005,374,309,245.7,310.1],"attack0":[0,344,390,330,179.4,329.4],"attack1":[421,0,386,338,219.9,335.8],"attack2":[0,0,419,342,205.2,321.1],"attack3":[815,676,444,321,204.3,308.2],"hit0":[0,1631,432,300,188.6,298.1],"hit1":[896,1324,450,301,200.6,299.0],"hit2":[461,1324,433,302,234.6,293.5],"hit3":[419,676,394,326,180.3,324.8],"stone":[811,344,417,327,188.6,326.6],"ghost":[0,676,417,327,188.6,326.6]},
 }
 const sheets=[],idleSince=new WeakMap()
 function sheet(form){
  if(!sheets[form]){
   const img=sheets[form]=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image()
   img.src='art/form-'+names[form]+'.webp'
  }
  return sheets[form].naturalWidth?sheets[form]:null
 }
 // Draws one frame with his feet on (0, 0), facing right.
 function frame(ctx,form,key,size=1){
  const [x,y,w,h,fx,fy]=table[names[form]][key],k=HEIGHT[form]/packed[form]*size
  ctx.drawImage(sheets[form],x,y,w,h,-fx*k,-fy*k,w*k,h*k)
 }
 // Running pictures, Awakening only: rows are side, toward us, away, down-right, up-right.
 const RUN_ART={src:'art/form-awakening-run.webp',w:256,h:240,x:140,y:226}
 let runImg=null
 const runSheet=()=>{
  if(!runImg){runImg=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image();runImg.src=RUN_ART.src}
  return runImg.naturalWidth?runImg:null
 }
 function runFrame(ctx,row,col){
  const a=RUN_ART,k=HEIGHT[0]/packed[0]*RUN_SIZE
  ctx.drawImage(runImg,col*a.w,row*a.h,a.w,a.h,-a.x*k,-a.y*k,a.w*k,a.h*k)
 }
 // How fast he really moves on the map, smoothed, so a gentle push of the stick stays a walk.
 // In a fight he always runs. The drawing code passes copies of the run, so this is kept per travel object.
 const pace=new WeakMap()
 function running(r){
  if(!r.travel||typeof r.travel!=='object')return true
  const x=r.px,y=r.py,t=r.time||0
  let p=pace.get(r.travel)
  if(!p)pace.set(r.travel,p={x,y,t,v:0,run:false})
  const dt=t-p.t
  if(dt<0||dt>.25){p.v=0;p.run=false}
  else if(dt>0){
   const v=Math.min(700,Math.hypot(x-p.x,y-p.y)/dt)
   p.v+=(v-p.v)*Math.min(1,dt*14)
   p.run=p.v>RUN_FROM[p.run?1:0]
  }
  if(dt){p.x=x;p.y=y;p.t=t}
  return p.run
 }
 const shade=(ctx,y=-2,w=19)=>{ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,y,w,4.4,0,0,7);ctx.fill()}
 const clamp=v=>Math.max(0,Math.min(1,v))
 // Extra art: a form gets eight walking directions, a fighting crouch, punches and
 // a painted defeat as soon as its table has those frames. Only Awakening does so far.
 const has=(form,key)=>key in table[names[form]]
 // dy is -1 going straight up the screen, 1 straight down.
 function stepFrame(form,walk,dy=0,face=1){
  const list=run[form],i=Math.floor(walk*RUN_SPEED[form]/(Math.PI/2)),steep=Math.abs(dy)
  if(steep>TURN[1]&&has(form,'up0'))return (dy<0?'up':'down')+i%4
  if(steep>TURN[0]&&has(form,'upleft0')){const way=(dy<0?'up':'down')+(face<0?'left':'right');return way+diagonal[way][i%4]}
  return 'run'+list[i%list.length]
 }
 // Picks the frame and small body movement for what he is doing now.
 function pose(r,form,maxHp){
  const t=r.time||0,p=r.punch
  if(r.travel&&typeof r.travel==='object'&&(r.walk||p||r.dodge||r.hitAnim||r.swing>0||r.charging>0))idleSince.delete(r.travel)
  if(r.qiCast){
   const q=clamp(r.qiCast.t/r.qiCast.dur),kind=r.qiCast.kind
   if(kind==='sunder')return q<.5?{key:'attack1',y:-16*Math.sin(q*Math.PI*2)}:{key:q<.8?'attack2':'attack3'}
   if(kind==='pillar')return {key:q<.4?'attack0':q<.8?'attack2':'attack3'}
   return q<.5?{key:'attack1',y:-14*Math.sin(q*2*Math.PI)}:{key:'hit2'}
  }
  if(r.dodge){
   const q=clamp(r.dodge.t/DODGE_TIME)
   return {key:has(form,'dash0')?q<.45?'dash0':'dash1':'run'+run[form][q<.6?0:1],y:-7*Math.sin(q*Math.PI),tilt:.2*Math.sin(q*Math.PI),sx:1+.1*Math.sin(q*Math.PI),sy:1-.1*Math.sin(q*Math.PI),dash:q}
  }
  if(r.charging>0)return {key:'attack0',x:Math.sin(t*70)*.6*r.charging}
  if(p?.heavy){
   if(p.t<HEAVY_CHARGE)return {key:'attack0'}
   if(p.t<HEAVY_HIT_AT-.05)return {key:'attack1',y:-12*Math.sin((p.t-HEAVY_CHARGE)/(HEAVY_HIT_AT-.05-HEAVY_CHARGE)*Math.PI)}
   return p.t<HEAVY_TIME-.1?{key:'attack2',sy:p.t<HEAVY_HIT_AT+.05?.94:1}:{key:'attack3'}
  }
  if(p&&has(form,'jab1'))return p.t<.05?{key:'jab0'}:p.t<.16?{key:p.id%2?'attack2':'jab1',x:4}:{key:'jab0',x:2}
  if(p)return p.t<.05?{key:'attack1'}:{key:p.t<.15?'attack2':'attack3',x:3}
  if(r.swing>0){
   const q=1-Math.min(1,r.swing),[a,b,d]=swingAt[form]
   return {key:'attack'+(q<a?0:q<b?1:q<d?2:3),x:3*Math.sin(q*Math.PI)}
  }
  if(r.hitAnim){
   const q=r.hitAnim.t/r.hitAnim.dur
   return {key:'hit'+(q<.3?0:q<.62?1:q<.85?2:3)}
  }
  if(form===0&&running(r)&&r.walk&&runSheet()){
   const dy=Math.sin(r.heading||0),steep=Math.abs(dy),col=Math.floor(r.walk/(Math.PI/2))%4
   const row=steep>TURN[1]?dy<0?2:1:steep>TURN[0]?dy<0?4:3:0
   return {run:[row,col],y:col%2?-1:-3}   // off the ground on the long strides
  }
  if(r.walk)return {key:stepFrame(form,r.walk,Math.sin(r.heading||0),r.face),y:-1.6*Math.abs(Math.sin(r.walk*RUN_SPEED[form]))}
  if(r.qiSeconds!=null)return {key:'attack0'}
  const breathe={sy:1+.012*Math.sin(t*2.8)}
  if(r.travel&&typeof r.travel==='object'){
   if(!idleSince.has(r.travel))idleSince.set(r.travel,t)
   const still=t-idleSince.get(r.travel),left=r.notice-t
   if(r.message?.startsWith?.('Rested at ')&&left>2.3)return {key:left>2.55?'hit2':'hit3'}
   if(form===0&&r.message?.startsWith?.('Recovered · ')&&left>3.4)return hop((4-left)/.6)
   if(form===0&&r.hp>maxHp*.25){
    if(still>=30)return {...breathe,key:'fall1'}         // curls up and dozes off
    if(still>=8&&still%8<.9)return hop(still%8/.9)       // a restless little jump
   }
  }
  if(form===0&&r.hp>0&&r.hp<=maxHp*.25)return {...breathe,key:'hit3'}   // tired
  if(r.foes?.length&&!r.travel&&has(form,'ready0'))return {...breathe,key:'ready'+Math.floor(t*IDLE_FPS[form])%2}
  const list=idle[form]
  return {...breathe,key:'idle'+list[Math.floor(t*IDLE_FPS[form])%list.length]}
 }
 const hop=q=>q<.25||q>.85?{key:'idle1'}:{key:'idle2',y:-9*Math.sin((q-.25)/.6*Math.PI)}
 function chargeGlow(ctx,q,t){
  const pulse=1+.08*Math.sin(t*18)
  ctx.save();ctx.translate(0,-25)
  const g=ctx.createRadialGradient(0,18,6,0,18,44*pulse)
  g.addColorStop(0,'rgba(255,244,160,'+(.28+.34*q)+')');g.addColorStop(.6,'rgba(255,196,68,'+(.2+.25*q)+')');g.addColorStop(1,'rgba(255,176,40,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,18,46*pulse,22*pulse,0,0,7);ctx.fill()
  ctx.strokeStyle='rgba(255,232,126,'+(.55+.4*q)+')';ctx.lineWidth=2.4
  ctx.beginPath();ctx.ellipse(0,19,28+14*q,12+6*q,0,0,Math.PI*2*q);ctx.stroke()
  ctx.strokeStyle='rgba(255,250,210,'+(.38+.4*q)+')';ctx.lineWidth=1.6
  ctx.beginPath();ctx.ellipse(0,19,22,9.5,0,t*5,t*5+Math.PI*1.3);ctx.stroke()
  for(let j=0;j<6;j++){
   const a=t*3.8+j*1.05,rad=22+Math.sin(t*6+j)*8,y=16-((t*44+j*17)%44)
   ctx.fillStyle='rgba(255,244,174,'+(.45+.45*q)+')'
   ctx.beginPath();ctx.arc(Math.cos(a)*rad,y,1.8+q*1.1,0,7);ctx.fill()
  }
  ctx.restore()
 }
 // He is knocked down, then his golden spirit rises.
 function death(ctx,r,form){
  const t=r.time||0,d=r.dying,s=d.cardShown?d.dur:d.t,[a,b]=DEATH_FALL
  // Disciple and Monkey King sink to one knee instead: on their backs, the staff
  // would stand on end.
  const painted=has(form,'fall3'),kneel=form===2||form===4,q=clamp((s-a)/(b-a)),fall=kneel||painted?0:q*q,lift=clamp((s-1)/(d.dur-1)),H=HEIGHT[form]
  shade(ctx,-2,19+9*fall)
  ctx.scale(r.face||1,1)
  if(painted){
   // Knocked back, crawls, collapses, then turns to ash.
   const ash=clamp((s-1.15)/.6)
   ctx.save()
   if(ash<1){ctx.globalAlpha=1-ash;frame(ctx,form,s<.25?'hit1':s<.5?'hit3':s<.72?'fall0':s<.95?'fall1':'fall2')}
   if(ash>0){ctx.globalAlpha=ash;frame(ctx,form,'fall3')}
   ctx.restore()
  }else{
  ctx.save();ctx.globalAlpha=1-.35*lift
  ctx.translate(H*.42*fall,-H*.24*fall);ctx.rotate(-1.42*fall)
  frame(ctx,form,s<a*.6?'hit0':kneel&&q>.4?'hit2':'hit1');ctx.restore()
  }
  if(!lift)return
  const y=-H*.95*lift+(d.cardShown?Math.sin(t*2.4)*2.2:0),mid=y-H*.5
  const g=ctx.createRadialGradient(0,mid,4,0,mid,H)
  g.addColorStop(0,'rgba(255,244,180,'+.42*lift+')');g.addColorStop(.55,'rgba(246,198,86,'+.18*lift+')');g.addColorStop(1,'rgba(246,198,86,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,mid,H,0,7);ctx.fill()
  for(let j=0;j<8;j++){
   const k=(t*1.1+j*.37)%1
   ctx.fillStyle='rgba(255,246,195,'+(Math.sin(k*Math.PI)*.78*lift).toFixed(3)+')'
   ctx.beginPath();ctx.arc(Math.sin(t*2.4+j*1.7)*(12+k*16),-10-k*H*1.5,1.4+(j%2)*.9,0,7);ctx.fill()
  }
  ctx.save();ctx.globalAlpha=.72*lift;ctx.translate(0,y);frame(ctx,form,'ghost',.9);ctx.restore()
 }
 function draw(ctx,r,form,maxHp){
  if(!sheet(form))return false
  ctx.save();ctx.translate(r.x,r.y+25)
  try{
   if(r.dying){death(ctx,r,form);return true}
   if(r.carved){shade(ctx);ctx.scale(r.face||1,1);frame(ctx,form,'stone');return true}
   const p=pose(r,form,maxHp)
   if(r.charging>0)chargeGlow(ctx,r.charging,r.time||0)
   shade(ctx)
   if(p.run?p.run[0]!==1&&p.run[0]!==2:!/^(up|down|idle)/.test(p.key)||form)ctx.scale(r.face||1,1)
   const place=back=>{ctx.translate((p.x||0)-back,p.y||0);ctx.rotate(p.tilt||0);ctx.scale(p.sx||1,p.sy||1);p.run?runFrame(ctx,...p.run):frame(ctx,form,p.key)}
   if(p.dash!=null)for(const k of [2,1]){ctx.save();ctx.globalAlpha=(1-p.dash)*.3/k;place(k*11);ctx.restore()}
   place(0)
   return true
  }finally{ctx.restore()}
 }
 // His stone statue, for Stone form and the Stone Decoy. Feet at (x, y).
 function statue(ctx,form,x,y,face=1){
  if(!sheet(form))return false
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);frame(ctx,form,'stone');ctx.restore()
  return true
 }
 // The Dragon Palace is its own page, with its own walking clock.
 function drawSea(ctx,actor,t,trip){
  const form=trip?.form
  if(!sheet(form))return false
  const size=1.08*(actor.scale||1),list=idle[form]
  const key=actor.walk?stepFrame(form,actor.walk*1.75,actor.dy,actor.face):form===0&&trip.hp<=trip.max*.25?'hit3':'idle'+list[Math.floor(t*IDLE_FPS[form])%list.length]
  ctx.save();ctx.translate(actor.x,actor.y+5);if(!/^(up|down|idle)/.test(key)||form)ctx.scale(actor.face||1,1)
  frame(ctx,form,key,size)
  ctx.restore()
  return true
 }
 const portrait=form=>'art/portrait-'+names[form]+'.webp'
 const face=form=>'art/face-'+names[form]+'.webp'   // still picture for the small round frames
 return {pose,draw,drawSea,statue,sheet,portrait,face,HEIGHT}
})()
window.WukongForms=WukongForms
