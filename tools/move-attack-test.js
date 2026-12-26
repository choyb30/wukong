// Hitting on the move: two real fingers (one steers, one taps, holds or flicks), slower while he hits, rooted in a Heavy,
// eyes on his enemy, a dodge ends the slowdown. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await (await b.newContext({viewport:{width:390,height:700},hasTouch:true,isMobile:true})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(1200)
 const out=await p.evaluate(()=>{
  db.bridges=true;db.fighter={cleared:[false,false,false,false],materials:[],drinks:0,wait:0}
  db.checkpoint={world:4,level:0,fighter:true,wave:Fighter.camps[0].first-1,collected:[],hp:50,power:1,speed:1,px:0,py:0};startFight();active=false
  const r=run,o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false);StaffMoves.sheet(4)
  const calm=()=>{r.foes=r.foes.slice(0,1);const f=r.foes[0];Object.assign(f,{hp:1e6,max:1e6,t:99,plan:null,dash:null});r.hp=stats.hp;return f}
  const res={}
  for(const form of [0,2,4]){
   formStage=form;active=true;const f=calm();Object.assign(r,{x:200,y:300,punch:null,swing:0,cool:0,hitUntil:0,hitPace:1,tapQueued:null,dodge:null,dodgeWait:0,charging:0,staff:null})
   const go=(n,each)=>{const m=getCampArena(r);r.x=m.x+60;r.y=m.y;const x=r.x;let faces=new Set;for(let i=0;i<n;i++){calm();f.x=r.x+40;f.y=r.y;each?.(i);step(1/60);faces.add(r.face)}return [Math.abs(r.x-x)/(n/60),[...faces]]}
   drag={x:-36,y:0,a:0,b:0,id:99}                       // he backs off to the left, the enemy is on his right
   const free=go(30)[0];go(20,()=>triggerBasicTap(r));const hit=go(60,()=>triggerBasicTap(r))
   dodgeNow(-1,0);while(r.dodge)go(1);const after=go(10)[0]
   go(60);triggerHeavyRelease(r,1);go(2);const heavy=go(24)[0]
   r.punch=null;drag=null;active=false;res[form]={slow:hit[0]/free,faces:hit[1],after:after/free,heavy}
  }
  formStage=2;active=true;calm();Object.assign(r,{x:200,y:300,cool:0,hitUntil:0,punch:null});return res})
 console.log(JSON.stringify(out))
 for(const f in out){const o=out[f];assert(Math.abs(o.slow-.5)<.06,'slower while he hits');assert.deepEqual(o.faces,[1],'keeps facing his enemy');assert(o.after>.9,'a dodge gives his speed back');assert(o.heavy<2,'a Heavy holds him on the spot')}
 // Two fingers. touchEnd names the finger that is lifted
 const cdp=await p.context().newCDPSession(p),touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([id,x,y])=>({id,x,y}))})
 await p.evaluate(()=>{window.log=[];for(const n of ['triggerBasicTap','triggerHeavyRelease','dodgeNow']){const own=window[n];window[n]=(...a)=>{const v=own(...a);log.push(n);return v}}
  window.tame=setInterval(()=>{run.hp=stats.hp;run.inv=1;run.dying=null;for(const f of run.foes){f.hp=1e6;f.plan=f.dash=null;f.t=9}},30)})
 const box=await p.locator('#field canvas').first().boundingBox(),y=box.y+box.height*.7,x=box.x+80,X=box.x+box.width-80
 const state=()=>p.evaluate(()=>[log.splice(0),!!drag,!!combatTouch,run.charging>0])
 await touch('touchStart',[[1,x,y]]);await touch('touchMove',[[1,x+30,y]])
 await touch('touchStart',[[1,x+30,y],[2,X,y]]);await touch('touchEnd',[[2,X,y]])
 const tap=await state()
 await touch('touchStart',[[1,x+30,y],[2,X,y]]);await touch('touchMove',[[1,x+30,y],[2,X,y-50]]);await touch('touchEnd',[[2,X,y]])
 const flick=await state();await p.waitForTimeout(900)
 await touch('touchStart',[[1,x+30,y],[2,X,y]]);await p.waitForTimeout(500);const held=await state();await touch('touchEnd',[[2,X,y]])
 const heavy=await state();await p.waitForTimeout(300)
 await touch('touchStart',[[1,x+30,y],[2,X,y]]);await touch('touchEnd',[[1,x+30,y]]);const swapped=await state();await touch('touchEnd',[[2,X,y]]);const last=await state()
 console.log(JSON.stringify({tap,flick,held,heavy,swapped,last}))
 assert.deepEqual(tap,[['triggerBasicTap'],true,true,false]);assert.deepEqual(flick.slice(0,2),[['dodgeNow'],true])
 assert.equal(held[3],true);assert.deepEqual(heavy.slice(0,2),[['triggerHeavyRelease'],true])
 assert.equal(swapped[1],false);assert.equal(last[2],false);assert(last[0].includes('triggerBasicTap'));assert.deepEqual(errors,[])
 console.log('PASS hitting on the move, two fingers')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
