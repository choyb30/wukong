// Hair Clones: they leave his side, hit, draw blows from common enemies, never from bosses, and never win a camp alone. Needs a server (BASE_URL) and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(900)
 const out=await p.evaluate(()=>{
  const habits=n=>{db.days={};for(let i=0;i*3<n;i++)db.days[key(i)]={...day,log:[0,0,0,0,0],done:['a','b','c'].slice(0,n-i*3)};refreshStats()}
  const camp=(c,n)=>{run=null;active=false;habits(n);db.learned=[14,15,16,17,6];db.alternateStory=null;db.fighter={cleared:[0,1,2,3].map(i=>i<c),materials:Fighter.camps.slice(0,c).map(o=>o.item),drinks:0,wait:0}
   db.checkpoint={world:4,level:0,fighter:true,wave:Fighter.camps[c].last-2,collected:[],hp:999,power:1,speed:1,px:0,py:0};startFight();active=false;const r=run,o=Fighter.target(r);r.px=o.x;r.py=o.y+95;engage(r,o,false);return r}
  // He stands still out of reach: only the copies fight.
  const alone=n=>{const r=camp(3,n),before=r.foes.reduce((s,f)=>s+f.hp,0);active=true;cast(1);const count=r.hairs.length;let far=0,drawn=0,boss=0,x=r.x,y=r.y,free=0
   for(let i=0;i<60*7&&!r.travel;i++){r.hp=stats.hp;r.inv=9;step(1/60);paint()
    for(const c of HairClones.live(r))far=Math.max(far,dist(c,r));for(const f of r.foes)if(HairClones.lured(f)){drawn++;if(f.boss)boss++;if(dodgeOpens(f,r))free++}}
   const res={count,far,drawn,boss,free,still:r.x===x&&r.y===y&&r.inv>0,share:1-r.foes.reduce((s,f)=>s+f.hp,0)/before,gone:!r.hairs,travel:!!r.travel};active=false;return res}
  const res={two:alone(15),three:alone(25),five:alone(48)}
  // Every painted form draws its copies, also with the staff
  {const r=camp(3,48);active=true;for(const st of [0,1,2,3,4]){formStage=st;r.cd[1]=0;r.buff[1]=0;cast(1);for(let i=0;i<40;i++){r.hp=stats.hp;step(1/60);paint()}}active=false;refreshStats()}
  // Leaving the fight takes them away and never saves them
  {const r=camp(0,15);active=true;cast(1);step(.3);retreatFight();active=false;step(.05);res.left=[!!run.travel,HairClones.live(run).length,/hairs/.test(localStorage.wukong1)]}
  return res})
 console.log(JSON.stringify(out))
 for(const [k,n] of [['two',2],['three',3],['five',5]]){const o=out[k];assert.equal(o.count,n);assert(o.far>75,k+' roam '+o.far);assert(o.drawn>30,k+' draw blows');assert.equal(o.boss,0);assert.equal(o.free,0,'no free perfect dodge')
  assert(o.still,'he is left where he was');assert(o.gone);assert(!o.travel&&o.share>.1&&o.share<.6,k+' share '+o.share)}
 assert.deepEqual(out.left,[true,0,false]);assert.deepEqual(errors,[])
 console.log('PASS hair clones')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
