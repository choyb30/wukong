// Havoc's seal: five bridges closed on a new save, no other way over the river, open after the raft and on older saves.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 const errors=[]
 async function start(save){
  const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(s=>{if(s&&!localStorage.wukong1)localStorage.wukong1=JSON.stringify(s)},save)
  await p.goto(base+'?nosplash#game');await p.waitForTimeout(1200);await p.evaluate(()=>startFight());await p.waitForFunction(()=>run?.land?.wild&&run.travel);await p.waitForTimeout(500)
  await p.evaluate(()=>{active=false})
  return p
 }
 // Walks straight over every river bridge from the south and says which ones let Wukong through.
 const cross=p=>p.evaluate(()=>{
  const r=run,out=[],list=BridgeSeal.seals(r.land.wild),keep={px:r.px,py:r.py,roamers:r.roamers};r.roamers=[]
  for(const {b,ux,uy} of list){
   r.px=b.x+ux*(b.len/2-4);r.py=b.y+uy*(b.len/2-4)
   for(let i=0;i<150;i++){const px=r.px,py=r.py;explore(r,1/30,-ux,-uy);if(!r.travel)break}
   out.push((r.px-b.x)*ux+(r.py-b.y)*uy<-b.len/2+30)
  }
  Object.assign(r,keep);return out
 })
 let p=await start()
 assert.deepEqual(await cross(p),[false,false,false,false,false],'a new save must find all five bridges closed')
 assert.equal(await p.evaluate(()=>!!db.bridges),false)
 // Flood fill from the start: nothing north of the river may be reached while the seals stand.
 const flood=await p.evaluate(()=>{
  const w=run.land.wild,G=42,n=Math.ceil(28000/G),seen=new Uint8Array(n*n),todo=[[Math.round(run.px/G),Math.round(run.py/G)]];let cells=0,bad=null
  while(todo.length&&!bad){
   const [i,j]=todo.pop(),x=i*G,y=j*G
   if(i<0||j<0||i>=n||j>=n||seen[j*n+i]||clampX(x)!==x||clampY(y)!==y)continue;seen[j*n+i]=1
   const line=SunkWater.nearest(w.riverLine,x,y).y
   if(y>line+1400)  {todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);continue}   // open country, away from the water
   if(BridgeSeal.solid(x,y)||w.inRiver(x,y,SunkWater.block)&&run.land.solid(x,y))continue
   cells++;if(y<line-170)bad=[x,y]
   todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])
  }
  return {cells,bad}
 })
 assert.equal(flood.bad,null,'reached the north bank at '+flood.bad);assert(flood.cells>1000)
 if(process.env.SHOTS){
  const snap=async(name,setup,wait=1500)=>{await p.evaluate(setup);await p.evaluate(()=>{active=true;requestAnimationFrame(frame)}).catch(()=>{});await p.waitForTimeout(wait);await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
  await snap('seal-main',()=>{const s=BridgeSeal.seals(run.land.wild)[0];run.px=s.x+s.ux*62;run.py=s.y+s.uy*62},3500)
  await snap('seal-west',()=>{const s=BridgeSeal.seals(run.land.wild)[1];run.px=s.x+s.ux*62;run.py=s.y+s.uy*62},5000)
  await snap('seal-east',()=>{const s=BridgeSeal.seals(run.land.wild)[4];run.px=s.x+s.ux*62;run.py=s.y+s.uy*62},5000)
  await snap('seal-cracked',()=>{const s=BridgeSeal.seals(run.land.wild)[0];run.px=s.x+s.ux*62;run.py=s.y+s.uy*62;const f=db.fighter;Fighter.camps.forEach(o=>{f.cleared[o.id]=true;f.materials.push(o.item)})},5000)
  await p.evaluate(()=>{const s=BridgeSeal.seals(run.land.wild)[0];run.px=s.x+s.ux*90;run.py=s.y+s.uy*90;db.fighter.built=true})
  await p.waitForFunction(()=>db.bridges);await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOTS+'/seal-breaking.png'});await p.waitForTimeout(3500);await p.evaluate(()=>{active=false})
 }
 await p.evaluate(()=>{db.fighter.built=true;run.time+=1;explore(run,1/30,0,0)});await p.evaluate(()=>{for(let i=0;i<100;i++)explore(run,1/30,0,0)})
 assert.equal(await p.evaluate(()=>db.bridges),true);assert(await p.evaluate(()=>JSON.parse(localStorage.wukong1).bridges))
 assert.deepEqual(await cross(p),[true,true,true,true,true],'launching the raft must open all five')
 await p.context().close()
 // Older saves: a quest save past the raft, and a camp save standing on the north bank.
 for(const cp of [{world:4,level:0,wave:4,px:12000,py:12000,hp:100,collected:[112],power:1,speed:1},{world:4,level:0,fighter:true,wave:2,px:14490,py:14600,hp:100,collected:[],power:1,speed:1}]){
  p=await start({version:2,tasks:['Drink water'],goals:[8,2200,140,250,70],days:{},wins:0,ravine:{done:true},checkpoint:cp,fighter:cp.fighter?{}:undefined})
  await p.evaluate(()=>explore(run,1/30,0,0));assert.equal(await p.evaluate(()=>db.bridges),true,'an older save that has crossed stays open');await p.context().close()
 }
 assert.deepEqual(errors,[]);console.log('PASS seal: five bridges closed, no way round ('+flood.cells+' spots checked), raft opens them, older saves stay open')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
