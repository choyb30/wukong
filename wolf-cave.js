// The ice cave (bonus quest after Havoc, Map 1): the track from Havoc's broken back fence, the cave mouth in the cliff,
// the frozen lake inside, the quest itself, the way back to the mountain later, and the Frost Wolf King who walks with
// Wukong once he is beaten. His fight is in wolf-fight.js, his pictures are cut by tools/cut-wolf-cave.py.
// Story, Hayden's: Havoc held him on a chain. With Havoc dead he bows to no one, until Wukong beats him and spares him.
// Save: ids 190 (Havoc is down, the quest is open), 191 (the wolf is beaten), 192 (he has been to the village), and db.wolf.
const WolfCave=(()=>{
 // ===== CAVE TUNING (game units) =====
 const MOUTH={x:24700,wide:380,foot:.93}                     // where the cave opens in the cliff, how wide its picture is
 const TRACK=[[172,-335],[205,-470],[420,-760],[1300,-1030],[2300,-1330],[3150,-1800],[3900,-2130],[4500,-2330]]   // measured from where Havoc stands
 const HOLE=[-1.24,-.94]                                     // the gap he tore in Havoc's back fence (angles)
 const SHRINE=[150,150]                                       // the shrine, from the mouth
 const DEN={scale:1.106,lake:[409,524],rx:372,ry:318,arena:350,north:1500}   // size of the cave picture, middle of the lake in it, room to walk, the fight's ring
 const WAKE=250                                              // how close Wukong gets before the wolf speaks
 // ===== THE WOLF WHO WALKS WITH YOU =====
 // Trust counts days with every vow kept since he was beaten. It never goes down.
 const TRUST=[0,3,10]                                        // full days needed for each step
 const STEPS=['Resents you','Puts up with you','Loyal']
 const FOLLOW=[185,105,58]                                   // how far behind he walks
 const SCRAP=40                                               // seconds together before the two come to blows, once, while he resents or puts up with him
 const HELP={howl:3.5,freeze:2,leap:[3,5.5],bite:1.6}        // a fight's howl: after this many seconds, for this long; loyal: seconds between leaps, his bite in Wukong's hits
 const TALL=92                                               // his height on the map (Wukong is about 55)
 const ALONG=[1]                                             // the later maps he follows to (1 is the Dragon Palace; its sea floor is sea-wolf.js)
 const PUPS=[[-345,250,8,1],[-306,268,10,-1],[-392,262,11,1]]   // in the village, from the middle of the square: x, y, picture, facing
 // ====================================
 const mouthArt=SeaMemory.image(),den=SeaMemory.image()
 const load=()=>{if(!mouthArt.src)mouthArt.src='art/wolf-mouth.webp'}
 // Everything the inside needs. True once it can be shown.
 const prepare=()=>{if(!den.src)den.src='art/wolf-den.webp';return WolfFight.prepare()&&den.complete&&den.naturalWidth>0}
 let N=null,M=null,D=null,track=[],fade=0,last=null
 const ledge=()=>MountainLedge.list.find(l=>l.LEDGE.name==='den')
 // A soft curve through the points.
 function smooth(P){
  const out=[]
  for(let i=0;i<P.length-1;i++){
   const a=P[i-1]||P[i],b=P[i],e=P[i+1],d=P[i+2]||e
   for(let k=0;k<10;k++){const t=k/10,q=p=>.5*(2*b[p]+(e[p]-a[p])*t+(2*a[p]-5*b[p]+4*e[p]-d[p])*t*t+(3*b[p]-a[p]-3*e[p]+d[p])*t*t*t);out.push({x:q(0),y:q(1)})}
  }
  const e=P.at(-1);out.push({x:e[0],y:e[1]});return out
 }
 function roads(w,nodes){
  N=nodes[9];prints=null;M={x:MOUTH.x,y:ledge().lip(MOUTH.x)+MountainLedge.HEIGHT+18};D={x:M.x,y:M.y-DEN.north}
  track=smooth([...TRACK.map(([x,y])=>[N.x+x,N.y+y]),[M.x-95,M.y+165],[M.x-14,M.y+75],[M.x,M.y-6]])
  const path=new Path2D();track.forEach((p,i)=>path[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to:'wolf-den',pts:track,path})
  w.clearings.push({x:M.x,y:M.y+100,r:200})
 }
 // Trees and rocks keep clear of the mouth and of the torn fence.
 function clear(X,Y,out){
  if(!M)return
  for(let i=out.length-1;i>=0;i--){const o=out[i];if(Math.abs(o.x-M.x)<225+(o.size||0)*.4&&o.y>M.y-230&&o.y<M.y+110+(o.size||0)*.5)out.splice(i,1)}
 }
 // ---- State ----
 const here=r=>!!(M&&r?.land?.id===0&&r.land.wild&&r.land.route&&!r.ravine&&!r.subzone&&!r.hall&&!r.fighter)
 const quest=r=>here(r)&&r.collected.includes(190)
 const beaten=r=>quest(r)&&r.collected.includes(191)
 // He also comes along to the Dragon Palace and the old sea map. Further maps: add their numbers here.
 const friend=r=>beaten(r)||!!db.wolf?.won&&ALONG.includes(r?.land?.id)&&!r.subzone&&!r.hall&&!r.ravine||r?.subzone==='palace'&&!r.room&&!!db.wolf?.won
 const home=()=>!!mountainReplay?.home
 const hole=(u,v)=>{const a=Math.atan2(v,u);return a>HOLE[0]&&a<HOLE[1]&&!!run&&quest(run)}
 function solid(x,y){
  if(!M||Math.abs(x-M.x)>MOUTH.wide/2+20||y<M.y-120||y>M.y+20)return false
  if(y>M.y+4)return false
  return Math.abs(x-M.x)>32&&Math.abs(x-M.x)<MOUTH.wide/2-14&&y>M.y-62||y<M.y-30
 }
 // Inside: the lake, and the tunnel that leads down to the way out.
 const pic=(x,y)=>({x:(x-D.x)/DEN.scale+DEN.lake[0],y:(y-D.y)/DEN.scale+DEN.lake[1]}),world=(x,y)=>({x:D.x+(x-DEN.lake[0])*DEN.scale,y:D.y+(y-DEN.lake[1])*DEN.scale})
 function denSolid(x,y){
  if(((x-D.x)/DEN.rx)**2+((y-D.y)/DEN.ry)**2<1)return false
  const p=pic(x,y);if(p.y<770||p.y>1100)return true
  const k=Math.max(0,(p.y-810)/282);return Math.abs(p.x-(417+k*18))>42+k*92
 }
 function enter(r){
  if(!prepare())return
  r.outside={px:r.px,py:M.y+34,solid:r.land.solid};r.den=true;r.land.solid=denSolid;r.travel.auto=false;r.travel.path=null
  const p=world(436,1010);Object.assign(r,{px:p.x,py:p.y,x:p.x,y:p.y,face:1,cam:null,lastStepX:null,lastStepY:null});r.stepPrints=[];fade=1
  if(pal){pal.x=p.x;pal.y=p.y+60;pal.path=[]}
 }
 function leave(r){
  if(!r.den)return
  r.land.solid=r.outside.solid;r.den=false;Object.assign(r,{px:M.x,py:r.outside.py,x:M.x,y:r.outside.py,cam:null,lastStepX:null,lastStepY:null,wolf:null});r.stepPrints=[];fade=1;r.travel&&(r.travel.path=null)
  if(r.backTo){r.px=r.x=r.backTo.px;r.py=r.y=r.backTo.py;r.backTo=null;pal=null}   // a rematch started in the village ends there
  r.again=false;if(pal){pal.x=M.x;pal.y=M.y+10;pal.path=[]}
 }
 // ---- Walking inside ----
 function walkDen(r,dt,x,y){
  const a=r.travel;r.time+=dt;r.fxTime+=dt;fade=Math.max(0,fade-dt*2.2);ArenaMist.tick(r,dt)
  for(const k of ['cool','dodgeWait'])if(r[k]>0)r[k]=Math.max(0,r[k]-dt)
  if(r.swing>0)r.swing=Math.max(0,r.swing-dt/(r.swingDuration||.32))
  for(const k of ['dodgeTrail','slashFX','callout'])if(r[k]&&(r[k].t-=dt)<=0)r[k]=null
  if(r.punch&&(r.punch.t+=dt)>(r.punch.heavy?HEAVY_TIME:.21))r.punch=null
  r.charging=0
  if(r.dodge){
   const v=DODGE_DISTANCE*(r.dodge.tired?TIRED_DISTANCE:1)/DODGE_TIME*Math.min(dt,DODGE_TIME-r.dodge.t),nx=r.px+r.dodge.dx*v,ny=r.py+r.dodge.dy*v
   if(!denSolid(nx,ny)){r.px=nx;r.py=ny}
   r.dodge.t+=dt;if(r.dodge.t>=DODGE_TIME)r.dodge=null;x=y=0;r.walk=0
  }
  if(drag||keys.size){a.auto=false;a.path=null}
  if(a.auto)[x,y]=routeAim(r)
  const d=Math.hypot(x,y)
  if(!r.dodge&&d>(drag?6:0)){
   const speed=mapSpeed(r,d,!!drag)*.8,base=Math.atan2(y,x);slideStep(r,base,Math.min(a.auto?d:Infinity,dt*speed),a.auto?AUTO_TURNS:WALK_TURNS)
   if(Math.abs(x)>.1)r.face=Math.sign(x);r.heading=base;r.walk+=dt*13*(.4+.6*speed/210)
  }else r.walk=0
  follow(r,dt)
  if(pic(r.px,r.py).y>1062){leave(r);saveQuest(r);return}
  const label=GuidingWind.LABEL;if($('attack').textContent!==label)$('attack').textContent=label
  if(!beaten(r)||r.again){const w=waiting(r);w.heading=r.px<w.x?-1:1;if(Math.hypot(r.px-w.x,r.py-w.y)<WAKE)meet(r)}
 }
 const waiting=r=>r.wolf||(r.wolf=WolfFight.foe(D.x+8,D.y-150))
 // ---- The fight ----
 function meet(r){
  if(!WolfFight.prepare())return
  const go=()=>{active=true;start(r)}
  if(r.again||r.met||navigator.webdriver&&!/[?&]scenes\b/.test(location.search)||(db.scenes||[]).includes('wolf')){start(r);return}
  r.met=true;if(!StoryScenes.play('wolf',go,true))start(r)
 }
 function start(r){
  const f=waiting(r);r.wolf=null
  const p={den:true,name:'Frost Wolf King',foes:[f],pillars:WolfFight.pillars(D),bodies:[],arenaX:D.x,arenaY:D.y,arenaR:DEN.arena,wide:true}
  engageRoam(r,p);f.hits=WolfFight.HITS;const least=Math.ceil(stats.atk*(r.power||1)*strikePower()*WolfFight.HITS);if(f.max<least)f.hp=f.max=least   // quest replays have no difficulty table
  gameHUD.banner?.(p.name,r.again?'A friendly fight. He says.':'King of the ice cave')
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const p=r.roam?.pack
  if(!p?.den)return doneWas.apply(this,arguments)
  r.combat=null;ArenaMist.leave(r);r.wave--;r.roam=null
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,chill:0,hurt:0,hazards:[],drum:0,haze:0,foes:[],fallen:null,cam:null,px:r.x,py:r.y})
  r.buff.fill(0)
  if(!won){
   const q=world(425,880);Object.assign(r,{px:q.x,py:q.y,x:q.x,y:q.y,met:true});r.wolf=null
   if(r.hp<=0)r.hp=Math.ceil(stats.hp*.3)
   r.message='The Frost Wolf King is still standing';r.notice=r.time+3.5;saveQuest(r);deck();return
  }
  r.hp=stats.hp
  if(r.again){leave(r);r.message='He shakes the snow off. “Again, some day.”';r.notice=r.time+4;saveQuest(r);deck();return}
  for(const id of [191])if(!r.collected.includes(id))r.collected.push(id)
  if(!db.wolf?.won){db.wolf={won:true,from:key(0),trust:0,step:1};persist()}
  const f=p.foes[0];r.spared={x:f.x,y:f.y,face:r.x<f.x?-1:1};saveQuest(r);deck()
  const on=()=>{join(r,f);r.spared=null;afterCard(r)}
  if(!StoryScenes.play('bow',on,true))on()
 }
 function afterCard(r){
  active=false;keys.clear();drag=null;deck();paint()
  panel.innerHTML='<small>THE ICE CAVE · COMPLETE</small><h2>He walks with you now</h2><p>The Frost Wolf King follows you now, here and down to the Dragon Palace. He doesn’t like you yet. Every day you keep all your vows, he trusts you a little more, and a missed day never takes it back.</p><button class="gold" onclick="WolfCave.stay()">Walk the mountain with him</button>'+(home()||!palaceDone()?'':'<button onclick="WolfCave.moveOn()">Go on to the next map</button>')
 }
 function stay(){panel.innerHTML='';startFight();if(run){run.message='Take the wolf home to the monkey village';run.notice=run.time+4}}
 function moveOn(){const r=run;if(!r)return;panel.innerHTML='';if(r.den)leave(r);r.goOn=true;r.wave=stages;finish(true);if(underStory()&&palaceDone())playStory()}
 // ---- After Havoc: the offer. Beating Havoc is saved first, so closing the game here loses nothing. ----
 const finishWas=finish
 finish=function(win){
  const r=run
  if(!win||!r||r.goOn||mountainReplay||freeMode||!here(r)||db.wins!==0||r.wave!==stages)return finishWas.apply(this,arguments)
  r.wave=stages-1;if(!r.collected.includes(190))r.collected.push(190)
  r.land.nodes[9].pack=[];r.combat=null
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],foes:[],fallen:null,cam:null,hp:stats.hp});r.buff.fill(0)
  saveQuest(r);active=false;drag=null;keys.clear();deck();paint()
  panel.innerHTML='<small>A NEW TRAIL · BONUS QUEST</small><h2>The broken chain</h2><p>“My king, look at the back fence. Something tore its way out while you fought. Havoc kept a wolf on that chain, a king from the ice caves. Now nobody holds him.”</p><button class="gold" onclick="WolfCave.accept()">Follow the tracks</button><button onclick="PalaceQuests.begin()">Go to the Dragon Palace first</button><p>The wolf can wait. You can come back for him later.</p>'
 }
 // A shrine by the mouth, so a lost fight doesn't mean the whole track again.
 function shrine(r){const l=r.land.campShrines||(r.land.campShrines=[]);if(!l.some(s=>s.den))l.push({x:M.x+SHRINE[0],y:M.y+SHRINE[1],name:'the Ice Cave Shrine',den:true})}
 function accept(){panel.innerHTML='';startFight();if(run){run.message='Go out through the torn fence behind the throne';run.notice=run.time+4}}
 // ---- Back to the mountain, for saves that are already past it. Nothing of the story save changes, only the wolf's. ----
 function goBack(again=false){
  if(run||mountainReplay)return
  mountainReplay={freeMode,practice,practiceGift,camps:false,home:true,own:!freeMode};practice=0;practiceGift=null;freeMode=true
  refreshStats();startFight(true)
  const r=run;r.wave=9;r.collected=[...new Set([...Array(10).keys(),10,11,12,20,30,31,32,45,...Array.from({length:10},(_,i)=>100+i),...Array.from({length:21},(_,i)=>110+i),83,84,85,86,87,88,89,90,180,181,182,190,...(db.wolf?.won?[191,192]:[])])]
  for(const n of r.land.nodes)n.pack=[]
  window.MonkeyVillage?.refresh?.(r)
  const s=db.wolf?.won?{x:r.land.wild.village.x-60,y:r.land.wild.village.y+300}:{x:N.x+20,y:N.y+110};Object.assign(r,{px:s.x,py:s.y,x:s.x,y:s.y,hp:stats.hp})
  r.message=db.wolf?.won?'Back on Flower-Fruit Mountain':'Havoc’s camp is empty, but something tore through the back fence';r.notice=r.time+4;deck()
 }
 const menuWas=menu
 menu=function(){
  menuWas.apply(this,arguments)
  if(!run&&!mountainReplay&&db.wins>0&&!panel.querySelector('.giftCard')&&panel.querySelector('.gold'))panel.insertAdjacentHTML('beforeend','<button onclick="WolfCave.goBack()">Return to the mountain</button><p>'+(db.wolf?.won?'Walk Flower-Fruit Mountain with the wolf':'One quest is left there: the ice cave')+'</p>')
  if(run&&run.land.id&&friend(run))trustLine()
  if(!run||!quest(run)||!run.travel&&!run.den)return
  if(home())for(const b of panel.querySelectorAll('button'))if(/exitMountainReplay/.test(b.getAttribute('onclick')||''))b.textContent='Leave the mountain'
  if(home()){const h=panel.querySelector('h2');if(h)h.textContent='Flower-Fruit Mountain · Paused'
   for(const q of panel.querySelectorAll('p,small'))if(/Story saves XP|LEVEL|Rescue the troop|Quest replay/i.test(q.textContent)&&!q.querySelector('button'))q.textContent=/XP/.test(q.textContent)?'Your story save stays as it is. Only the wolf’s trust is kept.':''}
  else if(run.travel&&palaceDone())panel.insertAdjacentHTML('beforeend','<button onclick="WolfCave.moveOn()">Go on to the next map</button>')
  if(db.wolf?.won)trustLine()
 }
 function trustLine(){const t=TRUST[step()];panel.insertAdjacentHTML('beforeend','<p>Frost Wolf King · '+STEPS[step()-1]+(t?' · '+Math.min(db.wolf.trust,t)+' of '+t+' full days to the next step':'')+'</p>')}
 // ---- Where to go ----
 const missionWas=mission
 mission=function(r){
  if(!quest(r)||!r.travel)return missionWas.apply(this,arguments)
  const q=(point,label,detail,route=null)=>({type:'den',title:'The Frost Wolf King',via:[],point,label,detail,route})
  if(!beaten(r))return r.den?q(spot.wolf||(spot.wolf={x:D.x+8,y:D.y-120}),'Face the Frost Wolf King','He is on the ice, at the far end of the cave.'):
   q(spot.mouth||(spot.mouth={x:M.x,y:M.y-14}),'Track the wolf','He tore through the fence behind Havoc’s throne. Follow the track north-east to the cliff.',track)
  const v=r.land.wild.village;spot.home??={x:v.x+PUPS[0][0]+40,y:v.y+PUPS[0][1]+40}
  return has(192)?q(spot.home,'Walk the mountain','The wolf follows you. His pups are in the monkey village, by the well.'):q(spot.home,'Take the wolf home','Go down to the monkey village. There is room for him and his pups.')
 }
 const spot={}
 const elsewhere=r=>!!window.PalaceQuests?.first(r)          // the Dragon Palace comes first (palace-quests.js)
 const aimWas=routeAim
 routeAim=function(r){
  if(quest(r)&&!r.den&&!beaten(r)&&!elsewhere(r)){
   const u=r.px-N.x,v=r.py-N.y,to=(x,y)=>[N.x+x-r.px,N.y+y-r.py]
   if(Math.hypot(u,v)<375&&!(u>110&&v<-215)){if(v<-150&&u<100)return to(150,-150);return Math.hypot(u-146,v+205)<30?to(172,-335):to(146,-205)}
   if(Math.hypot(u,v)<375)return to(180,-420)
   // On his trail: look a little way ahead along it.
   let near=0,best=1e9;track.forEach((p,i)=>{const d=Math.hypot(p.x-r.px,p.y-r.py);if(d<best){best=d;near=i}})
   if(best<420){let i=near,left=best>90?0:80;while(i<track.length-1&&left>0){left-=Math.hypot(track[i+1].x-track[i].x,track[i+1].y-track[i].y);i++}return [track[i].x-r.px,track[i].y-r.py]}
  }
  // Going home: out of Havoc's ring the way they came, then round the outside of his camp.
  if(quest(r)&&!r.den&&(beaten(r)||elsewhere(r))&&!r.mini){
   const u=r.px-N.x,v=r.py-N.y,d=Math.hypot(u,v),to=(x,y)=>[N.x+x-r.px,N.y+y-r.py]
   if(d<430&&u>-330){if(d>375||u>110&&v<-215)return to(260,-520);if(v<-150&&u<100)return to(150,-150);return Math.hypot(u-146,v+205)<30?to(172,-335):to(146,-205)}
   // West along the strip between his south fence and the high cliff.
   if(u>-1900&&u<=600&&v>240&&v<620&&!SnowCamp.inside(r.px,r.py))return u>170?to(150,430):u>-430?to(-460,480):to(-2000,540)
   if(u>-1900&&u<560&&v>-620&&v<(u>300?250:392)&&!SnowCamp.inside(r.px,r.py))return u<-1830?to(-2000,560):v<-400&&u<430||v<-560?to(520,Math.min(-420,v)):u>400?to(560,520):to(u<-800?-2000:560,v)
  }
  if(r.den){const q=mission(r).point;if(!beaten(r))return [q.x-r.px,q.y-r.py];const p=world(436,1090);return r.py<D.y+DEN.ry-60&&Math.abs(r.px-world(420,0).x)>30?[world(420,0).x-r.px,D.y+DEN.ry-55-r.py]:[p.x-r.px,p.y-r.py]}
  const go=aimWas.apply(this,arguments)
  // The high cliff south of his camp has no stairs: walk round its end.
  const round=quest(r)&&MountainLedge.list.find(l=>l.LEDGE.name==='summit')?.around(r.px,r.py,r.px+go[0],r.py+go[1])
  return round?[round.x-r.px,round.y-r.py]:go
 }
 // The camp's own way in would lead back to Havoc's ring.
 const exploreWas=explore
 explore=function(r,dt){
  if(!here(r)){const out=exploreWas.apply(this,arguments);if(run===r&&r.travel&&friend(r))follow(r,dt);return out}
  if(quest(r)&&!r.den){
   shrine(r)
   for(const f of r.land.nodes[9].pack)f.gone=true;r.land.nodes[9].pack=[]
   if(Math.hypot(r.px-M.x,r.py-M.y)<1500){load();prepare()}
   fade=Math.max(0,fade-dt*2.2)
  }
  if(!r.den&&Math.abs(r.px-M.x)<36&&Math.abs(r.py-M.y)<26&&r.py<M.y-6){
   if(quest(r)){enter(r);if(r.den)return}
   else if(!(r.notice>r.time)){r.message='The way in is choked with ice. Something growls behind it.';r.notice=r.time+3}
  }
  const out=exploreWas.apply(this,arguments)
  if(run===r&&r.travel&&quest(r)&&!r.den){follow(r,dt);atHome(r)}
  return out
 }
 // The story is saved at the mouth, never inside the cave.
 const saveWas=saveQuest
 saveQuest=function(r){
  if(!r.den)return saveWas.apply(this,arguments)
  const at=[r.px,r.py];r.px=M.x;r.py=r.outside.py;try{return saveWas.apply(this,arguments)}finally{[r.px,r.py]=at}
 }
 const openWas=openLand
 openLand=function(r){r.den=false;pal=null;fade=0;return openWas.apply(this,arguments)}
 // Dying in the cave: the closest shrine, back outside.
 const riseWas=riseAtShrine
 riseAtShrine=function(r){if(r.den){if(r.roam)roamDone(r,false);leave(r)}return riseWas.apply(this,arguments)}
 // ---- The wolf who walks with you ----
 let pal=null,counted='',together=0   // together: seconds they have walked, for the scrap
 const step=()=>db.wolf?.step||1
 function count(r){
  const w=db.wolf;if(!w?.won)return
  const mark=key(0)+Object.keys(db.days).length+(db.days[key(0)]?.done?.length||0);if(mark===counted)return;counted=mark
  const n=Object.keys(db.days).filter(k=>k>=w.from&&fullDay(db.days[k])).length
  if(n>w.trust){w.trust=n;persist()}
  const s=TRUST.filter(t=>w.trust>=t).length
  if(s>w.step){w.step=s;persist();r.message=s===2?'The wolf walks closer today. He says it is the wind.':'The old collar falls off. The wolf walks at your side.';r.notice=r.time+6}
 }
 function join(r,f){pal={x:f.x,y:f.y,face:-1,path:[],walk:0,still:9,idle:0};count(r)}
 function follow(r,dt){
  if(!friend(r)||r.wolf||r.mini)return
  if(r.land.wild&&step()<3)together+=dt
  if(pal?.away)Object.assign(pal,{away:false,x:r.px+pal.away,y:r.py+4,path:[]})   // the scrap is over
  count(r);if(!pal&&r.land.id&&!r.notice){r.message='The wolf came along. He says he was going this way anyway.';r.notice=r.time+5}
  pal??={x:r.px-(r.face||1)*130,y:r.py+10,face:r.face||1,path:[],walk:0,still:0,idle:0}
  if(pal.busy)Object.assign(pal,{busy:false,leap:null,up:0,howl:0,wave:null,path:[]})   // a fight just ended
  const gap=FOLLOW[step()-1],P=pal.path,tail=P.at(-1)
  if(!tail||Math.hypot(tail.x-r.px,tail.y-r.py)>14)P.push({x:r.px,y:r.py});if(P.length>70)P.shift()
  const d=Math.hypot(r.px-pal.x,r.py-pal.y);pal.sheet=step()===3?'wolfFree':'wolfKing'
  if(d>900){pal.x=r.px-(r.face||1)*300;pal.y=r.py+20;pal.path=[];return}
  if(d<gap||!P.length){pal.still+=dt;pal.moving=0;if(pal.still>1&&d>20)pal.face=r.px<pal.x?-1:1;if(step()<3&&pal.still>5&&!pal.grr&&Math.random()<dt*.06)pal.grr=2.2}
  else{
   pal.still=0;while(P.length>1&&Math.hypot(P[0].x-pal.x,P[0].y-pal.y)<20)P.shift()
   const t=P[0],m=Math.hypot(t.x-pal.x,t.y-pal.y)||1,v=Math.min(560,Math.max(95,(d-gap)*2.6+90)),s=Math.min(m,v*dt);pal.x+=(t.x-pal.x)/m*s;pal.y+=(t.y-pal.y)/m*s
   if(Math.abs(t.x-pal.x)>3)pal.face=t.x<pal.x?-1:1;pal.a=Math.atan2(t.y-pal.y,t.x-pal.x);pal.moving=v;pal.walk+=dt*v/24
  }
  if(pal.grr>0)pal.grr=Math.max(0,pal.grr-dt)
 }
 function palFrame(){
  const free=pal.sheet==='wolfFree',f=Math.floor(pal.walk)%4
  if(pal.howl>0)return free?[2,2]:[6,2+Math.floor(pal.howl*9)%2]
  if(pal.leap)return free?[1,2]:[2,2]
  if(pal.moving)return pal.moving>200?[1,f]:free||Math.abs(Math.sin(pal.a))<.8?[0,f]:[Math.sin(pal.a)>0?9:10,f]
  return pal.still<1.2?free?[2,0]:[0,0]:pal.still<16?free?[2,1]:[11,2]:free?[2,3]:[8,3]
 }
 // x, y: the same middle point as everyone else.
 function wolfPic(g,x,y,sheet,[row,frame],face,tall=TALL,alpha=1){
  const s=MobAnim.load(sheet);if(!s.ready)return
  const k=tall/229;g.save();g.globalAlpha*=alpha;g.fillStyle='#2131452e';g.beginPath();g.ellipse(x,y+21,tall*.4,tall*.075,0,0,7);g.fill()
  g.translate(x,y+22);g.scale(face*k,k);g.drawImage(s.tile,frame*s.frameW,row*s.frameH,s.frameW,s.frameH,-s.ax,-s.ay,s.frameW,s.frameH);g.restore()
 }
 function drawPal(g,ox,oy){
  if(!pal||pal.away)return
  wolfPic(g,pal.x+ox,pal.y+oy-(pal.up||0),pal.sheet||'wolfKing',palFrame(),pal.face)
  if(pal.grr>0){g.save();g.globalAlpha=Math.min(1,pal.grr);g.font='italic 700 12px Georgia,serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#1b2c3acc';g.fillStyle='#e6f6ff';g.strokeText('grrr',pal.x+ox+pal.face*34,pal.y+oy-52);g.fillText('grrr',pal.x+ox+pal.face*34,pal.y+oy-52);g.restore()}
 }
 // In other fights on this mountain he stays at the edge, and helps once he has decided to.
 function help(r,dt){
  if(!pal||!friend(r)||r.roam?.pack?.den||r.travel)return
  const o=getCampArena(r);if(!o)return
  if(pal.fight!==r.foes&&!pal.busy){pal.fight=r.foes;pal.busy=true;pal.t=0;pal.howled=false;pal.next=HELP.leap[0]}
  pal.t+=dt;pal.moving=0;pal.howl=Math.max(0,(pal.howl||0)-dt)
  if(pal.leap){
   const l=pal.leap;l.t+=dt;const q=Math.min(1,l.t/.42);pal.x=l.x+(l.f.x-l.x)*q;pal.y=l.y+(l.f.y-l.y)*q;pal.up=Math.sin(q*Math.PI)*40;pal.face=l.f.x<l.x?-1:1
   if(q>=1){pal.leap=null;pal.up=0;if(l.f.hp>0){magicHit(l.f,stats.atk*r.power*strikePower()*HELP.bite);l.f.stunned=Math.max(l.f.stunned||0,.5)}pal.t0=.35}
   return
  }
  if(pal.t0>0){pal.t0-=dt;return}
  const side=pal.x<o.x?-1:1,to={x:o.x+side*o.r*.8,y:o.y+20},m=Math.hypot(to.x-pal.x,to.y-pal.y)
  if(m>10&&!(pal.howl>0)){const v=Math.min(m,240*dt);pal.x+=(to.x-pal.x)/m*v;pal.y+=(to.y-pal.y)/m*v;pal.moving=240;pal.a=Math.atan2(to.y-pal.y,to.x-pal.x);pal.walk+=dt*10;pal.face=to.x<pal.x?-1:1;pal.still=0}else{pal.still=.5;pal.face=r.x<pal.x?-1:1}
  const live=r.foes.filter(f=>f.hp>0&&!f.returning)
  if(step()>1&&!pal.howled&&pal.t>HELP.howl&&live.length){pal.howled=true;pal.howl=1.3;pal.wave={x:pal.x,y:pal.y,d:10};sound();for(const f of live)f.stunned=Math.max(f.stunned||0,HELP.freeze);r.message='The wolf howls · They freeze';r.notice=(r.time||0)+2}
  if(step()>2&&!(pal.howl>0)&&(pal.next-=dt)<0&&live.length){pal.next=HELP.leap[0]+Math.random()*(HELP.leap[1]-HELP.leap[0]);pal.leap={x:pal.x,y:pal.y,t:0,f:live.reduce((a,b)=>dist(a,pal)<dist(b,pal)?a:b)}}
  if(pal.wave&&(pal.wave.d+=460*dt)>640)pal.wave=null
 }
 // The village: his pups by the well, and a friendly fight whenever you like.
 function atHome(r){
  const v=r.land.wild.village,x=r.px-v.x-PUPS[0][0],y=r.py-v.y-PUPS[0][1];if(!beaten(r))return
  if(!has(192)&&Math.hypot(x,y)<230){r.collected.push(192);r.message='The pups found the warm spot by the well. The wolf pretends not to look.';r.notice=r.time+6;saveQuest(r)}
  if(Math.hypot(x,y)<85&&!r.travel.auto&&!r.nearNpc&&!r.action){const t='Rematch · Frost Wolf King';if($('attack').textContent!==t)$('attack').textContent=t;r.wolfAsk=r.time}
 }
 const actWas=missionAction
 missionAction=function(r){
  if(r.den){return true}
  if(beaten(r)&&r.wolfAsk!=null&&r.time-r.wolfAsk<.2){const from={px:r.px,py:r.py};r.again=true;r.met=true;enter(r);if(r.den){r.backTo=from;const p=world(409,585);r.px=r.x=p.x;r.py=r.y=p.y;pal=null;r.wolf=null;waiting(r)}else r.again=false;return true}
  return actWas.apply(this,arguments)
 }
 // ---- Drawing on the map ----
 function draw(g,r,cy,h,front){
  const ox=200-r.px,oy=cy-r.py
  if(pal&&r.land.id&&friend(r)&&r.travel&&front!==undefined&&(pal.y>r.py)===front)drawPal(g,ox,oy)
  if(!M||!here(r)||!r.land.wild)return
  if(Math.hypot(r.px-M.x,r.py-M.y)<1300){
   load()
   if(mouthArt.naturalWidth&&(front===undefined||(M.y-8>r.py+14)===front)){
    const w=MOUTH.wide,k=w/mouthArt.naturalWidth,x=M.x+ox-4,y=M.y+oy
    g.drawImage(mouthArt,x-w/2,y-mouthArt.naturalHeight*k*MOUTH.foot,w,mouthArt.naturalHeight*k)
    if(!quest(r)&&WolfFight.props.naturalWidth){WolfFight.prop(g,5,x-16,y+2,.42);WolfFight.prop(g,5,x+24,y+3,.4,true);WolfFight.prop(g,6,x+5,y+7,.38)}else if(!quest(r))WolfFight.prepare()
   }
  }
  if(!quest(r))return
  if(!beaten(r)&&front!==true)chain(g,r,ox,oy)
  if(pal&&beaten(r)&&(front===undefined?false:(pal.y>r.py)===front))drawPal(g,ox,oy)
  const v=r.land.wild.village
  if(beaten(r)&&has(192)&&Math.hypot(r.px-v.x,r.py-v.y)<900){
   WolfFight.prepare()
   for(const [x,y,i,face] of PUPS){const py=v.y+y;if(front!==undefined&&(py>r.py+22)!==front)continue;g.fillStyle='#22301c30';g.beginPath();g.ellipse(v.x+x+ox,py+oy-1,13,4,0,0,7);g.fill();WolfFight.prop(g,i,v.x+x+ox,py+oy-(i===10?Math.abs(Math.sin((r.time||0)*3))*3:0),.185,face<0)}
  }
 }
 // Paw prints lead from the torn fence to the cave.
 let prints=null
 function chain(g,r,ox,oy){
  if(!prints){
   prints=[];let left=0,k=0
   for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i],len=Math.hypot(b.x-a.x,b.y-a.y),t=Math.atan2(b.y-a.y,b.x-a.x);if(!len)continue
    for(;left<len;left+=k%2?17:29,k++){const s=k%2?1:-1;prints.push([a.x+(b.x-a.x)*left/len-Math.sin(t)*s*8,a.y+(b.y-a.y)*left/len+Math.cos(t)*s*6,t])}
    left-=len
   }
  }
  g.fillStyle='#58789270'
  for(const [u,v,t] of prints){
   const x=u+ox,y=v+oy;if(x<-60-gameHUD.wing||x>460+gameHUD.wing||y<-20||y>900||v<M.y+16)continue
   g.save();g.translate(x,y);g.rotate(t);g.beginPath();g.ellipse(0,0,4.8,3.9,0,0,7);g.fill();for(const [a,b] of [[6,-4],[8.1,-1.4],[8.1,1.6],[6,4.2]]){g.beginPath();g.ellipse(a,b,1.8,1.4,0,0,7);g.fill()}g.restore()
  }
 }
 // ---- Drawing the cave ----
 const GLOW=[[240,48],[118,150],[112,222],[55,272],[712,112],[764,236],[781,305],[98,815],[708,815],[102,1000],[700,1000]]
 function view(r){
  const g=c,h=gameHUD.height,mid=gameHUD.center(),low=D.y+(1092-DEN.lake[1])*DEN.scale-r.py,cy=r.travel?Math.max(mid,Math.min(h-235,h-90-low)):mid,z=r.cam?Math.max(.3,r.cam.zoom):1,t=r.fxTime||0,ox=200-r.px,oy=cy-r.py
  g.fillStyle='#0b1826';g.fillRect(-2600,-2600,5600,6400)
  const s=DEN.scale,x=D.x-DEN.lake[0]*s+ox,y=D.y-DEN.lake[1]*s+oy,w=814*s,H=1092*s
  if(den.naturalWidth){
   g.drawImage(den,x,y,w,H)
   // The rock goes on into the dark on every side.
   for(const [a,b,u,v,p] of [[x-1,y,x+70,y,[x-1,y-1,72,H+2]],[x+w+1,y,x+w-70,y,[x+w-71,y-1,72,H+2]],[x,y-1,x,y+60,[x-1,y-1,w+2,62]],[x,y+H+1,x,y+H-70,[x-1,y+H-71,w+2,72]]]){const l=g.createLinearGradient(a,b,u,v);l.addColorStop(0,'#0b1826');l.addColorStop(1,'#0b182600');g.fillStyle=l;g.fillRect(...p)}
   g.save();g.globalCompositeOperation='lighter'
   for(const [i,[u,v]] of GLOW.entries()){const R=62+8*Math.sin(t*1.3+i*2),q=x+u*s,m=y+v*s,l=g.createRadialGradient(q,m,2,q,m,R);l.addColorStop(0,'#3aa8e84a');l.addColorStop(1,'#1f6fb400');g.globalAlpha=.6+.3*Math.sin(t*1.7+i);g.fillStyle=l;g.fillRect(q-R,m-R,R*2,R*2)}
   g.restore()
   // Snow drifts down through the hole in the roof.
   g.fillStyle='#f2fbff';for(let i=0;i<26;i++){const k=(i*.137+t*.06*(1+i%3*.3))%1,q=x+(545+Math.sin(i*4+t*.7)*(22+k*36)-k*60)*s,m=y+(20+k*300)*s;g.globalAlpha=.75*Math.sin(k*Math.PI);g.beginPath();g.arc(q,m,1+i%3*.5,0,7);g.fill()}
   g.globalAlpha=1
  }
  if(!r.travel)return
  const list=[],P=WolfFight.pillars(D),busy=!!StoryScenes.busy
  for(const p of P)list.push([p.y+26,()=>WolfFight.pillar(g,{...p,x:p.x+ox,y:p.y+oy})])
  if(r.wolf&&!busy){const f=r.wolf;list.push([f.y,()=>wolfPic(g,f.x+ox,f.y+oy,'wolfKing',[11,2],1,WolfFight.KING.tall)])}
  if(!beaten(r)||r.again)for(const [u,v,i,f] of [[338,176,11,1],[452,214,8,-1],[300,232,8,1]]){const p=world(u,v);list.push([p.y-30,()=>WolfFight.prop(g,i,p.x+ox,p.y+oy,.185,f<0)])}
  if(pal&&beaten(r)&&!busy&&!r.wolf)list.push([pal.y,()=>drawPal(g,ox,oy)])
  list.push([r.py,()=>heroSprite({...r,x:200,y:cy})]);list.sort((a,b)=>a[0]-b[0]);for(const q of list)q[1]()
  if(!busy)travelHUD(r,r.land,goal(r),h,cy,mission(r))
  dim(g)
 }
 function dim(g){if(fade>0){g.fillStyle='rgba(8,16,28,'+Math.min(1,fade*1.4)+')';g.fillRect(-gameHUD.wing-5,-5,gameHUD.width+10,gameHUD.height+10)}}
 const viewWas=walkView
 walkView=function(r){viewWas.apply(this,arguments);if(!r.den&&fade>0&&r.travel)dim(c)}
 // The mountain's daylight and the storm wall round a fight stay outside.
 const lightWas=mountainLight
 mountainLight=function(m,r){if(r?.den)return;return lightWas.apply(this,arguments)}
 const mistWas=ArenaMist.draw
 ArenaMist.draw=function(g,r){if(r?.den)return;return mistWas.apply(this,arguments)}
 // ---- His help in other fights ----
 const flightWas=HavocBoss.flight,groundWas=HavocBoss.ground,airWas=HavocBoss.air
 HavocBoss.flight=(r,dt,hurt)=>{flightWas(r,dt,hurt);help(r,dt)}
 const inFight=r=>pal&&!r.travel&&friend(r)&&!r.roam?.pack?.den
 HavocBoss.ground=(g,r)=>{groundWas(g,r);if(!inFight(r))return;const w=pal.wave;if(w){g.save();g.globalAlpha=Math.max(0,1-w.d/640);g.strokeStyle='#e6fbff';g.lineWidth=5;g.beginPath();g.arc(w.x,w.y+16,w.d,0,7);g.stroke();g.restore()}if(pal.y<=r.y)drawPal(g,0,0)}
 HavocBoss.air=(g,r)=>{airWas(g,r);if(inFight(r)&&pal.y>r.y)drawPal(g,0,0)}
 function sound(){try{FightSounds.howl?.()}catch{}}
 // ---- Story scenes ----
 const actor=(sheet,frames,tall,at={})=>({x:0,y:0,face:1,a:1,...at,f:frames[0],draw(g,x,y,t){wolfPic(g,x,y-22,sheet,this.f==='walk'?[9,Math.floor(t*6)%4]:this.f==='howl'?[6,2+Math.floor(t*8)%2]:this.f,this.face,tall)}})
 const ice=()=>world(338,176),ease=k=>k*k*(3-2*k)
 Object.assign(StoryScenes.SCENES,{
  wolf:{title:'The wolf without a chain',
   stage:r=>({x:D.x,y:D.y,hero:{x:-10,y:75},red:0,seal:0,shake:0,actors:{wolf:actor('wolfKing',[[11,2]],WolfFight.KING.tall,{x:8,y:-120})}}),
   steps:[
    ['act',1.1,()=>{}],
    ['say','wolf','wolf','Havoc is dead. I heard the mountain go quiet.'],
    ['say','hero','hero','Then you are free. Go home. Nobody has to fight.'],
    ['act',1.2,(k,s)=>{const w=s.actors.wolf;w.f=k<1?'walk':[0,0];w.y=-120+k*85}],
    ['say','wolf','wolf','He put this collar on me while my pups slept. For years I knelt to him. I will never kneel again.'],
    ['say','hero','hero','I didn’t ask you to.'],
    ['say','wolf','wolf','Kings always ask. You wear a crown, monkey. Show me it isn’t another chain.'],
    ['act',1,(k,s)=>{s.actors.wolf.f='howl';s.shake=k*6;if(k<.05&&!s.rang){s.rang=true;sound()}}]
   ]},
  bow:{title:'He does not say thank you',
   stage:r=>{const q=r.spared||{x:D.x,y:D.y,face:1};return {x:q.x,y:q.y,hero:{x:q.face*96,y:16},red:0,seal:0,shake:0,actors:{wolf:actor('wolfKing',[[8,1]],WolfFight.KING.tall,{x:0,y:22,face:q.face})}}},
   steps:[
    ['act',1.6,(k,s)=>{s.actors.wolf.f=k<.4?[8,1]:[8,2];run.face=-s.actors.wolf.face}],
    ['say','wolf','wolf','You had me on the ice. You could have finished it.'],
    ['say','hero','hero','I’ve opened enough cages today. I’m not filling a new one.'],
    ['act',1.1,(k,s)=>{s.actors.wolf.f=k<.5?[7,3]:[0,0]}],
    ['say','wolf','wolf','Don’t mistake this for love, monkey. I still can’t stand you.'],
    ['say','hero','hero','Good. Everyone else has been far too nice to me.'],
    ['say','wolf','wolf','I’ll walk behind you. Far behind. And my pups need somewhere warm.'],
    ['say','hero','hero','I know a village.']
   ]},
  // The first days together (Hayden): they don't like each other yet, and it comes to blows. Leaves the scar on his arm.
  scrap:{title:'Not friends yet',
   due:r=>!!pal&&friend(r)&&step()<3&&together>SCRAP&&!!r.land.wild&&!!r.travel&&!r.travel.full&&!r.subzone&&!r.den&&!r.wolf&&!r.mini&&!r.hall,
   stage:r=>{const f=pal&&pal.x<r.px?-1:1;if(pal)pal.away=f*110;return {x:r.px,y:r.py,hero:{x:0,y:0},named:true,side:f,red:0,seal:0,shake:0,actors:{wolf:actor('wolfKing',[[0,0]],TALL,{x:f*110,y:4,face:-f})}}},
   steps:[
    ['act',.8,(k,s)=>{run.face=s.side}],
    ['say','wolf','wolf','You walk like a falling tree, monkey. My pups could track you in their sleep.'],
    ['say','hero','hero','You said you would stay far behind. This isn’t far.'],
    ['say','wolf','wolf','This is my mountain too. You move.'],
    ['say','hero','hero_angry','Make me.'],
    ['act',.55,(k,s)=>{const w=s.actors.wolf;w.f=[2,2];w.x=s.side*(110-86*ease(k));run.px=s.x+s.side*14*ease(k)}],
    ['act',.5,(k,s)=>{s.shake=(1-k)*9;s.red=(1-k)*.3;run.px=s.x+s.side*(14-44*ease(k));if(!s.hit){s.hit=true;try{FightSounds.yelp(run)}catch{}}}],
    ['act',.9,(k,s)=>{s.shake=0;s.red=0;const w=s.actors.wolf;w.f=k<.5?[7,3]:[0,0];w.x=s.side*(24+76*ease(k))}],
    ['say','hero','hero','Ow. That was my good arm.'],
    ['say','wolf','wolf','You hit me on the nose.'],
    ['say','hero','hero','Good.'],
    ['say','wolf','wolf','Hmph. That will leave a mark.'],
    ['say','hero','hero','Then I’ll tell everyone a wolf did it. A very small one.'],
    ['say','wolf','wolf','Keep walking, monkey.']
   ]}
 })
 // On the mountain map, once you know about it.
 BirdMap.places.push(r=>M&&r.collected?.includes(190)?[{x:M.x,y:M.y,name:'Frost Wolf’s Den',done:r.collected.includes(191)}]:[])
 // Havoc's talk belongs to the time before this quest.
 const talk=StoryScenes.SCENES.rematch;if(talk){const due=talk.due;talk.due=r=>!quest(r)&&due(r)}
 // ---- Unsaved test links: #den (the camp after Havoc), #den-cave, #den-fight, #den-fight-2, #den-fight-3, #den-friend ----
 function preview(kind){
  if(run){if(!freeMode&&run.travel)saveQuest(run);active=false;run=null}
  if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route()
  const keep=db.wolf;goBack();const r=run;db.wolf=keep
  if(kind==='friend'){r.collected.push(191,192);const v=r.land.wild.village;r.px=v.x-250;r.py=v.y+320;return r}
  r.collected=r.collected.filter(i=>i<191)
  if(kind==='cave'){r.px=M.x;r.py=M.y+120}
  else if(kind?.startsWith('fight')){
   r.met=true;prepare()
   const go=()=>{if(run!==r)return;if(!prepare()){setTimeout(go,120);return}enter(r);r.px=D.x-20;r.py=D.y+110;fade=0;start(r);const n=+kind.slice(6);if(n>1){const f=r.foes[0],g=WolfFight.mind(f,r);g.stage=n-2;f.hp=Math.floor(f.max*(n===2?.66:.33))}};go()
  }else{r.px=N.x+20;r.py=N.y+110}
  return r
 }
 const hash=()=>{const m=location.hash.match(/^#den(?:-([a-z]+(?:-\d)?))?$/);if(m)setTimeout(()=>preview(m[1]||''),0)}
 addEventListener('hashchange',hash);setTimeout(hash,50)
 return {prepare,roads,hole,clear,solid,draw,explore:walkDen,view,enter,leave,start,accept,stay,moveOn,goBack,preview,sound,quest,beaten,step,get at(){return M},get lake(){return D},past:r=>beaten(r)||elsewhere(r),friend,drawPal,get pal(){return pal},set pal(v){pal=v}}
})()
window.WolfCave=WolfCave
