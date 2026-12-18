// Run against an HTTP server in isolated browser storage. Move directly to check
// each local encounter. The replay test separately walks the whole main route.
const {chromium,devices}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const errors=[],p=await b.newPage({...devices['iPhone 13'],serviceWorkers:'block'})
  p.on('pageerror',e=>errors.push(e.message))
  const base=process.env.BASE_URL||'http://127.0.0.1:8000'
  await p.goto(base+'/#trails')
  await p.locator('#attack').tap()
  assert(await p.evaluate(()=>has(120)&&!db.checkpoint))
  await p.locator('#mapBtn').tap()
  const pt=await p.evaluate(()=>{
   const b=canvas.getBoundingClientRect()
   return [b.x+b.width*.5,b.y+b.height*76/gameHUD.height]
  })
  await p.touchscreen.tap(...pt)
  await p.getByText('Next ›',{exact:true}).tap()
  // The closest unfinished stop depends on the route. Next can land on the opened chest.
  if(!await p.getByText('Pin on compass',{exact:true}).count())await p.getByText('Next ›',{exact:true}).tap()
  await p.getByText('Pin on compass',{exact:true}).tap()
  assert(await p.evaluate(()=>!!run.pin))
  console.log('PASS replay isolation, chest, map and compass taps')
  await p.reload()
  const saved=await p.evaluate(()=>{
   startFight();active=false
   let r=run
   function check(test,name){if(!test)throw Error(name)}
   function visit(id){
    const o=r.stops.find(s=>s.id===id)
    r.px=o.x+35;r.py=o.y+20
    check(!r.land.solid(o.x,o.y)&&!r.land.wild.inWater(o.x,o.y),'placement '+id)
    explore(r,.025,0,0)
    check(trailNear(r)===o,'reach '+id)
    attackNowForTest()
    function attackNowForTest(){active=true;attackNow();active=false}
   }
   function tap(label){
    const button=[...panel.querySelectorAll('button')].find(b=>b.textContent===label)
    check(button,label+' '+panel.innerText)
    button.click();active=false
   }
   function fight(){
    check(r.roam,'side fight')
    r.hp=stats.hp
    for(let i=0;i<1900&&r.roam;i++){r.chase=true;step(.033)}
    check(!r.roam&&r.wave===0,'fight exit')
   }
   visit(123);tap('Pin missing mint');check(r.pin.id===121,'pin')
   visit(121);visit(122);visit(123);tap('Bandage ankle')
   visit(125);tap('Sea');check(!has(125),'wrong order')
   tap('Rain');tap('River');tap('Sea')
   mountainTime.set('day');visit(126);tap('Rest until dusk');tap('Receive moon blessing')
   visit(128);tap('Accept · +1% power')
   visit(131);tap('Leave');check(!has(131),'full health')
   r.hp=60;visit(131);check(r.hp===90,'peach')
   visit(120);visit(124);visit(130)
   visit(129);tap('Challenge warden');roamDone(r,false);check(!has(129),'retreat')
   if(r.fighter){
    check(!run&&db.checkpoint.fighter&&db.checkpoint.wave===0&&!db.checkpoint.collected.includes(129),'camp reset on retreat')
    startFight();active=false;r=run
   }
   visit(129);tap('Challenge warden');fight();check(has(129),'warden win')
   visit(127)
   const old=Math.random
   try{Math.random=()=>0;tap('Search pack')}finally{Math.random=old}
   fight()
   const power=r.power
   for(const o of r.stops){check(has(o.id),'missing '+o.id);trailReward(r,o)}
   check(r.power===power&&r.wave===0&&db.checkpoint.wave===0,'one-time rewards and quest')
   return [r.power,r.collected]
  })
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>{startFight();active=false;return [run.power,run.collected]}),saved)
  assert.deepEqual(errors,[])
  console.log('PASS all 12 stops, retreat, both fights, puzzle, rewards and reload')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
