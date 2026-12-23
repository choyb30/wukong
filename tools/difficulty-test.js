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
 assert.deepEqual(out.later,[2,.5,null]);assert.deepEqual(errors,[])
 console.log('PASS balance, nearest shrine, shaken, later maps unchanged')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
