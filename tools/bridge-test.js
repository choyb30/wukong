// Checks that every Map 1 bridge can be crossed and stands square to its water, and that
// the river blocks Wukong beside it. Serve this folder on port 8000, then run with node.
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'}),errors=[]
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.URL||'http://127.0.0.1:8000/')+'?nosplash#game');await p.waitForTimeout(900);await p.evaluate(()=>{db.bridges=true;startFight()});await p.waitForTimeout(400)
 const rows=await p.evaluate(()=>{
  const L=run.land,w=L.wild
  return [['main',w.bridge],['west',w.westBridge],...w.footbridges.map((q,i)=>['foot'+i,q])].map(([name,q])=>{
   const c=Math.cos(q.a),s=Math.sin(q.a),river=w.inRiver(q.x,q.y);let open=true
   for(let t=-q.len/2-60;t<=q.len/2+60;t+=6)for(const o of [-20,0,20])if(L.solid(q.x+c*t-s*o,q.y+s*t+c*o))open=false
   const n=river?SunkWater.nearest(w.riverLine,q.x,q.y):null
   return {name,open,square:!n||Math.abs(n.u*c+n.v*s)<.1,wet:!river||[-150,150].every(o=>L.solid(q.x-s*o,q.y+c*o))}
  })})
 let bad=errors.length;for(const r of rows){const ok=r.open&&r.square&&r.wet;if(!ok)bad++;console.log(ok?'PASS':'FAIL',r.name,ok?'':JSON.stringify(r))}
 console.log(errors.length?'FAIL '+errors:'PASS no script errors');await b.close();process.exit(bad?1:0)
})()
