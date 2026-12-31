// The gentle start (easy-start.js): what a new player sees on day 1, day 2 and after Red Ridge, players who do things in
// another order, and older saves that keep everything. Server on port 8000. SHOTS=folder saves pictures.
const {chromium}=require('playwright'),assert=require('assert'),SHOTS=process.env.SHOTS
const D=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toLocaleDateString('en-CA')}
const T=['Exercise','Read 10 pages','Meditate'],dy=(...t)=>({paid:t.length,copper:0,full:t.length===3?3:0,bonus:t.length===3?25:0,done:t,log:[0,0,0,0,0],goals:[8,2200,140,250,70]})
const parts=['Hemp Rope & Bindings','Waterproof Pitch & Resin','Heavy Lashed Timber Logs',"Chieftain's Iron Cleats"]
const camps=n=>({fighter:{cleared:[0,1,2,3].map(i=>i<n),materials:parts.slice(0,n)},checkpoint:{world:4,level:0,fighter:true,wave:[0,3,5,7,9][n],px:0,py:0,hp:90,collected:[99],subzone:null}})
const base={version:2,eased:true,tasks:T,goals:[8,2200,140,250,70],wins:0,satchel:{copper:0},tips:[],ravine:{step:0,done:true},days:{}}
const days=(n,from=1)=>Object.fromEntries(Array.from({length:n},(_,i)=>[D(i+from),dy('Exercise')]))
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
 async function visit(name,save,store={},query='?nosplash&eased',at=11){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:SHOTS?2:1,serviceWorkers:'block'}),p=await c.newPage()
  if(at!==null){const d=new Date();d.setHours(at,0,0,0);await p.clock.install({time:d})}   // the hour of the day matters: at night his real life already changes him
  p.on('pageerror',e=>errors.push(name+': '+e.message))
  await p.addInitScript(o=>{if(sessionStorage.s)return;sessionStorage.s=1;for(const [k,v] of Object.entries(o))localStorage[k]=typeof v==='string'?v:JSON.stringify(v)},
   {...(save?{wukong1:save}:{}),wukong25_onboarding_v1:'done','wukong.nav.tips.1':{profile:true},wukong_intro_home_done:'true',wukong_intro_game_done:'true',wukong_intro_pilgrimage_done:'true',...store})
  await p.goto('http://localhost:8000/'+query);await p.waitForFunction(()=>window.EasyStart&&document.getElementById('mountainFocus'));await p.waitForTimeout(700)
  p.see=()=>p.evaluate(()=>{const on=s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0}
   return {focus:on('#mountainFocus'),hint:on('#v2FocusHint'),activity:[...document.querySelectorAll('#today details')].some(d=>/Daily activity/.test(d.textContent)&&d.getClientRects().length>0),road:on('#v2Nav [data-tab=journey]'),bag:on('#v2Nav [data-tab=satchel]'),pill:on('#v2ReminderPill'),line:on('#easyNext')?document.querySelector('#easyNext').textContent:''}})
  p.tab=async t=>{await p.evaluate(t=>document.querySelector('#v2Nav [data-tab='+t+']').click(),t);await p.waitForTimeout(500)}
  p.shot=async n=>SHOTS&&p.screenshot({path:SHOTS+'/'+name+'-'+n+'.png'})
  p.on2=s=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0},s)
  return p
 }
 const tests={
  async 'day 1'(){
   const p=await visit('day1',null)                                             // no save at all
   assert.deepEqual(await p.see(),{focus:false,hint:false,activity:false,road:false,bag:true,pill:false,line:'Next: keep 1 vow, then cross the Misty Ravine'})
   await p.shot('home');await p.tab('satchel');await p.shot('satchel')
   assert(!await p.on2('.v2-kit-gear'));assert(await p.on2('#v2BagBtn'));assert.match(await p.textContent('#easyBag'),/^Keep 2 more vows to earn your first gear: Wrapped sandals\.$/)
   await p.evaluate(()=>document.querySelector('#v2BagBtn').click());await p.waitForTimeout(400);await p.shot('rucksack')
   const bag=()=>p.evaluate(()=>({open:document.querySelector('#satchel').open,calm:document.querySelector('#satchelHost').shadowRoot.querySelector('.calm')?.textContent,use:document.querySelector('#satchelHost').shadowRoot.querySelector('#use').hidden}))
   const r=await bag();assert(r.open&&r.use&&/Keep 2 more vows/.test(r.calm),JSON.stringify(r))
   // Something picked up before any vow or camp shows straight away.
   await p.evaluate(()=>{satchel.close();db.satchel.berries=1;persist();draw();satchel.open()});await p.waitForTimeout(200)
   assert(await p.evaluate(()=>/Jujube/.test(document.querySelector('#satchelHost').shadowRoot.querySelector('#grid').textContent)),'a berry shows at once')
   assert(await p.on2('#v2KitSlots [data-item=berries]'));assert(!await p.on2('#v2KitSlots [data-item=ginseng]'))
   await p.evaluate(()=>{satchel.close()});await p.tab('home')
   await p.evaluate(()=>checkHabit(0));await p.waitForTimeout(200);assert.equal((await p.see()).line,'Next: cross the Misty Ravine')
   await p.evaluate(()=>checkHabit(1));await p.waitForTimeout(200);assert.match((await p.see()).line,/^New gear is ready/)
   await p.click('#easyNext');await p.waitForTimeout(400);assert(await p.on2('.v2-kit-gear'),'the line leads to the gear')
   await p.tab('home');assert.equal((await p.see()).line,'Next: cross the Misty Ravine','told once')
   await p.tab('game');assert(await p.on2('.homeGo button'),'Play is never blocked');await p.reload();await p.waitForTimeout(1200)
   assert.equal(await p.evaluate(()=>EasyStart.on),true,'stays a gentle start after a reload')
  },
  async 'day 2'(){
   const p=await visit('day2',{...base,...camps(1),days:days(1),tips:['new-gear','new-road'],scenes:['clamp','soul']},{},'?nosplash&eased')
   const s=await p.see();assert(s.focus&&s.road&&s.activity,JSON.stringify(s));assert.match(s.line,/^New: Focus/);await p.shot('home')
   await p.click('#easyNext');await p.waitForTimeout(900);await p.shot('focus');assert.equal((await p.see()).line,'Next: keep 1 vow, then beat the second camp')
   assert(!/Rabbit/.test(await p.textContent('#v2FocusHint')),'no companion is promised yet')
  },
  async 'the band is tight'(){
   const p=await visit('missed',{...base,...camps(0),days:{[D(2)]:dy('Exercise')},tips:['new-gear','new-focus','focus-next','new-gym']}),s=await p.see()
   assert(s.road,'a tight band opens the road');assert.match(s.line,/^Half of your soul/);await p.shot('road')
   await p.click('#easyNext');await p.waitForTimeout(500);await p.tab('home');assert.equal((await p.see()).line,'Next: keep 2 vows to loosen the headband');await p.shot('home')
   await p.evaluate(()=>{checkHabit(1);checkHabit(2)});await p.waitForTimeout(300);const t=await p.see();assert(t.road,'and it stays open');assert(!/loosen/.test(t.line),t.line)
  },
  async 'Focus: a morning away'(){
   const now=new Date();now.setHours(13,0,0,0);const left=+now-3.5*36e5
   let p=await visit('away',{...base,days:{[D(0)]:dy('Read 10 pages')},tips:['new-gear']},{'wukong.left.1':{at:left}},undefined,13),s=await p.see();assert(s.focus);assert.match(s.line,/^Gone for hours/);await p.shot('home')
   p=await visit('short',{...base,days:{[D(0)]:dy('Read 10 pages')},tips:['new-gear']},{'wukong.left.1':{at:+now-2*36e5}},undefined,13);assert(!(await p.see()).focus,'two hours is not long')
   p=await visit('late',{...base,days:{[D(0)]:dy('Read 10 pages')},tips:['new-gear','new-real']},{'wukong.left.1':{at:left}},undefined,2);s=await p.see();assert(!s.focus&&!/Focus|hours/.test(s.line),'never at 2 am: '+s.line)
   p=await visit('evening',{...base,days:days(1),tips:['new-gear','new-real','focus-next','new-evolve']},{},undefined,22);assert(!/Focus/.test((await p.see()).line),'no Focus line after 9 pm')
  },
  async 'Focus: all done on day one'(){
   const p=await visit('done',{...base,days:{[D(0)]:dy(...T)},tips:['new-gear','new-evolve','new-gym']});assert(!(await p.see()).focus,'the first look back is not enough')
   await p.reload();await p.waitForTimeout(1000);assert.match((await p.see()).line,/^All done for today/)
  },
  async 'one message a visit'(){
   const p=await visit('queue',{...base,scenes:['clamp','soul'],days:{[D(0)]:dy(...T)}},{},undefined,21.5)
   assert.match((await p.see()).line,/^Half of your soul/);await p.click('#easyNext');await p.waitForTimeout(400);await p.tab('home');assert.match((await p.see()).line,/^Next:/,'the rest wait')
   const next=async()=>{await p.reload();await p.waitForTimeout(1500);const l=(await p.see()).line;await p.click('#easyNext');await p.waitForTimeout(300);return l}
   assert.match(await next(),/^New gear/)
   await p.reload();await p.waitForTimeout(1500);assert.match((await p.see()).line,/^Your real life changes Wukong/);assert(await p.on2('#easyMore'));await p.shot('real-life')
   await p.click('#easyMore');await p.waitForTimeout(500);assert(await p.on2('#v2WeatherLoc'),'the button opens the weather place')
   assert.match(await next(),/^Every vow makes him grow/);assert.match(await next(),/^Next:/)
  },
  async 'only keeps habits'(){
   let p=await visit('habits2',{...base,days:days(2)});assert(!(await p.see()).road)
   p=await visit('habits3',{...base,days:days(3)},{wukong_intro_pilgrimage_done:''});assert((await p.see()).road);await p.tab('journey');await p.waitForTimeout(700);assert.match(await p.textContent('#firstSteps'),/half of his soul tore loose/);await p.shot('road')
   p=await visit('habits7',{...base,days:days(7)});await p.tab('journey');await p.evaluate(()=>document.querySelector('#wvRoadMap .journal').click());assert(await p.on2('#wvRoadTabs [data-tab=quests]'))
  },
  async 'used in another order'(){
   let p=await visit('focused',base,{'vow.focus.v1':{minutes:25,end:Date.now()+6e5,verified:true}});assert((await p.see()).focus,'a running session is never hidden')
   p=await visit('rabbit',base,{'wv.ui.companions.v1':{focusSessions:10,jadeSkin:'classic'}});assert((await p.see()).road);await p.tab('journey');await p.evaluate(()=>document.querySelector('#wvRoadMap .journal').click());assert(await p.on2('#wvRoadTabs [data-tab=quests]'),'an earned companion can be reached')
  },
  async 'my gym'(){
   const open=p=>p.evaluate(()=>EasyStart.open.gym),read=n=>Object.fromEntries(Object.entries(days(n)).map(([k,d])=>[k,{...d,done:['Read 10 pages']}]))
   let p=await visit('gym3',{...base,days:read(3)});assert(!await open(p));await p.evaluate(()=>dispatchEvent(new CustomEvent('vow:trailSteps',{detail:4000})));await p.evaluate(()=>EasyStart.paint());assert(await open(p),'steps typed in')
   p=await visit('gym4',{...base,days:read(4)});assert(await open(p),'four kept days')
   p=await visit('gymvow',{...base,tasks:['Morning walk','Read 10 pages'],days:{}});assert(!await open(p));await p.evaluate(()=>checkHabit(0));await p.waitForTimeout(200);assert(await open(p),'an exercise vow')
   p=await visit('gym',base,{'wukong.gym.1':{lat:1.2345,lon:1.2345}});await p.evaluate(()=>document.querySelector('#wvCog').click());await p.waitForTimeout(500);assert(await p.on2('#gymCard'),'a saved gym stays')
  },
  async 'grace scroll'(){
   const gap=n=>({...base,...camps(1),grace:{scrolls:0,earned:[]},days:Object.fromEntries([0,1,2,3].map(i=>[D(n+1+i),dy('Exercise')])),tips:['new-road']})
   let p=await visit('grace2',gap(2),{'wukong.left.1':{at:1}});await p.clock.runFor(1500);await p.waitForTimeout(600);assert.match(await p.textContent('#vowSheet'),/Elder Gibbon.*missed 2 days/);await p.shot('scroll')
   await p.click('#vowSheet [data-g=use]');await p.waitForTimeout(500);const r=await p.evaluate(()=>[activeStreak(),WukongHabitProgression.getDailyAura(db.days,key).missed||0,db.grace.scrolls,db.grace.gift,EasyStart.line]);assert.deepEqual(r.slice(0,4),[4,0,0,true]);assert.match(r[4],/^Next:/,'its one message')
   p=await visit('grace3',{...gap(3),scenes:[],...{fighter:undefined,checkpoint:undefined}});await p.clock.runFor(1500);await p.waitForTimeout(600);assert.match(await p.textContent('#vowSheet'),/The troop kept this/);await p.click('#vowSheet [data-g=close]');assert.equal(await p.evaluate(()=>db.grace.scrolls),1,'no keeps the scroll')
   await p.reload();await p.waitForTimeout(700);await p.clock.runFor(1500);assert(!await p.evaluate(()=>!!document.querySelector('#vowSheet.open')),'asked once for a gap');assert.equal(await p.evaluate(()=>db.grace.scrolls),1,'and it is saved')
   for(const [n,g] of [[1],[4],[2,{scrolls:0,earned:[],gift:true}]]){p=await visit('grace-no'+n,{...gap(n),...(g?{grace:g}:{})});await p.clock.runFor(1500);assert(!await p.evaluate(()=>!!document.querySelector('#vowSheet.open')),n+' days')}
  },
  async 'older saves'(){
   const {eased,...old}=base
   for(const [n,s] of Object.entries({empty:old,lingtai:{...old,checkpoint:{world:4,level:0,wave:6,subzone:null,collected:[99]},days:days(5)}})){
    const p=await visit('old-'+n,s),v=await p.see();assert(v.focus&&v.road&&v.activity&&v.pill&&!v.line,n+JSON.stringify(v));assert(!/easy-/.test(await p.evaluate(()=>document.body.className)))
    assert.match(await p.textContent('#v2FocusHint'),/Rabbit/);await p.tab('satchel');assert(await p.on2('.v2-kit-gear'))
   }
   const p=await visit('practice',base,{wukongUnlimited:'on'}),v=await p.see();assert(v.focus&&v.road&&!v.line,'practice shows everything')
  }
 }
 const only=process.env.ONLY
 await Promise.all([0,1,2].map(async n=>{const list=Object.entries(tests).filter(([k])=>!only||k.includes(only));for(let i=n;i<list.length;i+=3){await list[i][1]();console.log('PASS '+list[i][0])}}))
 assert.deepEqual(errors,[]);await b.close();console.log('gentle start: all good')
})().catch(e=>{console.error(e);process.exit(1)})
