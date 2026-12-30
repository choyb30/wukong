// Losing to a boss and going back in, on the first map: he wakes at a shrine close by with half health and Shaken, standing still there
// fills his health, Shaken and used brews stay. Also the walking map, and nothing changes in a replay. Server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await x.newPage();p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 const load=async()=>{await p.waitForFunction(()=>window.PalaceQuests&&window.LoadoutSheet&&document.readyState==='complete');await p.waitForTimeout(700)}
 await p.goto(base+'?nosplash#game');await load()
 const shot=async n=>{if(process.env.SHOTS){await p.waitForTimeout(1200);await p.evaluate(()=>paint());await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg',type:'jpeg',quality:85})}}
 // A save somewhere in the story, then into the place.
 const open=(wave,more,extra=[])=>p.evaluate(([wave,more,extra])=>{
  active=false;run=null;panel.innerHTML='';db.days={};for(let i=0;i<9;i++)db.days[key(i)]={paid:0,copper:0,full:0,bonus:0,goals:db.goals.slice(),log:[0,0,0,0,0],done:db.tasks.slice(0,5)}
  delete db.shaken;db.brewsUsed=2;db.bridges=true;db.sealNodes=[1,1,1];db.scenes=Object.fromEntries(Object.keys(StoryScenes.SCENES||{}).map(k=>[k,1]))
  db.tips=Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map(k=>[k,1]));db.palace=undefined
  db.checkpoint={level:0,world:4,wave,power:1.3,hp:200,px:0,py:0,ground:2,survivors:Array(7).fill(0),collected:[...Array(wave).keys()].map(i=>100+i).concat(99,10,11,12,45,30,20,110,111,112,113,115,extra)}
  Object.assign(db,more);draw();persist();startFight();active=true
 },[wave,more,extra])
 const state=()=>p.evaluate(()=>({hp:run.hp/stats.hp,shaken:db.shaken||0,used:brewsUsed(run),travel:!!run.travel,at:LoadoutSheet.atShrine(),msg:run.hall?run.hall.note:run.message,x:run.hall?run.x:run.px,y:run.hall?run.y:run.py,sub:run.subzone||null,hall:!!run.hall}))
 // Lose through the real defeat card.
 const lose=()=>p.evaluate(()=>{active=false;run.hp=0;showDefeatCard(run);const t=[...panel.querySelectorAll('button')].map(b=>b.textContent.trim());const s=panel.querySelector('p').textContent;panel.querySelector('button').click();return {t,s}})
 const rest=s=>p.evaluate(s=>{keys.clear();drag=null;active=true;for(let t=0;t<s;t+=1/60){run.walk=0;step(1/60);run.travel&&(run.walk=0)}},s)
 const check=async(name,where)=>{
  const c=await lose();assert.deepEqual(c.t,['Rest at Shrine'],name);if(where)assert(c.s.includes(where),name+': '+c.s)
  let s=await state();console.log(name,JSON.stringify(s));assert(s.travel&&s.at,name+' wakes at a shrine');assert(s.hp>.45&&s.hp<.56,name+' half health');assert(s.shaken>100,name+' shaken');assert.equal(s.used,2,name+' brews stay used')
  await shot(name)
  await rest(3.2);s=await state();assert(s.hp===1,name+' rested '+s.hp);assert(s.shaken>100,name+' still shaken');assert.equal(s.used,2,name+' brews still used')
  return s}
 try{
  // The Jade Lion
  await open(3,{},[103,117,118]);await p.evaluate(()=>{const s=run.land.wild.secrets[0];run.px=s.x;run.py=s.y;run.hall={note:'',until:0};run.travel={};run.x=384;run.y=300;wakeLion(run);run.wave=run.wave})
  await check('lion','the Cave Shrine');await p.evaluate(()=>{wakeLion(run)});assert.equal(await p.evaluate(()=>run.foes.length&&run.foes[0].hp===run.foes[0].max&&!run.travel),true)
  // The top pupil
  await open(5,{},[]);await p.evaluate(()=>lingtai.enter(run));await p.evaluate(()=>{const f=PupilFight.foe(957,1907);engageRoam(run,{topPupil:true,name:'Top pupil',foes:[f],arenaX:905,arenaY:1915,arenaR:278,wide:false})})
  await check('pupil','the School Shrine')
  // Crab and serpent
  for(const [kind,step,x,y,name] of [['crab',1,900,3045,'Coral Gate'],['serpent',4,898,372,'Pillar']]){
   await open(9,{palace:{step:step,in:true,tried:[],at:null}},[190,191,192]);await p.evaluate(([kind,x,y])=>{if(run.subzone!=='palace')PalaceQuests.arrive(run);const f=SeaFights.foe(kind,x,y);engageRoam(run,{sea:kind,name:kind,foes:[f],arenaX:x,arenaY:y,arenaR:225,wide:false})},[kind,x,y])
   await check(kind,name)}
  // The walking map
  await open(9,{});for(const [n,name] of [[0,'the Crimson Arbor Shrine'],[1,'the Emerald Fang Shrine']]){
   await p.evaluate(name=>{const s=shrineSpot(run,CAMP_SHRINES.find(s=>s.name===name));run.px=run.x=s.x;run.py=run.y=s.y;run.hp=Math.ceil(stats.hp/2);run.notice=0;active=true},name);await shot('map'+n)
   await rest(3);const s=await state();assert.equal(s.hp,1,name);console.log(name,JSON.stringify(s))}
  // Walking past does not heal, and neither does standing away from a shrine.
  await p.evaluate(()=>{run.hp=20;run.py-=900});await rest(1);assert((await state()).hp<.5)
  assert.deepEqual(errors,[]);console.log('Rematches: all passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
