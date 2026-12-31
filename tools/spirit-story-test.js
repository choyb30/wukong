// The Spirit Road's story (spirit-story.js): pages in order, the shape's steps, the Ferryman's fight, talk, bridge and vow, old saves.
// Needs the server on port 8000. All checks side by side, about 30 seconds.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#today'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});let failed=0
 async function road(steps,won,extra={},flags=[]){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&/127\.0\.0\.1|localhost/.test(r.url()))p.errors.push(r.status()+' '+r.url())})
  await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await p.goto(base);await p.waitForTimeout(400)
  await p.evaluate(([n,won,extra,flags])=>{const d=new Date(),k=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');localStorage['vow.pilgrimage.1']=JSON.stringify({days:{[k]:n},won,armed:false,road:{cursor:n,next:n+3000,last:n,omen:0,fortune:0,flags,serial:9,cleared:0,counts:[0,0,0,0,0,0],history:[],cliff:true,...extra}})},[steps,won,extra,flags])
  await p.reload();await p.waitForFunction(()=>window.SpiritStory&&document.querySelector('#v2Nav [data-tab=journey]'));await p.waitForTimeout(700)
  await p.evaluate(()=>{document.querySelector('#firstSteps')?.close?.();document.querySelector('#v2Nav [data-tab=journey]').click()});await p.waitForTimeout(700);await p.evaluate(()=>SpiritStory.instant=true);return p
 }
 const tomorrow=p=>p.evaluate(()=>{const o=JSON.parse(localStorage['vow.pilgrimage.1']);o.road.told='2026-1-1';localStorage['vow.pilgrimage.1']=JSON.stringify(o)})
 const later=async p=>{await tomorrow(p);await p.reload();await p.waitForFunction(()=>window.SpiritStory&&document.querySelector('#v2Nav [data-tab=journey]'));await p.waitForTimeout(600);await p.evaluate(()=>{SpiritStory.instant=true;document.querySelector('#firstSteps')?.close?.();document.querySelector('#v2Nav [data-tab=journey]').click()});await p.waitForTimeout(700)}
 const go=p=>p.click('#wvRoadMap .enter'),label=p=>p.textContent('#wvRoadMap .enter'),save=p=>p.evaluate(()=>JSON.parse(localStorage['vow.pilgrimage.1']))
 const tap=async p=>{await p.waitForTimeout(520);await p.mouse.click(195,300);await p.waitForTimeout(120)},words=p=>p.textContent('#storyPage .words'),map=p=>p.evaluate(()=>SpiritRoad.state)
 const cheat=(p,how)=>p.evaluate(how=>{const f=SpiritDuel.foe;SpiritDuel.foe=(...a)=>({...f(...a),hp:how?40:9999,atk:how?1:200,counter:how?1:200});const w=SpiritDuel.swing;SpiritDuel.swing=(...a)=>({...w(...a),judge:()=>how})},how)
 async function duel(p,end){await p.click('#trailDuel .tap');for(let i=0;i<40&&!(await p.textContent('#trailDuel h3')).match(end);i++){await p.locator('#trailDuel .track').click({timeout:500,force:true}).catch(()=>{});await p.waitForTimeout(350)}assert.match(await p.textContent('#trailDuel h3'),end)}
 const tests={
  async 'a new traveller: page 1, then a shape with the steps left'(){
   const p=await road(0,0);assert.equal(await label(p),'Open the first page');await go(p);assert.match(await words(p),/moss had grown/);await tap(p);assert.equal(await p.locator('#storyPage').count(),0)
   assert.equal((await save(p)).road.tale,1);assert.equal(await label(p),'500 steps to the shape in the mist');const s=(await map(p)).tale;assert.equal(s.who,'pilgrim');assert.equal(s.x,500);assert.equal(s.bridge,false);return p},
  async 'one visit a day: after the fire he rests until tomorrow, the first seal comes before the ferryman'(){
   const p=await road(2600,1,{tale:2});assert.equal(await label(p),'Sit by the fire');await go(p);assert.match(await p.textContent('#storyPage .say'),/small, but it is honest/);await p.click('#storyPage [data-skip]');await p.waitForTimeout(200);assert.equal((await save(p)).road.tale,3);assert.notEqual(await label(p),'Open the page');assert.equal((await map(p)).tale.rest,true);await later(p);assert.equal(await label(p),'Open the page');await go(p);assert.match(await words(p),/Next trip, little fish/);await tap(p);await later(p);assert.equal(await label(p),'900 steps to the shape in the mist')
   await p.click('#wvRoadMap .journal');await p.click('#wvRoadTabs [data-tab=lore]');assert.equal(await p.locator('#v2StoryBook button').count(),4);await p.locator('#v2StoryBook button').nth(1).click();assert.match(await words(p),/only one road/);await tap(p);assert.match(await words(p),/little fish/);await tap(p);await p.click('#v2StoryBook .talked');assert.match(await p.textContent('#storyPage .say'),/honest/);await p.click('#storyPage [data-skip]')
   const w=await road(9000,1,{tale:5,told:'x'});await w.evaluate(()=>{const o=JSON.parse(localStorage['vow.pilgrimage.1']),d=new Date();o.road.told=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');localStorage['vow.pilgrimage.1']=JSON.stringify(o)});await w.reload();await w.waitForTimeout(1500);await w.evaluate(()=>document.querySelector('#v2Nav [data-tab=journey]').click());await w.waitForTimeout(600);assert.equal(await label(w),'The Ferryman rests until tomorrow');assert.equal(await w.isDisabled('#wvRoadMap .enter'),true)
   const q=await road(5200,0,{tale:7});assert.equal(await label(q),'Enter Encounter');p.errors.push(...q.errors);return p},
  async 'the ferryman: fight, talk, page 4, bridge, vow, seal'(){
   const p=await road(5200,1,{tale:7});assert.equal((await map(p)).gap,1);assert.equal(await label(p),'Face the Ferryman');await cheat(p,'perfect');await go(p);assert.equal(await p.textContent('#duelName'),'The Ferryman');await duel(p,/Victory/)
   let s=await save(p);assert.equal(s.won,2);assert.equal(s.road.tale,8);await p.click('#trailDuel .tap');assert.match(await p.textContent('#storyPage .say'),/falls to his knees/)
   for(let i=0;i<16;i++)await tap(p);assert.match(await p.textContent('#storyPage .say'),/in both hands/);await tap(p);assert.match(await p.textContent('#storyPage .blackVow'),/None shall cross without me\.May they find/);await tap(p);assert.match(await words(p),/there was a bridge/);await tap(p)
   s=await save(p);assert.equal(s.road.tale,9);assert.equal(s.won,2);await p.waitForFunction(()=>SpiritRoad.state.gap===0,null,{timeout:12000});await p.click('#wvRoadMap .journal');assert.match(await p.textContent('#pilgrim .blackVow'),/even without me/);return p},
  async 'left before the talk: it waits; skip still brings the page'(){
   const p=await road(5200,2,{tale:8});assert.equal(await label(p),'Go to the Ferryman');await go(p);await p.click('#storyPage [data-skip]');assert.match(await words(p),/there was a bridge/);await tap(p);assert.equal((await save(p)).road.tale,9);return p},
  async 'the act breaks: the knot, then the girl and his cold face without a break'(){
   const p=await road(5200,1,{tale:5});assert.equal(await label(p),'Open the page');await go(p);assert.match(await words(p),/Moss had grown/);await tap(p);await p.waitForTimeout(100);assert.match(await p.textContent('#storyPage .say'),/small girl stands behind/)
   for(let i=0;i<10;i++)await tap(p);assert.match(await p.textContent('#storyPage .say'),/None shall cross without me/);await tap(p);await tap(p);await p.waitForSelector('#trailDuel');assert.equal(await p.textContent('#duelName'),'The Ferryman');assert.equal((await save(p)).road.tale,7);return p},
  async 'beaten by him: nothing lost, other encounters come first, he stays in the journal'(){
   const p=await road(5200,1,{tale:7},[{id:3,kind:1,at:4000}]);await cheat(p,'');await go(p);await duel(p,/Driven back/);await p.click('#trailDuel .tap');await p.waitForTimeout(300)
   const s=await save(p);assert.equal(s.won,1);assert.equal(s.road.tale,7);assert.equal(await label(p),'Enter Encounter');return p},
  async 'an old save far along: keeps seals and place, reads three pages in a row, may fight him, no seal twice'(){
   const p=await road(61000,4);let s=await save(p);assert.equal(s.road.past,true);assert.equal(s.road.tale,0);assert.equal((await map(p)).gap,0);await go(p);await tap(p);await tap(p);const skip=async()=>{await p.click('#storyPage [data-skip]');await p.waitForTimeout(200)}
   assert.equal(await label(p),'Sit by the fire');await go(p);await skip();await later(p);await go(p);await tap(p);await later(p);assert.equal(await label(p),'Offer to row');await go(p);await skip();await later(p);await cheat(p,'perfect');await go(p);await tap(p);await p.waitForTimeout(100);await skip();await p.waitForSelector('#trailDuel')
   await duel(p,/Victory/);s=await save(p);assert.equal(s.won,4);assert.equal(s.road.tale,8);return p},
  async 'alive: the painting moves, words come one by one, two taps, he picks the cake and feeds the fire'(){
   const p=await road(1600,1,{tale:2});await p.evaluate(()=>SpiritStory.instant=false);await go(p);await p.waitForFunction(()=>document.querySelector('#storyPage canvas.alive')?.dataset.on);assert.equal(await p.evaluate(()=>StoryAlive.running),1)
   assert(await p.locator('#storyPage .say p span:not(.said)').count()>0,'still speaking');const click=async()=>{await p.waitForTimeout(500);await p.evaluate(()=>document.getElementById('storyPage').click())};await click();assert.equal(await p.locator('#storyPage .say p span:not(.said)').count(),0);assert.match(await p.textContent('#storyPage .say'),/honest/);await click();assert.match(await p.textContent('#storyPage .say'),/what is this place/)
   await p.evaluate(()=>SpiritStory.instant=true);for(let i=0;i<30&&!/holds it out/.test(await p.textContent('#storyPage .say'));i++)await click();assert.match(await p.textContent('#storyPage .say'),/holds it out/);await p.evaluate(()=>SpiritStory.instant=false)
   await p.locator('.thing').first().click();assert.match(await p.textContent('#storyPage .say'),/other one, little one/);await p.waitForTimeout(300);const box=await p.locator('.thing').nth(1).boundingBox();await p.mouse.move(box.x+40,box.y+40);await p.mouse.down();await p.mouse.move(60,600,{steps:5});await p.mouse.up();await p.waitForFunction(()=>/row all day/.test(document.querySelector('#storyPage .say').textContent),null,{timeout:5000})
   await p.evaluate(()=>SpiritStory.instant=true);for(let i=0;i<12&&!await p.locator('#storyPage .hushed').count();i++)await click();await p.waitForFunction(()=>/waiting on the bank/.test(document.querySelector('#storyPage .say').textContent),null,{timeout:7000});await click();assert.match(await p.textContent('#storyPage .say'),/burns low/);assert.equal(await p.locator('.thing').count(),1);await p.evaluate(()=>SpiritStory.instant=false)
   await p.locator('.thing').click();await p.waitForFunction(()=>/come to see you/.test(document.querySelector('#storyPage .say').textContent),null,{timeout:5000});await p.click('#storyPage [data-skip]');await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>StoryAlive.running),0);assert.equal((await save(p)).road.tale,3);return p},
  async 'alive: he pulls the rope himself, by dragging or tapping'(){
   const p=await road(100,0);await p.evaluate(()=>{SpiritStory.instant=false;SpiritStory.pages([4])});await p.waitForTimeout(900);assert.equal(await p.locator('#storyPage .later').count(),2);assert.match(await p.textContent('#storyPage .foot'),/Pull the rope/)
   await p.mouse.move(190,320);await p.mouse.down();await p.mouse.move(130,390,{steps:5});await p.mouse.up();await p.waitForTimeout(600);await p.mouse.click(190,320);await p.waitForTimeout(700);assert.equal(await p.locator('#storyPage .later').count(),2);await p.mouse.click(190,320);await p.waitForFunction(()=>!document.querySelector('#storyPage .later'),null,{timeout:6000});await p.waitForTimeout(1200);await p.mouse.click(190,320);await p.waitForTimeout(200);assert.equal(await p.locator('#storyPage').count(),0);return p},
  async 'the first page opens by itself for a player'(){
   const p=await road(0,0);await p.goto(base.replace('?','?story&'));await p.waitForTimeout(900);await p.evaluate(()=>{document.querySelector('#firstSteps')?.close?.();document.querySelector('#v2Nav [data-tab=journey]').click()});await p.waitForSelector('#storyPage',{timeout:6000});return p}}
 const all=Object.entries(tests),run=async([name,f])=>{try{const p=await f();assert.deepEqual(p.errors,[]);console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,e.message.slice(0,400))}}
 for(let i=0;i<all.length;i+=4)await Promise.all(all.slice(i,i+4).map(run))
 await b.close();process.exit(failed?1:0)
})()
