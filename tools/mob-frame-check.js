// Diagnostic only. Run with BASE_URL set and WEBKIT=1 to select WebKit.
const {chromium,webkit}=require('playwright')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true,isMobile:true,deviceScaleFactor:2})
 // Drive one step per measured callback instead of running the normal loop twice.
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==="frame"?0:raf(cb)})
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:90000})
 await p.evaluate(()=>Promise.all(FortArt.images.map(i=>i.decode())))
 await p.getByText('Start story',{exact:true}).click()
 console.log(engine.name(),JSON.stringify(await p.evaluate(async()=>{
    active=false;run=null;db.fighter=Fighter.normalize();db.checkpoint=null
    const f=db.fighter
    for(const camp of Fighter.camps.slice(0,3)){f.cleared[camp.id]=true;f.materials.push(camp.item)}
    startFight();active=true
    const r=run;r.wave=9;Fighter.prepare(r)
    // Keep the scene alive through unblockable phase-two strikes in this test profile.
    const site=goal(r)
    r.px=site.x+81;r.py=site.y-12;step(.01);r.inv=100;r.hp=9999
    r.foes[0].hp=r.foes[0].max*.48;r.battleTime=30;Fighter.clock(r,.01)
    let high=0
    const tick=()=>{step(.01667);paint()}
    for(let i=0;i<20;i++){await new Promise(requestAnimationFrame);tick()}
    const samples=[],start=performance.now()
    for(let i=0;i<60;i++){
      await new Promise(requestAnimationFrame)
      let a=performance.now();tick();samples.push(performance.now()-a)
      let count=0
      if(r.mobFX)for(const v of r.mobFX.pool)if(v.life>0)count++
      high=Math.max(high,count)
    }
    const elapsed=performance.now()-start
    samples.sort((a,b)=>a-b)
    return {viewport:[canvas.width,canvas.height],frames:60,fps:+(60000/elapsed).toFixed(1),p50ms:+samples[30].toFixed(1),p95ms:+samples[56].toFixed(1),maxActive:high}
 })))
 }finally{await b.close()}
})().catch(e=>{console.log(String(e).slice(-350));process.exitCode=1})
