// Isolated Stage fixtures. Run from a local HTTP origin.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:60000})
  await p.evaluate(()=>Promise.all(FortArt.images.map(i=>i.decode())))
  const result=await p.evaluate(()=>{
   startFight();active=false
   const r=run,m=r.land,w=m.wild
   const required=[['fire','lean','spikes','rope'],['sentry','pot','store','tent'],['stairs','gate','forge','wheel','hoist','tower'],['banner','cage','hall','brazier','tower','gate']]
   let checked=0
   for(const o of w.forts){
    const kinds=new Set(o.pieces.map(e=>e.key))
    for(const key of required[o.id])if(!kinds.has(key))throw Error('Missing '+key)
    for(const path of w.spurs){
     const n=path.pts.indexOf(o)
     if(n<0)continue
     for(const v of [path.pts[n-1],path.pts[n+1]])if(v){
      checked++
      const a=Math.atan2(v.y-o.y,v.x-o.x),dx=Math.cos(a),dy=Math.sin(a)
      for(let d=0;d<440;d+=6)if(m.solid(o.x+d*dx,o.y+d*dy))throw Error(o.name+' blocked at '+d)
      for(const prop of o.pieces){
       const circle=[]
       FortArt.blocks(prop,circle)
       for(const v of circle){
        const x=v.x-o.x,y=v.y-o.y
        if(dx*x+dy*y>0&&Math.abs(dy*x-dx*y)<v.r+21)throw Error(o.name+' too close to '+prop.key)
       }
      }
     }
    }
   }
   const sprites=Object.keys(FortArt.sizes).map(unit=>FortArt.body(unit))
   if(sprites.some(u=>!u?.mesh.cells.length))throw Error('Missing mesh')
   const o=w.forts[0],spike=o.spikes[0]
   r.px=o.x;r.py=o.y+95;step(.02)
   const before=spike.brokenAt
   const f=r.foes[0];f.x=spike.x;f.y=spike.y
   magicHit(f,2,true)
   if(before!=null||spike.brokenAt==null)throw Error('spike impact')
   return [checked,new Set(sprites.map(u=>u.tile)).size]
  })
  assert.deepEqual(result,[9,13]) // 8 foothill units + 5 Peach Valley units
  console.log('PASS nine clear approaches, four camp layouts, eight separate animated meshes and breakable spikes')
  await p.evaluate(()=>{
   const s=freshSave()
   s.fighter={cleared:[true,true,true,true],materials:Fighter.camps.map(o=>o.item)}
   s.checkpoint={level:0,world:4,wave:9,hp:78,fighter:true,collected:[99]}
   localStorage.wukong1=JSON.stringify(s)
  })
  await p.reload()
  await p.evaluate(()=>{startFight();satchel.open()})
  await p.locator('#satchelHost nav button').last().tap()
  const icons=await p.locator('#satchelHost .item[data-key^="fort"] .art').evaluateAll(els=>els.map(e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e).backgroundPosition]))
  assert.equal(icons.length,4)
  assert(icons.every(a=>a[0].includes('fort-details.webp')))
  assert.equal(new Set(icons.map(a=>a[1])).size,4)
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/materials.png'})
  console.log('PASS four different raft icons in the Quest tab after reload')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
