// Quests 1 and 2 of the Underworld (map 2), in Yellow Springs.
// 1 The Warrant: he wakes on a rope behind two spirits in tall hats, pulls until it snaps, and beats them both.
// 2 The Ghost Gate: along the road past Horse-Face to Ox-Head, who keeps the gate shut. Then it opens.
// The rope, the warrant and the two hell guards running from him are in chapter 3 of the novel. The fights are ours.
// Saved in db.under: {step}. Test links (#underworld-story0 to -story3) keep the step in the run and save nothing.
// The map is underworld.js, the fights underworld-fights.js. r.uq holds everything of a visit; without it there are no quests.
const UnderworldQuests=(()=>{
 // ===== UNDERWORLD QUEST TUNING =====
 const WALK=150                                   // how fast the two drag him along, map steps a second
 const AHEAD={black:72,white:126}                 // how far in front of him each of them walks
 const PULLS={road:4,all:7}                       // tugs that count on the way, and how many snap the rope once they stand still
 const TUG={time:.42,back:26}                     // how long one tug lasts, and how far it throws him back
 const DRINK=90,REACH=70                          // seconds until the springs help again; how near he must be to use something
 const GUIDE=9                                    // seconds between two reminders to pull
 // ===================================
 const STEP={rope:0,road:1,gate:2,open:3,girl:4,hill:5,camp:6,done:7},QUESTS=10
 const U=Underworld,D=UnderworldMap,F=UnderworldFights,M=UnderworldMobs,K=unitsPerMetre,ID=U.ID
 const pt=(x,y)=>({x,y}),at=(x,y)=>pt(x*K,y*K),site=id=>D.PLACES.find(o=>o.id===id).at
 const on=r=>r?.subzone===ID&&!!r.uq,post=id=>F.posts.find(o=>o.id===id)
 const say=(r,text,s=3.4)=>{r.message=text;r.notice=r.time+s}
 const mix=(a,b,k)=>a+(b-a)*k,ease=k=>k<.5?2*k*k:1-(2-2*k)**2/2,span=(k,a,b)=>Math.max(0,Math.min(1,(k-a)/(b-a)))
 const SPOTS={summoners:at(1395,1500),horse:at(1262,1489),ox:at(1190,1452),springs:at(1645,1401),mirror:at(...site('lookout')),inn:at(1480,1321)}
 // Where he comes back to, by step.
 const BACK=[at(...D.START),at(1385,1503),at(1262,1492),at(1190,1430),at(800,1388),at(790,1388),at(546,1436),at(1331,1058)]
 let ghost=null
 const gate=()=>ghost||(ghost=U.plan().gates.slice().sort((a,b)=>Math.hypot(a.x-SPOTS.ox.x,a.y-SPOTS.ox.y)-Math.hypot(b.x-SPOTS.ox.x,b.y-SPOTS.ox.y))[0])
 const onward=r=>{if(r.uq.step>=STEP.open)U.aim(r,D.PLACES.find(o=>o.id==='town'))}   // the wind leads on, through the gate
 function go(r,n){r.uq.step=n;r.uq.pin=null;r.travel&&(r.travel.path=null);onward(r);if(!r.uq.test){db.under={step:n};persist()}}

 // ---- Scenes and cards. Only automated tests skip the scenes ----
 const quiet=navigator.webdriver&&!/[?&]scenes\b/.test(location.search)
 // The people in a scene must have their pictures first.
 function scene(r,id,kinds,then){
  if(quiet)return then()
  for(const k of kinds)M.load(k)
  r.uq.wait=true
  ;(function go(n){
   if(run!==r||!on(r))return
   if(n<100&&(!kinds.every(M.ready)||!U.ready()||document.querySelector('.seaCurtain:not(.gone)')))return void setTimeout(go,60,n+1)
   r.uq.wait=false;if(!StoryScenes.play(id,then,true))then()
  })(0)
 }
 const again=text=>'<button class="gold" onclick="startFight()">'+text+'</button>'
 function card(small,h,p,button='Continue'){active=false;drag=null;keys.clear();deck();paint();panel.innerHTML='<div class="journeyCard"><small>'+small+'</small><h2>'+h+'</h2><p>'+p+'</p>'+again(button)+'</div>'}

 // ---- People led by this file instead of walking by themselves ----
 const led=(kind,x,y,face,pose)=>{const m=M.mob(kind,x,y,[]);m.led=true;m.face=face;if(pose!=null)hold(m,pose);return m}
 const hold=(m,n)=>{if(n==null){m.clip=null;m.list=null}else{m.clip='hold';m.list=[[n,99]];m.at=1}}
 function stroll(m,x,y){   // one frame of walking to a place
  const s=M.KINDS[m.kind],d=Math.hypot(x-m.x,y-m.y);if(d<.01){m.moving=0;return}
  if(Math.abs(x-m.x)>.05)m.face=Math.sign(x-m.x);m.x=x;m.y=y;m.moving=1;m.gait=(m.gait+(s.stride?d/(s.stride*s.tall/s.body):d/90))%1
 }

 // ---- Quest 1: on the rope ----
 const pulled=r=>on(r)&&r.uq.step===STEP.rope&&!!r.uq.rope&&!!r.travel
 function tie(r){
  const way=U.route(BACK[0],SPOTS.summoners)||[SPOTS.summoners],pts=[BACK[0],...way.filter(p=>Math.hypot(p.x-BACK[0].x,p.y-BACK[0].y)>60)],len=[0]
  for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y))
  const all=len.at(-1),along=s=>{s=Math.max(0,Math.min(all,s));let i=1;while(i<pts.length-1&&len[i]<s)i++;const q=(s-len[i-1])/(len[i]-len[i-1]||1);return pt(mix(pts[i-1].x,pts[i].x,q),mix(pts[i-1].y,pts[i].y,q))}
  const p=s=>along(s),w=led('white',p(AHEAD.white).x,p(AHEAD.white).y,-1),b=led('black',p(AHEAD.black).x,p(AHEAD.black).y,-1)
  r.uq.rope={s:0,all,end:all-60-AHEAD.black,along,white:w,black:b,pulls:0,tug:0,told:0,said:0}
  F.bring([w,b]);post('summoners').gone=true;F.sync(r)
 }
 // What is said on the way: how far along, who, what.
 const TALK=[[.17,'White','Good evening, soldiers. Just the one.'],[.33,'You','I was asleep under a pine tree!'],[.46,'Black','You still are. Walk.'],[.61,'White','Mind the step. Everybody trips there.'],[.76,'You','Where are you taking me?'],[.9,'White','To see some gentlemen about a book.']]
 const TUGS=[['Black','Stop that.'],['White','Please don’t. It never works.'],['Black','I said stop that.'],['White','That rope has held emperors.'],['White','Did you hear something tear?'],['Black','Brother. The rope.']]
 const line=(r,who,text,s=3)=>say(r,(who==='You'?'':who+' Summoner: ')+'“'+text+'”',s)
 function haul(r,dt){
  const o=r.uq.rope,a=r.travel
  r.time+=dt;r.fxTime+=dt;ArenaMist.tick(r,dt)
  Object.assign(r,{punch:null,charging:0,dodge:null,swing:0,cool:0});a.auto=false;a.path=null
  if(r.callout&&(r.callout.t-=dt)<=0)r.callout=null
  if(o.tug>0)o.tug=Math.max(0,o.tug-dt)
  const slow=o.tug>0||r.uq.wait?0:1,there=o.s>=o.end,was=o.s
  if(!there)o.s=Math.min(o.end,o.s+WALK*slow*dt)
  const back=o.tug>0?Math.sin(o.tug/TUG.time*Math.PI)*TUG.back:0,me=o.along(o.s-back)
  r.px=me.x;r.py=me.y;r.lastStepX=r.lastStepY=null;r.face=o.tug>0?1:-1;r.heading=Math.PI;r.walk=o.s>was||o.tug>0?r.walk+dt*9:0
  for(const [m,far] of [[o.black,AHEAD.black],[o.white,AHEAD.white]]){const p=o.along(o.s+far);if(there||!slow){m.moving=0;m.face=1}else stroll(m,p.x,p.y)}
  const k=o.s/o.end,next=TALK[o.said];if(next&&!r.uq.wait&&k>next[0]&&!(r.notice>r.time)){o.said++;line(r,next[1],next[2])}
  if(there&&!o.stood){o.stood=true;o.told=r.time;line(r,'Black','Why have we stopped?')}
  if(there&&r.time-o.told>GUIDE){o.told=r.time;say(r,'The rope is fraying. Pull!')}
  r.action=r.uq.wait?'':'Pull!';F.sync(r)
 }
 function pull(r){
  const o=r.uq.rope;if(o.tug>.1||r.uq.wait)return true
  const there=o.s>=o.end;o.tug=TUG.time;o.told=r.time;r.shook=.2
  if(there||o.pulls<PULLS.road)o.pulls++
  if(o.pulls>=PULLS.all){snap(r);return true}
  if(there&&o.pulls<PULLS.road)o.pulls=PULLS.road
  const t=TUGS[Math.min(TUGS.length-1,o.pulls-1)];line(r,t[0],t[1],2.2);return true
 }
 function snap(r){
  scene(r,'uw-snap',['white','black'],()=>{
   if(run!==r||!on(r))return
   F.bring([]);r.uq.rope=null;const o=post('summoners');o.gone=false;o.crew=null
   place(r,o.x+110,o.y+20);wake();F.fight(r,o)
  })
 }
 const wake=()=>{active=true;panel.innerHTML='';last=performance.now();deck();focusHUD()}
 function place(r,x,y){r.px=r.x=x;r.py=r.y=y;r.lastStepX=r.lastStepY=null}

 // ---- Quest 2: Horse-Face and Ox-Head speak first ----
 F.hooks.before=(r,o)=>{
  if(!on(r))return false
  if(r.uq.wait)return true
  const q=window.OldMonkey?.before(r,o);if(q!=null)return q
  const s={horse:[pt(o.x+150,o.y+14),['horse']],ox:[pt(o.x+20,o.y+120),['ox']]}[o.id];if(!s||r.uq.met[o.id])return false
  r.uq.met[o.id]=true
  scene(r,'uw-'+o.id,s[1],()=>{if(run!==r||!on(r)||!r.travel)return;place(r,s[0].x,s[0].y);wake();F.fight(r,o)})
  return true
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const id=r.roam?.pack?.uw,out=doneWas.apply(this,arguments)
  if(!on(r)||!won)return out
  if(id==='summoners'&&r.uq.step===STEP.rope){go(r,STEP.road);r.hp=stats.hp
   scene(r,'uw-warrant',[],()=>{if(run===r)card('THE WARRANT · COMPLETE','Your name, in somebody’s book','The paper says that Sun Wukong of Flower-Fruit Mountain has run out of time. But he learned the secret of long life from his master, so the Ten Kings who signed it must be wrong. The road back is lost in the fog. The road ahead leads to a gate.<br><br><b>Health full again</b>','Follow the road')})}
  else if(id==='horse'&&r.uq.step===STEP.road){go(r,STEP.gate)
   scene(r,'uw-horsedone',['horse'],()=>{if(run!==r)return;F.bring([]);wake();say(r,'The Ghost Gate is close. Follow the road',4)})}
  else if(id==='ox'&&r.uq.step===STEP.gate){go(r,STEP.open);r.hp=stats.hp;r.uq.open=0
   const g=gate();scene(r,'uw-open',['ox'],()=>{if(run!==r)return;F.bring([]);r.uq.open=1;place(r,g.x,g.y+190)
    card('THE GHOST GATE · COMPLETE','Nobody has walked in here alive before','Past the gate lies the grey plain, and a town where the dead wait for a road that will take them. Somewhere behind it all sit ten kings with a book.<br><br><b>Health full again</b>','Go through')})}
  window.OldMonkey?.won(r,id)
  return out
 }

 // ---- What to do next ----
 const task=(n,title,point,label,detail)=>({type:'go',title,number:n+'/'+QUESTS,point,label,detail,via:[]})
 const missionWas=mission
 mission=function(r){
  if(!on(r)||!r.travel)return missionWas.apply(this,arguments)
  const u=r.uq;if(u.pin)return task(u.step?2:1,u.pin.name,u.pin.point,u.pin.name,'You picked this place on the map. The quest goes on afterwards.')
  switch(u.step){
  case STEP.rope:return u.rope?task(1,'The warrant',SPOTS.summoners,'Break the rope','Two spirits are dragging you along a road you don’t know. Tap Pull! until the rope snaps.'):task(1,'The warrant',SPOTS.summoners,'Beat the two Summoners','They still have the paper with your name on it.')
  case STEP.road:return task(2,'The Ghost Gate',SPOTS.horse,'Follow the road to the gate','A patrol walks the road, and somebody tall stands behind it. The springs in the east fill up your health.')
  case STEP.gate:return task(2,'The Ghost Gate',SPOTS.ox,'Get past Ox-Head','He keeps the Ghost Gate, and it only opens for the dead.')
  }
  const t=window.OldMonkey?.task(r,task);if(t)return t
  const m=missionWas.apply(this,arguments);if(m)m.detail='The next quest is still being made. Tap Map, pick a place, and the wind shows the way.';return m
 }
 const inside=p=>p.y>gate().y||p.x>1330*K&&p.y>1230*K
 const shut=r=>on(r)&&r.uq.step<STEP.open
 // A tap on a place of the Map screen. True when it was dealt with here.
 function tapped(r,o){
  if(r.uq.step>=STEP.done)return false
  if(r.uq.rope){say(r,'You are on a rope');return true}
  const p=at(...o.at);if(shut(r)&&!inside(p)){say(r,'The Ghost Gate is shut');return true}
  r.uq.pin=shut(r)&&o.id==='gate'?null:{name:o.name,point:p,id:o.id};r.travel.path=null;return true
 }

 // ---- Every step on the road, and the button ----
 const near=(r,p,d=REACH)=>Math.hypot(r.px-p.x,r.py-p.y)<d
 const tickWas=missionTick
 missionTick=function(r){
  if(!on(r))return tickWas.apply(this,arguments)
  const u=r.uq;if(!r.travel)return
  if(u.step===STEP.done)tickWas.apply(this,arguments);else{r.action='';if(u.pin&&near(r,u.pin.point,60)){r.travel.auto=false;r.travel.path=null;u.pin=null}}
  if(u.rope||u.wait)return
  if(near(r,SPOTS.springs,110))r.action='Drink'
  else if(near(r,SPOTS.mirror,120))r.action='Look into the mirror'
  else if(near(r,SPOTS.inn,80))r.action='Knock'
  else window.OldMonkey?.tick(r)
 }
 const actWas=missionAction
 missionAction=function(r){
  if(!on(r))return actWas.apply(this,arguments)
  const what=r.action;if(!what)return false
  if(what==='Pull!')return pull(r)
  r.travel.auto=false
  if(what==='Talk')return OldMonkey.talk(r)
  if(what==='Drink'){
   if(r.uq.dry>r.time)say(r,'The spring is still filling up')
   else if(r.hp>=stats.hp)say(r,'Warm, and it tastes of pennies. You need no more')
   else{r.hp=stats.hp;r.uq.dry=r.time+DRINK;say(r,'Warm, and it tastes of pennies · Health full')}
  }else if(what==='Knock')card('SOULS’ INN','A voice behind the door',r.uq.step<STEP.open?'“We’re full. We are always full. Go through the gate like everybody else.”':'“You opened the gate? Then we’ll have even more guests. Thank you so much.”','Leave')
  else card('HOME LOOKOUT','It is still daytime up there','In the glass he sees his own mountain, and himself, asleep under the pines with his mouth open. The little ones sit all round him with sticks in their hands. They are keeping watch.','I’m coming back')
  return true
 }
 const exploreWas=explore
 explore=function(r,dt){
  if(!on(r))return exploreWas.apply(this,arguments)
  if(r.shook>0)r.shook-=dt
  if(!pulled(r))return exploreWas.apply(this,arguments)
  haul(r,dt);const t=r.action||GuidingWind.LABEL;if($('attack').textContent!==t)$('attack').textContent=t
 }

 // ---- Drawing, called by Underworld.view ----
 const waist=(r,cy)=>[200,cy+3]
 function ropes(r,ox,oy){
  const o=on(r)&&r.uq.rope;if(!o||o.torn>=1)return
  const cy=r.py+oy,me=[r.px+ox,cy+4],strain=o.tug>0?Math.sin(o.tug/TUG.time*Math.PI):0,t=r.fxTime||0
  for(const m of [o.white,o.black]){
   const s=M.KINDS[m.kind].tall/M.KINDS[m.kind].body,h=[m.x+ox-m.face*6,m.y+oy-104*s],sag=Math.max(2,20-strain*22),shake=strain*Math.sin(t*60)*2.4
   if(o.torn){   // the two ends fly apart and drop
    const q=o.torn,cut=[mix(h[0],me[0],.62),mix(h[1],me[1],.62)],drop=q*q*46
    M.rope(c,m.kind,M.hung(h,[cut[0]-q*50,cut[1]+drop],14+q*20),3.4);M.rope(c,m.kind,M.hung(me,[me[0]-24+q*34,cut[1]+drop],6),3.4)
   }else M.rope(c,m.kind,M.hung(h,[me[0],me[1]+shake],sag),3.4)
  }
  // Twice round his middle, and frayed threads once he has pulled for a while.
  c.save();c.lineCap='round';if(!o.torn||o.torn<.4)for(const y of [0,5]){c.strokeStyle='#2a201b';c.lineWidth=4;c.beginPath();c.ellipse(me[0],me[1]+y,11,3.4,0,.1,3.04);c.stroke();c.strokeStyle='#8c7058';c.lineWidth=2.2;c.stroke()}
  if(!o.torn)for(let i=0;i<o.pulls*2;i++){const a=i*2.4,x=me[0]-26-i%3*5,y=me[1]-9+Math.sin(i*1.9)*3;c.strokeStyle='#a98d6e';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);c.stroke()}
  c.restore()
 }
 // The rope that lies in the yard is this one, so it isn't there before it has snapped.
 const whole=()=>on(run)&&!!run.uq.rope&&!(run.uq.rope.torn>.5)
 const ringWas=objectiveView
 objectiveView=function(r){return pulled(r)?undefined:ringWas.apply(this,arguments)}
 // The two leaves of the Ghost Gate, hung in the gate's opening. (x, y) = the middle of its foot, h = its height.
 function doors(g,o,x,y){
  if(!on(run)||o!==gate())return
  const k=o.h/567,q=ease(shut(run)?0:run.uq.open??1),L=x+(232-311.5)*k,R=x+(397-311.5)*k,T=y-(567-301)*k,B=y-(567-516)*k,half=(R-L)/2
  for(const side of [0,1]){
   const w=half*(1-q*.8),X=side?R-w:L;g.save();g.translate(X,T);if(side){g.translate(w,0);g.scale(-1,1)}
   const H=B-T,dip=q*9;g.beginPath();g.moveTo(0,0);g.lineTo(w,dip);g.lineTo(w,H+dip);g.lineTo(0,H);g.closePath();g.fillStyle=q>.5?'#3a2329':'#5a2f33';g.fill();g.lineWidth=1.8;g.strokeStyle='#1c1216';g.stroke();g.clip()
   g.fillStyle='#00000026';for(let i=1;i<4;i++)g.fillRect(w*i/4-.5,0,1,H+10)
   g.fillStyle='#2b191d';g.fillRect(0,H*.1,w,2);g.fillRect(0,H*.9,w,2)
   for(let j=0;j<5;j++)for(let i=0;i<3;i++){const u=w*(i+.6)/3.3,v=H*(.2+j*.145)+dip*u/w;if(j===2&&i===2)continue;g.fillStyle='#1c1216';g.beginPath();g.ellipse(u,v,3.1*(1-q*.6),3.1,0,0,7);g.fill();g.fillStyle='#8d7a62';g.beginPath();g.ellipse(u-.5,v-.6,2*(1-q*.6),2,0,0,7);g.fill()}
   const u=w*.84,v=H*.49;g.strokeStyle='#1c1216';g.lineWidth=3.6;g.beginPath();g.ellipse(u,v+4,5*(1-q*.6),6,0,0,7);g.stroke();g.strokeStyle='#a08a68';g.lineWidth=1.8;g.stroke()
   g.restore()
  }
 }

 // ---- Scenes ----
 const base={red:0,seal:0,shake:0,actors:{}}
 const cast=(r,list)=>{F.bring(list);F.sync(r)}
 const paper=(x,y)=>({x,y,a:0,turn:0,draw(g,u,v){
  g.translate(u,v);g.rotate(this.turn);g.fillStyle='#e9dcba';g.strokeStyle='#2b1d14';g.lineWidth=1.4;g.beginPath();g.moveTo(-9,-13);g.quadraticCurveTo(-6,0,-9,13);g.lineTo(9,13);g.quadraticCurveTo(12,0,9,-13);g.closePath();g.fill();g.stroke()
  g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.moveTo(5-i*4.5,-9);g.lineTo(5-i*4.5,4+i%2*3);g.stroke()}g.fillStyle='#b3261e';g.fillRect(-5,6,5,5)}})
 const boss=(id,dx,dy)=>r=>{const o=post(id),m=o.crew?.[0]||null;F.sync(r);const who=o.crew[0];who.led=true;who.face=dx>0?1:-1;who.moving=0;return {...base,x:o.x,y:o.y,hero:{x:dx,y:dy},who,leave:{px:o.x+dx,py:o.y+dy,face:dx>0?-1:1}}}
 Object.assign(StoryScenes.SCENES,{
  'uw-wake':{title:'On a rope',zone:ID,stage(r){const o=r.uq.rope;hold(o.white,18);hold(o.black,0);o.white.face=o.black.face=1;r.face=-1;return {...base,x:BACK[0].x,y:BACK[0].y,hero:{x:0,y:0},o,leave:{px:BACK[0].x,py:BACK[0].y,face:-1}}},
   after(r){const o=r.uq?.rope;if(o){hold(o.white);hold(o.black)}},steps:[
   ['act',1.3,()=>{}],
   ['say','hero','hero_scared','Too much peach wine. Who put out the sun?'],
   ['say','white','white','Good evening, honoured guest. Please don’t get up. Oh. You are up.'],
   ['say','hero','hero','Why am I on a rope?'],
   ['act',.5,(k,s)=>{hold(s.o.black,19)}],
   ['say','black','black','Name on the warrant. Time is up. Walk.'],
   ['say','hero','hero_scared','Am I dead?'],
   ['say','white','white','Everybody asks. Not yet, dear guest. You are only asleep.'],
   ['say','white','white','But once the kings stamp your page, you never wake up. This way, please.']]},
  'uw-snap':{title:'It has held emperors',zone:ID,stage(r){const o=r.uq.rope;o.tug=0;o.white.face=o.black.face=1;return {...base,x:r.px,y:r.py,hero:{x:0,y:0},o,r}},steps:[
   ['act',.4,()=>{}],
   ['say','black','black','Stop pulling.'],
   ['say','hero','hero','My ear itches.'],
   ['act',.9,(k,s)=>{s.o.torn=Math.max(.01,k);s.shake=(1-k)*9;if(k>.15){hold(s.o.white,3);hold(s.o.black,15)}}],
   ['say','white','white','That rope has held emperors.'],
   ['say','hero','hero_angry','Did any of them have one of these?']]},
  'uw-warrant':{title:'The warrant',zone:ID,stage(r){return {...base,x:r.px,y:r.py,hero:{x:0,y:0},actors:{paper:paper(-90,-150)}}},steps:[
   ['act',1.9,(k,s)=>{const p=s.actors.paper,q=ease(k);p.a=Math.min(1,k*5);p.x=mix(-90,-24,q)+Math.sin(k*11)*22*(1-k);p.y=mix(-150,2,q);p.turn=Math.sin(k*11)*.7*(1-k)}],
   ['say','hero','hero','“Sun Wukong, of Flower-Fruit Mountain. Time is up.” Signed, the Ten Kings.'],
   ['say','hero','hero_angry','Time is up? I crossed an ocean to learn how to live forever!'],
   ['say','hero','hero','So somebody down here keeps a book, and the book is wrong.'],
   ['say','hero','hero_angry','I want to see that book.']]},
  'uw-horse':{title:'Horse-Face',zone:ID,stage:boss('horse',150,14),steps:[
   ['act',.5,()=>{}],
   ['say','horse','horse','Halt! The living don’t use this road.'],
   ['say','hero','hero','Nobody told me. I was asleep when I came in.'],
   ['say','horse','horse','Where are the two with the hats?'],
   ['say','hero','hero','Lying down.'],
   ['act',.7,(k,s)=>{M.play(s.who,'notice');s.who.at=k*.7;s.shake=k>.5?(1-k)*8:0}],
   ['say','horse','horse','Then I’ll bring you in myself. On the end of this.']]},
  'uw-horsedone':{title:'Horse-Face runs',zone:ID,stage(r){const o=post('horse'),who=led('horse',o.x,o.y,1,7);cast(r,[who]);return {...base,x:o.x,y:o.y,hero:{x:96,y:16},who,leave:{px:o.x+60,py:o.y+16,face:-1}}},steps:[
   ['act',.6,()=>{}],
   ['say','horse','horse','What ARE you?'],
   ['say','hero','hero','Sun Wukong. It’s on the paper.'],
   ['say','horse','horse','Then you can explain it to my brother. He has the bigger fork.'],
   ['act',1.7,(k,s)=>{const m=s.who,o=s;hold(m,null);stroll(m,s.x-ease(k)*520,s.y-10*k);m.alpha=1-span(k,.65,1)}],
   ['say','hero','hero','Fast, for somebody in that much armour.']]},
  'uw-ox':{title:'Ox-Head',zone:ID,stage:boss('ox',62,118),steps:[
   ['act',.5,()=>{}],
   ['say','ox','ox','This gate opens for the dead. Are you dead?'],
   ['say','hero','hero','Not yet. I came to keep it that way.'],
   ['say','ox','ox','I can settle that.'],
   ['act',.7,(k,s)=>{M.play(s.who,'notice');s.who.at=k*.7;s.shake=k>.4?(1-k)*12:0}]]},
  'uw-open':{title:'The gate opens',zone:ID,stage(r){const g=gate(),who=led('ox',g.x-120,g.y+196,1,7);cast(r,[who]);r.uq.open=0;return {...base,x:g.x,y:g.y+190,hero:{x:0,y:0},who,r,leave:{px:g.x,py:g.y+190,face:-1}}},
   after(r){if(r.uq)r.uq.open=1},steps:[
   ['act',.6,()=>{}],
   ['say','ox','ox','Enough. In a thousand years nobody ever got up again.'],
   ['say','hero','hero','Open the gate.'],
   ['act',2.2,(k,s)=>{s.r.uq.open=span(k,.1,.95);s.shake=k>.08&&k<.95?3.5:0}],
   ['say','ox','ox','The Ten Kings sit in the City of Darkness. Don’t tell them it was me.'],
   ['say','hero','hero','I’ll tell them it was open.']]}
 })

 // ---- Coming in, and the pause menu ----
 // n: a step for a test link, which saves nothing. Without it the save says how far he is.
 function begin(r,n){
  const test=n!=null,step=Math.max(0,Math.min(STEP.done,test?+n:db.under?.step||0))
  r.uq={step,test,met:{},pin:null,rope:null,open:1,dry:0,wait:false}
  const solid=r.land.solid,g=gate()
  r.land.solid=(x,y)=>shut(r)&&Math.abs(y+14-g.y)<34&&Math.abs(x-g.x)<260||!!window.OldMonkey?.solid(r,x,y)||solid(x,y)
  place(r,BACK[step].x,BACK[step].y);F.bring([])
  post('summoners').gone=step>0;post('horse').gone=step>1;post('ox').gone=step>2;window.OldMonkey?.begin(r);onward(r)
  if(step===STEP.rope){tie(r);scene(r,'uw-wake',['white','black'],()=>{if(run!==r)return;wake();say(r,'Tap Pull! to fight the rope',4)})}
  else F.sync(r)
 }
 function restart(){const r=run;if(!on(r))return;const n=r.uq.test?0:null;if(!r.uq.test){db.under={step:0};persist()}panel.innerHTML='';U.preview('story'+(n??''))}
 const menuWas=menu
 menu=function(){
  menuWas.apply(this,arguments);const r=run;if(!on(r))return
  const h=panel.querySelector('h2');if(h)h.textContent=U.NAME+' · Paused'
  const q=r.uq.step===0?'Quest 1 · The warrant':r.uq.step<3?'Quest 2 · The Ghost Gate':r.uq.step<STEP.done?'Quest 3 · The old monkey':U.NAME
  for(const e of panel.querySelectorAll('small'))if(/^Ch\. /.test(e.textContent))e.textContent=q
  for(const e of panel.querySelectorAll('p'))if(/^10 stages/.test(e.textContent))e.remove()
  for(const b of panel.querySelectorAll('button'))if(/exitMountainReplay/.test(b.getAttribute('onclick')||''))b.textContent='Leave the Underworld'
  if(r.travel&&(r.uq.step||!r.uq.rope))panel.insertAdjacentHTML('beforeend','<button onclick="UnderworldQuests.restart()">Start again from the rope</button>')
 }
 const kit={STEP,pt,at,site,post,go,scene,card,led,hold,stroll,place,wake,cast,say,near,base,ease,mix,span,F,M,U,K,ID,on}
 return {kit,STEP,begin,restart,tapped,whole,ropes,doors,pull,gate,shut,SPOTS}
})()
window.UnderworldQuests=UnderworldQuests
