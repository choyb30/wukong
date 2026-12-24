// Run against a local HTTP origin with Playwright. WEBKIT=1 selects WebKit, OFFLINE=1 tests the cache.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:process.env.OFFLINE?'allow':'block'})
  p.setDefaultTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{
   const write=CanvasRenderingContext2D.prototype.fillText
   CanvasRenderingContext2D.prototype.fillText=function(s,...a){
    if(s==='Need Habit Qi')window.sawHint=true
    return write.call(this,s,...a)
   }
   const img=HTMLImageElement.prototype.removeAttribute
   HTMLImageElement.prototype.removeAttribute=function(k){
    if(k==='src')window.removed=(window.removed||0)+1
    return img.call(this,k)
   }
   const desc=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width')
   Object.defineProperty(HTMLCanvasElement.prototype,'width',{...desc,set(n){
    if(!n)window.emptied=(window.emptied||0)+1
    desc.set.call(this,n)
   }})
   addEventListener('pagehide',()=>sessionStorage.setItem(location.pathname.endsWith('dragon_palace.html')?'fromSea':'fromFalls',
    JSON.stringify([window.removed||0,window.emptied||0,document.querySelector('#field canvas').width])))
  })
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
  const action=p.locator('#attack')
  const hold=async (x,y,ms=1150)=>{
   await p.mouse.move(x,y);await p.mouse.down();await p.evaluate(ms=>new Promise(ok=>setTimeout(ok,ms)),ms);await p.mouse.up();await p.waitForTimeout(180)
  }
  const balance=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.wukong1);return [s.habitQi,...s.sealNodes]})
  await p.goto(base+'?nosplash#game')
  if(process.env.OFFLINE){
   await p.evaluate(()=>navigator.serviceWorker.ready)
   await p.waitForFunction(()=>navigator.serviceWorker.controller)
   assert(await p.evaluate(async()=>(await caches.keys()).some(k=>k.endsWith('-v47'))))
   await p.context().setOffline(true)
  }
  assert.deepEqual(await p.evaluate(()=>{
   const old=migrate({version:2,days:{prior:{done:['a','b']}}})
   checkHabit(0);checkHabit(0);checkHabit(0)
   startFight()
   const f=run.land.wild.falls
   run.px=f.x+32;run.py=f.y+174;run.action='';deck();paint()
   return [old.habitQi,db.habitQi,active,freeMode]
  }),[20,10,true,false])
  await p.waitForFunction(()=>$('attack').textContent.includes('Upper pool'))
  await action.tap()
  await p.waitForFunction(()=>active&&JadeSeal.atBank(run)&&gameHUD.live&&canvas.clientWidth===390)
  await hold(62,422,125)
  assert.deepEqual(await balance(),[10,0,0,0])
  await hold(62,422)
  assert.deepEqual(await balance(),[0,1,0,0])
  await hold(150,362,150)
  assert.equal(await p.evaluate(()=>window.sawHint),true)
  assert.deepEqual(await balance(),[0,1,0,0])
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(()=>run.px-run.land.wild.falls.x> -65)
  await p.keyboard.up('ArrowRight')
  console.log('PASS legacy save, daily Qi, short hold, low Qi, bank movement')
  await p.reload()
  assert.deepEqual(await balance(),[0,1,0,0])
  await p.evaluate(()=>{checkHabit(1);checkHabit(2);startFight()})
  await p.waitForFunction(()=>active&&JadeSeal.atBank(run)&&gameHUD.live&&canvas.clientWidth===390)
  await hold(62,422)
  assert.deepEqual(await balance(),[20,1,0,0])
  await hold(150,362)
  assert.deepEqual(await balance(),[10,1,1,0])
  await hold(323,435)
  assert.deepEqual(await balance(),[0,1,1,1])
  await p.waitForFunction(()=>$('attack').textContent==='Dive')
  await p.waitForTimeout(800);await shot('seal-lit')
  const pos=await p.evaluate(()=>[run.px,run.py,run.hp])
  await action.tap()
  await p.waitForFunction(()=>run.subzone==='palace'&&active&&DragonSea.ready())
  assert.deepEqual(await p.evaluate(()=>[run.wave,db.checkpoint.px,db.checkpoint.py,!!db.checkpoint.subzone]),[0,pos[0],pos[1],false])
  await shot('palace-pool')
  // Diving before the foothill camps are beaten: a reload stays below, and the camps are still there afterwards.
  await p.reload();await p.evaluate(()=>{if(!run)startFight()})
  await p.waitForFunction(()=>run?.subzone==='palace'&&active&&DragonSea.ready())
  await p.waitForTimeout(500)
  await p.keyboard.down('ArrowDown')
  await p.waitForFunction(()=>$('attack').textContent==='Swim home')
  await p.keyboard.up('ArrowDown')
  await action.tap()
  await p.waitForFunction(()=>active&&!run.subzone&&!JadeSeal.atBank(run))
  assert.equal(await p.evaluate(()=>!!run.fighter&&!!db.checkpoint.fighter&&!!Fighter.target(run)),true)
  assert.deepEqual(await balance(),[0,1,1,1])
  assert.deepEqual(errors,[])
  console.log('PASS three holds, reload, dive to the Dragon Palace, swim home',engine.name(),process.env.OFFLINE?'offline':'online')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
