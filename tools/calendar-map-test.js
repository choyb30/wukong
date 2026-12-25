// Checks the 30-day scroll's day records, the place names on the mountain map, the ability
// slots beside Close, and the start screen text. Serve this folder on port 8000, then
// `node tools/calendar-map-test.js`. BASE_URL and CHROME can be set.
const {chromium}=require('playwright')
const URL=process.env.BASE_URL||'http://127.0.0.1:8000/'
let failed=0
const pad=n=>String(n).padStart(2,'0'),dayKey=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
const day=(done,full)=>({done,log:[7.5,2100,120,200,60],goals:[8,2200,140,250,70],paid:done.length,copper:15,full:full?done.length:0,bonus:full?25:0})
const save={version:2,tasks:['Drink water','Read'],goals:[8,2200,140,250,70],wins:0,ravine:{done:true},
 days:{[dayKey(36)]:day(['Old vow']),[dayKey(4)]:day(['Drink water','Read'],true),[dayKey(1)]:day(['<b>Read</b>'])}}
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 await Promise.all([[320,568],[402,874],[844,390]].map(async([width,height])=>{
  const check=(name,ok,info='')=>{if(!ok)failed++;console.log(ok?'PASS':'FAIL',width+'x'+height,name,ok?'':info)}
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[]
  await ctx.addInitScript(s=>{localStorage.wukong1=JSON.stringify(s);localStorage.wukong25_loadout_v1='[0,1,14,16,15]'},save)
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message))
  await p.goto(URL+'?nosplash#today');await p.waitForTimeout(1500)
  // Calendar
  const before=await p.evaluate(()=>JSON.stringify(db.days))
  await p.evaluate(()=>WukongTodayFeedback.openScroll());await p.waitForTimeout(600)
  const open=k=>p.locator('[data-day="'+k+'"]').tap(),text=()=>p.innerText('.vsDay')
  await open(dayKey(1));let t=await text()
  check('a past day shows its vows and health',t.includes('<b>Read</b>')&&t.includes('1 vow kept')&&t.includes('7.5'),t)
  await open(dayKey(4));t=await text();check('a perfect day says so',t.includes('Perfect day')&&t.includes('+15 copper'),t)
  await open(dayKey(2));t=await text();check('an empty day says so',t.includes('Nothing logged'),t)
  check('future days do not open',await p.evaluate(k=>![...document.querySelectorAll('[data-day]')].some(b=>b.dataset.day>k),dayKey(0)))
  await p.locator('.vsOlder').tap();await open(dayKey(36));check('older scrolls open',(await text()).includes('Old vow'))
  await p.locator('.vdClose').tap();check('closing the record keeps the scroll',await p.isHidden('.vsDay')&&await p.isVisible('.vsGrid'))
  check('looking changes nothing',before===await p.evaluate(()=>JSON.stringify(db.days)))
  // Start screen
  await p.goto(URL+'?nosplash#game');await p.reload();await p.waitForTimeout(1500)
  t=await p.innerText('#panel');check('start screen names the place once',t.split('Flower-Fruit Mountain').length===2&&!/HABITS/.test(t),t)
  check('one main button, clear of Wukong and the title',await p.evaluate(()=>{const r=q=>document.querySelector('#panel '+q).getBoundingClientRect(),g=r('.gold'),t=r('.homeTitle'),h=r('.homeHim');return document.querySelectorAll('#panel .gold').length===1&&g.bottom<=innerHeight&&t.bottom<g.top&&(innerWidth>innerHeight||h.bottom<=g.top&&h.top>=t.bottom-12)}))
  check('scene fills the screen, page does not scroll',await p.evaluate(()=>{const b=$('panel').getBoundingClientRect();return $('hint').hidden&&b.top===0&&Math.abs(innerHeight-b.bottom)<1&&document.documentElement.scrollHeight<=innerHeight+1}),await p.evaluate(()=>[$('panel').getBoundingClientRect().bottom,document.documentElement.scrollHeight,innerHeight]+''))
  // Wukong stands on the card: his fur colour is there in most of ten looks.
  const seen=await p.evaluate(async()=>{let n=0;for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,120));const k=gameHUD.scale,d=c.getImageData(185*k,60*k,30*k,50*k).data;let fur=0
   for(let j=0;j<d.length;j+=4)if(d[j]>150&&d[j]-d[j+2]>70&&d[j+1]>90)fur++;if(fur>150)n++}return n})
  check('Wukong is on the start screen',seen>=9,seen)
  // Map
  await p.evaluate(()=>startFight());await p.waitForTimeout(2500)
  await p.evaluate(()=>toggleMap());await p.waitForTimeout(1200)
  await p.evaluate(()=>document.querySelector('#birdMountain').click());await p.waitForTimeout(2500)
  // Clouds hide places not reached yet, and seeing the whole mountain shows them all.
  const few=await p.evaluate(()=>BirdMap.names.length);check('clouds hide unexplored places',few<8,few)
  check('walking clears cloud and it is saved',await p.evaluate(()=>{const n=()=>db.seen.join().length+db.seen.filter(v=>v).length,a=n();const x=run.px,y=run.py;run.travel.full=false;run.px=20000;run.py=6000;BirdMap.frame(run);run.px=x;run.py=y;run.travel.full=true;BirdMap.frame(run);return n()>a&&JSON.parse(localStorage.wukong1).seen.join()===db.seen.join()}))
  check('a damaged map record is dropped',await p.evaluate(()=>migrate({...JSON.parse(JSON.stringify(db)),seen:[1,2]}).seen===undefined))
  await p.evaluate(()=>{db.seen=Array(30).fill(2**30-1);document.querySelector('#birdMountain').click()});await p.waitForTimeout(1200)
  const names=await p.evaluate(()=>BirdMap.names.filter(o=>o.b).map(o=>({name:o.name,b:o.b})))
  check('places have names, not codes',names.length>=8&&names.every(o=>/^[A-Z][a-z]/.test(o.name)&&!/\d/.test(o.name)),names.map(o=>o.name))
  const over=names.filter((a,i)=>names.some((b,j)=>j>i&&Math.min(a.b[2],b.b[2])-Math.max(a.b[0],b.b[0])>1&&Math.min(a.b[3],b.b[3])-Math.max(a.b[1],b.b[1])>1))
  check('names do not overlap',!over.length,over.map(o=>o.name))
  const boxes=await p.evaluate(()=>[...document.querySelectorAll('#jadeRow .use'),$('mapBtn')].map(e=>{const r=e.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.left,r.right,r.top,r.bottom,e.contains(q)]}))
  check('slots and Close sit in one row and can be tapped',boxes.length===3&&boxes.every((b,i)=>b[4]&&b[0]>=0&&b[1]<=width&&b[3]<=height&&Math.abs(b[2]-boxes[0][2])<2&&(!i||b[0]>=boxes[i-1][1])),JSON.stringify(boxes))
  await p.locator('#jadeRow .use').first().tap();check('a slot opens the skill list',await p.isVisible('#choices'))
  check('no page errors',!errors.length,errors);await ctx.close()
 }))
 await browser.close();console.log(failed?failed+' FAILED':'All passed');process.exit(failed?1:0)
})()
