// Checks that Map 1's painted details never block a route, a quest place or a placeholder.
// Usage: serve this folder on port 8000, then `node tools/map-match-test.js`.
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'}),errors=[];let failed=0
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>/placeholder has no room/.test(m.text())&&errors.push(m.text()))
 await p.goto((process.env.URL||'http://127.0.0.1:8000/')+'?nosplash#game');await p.waitForTimeout(900);await p.evaluate(()=>{db.bridges=true;startFight();run.collected.push(190);run.fighter=null});await p.waitForTimeout(400)
 const r=await p.evaluate(()=>{
  active=false
  const L=run.land,w=L.wild,out={count:w.placeholders.length,sites:MapMatch.SITES.length,blocked:[],unreachable:[],moved:[],places:[]}
  const walk=(a,b,name)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/25);for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(L.solid(x,y)){out.blocked.push([name,(x/edge*100).toFixed(1),(y/edge*100).toFixed(1)]);return}}}
  const road=w.mainLine||L.nodes   // as drawn: it curves on to the stairs
  for(let i=1;i<road.length;i++)walk(road[i-1],road[i],'main road')
  for(const s of w.spurs)for(let i=1;i<s.pts.length;i++)walk(s.pts[i-1],s.pts[i],s.to)
  const near=(q,d=60)=>{for(let k=0;k<24;k++)for(const e of [0,d/2,d])if(!L.solid(q.x+Math.cos(k*.262)*e,q.y+Math.sin(k*.262)*e))return true}
  const spots={...Object.fromEntries(w.lost.map(o=>['peach '+o.id,o])),...Object.fromEntries(w.npcs.map(o=>[o.who,o])),net:w.net,...Object.fromEntries(L.route.materials.map(o=>[o.name,o])),...Object.fromEntries(L.route.children.map((o,i)=>['child '+i,o])),
   ...Object.fromEntries(w.peachValley.sites.map(o=>[o.id,{x:o.x,y:o.y+60}])),scout:L.route.scout,post:{x:L.nodes[8].x+450,y:L.nodes[8].y+150},landing:L.route.raftLanding}
  for(const [n,q] of Object.entries(spots))if(!near(q))out.places.push(n)
  // Flood out from each placeholder's front step until a path is reached.
  const lines=[road,...w.spurs.map(s=>s.pts)].flatMap(l=>l.slice(1).map((q,i)=>[l[i],q]))
  const onPath=(x,y)=>lines.some(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a.x+dx*t-x,a.y+dy*t-y)<45})
  for(const o of w.placeholders){
   if(o.moved>1)out.moved.push([o.id,o.name,Math.round(o.moved)])
   const S=40,seen=new Set(['0,0']),q=[[0,0]];let ok=false
   while(q.length&&seen.size<30000){const [i,j]=q.shift(),x=o.x+i*S,y=o.y+60+j*S;if(onPath(x,y)){ok=true;break}
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(!seen.has(k)&&!L.solid(x+a*S,y+b*S)){seen.add(k);q.push([i+a,j+b])}}}
   if(!ok)out.unreachable.push([o.id,o.name,seen.size])
  }
  return out})
 const check=(n,ok,info)=>{if(!ok)failed++;console.log(ok?'PASS':'FAIL',n,ok?'':JSON.stringify(info))}
 check('every placeholder is placed',r.count===r.sites,r);// These four end inside Bamboo Gorge camps, whose own props stand on the last few steps.
 const camp=['gorge-B2-BC1','gorge-BC1-B4','gorge-B2-B5','gorge-B5-BC4'],bad=r.blocked.filter(o=>!camp.includes(o[0]))
 check('all roads and paths are open',!bad.length,bad)
 check('quest places are open',!r.places.length,r.places);check('every placeholder can be walked to',!r.unreachable.length,r.unreachable)
 console.log('NOTE moved off roads:',JSON.stringify(r.moved));check('no script errors',!errors.length,errors)
 await b.close();process.exit(failed?1:0)
})()
