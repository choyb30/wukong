// The look and life of the Spirit Road map (spirit-road.js): lanterns, echoes, souls, sound switch, still pictures.
// Needs the server on port 8000. The checks run side by side, about 20 seconds.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#today'
const FOES=['demon','ghost','boar','antler','shaman']
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']});let failed=0
 const until=async(p,f,ms=15000)=>{await p.waitForFunction(f,null,{timeout:ms})}
 async function open(p){
  await p.waitForFunction(()=>window.SpiritRoad&&document.querySelector('#v2Nav [data-tab=journey]'));await p.waitForTimeout(700)
  await p.evaluate(()=>{document.querySelector('#firstSteps')?.close?.();document.querySelector('#v2Nav [data-tab=journey]').click()});await p.waitForTimeout(900)
  await p.locator('button:visible',{hasText:'Follow him'}).last().click({timeout:1500}).catch(()=>{})
 }
 async function page(steps,store={},opts={},won=2){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',...opts}),p=await c.newPage();p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&/127\.0\.0\.1|localhost/.test(r.url()))p.errors.push(r.status()+' '+r.url())})
  await p.goto(base);await p.waitForTimeout(500)
  await p.evaluate(([n,foes,store,won])=>{
   const d=new Date(),k=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),history=[60000,36000,22000,15000,9000,3000].filter(x=>x<n).map((at,i)=>({id:i,kind:1,at,foe:foes[i%5]}))
   localStorage['vow.pilgrimage.1']=JSON.stringify({days:{[k]:n},won,armed:false,road:{cursor:n,next:n+3000,last:n,omen:0,fortune:0,flags:[],serial:9,cleared:history.length,counts:[0,history.length,0,0,0,0],history}})
   Object.assign(localStorage,store)
  },[steps,FOES,store,won])
  await p.reload();await open(p);return p
 }
 const state=p=>p.evaluate(()=>SpiritRoad.state)
 const test=async(name,f)=>{try{const p=await f();assert.deepEqual(p.errors,[]);console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,e.message.slice(0,400))}}
 await Promise.all([
  test('a new traveller: few lanterns, no echoes',async()=>{const p=await page(300);await p.waitForTimeout(5000);const s=await state(p);assert(s.passed<=2&&s.lit===s.passed&&!s.echoes.length,JSON.stringify(s));return p}),
  test('lanterns light as he passes and stay lit next time, echoes where he won',async()=>{
   const p=await page(16000);await p.waitForTimeout(300)
   assert(!(+await p.evaluate(()=>localStorage['vow.road.lit']||0)),'not remembered before it was seen')
   await until(p,()=>SpiritRoad.state.lit===SpiritRoad.state.passed&&SpiritRoad.state.passed>3&&localStorage['vow.road.lit']);const s=await state(p)
   assert(s.lit<s.lanterns&&s.echoes.length>0&&s.echoes.length<=5,JSON.stringify(s))
   assert(+await p.evaluate(()=>localStorage['vow.road.lit'])>0)
   assert(!(await p.evaluate(()=>Object.entries(localStorage).some(([k,v])=>k.startsWith('wukong')&&v.includes('road.lit')))),'not in the save')
   await p.reload();await open(p);await until(p,()=>SpiritRoad.state.passed>0);const again=await state(p);assert.equal(again.lit,s.lit,'lit at once after a reload');return p}),
  test('his missing half and ravens come, wind sounds, its button stops it for good',async()=>{
   const p=await page(30000);await until(p,()=>SpiritRoad.state.wind);await p.evaluate(()=>{SpiritRoad.show('half');SpiritRoad.show('birds')})
   await until(p,()=>SpiritRoad.state.soul==='half'&&SpiritRoad.state.birds)
   await p.locator('#wvRoadMap .wind').click();await p.waitForTimeout(900);assert.equal((await state(p)).wind,false)
   await p.reload();await open(p);await p.waitForTimeout(2500);assert.equal((await state(p)).wind,false,'stays off');return p}),
  test('Home sounds off means a silent road',async()=>{const p=await page(16000,{wukongHomeSounds:'off'});await p.waitForTimeout(2500);assert.equal((await state(p)).wind,false);return p}),
  test('won seals stay on the road, an old save with six opens',async()=>{const p=await page(100500,{},{},6);await until(p,()=>localStorage['vow.road.seals']);assert.equal((await state(p)).seals,6);assert.equal(await p.evaluate(()=>localStorage['vow.road.seals']),'6');return p}),
  test('reduced motion: all lit at once, nobody wanders',async()=>{const p=await page(60000,{},{reducedMotion:'reduce'});await p.waitForTimeout(1200);const s=await state(p);assert(s.lit===s.passed&&s.lit>9&&!s.soul&&!s.birds,JSON.stringify(s));return p})
 ])
 await b.close();process.exit(failed?1:0)
})()
