// Two encounters of the Spirit Road that are played by tilting the phone (Hayden, 2026-12-30):
// the cliff path (balance) and the lock pick on the sealed chests. home-ui-v2.js opens them with SpiritTrials.open.
// Both can also be played by touch or with the arrow keys. Try them without saving anything: #cliff and #lockpick.
const SpiritTrials=(()=>{
 // ===== TILT TUNING =====
 const CLIFF_FULL=.75           // how far to tilt for full strength on the path (1 = 16 degrees, so .75 is about 12)
 const LOCK_FULL=.75            // how far to tilt to turn the pick all the way (.75 = about 12 degrees)
 const DEAD=.03                 // a hand shakes this much without meaning it
 // ===== CLIFF PATH TUNING =====
 const CROSS_TIME=14            // seconds to the gate when he never wobbles
 const TOPPLE=2.5           // how fast he falls over by himself
 const STEER=4.6                // how strongly tilting pulls him back; much more and a heavy hand overshoots and throws him off
 const DAMP=2.2                 // how quickly his swaying calms down
 const GUST=[2.7,3.7]           // wind strength, weakest and strongest
 const GUST_TIME=[.9,1.5]       // seconds a gust blows
 const GUST_GAP=[.7,1.4]        // seconds between two gusts
 const GUST_WARNING=.45         // seconds you see a gust coming
 const NEARER=.2                // the closer to the gate, the harder: this much more wind and topple at the end of the path
 const TURNS=.4                 // chance that a gust swings round and hits from the other side straight away
 const TURN_WARNING=.25         // seconds you see that coming
 const HARDER=.03               // extra wind on the second and third part of the road, each
 const HAND_WIND=1.2            // buttons and arrow keys are easier than tilting, so by hand the wind blows this much harder
 const HAND_SPEED=5             // and a push builds up instead of working at once (higher = quicker)
 const WOBBLE=.55               // leaning further than this (1 = he slips) he walks slowly
 const WOBBLE_PACE=.35
 const SLIPS=3                  // slips before he is driven back
 const SLIP_TIME=1.5            // seconds to climb back up
 const STEADY=.85               // after a good night's sleep he topples this much slower
 // ===== LOCK TUNING ===== one row per lock: half the width of the gold and how far it wanders (degrees), seconds to hold
 const LOCKS=[{half:10.5,wander:17,hold:1.7},{half:8.5,wander:23,hold:1.9},{half:7,wander:29,hold:2.1}]
 const GOLD_SPEED=33            // how fast the gold wanders, degrees a second
 const GOLD_TURNS=[.8,1.6]      // seconds before it changes its mind and goes somewhere else
 const LOCK_TIME=11             // seconds per lock before the pick slips
 const MISSES=3                 // slipped picks before the seals hold
 const TURN=80                  // the pick turns this far to each side
 const TURN_SPEED=95            // fastest turn, degrees a second
 const LOSE=1.8                 // how fast a half-opened lock closes again outside the gold
 const PUSH_BACK=5              // by hand only: the lock pushes the pick around this much, so holding still is not enough
 const HAND_GOLD=1.4            // and the gold is this much wider, because a held button is less exact than a tilt
 const RESTED=1.16              // wider gold after a good night's sleep

 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,rand=([a,b])=>a+Math.random()*(b-a)
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.anim==='off'
 const feel=detail=>window.dispatchEvent(new CustomEvent('vow:tap',{detail}))

 // ---- Tilt: how far the phone leans right (+) or left (-) from how it was held at the start. 1 = 16 degrees ----
 const Tilt=(()=>{
  // The app's MotionBridge.swift lets its centre creep towards the way the phone is held: .8% of the way, 45 times a
  // second. A held tilt would fade away, so the same amount is added back here. If those numbers change there, change CREEP.
  const CREEP=.008/.992*45,SCALE=.28
  let x=0,last=0,creep=0,base=null,old,running=false
  const native=()=>window.webkit?.messageHandlers?.vowMotion
  const angle=()=>(screen.orientation?.angle??window.orientation??0)*Math.PI/180
  const across=(gx,gy)=>gx*Math.cos(angle())-gy*Math.sin(angle())   // the part of gravity that runs across the screen
  function centre(){x=creep=0;base=null;last=0;try{native()?.postMessage('recenter')}catch{}}
  function fromApp(nx,ny){
   const now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):0,v=across(Number(nx)||0,-(Number(ny)||0))
   creep=clamp(creep+v*CREEP*dt,-2,2);x=v+creep;last=now
  }
  function fromBrowser(e){
   if(native()||e.beta==null||e.gamma==null||document.body.dataset.motion==='off')return
   const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,v=across(Math.cos(b)*Math.sin(g),-Math.sin(b))/SCALE
   base??=v;x=v-base;last=performance.now()
  }
  // Call it straight from a tap: an iPhone only lets a website ask for motion there.
  function start(){
   if(running)return
   running=true;old=window.__wvApplyMotion;window.__wvApplyMotion=fromApp;centre()
   window.addEventListener('deviceorientation',fromBrowser)
   if(!native()&&document.body.dataset.motion!=='off')try{window.DeviceOrientationEvent?.requestPermission?.().catch(()=>{})}catch{}
  }
  function stop(){
   if(!running)return
   running=false;window.__wvApplyMotion=old;window.removeEventListener('deviceorientation',fromBrowser)
  }
  const live=()=>last>0&&performance.now()-last<700
  return {start,stop,centre,live,get x(){return Math.abs(x)<DEAD?0:x-Math.sign(x)*DEAD}}
 })()

 // ---- The screen both share ----
 const css=document.createElement('style')
 css.textContent=`
#roadTrial{position:fixed;inset:0;z-index:2147483000;background:#cfcabd;color:#2b1d14;overflow:hidden;font:600 16px/1.3 'Loadout Sans',system-ui,sans-serif;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;--top:max(env(safe-area-inset-top,0px),var(--v2-top-pad,0px))}
#roadTrial.lock{background:#1c1713}
#roadTrial .tr-stage{position:absolute;inset:0;margin:auto;width:min(100%,62dvh);overflow:hidden}
#roadTrial .tr-stage>img{position:absolute;z-index:0;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%}
#roadTrial.lock .tr-stage>img{filter:brightness(.5) saturate(.85);object-position:62% 50%;transform:scale(1.28);transform-origin:62% 62%}
#roadTrial canvas{position:absolute;z-index:1;inset:0;width:100%;height:100%}
#roadTrial .tr-card{position:absolute;z-index:2;left:16px;right:16px;top:calc(var(--top) + 12px);padding:12px 16px 13px;background:#f3e6c8;border:1.5px solid #2b1d14;border-radius:5px;box-shadow:0 2px 0 #2b1d1440}
#roadTrial h2{margin:0;font:400 24px/1.1 'Wukong Wei',Georgia,serif;color:#2b1d14;text-align:center}
#roadTrial p{margin:5px 0 0;font:inherit;color:#2b1d14;min-height:1.3em}
#roadTrial .tr-pips{display:flex;justify-content:center;gap:16px;margin-top:7px;font-size:14px}
#roadTrial .tr-pips span{color:#5f4526;font:inherit}
#roadTrial .tr-pips i{display:inline-block;width:11px;height:11px;margin-left:5px;border:1.5px solid #2b1d14;border-radius:50%;background:#b3261e;vertical-align:-1px}
#roadTrial .tr-pips i.gone{background:none}
#roadTrial .tr-foot{position:absolute;z-index:2;left:16px;right:16px;bottom:max(18px,calc(env(safe-area-inset-bottom,0px) + 10px));display:grid;grid-template-columns:1fr 1fr;gap:10px}
#roadTrial button{min-height:52px;margin:0;padding:8px 12px;border:0;border-radius:0;background:url(art/red-brush.webp) center/100% 100% no-repeat;color:#fff6de;font:400 18px/1.1 'Wukong Wei',Georgia,serif;text-shadow:0 1px 2px #4c1109;box-shadow:none;cursor:pointer;touch-action:none}
#roadTrial .tr-wide{grid-column:1/-1}
#roadTrial .tr-pad{min-height:74px;background:#f3e6c8;border:1.5px solid #2b1d14;border-radius:5px;color:#2b1d14;text-shadow:none}
#roadTrial .tr-pad.on{background:#d9b878}
#roadTrial .tr-quiet{grid-column:1/-1;justify-self:center;min-height:44px;padding:6px 22px;background:#f3e6c8;border-radius:5px;color:#2b1d14;text-shadow:none;font:600 15px 'Loadout Sans',system-ui,sans-serif}
#roadTrial [hidden]{display:none!important}
body:has(#roadTrial) #v2Nav{display:none!important}
@media(max-height:560px){#roadTrial .tr-pad{min-height:48px}#roadTrial .tr-card{padding:7px 12px}#roadTrial p{font-size:14px}}`
 document.head.append(css)

 let now=null   // what the open game is doing, for tools/spirit-trials-test.js
 // o: kind 'cliff' or 'lock', level 0 to 2, rested, valid() = still waiting on the road, win() saves and returns {title,text}, art and name = the chest's painting and title
 function open(o){
  if(document.getElementById('roadTrial'))return null
  const cliff=o.kind==='cliff',before=document.activeElement,box=document.createElement('div')
  box.id='roadTrial';now=()=>game.state();box.className=o.kind
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','trialName')
  box.innerHTML=`<div class="tr-stage"><img alt="" src="art/spirit-road/${cliff?'cliff':o.art||'dusk-3'}.webp"><canvas aria-hidden="true"></canvas>
   <div class="tr-card"><h2 id="trialName">${o.name||(cliff?'The Cliff Path':'Mist-Sealed Hollow')}</h2><p role="status"></p><div class="tr-pips"></div></div>
   <div class="tr-foot"><button type="button" class="tr-pad" data-way="-1" hidden>${cliff?'Lean left':'Turn left'}</button><button type="button" class="tr-pad" data-way="1" hidden>${cliff?'Lean right':'Turn right'}</button>
   <button type="button" class="tr-wide go">Begin</button><button type="button" class="tr-quiet">Leave for later</button></div></div>`
  const q=s=>box.querySelector(s),stage=q('.tr-stage'),canvas=q('canvas'),c=canvas.getContext('2d'),say=q('p'),pips=q('.tr-pips'),go=q('.go'),quit=q('.tr-quiet'),pads=[...box.querySelectorAll('.tr-pad')]
  let W=0,H=0,raf=0,last=0,state='ready',count=0,byTouch=false,held=0,keys=0,drag=null,said=''
  const tell=t=>{if(t!==said){said=t;say.textContent=t}}
  const game=(cliff?cliffGame:lockGame)({o,c,size:()=>[W,H],tell,pips,hand:()=>({touch:byTouch||!Tilt.live(),push:held||keys,tilt:Tilt.x}),end})
  function resize(){
   const d=Math.min(2.5,window.devicePixelRatio||1);W=stage.clientWidth;H=stage.clientHeight
   canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);game.draw(0)
  }
  function show(){for(const p of pads)p.hidden=state!=='count'&&state!=='play';go.hidden=state==='count'||state==='play';quit.hidden=state==='over'}
  function close(){
   cancelAnimationFrame(raf);Tilt.stop();TrialSounds.stop();watch.disconnect();document.removeEventListener('visibilitychange',seen);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true)
   box.remove();now=null;before?.isConnected&&before.focus?.({preventScroll:true});box.dispatchEvent(new Event('close'))
  }
  function end(won){
   if(state==='over')return
   state='over';Tilt.stop();held=keys=0
   const r=won?o.win():game.lost
   q('h2').textContent=r.title;tell(r.text);pips.hidden=true
   go.textContent=won?'Return to trail':'Try again';go.classList.add('tr-wide')
   go.onclick=won?close:()=>{close();if(o.valid())open(o)?.querySelector('.go').click()}   // straight into the next try
   show();quit.hidden=won;quit.textContent='Return to trail';go.focus({preventScroll:true})
  }
  function begin(){
   if(!o.valid())return close()
   Tilt.start();TrialSounds.start(o.kind);state='count';count=2.4;byTouch=false;show()
  }
  function step(now){
   raf=requestAnimationFrame(step)
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now
   if(state==='count'){
    count-=dt
    tell('Hold your phone comfortably · '+Math.max(1,Math.ceil(count/.8)))
    if(count<=0){Tilt.centre();state='play';game.start();feel('dodge')}
   }else if(state==='play')game.tick(dt)
   game.draw(dt)
  }
  const grab=(el,e)=>{try{el.setPointerCapture(e.pointerId)}catch{}}
  // Anything you do by hand takes over from tilting until the next try
  for(const p of pads){
   const way=Number(p.dataset.way)
   p.onpointerdown=e=>{e.preventDefault();byTouch=true;held=way;p.classList.add('on');grab(p,e)}
   p.onpointerup=p.onpointercancel=p.onlostpointercapture=()=>{if(held===way)held=0;p.classList.remove('on')}
  }
  canvas.onpointerdown=e=>{if(cliff||state!=='play')return;byTouch=true;drag=e.clientX;grab(canvas,e)}
  canvas.onpointermove=e=>{if(drag===null)return;game.drag(e.clientX-drag);drag=e.clientX}
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null}
  function key(e){
   if(e.type==='keydown'&&e.key==='Escape'){e.preventDefault();e.stopPropagation();return close()}
   const way=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(!way)return
   e.preventDefault();e.stopPropagation()
   if(e.type==='keydown'){byTouch=true;keys=way}else if(keys===way)keys=0
  }
  // The phone was put away: start gently, from however it is held now
  function seen(){last=0;held=keys=0;if(!document.hidden){Tilt.centre();game.rest()}}
  const watch=new ResizeObserver(resize)
  go.onclick=begin;quit.onclick=close
  document.addEventListener('visibilitychange',seen);window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true)
  document.body.append(box);show();tell(game.intro);watch.observe(stage);resize();raf=requestAnimationFrame(step);go.focus({preventScroll:true})
  return box
 }

 const dots=(n,all)=>Array.from({length:all},(_,i)=>'<i class="'+(i<n?'':'gone')+'"></i>').join('')

 // ---- The cliff path ----
 function cliffGame({o,c,size,tell,pips,hand,end}){
  // In Hayden's drawing (cliff.webp, 1020 x 1640): his feet at the start and in the gate, his height at both,
  // and the middle of the path on the way up, as [y, x]
  const ART=[1020,1640],FROM=1335,TO=757,TALL=270,SMALL=100
  const PATH=[[757,488],[880,490],[1025,492],[1097,504],[1180,520],[1250,538],[1335,533]]
  const middle=y=>{let i=1;while(i<PATH.length-1&&y>PATH[i][0])i++;const [a,x]=PATH[i-1],[b,z]=PATH[i];return mix(x,z,clamp((y-a)/(b-a),0,1))}
  let lean=0,v=0,way=0,walked=0,slips=0,slip=0,side=1,rest=1.2,t=0,wind=null,wait=1.4,done=0,force=0,push=0,fell=0
  const streaks=Array.from({length:26},()=>({x:Math.random(),y:Math.random(),len:.1+Math.random()*.2,speed:.8+Math.random()*.8}))
  const pip=()=>{pips.innerHTML='<span>Footing'+dots(SLIPS-slips,SLIPS)+'</span><span>'+Math.min(100,Math.round(way*100))+'% across</span>'}
  let shown='';function count(){const s=slips+' '+Math.round(way*100);if(s!==shown){shown=s;pip()}}
  pip()
  function tick(dt){
   t+=dt
   if(done){done+=dt;if(done>1.1)end(true);return}
   if(slip>0){slip-=dt;if(slip<=0){lean=v=0;rest=1;wind=null;wait=1.2}tell('He caught the edge!');return}
   if(rest>0)rest-=dt
   // wind: first you see it, then it pushes
   if(!wind){if((wait-=dt)<=0)wind={way:Math.random()<.5?-1:1,power:rand(GUST)*(1+HARDER*(o.level||0))*(1+NEARER*way),warn:GUST_WARNING,left:rand(GUST_TIME)}}
   else if(wind.warn>0)wind.warn-=dt
   else if((wind.left-=dt)<=0){
    if(!wind.turned&&Math.random()<TURNS)wind={...wind,way:-wind.way,warn:TURN_WARNING,left:rand(GUST_TIME)*.8,turned:true}
    else{wind=null;wait=rand(GUST_GAP)}
   }
   const blow=wind&&wind.warn<=0?wind.way*wind.power*(hand().touch?HAND_WIND:1):0
   TrialSounds.gust(wind?wind.way:0,!!wind&&wind.warn>0);TrialSounds.walk(window.WukongForms?.stepsTaken?.({walk:walked},typeof stage==='number'?clamp(stage,0,4):0)||0)
   force+=(blow-force)*Math.min(1,dt*7)
   const h=hand();push+=(h.push-push)*Math.min(1,dt*HAND_SPEED)
   const steer=h.touch?push*.85:clamp(h.tilt/CLIFF_FULL,-1,1)
   const ease=rest>0?.35:1
   v+=((TOPPLE*(1+NEARER*way)*(o.rested?STEADY:1)*lean+force+Math.sin(t*1.7)*.22)*ease+STEER*steer-DAMP*v)*dt
   lean+=v*dt
   const pace=(Math.abs(lean)<WOBBLE?1:WOBBLE_PACE);way+=dt/CROSS_TIME*pace;walked+=dt*7*pace
   if(Math.abs(lean)>=1){
    side=Math.sign(lean);slips++;slip=SLIP_TIME;feel('slam');TrialSounds.slip(side)
    count();if(slips>=SLIPS){wind=null;return end(false)}
   }
   count()
   if(way>=1){way=1;done=.01;TrialSounds.gate();TrialSounds.gust(0);lean*=.3;wind=null}
   tell(wind?'Wind from the '+(wind.way>0?'left':'right')+' · lean '+(wind.way>0?'left':'right'):Math.abs(lean)>WOBBLE?'Careful · lean '+(lean>0?'left':'right'):h.touch?'Hold a side to keep him upright':'Tilt your phone to keep him upright')
  }
  function draw(dt){
   const [W,H]=size();if(!W)return
   c.clearRect(0,0,W,H)
   const k=Math.max(W/ART[0],H/ART[1]),X=x=>W/2+(x-ART[0]/2)*k,Y=y=>H-(ART[1]-y)*k
   const tall=mix(TALL,SMALL,way),y=mix(FROM,TO,way)   // even steps, so most of the walk is over the drop
   // his balance, as a bow over his head
   const fx=X(middle(y))+Math.sin(t*1.7)*tall*.02*k,fy=Y(y)
   let tilt=lean*.62,dx=0,dy=0,see=1
   if(slip>0){const q=1-slip/SLIP_TIME,f=Math.sin(Math.min(1,q)*Math.PI);tilt=side*mix(.62*(1-q),1.25,f);dx=side*f*.2;dy=f*.26}
   if(slips>=SLIPS){fell=Math.min(1,fell+dt*.9);tilt=side*mix(.62,1.6,fell);dx=side*fell*.5;dy=fell*fell*1.1;see=1-fell}
   if(done)see=clamp(1.5-done*1.4,0,1)
   c.save();c.translate(fx+dx*tall*k,fy+dy*tall*k);c.globalAlpha=see
   if(!slip&&slips<SLIPS){c.fillStyle='#2b1d1455';c.beginPath();c.ellipse(0,0,tall*.24*k,tall*.05*k,0,0,7);c.fill()}
   c.rotate(tilt);window.WukongForms?.away?.(c,typeof stage==='number'?clamp(stage,0,4):0,walked,tall*k)
   c.restore()
   if(!slip&&!done&&slips<SLIPS){
    const r=Math.max(34,tall*.36*k),cy=fy-tall*1.02*k-6,a=lean*.9,col=Math.abs(lean)>WOBBLE?'#b3261e':'#3f5b3c'
    c.lineCap='round';c.lineWidth=7;c.strokeStyle='#2b1d14';c.beginPath();c.arc(fx,cy+r,r,-Math.PI/2-.95,-Math.PI/2+.95);c.stroke()
    c.lineWidth=4;c.strokeStyle='#f3e6c8';c.stroke()
    c.beginPath();c.arc(fx+Math.sin(a)*r,cy+r-Math.cos(a)*r,7,0,7);c.fillStyle=col;c.fill();c.lineWidth=1.5;c.strokeStyle='#2b1d14';c.stroke()
   }
   // the wind you can see
   const near=wind?(wind.warn>0?.45*Math.max(0,1-wind.warn/GUST_WARNING)+.12:.8):0
   if(near&&!calm()){
    c.strokeStyle='#2b1d14';c.lineWidth=1.6;c.lineCap='round'
    for(const s of streaks){
     s.x+=dt*s.speed*wind.way*(wind.warn>0?.5:1.5);if(s.x>1.2)s.x=-.2;if(s.x<-.2)s.x=1.2
     c.globalAlpha=near*.55;const x=s.x*W,l=s.len*W*wind.way,yy=(.2+s.y*.62)*H
     c.beginPath();c.moveTo(x-l,yy);c.bezierCurveTo(x-l*.6,yy-9,x-l*.3,yy+8,x,yy-2);c.stroke()
    }
    c.globalAlpha=1
   }
   if(wind){   // and an arrow the way it blows, on the side it comes from
    const x=wind.way>0?30:W-30,yy=H*.44,p=wind.warn>0?.75:1
    c.save();c.translate(x,yy);c.scale(wind.way*p,p);c.beginPath();c.moveTo(-15,-7);c.lineTo(3,-7);c.lineTo(3,-17);c.lineTo(20,0);c.lineTo(3,17);c.lineTo(3,7);c.lineTo(-15,7);c.closePath()
    c.fillStyle=wind.warn>0?'#f3e6c8':'#b3261e';c.fill();c.lineWidth=1.8;c.strokeStyle='#2b1d14';c.lineJoin='round';c.stroke();c.restore()
   }
  }
  return {intro:'A narrow path, a long drop. Tilt your phone to keep Wukong upright, or hold a side.',lost:{title:'Driven back',text:'The wind won this time. He climbed back, and the path is still there.'},
   start(){rest=1.4},tick,draw,rest(){rest=1.4},drag(){},state:()=>({lean,way,slips,wind:wind&&wind.warn<=0?wind.way:0})}
 }

 // ---- The chest: he plucks a hair, turns it into a pick and opens three seals ----
 function lockGame({o,c,size,tell,pips,hand,end}){
  let byHand=false,off=0,drift=0,goal=0,change=0,n=0,misses=0,turn=0,aim=0,at=40,open=0,left=LOCK_TIME,t=0,flash=0,shake=0,pause=0,rest=0
  const wide=()=>LOCKS[n].half*(o.rested?RESTED:1)*(byHand?HAND_GOLD:1),gold=()=>at+off
  const pip=()=>{pips.innerHTML='<span>Locks'+dots(LOCKS.length-n,LOCKS.length)+'</span><span>Picks'+dots(MISSES-misses,MISSES)+'</span>'}
  function place(){   // always a real turn away from where the pick is now
   const far=TURN-6-LOCKS[n].half-LOCKS[n].wander
   do at=rand([-far,far]);while(Math.abs(at-turn)<34)
   open=0;left=LOCK_TIME;off=drift=goal=change=0
  }
  pip();place()
  function tick(dt){
   if(pause>0){pause-=dt;if(pause<=0){if(n>=LOCKS.length)return end(true);place()}return}
   t+=dt;if(rest>0)rest-=dt;else left-=dt
   // the gold drifts to a new spot, mostly on the other side, and never says when it will turn
   if((change-=dt)<=0){goal=(off>0?-1:1)*(Math.random()<.3?-1:1)*rand([.35,1])*LOCKS[n].wander;change=rand(GOLD_TURNS)}
   drift+=(clamp((goal-off)*3,-GOLD_SPEED,GOLD_SPEED)-drift)*Math.min(1,dt*6);off+=drift*dt
   const h=hand();byHand=h.touch
   if(h.touch){
    aim=clamp(aim+h.push*52*dt,-TURN,TURN)
   }else aim=clamp(h.tilt/LOCK_FULL,-1,1)*TURN
   const want=clamp(aim+(h.touch?(Math.sin(t*1.3)*.6+Math.sin(t*2.17+1)*.4)*PUSH_BACK:0),-TURN,TURN)
   turn+=clamp((want-turn)*Math.min(1,dt*9),-TURN_SPEED*dt,TURN_SPEED*dt)
   const good=Math.abs(turn-gold())<=wide()
   open=clamp(open+(good?dt:-dt*LOSE),0,LOCKS[n].hold)
   TrialSounds.pick(turn,good);TrialSounds.hold(open/LOCKS[n].hold)
   if(open>=LOCKS[n].hold){n++;TrialSounds.bolt(n>=LOCKS.length);flash=1;pause=.9;feel('dodge');pip();tell(n<LOCKS.length?'Lock '+n+' is open':'The chest is open');return}
   if(left<=0){misses++;TrialSounds.snap();shake=1;pip();feel('slam');if(misses>=MISSES)return end(false);pause=.9;tell('The pick slipped');return}
   tell(good?'Hold it there…':left<5?'Hurry · '+Math.ceil(left):h.touch?'Drag or hold a side to turn the pick':'Tilt slowly to turn the pick into the gold')
  }
  const rad=a=>(a-90)*Math.PI/180
  function draw(dt){
   const [W,H]=size();if(!W)return
   c.clearRect(0,0,W,H)
   flash=Math.max(0,flash-dt*1.3);shake=Math.max(0,shake-dt*2)
   const i=Math.min(n,LOCKS.length-1),r=Math.min(W*.36,H*.21),x=W/2+(calm()?0:Math.sin(shake*40)*shake*7),y=H*.53,g=pause>0&&n>i?turn:gold(),half=LOCKS[i].half*(o.rested?RESTED:1)*(byHand?HAND_GOLD:1),full=open/LOCKS[i].hold
   const ring=(R,fill)=>{c.beginPath();c.arc(x,y,R,0,7);c.fillStyle=fill;c.fill();c.lineWidth=2.2;c.strokeStyle='#2b1d14';c.stroke()}
   // old bronze, flat colours and a brown line like the rest of the art
   ring(r*1.2,'#6d5a3c');ring(r*1.1,'#8d7650')
   for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8;c.beginPath();c.arc(x+Math.cos(a)*r*1.15,y+Math.sin(a)*r*1.15,r*.035,0,7);c.fillStyle='#4a3a26';c.fill()}
   ring(r,'#3b2d1f')
   c.lineCap='butt'
   c.beginPath();c.arc(x,y,r*.87,rad(-TURN),rad(TURN));c.lineWidth=r*.17;c.strokeStyle='#5a4730';c.stroke()
   c.beginPath();c.arc(x,y,r*.87,rad(g-half),rad(g+half));c.lineWidth=r*.17;c.strokeStyle='#e0a93b';c.stroke()
   c.strokeStyle='#2b1d14';c.lineWidth=1.4
   for(let a=-TURN;a<=TURN;a+=10){const l=a%20?.05:.09;c.beginPath();c.moveTo(x+Math.cos(rad(a))*r*.76,y+Math.sin(rad(a))*r*.76);c.lineTo(x+Math.cos(rad(a))*r*(.76-l),y+Math.sin(rad(a))*r*(.76-l));c.strokeStyle='#a98f63';c.stroke()}
   // how far this lock is open
   ring(r*.5,'#6d5a3c')
   if(full>0||flash>0){c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.5,-Math.PI/2,-Math.PI/2+Math.PI*2*(flash>0&&pause>0?1:full));c.closePath();c.fillStyle='#e0a93b';c.fill()}
   ring(r*.38,'#8d7650')
   // keyhole, and the hair he turned into a pick
   c.fillStyle='#2b1d14';c.beginPath();c.arc(x,y-r*.04,r*.1,0,7);c.fill();c.beginPath();c.moveTo(x-r*.05,y);c.lineTo(x+r*.05,y);c.lineTo(x+r*.08,y+r*.2);c.lineTo(x-r*.08,y+r*.2);c.closePath();c.fill()
   c.save();c.translate(x,y);c.rotate(turn*Math.PI/180)
   const pick=()=>{c.beginPath();c.moveTo(-r*.025,r*.06);c.quadraticCurveTo(-r*.07,-r*.45,-r*.012,-r*.95);c.lineTo(r*.02,-r*.95);c.quadraticCurveTo(r*.0,-r*.45,r*.045,r*.06);c.closePath()}
   pick();c.lineJoin='round';c.lineWidth=4.5;c.strokeStyle='#2b1d14';c.stroke();c.fillStyle=full>0?'#fff1c4':'#d9b878';c.fill();c.restore()
   // time left, a thin line under the lock
   const w=r*1.5,part=clamp(left/LOCK_TIME,0,1);c.lineCap='round';c.lineWidth=8;c.strokeStyle='#2b1d14';c.beginPath();c.moveTo(x-w/2,y+r*1.42);c.lineTo(x+w/2,y+r*1.42);c.stroke()
   if(part>0){c.lineWidth=4.5;c.strokeStyle=part<.33?'#d2574c':'#f3e6c8';c.beginPath();c.moveTo(x-w/2,y+r*1.42);c.lineTo(x-w/2+w*part,y+r*1.42);c.stroke()}
  }
  return {intro:'Wukong turns a hair into a pick. Tilt slowly, and hold the pick in the gold until each lock opens.',lost:{title:'The seals hold',text:'The last pick slipped. The chest is still here when you want another go.'},
   start(){rest=1},tick,draw,rest(){rest=1.5},drag(dx){aim=clamp(aim+dx*.42,-TURN,TURN)},state:()=>({n,misses,turn,gold:gold(),open,left})}
 }

 // ---- Try them without saving anything ----
 function preview(){
  const m=location.hash.match(/^#(cliff|lockpick)(?:-([1-3]))?$/i);if(!m)return
  const kind=m[1].toLowerCase()==='cliff'?'cliff':'lock'
  open({kind,level:Number(m[2]||1)-1,practice:true,valid:()=>true,win:()=>({title:kind==='cliff'?'Safely across':'The chest is open',text:'Only a try. Nothing was saved.'})})
 }
 addEventListener('hashchange',preview);if(document.readyState==='complete')preview();else addEventListener('load',preview)
 return {open,get state(){return document.getElementById('roadTrial')&&now?now():null}}
})()
window.SpiritTrials=SpiritTrials
