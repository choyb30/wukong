// Character Loadout: opening, closing, shrine gate, tiers, clues, saves and phone sizes.
// Server on port 8000 (or BASE_URL). CHROME=/path/to/chrome node tools/loadout-test.js
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fast=require('./fast.js')
const url=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/?nosplash'
const T=['Drink water','Exercise','Read 10 pages','Meditate','Complete daily priorities']
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function save(n,loadout,wins=0){const days={};for(let i=0;n>0;i++,n-=5)days[day(i)]={done:T.slice(0,Math.min(5,n)),log:[0,0,0,0,0]};return {version:2,tasks:T,goals:[8,2200,140,250,70],days,wins,...(loadout===undefined?{}:{loadout})}}
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 const errors=[]
 async function page(s,w=390,h=844){
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});await fast(c);const p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000)
  await p.addInitScript(v=>{if(!sessionStorage.s){sessionStorage.s=1;localStorage.wukong1=JSON.stringify(v);localStorage.wukong_onboarding_done='1'}},s)
  await p.goto(url+'#game');await p.waitForFunction(()=>typeof LoadoutSheet!=='undefined')
  await p.evaluate(()=>document.querySelectorAll('[id*=nboard]').forEach(n=>n.remove()));await p.evaluate(()=>document.querySelector('#firstSteps')?.remove())
  return p
 }
 const shrine=p=>p.evaluate(()=>{const f=run.land.wild.safeFire;run.px=f.x;run.py=f.y+50;run.travel.auto=false})
 const away=p=>p.evaluate(()=>{const f=run.land.wild.safeFire;run.px=f.x+900;run.py=f.y;run.travel.auto=false})
 const start=p=>p.evaluate(()=>startFight())
 // saves
 let p=await page(save(16,[1,null]))
 assert.deepEqual(await p.evaluate(()=>[db.loadout.weapon,db.loadout.chest,db.loadout.head,db.version]),[1,2,0,2])
 assert.deepEqual(await p.evaluate(()=>Object.values(migrate({version:2,loadout:{head:9,belt:'x',weapon:3}}).loadout)),[0,0,0,3,0,0,0,0])
 assert.deepEqual(await p.evaluate(()=>migrate({loreClues:['head-4','bad','head-4',7]}).loreClues),['head-4'])
 console.log('PASS older and damaged saves')
 // open from the portrait mid-drag; input released and game paused
 await start(p);await away(p);await p.waitForTimeout(300)
 assert.equal(await p.evaluate(()=>$('hudMedal').classList.contains('pip')),true)
 await p.evaluate(()=>{drag={id:9,x:1,y:1,a:0,b:0};keys.add('ArrowUp');run.charging=.4})
 await p.locator('#hudMedal').tap()
 assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,active,drag,keys.size,run.charging]),[true,false,null,0,0])
 await p.waitForTimeout(400)
 // away from a shrine: can look, can't attune
 await p.locator('.loTile',{hasText:'shoulders'}).tap()
 assert.match(await p.locator('.loStatus span').textContent(),/^\d+ habits · Find a Camp Shrine$/)
 assert(await p.locator('.loAttune').isDisabled());assert.equal(await p.evaluate(()=>LoadoutSheet.attune()),false)
 // locked tier gives a clue without numbers and remembers it
 await p.locator('.loSeal').nth(3).tap()
 const clue=await p.locator('.loStatus span').textContent();assert(clue.length>20&&!/\d/.test(clue))
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.wukong1).loreClues),['shoulders-4'])
 await p.locator('.loClose').tap();assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,active]),[false,true])
 console.log('PASS portrait, pause, clue, close')
 // at the campfire: attune changes stats and survives a reload
 await shrine(p);await p.locator('#hudMedal').tap();await p.waitForTimeout(400)
 const before=await p.evaluate(()=>stats.hp)
 await p.locator('.loTile',{hasText:'chest'}).tap();await p.locator('.loSeal').nth(1).tap();await p.locator('.loAttune').tap()
 assert.equal(await p.evaluate(()=>stats.hp),before-15)
 for(const k of ['head','chest','belt','weapon','shoulders','gloves','pants','shoes']){await p.locator('.loTile',{hasText:k}).tap();await p.locator('.loSeal').nth(2).tap();if(await p.locator('.loAttune').isEnabled())await p.locator('.loAttune').tap()}
 assert.deepEqual(await p.evaluate(()=>[Object.values(db.loadout),LoadoutSheet.canUpgrade(),$('hudMedal').classList.contains('pip'),!!panel.innerHTML]),[[2,2,2,2,2,2,2,2],false,false,false])
 const shownNumbers=(await p.locator('.loNumbers').textContent()).trim()
 assert.equal(shownNumbers,await p.evaluate(()=>'ATK '+Math.round(stats.atk)+' · DEF '+WukongHabitProgression.loadoutStats(db.loadout,habitsDone(),0).def))
 // real finger drags: a short one springs back, a long one closes, and neither presses the button under it
 const cdp=await p.context().newCDPSession(p),touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const swipe=async(x,y,len)=>{await touch('touchStart',x,y);for(let i=1;i<=10;i++){await touch('touchMove',x,y+len*i/10);await p.waitForTimeout(18)}await touch('touchEnd');await p.waitForTimeout(80)}
 const was=await p.evaluate(()=>document.querySelector('.loTile.on').textContent)
 for(const sel of ['.loGrip','.loTile:first-child','.loDoll','.loClose','h2#loTitle']){
  const q=await p.locator(sel).first().boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2
  await swipe(x,y,22);assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,document.querySelector('.loSheet').style.transform,document.querySelector('.loTile.on').textContent]),[true,'',was],sel+' short')
  await swipe(x,y,150);assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,active]),[false,true],sel+' long');await p.waitForTimeout(260)
  assert.equal(await p.evaluate(()=>$('loadout').hidden),true)
  await p.locator('#hudMedal').tap();await p.waitForTimeout(400)
 }
 // reopening while the old one is still sliding away
 {const q=await p.locator('.loGrip').boundingBox();await swipe(q.x+20,q.y+4,150);await p.evaluate(()=>LoadoutSheet.open('head'));await p.waitForTimeout(400);assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,$('loadout').hidden,document.querySelector('.loSheet').style.transform]),[true,false,''])}
 // trackpad
 await p.mouse.move(200,600);for(let i=0;i<5;i++)await p.mouse.wheel(0,-20);await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>LoadoutSheet.shown),false)
 await p.locator('#hudMedal').tap();await p.waitForTimeout(400)
 // backdrop and swipe close; a swipe on a button must not press it
 await p.touchscreen.tap(200,60);assert.equal(await p.evaluate(()=>LoadoutSheet.shown),false)
 await p.locator('#hudMedal').tap();await p.waitForTimeout(400)
 const box=await p.locator('.loTile').nth(4).boundingBox(),sel=await p.evaluate(()=>document.querySelector('.loTile.on').textContent)
 await p.mouse.move(box.x+20,box.y+20);await p.mouse.down();await p.mouse.move(box.x+20,box.y+90,{steps:4});await p.mouse.move(box.x+20,box.y+180,{steps:4});await p.mouse.up()
 assert.equal(await p.evaluate(()=>LoadoutSheet.shown),false);assert.equal(await p.evaluate(()=>active),true);await p.waitForTimeout(300)
 await p.reload();await p.waitForFunction(()=>typeof LoadoutSheet!=='undefined')
 assert.deepEqual(await p.evaluate(()=>[Object.values(db.loadout),db.loreClues]),[[2,2,2,2,2,2,2,2],['shoulders-4']])
 console.log('PASS attune, stats, pip, backdrop, swipe, reload')
 // fight: can inspect, cannot attune
 await p.evaluate(()=>{db.loadout.shoes=0;startFight()});await p.waitForTimeout(300)
 await p.evaluate(()=>{const f=Fighter.target(run);run.px=f.x-54;run.py=f.y+48;engage(run,f,false)});await p.waitForFunction(()=>!run.travel)
 await p.evaluate(()=>LoadoutSheet.open('shoes'))
 assert.equal(await p.locator('.loStatus span').textContent(),'Not while enemies are near');assert(await p.locator('.loAttune').isDisabled())
 const t=await p.evaluate(()=>run.time);await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>run.time),t)
 await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>active&&!run.travel),true)
 console.log('PASS paused and gated in a fight')
 // map cap: 60 checks on the first map stop at T4 (the iron staff not at all); the crown is a gift, never earned
 p=await page(save(60,[0,0]));assert.deepEqual(await p.evaluate(()=>['head','weapon','belt'].map(k=>[0,2].map(l=>WukongHabitProgression.loadoutCap(k,habitsDone(),l)))),[[3,3],[2,3],[3,4]])
 // Today page Equipment and Satchel gear open the same sheet
 await p.goto(url+'#today');await p.waitForTimeout(300);await p.evaluate(()=>{armory()});assert.equal(await p.evaluate(()=>LoadoutSheet.shown),true)
 assert(await p.locator('.loAttune').isDisabled());await p.locator('.loClose').tap()
 await p.evaluate(()=>satchel.open());await p.locator('[data-key="gear11"]').tap();await p.locator('#satchel #use').tap()
 assert.deepEqual(await p.evaluate(()=>[LoadoutSheet.shown,document.querySelector('.loTile.on span').textContent,document.querySelector('#satchel').open]),[true,'chest',false])
 console.log('PASS cap, Today page, Satchel')
 // layout
 const sizes=[[320,568],[375,667],[390,844],[430,932],[844,390],[667,375]]
 await Promise.all([0,1,2].map(async()=>{while(sizes.length){
  const [w,h]=sizes.shift(),p=await page(save(16),w,h);await start(p);await p.evaluate(()=>LoadoutSheet.open('shoulders'));await p.waitForFunction(()=>{const s=document.querySelector('.loSheet');return $('loadout').classList.contains('in')&&!s.getAnimations().length&&s.getBoundingClientRect().bottom<=innerHeight+1})
  const r=await p.evaluate(()=>{const s=document.querySelector('.loSheet').getBoundingClientRect(),bad=[]
   for(const n of document.querySelectorAll('.loTile,.loSeal,.loActions button,.loNumbers,.loStatus,.loStatus span,h2#loTitle,.loPill,.loGrip')){const q=n.getBoundingClientRect();if(q.left<0||q.right>innerWidth||q.bottom>innerHeight||q.top<s.top)bad.push(n.className||n.id)}
   const q=document.querySelector('.loTile').getBoundingClientRect(),z=document.querySelector('.loSeal').getBoundingClientRect(),a=document.querySelector('.loClose').getBoundingClientRect()
   // every clue must fit on its line in portrait
   const wide=[];if(innerHeight>innerWidth)for(const k of WukongHabitProgression.LOADOUT_SLOTS)document.querySelectorAll('.loTile').forEach(t=>{if(t.firstChild.textContent===k){t.click();document.querySelectorAll('.loSeal').forEach((x,i)=>{if(i>1){x.click();const l=document.querySelector('.loStatus span');if(l.getBoundingClientRect().width>s.width*.86)wide.push(k+i)}})}})
   return {bad,wide,tall:s.height/innerHeight,tile:q.width,seal:z.width,button:a.height}})
  assert.deepEqual([r.bad,r.wide],[[],[]],w+'x'+h+' '+JSON.stringify(r));assert(r.tall<=.881&&r.seal>=44&&r.button>=44,JSON.stringify(r))
  console.log('PASS',w+'x'+h,'tile '+Math.round(r.tile)+'px, height '+Math.round(r.tall*100)+'%')
  await p.context().close()
 }}))
 assert.deepEqual(errors,[]);await b.close();console.log('ALL PASSED')
})().catch(e=>{console.error(e);process.exit(1)})
