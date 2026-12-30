// The end of Map 1 and lost boss fights: after Havoc nothing skips the Dragon Palace, the next map is the Underworld,
// a save that skipped the palace is led back to it, and no boss there offers an instant retry. Server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const open=async save=>{const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await x.newPage();p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  const load=async()=>{await p.waitForFunction(()=>window.PalaceQuests&&window.UnderworldQuests&&window.LoadoutSheet&&document.readyState==='complete');await p.waitForTimeout(700)}
  await p.goto(base+'?nosplash#game');await load()
  await p.evaluate(more=>{
   db.days={};for(let i=0;i<9;i++)db.days[key(i)]={paid:0,copper:0,full:0,bonus:0,goals:db.goals.slice(),log:[0,0,0,0,0],done:db.tasks.slice(0,5)}
   db.bridges=true;db.sealNodes=[1,1,1];db.checkpoint={level:0,world:4,wave:9,power:1.5,hp:200,px:0,py:0,survivors:Array(7).fill(0),collected:[...Array(10).keys()].map(i=>100+i).concat(99,10,11,12,45,80,81,82,83,84,85,86,89,90,110,111,112,113,114,115,116,132,133,134,135,180,181,182)}
   Object.assign(db,more);draw();persist()},save||{})
  await p.reload();await load();return p}
 const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg',type:'jpeg'})}
 const btns=p=>p.evaluate(()=>[...panel.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()))
 const press=(p,t)=>p.evaluate(t=>[...panel.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(t)).click(),t)
 const st=p=>p.evaluate(()=>({wins:db.wins,sub:run?.subzone||null,step:db.palace?.step||0,uq:run?.uq?.step??null,land:run?.land?.id,free:freeMode,form:formStage,stage,q:run?.travel&&mission(run)?.title}))
 try{await Promise.all([
  (async()=>{ // 1. After Havoc
   const p=await open();await p.evaluate(()=>{startFight();run.wave=10;finish(true)})
   assert.deepEqual(await btns(p),['Follow the tracks','Go to the Dragon Palace first']);await shot(p,'havoc')
   await press(p,'Go to the Dragon Palace first');await p.waitForTimeout(600);let s=await st(p);assert.equal(s.step,1);assert.equal(s.wins,0);assert.equal(s.q,'The Dragon Palace');await shot(p,'palace-first')
   assert(!(await p.evaluate(()=>{pauseFight();return panel.textContent})).includes('next map'))
   // 2. The end of the map
   await p.evaluate(()=>{panel.innerHTML='';db.palace={step:7,in:true,tried:[],at:null};run=null;startFight();PalaceQuests.surface(run)})
   await shot(p,'end');await press(p,'Go on to the next map');await p.waitForTimeout(3000);s=await st(p)
   assert.equal(s.wins,1);assert.equal(s.sub,'underworld');assert.equal(s.uq,0);assert.equal(s.form,s.stage);await shot(p,'underworld')
   await p.evaluate(()=>{db.under={step:2};persist()});await p.reload();await p.waitForFunction(()=>window.UnderworldQuests&&document.readyState==='complete'&&panel.querySelector('.gold'));await p.waitForTimeout(700)
   await shot(p,'start-screen');await press(p,'Play');await p.waitForTimeout(1500);s=await st(p);assert.equal(s.sub,'underworld');assert.equal(s.uq,2,'goes on where he was')
   await p.evaluate(()=>{pauseFight()});await press(p,'Leave the Underworld');await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>freeMode||!!mountainReplay||!!run),false)
   await p.evaluate(()=>{oldSea()});assert(/blessing/i.test(await p.evaluate(()=>panel.textContent)));await press(p,'+25% attack');await press(p,'Next level');assert.equal((await st(p)).land,1,'the old sea map is still there')
  })(),
  (async()=>{ // 3. A save that skipped the palace
   const p=await open({wins:1,checkpoint:undefined,gift:{level:1,index:-1,limited:false}});await shot(p,'skipped-start');await press(p,'Play');await p.waitForTimeout(1500)
   let s=await st(p);assert.equal(s.land,0);assert.equal(s.step,1);assert.equal(s.q,'The Dragon Palace');assert.equal(s.form,s.stage);await shot(p,'skipped-play')
   await p.evaluate(()=>{db.palace.step=7;const f=run.land.wild.falls;PalaceQuests.arrive(run)});await p.evaluate(()=>PalaceQuests.surface(run))
   await press(p,'Go on to the next map');await p.waitForTimeout(1500);s=await st(p);assert.equal(s.sub,'underworld');assert.equal(s.wins,1)
  })(),
  (async()=>{ // 4. No instant retry
   const p=await open()
   for(const [name,set] of [['hall',()=>{run.hall=true}],['lingtai',()=>{run.hall=null;run.subzone='lingtai'}],['palace',()=>{run.subzone='palace'}]]){
    await p.evaluate(()=>{if(!run){startFight();active=false}});await p.evaluate(set);await p.evaluate(()=>showDefeatCard(run));assert.deepEqual(await btns(p),['Rest at Shrine'],name);await shot(p,'defeat-'+name)}
  })()
 ]);assert.deepEqual(errors,[]);console.log('End of Map 1: all passed')}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
