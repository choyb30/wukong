;(() => {
 const bridge=window.webkit?.messageHandlers?.vowCompanion
 if(!bridge || location.protocol!=='capacitor:' || location.hostname!=='localhost')return
 function setup(){
   const home=document.querySelector('#today #habits')
   if(!home||document.getElementById('mountainFocus'))return
   const btn=document.createElement('button')
   btn.id='mountainFocus'
   btn.type='button'
   btn.style.cssText="margin:12px auto 4px;padding:10px 18px;min-height:44px;border:0;background:#17372e;color:#ffe7ac;border-radius:24px;font:600 16px 'Loadout Sans',system-ui"
   home.after(btn)
   const hero=()=>['awakening','second','third','fourth','monkeyking'][typeof stage==='number'?stage:0]||'awakening'
   const send=(action,data={})=>bridge.postMessage({action,hero:hero(),...data})
   const focus=typeof VowFocus==='undefined'?null:VowFocus
   let end=focus?.settle().end||0,busy=false,open=null
   function tick(){
     const left=Math.ceil((end-Date.now())/1000)
     const minutes=focus?.settle().minutes||25
     btn.textContent=left>0?'End focus · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Focus · '+minutes+' min',[['display','flex'],['align-items','center'],['justify-content','center'],['width','fit-content'],['min-width','180px'],['padding','9px 22px'],['min-height','38px'],['height','auto'],['font-size','14px'],['border-radius','999px'],['margin-left','auto'],['margin-right','auto'],['align-self','center'],['flex','0 0 auto']].forEach(([k,v])=>btn.style.setProperty(k,v,'important')),(['fixed','absolute'].includes(getComputedStyle(btn).position)&&(btn.style.setProperty('left','0','important'),btn.style.setProperty('right','0','important'),btn.style.setProperty('transform','none','important')))
     if(end&&left<=0&&!document.hidden){
       end=0;open?.close();timer('status')
     }
   }
   async function timer(action,minutes=25){
     if(btn.disabled)return
     btn.disabled=true
     try{
       const result=await send(action,{minutes})
       if(action==='stop'){
         if(focus)focus.stop(result<0?-result*1000:Date.now())
         end=0
       }else if(result>0){
         end=result*1000
         if(focus&&focus.settle().end!==end)focus.start(action==='start'?minutes:25,end,action==='start')
       }else end=focus?.settle().end||0
     }catch(e){if(action!=='status')sheet('Focus unavailable',String(e.message||'Check Live Activities in iPhone Settings.'))}
     finally{btn.disabled=false;tick()}
   }
   function sheet(title,msg,mode){
     if(open)return
     const d=document.createElement('dialog');open=d
     d.id='focusScroll'
     d.innerHTML=`<style>
       #focusScroll{box-sizing:border-box;width:min(92vw,365px);max-height:88dvh;overflow:auto;padding:22px;background:linear-gradient(#f5e8caed,#dfbc80f5),url(art/home-ui/mountain_extended.jpg) center/cover;color:#352315;border:2px solid #876139;border-radius:9px;text-align:center;font:500 17px/1.3 'Loadout Sans',system-ui}
       #focusScroll h2{color:#372317;font:400 26px 'Wukong Wei',Georgia;margin:0 0 10px}
       #focusScroll p{color:#462711;margin:12px 0}
       #focusScroll button[type=button]{margin:0;background:#244735;color:#fff1d2;font:600 16px 'Loadout Sans',system-ui;min-height:44px;border:none;padding:5px 9px;border-radius:5px}
       #focusScroll button[data-min]{background:#f2d69e;color:#342113;border:1px solid #8f6237}
       #focusScroll button[aria-pressed=true],#focusScroll button.break{background:#902f21;color:#fff3d6}
       #focusScroll input[type=number]{color:#362012;background:#fff0ce;width:78px;font-size:17px;padding:6px;border:1px solid #855837}
       #focusScroll .choices{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
       #focusScroll footer{display:flex;justify-content:center;gap:7px}
     </style><h2></h2><div class="picker"></div><p></p><footer><button type="button"></button></footer>`
     d.querySelector('h2').textContent=title
     const note=d.querySelector('p'),back=d.querySelector('button')
     note.textContent=msg
     back.textContent=mode==='stop'?'Keep Focusing':mode?'Cancel':'Close'
     back.onclick=()=>d.close()
     d.onclose=()=>{d.remove();if(open===d)open=null}
     if(mode){
       const go=document.createElement('button')
       go.type='button';d.querySelector('footer').append(go)
       if(mode==='stop'){
         go.className='break';go.textContent='Break Vow'
         go.onclick=()=>{d.close();if(end>Date.now())timer('stop');else tick()}
       }else{
         const pick=d.querySelector('.picker')
         pick.innerHTML='<div class="choices"></div><label>Minutes (5–120) <input type="number" inputmode="numeric" required min="5" max="120" step="1"></label>'
         const input=pick.querySelector('input')
         input.value=focus.settle().minutes||25
         go.textContent='Start focus'
         for(const n of [5,10,15,25,45,60,90,120]){
           const option=document.createElement('button')
           option.type='button';option.dataset.min=n;option.textContent=n+'m'
           option.onclick=()=>{input.value=n;input.oninput()}
           pick.firstChild.append(option)
         }
         input.oninput=()=>{
           const n=input.valueAsNumber
           pick.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.min===n)))
           go.disabled=!input.validity.valid
           if(go.disabled){note.textContent='Choose 5 to 120 whole minutes.';return}
           note.textContent=(n>=25?'Finish to clear the band and gain 15% more XP and Qi until midnight.':'Short session · no bonus or cleansing.')+' Breaking early costs 20% of new XP and Qi.'
         }
         input.oninput()
         go.onclick=()=>{if(input.reportValidity()){d.close();timer('start',input.valueAsNumber)}}
       }
     }
     document.body.append(d);d.showModal()
   }
   btn.onclick=()=>{
     if(!focus){timer(end>Date.now()?'stop':'start');return}
     if(end>Date.now())sheet('Break your vow?','The Golden Band will tighten. Earn 20% less XP and Qi until you finish at least 25 minutes in one session or the day resets.','stop')
     else sheet('Mountain focus','','start')
   }
   const rows=()=>Array.from(home.querySelectorAll('[data-record]:not(.vowOff)')).flatMap(row=>{
     const input=row.querySelector('input[type=checkbox]')
     const title=row.querySelector('.vowName')?.firstChild?.textContent
     return input&&title?[{id:row.dataset.record,title,done:input.checked,input}]:[]
   })
   const ready=()=>!document.hidden&&!document.body.classList.contains('playing')&&typeof day!=='undefined'&&day===db.days[key()]
   // The next six days, so the widget can show them after midnight without the app being opened.
   function ahead(){
     try{
       const out=[]
       for(let i=1;i<=6;i++){
         const d=dateOf(key());d.setDate(d.getDate()+i)
         const k=keyOf(d)
         out.push({day:k,vows:liveVows().filter(r=>r.id&&(vowDue(r,k)||r.sched?.type==='week'&&weekLeft(r,k)>0)).map(r=>({id:String(r.id),title:r.title,done:false}))})
       }
       return out
     }catch(e){console.warn('Widget days ahead unavailable',e);return []}
   }
   async function sync(){
     if(busy||!ready())return
     busy=true
     try{
       const date=key(), vows=rows().map(({id,title,done})=>({id,title,done}))
       const ids=await send('share',{day:date,vows,next:ahead(),band:focus?.rate()<0?'Tightened Band':focus?.rate()>0?'Enlightened Mind':document.querySelector('#v2BandTitle')?.textContent||'',progress:document.querySelector('#v2QiLabel')?.textContent||''})
       if(!ready()||date!==key()||day.grace)return
       for(const id of ids){
         const row=rows().find(r=>r.id===id&&vows.some(v=>v.id===id&&v.title===r.title))
         if(row&&!row.done&&!row.input.disabled)row.input.click()
       }
     }catch(e){console.warn('Widget sync unavailable',e)}
     finally{busy=false}
   }
   let wait
   const schedule=()=>{clearTimeout(wait);wait=setTimeout(sync,250)}
   new MutationObserver(schedule).observe(home,{childList:true,subtree:true})
   home.addEventListener('change',schedule)
   document.addEventListener('visibilitychange',()=>{if(!document.hidden){timer('status');schedule()}})
   document.querySelector('#v2Nav [data-tab=home]')?.addEventListener('click',schedule)
   for(const event of ['wukong:focus-broken','wukong:focus-completed','wukong:focus-reset','vow:trailWin'])window.addEventListener(event,schedule)
   let snapshot=''
   setInterval(()=>{if(ready()){
     const next=hero()+'/'+focus?.rate()+'/'+key()
     if(next!==snapshot){snapshot=next;schedule()}
   }},3000)
   tick();timer('status');schedule()
   setInterval(()=>{if(end&&!document.hidden)tick()},1000)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true})
 else setup()
})()

