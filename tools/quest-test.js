// Unflagged world-4 saves retain the original quest route.
// Serve game locally. The route simulation skips actual combat to isolate objective transitions.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game')
 const start=()=>p.evaluate(()=>{db.checkpoint??={level:0,world:4,wave:0,collected:[99]};startFight();active=false;window.m=run.land;window.w=m.wild})
 await start()
 await p.evaluate(
(()=>{
const r=run,n=m.nodes,k=m.route,steps=[]
function check(ok,t){if(!ok)throw Error(t+' '+JSON.stringify([r.wave,r.px,r.py,r.action,mission(r)?.label,r.travel?.path?.[0],r.collected]))}
function go(o){r.px=o.x;r.py=o.y;explore(r,.02,0,0)}
function follow(){
 r.travel.auto=true;r.travel.path=null
 const wave=r.wave
 for(let i=0;i<2000&&r.travel?.auto&&r.wave===wave;i++){
  explore(r,.033,0,0)
  if(r.roam){roamDone(r,true);r.travel.auto=true}
 }
 paint()
 steps.push([wave+1,r.wave,r.action,mission(r)?.label])
}
function take(){
 check(pendingOffer(r),'missing offer')
 follow();check(inReach(r,k.offers[r.wave]),'reach giver')
 missionAction(r);check(r.offered===r.wave,'conversation')
 acceptStory();active=false;check(!pendingOffer(r),'accepted')
}
function fight(i){take();follow();check(!r.travel&&r.wave===i,'fight '+i);r.foes=[];waveDone(r);active=false}
fight(1)
for(const action of ['Reassure','Lift branch']){
  follow();check(r.action===''&&inReach(r,mission(r).point,236),'search area');follow();check(r.action===action,action);missionAction(r)
}
check(r.wave===1,'both children safe');startFight();active=false
take()
for(let i=0;i<3;i++){follow();check(r.action.startsWith('Gather '),'gather');missionAction(r)}
follow();check(r.action==='Track camps'&&!buildRaftComplete(r),'camp gate at landing')
db.fighter=Fighter.normalize({cleared:[true,true,true,true],materials:Fighter.camps.map(o=>o.item)})
follow();check(r.action==='Build raft','build raft');missionAction(r);startFight();active=false
check(r.wave===2&&has(112),'raft')
take();follow();if(r.roam){roamDone(r,true);follow()}check(r.wave===3&&has(113),'bridge')
take();follow();check(Math.hypot(r.px-w.falls.x,r.py-w.falls.y)<275,'falls')
for(const o of w.lanterns)go(o)
go(w.secrets[0]);check(r.action==='Enter stone hall','cave hall');missionAction(r)
check(r.hall,'interior')
for(let idx=0;idx<2;idx++){
 hallAction(r)
 r.hall.auto=true;for(let j=0;j<140&&r.hall.auto;j++)step(.033)
 hallAction(r)
}
check(r.foes[0]?.jade,'expected guardian')
r.foes[0].hp=0;step(.033)
check(has(119)&&r.travel,'duel won')
hallAction(r)
r.hall.auto=true;for(let j=0;j<140&&r.hall.auto;j++)step(.033)
hallAction(r)
check(!r.hall&&r.wave===4&&has(114),'cave')
startFight();active=false
fight(5);check(r.blessing,'blessing');upgrade(1);active=false
take();check(has(85),'teacher')
for(let i=0;i<3;i++){follow();check(r.action==='Strike dummy','dummy');missionAction(r)}
startFight();active=false;check(r.wave===6&&has(116),'yard')
take();follow();check(r.action,'gate')
if(r.action==='Wait until third watch'){missionAction(r);check(r.action==='Knock three times','third watch')}
missionAction(r);[1,0,2].forEach(gateChoice);startFight();active=false;check(r.wave===7,'knocks')
take();follow();check(r.trial,'trial');missionAction(r)
for(let i=0;i<3;i++){const p=m.shrines[2];r.px=p.x+(i%2?80:-80);r.py=p.y;for(let j=0;j<61&&r.wave===7;j++)explore(r,.033,0,0)}
startFight();active=false;check(r.wave===8,'pulses')
take();check(has(86),'scout')
go(sentry(k,0,r.time));check(r.px===k.scout.x,'spotted')
go(k.safe[1]);go(k.safe[2]);go(k.end);check(r.wave===9,'stealth')
fight(10);check(db.wins===1&&!db.checkpoint,'victory')
return steps
})
 )
 console.log('PASS 10 stages, simulated combat wins, blessing and victory')
 await p.evaluate(()=>localStorage.clear())
 await p.reload();await start()
 await p.evaluate(
(()=>{
 const r=run,k=m.route
 r.wave=8;r.collected.push(108);r.time=0;r.px=k.scout.x;r.py=k.scout.y
 explore(r,.02,0,0)
 const result=[]
 for(let j=0;j<2;j++){
  const begin=r.time
  for(const p of [k.safe[j],k.brush[2*j],k.brush[2*j+1],k.safe[j+1]]){
   while(Math.hypot(r.px-p.x,r.py-p.y)>7&&!has(87+j)){
    explore(r,.025,p.x-r.px,p.y-r.py)
    if(r.time-begin>15)throw Error('patrol '+j)
   }
   if(p===k.safe[j])while(Math.abs((r.time*1.03+j*2.2)%(2*Math.PI)-2.3)>.04)explore(r,.025,0,0)
   if(k.brush.includes(p)&&coverAt(r)!==p)throw Error('missing cover')
  }
  if(!has(87+j))throw Error('missing seal')
  result.push(r.time)
 }
 return result
})
 )
 console.log('PASS stealth with timed movement through brush')
 for(const wave of [1,2,3,5,8,6]){
  await p.evaluate(wave=>{
   const r=run,k=m.route
   r.wave=wave;r.collected=[10,60,70];if(wave!==6)r.collected.push(99,100+wave);r.travel={}
   const t=({1:k.reeds[0],2:m.nodes[1],3:w.lanterns[0],5:k.guide,8:k.scout,6:m.nodes[6]})[wave]
   r.px=t.x;r.py=t.y
   if(wave===6){m.nodes[6].pack[0].hp=8;saveQuest(r)}
   else if(wave===5){active=true;talkGuide();active=false}
   else {explore(r,.02,0,0);if(wave===1)missionAction(r)}
  },wave)
  await p.reload();await start()
  const result=await p.evaluate(()=>[run.wave,run.collected,mission(run).label])
  assert.equal(result[0],wave)
  const id=({1:80,2:83,3:89,5:85,8:86})[wave]
  if(id)assert.deepEqual(result[1],wave===5?[10,60,70,99,100+wave,id,20]:[10,60,70,99,100+wave,id])
  if(wave===3)assert(result[2].includes('Moon'))
  if(wave===6)assert.equal(result[2],'Finish the camp fight')
  console.log('PASS restored',result[2])
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
