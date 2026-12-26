// Used brews stay used after a defeat, a retreat and closing the game; what gives them back. Needs the server on port 8000 and CHROME.
// SHOTS=folder also saves pictures of the defeat card and of the next fight.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 const shot=async n=>{if(process.env.SHOTS){await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})}}
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(900)
 const helpers=()=>p.evaluate(()=>{
  window.saved=()=>JSON.parse(localStorage.wukong1)
  window.newCamp=()=>{run=null;db.days={};day=db.days[key()]={goals:db.goals.slice(),log:[0,0,0,0,0],done:[],paid:0,copper:0,full:0,bonus:0};refreshStats();db.scenes=Object.keys(StoryScenes.SCENES||{})
   db.fighter={cleared:[],materials:[],drinks:0,wait:0};delete db.brewsUsed
   db.checkpoint={world:4,level:0,fighter:true,wave:0,collected:[],hp:50,power:1,speed:1,px:0,py:0};startFight();active=false;return run}
  window.fight=()=>{const r=run,o=Fighter.target(r);r.travel??={};r.px=o.x;r.py=o.y+70;engage(r,o,false)}
  window.quaff=()=>{const r=run;active=true;r.hp=20;if(r.fighter)r.fighter.wait=0;r.brewWait=0;const ok=drinkBrewNow();active=false;return ok}
  window.die=()=>{const r=run;active=true;r.hp=0;for(let i=0;i<200&&!panel.querySelector('.defeatOverlay');i++)step(1/30);return panel.textContent}
  window.patrol=()=>{const r=run;roamTick(r,.01);const pk=r.roamers.find(q=>q.foes?.some(f=>f.roamer));pk.gone=false;r.px=pk.cx;r.py=pk.cy+90;if(typeof areaPatrol==='function'&&pk.name)areaPatrol(pk,r,.01);engageRoam(r,pk)}
  window.win=()=>{const r=run;active=true;r.foes=[];for(let i=0;i<400&&!r.travel;i++)step(1/30);active=false}
 })
 await helpers()
 // Foothill camp: drink both, die, wake at the shrine, walk back in
 const camp=await p.evaluate(()=>{newCamp();fight();const cap=brewLimit(),drank=[quaff(),quaff(),quaff()];return {cap,drank,used:run.fighter.drinks,card:die()}})
 assert.deepEqual(camp.drank,[true,true,false]);assert.equal(camp.used,camp.cap);assert.match(camp.card,/Brews left: 0 of 2/)
 await shot('defeat-card')
 const woke=await p.evaluate(()=>{defeatRestAtShrine();const out=[!!run.travel,run.fighter.drinks,saved().fighter.drinks];active=false;fight();out.push(quaff());return out})
 assert.deepEqual(woke,[true,2,2,false],'a defeat must not refill')
 await p.evaluate(()=>{run.hp=60;active=true;paint()});await shot('next-fight');await p.evaluate(()=>{active=false})
 // Closing the game
 await p.reload();await p.waitForTimeout(900)
 assert.equal(await p.evaluate(()=>db.fighter.drinks),2,'closing the game must not refill')
 await helpers()
 // What gives them back: a patrol one, a cleared camp all, a kept habit all
 const back=await p.evaluate(()=>{
  const out={};newCamp();run.fighter.drinks=2;patrol();out.start=run.fighter.drinks;win();out.patrol=[run.fighter.drinks,run.message,saved().fighter.drinks]
  // dying to a patrol
  patrol();quaff();die();defeatRestAtShrine();active=false;out.lost=run.fighter.drinks
  newCamp();run.fighter.drinks=2;for(let i=0;i<9&&!db.fighter.cleared[0];i++){fight();for(const f of run.foes)f.hp=0;out.wave??=run.fighter.drinks;win()}out.camp=[db.fighter.cleared[0],run.fighter.drinks]
  newCamp();fight();quaff();quaff();die();defeatRestAtShrine();active=false;checkHabit(0);out.habit=[run.fighter.drinks,saved().fighter.drinks]
  run.fighter.drinks=2;checkHabit(0);checkHabit(0);out.again=run.fighter.drinks
  return out})
 console.log(JSON.stringify(back))
 assert.equal(back.start,2);assert.equal(back.patrol[0],1);assert.match(back.patrol[1],/\+1 brew/);assert.equal(back.patrol[2],1)
 assert.equal(back.lost,2);assert.equal(back.wave,2);assert.deepEqual(back.camp,[true,0]);assert.deepEqual(back.habit,[0,0]);assert.equal(back.again,2,'ticking the same habit twice gives nothing')
 // Later quests on the first map: the same, saved in db.brewsUsed
 const later=await p.evaluate(()=>{
  const out={},quest=()=>{run=null;db.fighter=null;db.days={};day=db.days[key()]={goals:db.goals.slice(),log:[0,0,0,0,0],done:[],paid:0,copper:0,full:0,bonus:0};refreshStats();delete db.brewsUsed
   db.checkpoint={world:4,level:0,wave:3,collected:[...Array(10).keys()].map(i=>100+i),hp:50,power:1,speed:1,px:0,py:0};startFight();active=false}
  quest();out.fighter=!!run.fighter;patrol();quaff();quaff();out.used=[brewsUsed(run),saved().brewsUsed];out.card=die();defeatRestAtShrine();active=false;out.dead=brewsUsed(run)
  patrol();out.next=[brewsUsed(run),quaff()];win();out.patrol=[brewsUsed(run),run.message]
  // a quest battle
  setBrewsUsed(run,2);engage(run,goal(run),false);out.battle=[!run.travel,brewsUsed(run),quaff()];die();defeatRestAtShrine();active=false;out.battleDead=[!!run.travel,brewsUsed(run)]
  engage(run,goal(run),false);retreatFight();active=false;out.retreat=brewsUsed(run)
  out.reopen=(run=null,startFight(),active=false,brewsUsed(run));out.migrate=[migrate({...saved()}).brewsUsed,migrate({...saved(),brewsUsed:'x'}).brewsUsed]
  engage(run,goal(run),false);win();out.won=[brewsUsed(run),saved().brewsUsed]
  setBrewsUsed(run,2);checkHabit(0);out.habit=[brewsUsed(run),saved().brewsUsed]
  // Bamboo Gorge camps take from the same brews
  setBrewsUsed(run,1);const site=BambooGorge.sites.find(o=>o.flag&&o.i>=5&&o.i<9);run.px=site.x;run.py=site.y+90;run.collected=run.collected.filter(i=>i!==site.flag);const parent=run
  BambooGorge.fight(parent,site);active=false;out.gorge=[!!run.gorgeBattle,brewsLeft(run),quaff(),brewsLeft(run),quaff(),brewsUsed(parent)];die();defeatRestAtShrine();active=false;out.gorgeDead=[run===parent,brewsUsed(run),saved().brewsUsed]
  return out})
 console.log(JSON.stringify(later))
 assert.equal(later.fighter,false);assert.deepEqual(later.used,[2,2]);assert.match(later.card,/Brews left: 0/);assert.equal(later.dead,2);assert.deepEqual(later.next,[2,false]);assert.equal(later.patrol[0],1);assert.match(later.patrol[1],/\+1 brew/)
 assert.deepEqual(later.battle,[true,2,false]);assert.deepEqual(later.battleDead,[true,2]);assert.equal(later.retreat,2);assert.equal(later.reopen,2);assert.equal(later.migrate[0],2);assert.equal(later.migrate[1],undefined)
 assert.equal(later.won[0],0);assert.equal(later.won[1],undefined);assert.equal(later.habit[0],0)
 assert.deepEqual(later.gorge,[true,1,true,0,false,2]);assert.deepEqual(later.gorgeDead,[true,2,2])
 assert.deepEqual(errors,[])
 console.log('PASS brews: defeat, retreat, reopening, patrol, camp, habit')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
