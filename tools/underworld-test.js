// The Underworld's layout: no place is blocked, there is a way between places and he can walk it with the real collisions,
// and nobody gets off the map. Needs the server on port 8000. About 15 seconds.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await(await b.newContext({viewport:{width:390,height:844}})).newPage()
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(200000)
await p.goto('http://127.0.0.1:8000/?nosplash#underworld');await p.waitForFunction(()=>typeof run!=='undefined'&&run?.subzone==='underworld');await p.waitForFunction(()=>Underworld.ready())
const q=await p.evaluate(()=>{active=false;const L=UnderworldMap.PLACES,bad=[],r=run;let worst=0,slow=0,total=0
 for(const o of L)if(Underworld.solid(o.at[0]*12,o.at[1]*12))bad.push(['blocked',o.id])
 for(let i=0;i<L.length;i++){const a=L[i],o=L[(i*17+5)%L.length];if(a===o)continue
  Underworld.place(r,{x:a.at[0]*12,y:a.at[1]*12});r.under={goal:'x',point:{x:o.at[0]*12,y:o.at[1]*12},name:o.name}
  const t=performance.now(),w=Underworld.route({x:r.px,y:r.py},r.under.point);slow=Math.max(slow,performance.now()-t);if(!w){bad.push(['no way',a.id,o.id]);continue}
  let len=0;w.forEach((q,k)=>k&&(len+=Math.hypot(q.x-w[k-1].x,q.y-w[k-1].y)));total+=len
  // by hand, at running speed, through real collisions
  let k=0,n=0;while(k<w.length&&n<9000){const q=w[k],d=Math.hypot(q.x-r.px,q.y-r.py);if(d<40){k++;continue}slideStep(r,Math.atan2(q.y-r.py,q.x-r.px),Math.min(10,d),WALK_TURNS);n++}
  if(k<w.length)bad.push(['stuck',a.id,o.id,Math.round(r.px/12),Math.round(r.py/12)])
 }
 r.travel.auto=false
 // the border
 const out=[];for(const o of L){for(let q=0;q<8;q++){Underworld.place(r,{x:o.at[0]*12,y:o.at[1]*12});for(let n=0;n<2600;n++)slideStep(r,q*.785,10,WALK_TURNS);if(r.px<150||r.py<150||r.px>20850||r.py>20850)out.push([o.id,q])}}
 return {bad,slowRoute:Math.round(slow),km:total/12000|0,out,all:L.length}})
console.log(JSON.stringify(q));assert.equal(errors.length,0);assert.deepEqual(q.bad,[]);assert.deepEqual(q.out,[]);console.log('Underworld: '+q.all+' places, '+q.km+' km walked')
await b.close()})()
