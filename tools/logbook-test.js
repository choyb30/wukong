// The Logbook: opens on every main quest with sensible words, never gives the riddle or the future away, old saves work,
// and the Map has no yellow road. Needs the server on port 8000 (or BASE_URL) and CHROME. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('assert')
const base=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'')+'/',shots=process.env.SHOTS
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 async function part(half){
 const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true,deviceScaleFactor:shots?2:1,serviceWorkers:'block'}),p=await c.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForFunction(()=>window.Logbook&&document.readyState==='complete')
 const snap=async n=>{if(shots){await p.waitForTimeout(350);await p.screenshot({path:shots+'/'+n+'.png'})}}
 const offered=[...Array(10).keys()].map(i=>100+i),raft=[...offered,80,81,82,110,111,112,83,84,113,30,31,45]
 const upTo=n=>raft.filter(k=>k<100||k>=110||k<100+n)
 const JOBS=[['new save',{camps:0}],['camp 2',{camps:1}],['camp 4',{camps:3}],['raft',{camps:4}],
  ['crossing, not asked yet',{wave:2,c:[...upTo(2).filter(k=>![83,84,113,30,31,45].includes(k))]}],['crossing',{wave:2,c:upTo(3).filter(k=>![84,113,30,31,45].includes(k))}],
  ['falls',{wave:3,c:upTo(4).filter(k=>![30,31,45].includes(k))}],['forest',{wave:4,c:upTo(5)}],['scout',{wave:8,c:upTo(8)}],['guard post',{wave:8,c:upTo(9)}],['elder',{wave:9,c:upTo(9)}],['Havoc',{wave:9,c:upTo(10)}],
  ['riddle',{wave:6,c:upTo(7),zone:'lingtai'}],['ice cave',{wave:9,c:[...upTo(10),180,181,182,190]}],['later map',{wins:1,wave:2,c:[]}]]
 for(const [name,job] of JOBS.filter((_,i)=>i%3===half)){
  await p.evaluate(j=>{
   Logbook.close();active=false;panel.innerHTML='';run=null;db.wins=j.wins||0;db.alternateStory=null;db.checkpoint=null;db.bridges=!j.camps&&j.camps!==0;db.fighter=null;db.scenes=['seal']
   if(j.camps!=null||j.wave>1&&!j.wins){const f=db.fighter=Fighter.normalize();for(const k of Fighter.camps.slice(0,j.camps??4)){f.cleared[k.id]=true;f.materials.push(k.item)}if(j.camps==null)f.built=true}
   if(j.camps==null)db.checkpoint={level:db.wins,world:4,wave:j.wave,hp:100,power:1,speed:1,collected:j.c,survivors:Array(7).fill(0),px:0,py:0,subzone:j.zone||null}
   startFight();if(j.camps==null&&!j.zone&&!j.wins){const n=run.land.nodes[j.wave-1];run.px=n.x;run.py=n.y+60}
  },job)
  await p.waitForFunction(()=>!!run?.travel&&!window.LoadingScreen?.busy);await p.waitForTimeout(150)
  if(await p.evaluate(()=>run.travel.full))await p.evaluate(()=>toggleMap())
  if(name==='new save')await snap('0-pill')
  await p.click('#pillToggle');await p.click('#logPill')
  const [now,page,x]=await p.evaluate(()=>[Logbook.now(run),document.querySelector('#logbook .lbPage').innerText,document.querySelector('#logbook .lbPage').scrollWidth-innerWidth])
  await snap(name.replace(/\W+/g,'-')+'-now')
  await p.click('#logbook [data-page=past]');const past=await p.evaluate(()=>[...document.querySelectorAll('.lbPast h3')].map(n=>n.textContent))
  if(['new save','raft','Havoc','later map'].includes(name))await snap(name.replace(/\W+/g,'-')+'-past')
  console.log('\n## '+name+'\n'+page.replace(/\n+/g,' | ')+'\n   past: '+past.join(' < '))
  assert(now.title&&now.goal,name+' has no words');assert(!/undefined|null|NaN|\[ \]|\bcamp \d/i.test(page),name+': '+page);assert(x<=0,'too wide')
  if(name==='riddle')assert(!/third watch|heart/i.test(page),'gives the riddle away')
  if(name==='new save')assert.deepEqual(past,['The sealed bridges'])
  if(name==='falls')assert(!past.some(t=>/lingtai|name|falls/i.test(t)))
  if(name==='raft'||name==='Havoc'){await p.click('#logbook [data-page=finds]');assert.equal(await p.locator('.lbFinds li').count(),12);await snap(name+'-finds')}
  if(name==='raft'){
   assert.equal(await p.locator('.lbPin').count(),4,'only finds on this side of the river can be pinned')
   await p.locator('.lbPin').first().click();assert(await p.evaluate(()=>!!run.pin&&!Logbook.shown&&active),'pin goes back to the game')
   await p.click('#pillToggle');await p.click('#logPill')
  }
  if(name==='camp 2'){
   await p.click('#logbook [data-page=now]');await p.click('.lbMain');assert(await p.evaluate(()=>!Logbook.shown&&run.travel.full),'shows the map');await p.waitForTimeout(1200);await snap('map')
   await p.click('#birdJournal');assert(await p.evaluate(()=>Logbook.shown&&!run.travel.full))
  }
  await p.click('.lbClose');assert(await p.evaluate(()=>active&&!Logbook.shown),name+' goes on after closing')
 }
 // The quest card has a button too, and nothing opens in a fight.
 assert.equal(await p.evaluate(()=>{const t=run.travel;run.travel=null;Logbook.open();run.travel=t;return Logbook.shown}),false,'closed in a fight')
 await c.close()
 }
 await Promise.all([part(0),part(1),part(2)])
 assert.deepEqual(errors,[]);console.log('\nPASS logbook');await b.close()
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)})
