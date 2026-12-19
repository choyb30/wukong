// Isolated, paused scenes at the exact backing-store resolution.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)})
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:90000,waitUntil:'networkidle'})
  await p.evaluate(()=>Promise.all([envArt,biomeArt,props2,grove,...FortArt.images].map(i=>i.decode())))
  await p.getByText('Start story',{exact:true}).click()
  await p.evaluate(()=>{
   mountainTime.pause()
   const altar=run.land.shrines[0]
   run.px=altar.x-60;run.py=altar.y+65;run.time=80
   run.collected.push(altar.id)
   window.checkSky=()=>{
    const W=canvas.width,H=canvas.height
    function pixels(hour){
     mountainTime.set(hour)
     return c.getImageData(0,0,W,H).data
    }
    const d=pixels('day'),n=pixels('night')
    const bins=[0,0,0,0],total=[0,0,0,0]
    let holes=0
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const k=(y*W+x)*4
     if(n[k+3]<255)holes++
     if(x>3&&x<W-4&&y>3&&y<H-4)continue
     const i=x<4?0:x>=W-4?1:y<4?2:3
     total[i]++
     if(Math.abs(d[k]-n[k])+Math.abs(d[k+1]-n[k+1])+Math.abs(d[k+2]-n[k+2])>12)bins[i]++
    }
    return {width:W,height:H,holes,edges:bins.map((v,i)=>v/total[i])}
   }
  })
  async function scene(w,h){
   await p.waitForFunction(([w,h])=>canvas.width===w*devicePixelRatio&&canvas.height===h*devicePixelRatio,[w,h],{timeout:10000})
   const sample=await p.evaluate(()=>checkSky())
   assert.equal(sample.holes,0)
   assert(sample.edges.every(n=>n>.9),JSON.stringify(sample))
   console.log('PASS',engine.name(),w,h,'opaque terrain, day/night across all four edges')
  }
  await scene(390,844)
  // Resize just the container with no window resize event.
  await p.evaluate(()=>{const f=$('field');f.style.width='367px';f.style.height='719px'})
  await scene(367,719)
  await p.evaluate(()=>{const f=$('field');f.style.width='';f.style.height=''})
  await p.setViewportSize({width:1024,height:576})
  await scene(1024,576)
  await p.evaluate(()=>{
   function check(ok,label){if(!ok)throw Error(label)}
   const box=envRects.env_bamboofence
   const cut=MountainRender.cutout(envArt,'env_bamboofence',...box)
   check(cut===MountainRender.cutout(envArt,'env_bamboofence',...box),'cache')
   const g=cut.getContext('2d')
   check(!g.getImageData(47,85,1,1).data[3],'warm paper in slat')
   check(g.getImageData(49,82,1,1).data[3]>220,'lost bamboo')
   const probe=document.createElement('canvas');probe.width=240;probe.height=240
   const q=probe.getContext('2d',{willReadFrequently:true})
   q.save();MountainRender.shrine(q,120,200,true)
   const alpha=(x,y)=>q.getImageData(x,y,1,1).data[3]
   check(alpha(120,90)>alpha(145,90)&&alpha(145,90)>alpha(175,90)&&alpha(175,90)===0,'beam edges')
   check(alpha(120,14)>0&&alpha(120,14)<alpha(120,112)&&q.globalCompositeOperation==='source-over','beam ends')
   q.restore();q.clearRect(0,0,240,240)
   MountainRender.shadow(q,120,120,100,90)
   check(alpha(120,116)>70&&alpha(120,116)<86&&alpha(159,116)<40&&!alpha(180,116),'contact shadow')
   const W=canvas.width,H=canvas.height,lo=[W,H],hi=[0,0]
   const move=c.moveTo
   c.moveTo=function(x,y){
    const t=this.getTransform()
    lo[0]=Math.min(lo[0],x*t.a+t.e);lo[1]=Math.min(lo[1],y*t.d+t.f)
    hi[0]=Math.max(hi[0],x*t.a+t.e);hi[1]=Math.max(hi[1],y*t.d+t.f)
    move.call(this,x,y)
   }
   c.save();c.translate(91,-121)
   MountainRender.sky(c,run,gameHUD.center(),i=>skyKeys[0][i])
   c.restore();c.moveTo=move
   check(lo[0]<W*.08&&hi[0]>W*.92&&lo[1]<H*.08&&hi[1]>H*.92,'rain bounds')
   const target=goal(run);run.px=target.x+81;run.py=target.y-12;step(.01)
   check(!run.travel&&run.mobFX,'fight entry')
   run.mobFX.shake=.12;run.mobFX.strength=4
  })
  await scene(1024,576)
  await p.setViewportSize({width:390,height:844})
  await scene(390,844)
  assert.deepEqual(errors,[])
  console.log('PASS rain, shrine, contact shadow, slat cleanup, cache reuse, camera shake, zero console or page errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
