// A phone held sideways shows far more to the left and right. Everybody standing on the map must be drawn as soon as
// that spot is on the screen, not only near Wukong (Hayden saw camp enemies pop in, 2026-12-26).
// Needs the server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 for(const [width,height] of [[844,390],[932,430],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'?nosplash#game');await p.evaluate(()=>startFight());await p.waitForFunction(()=>run?.travel&&!LoadingScreen.busy)
  const out=await p.evaluate(()=>{
   active=true;gameHUD.frame(run);const r=run,half=200+gameHUD.wing,was=drawFoe,seen=[];let drawn=[];drawFoe=(f,...a)=>{drawn.push(f);return was(f,...a)}
   const look=(what,foe,x,y)=>{for(const side of [-1,1]){r.px=x+side*(half-20);r.py=y;drawn=[];walkView(r);seen.push([what,side,drawn.some(foe)])}}
   for(const o of r.land.wild.forts){db.fighter.cleared=r.land.wild.forts.map(q=>q.id<o.id);const f=o.pack[0];if(f&&Fighter.index(r.fighter)===o.id)look(o.name,q=>q===f,f.x,f.y)}
   roamTick(r,.01)
   for(const k of r.roamers.filter(k=>!k.gone))look(k.name||'patrol',q=>q===k.foes[0],k.foes[0].x,k.foes[0].y)
   drawFoe=was;active=false;return {seen,wing:gameHUD.wing}
  })
  console.log(width+'x'+height,'wing',Math.round(out.wing),out.seen.length,'looks');assert(out.seen.length>=4)
  assert.deepEqual(out.seen.filter(s=>!s[2]),[]);assert.deepEqual(errors,[])
  if(process.env.SHOTS&&width===844){await p.evaluate(()=>{const o=run.land.wild.forts[0];run.px=o.x+400;run.py=o.y+40;active=false;walkView(run)});await p.waitForTimeout(400);await p.evaluate(()=>walkView(run));await p.screenshot({path:process.env.SHOTS+'/wide.jpg',type:'jpeg',quality:85})}
  await p.close()
 }
 console.log('Wide view: ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
