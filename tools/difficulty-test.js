// First map balance and respawn. Needs a server (BASE_URL) and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(900)
 const out=await p.evaluate(()=>{
  const H=WukongHabitProgression,ids=[...Array(10).keys()].map(i=>100+i)
  const habits=n=>{db.days={};for(let i=0;i*3<n;i++)db.days[key(i)]={...day,log:[0,0,0,0,0],done:['a','b','c'].slice(0,n-i*3)};for(const s of H.LOADOUT_SLOTS)db.loadout={...db.loadout,[s]:4};refreshStats()}
  const quest=(wave,n,power=1)=>{run=null;habits(n);db.bridges=true;db.fighter=null;db.alternateStory=null;run=null
   db.checkpoint={level:0,world:4,wave,hp:999,power,speed:1,collected:ids,px:0,py:0};startFight();active=false;return run}
  const hits=(wave,n,power,patrol)=>{const r=quest(wave,n,power),f={...(patrol?roamFoes(1,24)[0]:goal(r).pack[0])};r.wave++
   r.combat=combatModifiers(r.wave-1,r);return scaleFoe(r,f).max/(stats.atk*power*strikePower()*r.combat.playerAtkMult)}
  const res={patrol:[[4,9,1],[4,26,1],[4,26,3.3],[9,45,3.3]].map(a=>hits(...a,true)),boss:[[9,9,1],[9,30,1.8],[9,45,3.3],[9,90,3.3]].map(a=>hits(...a))}
  // scaling the same foe twice must not stack
  {const r=quest(9,45,2);r.wave++;r.combat=combatModifiers(9,r);const f=scaleFoe(r,{...goal({...r,wave:9}).pack[0]}),m=f.max;res.stack=scaleFoe(r,f).max===m}
  // a lost quest battle
  {const r=quest(4,26,1.5),n=goal(r);r.px=n.x;r.py=n.y+90;const near=nearestShrine(r)
   engage(r,n,false);r.foes[0].hp=1;r.foes.pop();r.hp=0;const count=r.land.nodes[4].pack.length;showDefeatCard(r)
   res.card=[!!panel.querySelector('.defeatBtn.primary'),!!panel.querySelector('.defeatBtn.secondary')]
   panel.querySelector('.defeatBtn.primary').click();active=false
   const q=run;res.rise={wave:q.wave,power:q.power,kept:q.collected.length===ids.length,half:q.hp===Math.ceil(stats.hp*WAKE_HEALTH)&&db.shaken===SHAKEN_TIME,travel:!!q.travel,near:Math.hypot(q.px-near.x,q.py-near.y)<2,
    solid:q.land.solid(q.px,q.py),pack:goal(q).pack.length>=count&&goal(q).pack.every(f=>f.hp===f.max),nearest:LoadoutSheet.shrines(q).every(s=>Math.hypot(s.x-n.x,s.y-n.y)>=Math.hypot(near.x-n.x,near.y-n.y)-320),name:q.message}
   // a shrine next to the camp is picked at once
   const r2=quest(4,26),n2=goal(r2);r2.land.campShrines=[...(r2.land.campShrines||[]),{x:n2.x+300,y:n2.y,name:'the Snow Shrine'}];r2.px=n2.x;r2.py=n2.y
   res.close=nearestShrine(r2).name}
  // a lost camp
  {run=null;habits(5);db.checkpoint=null;db.fighter=null;run=null;startFight();active=false;const r=run,o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false);r.hp=0;showDefeatCard(r)
   panel.querySelector('.defeatBtn.primary').click();active=false;res.camp={travel:!!run.travel,hp:run.hp===Math.ceil(stats.hp*WAKE_HEALTH),fighter:!!run.fighter,solid:run.land.solid(run.px,run.py),msg:run.message}}
  // Shaken: weaker, refight keeps the hurt, wears off with play, ends with a habit, never stacks
  {const r=run,avg=()=>{const c=Math.random;Math.random=()=>.99;const v=mindStrike(1000)[0];Math.random=c;return v}
   const weak=avg();db.shaken=0;const strong=avg();db.shaken=SHAKEN_TIME
   const o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false);const start=run.hp
   run.hp=0;showDefeatCard(run);panel.querySelector('.defeatBtn.primary').click();active=false;const again=db.shaken
   const q=run,h0=q.hp;for(let i=0;i<60*20;i++)shakenTick(q,1/60);const mid=[db.shaken,q.hp>h0&&q.hp<stats.hp]
   for(let i=0;i<60*101;i++)shakenTick(q,1/60);const end=[db.shaken===undefined,q.hp===stats.hp]
   db.shaken=50;q.hp=5;const w=db.wins;db.wins=1;const off=shaken();db.wins=w
   res.shaken={ratio:weak/strong,start:start<stats.hp,again,mid,end,off}}
  // Mobs rise with him, but every step up still leaves him better off: fewer hits needed, more blows survived.
  {const steps=[0,3,6,9,12,16,20,25,30,37,45,60,90,150],row=(wave,camp)=>{run=null;habits(0);db.bridges=true;const c=[0,0,0,1,1,2,2,3,3,3][wave]
    db.fighter=camp?{cleared:[0,1,2,3].map(i=>i<c),materials:Fighter.camps.slice(0,c).map(o=>o.item),drinks:0,wait:0}:null
    db.checkpoint={world:4,level:0,...(camp?{fighter:true}:{}),wave,collected:camp?[]:ids,hp:999,power:1.4,speed:1,px:0,py:0};startFight();active=false
    const r=run,armour=camp?(wave>=7?12:wave>=5?8:0):0;r.wave=wave+1
    return steps.map(n=>{habits(n);r.combat=combatModifiers(wave,r);const mob=scaleFoe(r,{...roamFoes(1,24)[0]}).max
     return {mob,hits:mob/(plainHit(r)-armour),blow:(8+r.wave)*damageKept()*r.combat.enemyDmgMult/stats.hp}})}
   res.adapt=[[0,1],[4,1],[7,1],[2,0],[4,0],[8,0]].map(a=>{const t=row(...a),up=k=>t.every((v,i)=>!i||k(v,t[i-1]))
    return {rises:up((v,o)=>v.mob>=o.mob),easier:up((v,o)=>v.hits<=o.hits+.02),safer:up((v,o)=>v.blow<=o.blow+.0001),gain:t[0].hits/t.at(-1).hits,least:t.at(-1).hits}})}
  // Dodge timing, tired rolls, openings and turns in a patrol
  {run=null;habits(0);db.fighter=null;db.checkpoint=null;db.bridges=true;startFight();active=false;const r=run;roamTick(r,.01)
   const pk=r.roamers.find(p=>p.name);r.px=pk.cx;r.py=pk.cy+90;areaPatrol(pk,r,.01);engageRoam(r,pk);active=true
   const f=r.foes[0],plan=left=>({type:'punch',label:'x',a:Math.atan2(r.y-f.y,r.x-f.x),arc:.66,power:1,duration:.44,left,radius:72,ox:f.x,oy:f.y,x:r.x,y:r.y})
   const clear=()=>{for(const e of r.foes){e.plan=e.dash=null;e.open=e.stuck=0;e.t=9}r.dodge=null;r.dodgeWait=0;r.inv=0;r.focus=0}
   const s=res.skill={};clear();r.rolledAt=undefined
   f.plan=plan(.35);dodgeNow(1,0);s.early=[r.focus,!!(f.open>0),r.dodge.tired]
   clear();dodgeNow(1,0);s.tired=[r.dodge.tired,r.inv]
   clear();f.plan=plan(.1);dodgeNow(1,0);s.perfect=[r.focus,f.open>.8,r.dodge.tired]
   clear();dodgeNow(1,0);s.fresh=r.dodge.tired
   clear();f.plan=plan(.01);foeTick(f,r,.02,()=>{f.plan=null});s.stuck=f.stuck
   clear();f.plan=plan(.01);foeTick(f,r,.02,()=>{f.plan=null;r.hp--});s.hit=f.stuck||0
   clear();r.turnAt=undefined;f.plan=plan(.3);const turn=[...r.foes].slice(1).map(e=>mayStrike(e,r));f.plan=null;s.turn=[turn.includes(true),mayStrike(r.foes[1],r)];active=false}
  // Patrol mobs join one kind at a time; a captain pays once a day; a faker holds his blow
  {const crew=c=>{run=null;habits(12);db.bridges=true;db.captains=undefined
    db.fighter=c<4?{cleared:[0,1,2,3].map(i=>i<c),materials:Fighter.camps.slice(0,c).map(o=>o.item),drinks:0,wait:0}:null
    db.checkpoint={world:4,level:0,...(c<4?{fighter:true}:{}),wave:c<4?[0,3,5,7][c]:4,collected:c<4?[]:ids,hp:999,power:1.2,speed:1,px:0,py:0};startFight();active=false
    if(!run.roamers)roamTick(run,.01);return run.roamers.find(p=>p.name).foes.map(f=>f.kindOf||'-').join()}
   res.crew=[0,1,2,3,4].map(crew)
   const r=run,pk=r.roamers.find(p=>p.name),had=db.satchel.copper;r.px=pk.cx;r.py=pk.cy+90;areaPatrol(pk,r,.01);engageRoam(r,pk)
   const f=r.foes.find(f=>f.faker);r.foes=[f];f.x=r.x+40;f.y=r.y;f.t=0;f.cycle=0;f.plan=null;r.turnAt=undefined;r.inv=99
   let t=0,began=false;for(;t<200;t++){foeTick(f,r,1/60,()=>Fighter.tick(f,r,1/60,()=>{}));if(f.plan)began=true;else if(began)break}
   r.foes=[];roamDone(r,true);const paid=db.satchel.copper-had
   pk.gone=false;pk.foes=enlist(r,roamFoes(4,24),0,pk.name)
   res.captain={paid,again:pk.foes.some(f=>f.captain),wound:t/60}}
  // later maps keep their old steps
  {run=null;const w=db.wins;db.wins=1;habits(15);res.later=[strikePower(),damageKept(),combatModifiers(4)];db.wins=w}
  return res})
 console.log(JSON.stringify(out))
 assert(out.patrol.every(h=>h>2.5),'no patrol falls to one or two plain hits')
 assert(out.boss[0]>90&&out.boss[1]>45&&out.boss[2]>24&&out.boss[2]<40&&out.boss[3]>18,'last boss')
 assert(out.stack);assert.deepEqual(out.card,[true,false])
 const r=out.rise;assert(r.wave===4&&r.power===1.5&&r.kept&&r.half&&r.travel&&r.near&&!r.solid&&r.pack&&r.nearest,'rise')
 assert.equal(out.close,'the Snow Shrine')
 assert(out.camp.travel&&out.camp.hp&&out.camp.fighter&&!out.camp.solid)
 const k=out.shaken;assert(Math.abs(k.ratio-.85)<.02&&k.start&&k.again===120&&Math.abs(k.mid[0]-100)<.1&&k.mid[1]&&k.end.every(Boolean)&&!k.off,'shaken')
 assert(out.adapt.every(a=>a.rises&&a.easier&&a.safer&&a.gain>1.25&&a.least>=2.9),'mobs rise with him and he still gains')
 const q=out.skill;assert.deepEqual([q.early,q.perfect,q.fresh,q.stuck,q.hit],[[0,false,false],[1,true,false],false,.7,0],'dodge timing');assert(q.tired[0]&&q.tired[1]<.2,'tired roll')
 console.log(JSON.stringify(q))
 assert.deepEqual(out.crew,['-,-,-,-','Scout,-,-,-','Captain,Scout,Faker,-','Captain,Faker,Vanguard,-','Captain,Scout,Slinger,Faker'])
 assert(out.captain.paid===15&&!out.captain.again&&out.captain.wound>1.1&&out.captain.wound<1.3,'captain and faker '+JSON.stringify(out.captain))
 assert.deepEqual(out.later,[2,.5,null]);assert.deepEqual(errors,[])
 console.log('PASS balance, nearest shrine, shaken, later maps unchanged')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
