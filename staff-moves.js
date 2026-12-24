// The iron staff: he pulls it out of his ear as a needle, it grows to full size, and he fights with it.
// He owns it from the moment he shrinks the pillar in the Dragon Palace (quest 13). Before that, in replays of
// the older quests, and whenever he walks about on the map, he stays bare-handed. Damage and reach are the same.
// It only draws and keeps the clock of the draw; wukong-forms.js asks it for a pose. Art: tools/cut-staff.py.
const StaffMoves=(()=>{
 // ===== STAFF TUNING =====
 const DRAW={reach:.12,ear:.32,needle:.52,small:.62,grow:.84,spin:1.12} // seconds: when each part of the draw ends (hand up, hand in his ear, needle, small staff, growing, one spin)
 const OVERSHOOT=1.16              // how far the staff grows past its size before it settles
 const PUT={shrink:.24,ear:.42}    // seconds after a fight: the staff shrinks, then goes back in his ear
 const SKIP_AFTER=.2               // seconds before a tap can skip the draw
 const LUNGE=[3,4,6,8,10]          // how far he steps into a thrust, per form
 const SWING_AT=[.24,.74]          // part of a basic attack (0-1) when the staff is out, Disciple and up (the blow lands at .45)
 const BACK={x:-3,y:.5,turn:.72}   // the staff across his back while he runs in a fight: place (y in parts of his height) and slant
 // ==============================
 const names=['awakening','infant','disciple','warrior','monkeyking']
 const LONG=[214,264,264,252,257]  // length of the staff in each form's own pictures
 const NEEDLE=[[18,-119],[58,-184],[58,-185],[49,-161],[56,-170]]   // where the needle glints in the `needle` picture
 // Each frame: [x, y, width, height, feet x, feet y] in art/staff-<form>.webp. fist = his fist in `up`, from his feet.
 const table={
  awakening:{"stand":[986,0,160,213,104.1,212.3],"reach":[1237,221,161,197,100.1,196.2],"ear":[1072,221,163,200,105.0,198.5],"needle":[1400,221,137,189,116.1,187.8],"small":[0,221,173,209,105.9,207.8],"up":[462,0,168,218,100.1,217.2],"back":[1329,0,174,210,94.3,208.3],"thrust":[423,221,269,205,95.2,200.2],"sweep":[175,221,246,209,93.4,203.8],"guard":[694,221,208,203,111.2,201.1],"charge":[1148,0,179,213,89.9,209.2],"leap":[0,0,235,219,113.0,218.0],"slam":[0,432,198,183,98.8,178.0],"rest":[632,0,176,214,100.6,212.3],"shout":[904,221,166,201,109.0,199.4],"over":[237,0,223,219,125.0,217.6],"hurt":[810,0,174,214,97.5,206.0],"fist":[58.7,-125.5]},
  infant:{"stand":[0,273,193,258,128.7,256.3],"reach":[809,273,196,229,123.2,227.2],"ear":[1266,273,200,228,130.4,227.7],"needle":[305,533,199,227,122.1,220.6],"small":[195,273,198,248,132.0,247.5],"up":[602,273,205,247,122.1,245.8],"back":[1209,0,209,259,111.6,250.3],"thrust":[506,533,332,224,116.6,218.4],"sweep":[0,533,303,228,115.0,222.8],"guard":[1007,273,257,229,137.0,222.8],"charge":[790,0,208,264,100.6,256.8],"leap":[0,0,291,271,140.8,269.5],"slam":[840,533,245,199,121.6,193.0],"rest":[571,0,217,265,123.8,262.9],"shout":[395,273,205,248,134.2,246.4],"over":[293,0,276,271,155.6,269.0],"hurt":[1000,0,207,264,114.4,257.4],"fist":[72.6,-155.1]},
  disciple:{"stand":[1196,0,193,258,128.2,256.8],"reach":[620,273,188,230,115.0,227.2],"ear":[810,273,201,227,130.9,225.5],"needle":[0,531,194,224,116.6,217.8],"small":[0,273,203,256,126.0,254.1],"up":[205,273,207,249,124.3,247.0],"back":[1391,0,208,258,112.8,249.7],"thrust":[196,531,331,224,116.6,219.4],"sweep":[1271,273,303,225,115.5,220.0],"guard":[1013,273,256,227,137.5,220.6],"charge":[568,0,208,263,101.2,257.4],"leap":[0,0,289,271,139.7,269.5],"slam":[529,531,244,197,122.1,192.5],"rest":[778,0,207,263,115.0,260.2],"shout":[414,273,204,247,135.3,245.8],"over":[291,0,275,270,154.6,267.3],"hurt":[987,0,207,263,113.8,257.4],"fist":[72.6,-155.1]},
  warrior:{"stand":[758,0,181,254,136.5,252.0],"reach":[1112,270,196,248,128.1,242.0],"ear":[725,270,188,249,130.2,247.3],"needle":[319,523,189,245,126.0,238.9],"small":[941,0,195,254,134.4,253.6],"up":[279,0,211,258,132.3,256.2],"back":[1310,270,198,247,107.6,238.4],"thrust":[0,523,317,247,112.4,242.0],"sweep":[0,270,290,251,111.3,245.7],"guard":[1138,0,245,253,132.3,245.7],"charge":[292,270,214,251,112.4,245.2],"leap":[0,0,277,268,133.4,266.2],"slam":[510,523,238,227,121.3,222.6],"rest":[508,270,215,251,127.6,245.7],"shout":[915,270,195,249,129.2,247.8],"over":[492,0,264,257,149.1,255.2],"hurt":[1385,0,209,252,120.8,246.2],"fist":[68.2,-147.3]},
  monkeyking:{"stand":[772,0,188,258,133.2,256.8],"reach":[0,274,190,255,122.0,254.7],"ear":[627,274,193,254,123.0,253.1],"needle":[822,274,186,254,114.5,252.0],"small":[962,0,197,258,125.7,257.3],"up":[278,0,225,263,134.8,261.6],"back":[532,531,216,250,115.0,249.3],"thrust":[200,531,330,252,112.9,245.6],"sweep":[1010,274,297,254,106.5,248.2],"guard":[1161,0,249,256,124.7,254.7],"charge":[1309,274,216,254,104.9,247.2],"leap":[0,0,276,272,124.1,270.2],"slam":[750,531,244,230,117.2,226.8],"rest":[192,274,220,255,122.5,254.1],"shout":[0,531,198,253,123.0,252.0],"over":[505,0,265,262,140.7,260.5],"hurt":[414,274,211,255,111.8,253.6],"fist":[79.7,-149.8]},
 }
 const art=[];let loose=null
 const image=src=>{const i=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image();i.src=src;return i}
 const sheet=form=>{loose=loose||image('art/staff.webp');art[form]=art[form]||image('art/staff-'+names[form]+'.webp');return art[form].naturalWidth&&loose.naturalWidth?art[form]:null}
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-v)**3,size=form=>WukongForms.HEIGHT[form]/WukongForms.packed[form]
 let always=false                  // test links: he has the staff whatever the save says
 function owns(r){
  if(always)return true
  if(!r?.seaTest&&mountainReplay&&!mountainReplay.home)return false
  return ((r?.seaTest||db.palace)?.step||0)>=(window.PalaceQuests?.STEP.serpent??5)
 }
 // ---- The clock. True while he is still drawing it: the fight waits for him. ----
 function begin(r,from=0){r.staff={t:from,put:null}}
 function tick(r,dt){
  if(r.ravine||!owns(r)){r.staff=null;return false}
  if(!sheet(formStage))return false
  const s=r.staff
  if(r.travel){
   if(!s||s.show)return false
   s.put=(s.put??-dt)+dt
   if(s.put>=PUT.ear||r.walk||r.travel.full||s.t<DRAW.spin)r.staff=null
   return false
  }
  if(!r.foes.length)return false
  if(!s||s.put!=null){
   r.tapQueued=null
   begin(r,r.roam?.pack?.sea==='serpent'?DRAW.needle:0)   // the first time it is already in his hand
   return true
  }
  if(s.t>=DRAW.spin)return false
  s.t+=dt;r.time=(r.time||0)+dt
  if(s.t>SKIP_AFTER&&(r.tapQueued||r.punch||r.dodge||r.charging>0||r.qiCast||r.hitAnim||r.stone||r.animal||r.cloudTarget))s.t=DRAW.spin
  return s.t<DRAW.spin
 }
 // ---- Which picture ----
 function drawPose(t){
  if(t<DRAW.reach)return {key:'reach'}
  if(t<DRAW.ear)return {key:'ear'}
  if(t<DRAW.needle)return {key:'needle',glint:(t-DRAW.ear)/(DRAW.needle-DRAW.ear)}
  if(t<DRAW.small)return {key:'small'}
  if(t<DRAW.grow){const k=(t-DRAW.small)/(DRAW.grow-DRAW.small);return {key:'up',long:k<.7?.3+(OVERSHOOT-.3)*ease(k/.7):OVERSHOOT-(OVERSHOOT-1)*(k-.7)/.3,flash:1-k}}
  if(t<DRAW.spin){const k=(t-DRAW.grow)/(DRAW.spin-DRAW.grow);return {key:'up',long:1,spin:k}}
  return {key:'guard'}
 }
 // Null: nothing to do with the staff. {back:true}: his usual picture, with the staff across his back.
 function pose(r,form,maxHp){
  const s=r.staff;if(!s||r.carved||!sheet(form))return null
  if(s.put!=null)return s.put<PUT.shrink?{key:'up',long:Math.max(.06,1-ease(s.put/PUT.shrink))}:{key:'reach'}
  if(s.t<DRAW.spin)return drawPose(s.t)
  const t=r.time||0,p=r.punch,step=LUNGE[form]
  if(r.qiCast){
   const q=clamp(r.qiCast.t/r.qiCast.dur),up=-16*Math.sin(Math.min(1,q*2)*Math.PI)
   if(r.qiCast.kind==='pillar')return {key:q<.35?'over':'rest'}
   if(r.qiCast.kind==='sunder')return q<.5?{key:'leap',y:up}:{key:q<.85?'slam':'rest'}
   return q<.5?{key:'leap',y:up*.8}:{key:'guard'}
  }
  if(r.dodge)return {back:true}
  if(r.charging>0)return {key:'charge',x:Math.sin(t*70)*.6*r.charging}
  if(p?.heavy){
   const down=HEAVY_HIT_AT-.05
   if(p.t<HEAVY_CHARGE)return {key:'charge'}
   if(p.t<down)return {key:'leap',y:-14*Math.sin((p.t-HEAVY_CHARGE)/(down-HEAVY_CHARGE)*Math.PI)}
   return p.t<HEAVY_TIME-.08?{key:'slam',sy:p.t<HEAVY_HIT_AT+.05?.95:1}:{key:'rest'}
  }
  // The four hits: 1 thrust, 2 side sweep, 3 the staff whirls around his fist and hits everyone close, 4 over his head and down.
  if(p){const n=p.id%4;return n===2?{key:'up',long:1,spin:clamp(p.t/.21),blur:.3}:p.t<(n===3?.06:.05)?{key:WIND[n]}:p.t<(n===3?.21:.17)?hit(n,step):{key:'guard',x:2}}
  if(r.swing>0){
   const q=1-Math.min(1,r.swing),n=(r.combo||0)%4,[a,b]=n===3?[.36,.84]:SWING_AT
   if(n===2)return q<.84?{key:'up',long:1,spin:q/.84,blur:.3,x:step*.6}:{key:'guard',x:step*.3}
   return q<a?{key:WIND[n],x:-3*q/a,y:n===3?-7*Math.sin(q/a*Math.PI*.5):0}:q<b?hit(n,step):{key:'guard',x:step*.4}
  }
  if(r.hitAnim)return {key:r.hitAnim.t<r.hitAnim.dur*.7?'hurt':'guard'}
  if(r.walk)return {back:true}
  if(r.qiSeconds!=null)return null
  const breathe={sy:1+.012*Math.sin(t*2.8)}
  return {...breathe,key:r.hp>0&&r.hp<=maxHp*.25?'rest':'guard'}      // worn out: he leans on it
 }
 const WIND=['back','charge','up','over'],hit=(n,step)=>n===1?{key:'sweep',x:step*.8}:n===3?{key:'slam',x:step*1.5}:{key:'thrust',x:step}
 // ---- Drawing. His feet are on (0, 0) and he faces right. ----
 // The loose staff, standing up around its middle. The gold ends keep their shape while it grows.
 function rod(ctx,form,long,turn,thick=1){
  const k=size(form)*LONG[form]/266,H=266*k*long,W=13*k*thick,cap=Math.min(43*k*thick,H*.3)
  ctx.save();ctx.rotate(turn)
  ctx.drawImage(loose,0,0,13,43,-W/2,-H/2,W,cap)
  ctx.drawImage(loose,0,43,13,180,-W/2,-H/2+cap,W,H-2*cap)
  ctx.drawImage(loose,0,223,13,43,-W/2,H/2-cap,W,cap)
  ctx.restore()
 }
 function glow(ctx,r,a){
  const g=ctx.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'rgba(255,246,196,'+a+')');g.addColorStop(.35,'rgba(255,205,90,'+a*.45+')');g.addColorStop(1,'rgba(255,190,60,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()
 }
 function figure(ctx,form,key){const [x,y,w,h,fx,fy]=table[names[form]][key],k=size(form);ctx.drawImage(art[form],x,y,w,h,-fx*k,-fy*k,w*k,h*k)}
 function frame(ctx,form,p){
  const k=size(form),fist=table[names[form]].fist
  if(p.long){
   ctx.save();ctx.translate(fist[0]*k,fist[1]*k)
   const spin=p.spin==null?0:Math.PI*2*(p.spin*p.spin*(3-2*p.spin))
   if(p.flash>0)glow(ctx,16+26*p.flash,.8*p.flash)
   if(p.spin>0)for(let j=5;j>0;j--){ctx.globalAlpha=(p.blur||.13)*(1-j/7);rod(ctx,form,1,spin-j*.24*Math.sin(p.spin*Math.PI))}
   ctx.globalAlpha=1;rod(ctx,form,p.long,spin,Math.min(1,.55+.45*p.long));ctx.restore()
  }
  figure(ctx,form,p.key)
  if(p.glint!=null){
   ctx.save();ctx.translate(NEEDLE[form][0]*k,NEEDLE[form][1]*k);const h=2.5+4*p.glint
   glow(ctx,7+7*Math.sin(p.glint*Math.PI),.9);ctx.fillStyle='#fff0b4'
   ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(.7,0);ctx.lineTo(0,h);ctx.lineTo(-.7,0);ctx.closePath();ctx.fill();ctx.restore()
  }
 }
 // Across his back while he runs or dodges. Seen from behind it lies over him, otherwise under him.
 const onTop=(r,form)=>!r.dodge&&Math.sin(r.heading||0)<(form?-.4:-.92)   // Awakening shows his face on the slant
 function slung(ctx,form){ctx.save();ctx.translate(BACK.x,-WukongForms.HEIGHT[form]*BACK.y);rod(ctx,form,1,BACK.turn);ctx.restore()}
 // Beaten: it slips out of his hand and lies in front of him.
 function dropped(ctx,r,form){
  if(!r.staff||r.staff.t<DRAW.spin||!sheet(form))return
  const q=clamp(r.dying.t/.42),H=WukongForms.HEIGHT[form]
  ctx.save();ctx.translate(H*.3+6*q,-H*.42*(1-q*q)+4);rod(ctx,form,1,.35+1.12*q);ctx.restore()
 }
 // The draw on its own, for a story scene: t runs from 0 to StaffMoves.DRAW.spin, then he stands on guard.
 function paint(ctx,x,y,form,t,face=1){
  if(!sheet(form))return false
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);frame(ctx,form,drawPose(t));ctx.restore();return true
 }
 return {DRAW,owns,begin,tick,pose,frame,slung,onTop,dropped,paint,sheet,test(){always=true}}
})()
window.StaffMoves=StaffMoves
