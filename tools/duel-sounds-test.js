// Sound and random spirits of the Spirit Duels. Server on port 8000. PART=1 (sounds of a whole duel, silent after it and behind a locked
// screen), 2 (switches off = silent), 3 (who comes: random, kept when opened again, nobody of the last three). Run them side by side.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/',part=n=>!process.env.PART||+process.env.PART===n
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const open=async(at,flag,store={},more={})=>{
  const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await x.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await p.addInitScript(([at,flag,store,more])=>{if(localStorage.getItem('vow.pilgrimage.1'))return
   for(const k in store)localStorage.setItem(k,store[k])
   localStorage.setItem('vow.pilgrimage.1',JSON.stringify({days:{'2026-1-1':at},won:[1000,5000,10000,25000,50000,100000].filter(n=>at>=n).length,armed:false,road:{tale:9,past:true,cursor:at,next:at+3000,last:at,omen:at,fortune:0,cliff:true,flags:flag?[flag]:[],serial:9,cleared:0,counts:[0,0,0,0,0],history:[],...more}}))},[at,flag,store,more])
  await p.goto(base+'?nosplash');await p.waitForFunction(()=>window.DuelSounds&&document.querySelector('#wvRoadMap .enter')&&document.readyState==='complete');await p.waitForTimeout(900);await p.mouse.click(5,5);return p
 }
 const duel=async p=>{await p.evaluate(()=>document.querySelector('#wvRoadMap .enter').click());await p.waitForSelector('#trailDuel[open]')}
 const road=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('vow.pilgrimage.1')).road)
 const sound=p=>p.evaluate(()=>{const s=DuelSounds.state;return{audio:s.audio,wind:s.wind,music:s.music,level:s.level,tune:s.tune,counts:s.counts,fight:FightSounds.state.counts}})
 try{
  if(part(1)){
   const p=await open(9000,{id:1,kind:1,at:9000,foe:'chief'});await duel(p)
   await p.waitForFunction(()=>DuelSounds.state.wind);let s=await sound(p);assert(!s.music,'the drums wait for Begin')
   await p.evaluate(()=>{const o=SpiritDuel.swing;let n=0;SpiritDuel.swing=(f,c)=>{const w=o(f,c),r=w.read;let at=null;if(++n%5)for(let t=0;t<w.end;t+=4){const j=w.judge(t);if(j&&(n%2||j==='perfect')){at=t+6;break}}
     w.read=t=>{if(at!==null&&t>=at){at=null;queueMicrotask(()=>document.querySelector('#trailDuel '+(c.guard?'.commands button:nth-child(2)':'.tap')).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0})))}return r(t)};return w}
    setInterval(()=>{const u=document.querySelector('#trailDuel .burst');if(u&&!u.disabled&&!u.hidden)u.click()},100)})
   await p.click('#trailDuel .tap');await p.waitForFunction(()=>DuelSounds.state.music&&DuelSounds.state.level>.08)
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid||false});window.__hid=true;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(500)
   assert.equal((await sound(p)).audio,'suspended','awake behind a locked screen')
   await p.evaluate(()=>{window.__hid=false;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForFunction(()=>DuelSounds.state.audio==='running')
   await p.waitForFunction(()=>/Victory|Driven/.test(document.querySelector('#trailDuel h3').textContent),null,{timeout:80000});s=await sound(p);console.log(s)
   for(const k of ['clash','bright','gong'])assert(s.counts[k]>0,'never heard: '+k)
   for(const k of ['swing','hit','warn','grunt','hurt'])assert(s.fight[k]>0,'never heard: '+k)
   assert(!s.music&&s.counts.win+(s.counts.lose||0)>0,'the end has no sound, or the drums go on')
   await p.click('#trailDuel .tap');await p.waitForFunction(()=>DuelSounds.state.audio==='suspended'&&!DuelSounds.state.wind,null,{timeout:4000})
  }
  if(part(2)){
   const p=await open(9000,{id:1,kind:1,at:9000},{wukongMusic:'off',wukongFightSounds:'off'});await duel(p);await p.click('#trailDuel .tap');await p.waitForTimeout(3000)
   const s=await sound(p);assert.equal(s.audio,'none');assert(!s.music&&!s.wind)
  }
  if(part(3)){
   const met=[];let p=await open(9000,{id:1,kind:1,at:9000},{},{met:['imp','ghost','shaman']});await duel(p)
   const name=()=>p.textContent('#duelName'),first=await name(),r=await road(p);assert.equal(r.met.length,3);assert(!['imp','ghost','shaman'].includes(r.flags[0].foe),'came again too soon')
   await p.click('#trailDuel .back');await p.waitForTimeout(300);await duel(p);assert.equal(await name(),first,'another spirit after opening it again')
   await p.reload();await p.waitForFunction(()=>window.DuelSounds&&document.querySelector('#wvRoadMap .enter')&&document.readyState==='complete');await p.waitForTimeout(900);await duel(p);assert.equal(await name(),first,'another spirit after a restart')
   console.log(await p.evaluate(()=>{const seen={};for(let t=0;t<4;t++){const n={};let met=[];for(let i=0;i<4000;i++){const k=SpiritDuel.draw(t,met);if(t<3&&met.includes(k))throw Error('again');n[k]=(n[k]||0)+1;met=[k,...met].slice(0,3)}seen[t+1]=n;if(Object.keys(n).length!==SpiritDuel.fits(t).length)throw Error('somebody never comes')}return seen}))
  }
  assert.deepEqual(errors,[]);console.log('duel sounds and spirits: ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
