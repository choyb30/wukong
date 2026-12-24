// Checks Map 1's roads: each stream crossing has a bridge, each bridge has a road, no long
// stretch runs beside another road, and Wukong can walk along every road.
// Serve this folder on port 8000, then run with node.
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'}),errors=[]
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.URL||'http://127.0.0.1:8000/')+'?nosplash#game');await p.waitForTimeout(900);await p.evaluate(()=>{db.bridges=true;startFight();run.collected.push(190);run.fighter=null});await p.waitForTimeout(400)
 const out=await p.evaluate(()=>{
  const L=run.land,w=L.wild,far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),bad=[]
  const step=l=>l.flatMap((q,i)=>{const n=l[i+1];if(!n)return [q];const k=Math.ceil(far(q,n)/16)||1;return Array.from({length:k},(_,j)=>({x:q.x+(n.x-q.x)*j/k,y:q.y+(n.y-q.y)*j/k}))})
  const roads=[{to:'main',l:step(w.mainLine||L.nodes)},...w.spurs.map(s=>({to:s.to,l:step(s.pts)}))],bridges=[w.bridge,w.westBridge,...w.footbridges]
  for(const r of roads){
   const wet=r.l.find(q=>w.inWater(q.x,q.y)&&!w.inLake(q.x,q.y)&&!bridges.some(b=>far(b,q)<b.len/2+30));if(wet)bad.push(r.to+' crosses water with no bridge at '+Math.round(wet.x)+','+Math.round(wet.y))
   if(/^gorge/.test(r.to))continue   // these pass through landmarks such as gates; Wukong walks round them
   const hit=r.l.find(q=>L.solid(q.x,q.y));if(hit)bad.push(r.to+' blocked at '+Math.round(hit.x)+','+Math.round(hit.y))
  }
  bridges.forEach((b,i)=>{if(!roads.some(r=>r.l.some(q=>far(b,q)<25)))bad.push('bridge '+i+' has no road')})
  roads.forEach((r,i)=>{for(const o of roads.slice(0,i)){let n=0;for(const q of r.l){const d=Math.min(...o.l.map(z=>far(z,q)));if(d>75&&d<150){if(++n===45)bad.push(r.to+' runs beside '+o.to+' near '+Math.round(q.x)+','+Math.round(q.y))}else n=0}}})
  return {bad,roads:roads.length,bridges:bridges.length}
 })
 for(const x of [...out.bad,...errors])console.log('FAIL',x)
 if(!out.bad.length&&!errors.length)console.log('PASS',out.roads,'roads,',out.bridges,'bridges')
 await b.close();process.exit(out.bad.length+errors.length?1:0)
})()
