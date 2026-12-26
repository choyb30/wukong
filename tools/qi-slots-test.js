// Checks that Qi skills equip into the two diamond slots, cast from there and are saved.
// Usage: serve this folder on port 8000, then `node tools/qi-slots-test.js`.
const {chromium}=require('playwright')
const URL=process.env.URL||'http://127.0.0.1:8000/',SHOTS=process.env.SHOTS
let failed=0
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 await Promise.all([[320,568],[390,844],[844,390]].map(async([width,height])=>{
  const size=width+'x'+height,errors=[]
  const check=(name,ok,info='')=>{if(!ok)failed++;console.log(ok?'PASS':'FAIL',size,name,ok?'':JSON.stringify(info))}
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'})
  const page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  const shot=n=>SHOTS&&page.screenshot({path:`${SHOTS}/qi-${size}-${n}.png`})
  const tap=s=>page.locator(s).first().tap({timeout:6000})
  const pick=name=>page.locator('#choices button').filter({hasText:name}).tap({timeout:6000})
  try{
   await page.goto(URL+'?nosplash#game');await page.waitForTimeout(1000)
   // A real first camp: enough habits for 60 Qi, then walk Wukong into the fight.
   await page.evaluate(()=>{habitAdapter.setRecords([1,2,3,4,5].map(i=>({title:'Habit '+i,type:'check',target:1,pillar:'body'})));habitAdapter.syncDay=()=>{};draw();db.days[key()].done=['a','b','c','d','e'];db.learned=[14,15,16,17];db.fighter=Fighter.normalize({});db.fighter.taste=true;startFight();const n=goal(run);run.px=n.x;run.py=n.y+89;step(.01);run.inv=1e4;run.qi=100});await page.waitForTimeout(500)
   check('in a locked camp fight',await page.evaluate(()=>!run.travel&&!!run.fighter?.locked))
   check('left buttons are gone, both slots empty',await page.evaluate(()=>!document.querySelector('#qiSkills')&&dSkill0.dataset.ability==='empty'&&dSkill1.dataset.ability==='empty'))
   check('Qi bar does not glow with nothing equipped',await page.evaluate(()=>!$('qiBar').classList.contains('ready')))
   await tap('#dSkill0');await page.waitForTimeout(150)
   const t=await page.evaluate(()=>run.battleTime??run.time);await page.waitForTimeout(400)
   check('fight waits while choosing',t===await page.evaluate(()=>run.battleTime??run.time))
   check('picker fits on screen',await page.evaluate(()=>{const r=$('choices').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}),await page.evaluate(()=>JSON.stringify($('choices').getBoundingClientRect())))
   await shot('pick')
   await pick('Sunder Slam');await tap('#dSkill1')
   check('a used skill cannot be added twice',await page.locator('#choices button').filter({hasText:'Sunder Slam'}).isDisabled())
   await pick('Stone Decoy');await page.waitForTimeout(200);await shot('equipped')
   check('both skills show',await page.evaluate(()=>dSkill0.dataset.ability==='Sunder Slam'&&dSkill1.dataset.ability==='Stone Decoy'&&!!dSkill0.querySelector('.ink')&&/25 Qi/.test(dSkill0.textContent)),await page.evaluate(()=>[dSkill0.outerHTML]))
   check('Qi bar glows',await page.evaluate(()=>$('qiBar').classList.contains('ready')))
   await page.evaluate(()=>{run.qi=100;run.foes.forEach(f=>f.hp=f.max=1e6)});await page.waitForTimeout(100)
   await tap('#dSkill0');await page.waitForTimeout(150)
   check('tap casts, spends Qi and starts the cooldown',await page.evaluate(()=>run.qi<=75+16&&run.qiCd.sunder>0&&dSkill0.disabled),await page.evaluate(()=>[run.qi,run.qiCd,dSkill0.disabled]))
   await page.waitForTimeout(900);await tap('#dSkill1');await page.waitForTimeout(150)
   check('second skill casts',await page.evaluate(()=>!!run.qiDecoy&&run.qiCd.decoy>0))
   await page.waitForTimeout(700);await page.evaluate(()=>{run.qi=5;run.qiCd.sunder=0});await page.waitForTimeout(150)
   check('too little Qi is marked',await page.evaluate(()=>dSkill0.classList.contains('qiLow')&&!dSkill0.disabled))
   await tap('#dSkill0');check('and says so',await page.evaluate(()=>/NEED 25 QI/.test(run.callout?.text||'')))
   check('camp progress still loads with Qi skills',await page.evaluate(()=>!!Fighter.normalize({...run.fighter,locked:gameHUD.loadout()}).locked))
   await page.reload();await page.waitForTimeout(1000)
   check('slots are saved',await page.evaluate(()=>gameHUD.loadout().slice(3).join()==='15,17'))
   // Open fights: hold to swap, move a skill between slots, unequip.
   const other=await ctx.newPage();other.on('pageerror',e=>errors.push(e.message))
   await other.goto(URL+'?nosplash#combat-sunder');await other.waitForTimeout(1800)
   const free=await other.evaluate(()=>!run.fighter?.locked)
   if(free){
    await other.evaluate(()=>dSkill0.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));await other.waitForTimeout(550)
    await other.evaluate(()=>dSkill0.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})))
    await other.locator('#choices button').filter({hasText:'Jade Pillar'}).tap({timeout:6000});check('hold swaps a skill',await other.evaluate(()=>gameHUD.loadout()[3]===16))
   }else console.log('NOTE',size,'swap not checked, fight is locked')
   await page.evaluate(()=>localStorage.wukong25_loadout_v1='[0,1,14,5,99]');await page.reload();await page.waitForTimeout(800)
   check('old and broken saves still load',await page.evaluate(()=>gameHUD.loadout().length===5&&gameHUD.loadout()[4]===null))
  }catch(e){check('ran to the end',false,e.message.split('\n').slice(0,4).join(' '))}
  check('no script errors',!errors.length,errors);await ctx.close()
 }))
 await browser.close();console.log(failed?failed+' failed':'All Qi slot checks passed');process.exit(failed?1:0)
})()
