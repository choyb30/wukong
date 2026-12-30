// Pausing just before, during and just after a defeat: the defeat card must always be there on the way back, and lead out of the fight.
// Ways to pause: leaving the app (blur), the Home tab and back, a window over the game. Server on port 8000. KIND=camp, lion, pupil or ravine for one. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[],bad=[]
 const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await x.newPage();p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 const load=async()=>{await p.waitForFunction(()=>window.PalaceQuests&&window.LoadoutSheet&&document.readyState==='complete');await p.waitForTimeout(700)}
 await p.goto(base+'?nosplash#game');await load()
 let shots=0
 const shot=async n=>{if(process.env.SHOTS){await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOTS+'/'+(++shots)+'-'+n.replace(/\W+/g,'-')+'.jpg',type:'jpeg',quality:85})}}
 const open=(wave,extra=[],camp=false)=>p.evaluate(([wave,extra,camp])=>{
  active=false;run=null;panel.innerHTML='';db.days={};for(let i=0;i<9;i++)db.days[key(i)]={paid:0,copper:0,full:0,bonus:0,goals:db.goals.slice(),log:[0,0,0,0,0],done:db.tasks.slice(0,5)}
  delete db.shaken;db.brewsUsed=2;db.bridges=true;db.sealNodes=[1,1,1];db.scenes=['birth','seal','camp','king','village','stay','ruins','scrap','wolf','bow']
  db.tips=Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map(k=>[k,1]));db.palace=undefined;db.ravine={step:0,done:true}
  if(camp){db.checkpoint=undefined;db.fighter=Fighter.normalize({cleared:[true,false,false,false],drinks:2})}
  else db.checkpoint={level:0,world:4,wave,power:1.3,hp:200,px:0,py:0,ground:2,survivors:Array(7).fill(0),collected:[...Array(wave).keys()].map(i=>100+i).concat(99,10,11,12,45,30,20,110,111,112,113,115,extra)}
  draw();persist();startFight();active=true
 },[wave,extra,camp])
 // Into each kind of fight.
 const fights={
  camp:async()=>{await open(0,[],true);await p.evaluate(()=>{const o=Fighter.target(run);run.px=run.x=o.x;run.py=run.y=o.y+60;engage(run,o,false)})},
  lion:async()=>{await open(3,[103,117,118]);await p.evaluate(()=>{const s=run.land.wild.secrets[0];run.px=s.x;run.py=s.y;run.hall={note:'',until:0};run.travel={};run.x=384;run.y=300;wakeLion(run)})},
  pupil:async()=>{await open(5);await p.evaluate(()=>{lingtai.enter(run);engageRoam(run,{topPupil:true,name:'Top pupil',foes:[PupilFight.foe(957,1907)],arenaX:905,arenaY:1915,arenaR:278,wide:false})})},
  ravine:async()=>{await p.evaluate(()=>{active=false;run=null;panel.innerHTML='';const at=Ravine.LESSONS.findIndex(l=>l.fight===0);Ravine.begin(true,at);Ravine.battle(run,0);active=true});await p.waitForFunction(()=>!window.LoadingScreen?.busy&&active);await p.waitForTimeout(300)}}
 const go=ms=>p.waitForTimeout(ms)
 const leaves={
  app:async()=>{await p.evaluate(()=>dispatchEvent(new Event('blur')));await go(250)},
  home:async()=>{await p.evaluate(()=>{location.hash='today'});await go(400);await p.evaluate(()=>{location.hash='game'});await go(400)},
  window:async()=>{await p.evaluate(()=>popup('<p>A window over the game</p>'));await go(250);await p.evaluate(()=>modal.close());await go(150)}}
 const card=()=>p.evaluate(()=>!!panel.querySelector('.defeatOverlay')),resume=()=>p.evaluate(()=>{const b=[...panel.querySelectorAll('button')].find(b=>/^Resume$/.test(b.textContent.trim()));b?.click();return !!b})
 try{
  for(const [kind,start] of Object.entries(fights))if(!process.env.KIND||process.env.KIND===kind)for(const [way,leave] of Object.entries(leaves))for(const when of ['before','during','after']){
   const name=kind+' · '+way+' · '+when
   await start();await p.evaluate(()=>{for(const f of run.foes)f.stunned=99})
   assert(await p.evaluate(()=>!run.travel&&active),name+': no fight')
   if(when==='before'){await leave();await resume();await go(60)}
   await p.evaluate(()=>{run.hp=0})
   await p.waitForFunction(()=>run?.dying,null,{timeout:8000}).catch(async()=>{throw Error(name+': did not fall '+await p.evaluate(()=>JSON.stringify({active,hp:run?.hp,travel:!!run?.travel,panel:panel.textContent.slice(0,90),modal:modal.open})))})
   if(when==='during')await go(400)
   if(when==='after')await p.waitForFunction(()=>panel.querySelector('.defeatOverlay'),null,{timeout:20000})
   const first=kind==='camp'&&way==='app'&&when==='after'
   if(first)await shot(name+' dead')
   if(when!=='before'){await leave();if(first)await shot(name+' paused');await resume()}
   const ok=await p.waitForFunction(()=>panel.querySelector('.defeatOverlay'),null,{timeout:12000}).then(()=>true,()=>false)
   if(first||!ok&&shots<4)await shot(name+' back')
   if(!ok){bad.push(name);console.log('STUCK  '+name);continue}
   // The button on the card really leads out: alive, walking, same brews used.
   await p.click('.defeatBtn.primary');await go(120)
   const s=await p.evaluate(()=>({alive:!!run&&run.hp>0&&!run.dying,walk:!!run?.travel,active,used:run?brewsUsed(run):0,panel:panel.innerHTML.slice(0,60)}))
   if(first)await shot(name+' rested')
   if(!(s.alive&&s.walk&&s.active&&!s.panel)||kind!=='ravine'&&s.used!==2){bad.push(name);console.log('BAD    '+name,JSON.stringify(s));continue}
   console.log('ok     '+name)
  }
  // Closing the game with the card up: opened again he is alive and can play.
  for(const kind of ['camp','lion'])if(!process.env.KIND||process.env.KIND===kind){
   await fights[kind]();await p.evaluate(()=>{run.hp=0});await p.waitForFunction(()=>run?.dying);await leaves.app()
   await p.goto(base+'?nosplash&again='+kind+'#game');await load()
   const s=await p.evaluate(()=>{startFight();return {alive:run?.hp>0&&!run.dying,active}})
   if(!s.alive||!s.active)bad.push(kind+' reopened '+JSON.stringify(s));else console.log('ok     '+kind+' · closed and opened again')
  }
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log('Pausing while beaten: all passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
