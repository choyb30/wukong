// Wukong smoke test. Developer tool only; players never load this file.
// Needs Node 18+ and Playwright: npm install playwright && npx playwright install chromium
// Run from the Wukong folder: node tools/smoke-test.js
// Optional: CHROME=/path/to/chrome node tools/smoke-test.js
const http=require('http'),fs=require('fs'),path=require('path')
const {chromium,devices}=require('playwright')
const root=path.resolve(__dirname,'..')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.gif':'image/gif','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'}
const server=http.createServer((req,res)=>{
 const file=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/\/$/,'/index.html'))
 if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)
})
const results=[];let failed=0
function check(name,ok,detail=''){results.push((ok?'PASS ':'FAIL ')+name+(detail?' · '+detail:''));if(!ok)failed++}
const dayKey=n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
// A save in the original (pre-version) format, including an old day without goals.
function oldSave(){
 const tasks=['Drink water','Exercise','Read 10 pages'],days={}
 for(let i=1;i<=5;i++)days[dayKey(i)]={done:tasks.slice(0,1+i%3),log:[7,2000,120,200,60],goals:[8,2200,140,250,70]}
 days[dayKey(9)]={done:['Exercise'],log:[6,0,0,0,0]}
 return {tasks,goals:[8,2200,140,250,70],days,wins:1,loadout:[1,null],checkpoint:{world:4,level:1,wave:2,hp:80,power:1.1,speed:1,collected:[10],survivors:[0,0,0,0,0,0,0],px:5000,py:5000}}
}
;(async()=>{
 await new Promise(r=>server.listen(0,r))
 const base='http://localhost:'+server.address().port+'/'
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const ctx=await browser.newContext({...devices['iPhone 13']})
 const errors=[]
 const open=async(hash='today')=>{
  const p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
  await p.goto(base+'#'+hash);await p.waitForTimeout(1200);return p
 }
 // 1. Fresh save
 let p=await open()
 let s=await p.evaluate(()=>JSON.parse(localStorage.wukong1))
 check('fresh save is version 2',s.version===2&&s.tasks.length===5)
 // 2. Old save migrates without losing anything
 const legacy=oldSave()
 await p.evaluate(v=>{localStorage.clear();localStorage.wukong1=JSON.stringify(v)},legacy);await p.reload();await p.waitForTimeout(1000)
 s=await p.evaluate(()=>JSON.parse(localStorage.wukong1))
 const kept=await p.evaluate(()=>localStorage.wukong1_before_v2)
 check('old save keeps habits, days, wins, gear and checkpoint',s.version===2&&JSON.stringify(s.tasks)===JSON.stringify(legacy.tasks)&&Object.keys(legacy.days).every(k=>s.days[k]&&s.days[k].done.length===legacy.days[k].done.length)&&s.wins===1&&s.loadout.weapon===1&&s.loadout.chest===2&&s.checkpoint.wave===2)
 check('old day without goals gets goals filled in',Array.isArray(s.days[dayKey(9)].goals))
 check('copy of the pre-upgrade save is kept',kept===JSON.stringify(legacy))
 check('backup reminder appears for unbacked progress',await p.isVisible('#notice'))
 await p.evaluate(()=>snoozeBackup())
 check('Later hides the reminder',!(await p.isVisible('#notice')))
 // 3. Unreadable save is never overwritten
 await p.evaluate(()=>{localStorage.clear();localStorage.wukong1='{broken'});await p.reload();await p.waitForTimeout(800)
 check('unreadable save is kept aside',await p.evaluate(()=>localStorage.wukong1_unreadable==='{broken'))
 // 4. Import an old-format backup
 await p.evaluate(v=>restore({files:[{text:async()=>JSON.stringify(v)}],value:''}),legacy);await p.waitForTimeout(500)
 check('old backup imports and upgrades',await p.evaluate(()=>db.version===2&&db.wins===1&&db.tasks.length===3))
 // 5. Story fight plays through
 await p.evaluate(()=>{localStorage.clear()});await p.goto(base+'#game');await p.reload();await p.waitForTimeout(1200)
 await p.evaluate(()=>{startFight();run.travel.auto=true})
 let engaged=false
 for(let i=0;i<60&&!engaged;i++){await p.waitForTimeout(400);engaged=await p.evaluate(()=>!run.travel)}
 check('walking to the first camp starts a fight',engaged)
 let cleared=false
 for(let i=0;i<80&&!cleared;i++){await p.waitForTimeout(400);cleared=await p.evaluate(()=>{if(run&&!run.travel&&typeof triggerBasicTap==="function")triggerBasicTap(run);return !run||!!run.travel})}
 check('first fight resolves',cleared)
 check('checkpoint saved after the fight',await p.evaluate(()=>JSON.parse(localStorage.wukong1).checkpoint?.wave===1&&run.fighter.locked.length===5))
 // 6. A game error pauses instead of freezing
 await p.evaluate(()=>{window.__step=step;let once=true;step=dt=>{if(once){once=false;throw Error('test fault')}return __step(dt)};active=true})
 await p.waitForTimeout(400)
 check('error shows the paused panel',(await p.textContent('#panel')).includes('Game paused'))
 await p.evaluate(()=>startFight());await p.waitForTimeout(500)
 const t1=await p.evaluate(()=>run.time);await p.waitForTimeout(500);const t2=await p.evaluate(()=>run.time)
 check('game keeps running after Resume',active=await p.evaluate(()=>active)&&t2>t1)
 errors.splice(errors.indexOf('test fault'),1)
 // 7. Full storage does not crash
 await p.evaluate(()=>{pauseFight();let i=0;for(let size=1e6;size>=1;size=Math.floor(size/4)){try{for(;;i++)localStorage['fill'+i]='x'.repeat(size)}catch{}}})
 const threw=await p.evaluate(()=>{try{db.tasks.push('A longer habit name added during the storage test');draw();saveQuest(run);return false}catch{return true}})
 check('full storage shows a warning without throwing',!threw&&(await p.evaluate(()=>location.hash='today'),await p.waitForTimeout(200),(await p.textContent('#notice')).includes('not saving')))
 await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('fill'))delete localStorage[k];draw()})
 // 8. Offline after first visit
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(1500)
 await ctx.setOffline(true);await p.reload();await p.waitForTimeout(1500)
 check('loads offline with artwork',await p.evaluate(()=>!!document.querySelector('#hero img')&&lineup.naturalWidth>0&&castSheets[0].naturalWidth>0))
 await ctx.setOffline(false)
 check('no script errors',errors.length===0,errors.join(' | '))
 await browser.close();server.close()
 console.log(results.join('\n'));console.log(failed?failed+' FAILED':'ALL PASSED');process.exit(failed?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
