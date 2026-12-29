// Quests 6, 7 and 8 on Mount Lingtai: what to do next, who stands where, and the puzzles. The map is lingtai.js.
// 6 A new name: Subhuti names him, then a fight with the top pupil in the ring (pupil-fight.js).
// 7 The riddle: three taps on the head and hands behind the back (which watch, which gate), then a shape laid in the sand.
// 8 The night walk: past the sleeping pupils to the back gate, the lesson, the pine tree, and home from the cloud ledge.
// Kept in the save (r.collected): 116 fight won, 132 watch and gate right, 133 shape right, 134 lesson learned, 135 sent home.
const LingtaiQuests=(()=>{
 // ===== LINGTAI QUEST TUNING =====
 const REACH=78                                            // how near he must be to use something
 const LEAVES=[[640,2050],[1150,2040],[1090,1730],[745,1735]]    // where the sweeping is done after a wrong answer
 const HINT_AFTER=3                                        // wrong answers before the cook helps
 // The night walk
 const LOUD=150,WALKED=165                                 // steps from a sleeper where running wakes him; pace above which he is running
 const TOUCH=26,WAKE=.7                                    // this close always wakes him; seconds of noise until he is awake
 const SLEEPERS=[[1276,1764],[1432,1400],[1080,948],[724,938]]      // all in front of the walls, so he can see who is snoring
 const LAMP={speed:62,sees:150,half:.7,near:34}            // the pupil with the lantern: pace, how far and how wide he sees
 const NOTICE=.9                                           // seconds in the light until he is sure; he stops to look, so a quick player can step out of it
 const STAIRS={y:1540,xs:[902,1352],from:1560}              // caught north of `from`, he starts again on the stairs he came up, not in bed
 const DOOR={x:902,y:868+72,half:34,to:800}                // the step of the back gate: from here he walks through by himself, as far as `to`
 const ROUND={x0:560,x1:1244,y0:958,y1:1370,r:200}         // his way round the loop
 // ================================
 const WATCHES=['First watch','Second watch','Third watch','Fourth watch','Fifth watch'],HOURS=['7 to 9 in the evening','9 to 11 at night','11 at night to 1','1 to 3 in the morning','3 to 5 in the morning']
 const GATES=[{name:'Front gate',x:902,y:2500},{name:'West gate',x:206,y:1906},{name:'East gate',x:1622,y:1160},{name:'Back gate',x:902,y:956}]
 const CLOCK={x:1440,y:1156},TABLE={x:690,y:1362},RING={x:905,y:1915},BED={x:1500,y:1906},COURT={x:905,y:560},MASTER={x:900,y:398},LEDGE={x:1606,y:444},COOK={x:470,y:1916},THROUGH={x:902,y:868}   // THROUGH = just behind the back gate; from the step in front he goes through by himself (DOOR)
 const id=k=>run?.collected?.includes(k),on=r=>r?.subzone==='lingtai',mind=r=>r.ling||(r.ling={watch:-1,wrong:0,leaves:null,lamp:0,noise:0})
 const open=r=>on(r)&&r.wave===7&&(r.collected.includes(134)||r.collected.includes(107)&&thirdWatch())
 const hallShut=r=>on(r)&&(r.wave===6&&r.collected.includes(106)&&!shown(r,'taps')||r.wave===7&&!r.collected.includes(134))
 const shown=(r,scene)=>StoryScenes.busy&&StoryScenes.id===scene&&!r.ling?.shut
 const night=r=>on(r)&&r.wave===7&&r.collected.includes(107)&&!r.collected.includes(134)
 const softly=()=>navigator.maxTouchPoints?'keep your thumb inside the ring':'hold C to walk'
 const sneaking=r=>night(r)&&!!r.travel&&r.py>=900
 const task=(title,point,label,detail,more)=>({lingtai:true,type:'lingtai',title,point,label,detail,via:[],route:null,...more})

 function objective(r){
  if(!on(r)||r.wave<5||r.wave>7)return null
  const g=mind(r),title=mountainStages[r.wave][1]
  if(r.wave===5)return task(title,RING,'Beat the top pupil','He waits in the ring in the middle of the training yard. Walk up to him and tap Fight.',{tall:112})
  if(r.wave===6){
   if(g.leaves?.length){const [x,y]=g.leaves[0];return task(title,g.leafSpot?.x===x?g.leafSpot:(g.leafSpot={x,y}),'Sweep the yard · '+(LEAVES.length-g.leaves.length)+'/'+LEAVES.length,'Wrong answer, so you get the broom. Walk over the piles of leaves in the training yard. Then think again.')}
   if(id(132))return task(title,TABLE,'Answer in the sand','The paper under the gate says: “A slanting moon holds three stars. Name what every student must master first.” Lay your answer on the sand table in front of the teaching hall.')
   if(g.watch<0)return task(title,CLOCK,'What did the master mean?','He tapped your head three times, put his hands behind his back, went in and shut the main door. Set the water clock to the time he meant. Then go to the gate he meant.')
   return task(title,CLOCK,'Which gate did he mean?','The clock is set to the '+WATCHES[g.watch].toLowerCase()+'. Go to the gate you think he meant: front, west, east or back. You can still change the clock.',{quiet:true})
  }
  if(!id(134)){
   const inside=r.py<900
   return inside?task(title,MASTER,'Go to the master','He is sitting in front of the moon shrine.'):task(title,THROUGH,'Slip out through the back gate','Running wakes the sleepers, so '+softly()+'. If the lantern finds you, step out of its light.')
  }
  return task(title,LEDGE,'Fly home from the cloud ledge','Follow the path east from the moon shrine to the rock that sticks out over the clouds.')
 }

 // ---- Every step while walking ----
 let sx=0,sy=0
 function tick(r,dt,q){
  const g=mind(r),near=(p,d=REACH)=>Math.hypot(r.px-p.x,r.py-p.y)<d,a=r.travel
  const at=(p,label,d)=>{if(!near(p,d))return false;a.auto=false;a.path=null;r.action=label;return true}
  const pace=dt>0?Math.hypot(r.px-sx,r.py-sy)/dt:0;sx=r.px;sy=r.py
  if(r.wave===5)return void at(RING,'Fight',92)
  if(r.wave===6){
   if(g.leaves?.length){
    const n=g.leaves.findIndex(([x,y])=>near({x,y},38))
    if(n>=0){g.leaves.splice(n,1);say(r,g.leaves.length?'Swept · '+(LEAVES.length-g.leaves.length)+'/'+LEAVES.length:g.wrong>=HINT_AFTER?'The yard is clean. The cook waves you over.':'The yard is clean. Think again.');a.path=null}
    return
   }
   if(talkers(r).some(t=>at(t,'Talk',62)&&(g.who=t)))return
   if(id(132))return void at(TABLE,'Lay the stones')
   if(at(CLOCK,'Set the clock',86))return
   g.gate=GATES.findIndex(p=>near(p));if(g.gate>=0)at(GATES[g.gate],'Try this gate')
   return
  }
  if(id(134))return void at(LEDGE,'Ride the cloud home',70)
  if(!thirdWatch())mountainTime.set('third watch')
  if(g.slip)return slip(r,g,dt)
  if(r.py<900){at(MASTER,'Kneel before the master',74);return}
  if(!g.told){g.told=true;say(r,'Walk softly · '+softly()[0].toUpperCase()+softly().slice(1),6)}
  a.auto=false                                              // nobody runs by himself at night
  if(!g.fade&&r.py<DOOR.y&&Math.abs(r.px-DOOR.x)<DOOR.half){g.slip={walk:r.walk};g.noise=g.seen=0;return slip(r,g,dt)}
  if(r.py<STAIRS.from&&!g.fade)g.stairs??=STAIRS.xs.reduce((m,x)=>Math.abs(r.px-x)<Math.abs(r.px-m)?x:m)
  const lit=!g.calm&&sees(r,lampAt(g.lamp))
  if(!lit)g.lamp+=dt*LAMP.speed                             // he stands still while he looks
  g.calm=Math.max(0,(g.calm||0)-dt)
  let noise=0;if(!g.noise)g.steps=false
  if(!g.calm)for(const [x,y] of SLEEPERS){const d=Math.hypot(r.px-x,r.py-y);if(d<TOUCH+14)noise=9;else if(d<LOUD&&pace>WALKED&&pace<900){noise=Math.max(noise,1);g.steps=true};if(noise&&d<LOUD)g.ear={x,y}}
  g.noise=Math.max(0,Math.min(1,g.noise+(noise?noise*dt/WAKE:-dt*.8)))
  const p=lampAt(g.lamp),close=Math.hypot(r.px-p.x,r.py-p.y)<LAMP.near
  g.seen=Math.max(0,Math.min(1,(g.seen||0)+(lit?close?1:dt/NOTICE:-dt)))
  if(g.noise>=1)return caught(r,'“Mm? Who’s there?”',g.steps)
  if(g.seen>=1)return caught(r,'“You there!”')
 }
 // Through the open back gate: the last steps go by themselves, and nobody can catch him any more.
 function slip(r,g,dt){
  r.px+=(DOOR.x-r.px)*Math.min(1,dt*8);r.py-=MAP_WALK*dt
  r.heading=-Math.PI/2;r.walk=g.slip.walk+=dt*9;r.dodge=null;r.action='';sx=r.px;sy=r.py
  if(r.py<=DOOR.to){g.slip=null;say(r,'You are out · The master waits up the stairs',4);saveQuest(r)}
 }
 const say=(r,text,s=2.8)=>{r.message=text;r.notice=r.time+s}
 function caught(r,words,heard){
  const g=mind(r),stairs=g.stairs,to=stairs?{x:stairs,y:STAIRS.y}:BED
  g.noise=g.seen=0;g.calm=2;g.fade=true;active=false;drag=null;keys.clear();deck()
  const black=document.createElement('div');black.className='lingFade';document.body.append(black);say(r,words,4)
  setTimeout(()=>{
   g.fade=false
   if(run===r&&on(r)){
    r.px=r.x=to.x;r.py=r.y=to.y;r.lastStepX=r.lastStepY=null;sx=r.px;sy=r.py;g.lamp=stairs?passed(stairs):0
    startFight();say(r,(stairs?'You hid on the stairs. ':'Back in bed. ')+(heard?'Running woke him: '+softly()+'.':stairs?'The lantern has just gone by.':'Everyone is asleep again.'),4.5);saveQuest(r)
   }
   black.classList.add('gone');setTimeout(()=>black.remove(),500)
  },navigator.webdriver?0:650)
 }
 // Where the lantern is on its round when it has just gone past the top of these stairs.
 function passed(x){
  const {x0,x1,r}=ROUND,w=x1-x0-2*r,arc=Math.PI*r,all=2*w+2*arc
  return ((w+arc+Math.max(0,x1-r-x)-w-arc*1.4)%all+all)%all
 }
 // The lantern pupil's place and direction after walking s steps round the loop.
 function lampAt(s){
  const {x0,x1,y0,y1,r}=ROUND,w=x1-x0-2*r,arc=Math.PI*r,ry=(y1-y0)/2,cy=(y0+y1)/2,all=2*w+2*arc;s=(s+w+arc*1.4)%all
  if(s<w)return {x:x0+r+s,y:y0,a:0}
  if((s-=w)<arc){const t=-Math.PI/2+s/r;return {x:x1-r+Math.cos(t)*r,y:cy+Math.sin(t)*ry,a:t+Math.PI/2}}
  if((s-=arc)<w)return {x:x1-r-s,y:y1,a:Math.PI}
  const t=Math.PI/2+(s-w)/r;return {x:x0+r+Math.cos(t)*r,y:cy+Math.sin(t)*ry,a:t+Math.PI/2}
 }
 function sees(r,p){
  const dx=r.px-p.x,dy=r.py-p.y,d=Math.hypot(dx,dy);if(d<LAMP.near)return true
  if(d>LAMP.sees||Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-p.a),Math.cos(Math.atan2(dy,dx)-p.a)))>LAMP.half)return false
  for(let k=1;k<8;k++)if(lingtai.solid(p.x+dx*k/8,p.y+dy*k/8))return false   // the hall hides him
  return true
 }

 // ---- The button ----
 function act(r){
  const g=mind(r),what=r.action;if(!what)return false
  r.action=''
  if(what==='Fight')return fight(r),true
  if(what==='Talk')return talk(r,g.who),true
  if(what==='Set the clock')return clockPanel(r),true
  if(what==='Try this gate')return gatePanel(r,g.gate),true
  if(what==='Lay the stones')return sand(r),true
  if(what==='Kneel before the master')return lesson(r),true
  if(what==='Ride the cloud home'){r.power*=1.02;completeStory(r);return true}
  return false
 }
 const scene=(id,then)=>{if(!StoryScenes.fresh(id)||!StoryScenes.play(id,then,true))then()}   // seen it before: straight on
 const card=(small,h,p,buttons,extra='')=>{active=false;drag=null;keys.clear();deck();paint();panel.innerHTML='<div class="journeyCard"><small>'+small+'</small><h2>'+h+'</h2>'+extra+'<p>'+p+'</p>'+buttons+'</div>'}
 const go=(text='Continue')=>'<button class="gold" onclick="startFight()">'+text+'</button>'

 // ---- Quest 6: the fight ----
 function fight(r){
  if(!PupilFight.prepare()){say(r,'He is still stretching…',1.5);return}
  const start=()=>{
   if(run!==r||!r.travel)return
   active=true;panel.innerHTML='';r.px=r.x=RING.x-70;r.py=r.y=RING.y+30
   const f=PupilFight.foe(RING.x+52,RING.y-8)
   engageRoam(r,{topPupil:true,name:'Top pupil',foes:[f],arenaX:RING.x,arenaY:RING.y,arenaR:278,wide:false})
   f.hits=PupilFight.HITS;const least=Math.ceil(stats.atk*(r.power||1)*strikePower()*PupilFight.HITS);f.hp=f.max=Math.max(least,Math.min(f.max,least*1.6))
   gameHUD.banner?.('Top pupil','Subhuti’s best student');last=performance.now();focusHUD()
  }
  scene('duel',start)
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const p=r.roam?.pack
  if(!p?.topPupil)return doneWas.apply(this,arguments)
  r.combat=null;ArenaMist.leave(r);r.wave--;r.roam=null
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],drum:0,haze:0,foes:[],fallen:null,cam:null,px:r.x,py:r.y})
  r.buff.fill(0);r.hp=stats.hp                               // a lesson, not a war: nobody leaves the ring hurt
  if(!won){
   Object.assign(r,{px:RING.x,py:RING.y+150,x:RING.x,y:RING.y+150});say(r,'“Get up. Breathe. Again, when you want.”',4);saveQuest(r);deck();return
  }
  r.px=r.x=RING.x-60;r.py=r.y=RING.y+34
  const on=()=>{
   if(run!==r)return
   markStory(r,116);r.power*=1.02;completeStory(r)
   card('A NEW NAME · COMPLETE','Sun Wukong','You have a name, and a place in the school. Seven years of sweeping, cooking and lessons go by, and you learn your first new shape. Then one morning the master calls everyone to the teaching hall.<br><br><b>Subhuti’s blessing · +2% power</b>',Abilities.card(11)+go('To the teaching hall'))
  }
  scene('beaten',on)
 }

 // ---- Quest 7: the riddle ----
 const talkers=r=>r.wave===6&&id(106)?[{...COOK,name:'The cook',say:g=>g.wrong>=HINT_AFTER?'“You again with the broom! Listen. We cut the night into five watches, and somebody beats them out on a drum. A teacher who beats on your head is counting something. And whatever he keeps behind his back, he does not want the others to see.”':'“Three taps, was it? He wants his dinner three hours earlier. That’s all it is.”'},
  {x:700,y:1925,name:'Pupil with a broom',say:()=>'“He hit you because you are lazy. He shut the door because he can’t stand to look at you. If I were you I’d pack.”'},
  {x:1200,y:2010,name:'Top pupil',top:true,say:()=>'“Three taps means three more years of sweeping. I should know. I got two.”'}]:[]
 function talk(r,t){if(!t)return;card(t.name.toUpperCase(),t.name,t.say(mind(r)),go())}
 function clockPanel(r){
  const g=mind(r)
  card('THE WATER CLOCK','When did he mean?','The water runs from jar to jar, and each jar is one watch of the night.',go('Leave it'),'<div class="lingWatches">'+WATCHES.map((w,i)=>'<button class="'+(g.watch===i?'on':'')+'" onclick="LingtaiQuests.setWatch('+i+')"><b>'+w+'</b><span>'+HOURS[i]+'</span></button>').join('')+'</div>')
 }
 function setWatch(i){const r=run;if(!on(r)||r.wave!==6)return;mind(r).watch=i;r.travel.path=null;startFight();say(r,'The clock is set · '+WATCHES[i])}
 function gatePanel(r,i){
  const g=mind(r)
  if(g.watch<0)return say(r,'Set the water clock first. A gate is no use without a time.',3)
  card('YOUR ANSWER',GATES[i].name+'?','You will wait here at the '+WATCHES[g.watch].toLowerCase()+' and see if the master comes.','<button class="gold" onclick="LingtaiQuests.tryGate('+i+')">Yes, this is it</button><button onclick="startFight()">Not yet</button>')
 }
 function tryGate(i){
  const r=run;if(!on(r)||r.wave!==6||id(132))return
  const g=mind(r)
  if(i===3&&g.watch===2){
   markStory(r,132);r.travel.path=null
   card('THE BACK GATE','A slip of paper','Nobody opens, but paper scrapes over the stone. A strip slides out under the red doors, in the master’s hand:<br><br><b class="lingVerse">A slanting moon holds three stars.<br>Name what every student must master first.</b><br>Lay the answer on the sand table.',go('To the sand table'))
  }else wrong(r,'You wait there half the night. Nobody comes. In the morning you are given the broom.')
 }
 function wrong(r,text){
  const g=mind(r);g.wrong++;g.leaves=LEAVES.map(p=>p.slice());g.leafSpot=null;r.travel.path=null
  card('WRONG ANSWER','Sweep the yard',text,go('Take the broom'))
 }
 // The sand table: one curved stone and three round ones. Drag them. Tap the curved one to turn it.
 function sand(r){
  card('THE SAND TABLE','A slanting moon holds three stars','Name what every student must master first. Drag the stones onto the sand. Tap the long one to turn it.','<button class="gold" onclick="LingtaiQuests.answer()">This is my answer</button><button onclick="startFight()">Step back</button>','<canvas id="lingSand" width="600" height="440"></canvas>')
  const cv=document.getElementById('lingSand'),stones=[{moon:true,x:92,y:196,a:Math.PI},{x:176,y:196},{x:214,y:196},{x:252,y:196}]
  const s=mind(r).sand={cv,stones,glow:0};let hold=null
  const at=e=>{const b=cv.getBoundingClientRect();return {x:(e.clientX-b.left)*300/b.width,y:(e.clientY-b.top)*220/b.height}}
  cv.addEventListener('pointerdown',e=>{
   e.preventDefault();const p=at(e),o=stones.map(o=>({o,d:Math.hypot(o.x-p.x,o.y-p.y)-(o.moon?22:0)})).sort((a,b)=>a.d-b.d)[0]
   if(o.d<24){hold={o:o.o,dx:o.o.x-p.x,dy:o.o.y-p.y,x:p.x,y:p.y,moved:false};try{cv.setPointerCapture(e.pointerId)}catch{}}
  })
  cv.addEventListener('pointermove',e=>{if(!hold)return;const p=at(e);if(Math.hypot(p.x-hold.x,p.y-hold.y)>5)hold.moved=true;if(hold.moved){hold.o.x=Math.max(24,Math.min(276,p.x+hold.dx));hold.o.y=Math.max(24,Math.min(200,p.y+hold.dy));table(s)}})
  for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(hold&&!hold.moved&&hold.o.moon){hold.o.a=(hold.o.a+Math.PI/4)%(Math.PI*2);table(s)}hold=null})
  table(s)
 }
 const MOON=46                                              // size of the curved stone on the sand
 function table(s){
  const g=s.cv.getContext('2d');g.setTransform(2,0,0,2,0,0)
  const l=g.createLinearGradient(0,0,0,220);l.addColorStop(0,'#eadfc4');l.addColorStop(1,'#d8c8a4');g.fillStyle=l;g.fillRect(0,0,300,220)
  g.strokeStyle='#bfae8a55';g.lineWidth=1.4;for(let i=0;i<9;i++){g.beginPath();for(let x=0;x<=300;x+=6)g.lineTo(x,14+i*24+Math.sin(x*.03+i)*5);g.stroke()}
  g.fillStyle='#8a6b4526';g.fillRect(0,168,300,52)
  g.strokeStyle='#6e4a2c';g.lineWidth=8;g.strokeRect(0,0,300,220)
  if(s.glow){const m=s.stones[0],h=g.createRadialGradient(m.x,m.y-6,6,m.x,m.y-6,110);h.addColorStop(0,'rgba(255,222,130,'+s.glow*.9+')');h.addColorStop(1,'rgba(255,222,130,0)');g.fillStyle=h;g.fillRect(0,0,300,220)}
  for(const o of s.stones){
   g.save();g.translate(o.x,o.y)
   if(o.moon){
    g.rotate(o.a);const shape=()=>{g.beginPath();g.moveTo(-MOON,-14);g.quadraticCurveTo(-30,30,8,30);g.quadraticCurveTo(40,28,MOON,-16);g.quadraticCurveTo(28,10,6,11);g.quadraticCurveTo(-22,10,-MOON,-14);g.closePath()}
    g.save();g.rotate(-o.a);g.translate(2,5);g.rotate(o.a);shape();g.fillStyle='#5a472c55';g.fill();g.restore()
    shape();g.fillStyle='#6f7a78';g.fill();g.lineWidth=2;g.strokeStyle='#3c4543';g.stroke();g.strokeStyle='#b9c4bf90';g.lineWidth=3;g.beginPath();g.moveTo(-34,2);g.quadraticCurveTo(-16,19,8,19);g.quadraticCurveTo(28,18,38,0);g.stroke()
   }else{
    g.fillStyle='#5a472c55';g.beginPath();g.ellipse(2,5,13,11,0,0,7);g.fill()
    const d=g.createRadialGradient(-4,-5,1,0,0,14);d.addColorStop(0,'#c3ccc7');d.addColorStop(.6,'#7d8885');d.addColorStop(1,'#525c5a');g.fillStyle=d;g.beginPath();g.ellipse(0,0,13,11.5,0,0,7);g.fill();g.lineWidth=1.6;g.strokeStyle='#3c4543';g.stroke()
   }
   g.restore()
  }
 }
 // The heart: the curved stone lies on its back (it may slant), one star over each end and one between them.
 function heart(stones){
  const m=stones[0],tilt=Math.atan2(Math.sin(m.a),Math.cos(m.a));if(Math.abs(tilt)>Math.PI/4+.01)return false
  const near=stones.slice(1).map(o=>{const dx=o.x-m.x,dy=o.y-m.y;return {x:dx*Math.cos(tilt)+dy*Math.sin(tilt),y:-dx*Math.sin(tilt)+dy*Math.cos(tilt)}}).sort((a,b)=>a.x-b.x)
  const [l,c,r]=near
  return l.x<-.35*MOON&&r.x>.35*MOON&&Math.abs(c.x)<.75*MOON&&c.x-l.x>14&&r.x-c.x>14&&near.every(p=>Math.abs(p.x)<2.2*MOON&&p.y>-2.1*MOON&&p.y<.55*MOON)&&c.y<8
 }
 function answer(){
  const r=run,s=mind(r).sand;if(!s||!on(r)||r.wave!==6||!id(132)||s.done)return
  if(!heart(s.stones))return wrong(r,'The master’s window stays dark. A pupil smooths out the sand and hands you the broom.')
  s.done=true
  const finish=()=>{
   if(run!==r||r.wave!==6)return
   markStory(r,133);r.power*=1.02;completeStory(r)
   card('THE RIDDLE · COMPLETE','The heart','A hook lying on its back and three dots: the word for heart. Up in the master’s window a lamp goes on, and off again. He knows that you know. Tonight, then.<br><br><b>Sharper mind · +2% power</b>',Abilities.card(5)+go('To the sleeping hall'),'<div class="lingWords one"><span>心</span></div>')
  }
  if(navigator.webdriver)return finish()
  const t0=performance.now();(function glow(){const k=Math.min(1,(performance.now()-t0)/1100);if(!s.cv.isConnected)return;s.glow=k;table(s);if(k<1)requestAnimationFrame(glow);else setTimeout(finish,350)})()
 }

 // ---- Quest 8: the lesson, then home ----
 function lesson(r){
  const day=()=>{
   if(run!==r)return
   markStory(r,134);mountainTime.set('day')
   const away=()=>{
    if(run!==r)return
    markStory(r,135);r.px=r.x=COURT.x;r.py=r.y=COURT.y+40;r.travel.path=null;startFight();say(r,'Time to go home · The cloud ledge is east of the shrine',5);saveQuest(r)
   }
   scene('farewell',away)
  }
  scene('lesson',day)
 }

 // ---- Who stands where ----
 const someone=(who,x,y,flip)=>({who,x,y,flip}),top=(x,y,pose,flip)=>({x,y,h:90,w:90,draw:(g,u,v)=>PupilFight.stand(g,u,v,pose,flip)})
 function cast(r){
  const g=mind(r),list=[],scene=StoryScenes.busy?StoryScenes.id:'',w=r.wave,dark=night(r)
  if(!dark)list.push(someone('woodcutter',640,2916))
  if(dark){
   for(const [x,y] of SLEEPERS)list.push(someone('doze',x,y,x>1000))
   if(scene!=='lesson')list.push(someone('teach',MASTER.x,MASTER.y-34))
   const p=lampAt(g.lamp);list.push({x:p.x,y:p.y+20,h:90,w:90,draw:(c,u,v)=>lantern(c,u,v,p)})
   return list
  }
  const fighting=!r.travel,ring=!!r.roam?.pack?.topPupil
  if(w===5){
   if(scene!=='name')list.push(someone('master',lingtai.offers[0].x,lingtai.offers[0].y))
   if(!ring&&scene!=='duel'&&scene!=='beaten'&&!id(116))list.push(top(RING.x+(id(105)?0:28),RING.y+18,'STAND',r.px<RING.x))
   list.push(someone(fighting?'cheer':'clap',688,1690),someone(fighting?'clap':'stand',1086,1672,true),someone(fighting?'cheer':'sweep',1206,2020,true),someone('stand',1570,1410))
  }else if(w===6){
   if(!id(106)&&scene!=='taps')list.push(someone('master',lingtai.offers[1].x,lingtai.offers[1].y))
   if(id(106)||scene==='taps')for(const t of talkers(r))list.push(t.top?top(t.x,t.y,'LOW',true):someone(t.name==='The cook'?'stand':'sweep',t.x,t.y,t.x<800))
   if(!id(106)){list.push(someone('stand',790,1402),someone('clap',1020,1398,true),top(1080,1412,'LOW',true))}
  }else if(w===7){
   if(!id(107))list.push(top(lingtai.offers[2].x,lingtai.offers[2].y,'LOW',true),someone('doze',1700,1896))
   else if(id(135)&&!scene)list.push(someone('stand',760,560),someone('clap',1040,600,true),top(820,640,'LOW'))
  }
  return list
 }
 function lantern(c,x,y,p){
  const flip=Math.cos(p.a)<0,bob=Math.abs(Math.sin((run.time||0)*5))*2
  lingtai.person(c,'stand',x,y-bob,flip)
  const lx=x+(flip?-20:20),ly=y-30-bob
  c.strokeStyle='#4a3520';c.lineWidth=2;c.beginPath();c.moveTo(x+(flip?-8:8),y-38-bob);c.lineTo(lx,ly-10);c.stroke()
  c.fillStyle='#ffcf6a';c.beginPath();c.ellipse(lx,ly,7,9,0,0,7);c.fill();c.strokeStyle='#8a4a22';c.lineWidth=1.6;c.stroke()
 }
 // Under everybody's feet: the leaves to sweep.
 function floor(c,r){
  const g=mind(r)
  if(r.wave===6&&g.leaves)for(const [x,y] of g.leaves)for(let i=0;i<34;i++){
   const a=i*2.4,d=Math.sqrt(i)*5.2;c.save();c.translate(x+Math.cos(a)*d*1.25,y+Math.sin(a)*d*.62);c.rotate(i*1.7);c.fillStyle=['#a8672f','#c98a3c','#8d5a2b','#b9a146','#7c7a3a'][i%5];c.beginPath();c.ellipse(0,0,5.4,2.6,0,0,7);c.fill();c.restore()
  }
 }
 // Over the night: the light of the lantern, sleepers' breath, and the noise he makes.
 function glow(c,r){
  if(!night(r))return
  const g=mind(r),p=lampAt(g.lamp),t=r.time
  c.save();c.globalCompositeOperation='screen'
  const l=c.createRadialGradient(p.x,p.y+8,6,p.x,p.y+8,LAMP.sees);l.addColorStop(0,'#ffca6ab0');l.addColorStop(.6,'#ff9c3c48');l.addColorStop(1,'#ff8a2000');c.fillStyle=l
  c.beginPath();c.moveTo(p.x,p.y+8);c.arc(p.x,p.y+8,LAMP.sees,p.a-LAMP.half,p.a+LAMP.half);c.closePath();c.fill()
  const s=c.createRadialGradient(p.x,p.y,2,p.x,p.y,56);s.addColorStop(0,'#ffd98ac0');s.addColorStop(1,'#ffb04000');c.fillStyle=s;c.fillRect(p.x-56,p.y-56,112,112);c.restore()
  c.save();c.textAlign='center';c.lineJoin='round'
  const huh=(x,y,k)=>{c.font='800 '+(18+k*10)+'px system-ui';c.lineWidth=4;c.strokeStyle='#26140a';c.fillStyle=k>.6?'#ff9b62':'#ffe08a';c.strokeText('?',x,y);c.fillText('?',x,y)}
  if(g.seen>.02)huh(p.x,p.y-62,g.seen)
  for(const [n,[x,y]] of SLEEPERS.entries()){
   const awake=g.noise>.05&&g.ear?.x===x
   if(awake){huh(x,y-66,g.noise);continue}
   for(let i=0;i<3;i++){const q=(t*.45+i/3+n*.21)%1;c.globalAlpha=Math.sin(q*Math.PI)*.8;c.font='700 '+(9+q*8)+'px Georgia';c.fillStyle='#dfeaff';c.fillText('z',x+14+q*16,y-54-q*30)}
   c.globalAlpha=1
  }
  c.restore()
 }
 return {open,hallShut,objective,tick,act,cast,floor,glow,setWatch,tryGate,answer,heart,mind,night,sneaking,lampAt,GATES,CLOCK,TABLE,RING,MASTER,LEDGE,COURT,BED,SLEEPERS,STAIRS,get wrong(){return run&&mind(run).wrong}}
})()
window.LingtaiQuests=LingtaiQuests
