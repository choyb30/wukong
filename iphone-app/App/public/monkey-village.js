// The monkey village on Map 1: camp and temporary home of the troop while the Jade Lion holds Water Curtain Cave.
// It has three looks: 1 before the lion (mostly tents), 2 after the lion (full village), 3 after Havoc's raid (burnt, few left).
// Every position is measured from the middle of the village square, in map units. The mini games are in village-games.js.
const MonkeyVillage=(()=>{
 // VILLAGE TUNING
 const LOAD=2300,FREE=3400                 // how near Wukong is when the pictures load, how far when they are let go
 const HAZE=.2                             // how dark the raided village looks
 const CLEAR=1500                          // old scenery is only looked at this near the village
 const PACE=34                             // walking speed of villagers
 const ELDER={x:-458,y:440}                // Elder Gibbon, beside the big fire
 const TEA={x:146,y:170}                   // the tea vendor, behind the stall
 // art/village.webp, packed by tools/pack-village.py
 const RECT={hall:[0,0,479,492],bigtree:[483,0,386,396],tall:[873,0,368,350],arch:[0,496,406,299],store:[410,496,359,294],porch:[773,496,311,294],round:[1088,496,317,285],forge:[0,799,416,267],jetty:[420,799,195,239],campfire:[619,799,266,239],westround:[889,799,318,230],garden:[1211,799,202,221],bunk:[0,1070,409,212],banner:[413,1070,104,212],ropes:[521,1070,210,212],stall:[735,1070,205,212],well:[944,1070,188,202],westbunk:[0,1286,432,202],post:[436,1286,97,184],rack:[537,1286,179,170],board:[720,1286,159,170],cart:[883,1286,124,170],feast:[1011,1286,199,161],washing:[1214,1286,197,161],firewood:[0,1492,163,143],teatable:[167,1492,187,143],barrel:[358,1492,74,97]}
 // What you cannot walk through: half width and depth, as a share of the drawn width and height. 0 = walk over it.
 const FOOT={hall:[.4,.26],bigtree:[.13,.1],tall:[.36,.24],store:[.38,.28],porch:[.4,.28],round:[.4,.28],forge:[.4,.28],westround:[.4,.3],bunk:[.45,.36],westbunk:[.45,.36],campfire:[.36,.34],
  ropes:[.4,.12],stall:[.38,.22],well:[.36,.24],post:[.2,.12],rack:[.4,.14],board:[.38,.12],cart:[.4,.2],feast:[.44,.3],washing:[.42,.1],firewood:[.4,.24],teatable:[.34,.3],barrel:[.36,.2],banner:[.1,.06]}
 // The lanes: a loop round the village, and short ways into the training yard, the kitchen and between the cabins
 const LOOP=[[[-1080,60],[-1130,-130],[-1040,-330],[-760,-345],[-430,-345],[-250,-430],[70,-560]],[[70,-560],[330,-590],[640,-440],[900,-260],[1010,-60],[1000,140]],[[1000,140],[985,330],[1010,560],[1060,690]],[[1060,690],[880,800],[560,775],[240,745],[-110,735]],[[-110,735],[-360,730],[-600,700],[-900,600],[-1080,400],[-1080,60]]]
 const LANES=[...LOOP,[[262,75],[325,165],[375,270],[420,370]],[[-820,455],[-940,452],[-1062,440]],[[-620,60],[-620,-150],[-620,-345]]]
 // Dirt floors: middle, half width and height, how wavy the edge is. The last four are only there once the lion is beaten.
 const FLOORS=[[0,0,362,252,.012],[-560,450,290,150,.06],[640,-420,270,165,.06],[560,480,320,205,.06],[1140,705,185,85,.06],[628,38,312,58,.02],[-1086,212,20,26,.001],[-750,-402,325,60,.02],[-790,2,318,60,.02],[-972,214,106,28,.02],[-980,374,100,28,.02]]
 const HOMES=[['round',-1010,-10,124],['porch',-845,-10,128],['tall',-695,-10,152],['round',-505,-10,124,1],['porch',-990,-405,128,1],['round',-830,-405,124,1],['tall',-670,-405,152,1],['porch',-505,-405,128],['westbunk',-938,218,88],['westround',-960,378,100]]
 const ROOM=[[0,-60,400],[-560,450,290],[640,-420,300],[560,480,330],[1110,700,190],[-1000,-80,170],[-820,-80,170],[-640,-90,170],[-480,-90,170],[-990,-440,170],[-830,-440,170],[-670,-440,170],[-510,-440,170],[-940,180,160],[-950,340,150],[430,-80,160],[600,-70,160],[780,-40,160],[-320,-640,260]]

 let look=2,gone=false,items=[],V=null,byTile=new Map()
 // Which look the village has now. Wave is the number of finished main quests.
 function stage(r){
  if(!r)return 2
  if(r.fighter)return 1
  if(r.land&&!r.land.route||typeof freeMode!=='undefined'&&freeMode&&!mountainReplay)return 2
  return r.wave<=3?1:r.wave<=7?2:3
 }
 const elderAway=r=>stage(r)===3&&r.wave<9   // Havoc has him in a cage until the road north is done
 const curve=k=>{const P=k.map(([x,y])=>({x:V.x+x,y:V.y+y})),out=[]
  for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],d=P[i+2]||c;for(let t=0;t<1;t+=.05){const f=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);out.push({x:f(a.x,b.x,c.x,d.x),y:f(a.y,b.y,c.y,d.y)})}}
  out.push(P.at(-1));return out}
 const line=p=>{const q=new Path2D();p.forEach((a,i)=>i?q.lineTo(a.x,a.y):q.moveTo(a.x,a.y));return q}
 // Called once while the map is built, after every other road is in place.
 function roads(w){
  V=w.village;ground.made=null
  for(const k of LANES){const pts=curve(k);w.spurs.push({to:'map-village',pts,path:line(pts)})}
  // The south road comes in dead straight under the hall's door, and the north road passes clear of the hall.
  const ss=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t))
  for(const s of w.spurs){
   if(s.to!=='pv-village-pavilion'&&s.to!=='shortcut')continue
   const north=s.to==='shortcut';let P=s.pts
   if(!north){const o=[];for(let i=1;i<P.length;i++)for(let t=0;t<1;t+=.25)o.push({x:P[i-1].x+(P[i].x-P[i-1].x)*t,y:P[i-1].y+(P[i].y-P[i-1].y)*t});o.push(P.at(-1));P=o}
   s.pts=P.map(a=>{let x=a.x-V.x;const y=a.y-V.y;if(Math.hypot(x,y)<900)x=north?x+(160-x)*(1-ss((-y-340)/260)):x*ss((y-230)/280);return {...a,x:V.x+x,y}}).map(a=>({...a,y:V.y+a.y}));s.path=line(s.pts)
  }
  for(const [x,y,r] of ROOM)w.reserved.push({x:V.x+x,y:V.y+y,r})
  const elder=w.npcs.find(o=>o.who==='elder');if(elder){elder.x=V.x+ELDER.x;elder.y=V.y+ELDER.y}
  const tea=w.peachValley?.npcs.find(o=>o.id==='teaVendor');if(tea){tea.x=V.x+TEA.x;tea.y=V.y+TEA.y}
  people(w);furnish()
 }
 // Elder Gibbon and the tea vendor are not here while Havoc holds them.
 const kept={}
 function people(w){
  for(const [list,key,id,off] of [[w.npcs,'who','elder',gone],[w.peachValley?.npcs,'id','teaVendor',look===3]]){
   if(!list)continue;const i=list.findIndex(o=>o[key]===id)
   if(i>=0)kept[id]=list[i];if(off&&i>=0)list.splice(i,1);else if(!off&&i<0&&kept[id])list.unshift(kept[id])
  }
 }
 // Everything that stands in the village, for the look it has now
 function furnish(){
  const full=look===2,raid=look===3,out=[],put=o=>{o.x+=V.x;o.y+=V.y;out.push(o)}
  const A=(n,x,y,h,flip,rot=0)=>{const [,,w,t]=RECT[n];put({mv:true,kind:'mv',n,x,y,size:h,wide:h*w/t,flip:!!flip,rot})}   // stands up
  const G=(n,x,y,h,back=.45)=>{const [,,w,t]=RECT[n];put({mv:true,kind:'mv',n,x,y:y-h*back,drop:h*back,size:h,wide:h*w/t,rot:0,low:true})}   // lies flat
  const F=(n,x,y,h,flip,rot=0)=>put({mv:true,kind:'mv',fortKind:n,x,y,size:h,flip:!!flip,rot})      // from the Foothills camps
  const S=(kind,x,y,size,flip)=>put({kind,x,y,size,flip:!!flip})                                      // ordinary map scenery
  const M=(who,x,y,face=1,{sad=false,pace=0}={})=>put({mv:true,kind:'mv',who,x,y,size:46,face,sad,pace,folk:true,low:true})
  const X=(fx,x,y,h,s)=>put({mv:true,kind:'mv',fx,x,y,drop:-h,size:Math.max(90,h+s*2),s,low:true})   // smoke and flames
  const ring=(cx,cy,rx,ry,a0,a1,n)=>{for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,p=[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry],q=[cx+Math.cos(b)*rx,cy+Math.sin(b)*ry],dx=q[0]-p[0];if(Math.abs(dx)<14||raid&&i%3===1)continue
   S('villagerail_'+((q[1]-p[1])/dx).toFixed(2),(p[0]+q[0])/2,(p[1]+q[1])/2+4,34*Math.max(.8,Math.min(1.1,Math.abs(dx)/50)))}}
  // Orchard
  for(const [x,y,s] of [[455,-625,140],[600,-655,134],[755,-635,142],[890,-550,130],[950,-400,136],[320,-385,130],[380,-255,126],[770,-195,128]])S('env_peach',x,y,s,x%2===0)
  A('cart',470,-480,74,false,raid?-.5:0);if(!raid)A('cart',820,-480,74,true)
  // Training yard
  ring(560,480,306,200,2.75,.45,15);F('tower',838,415,150)
  if(!raid){for(const [x,y] of [[455,372],[560,352],[665,372]])A('post',x,y,80);A('rack',752,425,74);A('ropes',350,512,92);A('banner',338,388,92)}
  else{A('post',450,420,80,false,1.35);A('post',560,352,80);A('rack',735,440,72,false,-.4);F('banner',590,505,104);X('smoke',590,435,0,46);M('scout',410,485,1,{sad:true})}
  // Kitchen: the big fire, long tables, cooking pot
  G('campfire',-560,500,104);if(!raid)F('fire',-560,462,44)
  A('feast',-735,480,70,false,raid?.25:0);A('feast',-385,480,70,true);if(!raid){A('feast',-690,575,70);A('feast',-430,575,70,true);F('pot',-640,385,80)}else A('feast',-440,560,70,false,2.8)
  A('barrel',-572,388,42);A('firewood',-722,392,62)
  // Square
  A('hall',0,-158,214);A('bigtree',0,92,172);A('well',-232,150,88);A('barrel',-180,166,36);A('board',-128,186,74)
  A('stall',raid?152:146,184,92,false,raid?.18:0);A('teatable',250,132,62,false,raid?.35:0)
  S('env_peach',-190,-215,150);S('env_cherry',60,-372,128)
  for(const x of [-64,64])S('lantern',x,-138,60);for(const x of [-318,318])S('lantern',x,16,60);if(!raid)for(const x of [-72,72])A('banner',x,248,92,x>0)
  A('arch',18,-700,136);A('arch',-128,845,136)
  A('porch',272,-85,114);if(look===1)F('tent',-240,-85,112);else A('round',-240,-85,118)
  // Workshops
  A('bunk',425,0,92);A('store',607,18,128);A('forge',828,42,116);A('barrel',522,34,38);A('firewood',718,44,50)
  // Homes and gardens
  HOMES.forEach((h,i)=>look===1&&![1,3,7].includes(i)?F('tent',h[1],h[2],108,i%3===0):A(...h))
  if(!raid)A('firewood',-412,-398,52);G('garden',-885,-150,96);G('garden',-770,-150,96)
  if(!raid)A('washing',-505,-180,70);if(full){G('garden',-1000,-150,96);A('washing',-930,-520,70);A('barrel',-925,2,38)}
  F('sentry',-320,-645,196);if(!look||look>1){F('sentry',-480,-590,176);F('sentry',-160,-600,172)}
  // The stream bank
  if(!raid)A('washing',1010,690,62);G('jetty',1296,690,104,1);A('barrel',1040,735,36)
  // The troop
  if(look===1){
   M('brown',-880,40,1,{sad:true});M('pale',-800,70,-1,{sad:true});M('scout',-560,50,1,{pace:90});M('brown',-740,-350,1,{pace:120});M('pale',-440,-340,-1)
   M('keeper',-600,405);M('pale',-650,470);M('brown',-500,528,-1);M('pale',-120,70,1,{pace:60});M('scout',-190,20);M('brown',500,515);M('scout',570,525)
  }
  if(full){
   for(const [x,y] of [[-1035,112],[-655,-300],[958,192]])S('lantern',x,y,62)
   M('pale',-900,50);M('brown',-860,62,-1);M('scout',-760,40,1,{pace:130});M('brown',-540,58,-1);M('pale',-590,-60);M('keeper',-1010,40);M('scout',470,60);M('brown',650,75,-1)
   M('pale',-900,-345);M('brown',-740,-335,-1);M('scout',-560,-340,1,{pace:150});M('brown',-370,-560);M('pale',-250,-590,-1);M('scout',-130,-560);M('brown',-1050,240);M('pale',-1052,392)
   M('keeper',-600,405);M('pale',-650,470);M('brown',-740,515);M('scout',-500,585,-1);M('brown',-385,520,-1)
   M('pale',128,204);M('scout',164,206,-1);M('brown',207,122);M('pale',294,122,-1);M('scout',-214,176,-1);M('brown',-122,206);M('scout',-215,-62);M('pale',-160,46,1,{pace:70});M('scout',250,48,-1)
   for(const [i,x] of [470,530,590,650].entries())M(i%2?'scout':'brown',x,530);for(const [i,x] of [500,560,620].entries())M(i%2?'brown':'scout',x,577)
   M('brown',540,-470);M('pale',740,-480,-1);M('scout',780,-390,-1);M('brown',90,752,1,{pace:110})
  }
  if(raid){
   X('flame',-695,-9,95,58);X('flame',-672,-9,53,40);X('smoke',-690,-8,72,95);X('flame',-830,-404,64,60);X('flame',-852,-404,36,38);X('smoke',-835,-403,67,95);X('flame',600,19,85,56);X('flame',640,19,77,38);X('smoke',600,20,70,86);X('smoke',-560,440,0,60)
   F('banner',-78,-62,116);F('banner',-930,75,108);F('banner',670,-410,104);F('goods',205,206,46,false,.3);A('barrel',-860,60,38,false,1.4);A('washing',-505,-170,70,false,1.2)
   M('pale',-370,-585,1,{sad:true});M('brown',-285,-590,-1,{sad:true});M('pale',-200,-560,1,{sad:true});M('brown',1070,715,1,{sad:true})
  }
  window.VillageGames?.furnish?.({A,G,F,S,M,put},look,gone)
  items=out;byTile=new Map()
  for(const o of out){const k=Math.floor(o.x/512)+','+Math.floor(o.y/512);byTile.has(k)?byTile.get(k).push(o):byTile.set(k,[o])}
 }
 // Old scenery makes room for the village; then the village's own things are added to the tile.
 function clear(X,Y,out,w){
  if(!V||Math.abs(X+256-V.x)>CLEAR+256||Math.abs(Y+256-V.y)>CLEAR)return
  const lanes=w.spurs.filter(p=>p.to==='map-village')
  for(let n=out.length;n--;){
   const o=out[n],x=o.x-V.x,y=o.y-V.y,inn=(a,b,rx,ry)=>((x-a)/rx)**2+((y-b)/ry)**2<1
   if((x/372)**2+((y+55)/335)**2<1||String(o.kind).startsWith('villagerail_')||!o.fort&&(inn(-560,470,320,210)||inn(640,-410,290,200)||inn(560,510,350,265)||inn(1110,720,185,150)||inn(-320,-620,260,170)||Math.abs(x+780)<450&&y>-560&&y<290||inn(-950,270,160,150)||Math.abs(x-610)<320&&Math.abs(y+30)<130||
    lanes.some(p=>p.pts.some(q=>Math.hypot(q.x-o.x,q.y-o.y)<34))))out.splice(n,1)
  }
  for(const o of byTile.get(X/512+','+Y/512)||[])out.push(o)
 }
 const fort=o=>o.piece||=FortArt.piece(o.fortKind,o.x,o.y,o.size,o.flip)
 function blocks(o,list){
  if(o.who||o.fx||o.rot)return
  if(o.fortKind){if(o.fortKind!=='fire')FortArt.blocks(fort(o),list);return}
  const f=FOOT[o.n];if(!f)return
  // A row of circles along the front of the thing, as deep as its floor
  const half=f[0]*o.wide,r=Math.max(5,f[1]*o.size/2),y=o.y+(o.drop||0)-r,n=Math.max(1,Math.ceil((half-r)*2/(r*1.3)))
  if(half<=r){list.push({x:o.x,y,r});return}
  for(let i=0;i<=n;i++)list.push({x:o.x-half+r+(half-r)*2*i/n,y,r})
 }

 // PICTURES. Each piece is cut into its own small canvas while Wukong is near, which is much faster than one big sheet.
 let cut=null,sheet=null
 function load(){
  if(cut||sheet)return
  Troop.draw(c,'brown',-9999,-9999);window.VillageGames?.load()   // their picture starts loading too
  sheet=SeaMemory.image();sheet.onload=()=>{
   cut={};for(const [k,[x,y,w,h]] of Object.entries(RECT)){const s=cut[k]=SeaMemory.canvas();s.width=w;s.height=h;s.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h)}
   sheet.src='';sheet=null
  };sheet.src='art/village.webp'
 }
 function free(){if(cut)for(const s of Object.values(cut))s.width=0;cut=null;window.VillageGames?.free();for(const s of scratch)s.width=0;scratch=[]}
 let puff=null
 function smokeStamp(){
  if(puff)return puff;puff=SeaMemory.canvas();puff.width=puff.height=64;const g=puff.getContext('2d'),l=g.createRadialGradient(32,32,0,32,32,32)
  l.addColorStop(0,'#3a3432');l.addColorStop(.5,'#3a343288');l.addColorStop(1,'#3a343200');g.fillStyle=l;g.fillRect(0,0,64,64);return puff
 }
 const near=(r,d)=>V&&r?.land?.wild?.village===V&&Math.abs(r.px-V.x)<d&&Math.abs(r.py-V.y)<d
 // During a story scene its own actors play, so the villagers in the square and along the west road step aside.
 const hides=o=>!!window.StoryScenes?.busy&&!!V&&(o.who==='elder'||Math.abs(o.x-V.x+260)<640&&Math.abs(o.y-V.y)<270)
 function drawProp(o,x,y,r){
  const g=c,t=r.fxTime||0
  if(o.who){
   if(hides(o)||window.VillageGames?.hides?.(o,r))return
   let face=o.face,walk=0
   if(o.pace){const go=o.pace/PACE,all=(go+2.4)*2,q=(t+o.x*.13)%all,back=q>all/2,p=back?q-all/2:q,k=Math.min(1,p/go);x+=o.pace*(back?1-k:k)-o.pace/2;face=back?-1:1;if(k<1)walk=1+t*11}
   else if(!o.sad&&Math.abs(r.px-o.x)<130&&Math.abs(r.py-o.y)<110)face=r.px<o.x?-1:1   // they look at him
   Troop.draw(g,o.who,x,y,{face,walk,special:o.sad,time:t+o.x*.7});return
  }
  y+=o.drop||0
  if(o.fx==='smoke'){
   const s=smokeStamp();g.save()
   for(let i=0;i<7;i++){const k=((t*.16+i/7+o.x*.01)%1+1)%1,R=o.s*(.35+k*1.1);g.globalAlpha=.4*Math.min(1,k*6)*(1-k);g.drawImage(s,x+Math.sin(k*5+i)*o.s*.18+k*o.s*.9-R,y-k*o.s*3.1-R,2*R,2*R)}
   g.restore();return
  }
  if(o.fx==='flame'){   // the painted fire without its ring of stones
   const s=o.s,p=o.piece||=FortArt.piece('fire',o.x,o.y,s);g.save();g.beginPath();g.rect(x-s,y-s*3,2*s,s*2.62);g.clip();FortArt.draw(p,x,y,r);g.restore();return
  }
  if(o.draw)return o.draw(g,x,y,r)
  const turn=o.rot;if(turn){g.save();g.translate(x,y);g.rotate(turn);g.translate(-x,-y)}
  if(o.fortKind)FortArt.draw(fort(o),x,y,r)
  else if(cut){const im=cut[o.n];if(o.flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(im,-o.wide/2,y-o.size,o.wide,o.size);g.restore()}else g.drawImage(im,x-o.wide/2,y-o.size,o.wide,o.size)}
  if(turn)g.restore()
 }
 function shadow(g,o){
  if(o.who||o.fx||o.low||o.draw)return
  const w=o.fortKind?o.size*.8:o.wide*.95;MountainRender.shadow(g,o.x,o.y-(o.fortKind?0:4),w,o.size*.6)
 }
 // Smoke lies over the raided village.
 function haze(g,r,h){
  sync(r)   // story scenes stop the walking, so the look is checked here too
  if(look!==3||!near(r,1900))return
  const a=HAZE*Math.max(0,Math.min(1,(1800-Math.hypot(r.px-V.x,r.py-V.y))/600));if(a<=0)return
  g.fillStyle='rgba(74,42,24,'+a.toFixed(3)+')';g.fillRect(-gameHUD.wing-400,-400,1200+gameHUD.wing*2,h+1200)
 }

 // GROUND: dirt floors made like the roads, the stone path from the hall round the big tree to the south road, and scorch marks.
 let scratch=[]
 const pad=n=>{const s=scratch[n]||(scratch[n]=SeaMemory.canvas());s.width=s.height=512;return s.getContext('2d')}
 // Worked out in small steps, so no single frame does it all.
 function* plan(w){
  let sd=77;const R=()=>((sd=Math.imul(1664525,sd)+1013904223|0)>>>0)/4294967296
  const F=look>1?FLOORS:FLOORS.slice(0,7),marks=new Map(),slabs=[]
  const at=([x,y,rx,ry,k],a,inset=0)=>{const q=1+k*Math.sin(a*3+x)+k*.6*Math.sin(a*5+y);return [x+Math.cos(a)*(rx-inset)*q,y+Math.sin(a)*(ry-inset)*q]}
  const shapes=F.map(f=>{const made={};return i=>made[i]||=(()=>{const p=new Path2D();p.moveTo(...at(f,0,i));for(let n=1;n<120;n++)p.lineTo(...at(f,n/120*6.2832,i));p.closePath();return p})()})
  const within=(f,x,y)=>{const dx=(x-f[0])/f[2],dy=(y-f[1])/f[3],a=Math.atan2(dy,dx);return Math.hypot(dx,dy)<1+f[4]*Math.sin(a*3+f[0])+f[4]*.6*Math.sin(a*5+f[1])}
  const seg=[];for(const r of w.bankRoutes)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i];if(Math.min(Math.abs(a.x-V.x),Math.abs(b.x-V.x))<1700&&Math.min(Math.abs(a.y-V.y),Math.abs(b.y-V.y))<1200)seg.push([a.x-V.x,a.y-V.y,b.x-a.x,b.y-a.y,r.spur?21:33])}
  const inRoad=(x,y,e)=>seg.some(([a,b,p,q,h])=>{const t=Math.max(0,Math.min(1,((x-a)*p+(y-b)*q)/(p*p+q*q||1)));return Math.hypot(a+p*t-x,b+q*t-y)<h+e})
  const add=(x,y,m)=>{const i=Math.floor((x+V.x)/512),j=Math.floor((y+V.y)/512);for(let a=Math.floor((x+V.x-24)/512);a<=Math.floor((x+V.x+24)/512);a++)for(let b=Math.floor((y+V.y-24)/512);b<=Math.floor((y+V.y+24)/512);b++){const k=a+','+b;marks.has(k)?marks.get(k).push(m):marks.set(k,[m])}}
  const speck=(x,y,rx,h,col)=>{const a=R()-.5;add(x,y,g=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,h,a,0,7);g.fill()})}
  const blade=(u,v)=>{const h=3+R()*7,l=[-1,0,1].map(t=>[t,h*R()+h*.35,t<0?'#36563099':R()<.5?'#f5d766b5':'#e0e990bc']);add(u,v,g=>{for(const [t,up,col] of l){g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+t*2,v-h*.6,u+t*.56*h+2,v-up);g.lineTo(u+1.2,v);g.fillStyle=col;g.fill()}})}
  // The ragged edge, but never where a road or another floor joins on
  for(const [n,f] of F.entries()){const cnt=Math.ceil(Math.PI*(f[2]+f[3])/4)
   for(let i=0;i<cnt;i++){if(i%60===0)yield
    const a=i/cnt*6.2832,[x,y]=at(f,a),c=Math.cos(a)/f[2],s=Math.sin(a)/f[3],l=Math.hypot(c,s),nx=c/l,ny=s/l
    if(inRoad(x,y,5)||F.some((o,k)=>k!==n&&within(o,x,y)))continue
    const e=2+4*Math.sin(x/24+y/35)+2*Math.sin(y/8-x/7),u=x+nx*e,v=y+ny*e,rx=10+R()*11,ry=7+R()*10,pale=R()>.45
    add(u,v,g=>g.drawImage(blot(pale),u-rx,v-ry,2*rx,2*ry))
    for(let k=0;k<5;k++){const z=R()*22-10;speck(u+nx*z,v+ny*z,1+R()*4,.6+R(),R()<.5?'#69422442':'#fff5c77d')}
    const h=5+R()*9;if(R()<.48)blade(u+nx*h,v+ny*h);if(R()<.04){const z=5+R()*8;add(u+nx*h,v+ny*h,g=>sprite(g,'pebble',u+nx*h,v+ny*h+4,z))}
   }}
  // The same flecks as on the roads
  for(const f of F){const N=f[2]*f[3]*Math.PI/70;for(let i=0;i<N;i++){if(i%400===399)yield;const a=R()*6.2832,r=Math.sqrt(R());speck(f[0]+Math.cos(a)*f[2]*r,f[1]+Math.sin(a)*f[3]*r,R()*3+.4,.35+R(),R()<.53?'#8d4a1a3f':'#fff9c878')}}
  // The stone path
  const C=['#bdb29d','#b0a590','#c8bda8','#a79c89','#b9ab93'],cy=66,RX=104,RY=68
  const slab=p=>{const q=p.map(([x,y])=>[x+R()*3-1.5,y+R()*2.4-1.2]),x=q.reduce((a,b)=>a+b[0],0)/q.length,y=q.reduce((a,b)=>a+b[1],0)/q.length;slabs.push({q,c:C[R()*5|0],dots:Array.from({length:4},()=>[x+R()*16-8,y+R()*8-4,1+R()*3,.5+R()*.6,R()<.5?'#fff6df55':'#4d3f3340'])})}
  for(let y=-166;y<238;y+=19){const n=R()<.5?3:4,e=[-42+R()*4];for(let k=1;k<n;k++)e.push(-42+84*k/n+R()*10-5);e.push(42-R()*4)
   for(let k=0;k<n;k++){const a=e[k]+1.4,b=e[k+1]-1.4,v=y+16.6;if((((a+b)/2)/(RX+6))**2+((y+8-66)/(RY+7))**2<1)continue;if(y>205&&R()<.45)continue;slab([[a,y],[b,y],[b,v],[a,v]])}}
  for(const [r0,r1,n] of [[.98,.72,22],[.7,.42,15]]){const o=R();for(let k=0;k<n;k++){const a=(k+o)/n*6.2832+.02,b=(k+1+o)/n*6.2832-.02,z=(t,r)=>[Math.cos(t)*RX*r,cy+Math.sin(t)*RY*r];slab([z(a,r0),z((a+b)/2,r0*1.01),z(b,r0),z(b,r1),z(a,r1)])}}
  return {F,shapes,seg,marks,slabs,look}
 }
 const blots=[]
 function blot(pale){
  const n=+pale;if(blots[n])return blots[n]
  const s=blots[n]=SeaMemory.canvas();s.width=s.height=48;const g=s.getContext('2d'),l=g.createRadialGradient(24,24,0,24,24,24),col=pale?'#dcab61':'#a77b46'
  l.addColorStop(0,col+(pale?'a5':'99'));l.addColorStop(1,col+'00');g.fillStyle=l;g.fillRect(0,0,48,48);return s
 }
 const yards=w=>w.village===V?(look>1?FLOORS:FLOORS.slice(0,7)).filter(f=>f[3]>24).map(([x,y,rx,ry])=>({x:V.x+x,y:V.y+y,rx,ry})):null
 function* ground(g,w,X,Y){
  if(!V||w.village!==V||Math.abs(X+256-V.x)>1700||Math.abs(Y+256-V.y)>1200)return
  if(ground.made?.look!==look){const it=plan(w);let s;while(!(s=it.next()).done)yield;if(s.value.look===look)ground.made=s.value;else return}
  const {F,shapes,seg,marks,slabs}=ground.made,x0=X-V.x,y0=Y-V.y,hit=(x,y,rx,ry)=>x+rx>x0&&x-rx<x0+512&&y+ry>y0&&y-ry<y0+512
  const here=F.map((f,i)=>i).filter(i=>hit(F[i][0],F[i][1],F[i][2]*1.12+8,F[i][3]*1.12+8)),bits=marks.get(X/512+','+Y/512)
  if(!here.length&&!bits)return
  const painted=window.PaintedGround?.ready()   // the floors are already there
  if(here.length&&!painted){
   const on=n=>{const s=pad(n);s.translate(-x0,-y0);s.lineCap=s.lineJoin='round';return s}
   // One surface for the floors and the roads inside them. Its edge is softened by a few see-through shapes, one inside the other.
   const top=on(0),lines=seg.filter(([a,b,p,q])=>hit(a+p/2,b+q/2,Math.abs(p)/2+40,Math.abs(q)/2+40))
   for(const [i,col] of [[0,'#ddb477'],[4,'#ebc990'],[9,'#f4d798']]){
    top.fillStyle=top.strokeStyle=col;for(const f of here)top.fill(shapes[f](i))
    for(const wide of [33,21]){const l=lines.filter(s=>s[4]===wide);if(!l.length)continue;top.lineWidth=2*(wide-i+(i?3:0));top.beginPath();for(const [a,b,p,q] of l){top.moveTo(a,b);top.lineTo(a+p,b+q)}top.stroke()}
   }
   const mask=on(1);mask.fillStyle='#000';for(const [inset,a] of [[-6,.12],[-3,.16],[0,.25],[3,.35],[6,.5],[10,1]]){mask.globalAlpha=a;for(const f of here)mask.fill(shapes[f](inset))}
   top.setTransform(1,0,0,1,0,0);top.globalCompositeOperation='destination-in';top.drawImage(mask.canvas,0,0)
   g.drawImage(top.canvas,X,Y);yield
  }
  g.save();g.translate(V.x,V.y);g.lineCap=g.lineJoin='round'
  // Big yards are a little more trodden in the middle.
  g.fillStyle=tex(g,'sand',.5)||'#ecd39d';if(!painted)for(const i of here)if(F[i][4]>.03||!i)for(let k=0;k<7;k++){g.globalAlpha=.13;g.fill(shapes[i](Math.min(F[i][3]*.8,22+k*12)))}
  g.globalAlpha=1;g.restore();yield
  if(bits&&!painted)for(let i=0;i<bits.length;i+=160){g.save();g.translate(V.x,V.y);for(const m of bits.slice(i,i+160))m(g);g.restore();yield}
  g.save();g.translate(V.x,V.y)
  if(hit(0,30,120,215))for(const s of slabs){
   const p=(o)=>{g.beginPath();s.q.forEach((a,i)=>{const b=s.q[(i+1)%s.q.length],z=s.q[(i+s.q.length-1)%s.q.length],t=.16;g[i?'lineTo':'moveTo'](a[0]+(z[0]-a[0])*t,a[1]+o+(z[1]-a[1])*t);g.quadraticCurveTo(a[0],a[1]+o,a[0]+(b[0]-a[0])*t,a[1]+o+(b[1]-a[1])*t)});g.closePath()}
   p(2.4);g.fillStyle='#6b513a99';g.fill();p(0);g.fillStyle=s.c;g.fill();g.strokeStyle='#5d4a3a88';g.lineWidth=.9;g.stroke()
   for(const [x,y,a,b,col] of s.dots){g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
  }
  if(look===3)for(const [x,y,r] of [[-860,0,110],[-660,-400,100],[600,500,120],[170,190,70],[-560,440,90],[680,-410,90],[600,40,90]]){if(!hit(x,y,r,r/2))continue;g.save();g.translate(x,y);g.scale(1,.5);const l=g.createRadialGradient(0,0,0,0,0,r);l.addColorStop(0,'#1c1410cc');l.addColorStop(.55,'#2a1d1577');l.addColorStop(1,'#2a1d1500');g.fillStyle=l;g.fillRect(-r,-r,2*r,2*r);g.restore()}
  g.restore()
 }
 const floorAt=(x,y)=>!!V&&(look>1?FLOORS:FLOORS.slice(0,7)).some(f=>((x-V.x-f[0])/f[2])**2+((y-V.y-f[1])/f[3])**2<1)

 // Every step of walking: pictures come and go with distance, and the look follows the story.
 function sync(r){
  if(!V||r.land?.wild?.village!==V)return
  const d=Math.hypot(r.px-V.x,r.py-V.y);if(d<LOAD)load();else if(d>FREE&&cut)free()
  const s=stage(r),away=elderAway(r)
  if(s!==look||away!==gone)change(r,s,away)
 }
 function change(r,s,away){
  const old=look;look=s;gone=away;furnish()
  people(r.land.wild)
  r.land.forget?.(V.x-1700,V.y-1300,V.x+1700,V.y+1300)
  if(old!==s)repaintGround(r.land,(x,y)=>Math.abs(x-V.x)<1700&&Math.abs(y-V.y)<1200)
 }
 // The look has to be right before the first tile of a new map is laid out.
 function open(r){look=stage(r);gone=elderAway(r)}
 return {stage,yards,roads,clear,blocks,drawProp,shadow,ground,haze,sync,open,hides,near,floorAt,LOOP,curve,get at(){return V},get look(){return look},get elderAway(){return gone},refresh(r){change(r,look,gone)}}
})()
window.MonkeyVillage=MonkeyVillage
