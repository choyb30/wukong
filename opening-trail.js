// The start of Map 1: how a new player finds the first camp without being led by the hand (Hayden, 2026-12-24).
// Havoc walks off down the west road in the opening scene (seal, in story-scenes.js). His deep footprints, the toys the
// little ones dropped, two places his men left smoking and the black smoke over the camp all lead to Smoldering Foothill.
// The first gust of the Guiding wind blows by itself. All of it is gone once the first camp is beaten.
// Nothing here is saved, and only what is on screen is drawn. Art: tools/pack-trail-signs.py, the ball tools/make-bamboo-ball.js.
const OpeningTrail=(()=>{
 // OPENING TRAIL TUNING (distances in world units; the phone screen is 400 wide, Wukong runs at about 210 to 330 a second)
 const STRIDE=58                 // between two of Havoc's footprints
 const PRINT=28,PRINT_DARK=.62    // length of a print, and how dark it is
 const JOINS=130                 // how far down the road he starts walking on it
 const PLUME=[-151,-75]          // the camp's smoke rises here, measured from the middle of the camp (its big fire)
 const PLUME_TALL=440,PLUME_DRIFT=930,PLUME_PUFFS=20,PLUME_SIZE=105,PLUME_DARK=.8   // it leans east, towards the player
 const FIRST_WIND=1.2            // seconds after the scene before the wind blows by itself
 const FOG=1100                  // how much of the map clears either side of the road to the camp
 // What lies by the road: [what, how far along the road, how far to its left (minus: right) for someone walking west, height, smoke height]
 const SIGNS=[['ball',112,44,22],['flag',520,-50,44],
  ['cart',1040,-96,76,230],['peach',985,-50,17],['peach',1010,-38,15],['peach',1092,-46,17],
  ['ball',1640,46,20],['camp',2230,-104,88,170],['flag',2860,52,42]]
 // ========================
 const RECT={cart:[0,0,183,127],camp:[187,0,200,180],flag:[391,0,86,110],peach:[481,0,63,60],ball:[548,0,72,72]}
 const art=SeaMemory.image()
 let made=null,puff=null,boot=null,burn=null
 const load=()=>{if(!art.src)art.src='art/trail-signs2.webp'}
 // The road from the start to the first camp, and everything on it. Worked out once per map.
 function plan(w){
  if(made?.w===w)return made
  const road=w.fortRoad.slice(0,w.fortRoad.indexOf(w.forts[0])+1),legs=[];let all=0
  for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],d=Math.hypot(b.x-a.x,b.y-a.y);legs.push({a,ux:(b.x-a.x)/d,uy:(b.y-a.y)/d,from:all,d});all+=d}
  const at=(s,off=0)=>{const l=legs.findLast(l=>s>=l.from)||legs[0],k=s-l.from;return {x:l.a.x+l.ux*k+l.uy*off,y:l.a.y+l.uy*k-l.ux*off,a:Math.atan2(l.uy,l.ux)}}
  const prints=[];for(let s=JOINS,i=0;s<all-300;s+=STRIDE,i++)prints.push({...at(s+(i*37%11)-5,i%2?11:-11),left:i%2,s})
  const signs=SIGNS.map(([n,s,off,size,smoke])=>({n,s,size,smoke,...at(s,off)}))
  return made={w,road,prints,signs,at,all,plume:{x:w.forts[0].x+PLUME[0],y:w.forts[0].y+PLUME[1]}}
 }
 // Shown until the first camp falls, once the scene has been seen. r.signs is set by the scene: how far Havoc has walked.
 const scene=()=>window.StoryScenes?.id==='seal'
 const on=r=>!!(r?.fighter&&r.land?.wild?.forts&&r.land.id===0&&!r.subzone&&!r.hall&&!r.ravine&&!r.mini&&Fighter.index(r.fighter)===0&&(r.signs!==undefined||!scene()&&(db.scenes||[]).includes('seal')))
 function stampPuff(){
  puff=SeaMemory.canvas();puff.width=puff.height=96;const g=puff.getContext('2d')
  for(const [x,y,R] of [[48,50,44],[34,42,26],[62,40,27],[50,62,28]]){const l=g.createRadialGradient(x,y,0,x,y,R);l.addColorStop(0,'#1f1b1ad0');l.addColorStop(.55,'#2a242388');l.addColorStop(1,'#2a242300');g.fillStyle=l;g.fillRect(0,0,96,96)}
 }
 // Trodden, blackened ground under what they burnt.
 function stampBurn(){
  burn=SeaMemory.canvas();burn.width=160;burn.height=96;const g=burn.getContext('2d');g.scale(1,.6)
  for(const [x,y,R,col] of [[80,80,78,'#8a6238'],[62,74,50,'#3a281a'],[98,86,46,'#3a281a'],[82,66,40,'#1e1510']]){const l=g.createRadialGradient(x,y,0,x,y,R);l.addColorStop(0,col+'c0');l.addColorStop(.5,col+'80');l.addColorStop(1,col+'00');g.fillStyle=l;g.fillRect(0,0,160,160)}
 }
 // One heavy boot, toe to the right: a dark hollow with a pale rim of pushed-up earth.
 function stampBoot(){
  boot=SeaMemory.canvas();boot.width=96;boot.height=56;const g=boot.getContext('2d')
  const sole=(grow)=>{g.beginPath();g.ellipse(60,28,26+grow,15+grow,0,0,7);g.fill();g.beginPath();g.ellipse(22,28,14+grow,12+grow,0,0,7);g.fill()}
  g.fillStyle='#fff0c855';g.translate(0,3);sole(4);g.translate(0,-3);g.fillStyle='#7a522c66';sole(2.5);g.fillStyle='#4a2e18';sole(0)
  g.fillStyle='#7a522c88';for(const x of [48,60,72])g.fillRect(x-1.5,17,3,22)
 }
 function smoke(g,x,y,t,tall,drift,size,n,dark){
  for(let i=0;i<n;i++){
   const k=((t*(tall>300?.055:.12)+i/n)%1+1)%1,R=size*(.22+k*.95),a=dark*Math.min(1,k*8)*(1-k)**.7,X=x+drift*k**1.5+Math.sin(k*7+i*1.9)*size*.16,Y=y-tall*k
   if(a<.03||X<-gameHUD.wing-R||X>400+gameHUD.wing+R||Y<-R||Y>gameHUD.height+R)continue
   g.globalAlpha=a;g.drawImage(puff,X-R,Y-R,2*R,2*R)
  }
 }
 // Called twice a frame by propsView: once for what lies behind Wukong, once for what is in front of him.
 function draw(g,r,cy,h,front){
  wind(r,front)
  if(!on(r))return
  load();if(!puff){stampPuff();stampBoot();stampBurn()}
  const p=plan(r.land.wild),ox=200-r.px,oy=cy-r.py,L=-gameHUD.wing,R=400+gameHUD.wing,t=r.fxTime||r.time||0,far=r.signs??Infinity,playing=scene()
  const seen=(x,y,pad)=>x>L-pad&&x<R+pad&&y>-pad&&y<h+pad
  g.save()
  if(!front)for(const o of p.prints){
   const x=o.x+ox,y=o.y+oy;if(o.s>far||!seen(x,y,30))continue
   g.save();g.globalAlpha=PRINT_DARK;g.translate(x,y);g.scale(1,.8);g.rotate(o.a+(o.left?.13:-.13));g.drawImage(boot,-PRINT/2,-PRINT*.29,PRINT,PRINT*.58);g.restore()
  }
  if(!front)for(const o of p.signs)if(o.smoke&&o.s<=far){const x=o.x+ox,y=o.y+oy-o.size*.3;if(seen(x,y,130))g.drawImage(burn,x-o.size*1.25,y-o.size*.75,o.size*2.5,o.size*1.5)}
  if(art.naturalWidth)for(const o of p.signs){
   if((o.y>r.py)!==!!front||o.s>far||playing&&o.s<300)continue   // the first ball is still being played with
   const x=o.x+ox,y=o.y+oy;if(seen(x,y,120))thing(g,o.n,x,y,o.size)
  }
  if(front){
   for(const o of p.signs)if(o.smoke&&o.s<=far){const x=o.x+ox,y=o.y+oy-o.size*.45;if(seen(x,y,o.smoke+90))smoke(g,x,y,t+o.s,o.smoke,o.smoke*.6,38,12,.85)}
   const x=p.plume.x+ox,y=p.plume.y+oy
   if(x>L-PLUME_DRIFT-PLUME_SIZE&&x<R+PLUME_SIZE&&y>-PLUME_SIZE&&y<h+PLUME_TALL+PLUME_SIZE)smoke(g,x,y,t,PLUME_TALL,PLUME_DRIFT,PLUME_SIZE,PLUME_PUFFS,PLUME_DARK)
  }
  g.restore()
 }
 // Feet at (x, y). Also draws the ball in the scene.
 function thing(g,n,x,y,size,turn=0){
  load();if(!art.naturalWidth)return
  const [sx,sy,w,h]=RECT[n],k=size/h
  g.fillStyle='#2a1c1038';g.beginPath();g.ellipse(x,y-size*(n==='camp'?.42:.04),w*k*(n==='flag'?.3:.5),n==='camp'?size*.5:Math.max(3,size*.13),0,0,7);if(n!=='camp')g.fill()
  if(turn){g.save();g.translate(x,y-size/2);g.rotate(turn);g.drawImage(art,sx,sy,w,h,-w*k/2,-size/2,w*k,size);g.restore()}
  else g.drawImage(art,sx,sy,w,h,x-w*k/2,y-size,w*k,size)
 }
 function solid(x,y){
  const r=run;if(made?.w!==r?.land?.wild||!on(r))return false
  return made.signs.some(o=>o.smoke&&Math.abs(x-o.x)<o.size*.62&&y<o.y+8&&y>o.y-o.size*.62)
 }
 // The free gust, once, when the player has the controls after the scene.
 function wind(r,front){
  if(front||!r.firstWind||!active||!r.travel||r.travel.full||scene())return
  if(r.firstWind===true)r.firstWind=r.time+FIRST_WIND
  else if(r.time>=r.firstWind){r.firstWind=0;if(!r.wind)GuidingWind.blow(r,true)}
 }
 // The scene is over, or was skipped: the way is open on the map, and the wind is ready.
 function begin(r){
  const p=plan(r.land.wild),pts=[];for(let s=0;s<p.all;s+=400)pts.push(p.at(s));pts.push(r.land.wild.forts[0])
  r.signs=Infinity;r.firstWind=true;BirdMap.uncover(r,pts,FOG)
 }
 return {draw,thing,solid,begin,plan,on,load}
})()
window.OpeningTrail=OpeningTrail
