// Havoc's spell on the river bridges. Until the raft is launched, every bridge over the Jade River is
// closed by glowing chains and a paper seal, the look Hayden chose from the cutscene. The cutscene uses this
// drawing too (scene). Beating all four foothill camps cracks it; launching the raft breaks it.
// Saves that have already been across stay open (db.bridges). Paper: tools/make-seal-paper.js.
const BridgeSeal=(()=>{
 // BRIDGE SEAL TUNING
 const CHAINS=[[-62,-58,62,34],[62,-58,-62,34],[-62,-10,62,-14]]   // from and to, on a bridge 118 wide
 const LINKS=13                   // links in a chain
 const THICK=20                   // how deep the closed line is to walk into
 const WHERE=.2                   // how far down the bridge Wukong is stopped: 0 is the middle, .5 the south end
 const WARN=78                    // how close Wukong gets before the message shows
 const BREAK=2.4                  // seconds the seal takes to shatter
 const TEXT={closed:'Havoc’s spell seals the bridge · Beat his four camps to weaken it',cracked:'The spell is cracking · Launch the raft to break it',broken:'Havoc’s spell is broken · The bridges are open'}
 const paper=SeaMemory.image();paper.src='art/bridge-seal.webp'
 let list=[],listed=null,shut=null,breakAt=null,told=0
 const river=(w,x,y)=>SunkWater.nearest(w.riverLine,x,y).y
 const north=(w,o)=>o.y<river(w,o.x,o.y)-60
 const here=r=>!!(r?.land?.id===0&&r.land.wild?.riverLine&&r.land.wild.forts&&!r.ravine)

 // The seals of this map: one on each bridge that crosses the river itself, not the small streams.
 function seals(w){
  if(listed===w)return list
  listed=w
  list=[w.bridge,w.westBridge,...w.footbridges].filter(b=>b&&Math.abs(river(w,b.x,b.y)-b.y)<60).map(b=>{
   const s=Math.sin(b.a)<0?-1:1,ux=Math.cos(b.a)*s,uy=Math.sin(b.a)*s
   return {b,ux,uy,x:b.x+ux*b.len*WHERE,y:b.y+uy*b.len*WHERE}
  })
  return list
 }
 // Has this save been over the river, or past the raft?
 function crossed(r){
  if(db.wins>0||db.fighter?.built||has(112))return true
  const story=r.fighter?db.alternateStory:null,wave=r.fighter?(story&&!story.fighter?story.wave||0:0):r.wave
  if(wave>=2||story?.collected?.includes(112))return true
  const w=r.land.wild
  return north(w,{x:r.px,y:r.py})||r.land.shrines.some(t=>r.collected.includes(t.id)&&north(w,t))
 }
 function closed(r){
  if(freeMode||mountainReplay||!here(r)||db.bridges)return false
  if(!crossed(r))return true
  db.bridges=true
  if(shut==='closed'){breakAt=null;shut='breaking'}   // it was closed a moment ago: show it shatter
  persist();return false
 }
 function solid(x,y){
  const r=run
  if(shut!=='closed'||!here(r))return false
  return seals(r.land.wild).some(s=>{const dx=x-s.x,dy=y-s.y;return Math.abs(dx*s.ux+dy*s.uy)<THICK&&Math.abs(dx*s.uy-dy*s.ux)<s.b.w/2+30})
 }
 // Called once a frame while walking.
 function tick(r){
  if(closed(r)){
   shut='closed'
   const s=seals(r.land.wild).find(s=>Math.hypot(r.px-s.x,r.py-s.y)<WARN)
   if(!s)return
   if(r.travel?.auto){r.travel.auto=false;r.travel.path=null}
   if(r.time-told>4||r.time<told){told=r.time;r.message=TEXT[Fighter.ready(db.fighter||Fighter.normalize())?'cracked':'closed'];r.notice=r.time+3.5}
  }else if(shut==='breaking'){
   if(breakAt===null){breakAt=r.time;r.message=TEXT.broken;r.notice=r.time+4}
   if(r.time-breakAt>BREAK||r.time<breakAt)shut=null
  }else shut=null
 }
 const mix=(a,b,t)=>a+(b-a)*t
 // The seal, centred on (x,y), the middle of the bridge. amount 0 to 1 lays the chains on, link by link.
 // crack 0 to 1 snaps the middle chain and tears the paper. gone 0 to 1 blows it all apart.
 function seal(c,x,y,amount,time,crack=0,gone=0,size=1){
  if(amount<=0||gone>=1)return
  const flick=crack?1-crack*(.16+.16*Math.sin(time*11)*Math.sin(time*4.7)):1,left=1-gone
  c.save();c.translate(x,y);c.scale(size,size);c.globalAlpha=amount*flick*left
  const mist=c.createRadialGradient(0,0,8,0,0,95);mist.addColorStop(0,'#c0141499');mist.addColorStop(1,'#5a000000');c.fillStyle=mist;c.fillRect(-95,-95,190,190)
  c.globalAlpha=amount*left
  for(const [row,[a,b,d,e]] of CHAINS.entries()){
   const turn=Math.atan2(e-b,d-a),last=Math.floor(LINKS*amount),snap=row===2?crack:0
   for(let i=0;i<=last;i++){
    const k=i/LINKS,side=k<.5?-1:1
    let px=mix(a,d,k),py=mix(b,e,k)+Math.sin(k*Math.PI)*9,spin=turn
    if(snap){const near=1-Math.abs(k-.5)*2;if(near>.72)continue;py+=snap*near*24;px+=side*snap*near*7;spin+=side*snap*near*.9}   // the broken ends hang down
    if(gone){const out=gone*(46+i*37%31);px+=(px/62)*out;py+=(py/40)*out*.7+gone*gone*70-gone*26;spin+=gone*(i%2?5:-4)}
    c.save();c.translate(px,py);c.rotate(spin);c.lineWidth=2.6;c.strokeStyle='#2a0708';c.beginPath();c.ellipse(0,0,6.4,i%2?1.6:3.9,0,0,7);c.stroke()
    c.lineWidth=1.3;c.strokeStyle=i%2?'#ff7a4a':'#d3311f';c.stroke();c.restore()
   }
  }
  const beat=1+Math.sin(time*4)*.04;c.scale(beat,beat);c.translate(0,-12)
  if(paper.naturalWidth){
   if(crack||gone)for(const side of [-1,1]){
    // Torn down the middle: the two halves lean apart, then fly off.
    c.save();c.translate(side*(crack*2.6+gone*34),gone*gone*52-gone*20);c.rotate(side*(crack*.09+gone*1.1));c.beginPath();c.moveTo(side*31,-42)
    for(const [u,v] of [[1,-42],[2,-25],[-2,-14],[3,-3],[-3,8],[2,18],[-1,26],[0,42]])c.lineTo(u,v)
    c.lineTo(side*31,42);c.closePath();c.clip();c.drawImage(paper,-31,-42,62,84);c.restore()
   }else c.drawImage(paper,-31,-42,62,84)
  }
  if(gone)for(let i=0;i<18;i++){const t=i*2.399,d=gone*(40+i*29%60);c.globalAlpha=left;c.fillStyle=i%3?'#ff9a52':'#ffe0a0';c.beginPath();c.arc(Math.cos(t)*d,Math.sin(t)*d*.7-gone*30,1.2+i%3*.5,0,7);c.fill()}
  c.restore()
 }
 // Drawn flat on the bridge, before Wukong.
 function draw(c,r,cy){
  if(!shut||!here(r))return
  const gone=shut==='breaking'?breakAt===null?0:Math.min(1,(r.time-breakAt)/BREAK):0
  const crack=shut==='breaking'||Fighter.ready(db.fighter||Fighter.normalize())?1:0
  for(const {b} of seals(r.land.wild)){
   const x=b.x-r.px+200,y=b.y-r.py+cy
   if(x<-gameHUD.wing-150||x>550+gameHUD.wing||y<-110||y>gameHUD.height+110)continue
   seal(c,x,y,1,r.time,crack,gone,b.w/118)
  }
 }
 // For the story scenes: x and y are the middle of the bridge on screen.
 const scene=(c,x,y,amount,time,crack=0,gone=0)=>seal(c,x,y,Math.max(0,Math.min(1,amount)),time,crack,gone)
 return {solid,tick,draw,scene,seals,closed}
})()
window.BridgeSeal=BridgeSeal
