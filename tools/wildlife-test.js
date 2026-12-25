// The wild animals of Map 1 (wildlife.js). Needs the server on port 8000: node tools/wildlife-test.js
const {chromium}=require('playwright')
let failed=0;const check=(name,ok,more='')=>{console.log((ok?'PASS ':'FAIL ')+name+(more?' · '+more:''));if(!ok)failed++}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),p=await(await b.newContext({viewport:{width:393,height:852},hasTouch:true,serviceWorkers:'block'})).newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://localhost:8000')+'/?nosplash#wild');await p.waitForFunction(()=>run?.travel&&Wildlife.herds,null,{timeout:60000});await p.waitForTimeout(1500)
 const o=await p.evaluate(()=>{
  requestAnimationFrame=()=>0;db.scenes=Object.keys(StoryScenes.SCENES);const r=run,m=r.land,out={},saved=JSON.stringify(localStorage)
  for(let i=0;i<39;i++)for(let j=0;j<39;j++){const k=i+','+j;if(!Wildlife.herds.has(k))Wildlife.herds.set(k,Wildlife.settle(m,i,j))}
  const all=[...Wildlife.herds.values()].filter(s=>s.kind),count={};for(const s of all)count[s.zone+' '+s.kind]=(count[s.zone+' '+s.kind]||0)+1
  out.count=count
  out.bad=all.filter(s=>s.all.some(a=>!a.perch&&(m.solid(a.x,a.y)||m.cellAt(a.x,a.y)==='path'||SunkWater.bankGap(a.x,a.y,60).d<20))).map(s=>[s.kind,s.x|0,s.y|0])
  const go=(s,dx,dy)=>{r.px=s.x+dx;r.py=s.y+dy;r.roamers=[];r.message='';Wildlife.tick(r,.016)}
  const pass=(s,step,n)=>{for(let k=0;k<n;k++){r.px+=step/30;r.time+=1/30;Wildlife.tick(r,1/30)}}
  const deer=all.filter(s=>s.kind==='deer');let s=deer[0]
  go(s,-190,0);pass(s,125,20);out.walk=s.all.map(a=>a.mood).join()          // walks up to about 105 away
  s=deer[1];go(s,-330,0);pass(s,300,22);out.run=s.all.map(a=>a.mood).join()
  s=deer[2];go(s,-200,0);out.before=Wildlife.near.length;Wildlife.scare(r);out.after=Wildlife.near.length+' '+s.all.map(a=>a.mood).join()
  s=all.find(s=>s.kind==='monkey'&&s.all[0].peach);const a=s.all[0];r.hp=stats.hp-30;go({x:a.x,y:a.y},-60,70);for(let k=0;k<90;k++){r.time+=1/30;Wildlife.tick(r,1/30)}
  const q=Wildlife.peaches[0];out.fell=!!q&&q.z<1;const hp=r.hp;if(q){r.px=q.x;r.py=q.y;Wildlife.tick(r,1/30)}out.heal=r.hp-hp;out.kept=a.mood
  out.saved=saved===JSON.stringify(localStorage)
  // Cost of a frame with animals about
  s=deer[3];go(s,-100,0);let t=performance.now();for(let k=0;k<600;k++){r.time+=.016;Wildlife.tick(r,.016)}out.tick=(performance.now()-t)/600
  return out
 })
 check('Every kind lives where it should',['forest deer','forest bird','forest monkey','snow hare','gorge pheasant','gorge panda'].every(k=>o.count[k]>0)&&!o.count['gorge deer'],JSON.stringify(o.count))
 check('Exactly two pandas',o.count['gorge panda']===2)
 check('Nobody stands in a road, in water or in a tree',!o.bad.length,JSON.stringify(o.bad.slice(0,5)))
 check('Deer stay when he walks near',/alert/.test(o.walk)&&!/flee|startled/.test(o.walk),o.walk)
 check('Deer bolt when he runs near',/flee/.test(o.run),o.run)
 check('A fight clears the animals',o.before>0&&/^0 (gone,?)+$/.test(o.after),o.before+' then '+o.after)
 check('The monkey drops a peach that heals 10',o.fell&&o.heal===10,o.heal+' '+o.kept)
 check('Nothing is saved',o.saved)
 check('Cheap to run',o.tick<1,o.tick.toFixed(3)+' ms a frame')
 check('No errors',!errors.length,errors.join(' | '));await b.close();process.exit(failed?1:0)
})()
