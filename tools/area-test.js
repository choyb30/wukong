// Check the three optional groups independently of the ten story encounters.
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
  console.log(await page.evaluate(()=>{
   startFight();active=false
   const r=run,k=r.land.route,check=(ok,msg)=>{if(!ok)throw Error(msg)}
   r.collected.push(100,110);r.land.nodes[0].pack=[]
   roamTick(r,0)
   const groups=r.roamers.filter(p=>p.name)
   check(groups.length===3,'group count')
   return groups.map((p,i)=>{
    if(i===1)r.collected.push(111)
    if(i===2)r.wave=1
    const wave=r.wave,goalBefore=mission(r).label
    r.px=p.cx;r.py=p.cy
    const route=k.openingPaths[i]
    for(let j=0;j<250;j++){
     r.fxTime=j*.033;roamTick(r,.033)
     for(const f of p.foes){
      check(!r.land.solid(f.x,f.y),'solid')
      for(const g of p.foes)check(g===f||dist(f,g)>54,'overlap')
      for(let u=1;u<route.length;u++){
       const a=route[u-1],b=route[u],x=b.x-a.x,y=b.y-a.y
       const t=Math.max(0,Math.min(1,((f.x-a.x)*x+(f.y-a.y)*y)/(x*x+y*y||1)))
       check(Math.hypot(f.x-a.x-t*x,f.y-a.y-t*y)>74,'trail')
      }
     }
    }
    const approach=()=>{
     r.px=p.cx;r.py=p.cy
     explore(r,.02,0,0)
     check(r.roam?.pack===p&&r.foes.length===4,'four enemies')
     paint()
    }
    approach();roamDone(r,false)
    check(p.gone&&r.wave===wave&&mission(r).label===goalBefore,'retreat')
    r.time+=9;approach()
    r.hp=stats.hp
    for(let j=0;j<1800&&r.roam;j++){r.chase=true;step(.033)}
    check(!r.roam&&p.gone&&p.back-r.time>100,'fight '+p.name+' '+r.message)
    check(r.wave===wave&&mission(r).label===goalBefore&&db.checkpoint.wave===wave,'quest changed')
    r.time+=151;roamTick(r,.033)
    check(!p.gone&&p.foes.length===4,'respawn')
    return 'PASS '+p.name
   })
  }))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
