// The look and life of the Spirit Road map (spirit-road.js): lanterns, echoes, souls, sound switch, still pictures.
// Needs the server on port 8000. Three checks side by side at a time, about a minute.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#today'
const FOES=['demon','ghost','boar','antler','shaman']
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']});let failed=0
 const until=async(p,f,ms=15000)=>{await p.waitForFunction(f,null,{timeout:ms})}
 async function open(p){
  await p.waitForFunction(()=>window.SpiritRoad&&document.querySelector('#v2Nav [data-tab=journey]'));await p.waitForTimeout(700)
  await p.evaluate(()=>{document.querySelector('#firstSteps')?.close?.();document.querySelector('#v2Nav [data-tab=journey]').click()});await p.waitForTimeout(900)
  await p.locator('button:visible',{hasText:'Walk with him'}).last().click({timeout:1500}).catch(()=>{})
 }
 async function page(steps,store={},opts={},won=2){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',...opts}),p=await c.newPage();p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&/127\.0\.0\.1|localhost/.test(r.url()))p.errors.push(r.status()+' '+r.url())})
  await p.goto(base);await p.waitForTimeout(500)
  await p.evaluate(([n,foes,store,won])=>{
   const d=new Date(),k=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),history=[60000,36000,22000,15000,9000,3000].filter(x=>x<n).map((at,i)=>({id:i,kind:1,at,foe:foes[i%5]}))
   localStorage['vow.pilgrimage.1']=JSON.stringify({days:{[k]:n},won,armed:false,road:{cursor:n,next:n+3000,last:n,omen:0,fortune:0,flags:[],serial:9,cleared:history.length,counts:[0,history.length,0,0,0,0],history,tale:9,past:true}})
   Object.assign(localStorage,store)
  },[steps,FOES,store,won])
  await p.reload();await open(p);return p
 }
 const state=p=>p.evaluate(()=>SpiritRoad.state)
 const queue=[],test=(name,f)=>queue.push([name,f]),run=async([name,f])=>{try{const p=await f();assert.deepEqual(p.errors,[]);console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,e.message.slice(0,400))}}
 ;[
  test('a new traveller: few lanterns, no echoes',async()=>{const p=await page(300);await p.waitForTimeout(5000);const s=await state(p);assert(s.passed<=2&&s.lit===s.passed&&!s.echoes.length,JSON.stringify(s));return p}),
  test('lanterns light as he passes and stay lit next time, echoes where he won',async()=>{
   const p=await page(16000);await p.waitForTimeout(300)
   assert(!(+await p.evaluate(()=>localStorage['vow.road.lit']||0)),'not remembered before it was seen')
   await until(p,()=>SpiritRoad.state.lit===SpiritRoad.state.passed&&SpiritRoad.state.passed>3&&localStorage['vow.road.lit']);const s=await state(p)
   assert(s.lit<s.lanterns&&s.echoes.length>0&&s.echoes.length<=5,JSON.stringify(s))
   assert(+await p.evaluate(()=>localStorage['vow.road.lit'])>0)
   assert(!(await p.evaluate(()=>Object.entries(localStorage).some(([k,v])=>k.startsWith('wukong')&&v.includes('road.lit')))),'not in the save')
   await p.reload();await open(p);await until(p,()=>SpiritRoad.state.passed>0);const again=await state(p);assert.equal(again.lit,s.lit,'lit at once after a reload');return p}),
  test('the hooded pilgrim and ravens come, wind sounds, its button stops it for good',async()=>{
   const p=await page(30000);await until(p,()=>SpiritRoad.state.wind);await p.evaluate(()=>{SpiritRoad.show('pilgrim');SpiritRoad.show('birds')})
   await until(p,()=>SpiritRoad.state.soul==='pilgrim'&&SpiritRoad.state.birds)
   await p.locator('#wvRoadMap .wind').click();await p.waitForTimeout(900);assert.equal((await state(p)).wind,false)
   await p.reload();await open(p);await p.waitForTimeout(2500);assert.equal((await state(p)).wind,false,'stays off');return p}),
  test('Home sounds off means a silent road',async()=>{const p=await page(16000,{wukongHomeSounds:'off'});await p.waitForTimeout(2500);assert.equal((await state(p)).wind,false);return p}),
  test('won seals stay on the road, an old save with six opens',async()=>{const p=await page(100500,{},{},6);await until(p,()=>localStorage['vow.road.seals']);assert.equal((await state(p)).seals,6);assert.equal(await p.evaluate(()=>localStorage['vow.road.seals']),'6');return p}),
  test('six seals won: the button leads through the gate, old steps count on road 2, and he can look back',async()=>{
   const p=await page(131000,{},{},6);let s=await state(p);assert.equal(s.road,0);const go=p.locator('#wvRoadMap .enter')
   assert.match(await go.textContent(),/through the gate/);await go.click();await until(p,()=>SpiritRoad.state.road===1&&SpiritRoad.state.lit===SpiritRoad.state.passed&&SpiritRoad.state.passed>5)
   assert.equal(await go.textContent(),'Enter Encounter','the stops he has passed wait for him');assert.equal((await state(p)).seals,0)
   await p.reload();await open(p);assert.equal((await state(p)).road,1,'he stays there')
   const swap=async()=>{await p.locator('#wvRoadMap .journal').click();await p.locator('#wvRoadTabs [data-tab=lore]').click();await p.locator('#v2RoadLoreSwap').click();await p.waitForTimeout(300);return (await state(p)).road}
   assert.equal(await swap(),0);assert.equal((await state(p)).seals,6);assert.equal(await swap(),1);return p}),
  test('a fight on road 2: from the book too, a spirit of the Underworld, and its seal is won',async()=>{
   const p=await page(131000,{'vow.road.leg':'1'},{},6);await p.evaluate(()=>{const f=SpiritDuel.foe;SpiritDuel.foe=(...a)=>({...f(...a),hp:1});const w=SpiritDuel.swing;SpiritDuel.swing=(...a)=>({...w(...a),judge:()=>'perfect'})})
   await p.locator('#wvRoadMap .journal').click();await p.locator('#pilgrim [data-fight]').click()
   assert(/duel-lake/.test(await p.getAttribute('#trailDuel .scene','src')));assert.match(await p.textContent('#trailDuel .hpLine small'),/5/)
   assert(['Ghost Soldier','White Summoner','Black Summoner','Ox-Head','Horse-Face'].includes(await p.textContent('#duelName')),await p.textContent('#duelName'))
   await p.locator('#trailDuel .tap').click();await p.waitForTimeout(1500);for(let i=0;i<20&&!await p.evaluate(()=>/Victory/.test(document.querySelector('#trailDuel h3')?.textContent));i++){await p.locator('#trailDuel .tap').click({timeout:900,force:true}).catch(()=>{});await p.waitForTimeout(500)}
   const s=await p.evaluate(()=>JSON.parse(localStorage['vow.pilgrimage.1']));assert.equal(s.won,7);assert.equal(s.road.sealFoe.at,6);return p}),
  test('100,000 steps but five seals: still on road 1, nothing of road 2 to win yet',async()=>{const p=await page(140000,{},{},5);await p.waitForTimeout(500);assert.equal((await state(p)).road,0);assert.equal(await p.locator('#wvRoadMap .enter').textContent(),'Enter Encounter');return p}),
  test('the book: one icon, three tabs, a dot for news, the X closes it',async()=>{
   const p=await page(16000);await p.evaluate(()=>localStorage.removeItem('vow.road.book'));await p.reload();await open(p);const box=async q=>p.locator(q).boundingBox(),cog=await box('#wvCog'),bar=await box('#wvRoadMap .scroll')
   assert(bar.x+bar.width<cog.x&&bar.width<260,'the bar stays left of the settings');for(const q of ['.journal','.wind'])assert((await box('#wvRoadMap '+q)).width>=44)
   const dot=q=>p.locator(q+' .new').isVisible();assert(!await dot('#wvRoadMap .journal'),'nothing new at first')
   await p.evaluate(()=>localStorage['vow.road.book']='{"quests":0,"lore":-1}');await p.reload();await open(p);assert(await dot('#wvRoadMap .journal'))
   await p.locator('#wvRoadMap .journal').click();const on=()=>p.evaluate(()=>['wvRoadBook','wvSpiritQuests','wvRoadLore'].map(i=>+!document.getElementById(i).hidden).join(''))
   assert.equal(await on(),'100');assert(!await p.locator('#wvCog').isVisible(),'settings hidden');assert.match(await p.textContent('#wvRoadBook'),/Last 7 days/)
   assert(await dot('#wvRoadTabs [data-tab=lore]'));await p.locator('#wvRoadTabs [data-tab=lore]').click();assert.equal(await on(),'001');assert.equal(await p.locator('#v2RoadLoreList .rl-row').count(),6);assert(!await dot('#wvRoadTabs [data-tab=lore]'))
   await p.locator('#wvRoadTabs [data-tab=quests]').click();assert.equal(await on(),'010');await p.locator('#wvRoadTabs .shut').click();assert.equal(await on(),'000');assert(await p.locator('#wvCog').isVisible());assert(!await dot('#wvRoadMap .journal'));return p}),
  test('tilt: the near cliffs move most, he stays on the road, the Settings switch and the book stop it',async()=>{
   const p=await page(16000),at=()=>p.evaluate(()=>{const g=q=>document.querySelector('#wvRoadMap '+q).getBoundingClientRect();return {land:g('canvas').x,near:g('.near').x,man:g('.traveller').x,way:getComputedStyle(document.querySelector('#wvRoadMap .land')).transform}})
   const go=x=>p.evaluate(x=>__wvApplyMotion(x,0),x)
   await go(0);const a=await at();await go(1);const b=await at();assert(b.man-a.man>2&&b.man-a.man<16,JSON.stringify([a,b]));assert(b.near-a.near>b.land-a.land+4,JSON.stringify([a,b]))
   await p.locator('#wvRoadMap .journal').click();await p.waitForTimeout(900);const c=await at();await go(-1);assert.equal((await at()).way,c.way,'still behind the book');await p.locator('#wvRoadTabs .shut').click()
   await p.evaluate(()=>{const t=document.getElementById('v2MotionToggle');t.checked=false;t.onchange({target:t})});await go(1);assert.equal((await at()).way,'none');return p}),
  test('reduced motion: all lit at once, nobody wanders',async()=>{const p=await page(60000,{},{reducedMotion:'reduce'});await p.waitForTimeout(1200);const s=await state(p);assert(s.lit===s.passed&&s.lit>9&&!s.soul&&!s.birds,JSON.stringify(s));return p})
 ]
 for(let i=0;i<queue.length;i+=3)await Promise.all(queue.slice(i,i+3).map(run))
 await b.close();process.exit(failed?1:0)
})()
