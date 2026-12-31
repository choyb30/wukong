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
 async function visit(name,save,store={},query='?nosplash&eased'){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:SHOTS?2:1,serviceWorkers:'block'}),p=await c.newPage()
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
   const p=await visit('day2',{...base,...camps(1),days:days(1),tips:['new-gear']})
   const s=await p.see();assert(s.focus&&s.hint&&!s.road&&!s.activity,JSON.stringify(s));assert.match(s.line,/^New: Focus/);await p.shot('home')
   await p.click('#easyNext');await p.waitForTimeout(900);await p.shot('focus');assert.equal((await p.see()).line,'Next: keep 1 vow, then beat the second camp')
   assert(!/Rabbit/.test(await p.textContent('#v2FocusHint')),'no companion is promised yet')
  },
  async 'day 2 without a single vow'(){
   const p=await visit('novow',{...base,days:{[D(1)]:dy()}}),s=await p.see();assert(s.focus&&!s.road);assert.match(s.line,/^New: Focus/)
   await p.waitForTimeout(9500);await p.tab('satchel');await p.waitForTimeout(1300);await p.tab('home');await p.waitForTimeout(1300)
   assert.equal((await p.see()).line,'Next: keep 1 vow, then beat the first camp','a line nobody taps makes room for the next step')
  },
  async 'after Red Ridge'(){
   const p=await visit('ridge',{...base,...camps(4),days:{...days(2),[D(0)]:dy('Exercise')},lastBackup:Date.now(),tips:['new-gear','new-focus']})
   const s=await p.see();assert(s.focus&&s.road&&s.activity,JSON.stringify(s));assert.match(s.line,/^New: the Spirit Road/);await p.shot('home')
   await p.click('#easyNext');await p.waitForTimeout(900);await p.shot('road');assert(await p.on2('#wvRoadMap .enter'));assert(!await p.on2('#wvRoadMap .quests'),'companions wait for the first encounter')
   await p.evaluate(()=>{const s=JSON.parse(localStorage['vow.pilgrimage.1']);s.road.counts[2]=1;localStorage['vow.pilgrimage.1']=JSON.stringify(s)});await p.tab('home');await p.waitForTimeout(1300)
   assert.match((await p.see()).line,/^New: companions/);await p.click('#easyNext');await p.waitForTimeout(700);await p.shot('companions');assert(await p.on2('#wvRoadMap .quests'))
   await p.tab('home');await p.waitForTimeout(1200);assert.equal((await p.see()).line,'Next: build the raft')
  },
  async 'plays for hours on day one'(){const p=await visit('long',{...base,...camps(4)}),s=await p.see();assert(s.focus&&s.road,'Red Ridge opens Focus too')},
  async 'only keeps habits'(){
   let p=await visit('habits6',{...base,days:days(6)});assert(!(await p.see()).road)
   p=await visit('habits7',{...base,days:days(7)});assert((await p.see()).road);await p.tab('journey');assert(await p.on2('#wvRoadMap .quests'))
  },
  async 'used in another order'(){
   let p=await visit('focused',base,{'vow.focus.v1':{minutes:25,end:Date.now()+6e5,verified:true}});assert((await p.see()).focus,'a running session is never hidden')
   p=await visit('rabbit',base,{'wv.ui.companions.v1':{focusSessions:10,jadeSkin:'classic'}});assert((await p.see()).road);await p.tab('journey');assert(await p.on2('#wvRoadMap .quests'),'an earned companion can be reached')
   p=await visit('gym',base,{'wukong.gym.1':{lat:1.2345,lon:1.2345}});await p.evaluate(()=>document.querySelector('#wvCog').click());await p.waitForTimeout(500);assert(await p.on2('#gymCard'),'a saved gym stays')
  },
  async 'gym comes last'(){
   let p=await visit('gym7',{...base,...camps(4),days:days(7)});assert(!await p.evaluate(()=>EasyStart.open.gym));p=await visit('gym8',{...base,...camps(4),days:days(8)});assert(await p.evaluate(()=>EasyStart.open.gym))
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
