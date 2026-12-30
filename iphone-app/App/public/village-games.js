// Five small games in the monkey village, only for fun: no XP, Qi, copper or power. A good score puts a silly trophy
// in front of the big hall, and the notice board keeps the best scores. The village itself is in monkey-village.js.
// The tiles are played on a card; the other four are played on the map, with r.mini holding the game that is running.
const VillageGames=(()=>{
 // GAME TUNING
 const HEARTS=3                                                              // peach dodge and sparring
 const TILE={goal:20,peek:600,swap:430,swaps:2}                              // flips for the trophy, how long a wrong pair shows, the trickster's swap and how many he makes
 const PEACH={time:45,goal:32,golden:5,first:.8,last:.34,fall:[1.2,.72],lie:.9,near:.3,aimed:.16,catch:28,husk:31,coco:41,bad:[.42,.64]}   // seconds between fruit at the start and end, fall time, how long a peach lies there, share that falls near him, share of the bad ones thrown where he is running to, reach, share of bad fruit
 const RACE={rival:294,band:[.98,1.06],boost:1.22,boostTime:1.6,flag:90,slip:.04}   // rival's speed (Wukong runs 300), how far he slows or hurries to keep it close, peach boost, how close to pass a flag, chance to stumble at a flag
 const SPAR={waves:[3,4,5],hits:3,pace:104,warn:.58,together:[1,2,2],reach:54,punch:66,rest:[.6,1.3],stun:.25,brave:.45,from:92,creep:70}   // scouts per round, punches each, walking speed, warning before a blow, how many strike at once, reach, his reach, rest between blows, pause after he is punched, and in the last part of his warning a light punch no longer stops him (a held one does), how far off he starts a blow and how fast he creeps in while he winds up
 const FISH={casts:5,wait:[1.4,4.2],strike:.95,goal:10,fill:.42,leak:.24,zone:.30}
 const FISHES=[{id:'sandal',name:'Old sandal',points:0,odds:16,speed:.2,cm:[24,31],say:'It is still wet. It is not even your size.'},{id:'carp',name:'Orange carp',points:2,odds:42,speed:.45,cm:[18,46],say:'Fat and shiny. The cook will be pleased.'},
  {id:'cat',name:'Whisker catfish',points:3,odds:28,speed:.65,cm:[40,95],say:'It looks like the elder before breakfast.'},{id:'koi',name:'Golden koi',points:6,odds:14,speed:.9,cm:[30,60],say:'Lucky! You bow to it. It does not bow back.'}]
 // art/village-games.webp, packed by tools/pack-village-games.py
 const RECT={statue:[0,0,106,230],trophy:[110,0,146,230],koi:[260,0,209,150],sandal:[473,0,213,150],flag:[690,0,117,150],carp:[0,234,202,130],cat:[206,234,228,130],peach:[438,234,115,110],gold:[557,234,114,110],husk:[675,234,112,110],coco:[791,234,107,110],float:[0,368,59,70]}
 // Where each game starts, from the middle of the square, and who runs it
 const SPOT={peach:{x:530,y:-452,who:'keeper',near:74,label:'Play · Peach dodge'},race:{x:-52,y:795,who:'scout',near:74,label:'Play · Camp race'},spar:{x:424,y:462,who:'scout',near:70,label:'Play · Sparring'},
  fish:{x:1292,y:664,near:74,label:'Play · Fishing'},board:{x:-128,y:192,near:66,label:'Read notice board'},tiles:{x:-476,y:486,near:62,label:'Look at the tiles'}}
 const YARD={x:560,y:492,rx:262,ry:150},GROVE={x:640,y:-420,rx:246,ry:142},FLOAT={x:1296,y:566}
 const GAMES={
  tiles:{name:'Elder’s Painted Tiles',best:n=>n+' flips',low:true,prize:'the painted peach statue',how:'Find the pairs in as few flips as you can.'},
  peach:{name:'Peach dodge',best:n=>n+' peaches',prize:'the golden peach cup',how:'Stand under falling peaches to catch them. Keep away from the red rings: husks and coconuts hurt. Three bumps and it is over.'},
  race:{name:'Camp race',best:n=>n.toFixed(1)+' s',low:true,prize:'the red winner’s flag',how:'Once round the village against the fastest scout. Follow the road and pass every flag. Peaches on the road make you faster.'},
  spar:{name:'Sparring',best:n=>n.toFixed(1)+' s',low:true,prize:'the wooden champion',how:'Three rounds of scouts. Tap to punch. When one shows “!”, dodge or step away. Nobody gets hurt.'},
  fish:{name:'Fishing',best:n=>n+' points',prize:'the famous sandal',how:'Five casts. Tap to cast, tap again when the float goes under, then hold and let go to keep the hook in the green.'}
 }
 const TALES=[
  ['The stone that hatched','On top of this mountain stood a stone that drank sunlight and moonlight for longer than anyone can count. One day it cracked, and out came a stone egg. The wind blew on it, and the egg became a monkey. Yes. You.'],
  ['Two beams of gold','When you first opened your eyes, golden light shot up from them, all the way to the palace of heaven. The Jade Emperor sent two officers to look. “Only a monkey,” they told him. They have been wrong about you ever since.'],
  ['Following the stream','One hot day the troop was bathing, and somebody asked where the water came from. Nobody knew, so we all climbed up along the stream to find out. That is how we came to stand before the great falls.'],
  ['Behind the curtain','Behind that water there is no water. There is an iron bridge, and past it a home of stone: stone beds, stone bowls, stone pots, all waiting, as if someone had just gone out for peaches.'],
  ['The lion at our door','The cave was ours before the Jade Lion lay down in it. We tried asking. We tried shouting. Uncle Longtail tried a stick. So we built this camp, and here we train.'],
  ['The sea’s measuring stick','Far under the eastern sea stands an iron pillar that was once used to measure how deep the waters were. It is said to glow when its owner comes near. What would anyone want with a pillar? Eat your peach.'],
  ['The raft of dry pine','They say a king who wants to learn must leave his throne behind, tie dry pines into a raft and let the wind choose. I would pack a lunch as well.'],
  ['Why the trickster laughs','I painted twelve fine tiles, and in the night two monkeys painted over a pair with their own faces. I never found out who. I only know they laugh every time I look at them.']
 ]
 const db0=()=>db.village||(db.village=clean())
 // Old and damaged saves: anything that is not a sensible number or name is dropped.
 function clean(v){
  const o={best:{},won:[],tales:[],fish:[]},list=(a,ok)=>Array.isArray(a)?[...new Set(a)].filter(ok):[]
  for(const k in GAMES){const n=v?.best?.[k];if(Number.isFinite(n)&&n>=0&&n<1e5)o.best[k]=n}
  o.won=list(v?.won,k=>k in GAMES);o.tales=list(v?.tales,n=>Number.isInteger(n)&&n>=0&&n<TALES.length);o.fish=list(v?.fish,k=>FISHES.some(f=>f.id===k));return o
 }
 const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const V=()=>MonkeyVillage.at,at=k=>({x:V().x+SPOT[k].x,y:V().y+SPOT[k].y})
 const raided=()=>MonkeyVillage.look===3

 // PICTURES
 let cut=null,sheet=null
 function load(){
  if(cut||sheet)return
  sheet=SeaMemory.image();sheet.onload=()=>{cut={};for(const [k,[x,y,w,h]] of Object.entries(RECT)){const s=cut[k]=SeaMemory.canvas();s.width=w;s.height=h;s.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h)}sheet.src='';sheet=null};sheet.src='art/village-games.webp'
 }
 function free(){if(cut)for(const s of Object.values(cut))s.width=0;cut=null}
 function art(g,k,x,y,h,{flip=false,rot=0,mid=false,alpha=1}={}){   // feet, or the middle, at (x, y)
  const s=cut?.[k];if(!s)return;const w=h*s.width/s.height
  g.save();g.globalAlpha*=alpha;g.translate(x,y);if(rot)g.rotate(rot);if(flip)g.scale(-1,1);g.drawImage(s,-w/2,mid?-h/2:-h,w,h);g.restore()
 }
 const pose=k=>{const [x,y,w,h]=RECT[k],s=56/Math.max(w,h);return '<i class=vgPic style="width:'+w*s+'px;height:'+h*s+'px;background-size:'+900*s+'px auto;background-position:'+-x*s+'px '+-y*s+'px"></i>'}

 // THINGS IN THE VILLAGE: the monkeys who run the games, the tiles by the fire and the trophies
 function furnish({M,put},look){
  for(const k of ['peach','race','spar'])if(look!==3)M(SPOT[k].who,SPOT[k].x,SPOT[k].y,k==='race'?-1:1)
  put({mv:true,kind:'mv',x:SPOT.tiles.x,y:SPOT.tiles.y,size:24,low:true,draw:tilesOnMat})
  const s=db0();[['tiles',-150],['peach',-118],['race',118],['spar',148],['fish',180]].forEach(([k,x])=>{if(s.won.includes(k))put({mv:true,kind:'mv',x,y:-120+(Math.abs(x)-118)*.25,size:60,low:true,draw:(g,x,y)=>trophy(g,k,x,y)})})
 }
 function tilesOnMat(g,x,y){
  g.save();g.translate(x,y);g.fillStyle='#0003';g.beginPath();g.ellipse(0,0,31,9,0,0,7);g.fill()
  g.fillStyle='#8d5a34';g.beginPath();g.roundRect(-29,-20,58,21,3);g.fill();g.fillStyle='#b87b48';g.beginPath();g.roundRect(-27.5,-19,55,18,2);g.fill()
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const up=(i*5+j*3)%7===0;g.fillStyle='#123f1c';g.fillRect(-24+i*12.5,-17.4+j*5.7,10.5,4.9);g.fillStyle=up?'#e9d2a2':'#2c6a37';g.fillRect(-23.4+i*12.5,-17.4+j*5.7,9.3,4.1);if(up){g.fillStyle='#e0726b';g.fillRect(-20.4+i*12.5,-16.6+j*5.7,3.2,2.4)}}
  g.restore()
 }
 function trophy(g,k,x,y){
  g.fillStyle='#0003';g.beginPath();g.ellipse(x,y-1,15,5,0,0,7);g.fill()
  if(k==='tiles')art(g,'statue',x,y,58);else if(k==='peach')art(g,'trophy',x,y,46);else if(k==='race')art(g,'flag',x+8,y,56)
  else{   // the champion's post and the sandal stand on a stump
   g.fillStyle='#6d4427';g.beginPath();g.roundRect(x-13,y-17,26,17,4);g.fill();g.fillStyle='#c89b63';g.beginPath();g.ellipse(x,y-17,13,5,0,0,7);g.fill();g.strokeStyle='#8d6238';g.lineWidth=1;g.beginPath();g.ellipse(x,y-17,7,2.6,0,0,7);g.stroke()
   if(k==='fish')art(g,'sandal',x,y-15,25);else Troop.draw(g,'scout',x,y-17,{special:false,time:0})
  }
 }
 const sent=r=>r.mini&&(r.mini.kind==='spar'?YARD:r.mini.kind==='peach'?GROVE:null)
 // The yard and the orchard are cleared while a game runs there.
 function hides(o,r){
  const a=sent(r);if(a)return ((o.x-V().x-a.x)/(a.rx+40))**2+((o.y-V().y-a.y)/(a.ry+45))**2<1
  return r.mini?.kind==='race'&&Math.hypot(o.x-at('race').x,o.y-at('race').y)<4
 }

 // STARTING A GAME
 function spot(r){
  if(!r?.travel||r.travel.full||r.travel.auto||r.mini||r.trial||r.subzone||r.hall||!V()||r.land.wild?.village!==V())return
  for(const k in SPOT){
   if(k==='tiles'&&!MonkeyVillage.elderAway)continue   // the elder himself offers his game
   const p=at(k);if(Math.hypot(r.px-p.x,(r.py-p.y)*1.25)<SPOT[k].near)return k
  }
 }
 const quiet=k=>raided()&&['peach','race','spar'].includes(k)
 function prompt(r){const k=spot(r);return k&&!quiet(k)?SPOT[k].label:''}
 function action(r){
  const k=spot(r);if(!k||quiet(k))return false
  if(k==='board')board();else intro(k);return true
 }
 const shut=()=>{if(run?.arcade)return games();panel.innerHTML='';startFight()}
 function card(kicker,title,html,buttons){
  panel.innerHTML='<div class=vgCard><small>'+kicker+'</small><h2>'+title+'</h2>'+html+'<div class=vgRow></div></div>'
  for(const [label,fn,gold] of buttons){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;if(gold)b.className='gold';panel.querySelector('.vgRow').append(b)}
 }
 function intro(k){
  load();trailPause()
  if(k==='tiles'&&MonkeyVillage.elderAway)return card('MONKEY VILLAGE','Painted tiles','<p>The tiles lie face down by the cold fire, just as he left them. There is nobody here to play with.</p>',[['Leave them',shut,true]])
  const g=GAMES[k],b=db0().best[k],prize=db0().won.includes(k)?'':'<p class=vgSmall>'+goal(k)+' to win '+g.prize+'.</p>'
  card('VILLAGE GAME · JUST FOR FUN',g.name,'<p>'+(k==='tiles'?db0().best.tiles==null?g.how+' One tile, then another. A pair stays up.':g.how+' Mind the two red tricksters: turn one up and hidden tiles swap places while you watch.':g.how)+'</p>'+prize+(b!=null?'<p class=vgSmall>Best: '+g.best(b)+'</p>':''),[['Play',()=>start(k),true],['Not now',shut]])
 }
 const goal=k=>({tiles:'Finish in '+TILE.goal+' flips or fewer',peach:'Catch '+PEACH.goal,race:'Beat the scout',spar:'Clear all three rounds',fish:'Score '+FISH.goal})[k]
 function start(k){
  if(k==='tiles')return tiles()
  const r=run,v=V();panel.innerHTML='';r.travel.path=null;r.travel.auto=false;r.localGoal=null;r.pvAuto=false;r.punch=r.dodge=null
  r.mini={kind:k,t:0,ready:k==='fish'?0:2.4,hearts:HEARTS,score:0,things:[],pops:[],last:null}
  const m=r.mini
  if(k==='peach'){r.px=v.x+GROVE.x;r.py=v.y+GROVE.y+20;m.next=.2}
  if(k==='spar'){r.px=v.x+YARD.x;r.py=v.y+YARD.y+50;m.wave=-1;m.foes=[]}
  if(k==='race'){
   m.path=lap();m.at=0;m.goal=1;m.flags=[];const n=12;for(let i=0;i<=n;i++)m.flags.push(spotOn(m,m.len*i/n));m.peaches=[];for(let i=1;i<n;i+=2)m.peaches.push({...spotOn(m,m.len*(i+.5)/n),up:true})
   const s=m.flags[0];r.px=s.x+4;r.py=s.y+16;m.rival={d:0,x:s.x,y:s.y-14,slow:0,face:-1};r.face=-1
  }
  if(k==='fish'){r.px=v.x+SPOT.fish.x-4;r.py=v.y+SPOT.fish.y-40;r.face=1;r.heading=-Math.PI/2;m.casts=FISH.casts;m.phase='idle';m.said='Tap to cast';m.caught=[]}
  startFight();sync(r)
 }
 function finish(r,win,value,line){
  const m=r.mini,k=m.kind,g=GAMES[k],s=db0(),old=s.best[k],better=value!=null&&(old==null||(g.low?value<old:value>old))
  if(better)s.best[k]=value
  const first=win&&!s.won.includes(k);if(first)s.won.push(k)
  persist();r.mini=null;sync(r);trailPause();if(first)MonkeyVillage.refresh(r)
  const h=k==='peach'?'spar':k   // step back beside the monkey who runs it
  if(k==='race'){const p=at('race');r.px=p.x+42;r.py=p.y+26}
  sound(win?'perfect':'hit')
  card(first?'NEW TROPHY':g.name.toUpperCase(),line[0],'<p>'+line[1]+'</p>'+(value!=null?'<p class=vgSmall>'+(better?'New best: ':'This time: ')+g.best(value)+(better||old==null?'':' · Best: '+g.best(s.best[k]))+'</p>':'')+(first?'<p>'+cap(g.prize)+' now stands in front of the big hall.</p>':''),[['Again',()=>start(k),true],['Done',shut]])
 }
 const cap=t=>t[0].toUpperCase()+t.slice(1)
 function sound(n){try{window.FightSounds?.[n]?.()}catch{}}
 function quit(){const r=run;if(!r?.mini)return;const k=r.mini.kind;r.mini=null;if(k==='race'){const p=at('race');r.px=p.x+42;r.py=p.y+26}sync(r);if(r.arcade){trailPause();games()}else startFight()}
 // The little bar on top, and everything else out of the way
 let bar=null
 function sync(r){
  const m=r?.mini;document.body.classList.toggle('mini',!!m)
  if(!m){if(bar)bar.hidden=true;return}
  if(!bar){bar=document.createElement('div');bar.id='vgBar';bar.innerHTML='<b></b><span></span><button type=button>Stop</button>';bar.lastChild.onclick=quit;$('field').append(bar)}
  bar.hidden=false;say(r)
 }
 function say(r){
  const m=r.mini,hearts='♥'.repeat(Math.max(0,m.hearts))+'♡'.repeat(Math.max(0,HEARTS-m.hearts))
  const [a,b]=m.kind==='peach'?[hearts,m.score+' peaches · '+Math.ceil(Math.max(0,PEACH.time-m.t))+' s']:m.kind==='spar'?[hearts,'Round '+Math.max(1,m.wave+1)+' of 3 · '+m.t.toFixed(1)+' s']:m.kind==='race'?[m.at>=m.rival.d?'1st':'2nd',m.t.toFixed(1)+' s · Flag '+(m.goal-1)+' of '+(m.flags.length-1)]:[m.score+' points','Casts left: '+m.casts]
  if(bar.a!==a)bar.children[0].textContent=bar.a=a;if(bar.b!==b)bar.children[1].textContent=bar.b=b
 }

 // ON THE MAP: called from explore() in app.js
 const steer=(r,x,y)=>r.mini.kind==='fish'||r.mini.ready>0&&r.mini.kind!=='peach'?[0,0]:[x,y]
 const speed=r=>r.mini?.boost>0?RACE.boost:1
 function pop(r,text,x,y,col='#ffe684'){r.mini.pops.push({text,x,y,col,t:.9})}
 function fence(r,a){const v=V(),x=(r.px-v.x-a.x)/a.rx,y=(r.py-v.y-a.y)/a.ry,d=Math.hypot(x,y);if(d>1){r.px=v.x+a.x+x/d*a.rx;r.py=v.y+a.y+y/d*a.ry}}
 function tick(r,dt){
  const m=r.mini;load()
  m.pops=m.pops.filter(p=>(p.t-=dt)>0);if(m.boost>0)m.boost-=dt;if(m.ouch>0)m.ouch-=dt
  if(m.ready>0){m.ready-=dt;if(m.ready<=0)m.go=.7}else{if(m.go>0)m.go-=dt;m.t+=dt;({peach,race,spar,fish})[m.kind](r,m,dt)}
  if(r.mini===m)say(r)
 }
 function bump(r,m,why){
  if(m.ouch>0||r.dodge)return false
  m.hearts--;m.ouch=1.1;pop(r,why,r.px,r.py-44,'#ff9d86');try{window.FightSounds?.yelp?.(r)}catch{};return true
 }

 // PEACH DODGE
 function peach(r,m,dt){
  fence(r,GROVE);const k=Math.min(1,m.t/PEACH.time),v=V()
  if(m.wasX!=null&&dt>0){m.vx=(r.px-m.wasX)/dt;m.vy=(r.py-m.wasY)/dt}m.wasX=r.px;m.wasY=r.py
  if((m.next-=dt)<=0&&m.t<PEACH.time-1){
   m.next=PEACH.first+(PEACH.last-PEACH.first)*k
   const a=Math.random()*6.283,q=Math.sqrt(Math.random())*.92,close=Math.random()<PEACH.near   // some land near him, so standing still is no good
   let x=close?r.px+rnd(-60,60):v.x+GROVE.x+Math.cos(a)*q*GROVE.rx,y=close?r.py+rnd(-45,45):v.y+GROVE.y+Math.sin(a)*q*GROVE.ry
   const ex=(x-v.x-GROVE.x)/GROVE.rx,ey=(y-v.y-GROVE.y)/GROVE.ry,d=Math.hypot(ex,ey);if(d>.95){x=v.x+GROVE.x+ex/d*.95*GROVE.rx;y=v.y+GROVE.y+ey/d*.95*GROVE.ry}
   const kind=Math.random()<PEACH.bad[0]+(PEACH.bad[1]-PEACH.bad[0])*k?Math.random()<.35?'coco':'husk':Math.random()<.09?'gold':'peach'
   const bad=kind==='coco'||kind==='husk',all=PEACH.fall[0]+(PEACH.fall[1]-PEACH.fall[0])*k
   if(bad&&Math.random()<PEACH.aimed){const run=Math.min(all,.6);x=clamp(r.px+(m.vx||0)*run,v.x+GROVE.x-GROVE.rx*.9,v.x+GROVE.x+GROVE.rx*.9);y=clamp(r.py+(m.vy||0)*run,v.y+GROVE.y-GROVE.ry*.9,v.y+GROVE.y+GROVE.ry*.9)}
   m.things.push({x,y,kind,bad,t:0,all,down:0,spin:rnd(-2,2)})
  }
  for(const o of m.things){
   if(o.t<o.all){o.t+=dt;if(o.t<o.all)continue
    if(o.bad){o.down=.35;if(Math.hypot(r.px-o.x,(r.py-o.y)*1.3)<PEACH[o.kind])bump(r,m,o.kind==='coco'?'BONK!':'OUCH!')}else o.down=PEACH.lie
   }else o.down-=dt
   if(!o.bad&&o.down>0&&Math.hypot(r.px-o.x,(r.py-o.y)*1.3)<PEACH.catch){o.down=0;const n=o.kind==='gold'?PEACH.golden:1;m.score+=n;pop(r,'+'+n,o.x,o.y-34,n>1?'#ffe15a':'#ffd2b0');sound('hit')}
  }
  m.things=m.things.filter(o=>o.t<o.all||o.down>0)
  if(m.hearts<=0||m.t>=PEACH.time&&!m.things.length||m.t>PEACH.time+2){
   const n=m.score,win=n>=PEACH.goal;finish(r,win,n,m.hearts<=0?['Bonked!','Three bumps. The orchard keeper is laughing so hard that he has to sit down.']:win?['What a catch!','The keeper counts the peaches twice and eats one to be sure.']:['Not bad','A fair basket. The best pickers bring back '+PEACH.goal+'.'])
  }
 }

 // CAMP RACE: once round the village road
 function lap(){
  const all=[];const L=MonkeyVillage.LOOP;for(const part of [...L.slice(4),...L.slice(0,4)])for(const p of MonkeyVillage.curve(part)){const q=all.at(-1);if(!q||Math.hypot(p.x-q.x,p.y-q.y)>2)all.push({...p})}
  let d=0;all.forEach((p,i)=>{if(i)d+=Math.hypot(p.x-all[i-1].x,p.y-all[i-1].y);p.d=d});return all
 }
 function spotOn(m,d){
  const P=m.path;m.len??=P.at(-1).d;if(!Number.isFinite(d))d=0;d=clamp(d,0,P.at(-1).d);let i=P.findIndex(p=>p.d>=d);if(i<1)i=1
  const a=P[i-1],b=P[i],k=(d-a.d)/(b.d-a.d||1);return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,a:Math.atan2(b.y-a.y,b.x-a.x),d}
 }
 function race(r,m,dt){
  // How far round he is: the nearest point of the road, but never past the next flag he has to pass
  const f=m.flags[m.goal];let best=1e9,d=m.at
  for(const p of m.path){if(p.d<m.flags[m.goal-1].d-60||p.d>f.d+40)continue;const q=Math.hypot(p.x-r.px,p.y-r.py);if(q<best){best=q;d=p.d}}
  m.at=clamp(d,m.flags[m.goal-1].d,f.d)
  if(Math.hypot(r.px-f.x,r.py-f.y)<RACE.flag){m.goal++;if(m.goal<m.flags.length){pop(r,'Flag '+(m.goal-1),r.px,r.py-46);sound('hit')}}
  for(const p of m.peaches)if(p.up&&Math.hypot(p.x-r.px,p.y-r.py)<34){p.up=false;m.boost=RACE.boostTime;pop(r,'Faster!',r.px,r.py-46,'#ffd2b0');sound('hit')}
  const o=m.rival,gap=m.at-o.d
  // The scout keeps it close: a touch quicker when far behind, a touch slower when far ahead
  if(o.slow>0)o.slow-=dt
  const seg=Math.floor(o.d/(m.len/12));if(seg!==o.seg){if(o.seg!=null&&Math.random()<RACE.slip)o.slow=.9;o.seg=seg}
  o.d=Math.min(m.len,o.d+dt*(o.slow>0?90:RACE.rival*clamp(1+gap/6000,...RACE.band)))
  const s=spotOn(m,o.d);o.x=s.x-Math.sin(s.a)*12;o.y=s.y-Math.cos(s.a)*-12;if(Math.abs(Math.cos(s.a))>.15)o.face=Math.cos(s.a)<0?-1:1
  if(m.goal>=m.flags.length||o.d>=m.len&&m.t>o.home+25){
   const win=o.d<m.len,done=m.goal>=m.flags.length
   finish(r,win&&done,done?Math.round(m.t*10)/10:null,win&&done?['You win!','The scout says his foot was asleep. Both feet, in fact.']:['The scout wins','He does a little dance at the arch. It goes on for a while.'])
  }else if(o.d>=m.len&&o.home==null){o.home=m.t;pop(r,'The scout is home!',r.px,r.py-60,'#ff9d86')}
 }

 // SPARRING
 function spar(r,m,dt){
  fence(r,YARD);const v=V()
  if(!m.foes.some(f=>!f.out)){
   if(m.wave>=2&&!m.foes.length){finish(r,true,Math.round(m.t*10)/10,['Yard champion!',m.hearts===HEARTS?'Not one touch. The scouts ask for your autograph, then ask what an autograph is.':'The scouts lie in a heap, giggling. Somebody asks to go again.']);return}
   if(!m.foes.length){m.wave++;const n=SPAR.waves[m.wave];for(let i=0;i<n;i++){const a=-Math.PI*(.15+.7*(n>1?i/(n-1):.5));m.foes.push({who:i%2?'brown':'scout',x:v.x+YARD.x+Math.cos(a)*YARD.rx*.9,y:v.y+YARD.y+Math.sin(a)*YARD.ry*.8,hp:SPAR.hits,wait:rnd(.6,1.4)+i*.5,plan:0,kx:0,ky:0,walk:0,face:1,seed:i})}pop(r,'Round '+(m.wave+1),r.px,r.py-60)}
  }
  // His punch reaches everyone close by, on the side he faces. A held punch reaches all round.
  const p=r.punch
  if(p&&p!==m.last&&(!p.heavy||p.hit)){m.last=p;let any=false
   for(const f of m.foes){if(f.out)continue;const dx=f.x-r.px,dy=f.y-r.py,d=Math.hypot(dx,dy);if(d>(p.heavy?96:SPAR.punch))continue
    const turn=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-p.a),Math.cos(Math.atan2(dy,dx)-p.a)));if(!p.heavy&&d>30&&turn>1.35)continue
    any=true;f.hp-=p.heavy?SPAR.hits:1;const firm=f.plan>0&&f.plan<=SPAR.brave&&!p.heavy,push=firm?40:p.heavy?330:190;f.kx=dx/(d||1)*push;f.ky=dy/(d||1)*push;if(!firm){f.plan=0;f.wait=Math.max(f.wait,SPAR.stun)}f.flash=.2
    if(f.hp<=0){f.out=1.5;pop(r,pick(['Oof!','I yield!','Good one!','Again!']),f.x,f.y-48,'#d9ffb0')}}
   if(any)sound('hit')
  }
  const awake=m.foes.filter(f=>!f.out),busy=awake.filter(f=>f.plan>0).length
  for(const f of m.foes){
   f.x+=f.kx*dt;f.y+=f.ky*dt;f.kx*=Math.pow(.004,dt);f.ky*=Math.pow(.004,dt);if(f.flash>0)f.flash-=dt
   if(f.out){f.out-=dt;if(f.out<=0)f.gone=true;continue}
   const dx=r.px-f.x,dy=r.py-f.y,d=Math.hypot(dx,dy)||1;f.face=dx<0?-1:1
   if(f.plan>0){f.plan-=dt;if(d>30){f.x+=dx/d*SPAR.creep*dt;f.y+=dy/d*SPAR.creep*dt;f.walk+=dt*8}if(f.plan<=0){f.lunge=.18;f.wait=rnd(...SPAR.rest);if(d<SPAR.reach+14)bump(r,m,'Tagged!')}continue}
   if(f.lunge>0)f.lunge-=dt
   f.wait-=dt
   const want=f.wait>0?92:SPAR.reach-12
   if(d>want){f.x+=dx/d*SPAR.pace*dt;f.y+=dy/d*SPAR.pace*dt;f.walk+=dt*11}else{f.walk=0;if(f.wait>0&&d<60){f.x-=dx/d*50*dt;f.y-=dy/d*50*dt;f.walk+=dt*8}}
   if(f.wait<=0&&d<SPAR.from&&busy<SPAR.together[m.wave]&&!awake.some(o=>o!==f&&o.plan>SPAR.warn-.2))f.plan=SPAR.warn
   for(const o of awake)if(o!==f){const a=f.x-o.x,b=f.y-o.y,q=Math.hypot(a,b)||1;if(q<38){f.x+=a/q*40*dt;f.y+=b/q*40*dt}}
   const a=YARD,x=(f.x-v.x-a.x)/a.rx,y=(f.y-v.y-a.y)/a.ry,q=Math.hypot(x,y);if(q>1){f.x=v.x+a.x+x/q*a.rx;f.y=v.y+a.y+y/q*a.ry}
  }
  m.foes=m.foes.filter(f=>!f.gone)
  if(m.hearts<=0)finish(r,false,null,['Out!','Three taps on the head. The scouts help you up and pretend it was close.'])
 }

 // FISHING. Fingers go straight to the rod, so nothing else reacts to them.
 let held=false
 const fishing=()=>active&&run?.mini?.kind==='fish'
 function press(e){if(!fishing()||e.type==='keydown'&&(e.key!==' '||e.repeat))return;e.preventDefault();e.stopImmediatePropagation();held=true;if(e.pointerId!=null)try{canvas.setPointerCapture(e.pointerId)}catch{};rod(run,run.mini)}
 function letGo(e){if(e.type==='keyup'&&e.key!==' ')return;held=false}
 function hook(){canvas.addEventListener('pointerdown',press,true);addEventListener('keydown',press,true);for(const n of ['pointerup','pointercancel','keyup','blur'])addEventListener(n,letGo,true)}
 function rod(r,m){
  if(m.phase==='idle'){m.casts--;m.phase='wait';m.left=rnd(...FISH.wait);m.nibble=rnd(.5,1.3);m.cast=0;m.said='Wait for it…';sound('hit')}
  else if(m.phase==='wait'){if(m.cast<.5)return;m.phase='miss';m.left=1;m.said=pick(['Too soon!','You scared it.','That was a leaf.'])}
  else if(m.phase==='bite'){
   const all=FISHES.reduce((a,f)=>a+f.odds,0);let n=Math.random()*all;m.fish=FISHES.find(f=>(n-=f.odds)<0)||FISHES[1]
   m.phase='reel';m.bar=.3;m.at=.3;m.v=0;m.zone=.35;m.aim=.5;m.turn=0;m.said='Hold to pull, let go to ease off'
  }else if(m.phase==='show'&&m.left<1.5)m.left=0
 }
 function fish(r,m,dt){
  if(m.cast<1)m.cast=Math.min(1,m.cast+dt*2.4)
  if(m.phase==='wait'){if((m.nibble-=dt)<0)m.nibble=rnd(.7,1.9);if((m.left-=dt)<=0){m.phase='bite';m.left=FISH.strike;m.said='NOW! Tap!';sound('perfect')}}
  else if(m.phase==='bite'){if((m.left-=dt)<=0){m.phase='miss';m.left=1;m.said='It got away.'}}
  else if(m.phase==='reel'){
   const f=m.fish;m.v+=(held?2.6:-2.3)*dt;m.v*=Math.pow(.12,dt);m.at+=m.v*dt;if(m.at<0||m.at>1){m.at=clamp(m.at,0,1);m.v*=-.2}
   if((m.turn-=dt)<=0){m.turn=rnd(.5,1.5);m.aim=rnd(.08,.92)}m.zone+=clamp(m.aim-m.zone,-f.speed*dt,f.speed*dt)
   m.bar+=(Math.abs(m.at-m.zone)<FISH.zone/2?FISH.fill:-FISH.leak)*dt
   if(m.bar>=1){const cm=Math.round(rnd(...f.cm));m.phase='show';m.left=2.6;m.score+=f.points;m.caught.push(f.id);m.cm=cm;m.said=f.name+', '+cm+' cm'+(f.points?' · +'+f.points:'');const s=db0();if(!s.fish.includes(f.id))s.fish.push(f.id);sound('perfect')}
   else if(m.bar<=0){m.phase='miss';m.left=1.1;m.said='Snap! It got away.'}
  }else if(m.phase==='show'||m.phase==='miss'){
   if((m.left-=dt)<=0){m.phase='idle';m.said='Tap to cast';m.fish=null
    if(m.casts<=0){const win=m.score>=FISH.goal,shoes=m.caught.filter(f=>f==='sandal').length;finish(r,win,m.score,win?['Supper is saved!','You carry the catch home over your shoulder, like a king.']:shoes>1?['A fine pair','Two sandals. At last someone in this village has shoes.']:['The one that got away','It was this big. Nobody believes you.'])}
   }
  }
 }

 // DRAWING, in the same order as the scenery: once behind Wukong, once in front of him
 const text=(g,t,x,y,size,col)=>{g.save();g.font='800 '+size+'px system-ui';g.textAlign='center';g.lineJoin='round';g.strokeStyle='#2b1509';g.lineWidth=size*.2;g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y);g.restore()}
 function draw(g,r,cy,front){
  const m=r.mini;if(!m)return;const ox=200-r.px,oy=cy-r.py,v=V(),t=r.fxTime||0
  if(m.kind==='peach'){
   for(const o of m.things){
    const x=o.x+ox,y=o.y+oy,k=Math.min(1,o.t/o.all),z=290*(1-k*k)
    if(!front){   // where it will land
     g.save();g.globalAlpha=.25+.55*k;g.fillStyle='#1c140e66';g.beginPath();g.ellipse(x,y,6+13*k,3+6*k,0,0,7);g.fill()
     if(o.t<o.all){g.lineWidth=2.4;g.strokeStyle=o.bad?'#e8371f':'#fff0b8';if(!o.bad)g.setLineDash([5,5]);const R=(o.bad?PEACH[o.kind]:PEACH.catch)*(1.5-.5*k);g.beginPath();g.ellipse(x,y,R,R*.62,0,0,7);g.stroke();if(o.bad){g.globalAlpha*=.3;g.fillStyle='#e8371f';g.fill()}}g.restore()
    }
    if((z>30||o.y>r.py)===front)art(g,o.kind,x,y-z+(o.kind==='coco'?6:3),o.kind==='gold'?34:o.kind==='peach'?28:32,{rot:o.t<o.all?Math.sin(o.t*o.spin*2)*.4:0,alpha:o.t<o.all?1:Math.min(1,o.down*4)})
   }
  }
  if(m.kind==='race'){
   for(let i=1;i<m.flags.length;i++){const f=m.flags[i],side=i===m.flags.length-1?0:36,x=f.x-Math.sin(f.a)*-side+ox,y=f.y+Math.cos(f.a)*-side+oy
    if((y>cy)!==front||x<-90-gameHUD.wing||x>490+gameHUD.wing||y<-20||y>gameHUD.height+90)continue
    if(i===m.goal){g.save();g.strokeStyle='#fff0b8';g.lineWidth=3;g.globalAlpha=.55+.35*Math.sin(t*6);g.beginPath();g.ellipse(f.x+ox,f.y+oy,46,24,0,0,7);g.stroke();g.restore()}
    art(g,'flag',x+12,y-(i===m.goal?Math.abs(Math.sin(t*5))*5:0),62,{alpha:i<m.goal?.4:1})}
   for(const p of m.peaches)if(p.up&&(p.y>r.py)===front)art(g,'peach',p.x+ox,p.y+oy-4-Math.abs(Math.sin(t*4+p.x))*7,26)
   const o=m.rival;if((o.y>r.py)===front)Troop.draw(g,'scout',o.x+ox,o.y+oy,{face:o.face,walk:m.ready>0||o.d>=m.len||o.slow>0?0:1+t*17,special:o.slow>0,time:t})
   if(front&&m.ready<=0&&m.flags[m.goal]){const f=m.flags[m.goal],a=Math.atan2(f.y-r.py,f.x-r.px);if(Math.hypot(f.x-r.px,f.y-r.py)>170){g.save();g.translate(200+Math.cos(a)*62,cy-10+Math.sin(a)*62);g.rotate(a);g.fillStyle='#fff0b8';g.strokeStyle='#4a2a12';g.lineWidth=2;g.beginPath();g.moveTo(11,0);g.lineTo(-6,-8);g.lineTo(-2,0);g.lineTo(-6,8);g.closePath();g.stroke();g.fill();g.restore()}}
  }
  if(m.kind==='spar')for(const f of m.foes.slice().sort((a,b)=>a.y-b.y)){
   if((f.y>r.py)!==front)continue
   const x=f.x+ox+(f.lunge>0?f.face*13:f.plan>0?-f.face*5:0),y=f.y+oy
   if(f.plan>0&&!f.out){const k=1-f.plan/SPAR.warn;g.save();g.globalAlpha=.28+.4*k;g.fillStyle='#e8371f';g.beginPath();g.ellipse(x,y,SPAR.reach*(.4+.6*k),SPAR.reach*.6*(.4+.6*k),0,0,7);g.fill();g.restore()}
   g.save();if(f.out)g.globalAlpha=Math.min(1,f.out*1.6);Troop.draw(g,f.who,x,y,{face:f.face,walk:f.out?0:f.walk,special:!!f.out,time:t+f.seed});g.restore()
   if(f.out){g.fillStyle='#ffe15a';for(let i=0;i<3;i++){g.beginPath();g.arc(x+Math.cos(t*5+i*2.1)*14,y-46+Math.sin(t*5+i*2.1)*4,2.4,0,7);g.fill()}}
   else if(f.plan>0)text(g,'!',x,y-52,24,'#ff5136')
   else for(let i=0;i<SPAR.hits;i++){g.fillStyle=i<f.hp?'#ffcf5a':'#0006';g.beginPath();g.arc(x-8+i*8,y-56,2.8,0,7);g.fill()}
   if(f.flash>0){g.save();g.globalAlpha=f.flash*4;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();for(let i=0;i<6;i++){const a=i*1.05+.3;g.moveTo(x+Math.cos(a)*12,y-24+Math.sin(a)*12);g.lineTo(x+Math.cos(a)*24,y-24+Math.sin(a)*24)}g.stroke();g.restore()}
  }
  if(m.kind==='fish'&&front)fishView(g,r,m,ox,oy,cy,t)
  if(front){
   for(const p of m.pops)text(g,p.text,p.x+ox,p.y+oy-(1-p.t/.9)*22,16,p.col)
   if(m.ready>0)text(g,m.ready>1.9?'Ready?':String(Math.ceil(m.ready/.65)),200,cy-96,42,'#ffe684');else if(m.go>0)text(g,'GO!',200,cy-96,46,'#b8ff9e')
  }
 }
 function fishView(g,r,m,ox,oy,cy,t){
  const hx=200+16,hy=cy-34,fx=V().x+FLOAT.x+ox,fy=V().y+FLOAT.y+oy,out=m.phase!=='idle'&&m.phase!=='show',k=out?m.cast??1:0
  const tip={x:hx+22,y:hy-34};g.save();g.lineCap='round';g.strokeStyle='#5b3716';g.lineWidth=3.4;g.beginPath();g.moveTo(hx-6,hy+16);g.quadraticCurveTo(hx+12,hy-8,tip.x-(m.phase==='reel'?6:0),tip.y+(m.phase==='reel'?9:0));g.stroke();g.strokeStyle='#c99a58';g.lineWidth=1.5;g.stroke()
  if(out){
   const dip=m.phase==='bite'?11:m.phase==='reel'?6+Math.sin(t*14)*3:m.phase==='wait'&&m.nibble<.22&&m.cast>=1?4:Math.sin(t*2.4)*1.4,x=tip.x+(fx-tip.x)*k+(m.phase==='reel'?Math.sin(t*3)*13:0),y=tip.y+(fy-tip.y)*k-Math.sin(k*Math.PI)*38
   g.strokeStyle='#fffbe8cc';g.lineWidth=1.1;g.beginPath();g.moveTo(tip.x,tip.y);g.quadraticCurveTo((tip.x+x)/2,(tip.y+y)/2+(m.phase==='reel'?0:12),x,y-6);g.stroke()
   if(k>=1){g.strokeStyle='#ffffffaa';g.lineWidth=1.4;for(const q of [(t*.8)%1,(t*.8+.5)%1]){g.globalAlpha=(1-q)*(m.phase==='bite'||m.phase==='reel'?1:.5);g.beginPath();g.ellipse(x,y,5+q*(m.phase==='bite'?26:15),(5+q*(m.phase==='bite'?26:15))*.45,0,0,7);g.stroke()}g.globalAlpha=1
    g.save();g.beginPath();g.rect(x-20,y-30,40,31);g.clip();art(g,'float',x,y+5+dip,19);g.restore()}else art(g,'float',x,y+6,17)
  }
  g.restore()
  if(m.phase==='show'&&m.fish)art(g,m.fish.id,200,cy-82-Math.sin(Math.min(1,(2.6-m.left)*3)*Math.PI)*16,m.fish.id==='koi'?74:62,{mid:true,rot:Math.sin(t*9)*.05})
  if(m.phase==='reel'){   // the pull bar
   const w=232,x=200-w/2,y=cy+70;g.save();g.fillStyle='#1a120be8';g.beginPath();g.roundRect(x-9,y-11,w+18,50,13);g.fill();g.strokeStyle='#c69a52';g.lineWidth=1.5;g.stroke()
   g.fillStyle='#3a2a1c';g.beginPath();g.roundRect(x,y,w,16,8);g.fill();g.save();g.clip();const z=w*FISH.zone,ok=Math.abs(m.at-m.zone)<FISH.zone/2;g.fillStyle=ok?'#6fd267':'#4b8f4a';g.fillRect(x+m.zone*w-z/2,y,z,16);g.restore()
   g.fillStyle='#fff3cd';g.strokeStyle='#4a2a12';g.lineWidth=2;g.beginPath();g.roundRect(x+m.at*w-4,y-4,8,24,4);g.fill();g.stroke()
   g.fillStyle='#0007';g.beginPath();g.roundRect(x,y+23,w,7,4);g.fill();g.fillStyle='#ffcf5a';g.beginPath();g.roundRect(x,y+23,Math.max(7,w*clamp(m.bar,0,1)),7,4);g.fill();g.restore()
  }
  text(g,m.said,200,cy+(m.phase==='reel'?132:78),m.phase==='bite'?26:17,m.phase==='bite'?'#ff8f6e':'#fff0c4')
 }

 // PAINTED TILES, on a card. The first game has six pairs; after that two tricksters take the place of one pair.
 const KINDS=['peach','bamboo','crane','cloud','bell','lotus'],PLACE=[...KINDS,'trick','back']
 const back=k=>{const i=PLACE.indexOf(k);return 'background-position:'+(i%4*100/3).toFixed(2)+'% '+(i>3?100:0)+'%'}
 function tiles(){
  const tricks=db0().best.tiles!=null,kinds=[...KINDS].sort(()=>Math.random()-.5).slice(0,tricks?5:6)
  const deck=[...kinds,...kinds,...(tricks?['trick','trick']:[])];for(let i=11;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
  const g={cells:deck.map((k,i)=>({k,i,up:false,done:false})),turns:0,first:null,lock:false,left:kinds.length};tiles.game=g
  card('ELDER GIBBON · BY THE FIRE','Painted Tiles','<p id=vgSay>'+(tricks?'“The two red faces are not mine. Do not trust them.”':'“Six pairs. Turn two at a time.”')+'</p><div id=vgBoard></div><p class=vgSmall id=vgTurns>Flips: 0</p>',[['Stop playing',shut]])
  const box=$('vgBoard')
  for(const o of g.cells){
   const b=o.el=document.createElement('button');b.type='button';b.className='vgTile';b.setAttribute('aria-label','Hidden tile');b.innerHTML='<i style="'+back('back')+'"></i>';put(o);b.onclick=()=>turn(g,o);box.append(b)
  }
 }
 const put=o=>{o.el.style.left=o.i%4*25+'%';o.el.style.top=Math.floor(o.i/4)*100/3+'%'}
 const talk=t=>{const e=$('vgSay');if(e)e.textContent=t}
 function show(o,up){
  o.up=up;o.el.classList.add('thin');setTimeout(()=>{o.el.firstChild.style.cssText=back(up?o.k:'back');o.el.classList.remove('thin');o.el.setAttribute('aria-label',up?o.k:'Hidden tile')},110)
 }
 function turn(g,o){
  if(g.lock||o.up||tiles.game!==g||!o.el.isConnected)return
  g.turns++;$('vgTurns').textContent='Flips: '+g.turns;show(o,true);sound('hit')
  if(o.k==='trick'){
   o.done=true;g.lock=true
   if(g.cells.filter(q=>!q.up).length<2){g.lock=false;return check(g)}
   talk('“Ha! Watch your tiles!”')
   let last=null   // sits out the next swap, which could otherwise undo this one
   const swap=n=>{
    const [a,b]=g.cells.filter(q=>!q.up&&q!==last).sort(()=>Math.random()-.5);last=a;for(const q of [a,b])q.el.classList.add('jump');[a.i,b.i]=[b.i,a.i];put(a);put(b)
    setTimeout(()=>{for(const q of [a,b])q.el.classList.remove('jump');if(n>1&&g.cells.filter(q=>!q.up).length>2)return swap(n-1);g.lock=false;check(g)},TILE.swap)
   }
   setTimeout(()=>swap(TILE.swaps),420);return
  }
  if(!g.first){g.first=o;return}
  const a=g.first;g.first=null
  if(a.k===o.k){a.done=o.done=true;g.left--;setTimeout(()=>{for(const q of [a,o])q.el.classList.add('pair')},130);talk(pick(['“Good eyes.”','“Hm! You remembered.”','“A pair.”','“My best work, that one.”']));return check(g)}
  g.lock=true;setTimeout(()=>{show(a,false);show(o,false);g.lock=false},TILE.peek)
 }
 function check(g){
  if(g.left||tiles.game!==g||g.over)return;g.over=true
  setTimeout(()=>{
   if(tiles.game!==g||!$('vgBoard'))return
   const s=db0(),old=s.best.tiles,n=g.turns,better=old==null||n<old,first=n<=TILE.goal&&!s.won.includes('tiles'),tale=TALES.findIndex((_,i)=>!s.tales.includes(i))
   if(better)s.best.tiles=n;if(first)s.won.push('tiles');if(tale>=0)s.tales.push(tale);persist();if(first)MonkeyVillage.refresh(run);sound('perfect')
   const i=tale>=0?tale:Math.random()*TALES.length|0
   card('“A TALE FOR THE WINNER”',TALES[i][0],'<p>“'+TALES[i][1]+'”</p><p class=vgSmall>'+(better?'New best: ':'This time: ')+n+' flips'+(better?'':' · Best: '+s.best.tiles)+' · Tales heard: '+s.tales.length+' of '+TALES.length+'</p>'+(first?'<p>'+cap(GAMES.tiles.prize)+' now stands in front of the big hall.</p>':''),[['Again',tiles,true],['Done',shut]])
  },700)
 }

 // THE NOTICE BOARD
 function board(){
  load();trailPause();const s=db0()
  const rows=Object.entries(GAMES).map(([k,g])=>'<li><b>'+(s.won.includes(k)?'🏆 ':'')+g.name+'</b><span>'+(s.best[k]!=null?g.best(s.best[k]):'—')+'</span>'+(s.won.includes(k)?'':'<small>'+goal(k)+' to win '+g.prize+'</small>')+'</li>').join('')
  const pond=s.fish.length?'<div class=vgPond>'+FISHES.map(f=>s.fish.includes(f.id)?pose(f.id):'<i class="vgPic no">?</i>').join('')+'</div>':''
  card('MONKEY VILLAGE','Notice board','<ul class=vgList>'+rows+'</ul>'+pond+(raided()?'<p class=vgSmall>Someone has scratched below: “Wukong, bring them home.”</p>':'<p class=vgSmall>Games are for fun. Strength comes from your habits.</p>'),[...(s.tales.length?[['Elder’s tales ('+s.tales.length+')',()=>tales(0)]]:[]),['Close',shut,true]])
 }
 function tales(n){
  const list=[...db0().tales].sort((a,b)=>a-b),i=list[n]
  card('ELDER’S TALES · '+(n+1)+' OF '+list.length,TALES[i][0],'<p>“'+TALES[i][1]+'”</p>',[...(list.length>1?[['Next ›',()=>tales((n+1)%list.length)]]:[]),['Back',board,true]])
 }
 // DIRECT LINKS: #minigames lists all five, #minigames-peach (tiles, race, spar, fish) opens one. They run in a quest
 // replay, so the player's own quest is saved first and not touched. Trophies and best scores do count.
 function games(){
  load();const s=db0()
  card('MONKEY VILLAGE','Mini games','<p>Just for fun. Pick one.</p>',[...Object.entries(GAMES).map(([k,g])=>[(s.won.includes(k)?'🏆 ':'')+g.name,()=>intro(k)]),['Walk round the village',()=>{run.arcade=false;shut()}]])
 }
 function link(){
  const m=location.hash.match(/^#minigames(?:-([a-z]+))?$/);if(!m)return
  if(run&&!freeMode&&(run.travel||run.hall))saveQuest(run)
  active=false;run=null;if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route();startMountainReplay()
  const r=run;r.wave=4;r.arcade=true;r.px=V().x+20;r.py=V().y+230;for(const n of r.land.nodes.slice(0,4))n.pack=[]
  sync(r);trailPause();paint();if(GAMES[m[1]])intro(m[1]);else games()
 }
 addEventListener('hashchange',()=>setTimeout(link));addEventListener('load',()=>setTimeout(link))
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',hook);else hook()
 return {furnish,hides,prompt,action,steer,speed,tick,draw,sync,intro,start,clean,free,load,board,games,GAMES,TALES,get tiles(){return tiles.game}}
})()
window.VillageGames=VillageGames
