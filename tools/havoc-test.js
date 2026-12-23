// The two Havoc fights play differently. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[]
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#quests',{timeout:90000});await p.waitForTimeout(1500)
  p.on('pageerror',e=>errors.push(e.stack))
  await p.evaluate(()=>{for(const k of ['havoc1','havoc2','havoc3','gale','blade'])MobAnim.load(k)})
  await p.waitForFunction(()=>['havoc1','havoc2','havoc3','gale','blade'].every(k=>MobAnim.live.get(k)?.ready),null,{timeout:20000})
  const out=await p.evaluate(()=>{
   active=false
   const n=run.land.nodes[9];run.wave=9;run.travel={};run.px=n.x;run.py=n.y+40;run.x=run.px;run.y=run.py
   engage(run,n,false);const r=run,K=r.foes.find(f=>f.featured),guards=r.foes.filter(f=>f!==K)
   r.challenge=true // normal health, so blows count
   const ring=getCampArena(r)
   function reset(unit,share){
    r.foes=[K];Object.assign(r,{hp:stats.hp,inv:0,x:n.x,y:n.y+90,dying:null,hitAnim:null,dodge:null,dodgeWait:0,hazards:[],qiDecoy:null,stone:0,battleTime:0});r.buff.fill(0)
    Object.assign(K,{unit,hv:null,hp:K.max*share,phase2:false,x:n.x,y:n.y-40,trap:0,stunned:0});active=true
   }
   // A player who circles him and dodges about six blows in ten.
   function play(unit,share,seconds,extra=[]){
    reset(unit,share);r.foes=[K,...extra]
    const used={},states={};let hits=0,unseen=0,longest=0,outside=0,tried=null
    for(let i=0;i<seconds*60;i++){
     if(r.hp<stats.hp){hits++;r.hp=stats.hp;r.hitAnim=null}
     K.hp=Math.max(K.hp,K.max*share*.98);for(const g of extra)g.hp=g.max
     const a=i/70;r.x=n.x+Math.cos(a)*120;r.y=n.y+Math.sin(a)*120
     if(HavocBoss.imminent(K)){if(tried!==K.hv.t&&Math.random()<.04)dodgeNow(-Math.sin(a),Math.cos(a));tried=K.hv.t}
     step(1/60)
     const h=K.hv;if(!h)continue
     if(h.name)used[h.name]=1;states[h.state]=1
     unseen=HavocBoss.seen(K)<=.05?unseen+1:0;longest=Math.max(longest,unseen)
     if(Math.hypot(K.x-ring.x,K.y-ring.y)>ring.r*.93)outside++
    }
    active=false
    return {used:Object.keys(used).sort(),states:Object.keys(states),hitsPerMinute:Math.round(hits*60/seconds),longestUnseen:longest/60,outside}
   }
   const ridge1=play('Havoc',1,300),ridge2=play('Havoc',.45,300),north1=play(undefined,1,300),north2=play(undefined,.45,300)
   const crowd=play(undefined,1,120,guards),ridgeCrowd=play('Havoc',1,120,guards)
   // Clones catch the thrown blade and it comes back to him.
   reset(undefined,1);r.y=n.y+150;HavocBoss.mind(K,r);HavocBoss.begin(K.hv,K,r,'BLADE_THROW')
   for(let i=0;i<60;i++)step(1/60)
   const bare=K.hv.state==='bare'&&K.hv.blade.on&&HavocBoss.taken(K)>1,before=K.hp
   r.buff[1]=6;let caught=false
   for(let i=0;i<90&&!caught;i++){step(1/60);caught=K.hv.state==='stagger'}
   const hurtByBlade=before-K.hp
   // Uncaught, the blade always comes home.
   reset(undefined,1);HavocBoss.mind(K,r);HavocBoss.begin(K.hv,K,r,'BLADE_THROW');let home=false
   for(let i=0;i<300&&!home;i++){step(1/60);home=i>60&&!K.hv.blade.on}
   // Frozen in mid step: he must be visible, and hittable.
   reset(undefined,1);HavocBoss.mind(K,r);HavocBoss.begin(K.hv,K,r,'WIND_STEP')
   for(let i=0;i<30;i++)step(1/60)
   const gone=HavocBoss.seen(K)===0;r.buff[2]=3;step(1/60);const frozenSeen=HavocBoss.seen(K)===1&&HavocBoss.taken(K)===1
   // His defeat: he leaves the fight at once, falls, and only then does the battle end.
   function defeat(unit,extra){
    reset(unit,1);r.foes=[K,...extra];HavocBoss.mind(K,r);HavocBoss.begin(K.hv,K,r,'BLADE_THROW');for(let i=0;i<60;i++)step(1/60)
    const real=waveDone,seenPoses=new Set,hp=r.hp;let ended=0,t=0,P={}
    waveDone=()=>{ended++;active=false}
    K.hp=0;step(1/60)
    const left=!r.foes.includes(K)&&r.fallen===K&&!K.hv.blade.on
    let waited=true
    if(extra.length){for(let i=0;i<300;i++){for(const g of extra)g.hp=g.max;r.hp=stats.hp;step(1/60)}waited=!ended&&r.fallen===K;for(const g of extra)g.hp=0}
    for(;t<600&&!ended;t++){HavocBoss.pose(K,r,P);seenPoses.add(P.file+P.row+P.frame);step(1/60)}
    waveDone=real;active=false
    return {left,waited,ended,seconds:+(t/60).toFixed(2),poses:[...seenPoses],cleared:!r.fallen}
   }
   const fallRidge=defeat('Havoc',[]),fallNorth=defeat(undefined,[]),fallCrowd=defeat(undefined,guards.slice(0,2))
   // Drawing cost of the busiest smoke.
   reset(undefined,1);HavocBoss.mind(K,r);HavocBoss.begin(K.hv,K,r,'WIND_STEP');for(let i=0;i<24;i++)step(1/60)
   const cost=k=>{const ms=[];for(let i=0;i<40;i++){const t=performance.now();k();ms.push(performance.now()-t)}return +ms.sort((a,b)=>a-b)[20].toFixed(2)}
   const drawMs=cost(()=>{HavocBoss.ground(c,r);HavocBoss.air(c,r)});active=false
   return {ridge1,ridge2,north1,north2,crowd,ridgeCrowd,bare,caught,hurtByBlade,home,gone,frozenSeen,drawMs,fallRidge,fallNorth,fallCrowd}
  })
  for(const k in out)console.log(k,JSON.stringify(out[k]))
  const NEW=['WIND_STEP','GALE_FAN','BLADE_THROW']
  for(const k of ['ridge1','ridge2'])for(const m of NEW)assert(!out[k].used.includes(m),k+' '+m)
  for(const m of ['WIND_STEP','BLADE_THROW'])assert(out.north1.used.includes(m),m)
  for(const m of NEW)assert(out.north2.used.includes(m),m)
  for(const k of ['north1','north2','crowd']){assert(out[k].longestUnseen<.7,k+' unseen');assert.equal(out[k].outside,0,k+' left the ring')}
  assert(out.bare&&out.caught&&out.hurtByBlade>0&&out.home&&out.gone&&out.frozenSeen)
  for(const k of ['fallRidge','fallNorth','fallCrowd']){const o=out[k];assert(o.left&&o.waited&&o.cleared&&o.ended===1,k);assert(o.seconds<3.5,k+' too long')}
  assert.deepEqual(out.fallRidge.poses,['havoc320','havoc321','havoc322','havoc323'])
  assert.equal(out.fallNorth.poses.length,7);assert.equal(out.fallNorth.poses.at(-1),'havoc332')
  assert.deepEqual(errors,[])
  console.log('PASS Red Ridge keeps his first set of attacks; the north adds the black wind, thrown blade, three gales and chains')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
