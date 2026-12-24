// Retreat, the four-hit combo of the grown forms, the jade dodge flash and the free Sunder Slam. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await b.newPage({viewport:{width:390,height:500}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(900)
 const out=await p.evaluate(()=>{
  const res={},ids=[...Array(10).keys()].map(i=>100+i)
  const camp=(c,hp=50)=>{run=null;db.days={};refreshStats();db.fighter={cleared:[0,1,2,3].map(i=>i<c),materials:Fighter.camps.slice(0,c).map(o=>o.item),drinks:0,wait:0}
   db.checkpoint={world:4,level:0,fighter:true,wave:Fighter.camps[c].first-1,collected:[],hp,power:1,speed:1,px:0,py:0};startFight();active=false;const r=run,o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false);return r}
  // Retreat from each camp's second wave: alive, outside, same health, fresh camp, brews stay used
  res.camps=[0,1,2,3].map(c=>{const r=camp(c),o=Fighter.target(r);for(const f of r.foes)f.hp=0;waveDone(r);engage(r,goal(r),false);r.hp=41;r.fighter.drinks=1;r.foes[0].hp=1
   retreatFight();const went=active;active=false;for(let i=0;i<30;i++)step(.03)
   return [went,!!run?.travel,run.hp,run.wave===o.first-1,Math.hypot(run.px-o.x,run.py-o.y)>=295,run.land.solid(run.px,run.py),goal(run).pack.every(f=>f.hp===f.max),run.fighter.drinks,db.fighter.fighting,panel.textContent]})
  // Closing the game mid-fight does the same
  {camp(0,33);run=null;startFight();active=false;res.reopen=[!!run?.travel,run.hp]}
  // A patrol in the foothills
  {const r=run;roamTick(r,.01);const pk=r.roamers.find(p=>p.name);r.px=pk.cx;r.py=pk.cy+90;areaPatrol(pk,r,.01);engageRoam(r,pk);r.hp=22;retreatFight();active=false;res.patrol=[!!run.travel,run.hp]}
  // A beaten Wukong cannot retreat out of it
  {const r=camp(0);r.hp=0;r.dying={t:1,dur:2.15};retreatFight();active=false;res.dead=[db.shaken===SHAKEN_TIME,run.hp===Math.ceil(stats.hp*WAKE_HEALTH)];db.shaken=0}
  // Free Sunder: no habits, once, never again, kept in the save
  {const r=camp(0),q=()=>HabitQi.cast(r,'sunder');active=true;const lent=gameHUD.loadout().includes(15),first=q();r.qiCast=null;r.qiCd.sunder=0;const second=q();active=false
   res.sunder=[lent,r.qi,first,second,Fighter.normalize(JSON.parse(localStorage.wukong1).fighter).taste,(()=>{const c=camp(1);return HabitQi.free(c,'sunder')})()]}
  // Four hits, then again; the sums keep his damage per second as it was
  {const sum=a=>a.reduce((x,y)=>x+y,0);res.sums=[sum(GROWN_COMBO_POWER),sum(GROWN_COMBO_PACE)]
   const rnd=Math.random;Math.random=()=>.99
   res.combo=[2,3,4].map(st=>{const r=camp(2);active=true;formStage=st;const f=r.foes[0],e={...f,x:r.x-60,y:r.y};f.unit=e.unit='Raider';f.max=f.hp=e.max=e.hp=1e6;r.foes=[f,e];const hits=[],swept=[];let was=f.hp,wasE=e.hp
    for(let i=0;i<400&&hits.length<5;i++){for(const x of r.foes){x.t=9;x.plan=null;x.stunned=0}f.x=r.x+40;f.y=r.y;e.x=r.x-60;e.y=r.y;r.hp=stats.hp;triggerBasicTap(r);step(1/60);if(f.hp<was){hits.push(was-f.hp);swept.push(e.hp<wasE);was=f.hp;wasE=e.hp}}
    active=false;return {hits,swept}})
   Math.random=rnd;refreshStats()}
  // The flash is lit exactly when a roll would be perfect, for every kind of enemy
  {let off=0,lit=0;const check=(r,secs)=>{active=true;for(let i=0;i<secs*60&&!run.travel;i++){r.hp=stats.hp;r.inv=9;r.dodge=null;step(1/60)
     const on=r.foes.some(f=>dodgeOpens(f,r));r.dodgeWait=0;const keep=[r.focus,r.qi,r.x,r.y,r.callout,r.dodgeTrail,r.rolledAt,r.face,r.heading],open=r.foes.map(f=>f.open);r.focus=0
     dodgeNow(1,0);if((r.focus>0)!==on)off++;if(on)lit++;[r.focus,r.qi,r.x,r.y,r.callout,r.dodgeTrail,r.rolledAt,r.face,r.heading]=keep;r.dodge=null;r.foes.forEach((f,j)=>f.open=open[j])}active=false}
   res.flash=[0,1,2,3].map(c=>{lit=0;check(camp(c),6);return lit});res.off=off
   // A held or stunned blow never lights up
   const r=camp(1),f=r.foes[0];r.foes=[f];const plan=left=>({type:'punch',label:'x',a:0,arc:1,power:1,duration:.44,left,radius:72,ox:f.x,oy:f.y,x:r.x,y:r.y});f.x=r.x+40;f.y=r.y
   const look=(left,more={})=>{Object.assign(f,{plan:plan(left),hold:0,stunned:0,dash:null},more);return dodgeOpens(f,r)};res.rule=[look(.25),look(.19),look(.19,{hold:.3}),look(.19,{stunned:.5})]}
  return res})
 console.log(JSON.stringify(out))
 for(const c of out.camps)assert.deepEqual(c,[true,true,41,true,true,false,true,1,false,''],'retreat')
 assert.deepEqual(out.reopen,[true,33]);assert.deepEqual(out.patrol,[true,22]);assert.deepEqual(out.dead,[true,true])
 assert.deepEqual(out.sunder,[true,0,true,false,true,false])
 assert(Math.abs(out.sums[0]-out.sums[1])<1e-9,'power and pace lists must add up to the same')
 for(const c of out.combo){assert(c.hits[3]>c.hits[1]*1.5&&c.hits[4]===c.hits[0],'finisher '+c.hits);assert(c.swept[2],'hit 3 reaches behind him')}
 assert.equal(out.off,0,'flash and perfect dodge differ');assert(out.flash.every(n=>n>5),'flash seen in every camp '+out.flash)
 assert.deepEqual(out.rule,[false,true,false,false]);assert.deepEqual(errors,[])
 console.log('PASS retreat, free Sunder, combo, dodge flash')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
