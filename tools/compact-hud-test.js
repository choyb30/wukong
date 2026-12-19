// Run with BASE_URL set to the served game, WEBKIT=1 for Safari's engine.
// In-memory Stage 4 fixture. No changes to the owner's browser profile.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  p.setDefaultTimeout(18000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const shot=async name=>{
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png',scale:'css'})
  }
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:90000})
  await p.getByText('Start story',{exact:true}).tap()
  const toggle=p.locator('#taskToggle'),detail=p.locator('#taskDetail')
  await toggle.tap()
  assert(await p.locator('#foothillGuide').isVisible())
  assert(await p.locator('#attack').isVisible())
  await toggle.tap()
  assert(await detail.isHidden())
  await p.evaluate(()=>{
   run.fighter.cleared[0]=true
   run.fighter.materials.push(Fighter.camps[0].item)
   run.wave=3;Fighter.prepare(run)
   mountainTime.pause();mountainTime.set('day')
  })
  for(const [width,height,name] of [[390,844,'Portrait'],[844,390,'Landscape']]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(w=>canvas.width===w*devicePixelRatio,width)
   await p.waitForTimeout(250)
   const metrics=await p.evaluate(()=>{
    const elem=s=>document.querySelector(s)
    const box=s=>elem(s).getBoundingClientRect()
    const size=s=>parseFloat(getComputedStyle(elem(s)).fontSize)
    const check=(ok,why)=>{if(!ok)throw Error(why)}
    const top=['.tabs','#staff','#location','#quickPause'],bottom=['#taskToggle','#mapBtn','#packField']
    for(const [i,s] of [...top,...bottom].entries()){
     const r=box(s)
     check(r.height===[28,18,26,28,30,32,32][i],s+' height '+r.height)
     check(r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,s+' outside')
     const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
     if(i===1||i===2)check(hit===canvas,s+' intercepted movement')
     else if(i)check(elem(s).contains(hit),s+' covered by '+hit.id)
    }
    for(const s of ['.tabs a','#staff b','#location strong','#location span'])check(size(s)===11,s+' size '+size(s))
    for(const s of ['#taskToggle strong','#taskToggle span'])check(size(s)===11.5,s+' text size '+size(s))
    for(const s of ['#mapBtn','#packField'])check(size(s)===12&&box(s).width>=82&&box(s).width<150,s+' width/font')
    const staff=box('#staff'),a=box('#taskToggle'),m=box('#mapBtn'),sat=box('#packField')
    check(staff.width===340&&Math.abs(staff.x+170-innerWidth/2)<1,'staff')
    check(elem('#taskToggle>span').scrollWidth<=elem('#taskToggle>span').clientWidth+1,'clipped')
    check(sat.left-m.right===6,'gap')
    if(innerWidth>innerHeight){
     check(a.left===12&&a.width<=.48*innerWidth&&a.bottom===innerHeight-10,'objective docking '+JSON.stringify(a))
     // WebKit quantizes 100dvw to fractional CSS pixels. Check the specified
     // inset exactly and compare edges against the actual game container.
     const dock=getComputedStyle(elem('#hud')),field=box('#field')
     check(dock.left==='12px'&&dock.right==='12px'&&dock.bottom==='10px','HUD insets')
     check(Math.abs(field.right-sat.right-12)<.032&&sat.bottom===innerHeight-10,'pack docking '+JSON.stringify({field,sat}))
     check(document.elementFromPoint(innerWidth/2,innerHeight-24)===canvas,'bottom center')
    }else{
     check(Math.abs(a.left+a.right-innerWidth)<1&&m.top-a.bottom===6,'stack')
     check(Math.abs(m.left+sat.right-innerWidth)<1,'buttons')
    }
    const first=Math.max(...top.map(s=>box(s).bottom)),last=Math.min(...bottom.map(s=>box(s).top))
    check(first<=innerHeight*.15&&last>=innerHeight*.85,'center band')
    for(let y=innerHeight*.15;y<=innerHeight*.85;y+=15)
     for(let x=5;x<innerWidth;x+=17)check(document.elementFromPoint(x,y)===canvas,'blocked '+[x,y])
    return {first,last,free:((last-first)/innerHeight*100).toFixed(1)}
   })
   assert.match(await p.locator('#location').textContent(),/^Flower-Fruit Mtn · Lv 1 · \d+ m$/)
   assert.equal(await toggle.textContent(),'◆ Hollow Grove 4/10 · 2 heals · Raft 1/4▾')
   await shot(name)
   await toggle.tap()
   assert.equal(await toggle.getAttribute('aria-expanded'),'true')
   const bounds=await detail.boundingBox()
   assert(bounds.width<=280&&bounds.y+bounds.height<(await toggle.boundingBox()).y)
   assert.match(await detail.innerText(),/Red Sash Raider \+ Mountain Slinger/)
   assert.deepEqual(await p.locator('#raftList span').allTextContents(),['[✓] Hemp Rope','[ ] Waterproof Pitch','[ ] Lashed Logs',"[ ] Chieftain's Cleats"])
   await shot(name+'-details')
   await p.evaluate(()=>canvas.addEventListener('pointerdown',()=>window.dragBegan=!!drag&&$('taskDetail').hidden,{once:true}))
   await p.touchscreen.tap(34,height*.58)
   assert(await p.evaluate(()=>window.dragBegan))
   assert(await detail.isHidden())
   console.log('PASS',engine.name(),width,height,metrics.free+'% uninterrupted height',metrics.first,metrics.last,'px, size, docking, checklist and canvas input')
  }
  await p.evaluate(()=>{run.fighter.drinks=1;paint()})
  assert.match(await toggle.textContent(),/1 heal · Raft 1\/4/)
  await toggle.tap()
  await p.locator('#attack').tap()
  assert(await detail.isHidden())
  assert(await p.evaluate(()=>run.travel.auto))
  await p.locator('#quickPause').tap()
  assert(await p.evaluate(()=>!active))
  assert.deepEqual(errors,[])
  console.log('PASS updated heals, Follow quest, Pause, no page or console errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
