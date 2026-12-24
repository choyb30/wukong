// Freeze check: walks Map 1 with quick turns while pictures are still loading and fails if the game ever paints
// several pieces of ground in one frame, or wipes the ground. Counts work, not time, so a slow computer passes too.
// Needs the server on port 8000 (or BASE_URL) and CHROME. Run before every release.
const {chromium}=require('playwright')
const BASE=process.env.BASE_URL||'http://127.0.0.1:8000'
// Places to walk from (x, y): foothills, peach valley, river, gorge, pine terrace, snow.
const SPOTS=[[12400,20600],[19700,17600],[14000,14500],[8000,15500],[6500,9200],[9000,6000]]
const STEP=+(process.env.STEP||5)          // how far he moves in one frame: running is 300 a second, 60 frames
const FRAMES=450,MOST_AT_ONCE=1,MOST_LATE=6   // pieces painted whole in one frame, and how many such frames in a walk
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});let failed=0
 const check=(name,ok,info='')=>{console.log((ok?'PASS ':'FAIL ')+name,info);if(!ok)failed++}
 await Promise.all([0,1].map(async n=>{for(const [x,y] of SPOTS.filter((_,i)=>i%2===n)){
  const p=await(await b.newContext({viewport:{width:402,height:812},deviceScaleFactor:2,serviceWorkers:'block'})).newPage()
  await p.goto(BASE+'/?nosplash#game');await p.waitForTimeout(1500);await p.evaluate(()=>{db.bridges=true;startFight()});await p.waitForTimeout(700)
  const r=await p.evaluate(async([x,y,frames,go])=>{
   active=false;run.foes=[];const m=run.land;let whole=0,wiped=0
   const render=m.render,finish=finishTile,clear=m.tiles.clear
   m.render=function(...a){whole++;return render.apply(this,a)};finishTile=q=>{whole++;return finish(q)}
   run.px=x;run.py=y;for(let i=0;i<90;i++)paint()   // arriving paints the whole screen, which is allowed
   m.tiles.clear=function(){wiped++;return clear.call(this)}
   let seed=7,a=0,most=0,late=0;const R=()=>(seed=seed*16807%2147483647)/2147483647
   for(let i=0;i<frames;i++){
    if(i%90===0)a=R()*6.283
    run.px+=Math.cos(a)*go;run.py+=Math.sin(a)*go;run.time+=1/60;whole=0;paint()
    most=Math.max(most,whole);if(whole)late++
    if(i%8===0)await new Promise(f=>setTimeout(f))
   }
   return {most,late,wiped}
  },[x,y,FRAMES,STEP])
  check('no freeze walking from '+x+','+y,r.most<=MOST_AT_ONCE&&r.late<=MOST_LATE&&!r.wiped,JSON.stringify(r))
  await p.context().close()
 }}))
 await b.close();console.log(failed?failed+' FAILED':'All passed');process.exit(failed?1:0)
})()
