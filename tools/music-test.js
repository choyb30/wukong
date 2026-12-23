// Music: a piece while walking, drums in a fight, the same piece picked up afterwards, a rest of only wind between
// pieces, silence when paused or switched off. Needs the server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/art/music/walk-*',r=>r.fulfill({path:__dirname+'/../art/music/breeze.m4a',contentType:'audio/mp4'}))   // shorter pieces, to keep the test quick
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/?nosplash#trails',{waitUntil:'commit'})
 await p.waitForFunction(()=>!!window.GameMusic&&typeof run!=='undefined'&&!!run?.land?.wild&&!!run.travel,null,{timeout:60000})
 await p.evaluate(()=>{window.requestAnimationFrame=()=>0;active=true;GameMusic.WALK.first=.5;GameMusic.WALK.rest=[2,2];GameMusic.WALK.after=1;window.wayHome=run.travel})
 const s=()=>p.evaluate(()=>GameMusic.state),until=(f,ms=30000)=>p.waitForFunction(f,null,{timeout:ms,polling:100})
 await p.keyboard.press('x');await until(()=>GameMusic.state.piece?.on&&GameMusic.state.drums.ready)
 await p.waitForTimeout(1500);const a=await s();console.log('walking',JSON.stringify(a));assert(a.audio==='running'&&a.open===1&&!a.drums.on&&a.wind>0)
 await p.evaluate(()=>{run.travel=null});const t0=Date.now();await until(()=>GameMusic.state.drums.on);const f=await s();console.log('fight, drums after',Date.now()-t0,'ms',JSON.stringify(f))
 assert(!f.piece.on&&f.piece.file===a.piece.file&&f.piece.at>=a.piece.at&&Date.now()-t0<1500)
 await p.waitForTimeout(800);await p.evaluate(()=>{run.travel=wayHome});await until(()=>!GameMusic.state.drums.on);assert(!(await s()).piece.on);await until(()=>GameMusic.state.piece?.on)
 const c=await s();console.log('after the fight',JSON.stringify(c));assert(c.piece.file===f.piece.file&&c.piece.at>=f.piece.at&&c.piece.at<f.piece.at+2)
 // Paused: fades out and rests; back again: the piece goes on.
 await p.evaluate(()=>{active=false});await until(()=>GameMusic.state.audio==='suspended');const d=await s();await p.waitForTimeout(500);assert.equal((await s()).time,d.time)
 await p.evaluate(()=>{active=true});await until(()=>GameMusic.state.audio==='running'&&GameMusic.state.open===1);assert.equal((await s()).piece.file,c.piece.file)
 // The end of a piece: only wind for a while, then a different piece.
 await until(()=>GameMusic.state.piece&&!GameMusic.state.piece.on,40000);const e=await s();console.log('resting',JSON.stringify(e));assert(e.piece.file!==c.piece.file&&e.wind>0&&e.wait>e.time)
 await until(()=>GameMusic.state.piece?.on);console.log('next piece',(await s()).piece.file)
 await p.evaluate(()=>GameMusic.set(false));await until(()=>GameMusic.state.audio==='suspended');await p.evaluate(()=>GameMusic.set(true));await until(()=>GameMusic.state.audio==='running')
 assert.deepEqual(errors,[]);await b.close();console.log('All passed')
})().catch(e=>{console.error(e);process.exit(1)})
