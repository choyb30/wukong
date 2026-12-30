// Plays Spirit Duels on the real screen with real presses. Server on port 8000. PART=1 to 4 for one duel (run them side by side). SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const open=async(kind,at,id,size={width:390,height:844})=>{
  const x=await b.newContext({viewport:size,serviceWorkers:'block',deviceScaleFactor:process.env.SHOTS?2:1}),p=await x.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await p.addInitScript(([kind,at,id])=>{
   if(localStorage.getItem('vow.pilgrimage.1'))return
   localStorage.setItem('vow.pilgrimage.1',JSON.stringify({days:{'2026-1-1':at},won:[1000, 5000, 10000, 25000, 50000, 100000].filter(n=>at>=n).length,armed:false,road:{cursor:at,next:at+3000,last:at,omen:at,fortune:0,flags:[{id,kind,at}],serial:id,cleared:0,counts:[0,0,0,0,0],history:[]}}))
  },[kind,at,id])
  await p.goto(base+'?nosplash');await p.waitForFunction(()=>window.SpiritDuel&&document.querySelector('#wvRoadMap .enter')&&document.readyState==='complete');await p.waitForTimeout(1200)
  await p.evaluate(()=>{const o=SpiritDuel.swing;SpiritDuel.swing=(...a)=>{const s=o(...a);if(s.trick)(window.tricks??={})[s.trick]=1;return s}
   document.querySelector('#wvRoadMap .enter').click()})
  await p.waitForSelector('#trailDuel[open]');await p.waitForTimeout(400);return p
 }
 const state=p=>p.evaluate(()=>{const q=x=>document.querySelector('#trailDuel '+x);return q('h3')&&{title:q('h3').textContent,info:q('.info').textContent,hp:parseInt(q('b').textContent),foe:parseInt(q('.enemyhp').getAttribute('aria-label')),burst:!q('.burst').disabled,name:q('#duelName').textContent}})
 const press=async(p,sel)=>{const r=await p.locator('#trailDuel '+sel).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(40);await p.mouse.up()}
 const part=n=>!process.env.PART||+process.env.PART===n
 let n=0;const shot=async(p,name)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 // skill 1 = taps as the needle meets the zone, 0 = never taps
 async function play(p,skill,name){
  await shot(p,name+'-start');await press(p,'.tap');await p.waitForTimeout(500);await shot(p,name+'-says');let most=0,pics={}
  for(let i=0;i<120;i++){
   const s=await state(p);if(/Victory|Driven back/.test(s.title)){await p.waitForTimeout(500);await shot(p,name+'-end');return{...await state(p),most,tricks:await p.evaluate(()=>Object.keys(window.tricks||{}))}}
   most=Math.max(most,+(/of (\d)/.exec(s.title)||[0,0])[1])
   if(!skill){await p.waitForTimeout(250);continue}
   if(s.burst){await press(p,'.burst');await p.waitForTimeout(300);continue}
   const side=await p.evaluate(()=>new Promise(done=>{const end=performance.now()+6000,q=x=>document.querySelector('#trailDuel '+x);let old
    const look=()=>{const h=q('h3').textContent,live=!q('.track').disabled&&!q('.track').hidden,a=parseFloat(q('.track i').style.left),z=parseFloat(q('.track span').style.left),w=parseFloat(q('.track span').style.width)
     if(/Victory|Driven/.test(h)||performance.now()>end)return done('')
     const v=Math.abs(a-(old??a));old=a
     if(live&&v>0&&Math.abs(a-z)<=w*.5&&v<20)return done(q('.track').classList.contains('guard')?'guard':'strike')
     requestAnimationFrame(look)};look()}))
   if(!side)continue
   if(!pics[side]){pics[side]=1;await shot(p,name+'-'+side)}
   else await press(p,side==='guard'?'.commands button:nth-child(2)':'.tap')
   await p.waitForTimeout(60);const t=await state(p)
   if(/HP/.test(t.title)&&!pics.hurt){pics.hurt=1;await shot(p,name+'-hurt')}
   if(/angry/.test(t.title)&&!pics.angry){pics.angry=1;await shot(p,name+'-angry')}
  }
  throw Error(name+': the duel never ended')
 }
 try{
  let p,r
  if(part(1)){p=await open(1,9000,1);r=await play(p,0,'idle');console.log('standing still',r)
  assert(/Driven/.test(r.title)&&r.hp===0,'doing nothing must lose')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('vow.pilgrimage.1')).road.flags.length),1,'the encounter must stay after a defeat')
  await press(p,'.tap');await p.waitForTimeout(200);assert(!await p.$('#trailDuel'),'the way back is stuck');await p.context().close()}
  if(part(2)){p=await open(1,9000,1);r=await play(p,1,'chieftain');console.log('played',r)
  if(/Victory/.test(r.title)){assert(await p.$('#trailDuel[open]'),'the winning tap closed the card')
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('vow.pilgrimage.1')).road.cleared),1);await press(p,'.tap');await p.waitForTimeout(200);assert(!await p.$('#trailDuel'))}
  await p.context().close()}
  if(part(3)){p=await open(4,60000,3,{width:375,height:667});r=await play(p,1,'marshal');console.log('played',r);await p.context().close()}
  if(part(4)){p=await open(3,9000,1);await press(p,'.tap');await p.waitForTimeout(500);await shot(p,'chest');console.log('chest',await state(p));await p.context().close()}
  assert.deepEqual(errors,[]);console.log('spirit duels on screen: ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
