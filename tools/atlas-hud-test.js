// Checks the Journey atlas, the new HUD and the pills at several phone sizes.
// Usage: serve this folder on port 8000, then `node tools/atlas-hud-test.js`.
const {chromium}=require('playwright')
const URL=process.env.URL||'http://127.0.0.1:8000/'
const SHOTS=process.env.SHOTS
const SIZES=[[320,568],[375,667],[390,844],[430,932],[667,375],[844,390]]
let failed=0
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 const queue=[...SIZES]
 await Promise.all([0,1,2].map(async()=>{while(queue.length)await run1(queue.shift())}))
 async function run1([width,height]){
  const size=width+'x'+height,errors=[]
  const check=(name,ok,info='')=>{if(!ok)failed++;console.log(ok?'PASS':'FAIL',size,name,ok?'':info)}
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'})
  const page=await ctx.newPage(),asked=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>asked.push(r.url()))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const shot=n=>SHOTS&&page.screenshot({path:`${SHOTS}/${size}-${n}.png`})
  const tap=async s=>{await page.locator(s).tap({timeout:5000})}
  try{
   await page.goto(URL+'?nosplash#game');await page.waitForTimeout(1000)
   await page.evaluate(()=>startFight());await page.waitForTimeout(2000)
   check('new art is on',await page.evaluate(()=>$('crown').classList.contains('hudArt')))
   check('big maps are not loaded early',!asked.some(u=>/atlas-scroll|foothills-map/.test(u)))
   check('the menu starts folded',await page.evaluate(()=>$('pillBar').classList.contains('shut')));await tap('#pillToggle')
   const off=await page.evaluate(()=>['hudMedal','staff','qiBar','atlasPill','packField','habitsPill','pillToggle','quickPause','mapBtn'].filter(id=>{
    const r=$(id).getBoundingClientRect();return !r.width||r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5}))
   check('HUD is on screen',!off.length,off)
   const hits=await page.evaluate(()=>{const ids=['hudMedal','atlasPill','packField','habitsPill','pillToggle','quickPause','mapBtn'],bad=[]
    for(const id of ids){const r=$(id).getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e||!$(id).contains(e))bad.push(id+' covered by '+(e?.id||e?.className))}return bad})
   check('every HUD button can be tapped',!hits.length,hits)
   await shot('hud')

   await page.evaluate(()=>{drag={x:1,y:1};keys.add('w')})
   await tap('#atlasPill');await page.waitForTimeout(1200)
   check('atlas opens and clears input, menu folds',await page.evaluate(()=>AtlasMap.shown&&!drag&&!keys.size&&$('pillBar').classList.contains('shut')))
   check('atlas starts in the East',await page.evaluate(()=>{const s=document.querySelector('.jaScroll');return s.scrollLeft>=(s.scrollWidth-s.clientWidth)*.5}))
   check('ten chapters, one open',await page.evaluate(()=>document.querySelectorAll('.jaPin').length===10&&document.querySelectorAll('.jaPin.locked').length===9))
   await tap('.jaPin:nth-of-type(2)');await page.waitForTimeout(200)
   check('locked chapter shows a short note',await page.evaluate(()=>/unlock/i.test(document.querySelector('.jaTip')?.textContent||'')))
   await tap('.jaPin:nth-of-type(1)');await page.waitForTimeout(300)
   check('entry card is on top',await page.evaluate(()=>{const b=document.querySelector('.jaCard .gold'),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return b.contains(e)&&r.bottom<=innerHeight&&document.querySelector('.jaCard').getBoundingClientRect().top>=0}))
   await shot('card')
   await tap('.jaCard .gold');await page.waitForTimeout(400)
   check('entry card returns to the game',await page.evaluate(()=>!AtlasMap.shown&&active&&!!run.travel&&!drag))

   await tap('#pillToggle');await tap('#atlasPill');await page.waitForTimeout(500)
   const cdp=await ctx.newCDPSession(page),x=width/2,y=height*.3
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+i*18}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(400)
   check('swipe down closes the atlas',await page.evaluate(()=>!AtlasMap.shown&&active&&!drag))

   await tap('#pillToggle');await tap('#pillToggle');check('menu folds',await page.evaluate(()=>$('pillBar').classList.contains('shut')))
   await tap('#hudMedal');await page.waitForTimeout(300)
   check('portrait opens the loadout sheet',await page.evaluate(()=>LoadoutSheet.shown&&/loadout/i.test($('loadout').innerText)))
  }catch(e){check('ran to the end',false,e.message.split('\n')[0])}

  const fight=await ctx.newPage();fight.on('pageerror',e=>errors.push(e.message))
  try{
   await fight.addInitScript(()=>localStorage.wukong25_loadout_v1='[0,1,14,15,16]')
   await fight.goto(URL+'?nosplash#combat-sunder');await fight.waitForTimeout(1500)
   const s=await fight.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const out={}
    out.folded=$('pillBar').classList.contains('shut');out.ready=$('qiBar').classList.contains('ready')
    // Freeze the enemies' damage while reading the bar.
    let hp=stats.hp*.5;const hold=setInterval(()=>{run.hp=hp},4)
    while(+staffValue()>.6)await wait(4);out.p=+staffValue();out.ghost=+ghostValue();await wait(900);out.ghostLater=+ghostValue()
    hp=stats.hp*.2;await wait(200);out.low=$('staff').classList.contains('low');clearInterval(hold);run.hp=stats.hp*.2
    function staffValue(){return $('staff').style.getPropertyValue('--p')}function ghostValue(){return $('staffGhost').style.getPropertyValue('--p')||1}
    return out})
   check('pills fold in fights, Qi glows when ready',s.folded&&s.ready,JSON.stringify(s))
   check('damage trail lags then follows',s.p<.6&&s.ghost>.9&&s.ghostLater<.6,JSON.stringify(s))
   check('low health pulses',s.low,JSON.stringify(s))
   if(SHOTS)await fight.screenshot({path:`${SHOTS}/${size}-low.png`})
  }catch(e){check('fight ran to the end',false,e.message.split('\n')[0])}
  check('no script or file errors',!errors.length,errors.join(' | '))
  await ctx.close()
 }
 await browser.close();console.log(failed?failed+' failed':'All atlas and HUD checks passed');process.exit(failed?1:0)
})()