/* Wukong phone UI v1 */
;(()=>{
 if(document.getElementById('wvPhoneFit'))return
 const sheet=document.createElement('style')
 sheet.id='wvPhoneFit'
 sheet.textContent=`
body dialog#focusScroll#focusScroll#focusScroll{padding-inline:clamp(9px,3vw,16px);overflow-x:hidden;max-height:90dvh}
#focusScroll#focusScroll#focusScroll .choices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0;min-width:0}
#focusScroll#focusScroll#focusScroll button[type=button]{box-sizing:border-box;width:100%;max-width:100%;min-width:0;height:auto;min-height:46px;margin:0;padding:7px 3px;border:0;border-image:none;border-radius:0;opacity:1;color:var(--mn-ink,#33200f);font:400 clamp(15px,4.25vw,18px)/1.1 var(--hs-title);background:var(--bamboo) center/100% 100% no-repeat;white-space:normal;overflow-wrap:anywhere}
#focusScroll#focusScroll#focusScroll button[aria-pressed=true],#focusScroll#focusScroll#focusScroll button.break{color:#fff2cc;background:linear-gradient(#912e1f,#802519);border-radius:6px;box-shadow:inset 0 0 0 2px #612215,inset 0 0 0 3px #e9c787;text-shadow:none}
#focusScroll#focusScroll#focusScroll footer{display:flex;gap:8px;margin:14px auto 0;width:100%;max-width:340px}
#focusScroll#focusScroll#focusScroll footer button{flex:1 1 0}
#focusScroll#focusScroll#focusScroll button:disabled{opacity:.6}
#focusScroll#focusScroll#focusScroll label{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}
#focusScroll#focusScroll#focusScroll input{box-sizing:border-box;max-width:100%}
#today #mountainFocus#mountainFocus{background:#19392e!important;opacity:1!important;color:#f8e8bf!important;font:400 18px/1.15 var(--hs-title)!important;letter-spacing:.02em;box-shadow:0 2px 5px #22190855}
@media(max-width:349px){
 #focusScroll#focusScroll#focusScroll .choices{grid-template-columns:repeat(2,minmax(0,1fr))}
}
body:not(.playing) #game #panel:not([hidden]):has(#idleSpace){
 display:flex!important;flex-direction:column;align-items:center;justify-content:flex-start;box-sizing:border-box;overflow-y:auto;overflow-x:hidden;
 padding:calc(var(--hs-top,0px) + clamp(20px,6dvh,68px)) 0 calc(86px + env(safe-area-inset-bottom,0px))!important;
 background:linear-gradient(rgb(var(--hs-deep)/.6),transparent calc(var(--hs-top,0px) + 18px)),linear-gradient(rgb(var(--hs-haze)/.48),transparent 41%,rgb(var(--hs-deep)/.12) 55%,rgb(var(--hs-deep)/.63) 80%,rgb(var(--hs-deep)/.48)),var(--hs-pic) var(--hs-x) center/cover no-repeat,url(art/home-ui/mountain_extended.jpg) center/cover no-repeat!important
}
body:not(.playing) #game #panel:has(#idleSpace) :is(.homeTitle,.homeHim,.homeGo,.homeMore){
 position:relative!important;inset:auto!important;flex:none;transform:none!important;margin:0 auto;box-sizing:border-box;width:min(91%,480px);padding:0
}
body:not(.playing) #game #panel:has(#idleSpace) .homeTitle{order:-1;margin-bottom:auto;text-shadow:0 1px 5px #ffefcb}
body:not(.playing) #game #panel:has(#idleSpace) .homeTitle h2{font-size:clamp(30px,min(11vw,5.6dvh),52px)}
body:not(.playing) #game #panel:has(#idleSpace) .homeHim{width:min(60vw,27dvh,246px);height:min(60vw,27dvh,246px);margin:16px auto 9px}
body:not(.playing) #game #panel:has(#idleSpace) .homeHim img{image-rendering:auto;filter:url(#wvInkEdges) contrast(1.045)}
body:not(.playing) #game #panel:has(#idleSpace) .homeGo .gold{height:auto;min-height:68px;padding:14px 8px;font-size:clamp(22px,7vw,30px)}
body:not(.playing) #game #panel:has(#idleSpace) .homeMore{margin-top:8px;overflow:visible;max-height:none;height:auto;background:none}
body:not(.playing) #game #panel:has(#idleSpace) .homeMore>button{margin:0 auto!important;min-height:46px;background:#122a20dc!important;border-radius:24px!important}
body:not(.playing) #game #panel:has(#idleSpace) .homeMore .vowMat{max-height:none;height:auto;overflow:visible}
body:not(.playing) #game #panel:has(#idleSpace) .homeMore .vowMat button{min-height:88px!important;height:auto!important}
body:not(.playing):has(#sandbox:not([hidden])) #game #panel:has(#idleSpace) .homeHim{margin-bottom:78px}
body:not(.playing):has(#idleSpace) #sandbox:not([hidden]){bottom:calc(246px + env(safe-area-inset-bottom,0px))}
`
 document.head.append(sheet)
 const defs=document.createElement('div')
 defs.innerHTML='<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="wvInkEdges" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 -.23 0 -.23 1.92 -.23 0 -.23 0" preserveAlpha="true"/></filter></defs></svg>'
 document.body.append(defs.firstElementChild)
})()

