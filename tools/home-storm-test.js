// The painted thunderstorm of the normal Home Screen: comes with that weather, strikes on the clock of the thunder, goes with it. Server on port 8000.
const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[],asked=[]
 const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/storm.*webp/.test(r.url()))asked.push(r.url())})
 await p.addInitScript(()=>localStorage.setItem('wukong_intro_home_done','true'));await p.goto('http://localhost:8000/?nosplash');await p.waitForTimeout(3000);await p.evaluate(()=>document.getElementById('firstSteps')?.close())
 const see=async(w,l='day')=>{await p.evaluate(([w,l])=>{for(const [id,v] of [['v2WeatherSample',w],['v2LightSel',l]]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event('change'))}},[w,l]);await p.waitForTimeout(1200)
  return p.evaluate(()=>{const e=document.getElementById('homeStorm'),t=document.getElementById('today');return {on:HomeStorm.on(),shown:!!e&&getComputedStyle(e).display!=='none',bolts:e?e.getAnimations({subtree:true}).map(a=>a.startTime):[],pic:getComputedStyle(t,'::before').backgroundImage.includes('mountain-storm'),same:!!e&&['transform','width','height','top'].every(k=>getComputedStyle(e)[k]===getComputedStyle(t,'::before')[k])}})}
 await see('Rain');assert(!asked.length,'the storm loads in other weather')
 const s=await see('Thunderstorm');assert(s.on&&s.shown&&s.pic&&s.same&&s.bolts.length===3&&s.bolts.filter(t=>t===0).length===2,'no painted storm '+JSON.stringify(s))
 assert((await see('Thunderstorm','night')).pic,'no storm at night')
 await p.evaluate(()=>{const t=document.getElementById('today');document.body.classList.add('playing')});await p.waitForTimeout(200);assert(!await p.evaluate(()=>document.getElementById('homeStorm').getAnimations({subtree:true}).length),'lightning goes on during the game')
 await p.evaluate(()=>{document.body.classList.remove('playing');document.body.dataset.v2Area='peach'});await p.waitForTimeout(200);assert(!await p.evaluate(()=>HomeStorm.on()),'the storm of the first mountain shows in another area')
 await p.evaluate(()=>{document.body.dataset.v2Area='foothills'})
 const off=await see('');assert(!off.on&&!off.shown&&!off.pic,'the storm stays '+JSON.stringify(off))
 assert.deepEqual(errors,[]);await b.close();console.log('home storm: all good')})().catch(e=>{console.error(e);process.exit(1)})
