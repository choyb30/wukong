// Fight sounds: each move plays its own sound once, at the right moment, for a young and a grown form, and the
// switch in Settings works. Needs the server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#combat-tap',{waitUntil:'commit'});await p.waitForFunction(()=>!!window.FightSounds&&typeof run!=='undefined'&&run?.foes?.length>0,null,{timeout:60000})
 await p.keyboard.press('x');await p.waitForFunction(()=>FightSounds.state.ready,null,{timeout:45000,polling:300})
 const s=await p.evaluate(()=>FightSounds.state.starts.map((t,i)=>+(t-i*.9).toFixed(3)))
 console.log('every sound begins',Math.min(...s),'to',Math.max(...s),'s into its slot');assert(s.length===14&&Math.max(...s)<.2&&Math.min(...s)>.03)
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
 const y=await p.evaluate(async()=>{
  const n=()=>FightSounds.state.counts.hurt||0,a=n();run.hp=50;FightSounds.yelp(run);FightSounds.yelp(run);const two=n()-a;run.hp=0;FightSounds.yelp(run);const fell=n()-a-two
  let started=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...q){started++;return start.apply(this,q)}
  FightSounds.hit();const loud=started;FightSounds.set(false);FightSounds.hit();const off=started-loud;FightSounds.set(true);return {two,fell,loud,off}})
 console.log(JSON.stringify(y));assert.deepEqual(y,{two:1,fell:1,loud:1,off:0})
 assert.deepEqual(errors,[]);await b.close();console.log('All passed')
})().catch(e=>{console.error(e);process.exit(1)})
