// Geometry and mid-battle checkpoint regressions. Run after serving Wukong/.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({serviceWorkers:'block'}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  console.log(await p.evaluate(()=>{
   startFight();active=false
   const r=run,m=r.land,w=m.wild,k=m.route
   function check(test,msg){if(!test)throw Error(msg)}
   let samples=0
   function walk(label,pts,sides=[-18,0,18]){
    for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i],length=dist(a,b)
     if(!length)continue
     const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length,n=Math.ceil(length/12)
     for(let j=0;j<=n;j++)for(const side of sides){
      const x=a.x+dx*length*j/n-dy*side,y=a.y+dy*length*j/n+dx*side
      if(m.solid(x,y))throw Error(label+' blocked at '+x+', '+y)
      samples++
     }
    }
   }
   check(firstMap.biomes.length===6&&w.stairs.length===5,'mountain layout')
   walk('main trail',m.nodes)
   for(const sp of w.spurs)walk(sp.to,sp.pts)
   for(const pts of k.raftPaths)walk('raft',pts)
   for(const s of w.stairs)walk('stairs',[-1,1].map(j=>({
    x:s.x+j*s.len/2*Math.cos(s.a),y:s.y+j*s.len/2*Math.sin(s.a)
   })),[-30,0,30])
   for(const o of [...r.stops,...k.offers,...w.lost,...w.npcs,...m.peaches,...w.lanterns,w.net])
    check(!m.solid(o.x,o.y),'blocked interaction '+o.x+', '+o.y)
   r.wave=3;r.collected=[99,103];r.px=w.village.x;r.py=w.village.y;r.travel={auto:true}
   check(mission(r).route===k.eastern,'expected Eastern Ford')
   let wet=false
   for(let i=0;i<1100&&r.travel?.auto;i++){
    explore(r,.033,0,0)
    if(w.inWater(r.px,r.py,60)){
     check(Math.abs(r.px-w.fords.find(t=>t.to==='shortcut').crossing.x)<220,'detour to bridge')
     wet=true
    }
   }
   check(wet&&inReach(r,w.falls,270),'ford to pool')
   r.wave=6;r.collected=[99,106];r.px=k.gate.x;r.py=k.gate.y
   mountainTime.set('dusk');missionTick(r,.02)
   check(r.action==='Wait until third watch','early entry')
   missionAction(r)
   check(thirdWatch()&&r.action==='Knock three times','wait until midnight')
   return {samples,spurs:w.spurs.length,ford:true,thirdWatch:true}
  }))
  // Exercise an occupied summon slot and a reload during the second wave.
  const forest=await p.evaluate(()=>{
   const r=run,n=r.land.nodes[4]
   r.wave=4;r.collected=[99,104];r.px=n.x;r.py=n.y
   engage(r,n,false)
   r.foes=[{...n.pack[1],seed:12,called:true}]
   r.summoned=true
   step(.02)
   const s=JSON.parse(localStorage.wukong1)
   return [s.version,s.checkpoint.world,s.checkpoint.wave,has(115),s.checkpoint.survivors.filter(Boolean).length]
  })
  assert.deepEqual(forest,[2,4,4,true,3])
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>{
   startFight();active=false
   const r=run,n=goal(r)
   engage(r,n,false);step(.02)
   return [r.wave,r.foes.length,has(115)]
  }),[5,3,true])
  const boss=await p.evaluate(()=>{
   const r=run,n=r.land.nodes[9]
   r.wave=9;r.collected=[99,109];r.px=n.x;r.py=n.y+85
   engage(r,n,false)
   r.foes=[n.pack[0],n.pack[6]]
   r.foes[0].hp=Math.floor(r.foes[0].max/2)
   step(.02);step(.02);paint()
   const phase=r.foes.find(f=>f.featured).phase2
   withdraw(r,n)
   return [phase,db.checkpoint.wave,db.checkpoint.survivors.filter(Boolean).length]
  })
  assert.deepEqual(boss,[true,9,3])
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>{
   startFight();active=false
   const r=run
   engage(r,goal(r),false);step(.02)
   return [r.foes.find(f=>f.featured).phase2,r.foes.length,r.bursts.length]
  }),[true,3,0])
  assert.deepEqual(errors,[])
  console.log('PASS passages, Eastern Ford, third watch, forest checkpoint and boss retreat')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
