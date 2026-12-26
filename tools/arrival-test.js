// Two bugs that stopped players (fourth playtest, 2026-12-26):
// 1 the arrival scene after Misty Ravine waited forever in the cloud when the ground memory was full, and Skip was hidden;
// 2 winning a wave near the edge of a camp's ring counted as leaving the camp.
// Needs the server on port 8000 and CHROME, like the other tests.
const assert=require('assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),wait=ms=>new Promise(r=>setTimeout(r,ms))
 const open=async q=>{const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto('http://localhost:8000/?nosplash'+q+'#game');await wait(1500);return p}
 async function arrival(){
  const p=await open('&loading&scenes');await p.evaluate(()=>StoryScenes.watch('seal'))
  let skip=false;const end=Date.now()+60000
  while(Date.now()<end&&await p.evaluate(()=>{if(StoryScenes.busy)StoryScenes.next();return StoryScenes.id==='seal'})){
   skip=await p.evaluate(()=>{const s=document.querySelector('.ssSkip'),r=s.getBoundingClientRect(),m=document.querySelector('.ssMist');return +m.style.opacity>.5?getComputedStyle(s).zIndex==='2'&&r.width>40:null})??skip
   await wait(150)
  }
  assert.notEqual(await p.evaluate(()=>StoryScenes.id),'seal','the arrival scene must finish');assert(skip,'Skip stands above the cloud');assert.deepEqual(p.errs,[])
  console.log('PASS the arrival scene finishes with a full ground memory, Skip stays visible')
 }
 async function ring(){
  const p=await open('');await p.evaluate(()=>{if(!run)startFight()})
  for(const c of [0,1,2,3]){
   const got=await p.evaluate(c=>{
    const r=run,f=r.fighter;f.cleared=[0,1,2,3].map(i=>i<c);f.locked=null;const o=r.land.wild.forts[c];r.travel={};r.wave=o.first-1;Fighter.prepare(r);r.px=o.x;r.py=o.y+100;db.havocTold=key();engage(r,o,false)
    const a=getCampArena(r);r.x=a.x+a.r*.87;r.y=a.y;r.foes=[];waveDone(r);const inside=!Fighter.walkedOut(r);r.px=a.x+a.r+30;const out=Fighter.walkedOut(r);r.px=a.x;r.regroup=9;return [inside,out,r.wave===o.first]},c)
   assert.deepEqual(got,[true,true,true],'camp '+(c+1))
  }
  console.log('PASS a wave won near the edge goes on, walking out of the ring still leaves the camp')
 }
 await Promise.all([arrival(),ring()]);await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
