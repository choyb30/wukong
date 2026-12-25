// Pillar and scroll icons load, no emoji is left on those sheets, a mouse click works on them, and the small faces are still.
const {chromium}=require('playwright'),assert=require('assert')
const url=process.env.BASE_URL||'http://127.0.0.1:8000/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME}),p=await b.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(8000)
 const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('response',r=>r.status()>399&&bad.push(r.url()))
 await p.goto(url+'?nosplash');await p.waitForTimeout(1200)
 const icons=sel=>p.evaluate(async s=>{const l=[...document.querySelectorAll(s+' .vowIcon,'+s+' .vowPic')];await Promise.all(l.map(i=>i.decode()));return l.length},sel)
 const clean=async sel=>assert(!/🛡|🪄|🍶|📜/u.test(await p.evaluate(s=>document.querySelector(s).innerHTML,sel)),sel+' has an emoji')
 await p.evaluate(()=>{db.grace={scrolls:2,earned:[]};vowRecords().slice(0,3).forEach((r,i)=>r.pillar=['body','mind','spirit'][i]);draw()})
 assert.equal(await icons('#habits'),4);await clean('#habits')
 await p.locator('[data-hf=new]').click();assert.equal(await icons('#vowSheet .vowPillars'),3);await clean('#vowSheet')
 await p.waitForTimeout(500);await p.locator('[data-p=mind]').click()
 assert(await p.evaluate(()=>document.querySelector('[data-p=mind]').classList.contains('on')))
 await p.evaluate(()=>{closeVowSheet(true);graceSheet()});await icons('#vowSheet');await clean('#vowSheet');await p.waitForTimeout(500)
 await p.locator('[data-g=today]').click()   // a mouse click, not a touch
 assert.equal(await p.evaluate(()=>[!!db.days[key()].grace,db.grace.scrolls].join()),'true,1')
 await p.evaluate(()=>pillarHelp());assert.equal(await icons('dialog'),3);await p.evaluate(()=>modal.close())
 for(const f of [0,1,2,3,4]){
  const src=await p.evaluate(f=>WukongForms.face(f),f),body=await (await p.request.get(new URL(src,url).href)).body()
  assert(!body.includes('ANMF'),src+' moves')
 }
 assert(/face-/.test(await p.evaluate(()=>document.querySelector('#profileBtn img').getAttribute('src'))))
 assert.deepEqual(bad,[]);await b.close();console.log('icons ok')
})().catch(e=>{console.error(e);process.exit(1)})