// ROAD_ALERTS_V1
;(()=>{
 const bridge=window.webkit?.messageHandlers?.vowCompanion
 if(!bridge||window.__roadNotice)return
 window.__roadNotice=true
 const call=(op,data={})=>bridge.postMessage({action:'roadNotice',op,...data})
 const read=()=>{
   try {
     const s=JSON.parse(localStorage.getItem('vow.pilgrimage.1'))
     if(!Array.isArray(s?.road?.flags)||!document.querySelector('#pilgrim .roadPin'))return
     const now=new Date(),day=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')
     return {day,today:s.days[day]||0,total:s.road.cursor,next:s.road.flags.length<5?s.road.next:0,serial:s.road.serial,items:s.road.flags.map(({id,kind,at})=>({id,kind,at}))}
   }catch{}
 }
 const started=Date.now()
 let last='',busy=false,box,info,controls,test
 const names=['Spirit Road alerts','Trials','Wayfarers','Caches','Omens','Milestones','Quiet hours · 10 pm – 7 am']
 function show(s){
   controls.forEach((el,i)=>{el.checked=!!s.options[i];el.disabled=i>0&&!s.options[0]})
   test.hidden=!s.options[0]
   info.textContent=s.note
 }
 function mount(){
   const anchor=document.getElementById('v2SetHomeSounds')?.closest('label')
   if(!anchor||!read())return
   box=document.createElement('div');box.id='roadNoticeSettings'
   box.innerHTML='<h3>Pilgrimage notifications</h3>'+names.map((name,i)=>'<label>'+name+'<input type="checkbox" role="switch" disabled></label>').join('')+'<small>Quiet hours hold alerts until morning. A test arrives in five seconds, even during quiet hours.</small><p role="status"></p><button type="button" hidden>Send test alert</button>'
   anchor.before(box)
   info=box.querySelector('p');controls=[...box.querySelectorAll('input')];test=box.querySelector('button')
   test.style.cssText='background:#254b38;color:#fff1cb;padding:12px 18px;border-radius:24px;border:0;font:inherit'
   box.onchange=async()=>{
     controls.forEach(el=>el.disabled=true)
     try{show(await call('set',{options:controls.map(el=>el.checked),state:read()}));last=''}
     catch{info.textContent='Could not save. Reopen Settings.';controls[0].disabled=false}
   }
   test.onclick=async()=>{try{show(await call('test'))}catch{info.textContent='Could not send test.'}}
 }
 async function sync(force=false){
   if(busy||document.hidden)return
   busy=true
   try{
     if(!box)mount()
     if(!box)return
     const state=read(),key=JSON.stringify([state,document.querySelector('#healthSwitch')?.checked])
     if(state&&(force||last!==key)){
       const res=await call('sync',{state})
       if(!controls[0].disabled||!last)show(res)
       last=key
     }
     const route=await call('route')
     if(route&&document.querySelector('#v2Nav [data-tab="journey"]')){
       if(route>0&&read()?.total<route&&Date.now()-started<15000)return
       document.querySelector('#v2Nav [data-tab="journey"]').click()
       document.querySelector('#pilgrim [data-leave]')?.click()
       const item=read()?.items.find(v=>v.at===route)
       const button=item&&document.querySelector('#pilgrim [data-discovery="'+item.id+'"]')
       if(button)button.click()
       else document.getElementById('pilgrim')?.scrollIntoView({block:'start'})
       await call('ack',{at:route})
     }
   }catch{if(info)info.textContent='Road alerts unavailable. Check the iPhone build.'}
   finally{busy=false}
 }
 document.addEventListener('visibilitychange',()=>sync(true))
 window.addEventListener('vow:trailSteps',()=>setTimeout(()=>sync(),50))
 setInterval(()=>sync(),2500)
 sync(true)
})()

// WUKONG_TIDY_1 — Keep browser Settings card layout intact & integrate native iOS sections cleanly
;(()=>{
 if(document.getElementById('wvSettingsSkin'))return
 const style=document.createElement('style')
 style.id='wvSettingsSkin'
 style.textContent=`
 :where(html,body,body *:not(#game *,#field,#field *)){touch-action:manipulation}
 #v2Settings{padding-bottom:calc(140px + env(safe-area-inset-bottom,0px))}
 #v2Settings #v2HealthCard > div > h3,
 #v2Settings #v2RoadAlertsCard #roadNoticeSettings > h3{display:none!important}
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) label{
   display:flex;align-items:center;justify-content:space-between;gap:12px;
   min-height:52px;padding:8px 0;border-bottom:1px solid #33200f24;
   font:700 16px/1.2 'Loadout Sans',system-ui,sans-serif;color:#33200f;
 }
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) label:last-of-type{border-bottom:0}
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) small{
   display:block;margin-top:6px;letter-spacing:0;text-transform:none;
   font:500 13.5px/1.3 'Loadout Sans',system-ui,sans-serif;color:#5f4526;
 }
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) p{
   margin:6px 0 0;font:500 13.5px/1.3 'Loadout Sans',system-ui,sans-serif;color:#5f4526;
 }
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) p:empty{display:none}
 #v2Settings :is(#v2HealthCard,#v2RoadAlertsCard) input[type=checkbox]:disabled{opacity:.55}
 #v2Settings #roadNoticeSettings button{
   display:inline-flex;align-items:center;justify-content:center;width:auto;margin:10px 0 0;
   min-height:40px;padding:8px 18px;border-radius:20px;border:1px solid #33200f44;
   background:#254b38;color:#fff1cb;font:600 14.5px/1 'Loadout Sans',system-ui,sans-serif;
 }
 #v2Settings #vowTaps{
   margin:6px 0 0;padding-top:4px;border-top:1px solid #33200f24;color:#33200f;
 }
 #v2Settings #vowTaps > summary{
   display:flex;align-items:center;justify-content:space-between;min-height:44px;
   font:400 18px/1.15 'Wukong Wei',Georgia,serif;color:#5f4526;list-style:none;cursor:pointer;
 }
 #v2Settings #vowTaps > summary small{
   font:600 13.5px/1 'Loadout Sans',system-ui,sans-serif;color:#5f4526;letter-spacing:0;
 }
 #v2Settings #vowTaps label{
   display:flex;align-items:center;justify-content:space-between;gap:12px;
   min-height:46px;font:600 15px/1.2 'Loadout Sans',system-ui,sans-serif;color:#33200f;
 }
 #v2Settings #vowTaps p{
   margin:8px 0 6px;font:500 13.5px/1.25 'Loadout Sans',system-ui,sans-serif;color:#5f4526;
 }
 `
 document.head.append(style)
 function prepare(){
  const book=document.getElementById('v2Settings')
  if(!book)return
  function ensureCard(id,title,desc){
   let card=document.getElementById(id)
   if(card)return card
   card=document.createElement('section')
   card.id=id
   card.className='v2-set-card'
   card.innerHTML='<div class="v2-set-head"><h3>'+title+'</h3><p>'+desc+'</p></div>'
   const backup=document.getElementById('v2BackupCard')
   if(backup)backup.before(card)
   else book.append(card)
   return card
  }
  function syncNativeCards(){
   const soundCard=book.querySelector('#v2SetHomeSounds')?.closest('.v2-set-card')
   // 1. Place Haptics (#vowTaps) cleanly at the bottom of the Sound card
   const taps=book.querySelector('#vowTaps')
   if(taps && soundCard && soundCard.lastElementChild!==taps){
    soundCard.append(taps)
   }
   // 2. Place Apple Health into its own matching parchment card above Save & Backup
   const healthEl=book.querySelector('#healthSwitch')
   const healthWrap=healthEl?.closest('div')
   if(healthWrap && !healthWrap.closest('#v2HealthCard')){
    ensureCard('v2HealthCard','Apple Health','Activity, sleep and daily sync').append(healthWrap)
   }
   // 3. Place Pilgrimage notifications into its own matching parchment card above Save & Backup
   const notice=book.querySelector('#roadNoticeSettings')
   if(notice && !notice.closest('#v2RoadAlertsCard')){
    ensureCard('v2RoadAlertsCard','Road alerts','Encounters and quiet hours').append(notice)
   }
  }
  new MutationObserver(syncNativeCards).observe(book,{childList:true,subtree:true})
  new MutationObserver(syncNativeCards).observe(book,{attributes:true,attributeFilter:['hidden']})
  syncNativeCards()
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepare,{once:true})
 else prepare()
})()

