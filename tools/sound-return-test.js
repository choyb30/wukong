// Coming back to the iPhone app after it lay in the background: the sound must return without a touch, also when the phone
// refuses the first tries, stops the channel late, never lets it run again, or he was away for a long time. Server on port 8000.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
async function open(b,hash='today'){
 const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let hid=false,skip=0;Object.defineProperty(document,'hidden',{get:()=>hid});Object.defineProperty(document,'visibilityState',{get:()=>hid?'hidden':'visible'})
  const R=AudioContext,join=AudioNode.prototype.connect;window.__made=[]
  window.AudioContext=class extends R{constructor(...a){super(...a);this.ear=this.createAnalyser();__made.push(this)}}
  AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&this.context.ear)join.call(this,this.context.ear);return join.call(this,d,...a)}
  Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
  const now=Date.now;Date.now=()=>now()+skip
  window.__lock=(v,away=0)=>{skip+=away*1000;hid=v;document.dispatchEvent(new Event('visibilitychange'))}
 })
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 for(const f of ['home-ui-v2.js','sound-rest.js'])await p.route('**/'+f+'*',async r=>{const a=await r.fetch(),t=await a.text();assert(t.includes("location.protocol==='capacitor:'"));await r.fulfill({response:a,body:t.replaceAll("location.protocol==='capacitor:'",'true')})})
 await p.goto(base+'?nosplash#'+hash);await p.waitForFunction(()=>window.PalaceQuests&&document.readyState==='complete');await p.waitForTimeout(2500)
 return {p,errors}
}
const db=p=>p.evaluate(()=>{const c=window.__wvUiAudioCtx;if(!c||c.state!=='running')return -120;const d=new Float32Array(2048);let s=0;c.ear.getFloatTimeDomainData(d);for(const v of d)s+=v*v;return 10*Math.log10(s/2048+1e-12)})
const cases={
 'a short time away':{},
 'the phone refuses the first tries':{how:()=>{const c=__wvUiAudioCtx,r=c.resume;let n=0;c.resume=function(){return ++n>4?r.call(this):new Promise(()=>{})}},ms:5500},
 'the channel stops late, after he is back':{how:()=>{const c=__wvUiAudioCtx,s=c.suspend;c.suspend=function(){return new Promise(k=>setTimeout(()=>s.call(this).then(k),900))}},ms:4500},
 'the channel never runs again':{how:()=>{__wvUiAudioCtx.resume=()=>new Promise(()=>{})},ms:9000,fresh:true},
 'two hours away':{away:7200,ms:4500,fresh:true},
}
;(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--autoplay-policy=no-user-gesture-required']})
 try{
  await Promise.all(Object.entries(cases).map(async([name,{how,away=5,ms=3500,fresh=false}])=>{
   const {p,errors}=await open(b),before=await db(p);assert(before>-50,name+': on at first '+before)
   if(how)await p.evaluate(how)
   const made=await p.evaluate(()=>{window.__old=__wvUiAudioCtx;return __made.length})
   await p.evaluate(()=>__lock(true));await p.waitForTimeout(400)
   await p.evaluate(a=>__lock(false,a),away);await p.waitForTimeout(ms)
   const v=await db(p),is=await p.evaluate(()=>({made:__made.length,fresh:__wvUiAudioCtx!==__old,type:navigator.audioSession.type}))
   assert(v>-50,name+': silent after coming back '+v);assert.equal(is.fresh,fresh,name+': new channel');assert.equal(is.type,'playback')
   if(fresh)assert(is.made<=made+1,name+': only one new channel '+is.made)
   // Bells and bamboo use the same, living channel.
   await p.evaluate(()=>HomeSounds.keep());await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>HomeSounds.state.audio),'running',name+': bamboo')
   await p.evaluate(()=>__lock(true));await p.waitForTimeout(1300);assert.equal(await p.evaluate(()=>__made.filter(c=>c.state==='running').length),0,name+': nothing awake when he leaves again')
   assert.deepEqual(errors,[]);console.log('ok '+name)
  }))
  // In the game, music and steps come back by themselves too.
  const {p,errors}=await open(b,'game');await p.evaluate(()=>{db.scenes=['birth','seal'];db.ravine={step:0,done:true};startFight();active=true});await p.mouse.click(195,420);await p.waitForTimeout(1500)
  const on=()=>p.evaluate(()=>__made.filter(c=>c.state==='running').length),n=await on();assert(n>0,'game: on at first')
  await p.evaluate(()=>{for(const c of __made){const r=c.resume;let k=0;c.resume=function(){return ++k>3?r.call(this):new Promise(()=>{})}};__lock(true)});await p.waitForTimeout(400)
  await p.evaluate(()=>__lock(false,300));await p.waitForTimeout(5000);const back=await on();assert(back>0,'game: comes back '+back);assert.deepEqual(errors,[]);console.log('ok game',n,back)
  console.log('Sound returns: all passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
