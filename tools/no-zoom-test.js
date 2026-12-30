// No double-tap or pinch zoom on any tab, menu or sheet, and scrolling still works. Server on port 8000. SHOTS=folder saves pictures.
// Chromium can't show the iPhone's own zoom, so this reads the rule on every element and rehearses scrolling.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/',root=path.resolve(__dirname,'..')
// The rule the iPhone app adds itself (App/companion.js): the game must win over it.
const APP=':where(html,body,body *:not(#game *,#field,#field *)){touch-action:manipulation}'
;(async()=>{
 for(const f of fs.readdirSync(root).filter(f=>/\.(js|css|html)$/.test(f)))assert(!/touch-action:\s*manipulation/.test(fs.readFileSync(root+'/'+f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'')),f+' uses touch-action:manipulation')
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const x=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await x.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{localStorage.wukong25_onboarding_v1='1'})
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 await p.goto(base+'?nosplash#today');await p.waitForFunction(()=>window.PalaceQuests&&document.readyState==='complete');await p.waitForTimeout(900)
 await p.addStyleTag({content:APP})
 const cdp=await x.newCDPSession(p)
 // Real finger touches, step by step: [[x,y] of each finger] from start to end.
 async function touch(from,to){
  const at=k=>from.map((f,i)=>({x:f[0]+(to[i][0]-f[0])*k,y:f[1]+(to[i][1]-f[1])*k,id:i}))
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at(0)})
  for(let k=1;k<=12;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at(k/12)});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(400)
 }
 let n=0
 async function look(name){
  const bad=await p.evaluate(()=>[document.documentElement,document.body,...document.body.querySelectorAll('*')].filter(e=>!['pan-x pan-y','pan-x','pan-y','none'].includes(getComputedStyle(e).touchAction)).slice(0,5).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+getComputedStyle(e).touchAction))
  assert.deepEqual(bad,[],name+' can still zoom')
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+(++n)+'-'+name+'.jpg',type:'jpeg',quality:80})
 }
 const tab=async t=>{await p.evaluate(t=>document.querySelector('#v2Nav [data-tab="'+t+'"]').click(),t);await p.waitForTimeout(700)}
 const tabs=await p.evaluate(()=>[...document.querySelectorAll('#v2Nav [data-tab]')].map(b=>b.dataset.tab))
 for(const t of tabs){await tab(t);await look(t)}
 await tab('home')
 const box=()=>p.evaluate(()=>[scrollY,...[...document.querySelectorAll('body *')].map(e=>e.scrollTop)].reduce((a,c)=>a+c,0))
 const before=await box();await touch([[195,650]],[[195,250]])
 assert(await box()>before+50,'Home no longer scrolls')
 for(const [name,open] of [['settings',()=>settings()],['new-vow',()=>(document.querySelector('#newVow,#addVow,[data-new-vow],.vowAdd')||[...document.querySelectorAll('#today button')].find(b=>/new vow|add/i.test(b.textContent+b.ariaLabel))).click()]]){await p.evaluate(open);await p.waitForTimeout(500);await look(name);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.getByText('Cancel',{exact:true}).click({timeout:1500}).catch(()=>{});await p.waitForTimeout(400)}
 await p.evaluate(()=>{location.hash='game'});await p.waitForTimeout(500);await p.evaluate(()=>{startFight();active=true});await p.waitForTimeout(1500);await look('playing')
 await p.evaluate(()=>pauseFight());await p.waitForTimeout(500);await look('paused')
 assert.deepEqual(errors,[]);await b.close();console.log('No-zoom test passed. Tabs: '+tabs.join())
})().catch(e=>{console.error(e);process.exit(1)})
