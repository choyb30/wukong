// Run against the HTTP game in fresh Playwright contexts. No real saves are accessed.
const {chromium,webkit,devices}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.BASE_URL||'http://127.0.0.1:8000'
async function test(engine){
 // WebKit's offline emulation can prevent navigation before the service
 // worker runs. Simulate an unreachable origin by dropping HTTP requests.
 let cut=false
 const server=require('node:http').createServer(async(req,res)=>{
  if(cut)return req.socket.destroy()
  try{
   const response=await fetch(base+req.url)
   res.writeHead(response.status,{'content-type':response.headers.get('content-type')})
   res.end(Buffer.from(await response.arrayBuffer()))
  }catch{res.destroy()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 server.unref()
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await b.newPage({...devices['iPhone 13']})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port+'/#game')
 await p.getByText('Start story',{exact:true}).tap()
 await p.waitForFunction(()=>!!run?.travel)
 await p.locator('#mapBtn').tap()
 assert(await p.evaluate(()=>run.travel.full))
 await p.locator('#mapBtn').tap()
 await p.evaluate(()=>{const n=goal(run);run.px=n.x;run.py=n.y+96;step(.01);for(const f of run.foes)f.t=100;run.inv=100;focusHUD()})
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[390,664]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(260)
  const issues=await p.evaluate(()=>{
   layoutHUD();focusHUD()
   return [...document.querySelectorAll('#quickPause,#hud button')].filter(b=>b.offsetWidth).flatMap(b=>{
    const a=b.getBoundingClientRect()
    return a.top< -1||a.left< -1||a.bottom>innerHeight+1||a.right>innerWidth+1||!b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))?[b.id||b.textContent]:[]
   })
  })
  console.log(engine.name(),width,height,'obscured',issues)
  assert.deepEqual(issues,[])
 }
 if(engine===chromium){
  const cdp=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box=await p.locator('canvas').boundingBox(),stone=await p.locator('[data-ability=Stone]').boundingBox()
  const stick={x:box.x+box.width*.28,y:box.y+box.height*.44,id:1}
  const moved={...stick,x:stick.x+45}
  const button={x:stone.x+stone.width/2,y:stone.y+stone.height/2,id:2}
  const before=await p.evaluate(()=>[run.x,scrollY])
  await send('touchStart',stick);await send('touchMove',moved)
  await p.waitForFunction(x=>run.x>x+2,before[0],{timeout:4000})
  await send('touchStart',moved,button)
  await p.waitForFunction(()=>run.stone>0&&!!drag,null,{timeout:2000})
  await send('touchEnd',moved)
  await send('touchEnd')
  await p.waitForTimeout(100)
  assert(await p.evaluate(y=>run.stone>0&&!drag&&Math.abs(scrollY-y)<2,before[1]))
  console.log('PASS two simultaneous touches, Stone, release, scroll lock')
 }
 await p.evaluate(()=>{pauseFight();saveQuest(run)})
 const cp=await p.evaluate(()=>localStorage.wukong1)
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>db.checkpoint),JSON.parse(cp).checkpoint)
 const meta=await p.evaluate(async()=>[(await (await fetch('manifest.webmanifest')).json()).display,document.querySelector('meta[name=apple-mobile-web-app-capable]').content,document.querySelector('link[rel=apple-touch-icon]').href])
 assert.deepEqual(meta.slice(0,2),['standalone','yes'])
 assert((await p.request.get(meta[2])).ok())
 await p.waitForFunction(()=>navigator.serviceWorker?.controller,null,{timeout:12000})
 cut=true
 await p.reload({waitUntil:'domcontentloaded',timeout:12000})
 await p.waitForFunction(()=>typeof props2!=='undefined'&&props2.naturalWidth&&db.checkpoint,null,{timeout:18000})
 assert(await p.evaluate(async()=>{
  for(const src of ['art/satchel.webp','art/foothill-camp.webp','art/forts.webp','art/fort-details.webp','art/foes-foothills.webp','art/foothills-map.webp','art/mountain-map.jpg']){
   const picture=new Image()
   picture.src=src
   await picture.decode()
   if(!picture.naturalWidth)return false
  }
  return true
 }))
 assert.equal(await p.evaluate(()=>typeof window.debugTestMobAnim),"function")
 assert.deepEqual(errors,[])
 console.log('PASS',engine.name(),b.version(),'touch, checkpoint, metadata, offline reload with Satchel and all three Fighter sheets and both map views')
 }finally{server.close();await b.close()}
}
;(async()=>{for(const engine of [chromium,webkit])try{await test(engine)}catch(e){console.error(e);process.exitCode=1}})()
