// Peach trees, days kept and the comeback bonus (vow-trees.js). Needs the server on port 8000 and Playwright.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const page=async(o,q='')=>{
  const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage(),errors=[];p.errors=errors
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(o=>{
   if(localStorage.wukong1)return
   const k=n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},days={}
   for(const [from,to,done] of o.days)for(let i=from;i<=to;i++)days[k(i)]={paid:done.length,copper:0,full:done.length===o.tasks.length?done.length:0,bonus:0,done,log:[0,0,0,0,0],goals:[8,2200,140,250,70]}
   localStorage.wukong1=JSON.stringify({version:2,form:0,tasks:o.tasks,goals:[8,2200,140,250,70],days,wins:0,satchel:{copper:0,ginseng:0},...o.more})
  },o)
  await p.goto('http://localhost:8000/?nosplash'+q);await p.waitForFunction('window.VowTrees&&window.EasyStart');await p.waitForTimeout(1500);return p
 }
 const tick=(p,i=0)=>p.evaluate(i=>document.querySelectorAll('#habits .vowMat input')[i].click(),i)
 const done=(p,n)=>{assert.deepEqual(p.errors,[]);console.log('ok',n);return p.context().close()}

 let p=await page({tasks:['Read','Walk'],days:[[1,450,['Read','Walk']]]})
 assert.equal(await p.evaluate('activeStreak()'),450);assert.equal(await p.evaluate('fullStreak(1)'),450)
 assert.equal(await p.evaluate('daysKept()'),450)
 assert.equal(await p.evaluate('VowTrees.stageOf(450)'),8)
 assert.equal(await p.evaluate('db.satchel.ginseng'),0,'peaches from before the update are not paid out')
 await done(p,'streak past 400 days, old days count')

 p=await page({tasks:['Read','Walk'],days:[[1,30,['Read']]]})
 assert.equal(await p.evaluate('daysKept()'),30,'one of two vows is half')
 const rename=(from,to)=>p.evaluate(([from,to])=>{habitAdapter.editor(vowRecords().find(r=>r.title===from));const f=document.querySelector('#vowSheet #hfEditor');f.elements.namedItem('title').value=to;f.requestSubmit()},[from,to])
 const add=t=>p.evaluate(t=>{habitAdapter.editor();const f=document.querySelector('#vowSheet #hfEditor');f.elements.namedItem('title').value=t;f.requestSubmit()},t)
 const days=t=>p.evaluate(t=>vowDays(vowRecords().find(r=>r.title===t)),t)
 await tick(p);await rename('Read','Read 20 pages')
 assert.equal(await days('Read 20 pages'),31,'today and the past come along')
 await rename('Read 20 pages','Read 30 pages');assert.equal(await days('Read 30 pages'),31)
 await add('Read');assert.equal(await days('Read'),0,'a new vow with an old name starts from nothing')
 await rename('Read','Read news');assert.equal(await days('Read 30 pages'),31);assert.equal(await days('Read news'),0)
 for(const t of ['a','b','c','d'])await add(t)
 assert.equal(await p.evaluate('daysKept()'),31,'more vows later never take a day away')
 await p.reload();await p.waitForFunction('window.VowTrees');await p.waitForTimeout(1500)
 assert.equal(await days('Read 30 pages'),31);assert.equal(await p.evaluate('daysKept()'),31)
 await done(p,'renamed vow keeps its tree, days kept never go down')

 p=await page({tasks:['Read','Walk'],days:[[2,10,['Read','Walk']]]})
 const xp=await p.evaluate('xp');await tick(p)
 assert.equal(await p.evaluate('xp'),xp+20,'10 for the vow, 10 for coming back');await tick(p);assert.equal(await p.evaluate('xp'),xp);await tick(p);await tick(p,1)
 assert.equal(await p.evaluate('score(day)-day.bonus-(day.focusBonus||0)'),30,'only once')
 await p.waitForSelector('#vtCard');await done(p,'comeback bonus')
 const key=n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 for(const [n,want] of [[6,undefined],[7,10]]){p=await page({tasks:['Read','Walk'],days:[[2,10,['Read']]],more:{comebackAt:key(n)}});await tick(p);assert.equal(await p.evaluate('day.comeback'),want);await done(p,'last one '+n+' days ago: '+(want||'nothing'))}
 p=await page({tasks:['Read','Walk'],days:[[1,10,['Read']]]});await tick(p);assert.equal(await p.evaluate('day.comeback'),undefined);await done(p,'no bonus without a missed day')

 p=await page({tasks:['Read','Walk'],days:[[1,249,['Read']]],more:{tips:['trees']}});await tick(p)
 await p.waitForSelector('#vowSheet .vtGrow',{timeout:9000});assert.equal(await p.evaluate('db.satchel.ginseng'),1);await done(p,'first peach pays one ginseng root')

 p=await page({tasks:['Read'],days:[[1,65,['Read']]],more:{tips:['trees'],trees:'x',keptTold:-3,comebackAt:7}});await tick(p)
 await p.waitForSelector('#vowSheet [data-g=harder]',{timeout:12000});await p.waitForTimeout(400);await p.click('#vowSheet [data-g=harder]');await p.waitForSelector('#hfEditor');await done(p,'taking root offers a harder vow, broken fields are repaired')

 p=await page({tasks:['Read'],days:[]});assert.equal(await p.locator('.vowTree').count(),0);assert.equal(await p.locator('#vtDays').isVisible(),false);await tick(p);assert.equal(await p.locator('.vowTree').count(),1);await done(p,'a new player plants a seed')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
