// Fight sounds: each move plays its own sound once, at the right moment, for a young and a grown form, and the
// switch in Settings works. Needs the server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#combat-tap',{waitUntil:'commit'});await p.waitForFunction(()=>!!window.FightSounds&&typeof run!=='undefined'&&run?.foes?.length>0,null,{timeout:60000})
 await p.keyboard.press('x');await p.waitForFunction(()=>FightSounds.state.ready,null,{timeout:45000,polling:300})
 const s=await p.evaluate(()=>FightSounds.state.starts.map((t,i)=>+(t-i*.9).toFixed(3)))
 console.log('every sound begins',Math.min(...s),'to',Math.max(...s),'s into its slot');assert(s.length===20&&Math.max(...s)<.2&&Math.min(...s)>.03)
 for(const form of [0,3]){
  const r=await p.evaluate(async form=>{
   const real=window.step;window.step=()=>{};active=true;window.formStage=form;try{formStage=form}catch{}
   const f=run.foes[0];run.foes=[f];run.travel=null;run.stone=0;run.dying=null;f.hp=f.max=1e6;run.hp=stats.hp
   const calm=()=>{f.x=run.x+40;f.y=run.y;f.plan=null;f.dash=null;f.wait=f.cool=9;f.stunned=9;run.inv=9;run.hazards=[]}
   const go=(n,start)=>{const a=FightSounds.state.counts,when={};calm();FightSounds.tick(run);start()
    for(let i=0;i<n;i++){calm();real(1/60);FightSounds.tick(run);const c=FightSounds.state.counts;for(const k in c)if(c[k]>(a[k]||0)&&!when[k])when[k]=+((i+1)/60).toFixed(2)}
    const c=FightSounds.state.counts,out={};for(const k in c)if(c[k]-(a[k]||0))out[k]=[c[k]-(a[k]||0),when[k]];return out}
   const out={basic:go(50,()=>triggerBasicTap(run)),heavy:go(80,()=>triggerHeavyRelease(run,1)),dodge:go(60,()=>dodgeNow(-1,0))}
   window.step=real;return out},form)
  console.log('form',form,JSON.stringify(r))
  assert(r.basic.swing[0]===1&&r.basic.hit[0]===1&&r.basic.hit[1]>=r.basic.swing[1]&&!r.basic.slam)
  assert(r.heavy.heavy[0]===1&&r.heavy.slam[0]===1&&r.heavy.slam[1]>r.heavy.heavy[1]&&!r.heavy.swing)
  assert(r.dodge.dodge[0]===1&&!r.dodge.swing)
 }
 // Enemies: a blade scrape before every blow, never while a faker holds it; one breath when hurt, one drop when it falls.
 const w=await p.evaluate(()=>{
  formStage=0;const out={},n=k=>FightSounds.state.counts[k]||0,real=window.step;window.step=()=>{};active=true
  for(const here of [false,true])for(const [who,unit,extra] of [['brute','Brute',{}],['raider','Raider',{}],['faker','Raider',{faker:true}],['scout','Scout',{}],['chief','Chieftain',{boss:true}],['havoc','Havoc',{boss:true}]]){
   const name=who+(here?' on the first map':'');mountainReplay=!here;if(here){freeMode=false;db.wins=0}const f={...run.foes[0]};for(const k of ['plan','dash','hv','gv','stunned','open','stuck','hold','combo','guard','roamer','captain','faker','phase2'])delete f[k]
   Object.assign(f,{unit,t:.3,cycle:0,hp:1e6,max:1e6,region:0,...extra});run.foes=[f];run.travel=null;run.dying=null;run.stone=0;run.preview=false;run.land??={};run.site=0
   let blows=0,heard=0,growl=null,early=0,held=0,lead=[],was=null,first=onFirstMap()
   for(let i=0;i<60*9;i++){run.hp=stats.hp;run.inv=9;run.hazards=[];run.punch=null;f.stunned=0;f.stuck=0;f.x=run.x+36;f.y=run.y
    const a=n('warn'),T=run.fxTime;real(1/60);FightSounds.tick(run);const hv=f.hv,on=!!(f.plan||hv&&(hv.state==='tell'||hv.state==='gap'))
    if(n('warn')>a){growl=T;if(f.hold>0&&f.plan?.left<=.24)held++}
    if(was&&!on){blows++;if(growl!==null&&T-growl<.75){heard++;lead.push(T-growl)}growl=null}
    was=on}
   out[name]={first,blows,heard,held,shortest:+Math.min(...lead).toFixed(2),longest:+Math.max(...lead).toFixed(2)}
  }
  const f=run.foes[0];delete f.hv;f.unit='Brute';f.boss=false;f.hp=100;FightSounds.tick(run);const g=n('grunt'),d=n('fall');f.hp=60;run.fxTime+=1;FightSounds.tick(run);f.hp=50;FightSounds.tick(run)
  const grunts=n('grunt')-g;f.hp=0;FightSounds.tick(run);FightSounds.tick(run);run.foes=[];FightSounds.tick(run)
  f.hp=99;run.foes=[f];f.plan={left:.1,duration:.5,a:0};f.x=run.x+30;f.y=run.y;run.dodge=null;run.dodgeWait=0;const q=n('perfect');dodgeNow(-1,0);const ring=n('perfect')-q
  run.dodge=null;run.dodgeWait=0;f.plan=null;dodgeNow(-1,0);window.step=real
  return {out,grunts,falls:n('fall')-d,ring,plain:n('perfect')-q-ring}})
 console.log(JSON.stringify(w));for(const [k,o] of Object.entries(w.out)){assert(o.blows>2&&o.heard===o.blows&&!o.held&&o.first===k.includes('first map')&&(k==='faker on the first map'||o.shortest>=.36)&&o.shortest>=.2,k)}
 assert(w.grunts===1&&w.falls===1&&w.ring===1&&w.plain===0)
 const y=await p.evaluate(async()=>{
  const n=()=>FightSounds.state.counts.hurt||0,a=n();run.hp=50;FightSounds.yelp(run);FightSounds.yelp(run);const two=n()-a;run.hp=0;FightSounds.yelp(run);const fell=n()-a-two
  let started=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...q){started++;return start.apply(this,q)}
  FightSounds.hit();const loud=started;FightSounds.set(false);FightSounds.hit();const off=started-loud;FightSounds.set(true);return {two,fell,loud,off}})
 console.log(JSON.stringify(y));assert.deepEqual(y,{two:1,fell:1,loud:1,off:0})
 assert.deepEqual(errors,[]);await b.close();console.log('All passed')
})().catch(e=>{console.error(e);process.exit(1)})
