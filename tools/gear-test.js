// The gear of 18 to 42 habits, the gifts of the Dragon Palace and what each piece does in a fight (gear.js).
// Server on port 8000 (or BASE_URL). CHROME=/path/to/chrome node tools/gear-test.js   (SHOTS=folder also takes pictures)
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/?nosplash'
const T=['Drink water','Exercise','Read 10 pages','Meditate','Complete daily priorities']
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const save=(n,more={})=>{const days={};for(let i=0;n>0;i++,n-=5)days[day(i)]={done:T.slice(0,Math.min(5,n)),log:[0,0,0,0,0]};return {version:2,tasks:T,goals:[8,2200,140,250,70],days,wins:0,...more}}
const all=t=>Object.fromEntries(['head','chest','belt','weapon','shoulders','gloves','pants','shoes'].map(k=>[k,t]))
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 async function page(s,hash='#game'){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:process.env.SHOTS?2:1,serviceWorkers:'block'}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(v=>{if(!sessionStorage.s){sessionStorage.s=1;localStorage.wukong1=JSON.stringify(v);localStorage.wukong_onboarding_done='1'}},s)
  await p.goto(url+hash);await p.waitForFunction(()=>typeof LoadoutSheet!=='undefined'&&typeof PalaceQuests!=='undefined');return p
 }
 // one piece about every four habits, none of them the iron staff
 let p=await page(save(16,{loadout:all(2)}))
 const steps=await p.evaluate(()=>{const H=WukongHabitProgression,out=[];for(let n=15;n<=60;n++)for(const k of H.LOADOUT_SLOTS)if(H.loadoutCap(k,n,0)>H.loadoutCap(k,n-1,0))out.push(k+n);return out})
 assert.deepEqual(steps,['shoulders15','shoes18','pants22','gloves26','belt30','chest34','head38','shoulders42'])
 // the gifts are put on in the story and survive a reload; the save keeps the rest
 p=await page(save(45,{loadout:all(3),palace:{step:7}}))
 assert.deepEqual(await p.evaluate(()=>[Gear.gifts(),['shoes','chest','head','weapon','belt'].map(Gear.cap),Gear.worn('weapon')]),[{weapon:4,shoes:4,chest:4,head:4},[4,4,4,4,3],3])
 const hp=await p.evaluate(()=>{const h=stats.hp;Gear.dress('shoes','chest','head');persist();return [h,stats.hp]});assert.equal(hp[1]-hp[0],4+35+6)
 await p.reload();await p.waitForFunction(()=>typeof Gear!=='undefined'&&!!stats);assert.deepEqual(await p.evaluate(()=>['shoes','chest','head','belt'].map(Gear.worn)),[4,4,4,3])
 // no jade before he is a Warrior, no gold before he is the Monkey King; the strength is there all the same
 const seen=await p.evaluate(()=>{const was=formStage,out=[0,2,3,4].map(f=>{formStage=f;return [Gear.name('belt',3),Gear.name('gloves',4),Gear.name('chest',4),Gear.look('chest',4),Gear.look('weapon',4),Gear.hidden('chest',4)]});formStage=was;return out})
 const young=['Studded fighter’s sash','Master-made bronze bracers','Golden dragon mail',2,4,true]
 assert.deepEqual(seen,[young,young,['Warrior’s sash','Master-made jade-scale bracers','Golden dragon mail',3,4,true],['Warrior’s sash','Golden jade bracers','Golden dragon mail',4,4,false]])
 // older saves: a later map keeps what was worn, the first map starts clean
 p=await page(save(40,{wins:1,loadout:{...all(0),chest:4,shoulders:3}}))
 assert.deepEqual(await p.evaluate(()=>[db.gearKept,Gear.worn('chest'),Gear.worn('shoulders'),Gear.cap('head')]),[{chest:4,shoulders:3},4,3,3])
 // in a fight
 p=await page(save(45,{loadout:all(2)}));await p.evaluate(()=>{startFight();active=false})
 const f=await p.evaluate(()=>{
  const r=run,out={},wear=t=>{for(const k in db.loadout)db.loadout[k]=t;r.blows=0;r.risen=false;r.saved=false;r.gust=0},see=()=>{
   r.hp=100;const blows=[Gear.soften(r,40),Gear.soften(r,40),Gear.soften(r,40)],dead=Gear.soften(r,500),inv=Gear.safe(r,.62),again=Gear.soften(r,500)
   Gear.dodged(r);return {blows,dead,inv,again,gust:r.gust,pace:Gear.pace(r),rest:Gear.rest(1.2),qi:Gear.dodgeQi(8),brew:Gear.brew(35),heavy:Gear.heavyWait(2),finish:[2,3].map(Gear.finish)}}
  wear(2);out.t3=see();wear(3);out.t4=see();db.palace={step:7};wear(4);out.t5=see()
  r.travel={};Gear.tick(r,.1);out.walk=[r.blows,r.risen,r.gust];return out})
 const none={blows:[40,40,40],dead:500,inv:.62,again:500,gust:0,pace:1,rest:1.2,qi:8,brew:35,heavy:2,finish:[1,1]},jade={blows:[26,40,40],dead:500,inv:.62,again:500,gust:2,pace:1.2,rest:1,qi:14,brew:45,heavy:1.5,finish:[1,1.2]}
 assert.deepEqual(f.t3,none);assert.deepEqual(f.t4,jade);assert.deepEqual(f.t5,{...jade,blows:[26,26,40],dead:99,inv:1.3,gust:3.5})
 assert.deepEqual(f.walk,[0,false,0])
 // every form wears every piece he can have: a picture for each look, and it is really drawn
 for(const form of [0,1,2,3,4]){
  p=await page(save(45,{form,loadout:all(1),palace:{step:8}}))
  await p.evaluate(()=>{document.querySelector('#firstSteps')?.remove();LoadoutSheet.open('chest')});await p.waitForFunction(()=>WornGear.has(formStage))
  const got=await p.evaluate(()=>{
   const cv=document.createElement('canvas');cv.width=400;cv.height=620;const c=cv.getContext('2d',{willReadFrequently:true}),slots=['head','chest','belt','shoulders','gloves','pants','shoes'],out=[],tiers=Object.fromEntries(slots.map(k=>[k,1]))
   const shot=t=>{c.clearRect(0,0,400,620);WornGear.draw(c,200,592,t,1,formStage);return c.getImageData(0,0,400,620).data},base=shot(tiers)
   for(const k of slots)for(const n of [0,2,3,4]){const d=shot({...tiers,[k]:n});let q=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-base[i])+Math.abs(d[i+1]-base[i+1])+Math.abs(d[i+3]-base[i+3])>40)q++;out.push([k,n,q])}
   let edge=0;const d=shot(Object.fromEntries(slots.map(k=>[k,4])));for(let y=0;y<620;y++)for(const x of [0,399])if(d[(y*400+x)*4+3]>20)edge++
   return {form:formStage,out,edge}})
  assert.equal(got.form,form);assert.equal(got.edge,0);assert.deepEqual(got.out.filter(o=>o[2]<60&&!(o[0]==='head'&&(form<3||o[1]<3))&&!(form===0&&o[0]==='gloves')),[],'form '+form)
 }
 // the Game tab shows him in the gear he has on, drawn anew when it changes; practice keeps the plain picture
 p=await page(save(45,{form:2,loadout:all(2)}));await p.waitForSelector('.wornHim');await p.waitForTimeout(300)
 const him=await p.evaluate(()=>{const look=()=>document.querySelector('.wornBody').toDataURL().length+document.querySelector('.wornBody').toDataURL().slice(2000,60000),one=look(),n=[...document.querySelectorAll('.wornHim canvas')].map(v=>v.className)
  db.loadout.shoulders=1;menu();const two=look(),t=performance.now();for(let i=0;i<5;i++)menu();const ms=(performance.now()-t)/5
  const hidden=document.querySelector('.homeHim img').hidden;setFree(true);const free=!!document.querySelector('.wornHim');return {n,changed:one!==two,hidden,free,ms}})
 console.log('Game tab redraw',him.ms.toFixed(1),'ms');assert.deepEqual([him.n,him.changed,him.hidden,him.free],[['wornTail','wornBody','wornWheat'],true,true,false])
 if(process.env.SHOTS){
  const shot=async(p,n)=>{await p.waitForTimeout(900);await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})}
  const near=p=>p.evaluate(()=>{document.querySelector('#firstSteps')?.remove();startFight();const f=run.land.wild.safeFire;run.px=f.x;run.py=f.y+50;run.travel.auto=false})
  p=await page(save(36,{form:0,loadout:{...all(2),shoes:3,pants:3,gloves:3,belt:3}}));await near(p);await p.evaluate(()=>LoadoutSheet.open('chest'));await shot(p,'sheet-ready')
  await p.evaluate(()=>LoadoutSheet.close());await p.evaluate(()=>LoadoutSheet.open('shoulders',3));await shot(p,'sheet-locked')
  for(const [form,mix] of [[1,{...all(2),chest:1,gloves:0}],[2,{...all(2),shoulders:1,pants:1}],[3,{...all(3),chest:2,shoulders:1}],[4,{...all(4),chest:3,shoulders:2,pants:2}]])for(const [n,l] of [['own',all(form===4?4:form)],['mix',mix]]){
   p=await page(save(45,{form,loadout:l,palace:{step:8},wolf:{won:true},scenes:['scrap']}));await near(p);await p.evaluate(()=>LoadoutSheet.open('chest',db.loadout.chest));await p.waitForFunction(()=>WornGear.has(formStage));await shot(p,'form'+form+'-'+n)
  }
  p=await page(save(45,{form:0,loadout:{...all(3),weapon:4,chest:4,head:4,shoes:4},palace:{step:8}}));await near(p);await p.evaluate(()=>LoadoutSheet.open('head',4));await shot(p,'sheet-gifts')
  p=await page(save(16,{form:0,loadout:{...all(1),chest:2,gloves:2,shoulders:0}}));await near(p);await p.evaluate(()=>LoadoutSheet.open('chest'));await shot(p,'sheet-mix')
  await p.evaluate(()=>{LoadoutSheet.close();LoadoutSheet.open('shoulders',2)});await shot(p,'sheet-try')
 }
 assert.deepEqual(errors,[]);await b.close();console.log('PASS gear steps, gifts, older saves, every piece in a fight')
})().catch(e=>{console.error(e);process.exit(1)})
