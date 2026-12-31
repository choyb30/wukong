// The gentle start (Hayden, 2026-12-31: "how can we ease new players in"). A new player only sees what can be used now;
// the rest is not on the screen at all (no padlocks) and comes one thing at a time, with one line on Home when it does.
// Only saves that began with this version (`db.eased`, set in freshSave) are eased. Older saves keep everything on screen.
// It only hides and shows. It never stops anybody walking, fighting or opening the Rucksack, and nothing here pays anything.
window.EasyStart=(()=>{
 // GENTLE START TUNING. Red Ridge = the fourth camp. A "kept day" is a day with at least one vow kept.
 const ROAD_DAYS=7        // kept days that open the Spirit Road for somebody who doesn't play the fights
 const GYM_DAYS=8         // kept days before My gym comes up in Settings (after the companions, so they never come together)
 const SHOWN=8            // seconds a "New" line must have been on screen; at the next visit the normal line is back
 // WORDS. NEW = the line on the day something opens, and where a tap leads. In the order they are told.
 const NEW={
  gear:['New gear is ready. See it in your Satchel',()=>tap('satchel')],
  focus:['New: Focus. 25 quiet minutes, +15% XP & Qi',()=>document.getElementById('mountainFocus')?.scrollIntoView({block:'center',behavior:'smooth'})],
  road:['New: the Spirit Road. Your steps lead to duels',()=>tap('journey')],
  companions:['New: companions, on the Spirit Road',()=>tap('journey')],
  gym:['New: save your gym in Settings',()=>{$('wvCog')?.click();document.getElementById('gymCard')?.scrollIntoView({block:'center'})}]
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
 const tellable=()=>Object.keys(NEW).filter(k=>is[k]&&!db.tips.includes('new-'+k)&&(k!=='gym'||$('gymCard')))

 // What is on screen. Anything he already used stays, whatever way he got to it.
 let is={gear:true,lore:true,focus:true,road:true,companions:true,gym:true}
 function work(){
  if(!eased())return {gear:true,lore:true,focus:true,road:true,companions:true,gym:true}
  const ridge=redRidge(),days=keptDays(),focus=stored('vow.focus.v1'),r=stored('vow.pilgrimage.1').road||{},earned=(stored('wv.ui.companions.v1').focusSessions||0)>=10
  const met=(r.cleared||0)+(Array.isArray(r.counts)?r.counts.reduce((a,b)=>a+(b||0),0):0)>0
  const road=ridge||days>=ROAD_DAYS||met||earned
  const companions=road&&(met||earned||days>=ROAD_DAYS)
  return {
   gear:LoadoutSheet.canUpgrade()||Object.values(db.loadout).some(t=>t>0),                            // there is something to put on
   lore:camps()>0||ridge||!!db.ravine?.lore,
   focus:ridge||Object.keys(focus).length>0||Object.keys(db.days).some(k=>k<key()),                    // from the second day
   road,companions,
   gym:!!localStorage.getItem('wukong.gym.1')||/[?&]gym\b/.test(location.search)||companions&&days>=GYM_DAYS
  }
 }

 // ONE NEXT STEP, under the headband. It takes the place of "2 vows left today", so there is only ever one line.
 function questLine(){
  const cp=db.checkpoint
  if(db.wins>0||db.palace||db.under)return 'go on with the story'
  if(cp&&!cp.fighter)return QUESTS[cp.wave]||'go on with the story'
  if(!db.fighter&&!cp&&!db.ravine?.done)return 'cross the Misty Ravine'
  return CAMPS[camps()]||RAFT
 }
 const vowOpen=()=>!day.done.length&&!day.grace&&dueVows().length>0
 let news='',since=0
 function step(){
  if(news&&!is[news])news=''
  if(!news)news=tellable()[0]||''
  if(news)return {text:NEW[news][0],go:()=>{const k=news;told(k);news='';NEW[k][1]();paint()}}
  const quest=questLine()
  return vowOpen()?{text:'Next: keep 1 vow, then '+quest,go:()=>$('habits').scrollIntoView({block:'center',behavior:'smooth'})}
   :{text:'Next: '+quest,go:()=>tap('game')}
 }
 function told(k){if(!db.tips.includes('new-'+k)){db.tips=db.tips.concat('new-'+k);persist()}}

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
body.easy-nocompanions #pilgrim #wvRoadMap .quests,body.easy-nogear .v2-kit-gear,body.easy-nogear #v2KitSlots .empty,body.easy-nolore .v2-kit-lore,
body.easy-nogym #gymCard,body.easy-line #v2ReminderPill,#easyShelf{display:none!important}
#easyNext{margin-inline:auto;width:fit-content;max-width:calc(100vw - 48px);min-height:32px;padding:6px 14px;position:relative;text-align:center}
#easyNext::before{content:"";position:absolute;inset:-6px 0}
#easyNext::after{content:"\\203a";font:600 16px/.8 system-ui,sans-serif;opacity:.7}
#easyNext[hidden]{display:none}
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
 let line=null,bag=null
 function paint(){
  is=work()
  const c=document.body.classList,on=eased()
  for(const k in is)c.toggle('easy-no'+k,!is[k])
  c.toggle('easy-line',on)
  placeFocus()
  if(!line&&on&&$('v2ReminderPill')){
   line=document.createElement('button');line.type='button';line.id='easyNext';line.className='v2-reminder-pill'
   line.onclick=()=>line.go?.();$('v2ReminderPill').after(line)
  }
  if(line){
   line.hidden=!on
   if(on){const s=step();line.go=s.go;if(line.textContent!==s.text)line.textContent=s.text}
  }
  if(!bag&&on&&$('v2KitSlots')){bag=document.createElement('p');bag.id='easyBag';$('v2KitSlots').before(bag)}
  if(bag){const t=bagLine();bag.hidden=!t;if(bag.textContent!==t)bag.textContent=t}
 }
 // A "New" line that has been on screen long enough counts as told; it stays until he leaves, then the next one may come.
 const onHome=()=>!document.hidden&&!$('today').hidden&&$('v2Journey').hidden&&$('v2Settings').hidden&&!document.body.classList.contains('playing')&&!!line?.getClientRects().length&&!document.querySelector('dialog[open],#wukongGuide,#wukongSplash')
 let was=false
 setInterval(()=>{
  const now=onHome()
  if(now&&news)since++
  if(!now&&was&&news&&since>=SHOWN){told(news);news=''}
  if(!now)since=0
  if(now&&!was||document.hidden===false&&eased())paint()
  was=now
 },1000)
 const later=()=>queueMicrotask(paint)
 const oldDraw=draw;draw=function(){const v=oldDraw.apply(this,arguments);later();return v}
 new MutationObserver(()=>{if($('mountainFocus')&&!is.focus&&$('mountainFocus').parentNode!==shelf)placeFocus()}).observe($('today'),{childList:true,subtree:true})
 for(const e of ['wukong:focus-completed','wukong:focus-broken','vow:trailWin','wv:roadAward','hashchange'])addEventListener(e,later)
 paint()
 return {paint,bagLine,get on(){return eased()},get open(){return {...is}},get line(){return step().text}}
})()
