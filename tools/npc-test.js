const {chromium,devices}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});try{
const p=await b.newPage({...devices['iPhone 13']})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
const url=process.env.BASE_URL||'http://127.0.0.1:8000'
await p.goto(url+'/#game')
await p.evaluate(()=>{localStorage.wukongUnlimited='on';const s=JSON.parse(localStorage.wukong1);s.wins=3;s.checkpoint={wave:2,level:3,hp:50,collected:[20]};localStorage.wukong1=JSON.stringify(s)})
await p.reload()
const snap=async n=>{await p.waitForTimeout(300);if(process.env.SNAP)await p.screenshot({path:n+'.png'})}
await snap('menu')
await p.getByText('Play Flower-Fruit quests',{exact:true}).tap()
const tap=async()=>{
 if(await p.locator('#hud.crossing.follow #taskToggle[aria-expanded=false]:visible').count())await p.locator('#taskToggle').tap()
 await p.locator('#hud.crossing #attack, #hud:not(.crossing) .basic .use').first().tap()
}
const state=async()=>p.evaluate(()=>[run?.wave,run&&mission(run)?.label,$('attack').textContent,$('panel').innerText.slice(0,20)])
console.log(await state())
await snap('giver');await tap();await snap('offer')
await p.getByText('Maybe later').tap()
assert.equal((await state())[1],'Talk to Elder Gibbon')
await tap();await p.getByText('Accept quest').tap()
await snap('start')
for(let j=0;j<175;j++){
 const [wave,task,button,panel]=await state()
 if(j%4===0)console.log(wave,task,button,panel)
 if(wave===2){
  assert.equal(task,'Talk to Young Monkey')
  assert.match(panel,/BUILD THE RAFT/)
  assert(await p.evaluate(()=>[80,81,82,112].every(has)))
  await snap('raft')
  await p.getByText('Find Young Monkey',{exact:true}).tap()
  await p.waitForFunction(()=>active&&run.travel&&run.wave===2)
  console.log('PASS built raft after gathering 3 materials')
  break
 }
 if(panel.includes('STONE BIRTH')){await snap('together');await p.getByText('Find Old Fisher').tap()}
 else if(button==='Guide closer'){await snap(task.includes('Hill')?'hill':'court');await tap()}
 else if(button==='Reassure'||button==='Lift branch'){await snap(button.split(' ')[0]);await tap()}
 else if(button==='Build raft'){await snap('build');await tap()}
 else if(panel.includes('QUEST')){await p.getByText('Accept quest').tap()}
 else if(button.includes('Talk')||button.includes('Follow')||button.includes('Attack')||button.includes('Gather')){
 if(button.includes('Gather'))await snap('gather')
 await tap()
 }
 await p.waitForTimeout(600)
}
assert.equal((await state())[0],2)
await p.locator('#quickPause').tap()
await p.getByText('Leave quest replay').tap()
assert.deepEqual(await p.evaluate(()=>[db.wins,db.checkpoint.hp,practice,freeMode,localStorage.wukongUnlimited]),[3,50,3,true,'on'])
console.log('PASS replay isolation')
await p.goto(url+'/?direct#quests')
await p.getByText('Talk · Elder Gibbon',{exact:true}).waitFor()
assert.equal((await state())[1],'Talk to Elder Gibbon')
assert.deepEqual(errors,[])
console.log('PASS direct replay')
}finally{await b.close()}})()
