// The Six-Eared Macaque on Home: steps closer and back, the tap, two vows, the duel's door, five vows, nothing said too early. Server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 // past = days from yesterday backwards: k kept, m missed, g rested with a scroll
 async function open(past,mirror={},today=0){
  const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{try{localStorage.setItem('wukong_intro_home_done','true')}catch{}});await p.goto('http://localhost:8000/?nosplash');await p.waitForFunction(()=>window.Mirror?.steps)
  await p.evaluate(([past,mirror,today])=>{
   const make=(done,grace)=>({paid:done.length,copper:0,full:0,bonus:0,done,log:[0,0,0,0,0],goals:db.goals.slice(),...(grace?{grace:true}:{})})
   db.days={[key(past.length+2)]:make([db.tasks[0]])};[...past].forEach((x,i)=>{if(x!=='m')db.days[key(i+1)]=make(x==='k'?[db.tasks[0]]:[],x==='g')})
   if(today)db.days[key()]=make(db.tasks.slice(0,today))
   db.grace={scrolls:0,earned:[],gift:true,asked:key(past.length+2)};db.tips={...db.tips};db.mirror={from:key(past.length),...(mirror.here?{here:key(),met:mirror.met}:{})};persist()},[past,mirror,today])
  await p.goto('about:blank');await p.goto('http://localhost:8000/?nosplash');await p.waitForFunction(()=>window.Mirror?.steps);await p.waitForTimeout(1200)
  await p.evaluate(()=>{document.getElementById('firstSteps')?.close();document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('vowSheet')?.remove()})
  return p}
 const steps=p=>p.evaluate(()=>Mirror.steps()),close=p=>p.context().close()
 for(const [past,want,today] of [['',0],['kkk',0],['m',1],['mm',2],['mmm',3],['kmm',1],['mkmm',2],['gmm',2],['kkkk'+'mmmm',0],['mm',1,1]]){
  const p=await open(past,{},today);assert.equal(await steps(p),want,'steps for '+past)
  assert(!/Six-Eared/i.test(await p.evaluate(()=>document.body.innerText)),'named too early')
  if(past==='mm'&&!today){
   const at=()=>p.evaluate(()=>{const r=document.querySelector('.mirrorHim:not(.gone)')?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]})
   const [x,y]=await at(),coins=()=>p.evaluate(()=>db.satchel.copper),had=await coins();await p.touchscreen.tap(x,y);await p.waitForTimeout(1000)
   assert(!await at(),'still there after a tap');assert.equal(await coins(),had+5);await p.evaluate(()=>draw());assert(!await at(),'back too soon')}
  await close(p)}
 let p=await open('mmmm');assert.equal(await steps(p),4)
 await p.waitForSelector('#mirrorSay',{timeout:9000});assert(/Six-Eared/.test(await p.textContent('#mirrorSay')));await p.click('#mirrorSay');await p.click('#mirrorSay')
 assert(await p.isHidden('#mirrorFace'),'duel before two vows')
 assert(await p.evaluate(()=>migrate(JSON.parse(JSON.stringify(db))).mirror.met),'save loses him')
 await p.evaluate(()=>{checkHabit(0);checkHabit(1)});await p.waitForSelector('#mirrorSay',{timeout:15000});await p.click('#mirrorSay');await p.click('#mirrorSay');await p.click('#mirrorFace')
 assert(/Six-Eared/.test(await p.textContent('#trailDuel h2')));const road=await p.evaluate(()=>localStorage.getItem('vow.pilgrimage.1'))
 await p.click('#trailDuel .back');await p.waitForTimeout(300);assert(await p.isVisible('#mirrorFace'),'gone after a retreat')
 assert.equal(await p.evaluate(()=>localStorage.getItem('vow.pilgrimage.1')),road,'the duel touched the road')
 await p.evaluate(()=>{const real=SpiritDuel.mirror;SpiritDuel.mirror=(...a)=>({...real(...a),hp:1});const swing=SpiritDuel.swing;SpiritDuel.swing=(...a)=>({...swing(...a),judge:()=>'perfect'})})
 const had=await p.evaluate(()=>db.satchel.copper);await p.click('#mirrorFace');await p.click('#trailDuel .tap');await p.waitForTimeout(3200)
 await p.dispatchEvent('#trailDuel .tap','pointerdown',{isPrimary:true,button:0});await p.waitForTimeout(500);assert(/Victory/.test(await p.textContent('#trailDuel h3')),'no win')
 await p.click('#trailDuel .tap');await p.waitForSelector('#mirrorSay');await p.click('#mirrorSay');await p.click('#mirrorSay');await p.waitForTimeout(1200)
 assert.deepEqual(await p.evaluate(()=>[Mirror.steps(),!!db.mirror.here,document.body.classList.contains('mirror-here')]),[0,false,false]);assert.equal(await p.evaluate(()=>db.satchel.copper),had+50);await close(p)
 p=await open('mmmm',{here:1,met:true},5);await p.waitForSelector('#mirrorSay',{timeout:15000});await p.click('#mirrorSay');await p.click('#mirrorSay');await p.waitForTimeout(1200)
 assert(!await p.evaluate(()=>db.mirror.here),'five vows did not send him off');await close(p)
 assert.deepEqual(errors,[]);await b.close();console.log('mirror: all good')})().catch(e=>{console.error(e);process.exit(1)})
