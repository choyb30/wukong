// When each ability is learned, what habits add, and that older saves keep theirs. Needs a server (BASE_URL) and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
const oldSave=(perDay,days,wins=0)=>{const d={};for(let i=0;i<days;i++){const t=new Date(Date.now()-864e5*i),k=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');d[k]={paid:perDay,copper:0,full:0,bonus:0,done:['a','b','c'].slice(0,perDay),log:[0,0,0,0,0],goals:[8,2200,140,250,70]}}
 return JSON.stringify({version:2,tasks:['a','b','c'],goals:[8,2200,140,250,70],days:d,wins})}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME}),errors=[]
 const open=async save=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});if(save)await c.addInitScript(s=>{localStorage.wukong1??=s},save);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'?nosplash#game');await p.waitForTimeout(900);return p}
 try{await Promise.all([
  (async()=>{const p=await open()   // a new player
   const known=()=>p.evaluate(()=>Abilities.list.filter(Abilities.knows).join())
   assert.equal(await known(),'15')
   // Fifty habits on their own unlock nothing.
   assert.equal(await p.evaluate(()=>{for(let i=0;i<20;i++)db.days[key(i)]={...day,done:['a','b','c'],log:[0,0,0,0,0]};draw();refreshStats();const s=Abilities.list.filter(Abilities.knows).join()+' '+Abilities.rank();db.days={};draw();refreshStats();return s}),'15 2')
   assert.deepEqual(await p.evaluate(()=>{startFight();const n=goal(run);run.px=n.x;run.py=n.y+89;step(.01);active=true;run.inv=99;stoneForm();cast(1);transform(0);deck();const s=[!!run.stone,run.buff[1],!!run.animal];gameHUD.layout(true,run);return s}),[false,0,false])
   await p.waitForTimeout(300);assert(await p.evaluate(()=>dStone.hidden),'no Stone button yet')
   assert.equal(await p.evaluate(()=>{active=false;run=null;db.checkpoint=null;db.fighter=Fighter.normalize({cleared:[true,true],materials:Fighter.camps.slice(0,2).map(o=>o.item)});startFight();active=false;return db.learned.join()+' '+gameHUD.loadout().includes(16)}),'16 true')
   const at=w=>p.evaluate(w=>{active=false;run=null;db.fighter=null;db.bridges=true;db.checkpoint={world:4,level:0,wave:w,hp:200,collected:[99],power:1,speed:1,px:0,py:0};startFight();active=false;return Abilities.list.filter(Abilities.knows).join()},w)
   assert.equal(await at(2),'15,16,17');assert.equal(await at(3),'15,16,17');assert.equal(await at(4),'15,16,17,14');assert.equal(await at(5),'15,16,17,14')
   assert.equal(await at(6),'15,16,17,14,11');assert.equal(await at(7),'15,16,17,14,11,5');assert.equal(await at(8),'15,16,17,14,11,5,6')
   assert.equal(await p.evaluate(()=>{db.palace={step:6};deck();return Abilities.knows(10)}),true)
   assert.equal(await p.evaluate(()=>Abilities.next()),null)
   // Going back never forgets, and a reload keeps it.
   assert.equal(await at(2),'15,16,17,14,11,5,6,10');await p.reload();await p.waitForTimeout(900);assert.equal(await known(),'15,16,17,14,11,5,6,10')
   assert.deepEqual(await p.evaluate(()=>[0,19,20,44,45].map(n=>{stats.n=n;return [Abilities.rank(),Abilities.value(6)]})),[[0,2],[0,2],[1,3],[1,3],[2,5]])
   // A backup from before the rule, and practice.
   assert.equal(await p.evaluate(s=>{db=migrate(JSON.parse(s));draw();return db.learned.join()},oldSave(3,2)),'14,15,16,17')
   assert.equal(await p.evaluate(()=>{freeMode=true;refreshStats();return Abilities.list.every(Abilities.knows)}),true)
  })(),
  (async()=>{const p=await open()   // a skill tried in Unlimited leaves the story's two slots alone, also after a reload
   const pick=async()=>p.evaluate(()=>{active=true;document.querySelector('#jadeRow button.use').click();[...document.querySelectorAll('#choices button')].find(b=>/^Tiger/.test(b.textContent)).click();active=false;return gameHUD.loadout().join()})
   await p.evaluate(()=>{db.learned=[14,15,16,17];persist();gameHUD.lend(15);gameHUD.lend(16)});assert.equal(await p.evaluate(()=>gameHUD.loadout().join()),'0,1,14,15,16')
   await p.evaluate(()=>{startMountainReplay();active=false});assert.equal(await p.evaluate(()=>gameHUD.loadout().join()),'0,1,14,15,16');assert.equal(await pick(),'0,1,14,9,16')
   assert.equal(await p.evaluate(()=>{exitMountainReplay();return gameHUD.loadout().join()}),'0,1,14,15,16')
   await p.reload();await p.waitForTimeout(900);assert.deepEqual(await p.evaluate(()=>{const s=gameHUD.loadout().join();freeMode=true;return [s,gameHUD.loadout().join()]}),['0,1,14,15,16','0,1,14,9,16'])
  })(),
  (async()=>{const p=await open(oldSave(3,40)),got=()=>p.evaluate(()=>[stage,db.learned.join(),db.tips.includes('art11')])   // an old save in Warrior form
   assert.deepEqual(await got(),[3,'14,15,16,17,5,6,7,8,11,12',true]);await p.reload();await p.waitForTimeout(900);assert.deepEqual(await got(),[3,'14,15,16,17,5,6,7,8,11,12',true])
  })()])
  assert.deepEqual(errors,[]);console.log('PASS abilities: story order, ranks, old saves, reload, practice')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
