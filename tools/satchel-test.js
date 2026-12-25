// The satchel: nothing he has 0 of shows a picture, "Needed now" follows the quest, buying, using and pinning work,
// old saves load, the "+1" card and both tips come up. Needs the server on port 8000 (or BASE_URL). SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'')+'/',shots=process.env.SHOTS
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const p=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:shots?2:1,serviceWorkers:'block'})).newPage()
 p.on('pageerror',e=>errors.push(e.message))
 const snap=async n=>{if(shots){await p.waitForTimeout(350);await p.screenshot({path:shots+'/'+n+'.png'})}}
 const load=async save=>{
  await p.goto(base+'?nosplash&r='+Math.random()+'#today');await p.waitForFunction(()=>window.Logbook&&document.readyState==='complete')
  await p.evaluate(save);await p.goto(base+'?nosplash&tips&r='+Math.random()+'#game');await p.waitForFunction(()=>window.Logbook&&document.readyState==='complete')
  await p.evaluate(()=>startFight());await p.waitForFunction(()=>!!run?.travel&&!window.LoadingScreen?.busy&&active,null,{timeout:60000});await p.waitForTimeout(400)
 }
 const ui=fn=>p.evaluate(fn)
 const read=()=>ui(()=>{const u=satchelHost.shadowRoot;return {now:[...u.querySelectorAll('.row.now')].map(e=>e.dataset.key),bag:[...u.querySelectorAll('.item')].map(e=>e.dataset.key),rest:[...u.querySelectorAll('.row:not(.now):not(.more)')].map(e=>e.dataset.key),
  zero:[...u.querySelectorAll('.row')].filter(e=>e.querySelector('.art')&&/^0/.test(e.querySelector('.count').textContent)).length,wide:u.getElementById('grid').scrollWidth-u.getElementById('grid').clientWidth}})
 const tab=i=>p.evaluate(i=>satchelHost.shadowRoot.querySelectorAll('nav button')[i].click(),i)
 const tap=k=>p.evaluate(k=>{const u=satchelHost.shadowRoot;(u.getElementById(k)||u.querySelector('[data-key="'+k+'"]')).click()},k)
 const go=(x,y)=>p.evaluate(([x,y])=>{run.px=x;run.py=y},[x,y])
 // 1. During the four camps, with an item pinned by the old version.
 await load(()=>{db.scenes=['seal'];db.bridges=false;db.tips=['wind','logbook'];const f=db.fighter=Fighter.normalize();f.cleared[0]=true;f.materials.push(Fighter.camps[0].item);Object.assign(db.satchel,{copper:22,berries:2,pin:'berries'});persist()})
 assert.equal(await ui(()=>db.satchel.pin),'berries');assert.match(await ui(()=>packField.textContent),/Jujube Berries ×2/)
 await ui(()=>satchel.open());let s=await read();await snap('1-camps')
 assert.deepEqual(s.now,['fort1']);assert(s.bag.includes('fort0')&&s.bag.includes('berries')&&!s.bag.includes('lingzhi'));assert.equal(s.zero,0)
 await tab(3);s=await read();await snap('1-quest');assert(['fort2','fort3','peaches','mint','jade','shard'].every(k=>s.rest.includes(k)));assert.equal(s.zero,0)
 await tab(2);await tap('lingzhi');await tap('buy');assert.deepEqual(await ui(()=>[db.satchel.lingzhi,db.satchel.copper]),[1,12])
 s=await read();assert(s.bag.includes('lingzhi')&&!s.rest.includes('lingzhi'))
 await ui(()=>{run.hp=50});await tap('lingzhi');await tap('use');assert.deepEqual(await ui(()=>[run.hp,db.satchel.lingzhi]),[75,0]);assert(!(await read()).bag.includes('lingzhi'))
 await tab(3);await tap('mint');await tap('pin');await ui(()=>satchel.close());assert.match(await ui(()=>packField.textContent),/River Mint 0\/2/)
 // 2. Tips and the "+1" card.
 const tip=async t=>{await p.waitForFunction(t=>!firstTip.hidden&&firstTip.innerText.includes(t),t);await p.evaluate(()=>firstTip.querySelector('button').click())}
 let o=await ui(()=>{run.hp=stats.hp;const o=run.land.wild.local.plant1;return [o.x-55,o.y+25]});await go(...o);await tip('twinkle')
 o=await ui(()=>{const o=run.land.wild.local.mei;return [o.x+80,o.y+20]});await go(...o);await tip('sells supplies')
 o=await ui(()=>{const o=run.stops.find(o=>o.id===121);return [o.x+20,o.y+45]});await go(...o);await p.waitForTimeout(300);await ui(()=>trailVisit(run.stops.find(o=>o.id===121)))
 assert.match(await ui(()=>gotItem.textContent),/\+1 River Mint1 to go/);await p.waitForTimeout(300);await snap('2-card');assert.match(await ui(()=>packField.textContent),/River Mint 1\/2/)
 // 3. An old save from before the camps, gathering reeds; then a late one with nothing needed.
 await load(()=>{db.scenes=['seal'];db.bridges=true;db.fighter=null;db.satchel.pin='reeds';db.checkpoint={level:0,world:4,wave:1,hp:100,power:1,speed:1,collected:[99,100,110,111,101,80],survivors:Array(7).fill(0),px:0,py:0,subzone:null};persist()})
 await ui(()=>satchel.open());s=await read();await snap('3-reeds');console.log('old save',s.now,await ui(()=>[run.wave,!!run.fighter]))
 await ui(()=>satchel.close())
 await load(()=>{const f=db.fighter=Fighter.normalize();for(const k of Fighter.camps){f.cleared[k.id]=true;f.materials.push(k.item)}f.built=true;db.satchel.pin='fort2'
  db.checkpoint={level:0,world:4,wave:4,hp:100,power:1,speed:1,collected:[99,100,101,102,103,104,110,111,80,81,82,112,83,84,113,30,45,31,40,41,42,43,44,120,124,129,130,140,141],survivors:Array(7).fill(0),px:0,py:0,subzone:null};persist()})
 for(const [w,h] of [[390,844],[320,568],[844,390]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(250);await ui(()=>satchel.open());s=await read();await snap('4-late-'+w)
  assert.deepEqual(s.now,[]);assert(!s.bag.some(k=>/^fort|peaches/.test(k)));assert(s.bag.includes('jade'));assert(s.wide<=1,'grid too wide at '+w);await ui(()=>satchel.close())}
 assert.deepEqual(errors,[]);await b.close();console.log('satchel ok')
})().catch(e=>{console.error(e);process.exit(1)})
