// The wind on Home must start as the iPhone app opens, and at the first touch on the website, without ticking a vow.
// A channel whose clock stands still (an iPhone fault) is restarted by a touch. Server on port 8000.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
async function open(b,app){
 const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})).newPage()
 await p.addInitScript(()=>{
  const R=AudioContext,join=AudioNode.prototype.connect
  window.AudioContext=class extends R{constructor(...a){super(...a);this.ear=this.createAnalyser()}}
  AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&this.context.ear)join.call(this,this.context.ear);return join.call(this,d,...a)}
 })
 await p.route('**/intro-art/intro.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
 if(app)await p.route('**/home-ui-v2.js*',async r=>{const f=await r.fetch(),t=await f.text();assert(t.includes("location.protocol==='capacitor:'"));await r.fulfill({response:f,body:t.replace("location.protocol==='capacitor:'",'true')})})
 await p.goto(base+'?nosplash#today');await p.waitForFunction(()=>window.PalaceQuests&&document.readyState==='complete');await p.waitForTimeout(2500)
 return p
}
const db=p=>p.evaluate(()=>{const c=window.__wvUiAudioCtx;if(!c||c.state!=='running')return -120;const d=new Float32Array(2048);let s=0;c.ear.getFloatTimeDomainData(d);for(const v of d)s+=v*v;return 10*Math.log10(s/2048+1e-12)})
async function run(app){
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--autoplay-policy='+(app?'no-user-gesture-required':'document-user-activation-required')]})
 try{
  const p=await open(b,app),before=await db(p)
  if(app)assert(before>-50,'app: wind as it opens '+before)
  else{assert(before<-100);await p.touchscreen.tap(195,200);await p.waitForTimeout(2500);const after=await db(p);assert(after>-50&&after<-35,'website: wind after the first touch '+after)
   // a channel that claims to run while its clock stands still
   await p.evaluate(()=>{const c=window.__wvUiAudioCtx;window.__again=0;Object.defineProperty(c,'currentTime',{get:()=>5});const r=c.resume.bind(c);c.resume=()=>{__again++;return r()}})
   await p.touchscreen.tap(195,200);await p.waitForTimeout(1600);assert.equal(await p.evaluate(()=>__again),1,'a stuck channel is restarted')
   assert.equal(await p.evaluate(()=>__wvUiAudioCtx.state),'running')}
  console.log('ok '+(app?'app':'website'))
 }finally{await b.close()}
}
Promise.all([run(true),run(false)]).then(()=>console.log('First sound: all passed')).catch(e=>{console.error(e.message);process.exit(1)})