;(() => {
 // WV_QUIET_1 — Unified 1-button Mountain Focus (keep screen dim OR lock phone freely)
 const ios=location.protocol==='capacitor:' && location.hostname==='localhost'
 const bridge=ios && window.webkit?.messageHandlers?.vowCompanion
 if(ios&&!bridge)return
 function mount(){
   const home=document.querySelector('#today #habits')
   if(window.wvQuietMounted)return
   if(!home||typeof VowFocus==='undefined'){
     if(document.readyState!=='complete')window.addEventListener('load',mount,{once:true})
     return
   }
   window.wvQuietMounted=true
   const focus=VowFocus
   let btn=document.getElementById('mountainFocus')
   if(!btn){
     btn=document.createElement('button')
     btn.id='mountainFocus';btn.type='button'
     btn.style.cssText="display:block;margin:12px auto;min-height:40px;padding:8px 30px;background:#16372e;color:#ffe6ac;border:0;border-radius:50px;font:600 16px 'Loadout Sans',system-ui"
     home.after(btn)
   }
   const d=document.createElement('dialog')
   d.id='quietVow'
   d.setAttribute('aria-labelledby','qTitle')
   d.innerHTML=`<style>
   html body dialog#quietVow#quietVow[open]{position:fixed!important;inset:0!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;overflow:auto!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;background:#0b211e!important;margin:0!important;border:none!important;border-radius:0!important;padding:max(22px,env(safe-area-inset-top)) 20px max(22px,env(safe-area-inset-bottom))!important;text-align:center!important;color:#f7e8c1!important;isolation:isolate!important;overscroll-behavior:contain!important;font:17px/1.35 "Loadout Sans",system-ui!important}
   html body dialog#quietVow#quietVow::backdrop{background:#081c19!important}
   html body dialog#quietVow#quietVow::before{content:""!important;position:fixed!important;inset:0!important;background:linear-gradient(#0c292ccc,#133733aa 32%,#092620ed 64%,#071b19),url(art/home-ui/mountain_extended.jpg) center/cover!important;z-index:-1!important;pointer-events:none!important}
   html body dialog#quietVow#quietVow [hidden],body:has(#quietVow[open]) #v2Nav{display:none!important}
   html body dialog#quietVow#quietVow .qInner{width:min(100%,360px)!important;margin:auto 0!important;flex:none!important;transition:opacity 1s!important;text-align:center!important;padding:0!important}
   html body dialog#quietVow#quietVow.qDim .qInner{opacity:.72!important}
   html body dialog#quietVow#quietVow.qDim::before{opacity:.36!important}
   html body dialog#quietVow#quietVow .qMoon{width:clamp(112px,22dvh,192px)!important;aspect-ratio:1!important;position:relative!important;margin:0 auto 20px!important;background:radial-gradient(circle,#ffefbf 5%,#f4d999b5 46%,#fbdb8a11 47%,transparent 70%)!important;border-radius:50%!important;box-shadow:inset 0 0 0 1px #dfc27c66,0 0 52px #ffe8af25!important;will-change:transform,box-shadow}
   html body dialog#quietVow#quietVow .qMoon::before,html body dialog#quietVow#quietVow .qMoon::after{content:""!important;position:absolute!important;inset:-4px!important;border-radius:50%!important;pointer-events:none!important;opacity:0}
   html body dialog#quietVow#quietVow .qMoon::before{border:1px solid #f0d48f66!important;box-shadow:0 0 28px #ffe49c2a!important}
   html body dialog#quietVow#quietVow .qMoon::after{border:2px solid #f8dfa0aa!important;box-shadow:0 0 36px #ffe6a366!important}
   html body dialog#quietVow#quietVow img{display:block!important;width:88%!important;height:88%!important;object-fit:contain!important;position:absolute!important;top:50%!important;left:50%!important;bottom:auto!important;transform:translate(-50%,-48%)!important;filter:brightness(.94) drop-shadow(0 6px 8px #0c211d99)!important;will-change:transform}
   @keyframes qBreatheCircle{0%,100%{transform:scale(.93);box-shadow:inset 0 0 0 1px #dfc27c55,0 0 36px #ffe8af1a}50%{transform:scale(1.09);box-shadow:inset 0 0 0 1.5px #f7dc9699,0 0 74px #ffe49c48,0 0 112px #f6ca6e1f}}
   @keyframes qBreatheHalo{0%,100%{transform:scale(.97);opacity:.12}50%{transform:scale(1.24);opacity:.44}}
   @keyframes qBreatheWukong{0%,100%{transform:translate(-50%,-47%) scale(.96)}50%{transform:translate(-50%,-53%) scale(1.06)}}
   @keyframes qGongWave{0%{transform:scale(.98);opacity:.78}100%{transform:scale(1.62);opacity:0}}
   html body:not([data-anim="off"]) dialog#quietVow#quietVow.qBreathing .qMoon{animation:qBreatheCircle 8s cubic-bezier(.45,.05,.55,.95) infinite!important}
   html body:not([data-anim="off"]) dialog#quietVow#quietVow.qBreathing .qMoon::before{animation:qBreatheHalo 8s cubic-bezier(.45,.05,.55,.95) infinite!important}
   html body:not([data-anim="off"]) dialog#quietVow#quietVow.qBreathing .qMoon img{animation:qBreatheWukong 8s cubic-bezier(.45,.05,.55,.95) infinite!important}
   html body:not([data-anim="off"]) dialog#quietVow#quietVow .qMoon.qGongHit::after{animation:qGongWave 2.4s cubic-bezier(.16,.84,.32,1) 1 forwards!important}
   @media(prefers-reduced-motion:reduce){html body dialog#quietVow#quietVow .qMoon,html body dialog#quietVow#quietVow .qMoon::before,html body dialog#quietVow#quietVow .qMoon::after,html body dialog#quietVow#quietVow .qMoon img{animation:none!important}}
   html body dialog#quietVow#quietVow h2{display:block!important;width:100%!important;padding:0!important;text-align:center!important;font:400 clamp(26px,7.6vw,34px)/1.1 'Wukong Wei',Georgia!important;color:#fff0c9!important;margin:12px auto!important;text-shadow:0 2px 6px #001910!important}
   html body dialog#quietVow#quietVow small{display:block!important;width:100%!important;padding:0!important;margin:0 auto!important;text-align:center!important;font:600 12px 'Loadout Sans',system-ui!important;letter-spacing:.19em!important;text-transform:uppercase!important;color:#ecd295!important}
   html body dialog#quietVow#quietVow p{text-align:center!important;padding:0!important;font:16px/1.36 'Loadout Sans',system-ui!important;color:#f5ebcd!important;margin:10px auto!important;max-width:30ch!important}
   html body dialog#quietVow#quietVow output{display:block!important;width:100%!important;padding:0!important;margin:0 auto!important;text-align:center!important;color:#fbe4a6!important;font:400 clamp(44px,7.5dvh,66px)/1.1 Georgia!important;font-variant-numeric:tabular-nums!important}
   html body dialog#quietVow#quietVow :is(button,select){box-sizing:border-box!important;display:inline-block!important;width:auto!important;border:1px solid #d9c18a73!important;border-radius:28px!important;min-height:44px!important;margin:4px 0!important;padding:9px 22px!important;background:#16362f!important;color:#fff0ca!important;font:600 16px 'Loadout Sans',system-ui!important;touch-action:manipulation!important;text-align:center!important}
   html body dialog#quietVow#quietVow #qPicker{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:10px!important;padding:8px 0 4px!important;width:100%!important}
   html body dialog#quietVow#quietVow #qIntentWrap{display:flex!important;flex-direction:column!important;align-items:center!important;gap:6px!important;width:min(100%,292px)!important}
   html body dialog#quietVow#quietVow #qIntent{box-sizing:border-box!important;width:100%!important;min-height:42px!important;padding:8px 14px!important;border:1px solid #d9c18a66!important;border-radius:12px!important;background:#102b25cc!important;color:#fff4d6!important;font:500 15px/1.25 'Loadout Sans',system-ui!important;text-align:center!important;outline:none!important}
   html body dialog#quietVow#quietVow #qIntent::placeholder{color:#b7ccbf!important;opacity:.76!important}
   html body dialog#quietVow#quietVow #qIntent:focus{border-color:#f2d68d!important;background:#13332ce6!important}
   html body dialog#quietVow#quietVow .qIntentChips{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;gap:6px!important}
   html body dialog#quietVow#quietVow .qIntentChips button{min-height:28px!important;padding:4px 11px!important;margin:0!important;border-radius:14px!important;border:1px solid #d9c18a42!important;background:#122e2788!important;color:#e7d5a8!important;font:500 12.5px/1 'Loadout Sans',system-ui!important}
   html body dialog#quietVow#quietVow #qIntentLine{margin:2px auto 6px!important;font:italic 500 15px/1.3 'Loadout Sans',system-ui!important;color:#eed79b!important;letter-spacing:.02em!important;max-width:30ch!important}
   html body dialog#quietVow#quietVow #qSoundBar{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;padding:4px!important;margin:4px auto 6px!important;border-radius:24px!important;border:1px solid #d9c18a44!important;background:#0d2520b8!important}
   html body dialog#quietVow#quietVow #qSoundBar button{min-height:34px!important;padding:6px 12px!important;margin:0!important;border:0!important;border-radius:18px!important;background:transparent!important;color:#cad8cc!important;font:600 13px/1 'Loadout Sans',system-ui!important;white-space:nowrap!important}
   html body dialog#quietVow#quietVow #qSoundBar button.chosen{background:#ebd29c!important;color:#2a1d10!important}
   html body dialog#quietVow#quietVow #qStart,html body dialog#quietVow#quietVow #qDone{background:#ebd29c!important;color:#2f2112!important;min-width:176px!important;font-weight:700!important}
   html body dialog#quietVow#quietVow #qLeave{background:transparent!important;color:#f4ddaa!important;padding-inline:30px!important}
   html body dialog#quietVow#quietVow #qInfo{color:#c7d9cb!important;font-size:14px!important}
   @media(max-height:710px){html body dialog#quietVow#quietVow .qMoon{width:96px!important;margin-bottom:8px!important}html body dialog#quietVow#quietVow h2{font-size:24px!important}}
   html body dialog#quietVow#quietVow .qInner button{background-image:none!important;box-shadow:none!important;text-shadow:none!important;filter:none!important;-webkit-text-fill-color:currentColor!important;opacity:1!important;transform:none!important;position:static!important;min-width:0!important;max-width:none!important;height:auto!important}
   html body dialog#quietVow#quietVow button::before,html body dialog#quietVow#quietVow button::after{content:none!important}
   html body dialog#quietVow#quietVow .qInner #qPicker[hidden],html body dialog#quietVow#quietVow .qInner [hidden]{display:none!important}
</style><div class="qInner"><div class="qMoon"><img src="art/home-ui/wukong-meditating.png" alt="Meditating Wukong"></div>
   <small id="qLabel"></small><h2 id="qTitle" aria-live="polite"></h2><output aria-live="off"></output>
   <p id="qIntentLine" hidden></p>
   <p id="qCopy"></p>
   <div id="qSoundBar" role="group" aria-label="Focus soundscape">
     <button type="button" data-sound="wind">Mountain Wind</button>
     <button type="button" data-sound="rain">Soft Rain</button>
     <button type="button" data-sound="silent">Silent</button>
   </div>
   <div id="qPicker">
     <div id="qIntentWrap">
       <input type="text" id="qIntent" maxlength="48" placeholder="What are you focusing on? (optional)" aria-label="Session intention">
       <div class="qIntentChips" aria-label="Quick intentions">
         <button type="button" data-intent="Study">Study</button>
         <button type="button" data-intent="Deep work">Deep work</button>
         <button type="button" data-intent="Drawing">Drawing</button>
       </div>
     </div>
     <select id="qLength" aria-label="Session length"><option value="15">15 seconds · test</option></select>
     <button type="button" id="qStart">Start Focus</button>
   </div>
   <p id="qInfo"></p><button id="qLeave" type="button">Cancel</button> <button id="qDone" type="button">Return Home</button></div>`
   document.body.append(d)
   const q=id=>d.querySelector('#q'+id)
   const moonEl=d.querySelector('.qMoon')
   d.querySelector('img').onerror=e=>e.target.hidden=true
   for(let n=5;n<=120;n++)q('Length').add(new Option(n+' minutes',n*60))
   q('Length').value='1500'
   let s={phase:'idle'},setupOpen=false,confirm=false,pending=false,queue=Promise.resolve(),web=null,gongCtx=null,gongPlayedFor=''
   const now=()=>Date.now()/1000,storage='wv.quiet.web.2',soundKey='wv.focus.sound.v1',intentKey='wv.focus.intention.v1'
   let soundMode='wind',ambNodes=null,ambKind=''
   try{
     const savedSound=localStorage.getItem(soundKey)
     if(savedSound==='wind'||savedSound==='rain'||savedSound==='silent')soundMode=savedSound
   }catch{}
   function readIntent(){
     try{const o=JSON.parse(localStorage.getItem(intentKey)||'null');return o&&typeof o==='object'?o:null}catch{return null}
   }
   function writeIntent(o){
     try{if(o&&o.text)localStorage.setItem(intentKey,JSON.stringify(o));else localStorage.removeItem(intentKey)}catch{}
   }
   const active=()=>s.phase==='running'
   const title=(id,str)=>{if(q(id).textContent!==str)q(id).textContent=str}

   // Serene Web Audio Focus soundscapes (Mountain Wind / Soft Rain / Silent — Gong only)
   function stopFocusAmbience(immediate=false){
     if(!ambNodes)return
     const ref=ambNodes
     ambNodes=null;ambKind=''
     try{
       const c=ref.ctx
       if(c&&ref.out){
         ref.out.gain.setTargetAtTime(0.0001,c.currentTime,immediate?0.03:0.22)
       }
       setTimeout(()=>{
         for(const node of ref.stopList){try{node.stop()}catch{}}
         try{ref.out?.disconnect()}catch{}
       },immediate?120:900)
     }catch{}
   }
   function syncFocusAmbience(gesture=false){
     const want=active()&&!document.hidden&&soundMode!=='silent'
     if(!want){stopFocusAmbience(false);return}
     if(ambNodes&&ambKind===soundMode){
       if(ambNodes.ctx&&ambNodes.ctx.state!=='running'&&gesture)ambNodes.ctx.resume().catch(()=>{})
       return
     }
     stopFocusAmbience(true)
     const c=ensureGongCtx()
     if(!c)return
     const startBed=()=>{
       if(!active()||document.hidden||soundMode==='silent'||ambKind===soundMode)return
       try{
         const out=c.createGain()
         out.__wvChannel='bg'
         out.gain.setValueAtTime(0.0001,c.currentTime)
         out.connect(c.destination)
         const stopList=[]
         const len=c.sampleRate*5
         const buf=c.createBuffer(1,len,c.sampleRate)
         const data=buf.getChannelData(0)
         let pink=0
         for(let i=0;i<len;i++){
           const w=Math.random()*2-1
           pink=(pink+0.04*w)/1.04
           data[i]=soundMode==='rain'?pink*2.1+w*0.26:w
         }
         if(soundMode==='wind'){
           for(const [hz,depth,rate,level,off] of [[340,95,0.058,0.048,0],[1120,260,0.092,0.011,2.2]]){
             const src=c.createBufferSource(),bp=c.createBiquadFilter(),vol=c.createGain(),lfo=c.createOscillator(),sw=c.createGain()
             src.buffer=buf;src.loop=true
             bp.type='bandpass';bp.frequency.value=hz;bp.Q.value=0.82
             vol.gain.value=level
             lfo.frequency.value=rate;sw.gain.value=depth
             lfo.connect(sw).connect(bp.frequency)
             src.connect(bp).connect(vol).connect(out)
             lfo.start();src.start(0,off)
             stopList.push(src,lfo)
           }
         }else if(soundMode==='rain'){
           const src1=c.createBufferSource(),lp=c.createBiquadFilter(),g1=c.createGain()
           src1.buffer=buf;src1.loop=true
           lp.type='lowpass';lp.frequency.value=1250;lp.Q.value=0.55
           g1.gain.value=0.055
           src1.connect(lp).connect(g1).connect(out)
           src1.start(0,0)
           const src2=c.createBufferSource(),hp=c.createBiquadFilter(),g2=c.createGain(),lfo=c.createOscillator(),sw=c.createGain()
           src2.buffer=buf;src2.loop=true
           hp.type='bandpass';hp.frequency.value=2600;hp.Q.value=0.9
           g2.gain.value=0.016
           lfo.frequency.value=0.14;sw.gain.value=380
           lfo.connect(sw).connect(hp.frequency)
           src2.connect(hp).connect(g2).connect(out)
           lfo.start();src2.start(0,1.7)
           stopList.push(src1,src2,lfo)
         }
         out.gain.setTargetAtTime(1,c.currentTime,0.65)
         ambNodes={ctx:c,out,stopList}
         ambKind=soundMode
       }catch{}
     }
     if(c.state==='running')startBed()
     else if(gesture)c.resume().then(startBed).catch(()=>{})
   }
   function syncSoundButtons(){
     d.querySelectorAll('#qSoundBar button').forEach(b=>{
       const on=b.dataset.sound===soundMode
       b.classList.toggle('chosen',on)
       b.setAttribute('aria-pressed',String(on))
     })
   }
   d.querySelectorAll('#qSoundBar button').forEach(b=>{
     b.onclick=()=>{
       soundMode=b.dataset.sound||'wind'
       try{localStorage.setItem(soundKey,soundMode)}catch{}
       syncSoundButtons()
       syncFocusAmbience(true)
     }
   })
   d.querySelectorAll('.qIntentChips button').forEach(b=>{
     b.onclick=()=>{
       const inp=q('Intent')
       if(inp){inp.value=b.dataset.intent||'';inp.focus()}
     }
   })
   syncSoundButtons()

   // Authentic Northern Chinese Bronze Gong (大锣 / Chau Gong) synthesized locally via Web Audio API
   function ensureGongCtx(){
     const AC=window.AudioContext||window.webkitAudioContext
     if(!AC)return null
     try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
     if(window.__wvUiAudioCtx&&window.__wvUiAudioCtx.state!=='closed')return gongCtx=window.__wvUiAudioCtx
     try{return gongCtx=window.__wvUiAudioCtx=new AC()}catch{return null}
   }
   function strikeNorthernGong(soft=false){
     if(moonEl){
       moonEl.classList.remove('qGongHit')
       void moonEl.offsetWidth
       moonEl.classList.add('qGongHit')
     }
     try{
       if(localStorage.getItem('wv.home.breeze.muted')==='1'||localStorage.getItem('wukongHomeSounds')==='off')return
     }catch{}
     try{
       const c=ensureGongCtx()
       if(!c)return
       const render=(ctx)=>{
         if(!ctx||ctx.state!=='running')return
         const t0=ctx.currentTime+0.015
         const master=ctx.createGain()
         master.gain.setValueAtTime(soft?0.28:0.38,t0)
         const lpf=ctx.createBiquadFilter()
         lpf.type='lowpass'
         lpf.frequency.setValueAtTime(3400,t0)
         lpf.frequency.exponentialRampToValueAtTime(1450,t0+0.9)
         lpf.frequency.exponentialRampToValueAtTime(520,t0+5.8)
         lpf.Q.value=0.9
         const shaper=ctx.createWaveShaper()
         const curve=new Float32Array(256)
         for(let i=0;i<256;i++){const x=i*2/255-1;curve[i]=Math.tanh(x*1.55)}
         shaper.curve=curve
         shaper.connect(lpf).connect(master).connect(ctx.destination)

         // 1) Soft felt mallet strike body thump
         const thump=ctx.createOscillator(),thumpG=ctx.createGain()
         thump.type='sine'
         thump.frequency.setValueAtTime(128,t0)
         thump.frequency.exponentialRampToValueAtTime(58,t0+0.09)
         thumpG.gain.setValueAtTime(0.0001,t0)
         thumpG.gain.linearRampToValueAtTime(0.55,t0+0.012)
         thumpG.gain.exponentialRampToValueAtTime(0.0001,t0+0.18)
         thump.connect(thumpG).connect(shaper)
         thump.start(t0);thump.stop(t0+0.22)

         // 2) Deep Northern Chinese bronze fundamentals with signature downward pitch sag
         const bodyModes=[
           [65.4,61.6,0.44,6.0,0.018],
           [98.0,92.3,0.48,5.6,0.020],
           [99.3,93.5,0.34,5.4,0.025],
           [146.8,139.2,0.22,4.8,0.035]
         ]
         for(const [fStart,fEnd,amp,dur,atk] of bodyModes){
           const osc=ctx.createOscillator(),g=ctx.createGain()
           osc.type='sine'
           osc.frequency.setValueAtTime(fStart,t0)
           osc.frequency.exponentialRampToValueAtTime(fEnd,t0+0.78)
           g.gain.setValueAtTime(0.0001,t0)
           g.gain.linearRampToValueAtTime(amp,t0+atk)
           g.gain.exponentialRampToValueAtTime(0.0001,t0+dur)
           osc.connect(g).connect(shaper)
           osc.start(t0);osc.stop(t0+dur+0.05)
         }

         // 3) Hammered Chau-gong metallic partials with delayed bronze bloom & slow beating shimmer
         const shimmerModes=[
           [1.47,0.18,0.28,4.6,0.9],
           [2.08,0.15,0.38,4.3,1.2],
           [2.74,0.12,0.46,3.9,1.5],
           [3.55,0.09,0.52,3.4,1.9],
           [4.58,0.06,0.56,2.9,2.4],
           [5.82,0.04,0.60,2.3,3.1]
         ]
         for(const [ratio,amp,bloom,dur,beat] of shimmerModes){
           for(const sign of [-0.5,0.5]){
             const osc=ctx.createOscillator(),g=ctx.createGain()
             const f=98.0*ratio+sign*beat
             osc.type='sine'
             osc.frequency.setValueAtTime(f*1.028,t0)
             osc.frequency.exponentialRampToValueAtTime(f,t0+0.65)
             g.gain.setValueAtTime(0.0001,t0)
             g.gain.linearRampToValueAtTime(amp*0.55,t0+0.035)
             g.gain.linearRampToValueAtTime(amp,t0+bloom)
             g.gain.exponentialRampToValueAtTime(0.0001,t0+dur)
             osc.connect(g).connect(shaper)
             osc.start(t0);osc.stop(t0+dur+0.05)
           }
         }

         // 4) Warm bronze air wash bloom
         const len=Math.floor(ctx.sampleRate*3.4),buf=ctx.createBuffer(1,len,ctx.sampleRate),ch=buf.getChannelData(0)
         for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)
         const noise=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),ng=ctx.createGain()
         noise.buffer=buf
         bp.type='bandpass';bp.frequency.setValueAtTime(860,t0);bp.frequency.exponentialRampToValueAtTime(420,t0+3.2);bp.Q.value=2.4
         ng.gain.setValueAtTime(0.0001,t0)
         ng.gain.linearRampToValueAtTime(0.085,t0+0.32)
         ng.gain.exponentialRampToValueAtTime(0.0001,t0+3.3)
         noise.connect(bp).connect(ng).connect(shaper)
         noise.start(t0);noise.stop(t0+3.35)
       }
       if(c.state==='running')render(c)
       else c.resume().then(()=>render(c)).catch(()=>{})
     }catch{}
   }
   function webOp(op,data){
     const t=now()
     web=JSON.parse(localStorage.getItem(storage)||'null')||{phase:'idle'}
     const w=web
     const finish=(phase,at=t)=>Object.assign(w,{phase,resultAt:at})
     if(w.phase==='running'){
       if(t>=w.focusEndTime)finish('complete',w.focusEndTime)
     }
     if(op==='start'&&w.phase==='idle'){
       const sec=data.seconds||1500
       const intent=typeof data.intention==='string'?data.intention.trim().slice(0,48):''
       web={phase:'running',id:String(t),seconds:sec,startedAt:t,focusEndTime:t+sec,intention:intent}
     }else if(data.id===w.id){
       if(op==='break'&&w.phase==='running')finish('broken')
       if(op==='ack'&&['complete','broken','cancelled'].includes(w.phase))web={phase:'idle'}
     }
     localStorage.setItem(storage,JSON.stringify(web))
     return web
   }
   const send=(op,data={})=>ios?bridge.postMessage({action:'quiet',op,...data}):webOp(op,data)
   function show(){if(!d.open)d.showModal()}
   function paint(){
     if(s.phase==='idle'&&!setupOpen){
       stopFocusAmbience(false)
       if(d.open)d.close()
       if(!focus.settle().end&&btn.textContent!=='Focus · 25 min')btn.textContent='Focus · 25 min'
       return
     }
     const picking=s.phase==='idle'&&setupOpen
     const sec=picking?+q('Length').value:(s.seconds||1500)
     const test=sec===15,run=active(),won=s.phase==='complete'
     const left=Math.max(0,Math.ceil((s.focusEndTime||now())-now()))
     const length=test?'15 sec · Test':sec/60+' min'
     d.classList.toggle('qDim',run&&!confirm)
     d.classList.toggle('qBreathing',run&&!confirm)
     title('Label','Mountain Focus  ·  '+length)
     title('Title',picking?'Ready to Focus':run?(confirm?'Break your vow?':'Still the mind'):won?'Focus Complete':'Focus Broken')
     const out=d.querySelector('output')
     out.hidden=!run
     out.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
     const stored=readIntent()
     const intentText=(s.intention||(stored&&(!stored.id||stored.id===s.id)?stored.text:'')||'').trim()
     const intentLine=q('IntentLine')
     if(intentLine){
       intentLine.hidden=!run||!intentText
       if(run&&intentText)intentLine.textContent='Focusing on · '+intentText
     }
     const soundBar=q('SoundBar')
     if(soundBar)soundBar.hidden=!picking&&!(run&&!confirm)
     syncSoundButtons()
     syncFocusAmbience(false)
     title('Copy',picking?(ios?'Flip your phone face down or tap Start Focus. Leaving for another app breaks your vow.':'Stay focused until the bell.'):run?(confirm?'Ending early breaks your vow.':ios?'You can lock your phone now. Your timer stays on your Lock Screen.':'Rest until the bell.'):won?"Wukong’s mind is clear.":s.reason||'Your Focus session ended early.')
     q('Picker').hidden=!picking
     const bonus=won&&sec>=1500&&focus.rate()>0
     title('Info',(test?'Practice only · No rewards or penalties.':picking||run?(sec>=1500?'Finish for +15% XP & Qi until midnight. Breaking early costs 20%.':'Short session · no bonus. Breaking early costs 20%.'):won?(bonus?'Band loosened · +15% XP and Qi until midnight.':'Session finished. No active bonus.'):(focus.rate()<0?'Tightened Band · −20% XP and Qi.':'The day has reset.')))
     q('Done').hidden=picking||(run&&!confirm)
     title('Done',confirm?'Keep Focusing':'Return Home')
     q('Leave').hidden=!picking&&!run
     title('Leave',picking?'Cancel':confirm?'Break Vow':'End focus')
     show()
   }
   function fail(e){
     console.warn('Focus unavailable',e)
     setupOpen=false
     if(!active()){
       s={phase:'idle'}
       show()
       title('Title','Focus unavailable')
       title('Copy','Check that notifications and storage are enabled.')
       title('Info','')
       q('Picker').hidden=q('Leave').hidden=d.querySelector('output').hidden=true
       q('Done').hidden=false
     }
   }
   async function apply(next){
     const prevPhase=s.phase
     if(s.id!==next.id||s.phase!==next.phase)confirm=false
     s=next
     if(s.phase!=='idle')setupOpen=false
     if(s.phase==='running'&&s.id){
       const stored=readIntent()
       if(stored&&!stored.id&&stored.text)writeIntent({id:s.id,text:stored.text})
       else if(stored&&stored.id&&stored.id!==s.id)writeIntent(null)
     }else if(s.phase==='idle'){
       writeIntent(null)
     }
     if(s.focusEndTime&&active())localStorage.setItem('focusEndTime',String(Math.round(s.focusEndTime*1000)))
     else localStorage.removeItem('focusEndTime')
     if(s.phase==='cancelled')s=await send('ack',{id:s.id})
     if(s.phase==='complete'||s.phase==='broken')focus.quietResult?.(s)
     if(s.phase==='complete'&&prevPhase==='running'&&!document.hidden&&gongPlayedFor!==('done:'+s.id)){
       gongPlayedFor='done:'+s.id
       strikeNorthernGong(true)
     }
     paint()
   }
   function request(op,data={}){
     const payload={id:s.id,...data}
     queue=queue.then(async()=>apply(await send(op,payload))).catch(fail)
     return queue
   }
   btn.addEventListener('click',async e=>{
     if(focus.settle().end)return
     e.preventDefault();e.stopImmediatePropagation()
     if(pending)return
     pending=true
     try{
       if(!focus.quietResult)throw Error('Update app.js')
       await request('status')
       if(s.phase==='idle'){
         q('Length').value='1500'
         setupOpen=true
         paint()
       }
     }catch(err){fail(err)}finally{pending=false}
   },true)
   q('Length').onchange=()=>paint()
   q('Start').addEventListener('pointerdown',()=>{const c=ensureGongCtx();if(c&&c.state!=='running')c.resume().catch(()=>{})},{passive:true})
   q('Start').onclick=async()=>{
     if(pending)return
     pending=true
     strikeNorthernGong(false)
     try{
       const alerts=ios?await send('permission'):false
       const hero=['awakening','second','third','fourth','monkeyking'][typeof stage==='number'?stage:0]||'awakening'
       const intention=(q('Intent')?.value||'').trim().slice(0,48)
       writeIntent(intention?{id:'',text:intention}:null)
       await request('start',{alerts,hero,seconds:+q('Length').value,intention})
       syncFocusAmbience(true)
     }catch(err){fail(err)}finally{pending=false}
   }
   q('Leave').onclick=()=>{
     if(s.phase==='idle'){setupOpen=false;paint()}
     else if(confirm)request('break')
     else {confirm=true;paint()}
   }
   q('Done').onclick=()=>{
     if(confirm){confirm=false;paint()}
     else if(s.phase==='idle'){setupOpen=false;d.close()}
     else request('ack')
   }
   d.oncancel=e=>{e.preventDefault();if(s.phase==='idle'){setupOpen=false;d.close()}else if(!active())q('Done').click()}
   window.addEventListener('wv:facedown',e=>{
     if(e.detail?.faceDown&&d.open&&s.phase==='idle'&&setupOpen&&!pending&&document.body.dataset.motion!=='off'){
       q('Start').click()
     }
   })
   window.addEventListener('wv:quiet',()=>request('status'))
   document.addEventListener('visibilitychange',()=>{
     if(document.hidden)stopFocusAmbience(true)
     else{request('status');syncFocusAmbience(false)}
   })
   window.addEventListener('pageshow',()=>request('status'))
   setInterval(()=>{
     if(document.hidden||!active())return
     if(now()>=s.focusEndTime)request('status')
     else paint()
   },500)
   request('status')
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
 else mount()
})()
