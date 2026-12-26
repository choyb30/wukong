// Bamboo sounds: only bamboo buttons knock (no stamp, red button, tab or X), the scroll clacks a few times, a kept vow knocks once, an unticked one softly, nothing
// while playing or when switched off in Settings. Needs the server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 const p=await b.newPage({viewport:{width:390,height:700},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#today',{waitUntil:'commit'})
 await p.waitForFunction(()=>window.HomeSounds&&document.querySelector('#habits .vowMat'),null,{timeout:60000});await p.waitForTimeout(1500)
 const n=()=>p.evaluate(()=>HomeSounds.state.counts),tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(350)}
 assert.equal((await p.evaluate(()=>HomeSounds.state.audio)),'none','no sound before the first tap')
 const box='#habits .row input[type=checkbox]'
 await tap('#habits label:has(input)');let c=await n();console.log('ticked',c);assert.deepEqual(c,{keep:1})
 await tap('#habits label:has(input)');c=await n();console.log('unticked',c);assert.equal(c.undo,1);assert.equal(c.keep,1)
 await tap('[data-hf=editing]');await tap('[data-hf=editing]');assert.equal((await n()).tap,undefined,'a red stamp is silent')
 const list=await p.evaluate(()=>{const out={};const go=(name,s,root=document)=>{const b=root.querySelector(s);if(!b)throw Error('missing '+name);const f=b.onclick;b.onclick=null;const old=b.getAttribute('onclick');b.removeAttribute('onclick');const a=HomeSounds.state.counts.tap||0;b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()},{once:true});b.click();out[name]=(HomeSounds.state.counts.tap||0)-a;if(old)b.setAttribute('onclick',old);else b.onclick=f}
  go('Details','#cultivation .tag');go('Sleep','#health button');go('Rucksack','#homeScroll button:has(.tag),#homeScroll .tag');go('Settings word','header nav button');go('Game tab','.tabs a[href="#game"]')
  settings();go('menu button','dialog[open] .setBtns button');go('menu X','dialog[open] [aria-label=Close]');modal.close();return out})
 console.log(list);assert.deepEqual(list,{Details:1,Sleep:1,Rucksack:1,'Settings word':0,'Game tab':0,'menu button':1,'menu X':0})
 await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(400)
 const before=(await n()).slat||0,rows=await p.locator('#habits .row').count()
 for(let i=0;i<60;i++){await p.evaluate(()=>scrollBy({top:20,behavior:'instant'}));await p.waitForTimeout(30)}
 const clacks=(await n()).slat-before;console.log(rows,'vows, clacks on the way down the whole page',clacks);assert(clacks>0&&clacks<=rows)
 await p.evaluate(()=>HomeSounds.set(false));const off=await n();await tap('#homeScroll .tag');assert.deepEqual(await n(),off,'the switch turns them off')
 await p.evaluate(()=>{HomeSounds.set(true);document.body.classList.add('playing');const x=document.createElement('button');document.body.append(x);window.was=JSON.stringify(HomeSounds.state.counts);x.click();x.remove()})
 assert.equal(JSON.stringify(await n()),await p.evaluate(()=>was),'silent while playing')
 await p.evaluate(()=>{document.body.classList.remove('playing');settings()});assert(await p.locator('#homeSounds').isChecked())
 assert.deepEqual(errors,[]);await b.close();console.log('home sounds ok')
})().catch(e=>{console.error(e);process.exit(1)})
