// The gentle start (Hayden, 2026-12-31: "how can we ease new players in"). A new player only sees what can be used now;
// the rest is not on the screen at all (no padlocks) and comes one thing at a time, with one line on Home when it does.
// Only saves that began with this version (`db.eased`, set in freshSave) are eased. Older saves keep everything on screen.
// It only hides and shows. It never stops anybody walking, fighting or opening the Rucksack, and nothing here pays anything.
window.EasyStart=(()=>{
 // GENTLE START TUNING. A "kept day" is a day with at least one vow kept.
 const ROAD_DAYS=3        // kept days that open the Spirit Road for somebody who doesn't play the fights (a tight headband opens it too)
 const FRIEND_DAYS=7      // kept days that open the companions without a first encounter on that road
 const GYM_DAYS=4         // kept days that open My gym without anything about moving
 const WIDGET_DAYS=3      // kept days before the Home Screen widget is mentioned (iPhone app only)
 const AWAY=3,DAY=[8,20],QUIET=21   // Focus: hours away between these hours of the same day; no Focus line from QUIET to DAY[0]
 const REOPENS=2          // Focus on day one: opened this often after every vow is ticked
 const SHOWN=8            // seconds a line must have been on screen; then it counts as told
 // WORDS. NEW = the line, and where a tap leads. One a visit, in this order (the Grace Scroll and the backup box go before all of them).
 const toFocus=()=>document.getElementById('mountainFocus')?.scrollIntoView({block:'center',behavior:'smooth'})
 const FOCUS={away:'Gone for hours? You must have been locked in. Focus helps you do it again: 25 quiet minutes, +15% XP & Qi',
  done:'All done for today. Got something else to get through? Focus helps you lock in: 25 quiet minutes, +15% XP & Qi',
  next:'New: Focus. 25 quiet minutes, +15% XP & Qi'}
 const NEW={
  road:['Half of your soul woke on the Spirit Road. Walk with him',()=>tap('journey')],
  gear:['New gear is ready. See it in your Satchel',()=>tap('satchel')],
  real:['Your real life changes Wukong: your vows, sleep, steps, workouts, even your weather',()=>{}],
  focus:[()=>FOCUS[why]||FOCUS.next,toFocus],
  evolve:['Every vow makes him grow. Keep going and he evolves',()=>{}],
  companions:['New: companions, on the Spirit Road',()=>tap('journey')],
  widget:['Put Wukong on your Home Screen',()=>widgetHelp()],
  gym:['New: My gym. Save it in Settings and Home changes while you train',()=>{$('wvCog')?.click();document.getElementById('gymCard')?.scrollIntoView({block:'center'})}]
 }
 const CAMPS=['beat the first camp','beat the second camp','beat the third camp','beat Havoc at Red Ridge']
 const RAFT='build the raft'
 const QUESTS={2:'cross the bridge',3:'find the cave behind the falls',4:'beat the scouts in the trees',5:'find a teacher over the sea',6:'solve the three taps',7:'learn the secret lesson',8:'follow the road north',9:'rescue the troop'}
 const $=id=>document.getElementById(id),tap=t=>document.querySelector('#v2Nav [data-tab="'+t+'"]')?.click()
 const quiet=navigator.webdriver&&!/[?&]eased\b/.test(location.search)   // tests see everything, as before
 const eased=()=>db.eased===true&&!freeMode&&!quiet
 const stored=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
 const camps=()=>db.fighter?Fighter.index(db.fighter):0
 const redRidge=()=>db.wins>0||camps()>3||!!db.checkpoint&&!db.checkpoint.fighter||!!db.palace||!!db.under
 const keptDays=()=>Object.values(db.days).filter(d=>d.done.length).length
 const app=location.protocol==='capacitor:'||/[?&]app\b/.test(location.search)
 const noted=k=>db.tips.includes(k),note=k=>{if(!noted(k)){db.tips=db.tips.concat(k);persist()}}   // remembered for good, in the save
 const allDone=()=>{const due=dueVows();return due.length>0&&due.every(r=>day.done.includes(r.title))}
 const hour=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60}
 const WHEN={
  real:()=>noted('seen-real'),focus:()=>is.focus&&hour()>=DAY[0]&&hour()<QUIET,
  evolve:()=>formStage===0&&Object.values(db.days).some(fullDay),
  widget:()=>app&&keptDays()>=WIDGET_DAYS,gym:()=>is.gym&&!!$('gymCard')
 }
 const tellable=()=>Object.keys(NEW).filter(k=>!noted('new-'+k)&&(WHEN[k]?WHEN[k]():is[k]))

 // Something other than a vow has changed him: rain, night, a workout, steps, sleep. Asked while Home is on the screen.
 function realLife(moved){
  if(noted('seen-real')||!keptDays())return
  const b=document.body.dataset
  if(moved||b.light==='night'||b.weather&&b.weather!=='Clear')note('seen-real')
 }
 addEventListener('vow:dailyPower',e=>{if(!eased())return;const d=e.detail||{};if(d.exercise>0)note('moved');if(d.exercise>0||d.sleep!=null)realLife(true)})
 addEventListener('vow:trailSteps',e=>{if(!eased()||!(e.detail>0))return;if(!app)note('moved');realLife(true)})   // on the iPhone steps come in by themselves
 const moves=()=>noted('moved')||Object.values(db.days).some(d=>d.done.some(ExerciseWords.test))

 // Focus: which of its three moments came first. The last time he was here is kept on this device.
 const LEFT='wukong.left.1'
 let why=['away','done','next'].find(k=>noted('focus-'+k))||''
 const left=()=>{try{localStorage.setItem(LEFT,JSON.stringify({...stored(LEFT),at:Date.now()}))}catch{}}
 function back(){   // the app was opened, or came back to the front
  if(!eased())return
  const l=stored(LEFT),now=new Date(),at=new Date(l.at||0),same=at.toDateString()===now.toDateString(),h=at.getHours()+at.getMinutes()/60
  const again=allDone()?(l.day===key()?l.again||0:0)+1:0
  try{localStorage.setItem(LEFT,JSON.stringify({at:Date.now(),day:key(),again}))}catch{}
  if(why||hour()<DAY[0]||hour()>=QUIET)return
  const first=!Object.keys(db.days).some(k=>k<key())
  if(l.at&&same&&Math.min(hour(),DAY[1])-Math.max(h,DAY[0])>=AWAY)why='away'
  else if(first&&again>=REOPENS)why='done'
  else if(!first)why='next'
  if(why)note('focus-'+why)
 }
 const widgetHelp=()=>vowSheet('<h3>Wukong on your Home Screen</h3><p class=graceText>1. Hold an empty spot on your Home Screen.<br>2. Tap <b>Edit</b>, then <b>Add Widget</b>.<br>3. Search for <b>Wukong</b> and pick a size.</p><button type=button class="gold" data-g="close">Got it</button>',b=>{b.onclick=e=>{if(e.target.dataset?.g)closeVowSheet()}})

 // What is on screen. Anything he already used stays, whatever way he got to it.
 let is={gear:true,lore:true,focus:true,road:true,companions:true,gym:true}
 function work(){
  if(!eased())return {gear:true,lore:true,focus:true,road:true,companions:true,gym:true}
  const ridge=redRidge(),days=keptDays(),focus=stored('vow.focus.v1'),r=stored('vow.pilgrimage.1').road||{},earned=(stored('wv.ui.companions.v1').focusSessions||0)>=10
  const met=(r.cleared||0)+(Array.isArray(r.counts)?r.counts.reduce((a,b)=>a+(b||0),0):0)>0
  // His soul walked off at the first camp (story-scenes.js), or the band is tight after a missed day. Once open it stays open.
  const road=noted('road')||(db.scenes||[]).includes('clamp')||camps()>0||ridge||days>=ROAD_DAYS||met||earned||tight()>0
  if(road)note('road')
  return {
   gear:LoadoutSheet.canUpgrade()||Object.values(db.loadout).some(t=>t>0),                            // there is something to put on
   lore:camps()>0||ridge||!!db.ravine?.lore,
   focus:!!why||Object.keys(focus).length>0,
   road,companions:road&&(met||earned||days>=FRIEND_DAYS),
   gym:!!localStorage.getItem('wukong.gym.1')||/[?&]gym\b/.test(location.search)||days>=GYM_DAYS||moves()
  }
 }
 // Vows still to keep before a tight band lets go, 0 when it is loose.
 function tight(){const h=WukongHabitProgression.getDailyAura(db.days,key);return h.target?Math.max(1,h.target-h.done):0}

 // ONE NEXT STEP, under the headband. It takes the place of "2 vows left today", so there is only ever one line.
 function questLine(){
  const cp=db.checkpoint
  if(db.wins>0||db.palace||db.under)return 'go on with the story'
  if(cp&&!cp.fighter)return QUESTS[cp.wave]||'go on with the story'
  if(!db.fighter&&!cp&&!db.ravine?.done)return 'cross the Misty Ravine'
  return CAMPS[camps()]||RAFT
 }
 const vowOpen=()=>!day.done.length&&!day.grace&&dueVows().length>0
 // One message a visit. A visit ends when he leaves the app or goes off to play.
 let news='',since=0,spent=false
 function step(){
  if(news&&noted('new-'+news))news=''
  if(!news&&!spent&&$('notice').hidden)news=tellable()[0]||''
  if(news){const t=NEW[news][0],k=news;return {text:typeof t==='function'?t():t,more:k==='real'&&!localStorage.getItem('wukong_home_ui_v2_weather')&&!!$('v2ClimateBtn'),go:()=>{told(k);NEW[k][1]();paint()}}}
  const quest=questLine(),n=tight()
  if(n)return {text:'Next: keep '+many(n,'vow','vows')+' to loosen the headband',go:toVows}
  return vowOpen()?{text:'Next: keep 1 vow, then '+quest,go:toVows}
   :{text:'Next: '+quest,go:()=>tap('game')}
 }
 const toVows=()=>$('habits').scrollIntoView({block:'center',behavior:'smooth'})
 function told(k){note('new-'+k);news='';spent=true}

 // THE RUCKSACK's one line while he owns no better gear: what comes first and what it takes.
 function bagLine(){
  if(!eased()||is.gear)return ''
  const n=habitsDone(),first=Object.values(WukongHabitProgression.LOADOUT).map(t=>t[1]).sort((a,b)=>a[1]-b[1])[0]
  return first&&first[1]>n?'Keep '+many(first[1]-n,'more vow','more vows')+' to earn your first gear: '+first[0]+'.':''
 }

 const style=document.createElement('style')
 style.textContent=`
body.easy-noroad #v2Nav [data-tab=journey],body.easy-noroad #easyShelf,body.easy-noroad #today :is(#mountainFocus,#easyShelf)~details,
body.easy-noroad #roadNoticeSettings,body.easy-noroad #v2Settings details:has(#roadNoticeSettings),
body.easy-nocompanions #pilgrim #wvRoadTabs [data-tab=quests],body.easy-nogear .v2-kit-gear,body.easy-nogear #v2KitSlots .empty,body.easy-nolore .v2-kit-lore,
body.easy-nogym #gymCard,body.easy-graced #notice,body.easy-line #v2ReminderPill,#easyShelf{display:none!important}
#easyNext{margin-inline:auto;width:fit-content;max-width:calc(100vw - 48px);min-height:32px;padding:6px 14px;position:relative;text-align:center}
#easyNext:hover{color:#342214;border-color:rgba(136,94,52,.38)}:is([data-light=night],[data-light=dusk]) #easyNext:hover{color:#fff4d5}#easyMore:hover{color:#fff2ce}
#easyNext::before{content:"";position:absolute;inset:-6px 0}
#easyNext::after{content:"\\203a";font:600 16px/.8 system-ui,sans-serif;opacity:.7}
#easyNext[hidden],#easyMore[hidden]{display:none}
#easyMore{display:block;pointer-events:auto;margin:8px auto 0;min-height:44px;padding:8px 18px;border:0;border-radius:22px;background:#244b39;color:#fff2ce;font:600 16px 'Loadout Sans',system-ui,sans-serif}
#easyBag{margin:10px 2px 0;font:500 16px/1.3 'Loadout Sans',system-ui,sans-serif;color:#492d1e}
#easyBag[hidden]{display:none}`
 document.head.append(style)

 // Focus sets its own display with !important, here and in the iPhone app, so it waits in a hidden box instead.
 const shelf=document.createElement('div');shelf.id='easyShelf'
 function placeFocus(){
  const b=$('mountainFocus');if(!b)return
  if(!is.focus&&b.parentNode!==shelf){b.before(shelf);shelf.append(b);const h=$('v2FocusHint');if(h)shelf.append(h)}
  else if(is.focus&&b.parentNode===shelf){shelf.before(...shelf.childNodes);shelf.remove()}
  const h=$('v2FocusHint')
  if(h&&!is.companions){const t='Finish 25 minutes for +15% XP & Qi until midnight';if(h.textContent!==t)h.textContent=t}
 }
 let line=null,more=null,bag=null
 function paint(){
  is=work()
  const c=document.body.classList,on=eased()
  for(const k in is)c.toggle('easy-no'+k,!is[k])
  c.toggle('easy-line',on)
  placeFocus()
  if(!line&&on&&$('v2ReminderPill')){
   line=document.createElement('button');line.type='button';line.id='easyNext';line.className='v2-reminder-pill'
   line.onclick=()=>line.go?.();$('v2ReminderPill').after(line)
   more=document.createElement('button');more.type='button';more.id='easyMore';more.textContent='Give him my weather'
   more.onclick=()=>{told('real');paint();$('v2ClimateBtn').click()};line.after(more)
  }
  if(line){
   line.hidden=!on;if(!on)more.hidden=true
   if(on){const s=step();line.go=s.go;more.hidden=!s.more;if(line.textContent!==s.text)line.textContent=s.text}
  }
  if(!bag&&on&&$('v2KitSlots')){bag=document.createElement('p');bag.id='easyBag';$('v2KitSlots').before(bag)}
  if(bag){const t=bagLine();bag.hidden=!t;if(bag.textContent!==t)bag.textContent=t}
 }
 // A line that has been on screen long enough counts as told; it stays until he leaves Home.
 const clear=()=>!document.hidden&&!$('today').hidden&&$('v2Journey').hidden&&$('v2Settings').hidden&&!document.body.classList.contains('playing')&&!document.querySelector('dialog[open],#wukongGuide,#wukongSplash,#vowSheet')
 const onHome=()=>clear()&&!!line?.getClientRects().length
 let was=false,graced=false
 function tock(){
  const now=onHome()
  // The Grace Scroll goes before everything, for older saves too. It is that visit's one message.
  if(!quiet&&!freeMode&&!graced&&clear()){graced=true;if(graceBack()||window.VowTrees?.hello()){spent=true;news='';document.body.classList.toggle('easy-graced',!storageProblem);paint();return}}
  if(now&&eased())realLife()
  if(now&&!$('notice').hidden)spent=true
  if(now&&news)since++
  if(!now&&was&&news&&since>=SHOWN)told(news)
  if(!now)since=0
  if(document.hidden||document.body.classList.contains('playing')){if(!news)spent=false}
  if(now&&!was||document.hidden===false&&eased())paint()
  was=now
 }
 setInterval(tock,1000)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(news&&since>=SHOWN)told(news);spent=graced=false;document.body.classList.remove('easy-graced');left()}else{back();paint()}})
 addEventListener('pagehide',left);setInterval(()=>{if(!document.hidden)left()},30000)
 const later=()=>queueMicrotask(paint)
 const oldDraw=draw;draw=function(){const v=oldDraw.apply(this,arguments);later();return v}
 new MutationObserver(()=>{if($('mountainFocus')&&!is.focus&&$('mountainFocus').parentNode!==shelf)placeFocus()}).observe($('today'),{childList:true,subtree:true})
 for(const e of ['wukong:focus-completed','wukong:focus-broken','vow:trailWin','wv:roadAward','hashchange'])addEventListener(e,later)
 back();paint()
 return {paint,bagLine,get on(){return eased()},get open(){return {...is}},get line(){return step().text}}
})()
