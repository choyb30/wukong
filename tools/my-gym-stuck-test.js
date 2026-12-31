// Hayden, 2026-12-31: Home stayed on the training grounds until the app was closed. A check that never answers, fails or is vague must not
// keep the gym up, and must not drop it at once while he is there. Made-up places, a sped-up clock. Server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const run=async(mode,training)=>{
  const c=await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(training=>{
   localStorage.setItem('wukong_intro_home_done','true');localStorage.setItem('wukong.gym.1',JSON.stringify({lat:10.12345,lon:20.54321,...(training?{start:Date.now()}:{})}))
   window.__mode='gym';window.__asked=0;window.__skip=0;const now=Date.now.bind(Date);Date.now=()=>now()+__skip
   const later=window.setTimeout.bind(window);window.setTimeout=(f,ms,...a)=>later(f,ms===20000?400:ms,...a)   // the 20 seconds a check may take
   navigator.geolocation.getCurrentPosition=(ok,no)=>{__asked++;if(__mode==='hang')return;if(__mode==='fail')return no({code:2,message:'Busy'});ok({coords:{latitude:__mode==='away'?10.5:10.12345,longitude:20.54321,accuracy:__mode==='vague'?900:20}})}
  },training)
  await p.goto('http://localhost:8000/?nosplash');await p.waitForFunction(()=>window.TrainingGrounds?.on,null,{timeout:15000})
  const on=()=>p.evaluate(()=>TrainingGrounds.on),look=async skip=>{await p.evaluate(s=>{__skip+=s*6e4;MyGym.look()},skip);await p.waitForTimeout(2600);return on()}
  await p.evaluate(m=>{__mode=m},mode)
  assert(await look(3),mode+': one bad check ends it at once')
  const n=await p.evaluate(()=>__asked);await p.evaluate(()=>{__skip+=31e3});await p.waitForFunction(n=>__asked>n,n,{timeout:7000})   // tries again by itself after half a minute
  await p.waitForTimeout(700)
  assert.equal(await look(12),!!training,mode+(training?': a session is dropped too early':': still stuck on the gym'))
  if(training)assert(!await look(60),mode+': a session keeps it for ever')
  await p.evaluate(()=>{__mode='gym'});assert(await look(1),mode+': does not come back at the gym')
  await p.evaluate(()=>{__mode='away'});assert(!await look(1),mode+': a good check from far away does not end it')
  assert.deepEqual(errors,[]);await c.close();console.log('ok',mode,training?'(training)':'')
 }
 try{await Promise.all([run('hang'),run('fail'),run('vague'),run('hang',true)]);console.log('my gym never sticks: all passed')}finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
