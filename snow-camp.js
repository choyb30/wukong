// Havoc's snow camp (quest 10): three square yards in a row, one guard in each, then his own circle.
// This file lays out the camp, its walls and gates, draws it, and runs the order of the fights.
// The guards' moves are in snow-guards.js. Art: art/snow-camp.webp, cut by tools/cut-snow-guards.py, art/snow-floor.webp, by tools/cut-snow-floor.py,
// and art/snow-gate.webp (gates and throne), by tools/cut-snow-gate.py.
const SnowCamp=(()=>{
 // ===== CAMP TUNING (game units, measured from where Havoc stands) =====
 const YARDS=[-1760,-1180,-600]            // middle of each yard, west to east
 const HALF=290,NORTH=-370,SOUTH=300       // half a yard's width, its north wall and its south wall
 const FIGHT=270                           // half the square a guard fight is kept inside
 const RING=385,ARENA=312,DOOR=[-34,48],WAY_IN=[-1945,-1815]  // Havoc's wall, the circle his fight is kept inside, the gates between yards, the gap in the south wall
 const SHRINE={x:-1725,y:392,name:'the Snow Camp Shrine'}
 const HEAL=.5                             // share of his full health Wukong gets back after each guard
 const GUARDS=[{id:180,kind:'yak'},{id:181,kind:'leopard'},{id:182,kind:'owl'}]  // ids kept in the save's collected list
 const LEFT=YARDS[0]-HALF,RIGHT=YARDS[2]+HALF,GATES=[YARDS[0]+HALF,YARDS[1]+HALF,RIGHT]
 // Boxes on art/snow-camp.webp, printed by the cut tool.
 const BOX={banner:[0,0,120,265],gate:[353,0,275,242],brazier:[630,0,161,238],rack:[0,267,236,233],cage:[238,267,198,209],cageOpen:[438,267,233,209],tent:[673,267,295,208],tentSmall:[0,502,260,197],crates:[262,502,268,181],fence:[532,502,260,170],bones:[0,701,267,156]}
 const GATE={post:[0,0,235,492],leaf:[250,0,243,426,56,86],skull:[250,436,150,120],beam:[500,0,60,304],edge:[570,0,46,400],reach:46,tall:130,wide:62}   // boxes in the sheet (the leaf's own size after its box), half the way through, post size
 const SIZE={banner:.42,gate:.56,brazier:.3,rack:.31,cage:.38,cageOpen:.38,tent:.5,tentSmall:.45,crates:.31,bones:.3}
 const BLOCK={brazier:13,rack:26,cage:34,tent:56,tentSmall:46,crates:32,banner:8}   // how wide each piece is to walk into
 // [piece, x, y, who sits in the cage]
 const [A,B,C]=YARDS
 const PIECES=[
  ['tentSmall',A-190,-292],['rack',A-70,-305],['cage',A+45,-292,['brown']],['cage',A+130,-296,['pale']],['crates',A+222,-300],['banner',A-262,-318],['brazier',A-262,-262],['brazier',A+262,-262],
  ['banner',B-262,-318],['tent',B-165,-290],['bones',B-40,-300],['cage',B+50,-292,['pale','brown']],['cage',B+135,-298,['scout']],['rack',B+225,-305],['brazier',B-262,-262],['brazier',B+262,-262],['bones',B+215,276],
  ['cage',C-228,-296,['brown']],['cage',C-140,-304,['pale','pale']],['cage',C-52,-296,['keeper']],['cage',C+38,-304,['brown','pale']],['cage',C+126,-296,['scout']],['cage',C+214,-304,['brown']],['brazier',C-264,-250],['brazier',C+264,-250],
  ['throne',0,-274],['banner',-124,-300],['banner',124,-300],['tentSmall',246,-226],['cage',-222,-244,['pale']],['cage',326,-112,['brown','brown']],['crates',338,78],['rack',304,172],['cage',222,232,['scout']]
 ]
 const art=SeaMemory.image(),ground=SeaMemory.image(),gates=SeaMemory.image(),loaded=i=>i.complete&&i.naturalWidth>0   // half-loaded art would be kept as empty walls
 const load=()=>{if(!art.src){art.src='art/snow-camp.webp';ground.src='art/snow-floor.webp';gates.src='art/snow-gate.webp'}}
 let N=null,land=null,list=[],floorArt=null
 const here=r=>!!(r?.land?.id===0&&r.land.wild&&r.land.nodes?.[9]&&!r.ravine&&!r.subzone&&!r.hall)
 const quest=r=>here(r)&&!r.fighter&&!!r.land.route&&(r.wave===9||r.wave===10&&(!r.travel||!!r.roam)||window.StoryScenes?.id==='camp')   // that scene looks at the guards before their quest
 const past=r=>!!(db.wins>0&&!freeMode)||r.wave>10
 const beaten=(r,i)=>past(r)||r.collected.includes(GUARDS[i].id)
 const turn=r=>GUARDS.findIndex((_,i)=>!beaten(r,i))         // the guard still to beat, or -1
 const near=(r,d=700)=>N&&r.px>N.x+LEFT-d&&r.px<N.x+RING+d&&r.py>N.y+NORTH-d&&r.py<N.y+SOUTH+d

 // ---- Walls ----
 function setup(m){
  if(land===m)return
  land=m;N=m.nodes[9];list=[]
  if(m.campShrines&&!m.campShrines.some(s=>s.name===SHRINE.name))m.campShrines.push({x:N.x+SHRINE.x,y:N.y+SHRINE.y,name:SHRINE.name})
  const add=(kind,x,y,more)=>list.push({kind,x:N.x+x,y:N.y+y,...more})
  for(let x=LEFT+54;x<RIGHT;x+=108)add('panel',x,NORTH)
  for(const [a,b] of [[LEFT,WAY_IN[0]-12],[WAY_IN[1]+12,RIGHT]]){
   const n=Math.max(1,Math.round((b-a)/108)),w=(b-a)/n
   for(let i=0;i<n;i++)add('panel',a+w*(i+.5),SOUTH,{w})
  }
  add('arch',(WAY_IN[0]+WAY_IN[1])/2,SOUTH+2)
  for(const [i,x] of [LEFT,...GATES].entries()){
   for(let y=NORTH+20;y<SOUTH;y+=55){
    if(i&&y>DOOR[0]-28&&y<DOOR[1]+30)continue
    add('stakes',x,y+27,{seed:Math.round(y)})
   }
   if(i)for(const half of [0,1])add('door',x,half?DOOR[0]+4:DOOR[1]-2,{gate:i-1,half})   // the far post and leaf, then the near ones and the beam
  }
  // The circle, from one side of the last gate wall round to the other.
  const from=Math.acos(RIGHT/RING)
  for(let a=-from,n=Math.round(2*from*RING/21),i=0;i<=n;i++)add('pair',Math.cos(a+2*from*i/n)*RING,Math.sin(a+2*from*i/n)*RING,{seed:i})
  PIECES.forEach(([kind,x,y,who],i)=>add(kind,x,y,{who,yard:x<GATES[0]?0:x<GATES[1]?1:x<GATES[2]?2:3,seed:i}))
  list.sort((a,b)=>a.y-b.y)
  if(m.wild.life)m.wild.life=m.wild.life.filter(o=>!inside(o.x,o.y,20))
 }
 // The old road ran straight to Havoc, through where the camp now stands. It goes round the west wall to the gate,
 // and the path to the lookout starts there too.
 function roads(w,nodes){
  const n=nodes[9],line=w.mainLine||nodes.map(q=>({x:q.x,y:q.y})),way=(WAY_IN[0]+WAY_IN[1])/2,at=(x,y)=>({x:n.x+x,y:n.y+y})
  const keep=line.slice(0,-1);while(keep.length>2&&keep.at(-1).x>n.x+LEFT-30)keep.pop()   // however finely the road is drawn, stop before the camp
  const last=keep.at(-1),t=(n.x+LEFT-30-last.x)/(n.x-last.x)
  if(t>0&&t<1)keep.push({x:last.x+(n.x-last.x)*t,y:last.y+(n.y-last.y)*t})
  const wind=[[LEFT-85,-520],[LEFT-130,-440],[LEFT-155,-330],[LEFT-165,0],[LEFT-150,230],[LEFT-120,320],[LEFT-60,390],[LEFT+30,425],[way-75,425],[way-25,395],[way,SOUTH-30]]
  w.mainLine=[...keep,...wind.map(q=>at(...q))]
  const s=w.spurs.find(s=>s.to==='lookout'&&Math.hypot(s.pts.at(-1).x-n.x-YARDS[1],s.pts.at(-1).y-n.y)<900)
  if(s){
   s.pts=[at(way-30,415),at(way+60,450),at(way+170,485),at(way+300,515),at(way+480,532),s.pts.at(-1)]
   s.path=new Path2D();s.pts.forEach((q,i)=>i?s.path.lineTo(q.x,q.y):s.path.moveTo(q.x,q.y))
  }
 }
 // Is this map point inside the camp's outer wall?
 function inside(x,y,pad=0){
  if(!N)return false
  const u=x-N.x,v=y-N.y
  return u>LEFT-pad&&u<RIGHT+pad&&v>NORTH-pad&&v<SOUTH+pad||Math.hypot(u,v)<RING+pad
 }
 // A gate opens when the guard in front of it has fallen, and shuts behind Wukong while he fights.
 const open=(r,i)=>quest(r)?beaten(r,i)&&!(r.roam?.pack.guard===i+1):true
 function solid(x,y){
  if(!N||run?.land!==land&&run?.land)return false
  const u=x-N.x,v=y-N.y
  if(u<LEFT-60||u>RING+60||v<NORTH-60||v>RING+60)return false
  if(u<RIGHT+16&&u>LEFT-16){
   if(v>NORTH-20&&v<NORTH+14)return true
   if(Math.abs(v-SOUTH)<16&&!(u>WAY_IN[0]&&u<WAY_IN[1]))return true
  }
  if(v>NORTH-10&&v<SOUTH+10){
   if(Math.abs(u-LEFT)<18)return true
   for(let i=0;i<3;i++)if(Math.abs(u-GATES[i])<18&&!(v>DOOR[0]+6&&v<DOOR[1]-4&&run&&open(run,i)))return true
  }
  if(u>RIGHT+4&&Math.abs(Math.hypot(u,v)-RING)<17&&!window.WolfCave?.hole(u,v))return true
  if(Math.abs(u)<100&&v>-380&&v<-266)return true   // the throne's stone platform
  for(const [kind,a,b] of PIECES){const w=BLOCK[kind];if(w&&Math.abs(u-a)<w+9&&v>b-w*.55-6&&v<b+12)return true}
  return false
 }
 // Trees, rocks and lamps inside the camp are left out. South of it, only what would hide the wall.
 function clear(X,Y,out,nodes){
  const n=nodes[9];if(!n)return
  if(X+512<n.x+LEFT-200||X>n.x+RING+200||Y+512<n.y+NORTH-200||Y>n.y+SOUTH+400)return
  for(let i=out.length-1;i>=0;i--){
   const o=out[i],u=o.x-n.x,v=o.y-n.y,s=o.size||40,side=s*.4+24
   const yards=u>LEFT-side&&u<RIGHT+side&&v>NORTH-30&&v<SOUTH+s*.9+20,ring=Math.hypot(u,Math.max(v-s*.9,Math.min(v,0)))<RING+side
   const shrine=Math.hypot(u-SHRINE.x,v-SHRINE.y-30)<110+s*.4
   if(yards||ring||shrine)out.splice(i,1)
  }
 }

 // ---- The fights ----
 function pack(r,i){
  const x=N.x+YARDS[i]+60,y=N.y+4,f=SnowGuards.foe(GUARDS[i].kind,x,y)
  return {guard:i,name:SnowGuards.KINDS[GUARDS[i].kind].name,foes:[f],arenaX:N.x+YARDS[i],arenaY:N.y+5,arenaR:FIGHT,square:true}
 }
 function waiting(r){
  if(r.camp?.land!==land)r.camp={land,packs:GUARDS.map((_,i)=>pack(r,i)),told:-1}
  return r.camp.packs
 }
 function put(r,x,y){r.px=r.x=N.x+x;r.py=r.y=N.y+y;r.cam=null}
 const doorway=i=>i?[GATES[i-1]-62,6]:[(WAY_IN[0]+WAY_IN[1])/2,SOUTH+70]
 function tick(r){
  if(!here(r))return
  setup(r.land)
  if(near(r,900))load()   // its walls always stand in his way, so they must always be seen
  if(!quest(r)||!r.travel||r.travel.full||!near(r,300))return
  const i=turn(r),u=r.px-N.x,v=r.py-N.y
  if(i<0){if(solid(r.px,r.py))put(r,...doorway(3));return}
  SnowGuards.prepare(GUARDS[i].kind)
  // Older saves can wake up deep in the camp, past a guard who is still standing.
  if(inside(r.px,r.py,-20)&&u>(i<3?GATES[i]:RIGHT)-10||solid(r.px,r.py)){put(r,...doorway(i));return}
  const f=waiting(r)[i].foes[0];f.moving=0;f.heading=u<f.x-N.x?-1:1
  if(Math.abs(u-YARDS[i])<HALF-52&&v>NORTH+70&&v<SOUTH-62)start(r,i)
 }
 function start(r,i){
  const p=waiting(r)[i]
  engageRoam(r,p)
  gameHUD.banner?.(p.name,'Guard '+(i+1)+' of 3')
 }
 const doneWas=roamDone
 roamDone=function(r,won){
  const p=r.roam?.pack
  if(p?.guard==null)return doneWas.apply(this,arguments)
  r.combat=null;ArenaMist.leave(r);r.wave--;r.roam=null
  Object.assign(r,{travel:{},stone:0,animal:null,haste:0,bubble:0,punch:null,walk:0,swing:0,flare:null,pop:null,bursts:[],bound:0,hurt:0,hazards:[],drum:0,haze:0,foes:[],fallen:null,px:r.x,py:r.y})
  r.buff.fill(0)
  if(won){
   if(!r.collected.includes(GUARDS[p.guard].id))r.collected.push(GUARDS[p.guard].id)
   r.camp.fell={guard:p.guard,t:r.time}
   r.hp=Math.min(stats.hp,Math.ceil(r.hp+stats.hp*HEAL))
   r.message=['The gate is open · The Snow Leopard is next','The gate is open · The Cage Keeper is next','The cages are open · Havoc is waiting'][p.guard]
  }else{
   r.camp.packs[p.guard]=pack(r,p.guard);put(r,...doorway(p.guard))
   if(r.hp<=0)r.hp=Math.ceil(stats.hp*.3)
   r.message=p.name+' is still standing'
  }
  r.notice=r.time+3.5;saveQuest(r);deck()
 }
 // ---- Where to go ----
 const missionWas=mission
 mission=function(r){
  const q=missionWas.apply(this,arguments)
  if(!q||q.type!=='fight'||r.wave!==9||r.fighter||!here(r))return q
  setup(r.land)
  const i=turn(r);if(i<0)return q
  const p=waiting(r)[i]
  return Object.assign(q,{point:p.spot||(p.spot={x:N.x+YARDS[i]-90,y:N.y+20}),label:'Beat '+p.name[0].toLowerCase()+p.name.slice(1)+' · '+i+'/3',detail:'Havoc’s three guards hold the yards of his snow camp. Beat them one at a time, then face him. The gate is on the south side.'})
 }
 const aimWas=routeAim
 routeAim=function(r){
  if(r.wave===9&&quest(r)&&N&&near(r,900)&&(!window.WolfCave?.beaten(r)||inside(r.px,r.py))){
   const u=r.px-N.x,v=r.py-N.y,way=(WAY_IN[0]+WAY_IN[1])/2,i=turn(r),to=(x,y)=>[N.x+x-r.px,N.y+y-r.py]
   if(!inside(r.px,r.py)){
    if(v>SOUTH+30)return Math.abs(u-way)<30||v<SOUTH+60?Math.abs(u-way)<40?to(way,SOUTH-80):to(way,SOUTH+75):to(way,SOUTH+75)
    if(Math.abs(u-way)<56&&v>SOUTH-30)return to(way,SOUTH-80)
    return u<LEFT?to(LEFT-70,SOUTH+75):to(RING+80,SOUTH+75)
   }
   const last=i<0?3:i
   for(let g=0;g<last;g++)if(u<GATES[g]+30)return u<GATES[g]-70&&Math.abs(v-6)>24?to(Math.min(GATES[g]-75,Math.max(u+60,LEFT+60)),6):to(GATES[g]+60,6)
   return i<0?to(0,0):to(YARDS[i]-90,20)
  }
  return aimWas.apply(this,arguments)
 }

 // ---- Drawing ----
 function piece(g,kind,x,y,k=SIZE[kind],flip=false){
  const b=BOX[kind];g.drawImage(art,b[0],b[1],b[2],b[3],x-b[2]*k/2,y-b[3]*k+6,b[2]*k,b[3]*k)
 }
 // Single stakes cut from the fence picture, for walls seen end on: [x, width] inside its box.
 const STAKES=[[24,22],[50,16],[68,16],[88,19],[111,15],[131,14],[151,17],[173,16],[194,17],[212,24]],STAKE_TOP=[2,20,28,8,27,27,10,25,12,0]
 function stake(g,i,x,y,k=.5){
  const [sx,w]=STAKES[i%10],top=STAKE_TOP[i%10],b=BOX.fence,h=157-top
  g.drawImage(art,b[0]+sx,b[1]+top,w,h,x-w*k/2,y-h*k,w*k,h*k)
 }
 const chunks=[]
 // Five stakes one behind the other, painted once at double size.
 function chunk(seed){
  const n=Math.abs(seed)%3
  if(chunks[n]?.width)return chunks[n]
  const cv=chunks[n]=SeaMemory.canvas(),g=(cv.width=60,cv.height=280,cv.getContext('2d'));g.scale(2,2)
  // Two uneven rows, tied to a rail that runs away from us, so the wall has some width.
  for(let i=0;i<5;i++){
   stake(g,(i*3+n*4+5)%10,20.5+(i%2?1:-1),84+i*11+3,.5);stake(g,(i*3+n*4)%10,9+(i%2?1.5:-1),84+i*11+8,.55)
   g.fillStyle='#4a3527';g.fillRect(4,84+i*11-26,21,3.4);g.fillStyle='#8a6a4c';g.fillRect(4,84+i*11-26,21,1.2)
  }
  return cv
 }
 // Trampled snow and the walls' shadows, painted once at half size.
 function floor(g,r){
  if(!here(r))return
  setup(r.land)
  if(!near(r,520)||!loaded(art))return
  const pad=40,W=RING-LEFT+pad*2,TOP=-RING,H=RING*2+pad*2
  if(!floorArt?.width){
   floorArt=SeaMemory.canvas();floorArt.width=W/2;floorArt.height=H/2
   const f=floorArt.getContext('2d');f.scale(.5,.5);f.translate(pad-LEFT,pad-TOP)
   const blot=(x,y,w,h,col)=>{f.save();f.translate(x,y);f.scale(1,h/w);const l=f.createRadialGradient(0,0,0,0,0,w);l.addColorStop(0,col);l.addColorStop(.6,col);l.addColorStop(1,col.slice(0,7)+'00');f.fillStyle=l;f.fillRect(-w,-w,w*2,w*2);f.restore()}
   // The path from the way in, through every gate.
   for(let x=-1880;x<-60;x+=34)blot(x,6+Math.sin(x*.02)*7,40,14,'#8675661c')
   for(let y=60;y<SOUTH+40;y+=26)blot(-1880+Math.sin(y*.05)*5,y,26,20,'#8675661c')
   for(const x of [LEFT,...GATES])for(let y=NORTH;y<SOUTH;y+=22)blot(x+9,y+4,30,15,'#51677c4c')
   for(let x=LEFT;x<RIGHT;x+=30){blot(x,NORTH+12,34,15,'#51677c4c');if(x<WAY_IN[0]||x>WAY_IN[1])blot(x,SOUTH+6,34,13,'#51677c4c')}
   for(let a=-2.75;a<2.75;a+=.08)blot(Math.cos(a)*RING+6,Math.sin(a)*RING+5,30,14,'#51677c4c')
   for(const [kind,x,y] of PIECES)if(kind!=='throne')blot(x+5,y+1,(BLOCK[kind]||30)*1.35,(BLOCK[kind]||30)*.5,'#41566b66')
  }
  // Trampled snow and frozen mud, painted: one floor for each yard, the round one for Havoc.
  if(loaded(ground))for(const [x,i,flip] of [[YARDS[0],0,1],[YARDS[1],1,1],[YARDS[2],0,-1],[0,2,1]]){
   if(Math.abs(N.x+x-r.px)>900)continue
   const w=i===2?RING*2+24:HALF*2+24,h=i===2?w:SOUTH-NORTH+16,y=i===2?0:(NORTH+SOUTH)/2
   g.save();g.translate(N.x+x,N.y+y);g.scale(flip,1);g.drawImage(ground,i*720,0,720,720,-w/2,-h/2,w,h);g.restore()
  }
  g.drawImage(floorArt,N.x+LEFT-pad,N.y+TOP-pad,W,H)
 }
 const BARS=[[22,6],[38,6],[54,6],[71,7],[87,13],[108,10],[125,6],[140,6],[156,10],[173,14]]   // where the front bars are in the cage picture
 const freed=(r,o)=>o.yard<3&&beaten(r,o.yard)||empty(r)
 const empty=r=>!!window.WolfCave?.quest(r)   // Havoc is dead: everyone has gone home
 // Until the village is raided nobody has been caught: the camp stands there with open, empty cages.
 const held=r=>quest(r)||past(r)||window.MonkeyVillage?.stage(r)===3
 // A caged child sits behind the bars. Once the yard is won the door stands open and they jump about outside.
 function cage(g,o,r,t){
  if(!held(r))return caged(g,o,true,9,t,null,true)
  const fell=r.camp?.fell
  caged(g,o,freed(r,o),fell?.guard===o.yard?r.time-fell.t:9,t,null,empty(r))
 }
 // body, when given, draws one captive; gone leaves the open cage empty. Also used by north-road.js.
 function caged(g,o,free,since,t,body,gone){
  if(!free){
   // The cage, whoever sits on its floor, then the bars again in front of them.
   const k=SIZE.cage,b=BOX.cage,left=o.x-b[2]*k/2,top=o.y-b[3]*k+6
   piece(g,'cage',o.x,o.y)
   o.who.forEach((w,i)=>{const x=o.x+(o.who.length>1?i*25-12:0),y=o.y-14+i*3;if(body)body(w,x,y,i);else Troop.draw(g,w,x,y,{face:i?-1:1,special:w!=='keeper',time:t+o.seed})})
   for(const [x,w] of BARS)g.drawImage(art,b[0]+x,b[1]+60,w,b[3]-60,left+x*k,top+60*k,w*k,(b[3]-60)*k)
   return
  }
  piece(g,'cageOpen',o.x+7,o.y)
  if(gone)return
  o.who.forEach((w,i)=>{
   const out=Math.min(1,Math.max(0,since-.5-i*.35)),hop=Math.abs(Math.sin(t*5+o.seed*1.3+i*2))*(6+o.seed%3*2)
   if(w==='elder')return body(w,o.x-8*out,o.y+4+out*22,i)
   Troop.draw(g,w,o.x+(i*26-8)*out,o.y+4+out*22-(out===1?hop:0),{face:(o.seed+i)%2?1:-1,walk:out<1&&out>0?t*13:0,time:t})
  })
 }
 // A bowl stays still, only the fire above its rim moves.
 function fire(g,x,y,k,t,seed){
  const b=BOX.brazier,w=b[2]*k,f=1+Math.sin(t*11+seed)*.05+Math.sin(t*17+seed*2)*.03,R=213*k*f
  g.drawImage(art,b[0],b[1],b[2],88,x-w/2,y-88*k*f,w,88*k*f)
  g.save();g.globalCompositeOperation='lighter';const l=g.createRadialGradient(x,y-22*k,4,x,y-22*k,R);l.addColorStop(0,'#ff9a3a4c');l.addColorStop(1,'#ff7a2000');g.fillStyle=l;g.fillRect(x-R,y-22*k-R,R*2,R*2);g.restore()
 }
 const panel=(g,x,y,width=108)=>{const b=BOX.fence,w=width*1.262,h=b[3]*.5;g.drawImage(art,b[0],b[1],b[2],b[3],x-w/2,y-h+8,w,h)}
 const stakes=(g,x,y,seed)=>g.drawImage(chunk(seed),x-15,y-112,30,140)
 // art/snow-gate.webp: post, door leaf, skull, beam and door edge, then the throne. The gate stands dead straight in a wall that runs up the screen.
 // The far half (post, open leaf) is drawn behind Wukong, the near half (shut door, beam, post, skull) in front. y is the middle of the way through.
 function door(g,x,y,half,isOpen){
  if(!loaded(gates))return
  const bit=(b,left,top,w,h)=>g.drawImage(gates,b[0],b[1],b[2],b[3],x+left,y+top,w,h),{post,leaf,skull,beam,edge,reach:R,tall:T,wide:P}=GATE,low=T*.78
  if(half){
   bit(post,-P/2,-R-T+7,P,T)
   if(isOpen){g.fillStyle='#25344a38';g.beginPath();g.ellipse(x+9+leaf[4]/2,y-R+1,leaf[4]/2+3,5,0,0,7);g.fill();bit(leaf,7,-R+1-leaf[5],leaf[4],leaf[5])}
   return
  }
  if(!isOpen)bit(edge,-8,-R-leaf[5]+4,16,R*2+leaf[5])
  bit(beam,-8,-R-low,16,R*2+4)
  bit(post,-P/2,R-T+7,P,T);bit(skull,-22,R-low-9,44,44*skull[3]/skull[2])
 }
 function brazier(g,x,y,t,seed){
  const b=BOX.brazier,k=SIZE.brazier;g.drawImage(art,b[0],b[1]+88,b[2],150,x-b[2]*k/2,y-150*k+6,b[2]*k,150*k);fire(g,x,y-150*k+6,k,t,seed)
 }
 function drawOne(g,o,r,t){
  const {x,y,kind}=o
  if(kind==='panel')panel(g,x,y,o.w)
  else if(kind==='stakes')stakes(g,x,y,o.seed)
  else if(kind==='pair'){if(window.WolfCave?.hole(x-N.x,y-N.y))return;const side=(x-N.x)/RING*5;stake(g,o.seed*2+5,x-7-side,y-3,.5);stake(g,o.seed*2+1,x+7-side,y-2,.5);stake(g,o.seed*2,x-3+side,y+3,.54);stake(g,o.seed*2+3,x+8+side,y+4,.5)}
  else if(kind==='door')door(g,x,N.y+6,o.half,open(r,o.gate))
  else if(kind==='throne'){
   if(!loaded(gates))return
   g.drawImage(gates,634,0,418,412,x-95,y-187,190,187.3)
   for(const u of [-83,83])fire(g,x+u,y-40,.2,t+u,0)
  }else if(kind==='arch'){
   const b=BOX.gate,k=.66;g.drawImage(art,b[0],b[1],b[2],b[3],x-b[2]*k/2,y-b[3]*k+12,b[2]*k,b[3]*k)
  }else if(kind==='cage')cage(g,o,r,t)
  else if(kind==='brazier')brazier(g,x,y,t,o.seed)
  else piece(g,kind,x,y)
 }
 // Called from propsView: what stands behind Wukong (front false), then what stands in front. In a fight, all at once.
 function draw(g,r,cy,h,front){
  if(!here(r)||!near(r,560)||!loaded(art))return
  setup(r.land)
  const z=r.cam?Math.max(.45,r.cam.zoom):1,cx=r.cam?.x??r.px,yy=r.cam?.y??r.py,wide=gameHUD.width/2/z+110,tall=h/z,t=r.fxTime||r.time||0
  g.save();g.translate(200-r.px,cy-r.py)
  for(const o of list){
   if(front!==undefined&&(o.y>r.py+14)!==front)continue
   if(Math.abs(o.x-cx)>wide||o.y<yy-tall||o.y>yy+tall)continue
   const hides=front&&o.y-r.py<88&&Math.abs(o.x-r.px)<46
   if(hides){g.save();g.globalAlpha=PROP_FADE;drawOne(g,o,r,t);g.restore()}else drawOne(g,o,r,t)
  }
  if(front!==true&&quest(r)&&r.travel){
   const i=turn(r)
   if(i>=0)for(let k=i;k<3;k++){const f=waiting(r)[k].foes[0];if(Math.abs(f.x-r.px)<wide&&SnowGuards.ready(GUARDS[k].kind))drawFoe(f,{x:r.px,fxTime:r.fxTime,buff:r.buff,travel:{}},true)}
  }
  g.restore()
 }
 const exploreWas=explore
 explore=function(r){
  // First, so that an old save deep in the camp cannot reach Havoc past his guards.
  if(here(r)){setup(r.land);if(run===r&&r.travel&&!r.travel.full){tick(r);if(!r.travel)return}}
  return exploreWas.apply(this,arguments)
 }
 // Havoc's talk before his fight waits until his guards are down.
 const talk=window.StoryScenes?.SCENES.rematch
 if(talk){const due=talk.due;talk.due=r=>here(r)&&turn(r)<0&&due(r)}
 run?.land?.relayout?.()
 return {ARENA,roads,GUARDS,YARDS,HALF,SHRINE,setup,solid,clear,floor,draw,tick,start,turn,open,beaten,pack,doorway,put,inside,kit:{load,ready:()=>loaded(art),piece,panel,stakes,door,brazier,cage:caged},get at(){return N}}
})()
window.SnowCamp=SnowCamp
