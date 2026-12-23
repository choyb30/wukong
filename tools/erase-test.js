// Profile > Erase all progress: cancelling keeps the save, confirming wipes it and starts fresh. Needs the server (BASE_URL).
const {chromium}=require('playwright'),assert=require('assert')
const base=process.env.BASE_URL||'http://localhost:8000/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 const p=await b.newPage({viewport:{width:393,height:852},serviceWorkers:'block'})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#today');await p.waitForSelector('#profileBtn')
 await p.evaluate(()=>{
  db.wins=3;db.satchel.copper=77;persist()
  localStorage.wukong25_loadout_v1='[5,6]';localStorage.wukong1_before_v2='{}';localStorage.wukong_profile_v1='{"name":"Test"}'
  localStorage.wukongMusic='off';localStorage.otherPage='keep'
 })
 await p.reload();await p.waitForSelector('#profileBtn')
 const wins=()=>p.evaluate(()=>JSON.parse(localStorage.wukong1||'{}').wins||0)
 const open=async()=>{await p.click('#profileBtn');await p.click('#pfErase')}
 assert.equal(await wins(),3)
 await open();if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/erase-1.png'})
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#pfBackup')])
 assert(/^Wukong-progress-/.test(d.suggestedFilename()))
 await p.click('#pfKeep');assert.equal(await wins(),3)
 await open();const next=await p.locator('#pfNext').boundingBox();await p.click('#pfNext')
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/erase-2.png'})
 const wipe=await p.locator('#pfWipe').boundingBox()
 assert(wipe.y+wipe.height<=next.y+next.height/2||wipe.y>=next.y+next.height/2,'a double tap must not land on the erase button')
 await p.click('#pfKeep');assert.equal(await wins(),3)
 await open();await p.click('#pfNext')
 await Promise.all([p.waitForNavigation(),p.click('#pfWipe')])
 await p.waitForSelector('#profileBtn',{state:'attached'});await p.waitForTimeout(1500)
 const s=await p.evaluate(()=>({wins:db.wins,copper:db.satchel?.copper||0,name:document.querySelector('.pfName').textContent,old:['wukong25_loadout_v1','wukong1_before_v2','wukong_profile_v1'].filter(k=>localStorage[k]),music:localStorage.wukongMusic,other:localStorage.otherPage}))
 assert.deepEqual(s,{wins:0,copper:0,name:'Profile',old:[],music:'off',other:'keep'})
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/erase-3.png'})
 await p.reload();await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>db.wins),0)
 assert.deepEqual(errors,[]);console.log('PASS erase: cancel keeps the save, erase starts fresh, music setting and other pages untouched')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
