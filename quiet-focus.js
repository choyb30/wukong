;(() => {
 // WV_QUIET_1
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
   html body dialog#quietVow#quietVow .qInner{width:min(100%,360px)!important;margin:auto 0!important;flex:none!important;transition:opacity 1s!important}
   html body dialog#quietVow#quietVow.qDim .qInner{opacity:.65!important}
   html body dialog#quietVow#quietVow.qDim::before{opacity:.34!important}
   html body dialog#quietVow#quietVow .qMoon{width:clamp(102px,22dvh,192px)!important;aspect-ratio:1!important;position:relative!important;margin:0 auto 20px!important;background:radial-gradient(circle,#ffefbf 5%,#f4d999b5 46%,#fbdb8a11 47%,transparent 70%)!important;border-radius:50%!important;box-shadow:inset 0 0 0 1px #dfc27c66,0 0 52px #ffe8af25!important}
   html body dialog#quietVow#quietVow img{display:block!important;width:88%!important;height:88%!important;object-fit:contain!important;position:absolute!important;top:50%!important;left:50%!important;bottom:auto!important;transform:translate(-50%,-48%)!important;filter:brightness(.94) drop-shadow(0 6px 8px #0c211d99)!important}
   html body dialog#quietVow#quietVow h2{display:block!important;width:100%!important;padding:0!important;text-align:center!important;font:400 clamp(26px,7.6vw,34px)/1.1 'Wukong Wei',Georgia!important;color:#fff0c9!important;margin:12px auto!important;text-shadow:0 2px 6px #001910!important}
   html body dialog#quietVow#quietVow small{display:block!important;width:100%!important;padding:0!important;margin:0 auto!important;text-align:center!important;font:600 12px 'Loadout Sans',system-ui!important;letter-spacing:.19em!important;text-transform:uppercase!important;color:#ecd295!important}
   html body dialog#quietVow#quietVow p{text-align:center!important;padding:0!important;font:16px/1.36 'Loadout Sans',system-ui!important;color:#f5ebcd!important;margin:10px auto!important;max-width:30ch!important}
   html body dialog#quietVow#quietVow output{display:block!important;width:100%!important;padding:0!important;margin:0 auto!important;text-align:center!important;color:#fbe4a6!important;font:400 clamp(40px,7dvh,64px)/1.1 Georgia!important;font-variant-numeric:tabular-nums!important}
   html body dialog#quietVow#quietVow :is(button,select){box-sizing:border-box!important;display:inline-block!important;width:auto!important;border:1px solid #d9c18a73!important;border-radius:28px!important;min-height:44px!important;margin:3px 0!important;padding:8px 15px!important;background:#16362f!important;color:#fff0ca!important;font:600 16px 'Loadout Sans',system-ui!important;touch-action:manipulation!important;text-align:center!important}
   html body dialog#quietVow#quietVow #qModes{display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:center!important;gap:7px!important;padding:8px 0!important}
   html body dialog#quietVow#quietVow button[aria-pressed=true],html body dialog#quietVow#quietVow #qDone{background:#ebd29c!important;color:#2f2112!important}
   html body dialog#quietVow#quietVow #qModes button{font-size:14px!important;padding:8px 10px!important}
   html body dialog#quietVow#quietVow #qLeave{background:transparent!important;color:#f4ddaa!important;padding-inline:32px!important}
   html body dialog#quietVow#quietVow #qInfo{color:#c7d9cb!important;font-size:14px!important}
   html body dialog#quietVow#quietVow #qDone{min-width:148px!important}
   @media(max-height:710px){html body dialog#quietVow#quietVow .qMoon{width:92px!important;margin-bottom:8px!important}html body dialog#quietVow#quietVow h2{font-size:24px!important}}
   
   html body dialog#quietVow#quietVow .qInner button{background-image:none!important;box-shadow:none!important;text-shadow:none!important;filter:none!important;-webkit-text-fill-color:currentColor!important;opacity:1!important;transform:none!important;position:static!important;min-width:0!important;max-width:none!important;height:auto!important}
   html body dialog#quietVow#quietVow button::before,html body dialog#quietVow#quietVow button::after{content:none!important}
   html body dialog#quietVow#quietVow .qInner #qModes[hidden],html body dialog#quietVow#quietVow .qInner [hidden]{display:none!important}
</style><div class="qInner"><div class="qMoon"><img src="art/home-ui/wukong-meditating.png" alt="Meditating Wukong"></div>
   <small id="qLabel"></small><h2 id="qTitle" aria-live="polite"></h2><output aria-live="off"></output>
   <p id="qCopy"></p><div id="qModes"><button type="button" id="qLock">Lock phone</button><button type="button" id="qAwake">Keep screen dim &amp; awake</button>
   <select id="qLength" aria-label="Session length"><option value="15">15 seconds · test</option></select></div>
   <p id="qInfo"></p><button id="qLeave" type="button">Cancel</button> <button id="qDone" type="button">Return Home</button></div>`
   document.body.append(d)
   const q=id=>d.querySelector('#q'+id)
   d.querySelector('img').onerror=e=>e.target.hidden=true
   for(let n=5;n<=120;n++)q('Length').add(new Option(n+' minutes',n*60))
   let s={phase:'idle'},confirm=false,pending=false,queue=Promise.resolve(),web=null
   const now=()=>Date.now()/1000,storage='wv.quiet.web.1'
   const active=()=>['awake','checking','locked'].includes(s.phase)
   const title=(id,str)=>{if(q(id).textContent!==str)q(id).textContent=str}
   function webOp(op,data){
     const t=now()
     web=JSON.parse(localStorage.getItem(storage)||'null')||{phase:'idle'}
     const w=web
     const finish=(phase,at=t)=>Object.assign(w,{phase,resultAt:at})
     if(w.phase==='prep'&&t>=w.prep){
       if(w.awake&&!document.hidden)Object.assign(w,{phase:'awake',focusEndTime:w.prep+w.seconds})
       else finish('cancelled')
     }
     if(w.phase==='awake'){
       if(w.away&&w.away+5<w.focusEndTime&&t>=w.away+5)finish('broken',w.away+5)
       else if(t>=w.focusEndTime)finish('complete',w.focusEndTime)
       else if(document.hidden||op==='hide')w.away=w.away||t
       else w.away=0
     }
     if(w.phase==='prep'&&(document.hidden||op==='hide')){
       if(w.awake)finish('cancelled')
       else Object.assign(w,{phase:'locked',focusEndTime:t+w.seconds})
     }
     if(w.phase==='locked'&&!document.hidden&&op!=='hide')t>=w.focusEndTime?finish('complete',w.focusEndTime):finish('broken')
     if(op==='prepare'&&w.phase==='idle')web={phase:'prep',prep:t+10,id:String(t),seconds:1500,awake:false}
     else if(data.id===w.id){
       if(op==='options'&&w.phase==='prep')Object.assign(w,data)
       if(op==='cancel'&&w.phase==='prep')finish('cancelled')
       if(op==='break'&&['awake','locked'].includes(w.phase))finish('broken')
       if(op==='ack'&&['complete','broken','cancelled'].includes(w.phase))web={phase:'idle'}
     }
     localStorage.setItem(storage,JSON.stringify(web))
     return web
   }
   const send=(op,data={})=>ios?bridge.postMessage({action:'quiet',op,...data}):webOp(op,data)
   function show(){
     if(!d.open)d.showModal()
   }
   function paint(){
     if(s.phase==='idle'){
       if(d.open)d.close()
       if(!focus.settle().end&&btn.textContent!=='Focus · 25 min')btn.textContent='Focus · 25 min'
       return
     }
     if(s.phase==='cancelled'){if(d.open)d.close();return}
     const prep=s.phase==='prep',test=s.seconds===15,run=active(),won=s.phase==='complete'
     const left=Math.max(0,Math.ceil((prep?s.prep:s.focusEndTime)-now()))
     const length=test?'15 sec · Test':s.seconds/60+' min'
     d.classList.toggle('qDim',run&&s.awake&&!confirm)
     title('Label','Mountain Focus  ·  '+length)
     title('Title',prep?(s.awake?'Stay here to begin Focus':ios?'Lock your phone to begin Focus':'Hide this tab to begin Focus'):run?(confirm?'Break your vow?':'Still the mind'):won?'Focus Complete':'Focus Broken')
     const out=d.querySelector('output')
     out.hidden=!prep&&!run
     out.textContent=prep?left+'s':Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
     title('Copy',prep?(s.awake?'Your session begins when the countdown ends.':'Return before the bell and the vow breaks.'):run?(confirm?'Ending early breaks your vow.':s.awake?'Stay on this screen. Leaving for over 5 seconds breaks your vow.':'Rest until the bell.'):won?"Wukong’s mind is clear.":s.reason||'You returned before the bell.')
     q('Modes').hidden=!prep
     q('Lock').setAttribute('aria-pressed',String(!s.awake))
     q('Awake').setAttribute('aria-pressed',String(s.awake))
     if(q('Length').value!==String(s.seconds))q('Length').value=String(s.seconds)
     const bonus=won&&s.seconds>=1500&&focus.rate()>0
     title('Info',(test?'Practice only · No rewards or penalties.':prep||run?'Breaking costs 20% of new XP and Qi.'+(s.seconds<1500?' Short sessions give no bonus.':''):won?(bonus?'Band loosened · +15% XP and Qi until midnight.':'Session finished. No active bonus.'):(focus.rate()<0?'Tightened Band · −20% XP and Qi.':'The day has reset.'))+
       (ios&&prep&&!s.alerts?' Notifications off.':'')+(!ios&&prep?' Browser simulation only.':''))
     q('Done').hidden=prep||run&&!confirm
     title('Done',confirm?'Keep Focusing':'Return Home')
     q('Leave').hidden=!prep&&!run
     title('Leave',prep?'Cancel':confirm?'Break Vow':'End focus')
     show()
   }
   function fail(e){
     console.warn('Focus unavailable',e)
     if(!active()&&s.phase!=='prep'){
       s={phase:'idle'}
       show()
       title('Title','Focus unavailable')
       title('Copy','Run the Focus installer again after game updates. Check that storage is enabled.')
       title('Info','')
       q('Modes').hidden=q('Leave').hidden=d.querySelector('output').hidden=true
       q('Done').hidden=false
     }
   }
   async function apply(next){
     if(s.id!==next.id||s.phase!==next.phase)confirm=false
     s=next
     if(s.focusEndTime&&active())localStorage.setItem('focusEndTime',String(Math.round(s.focusEndTime*1000)))
     else localStorage.removeItem('focusEndTime')
     if(s.phase==='cancelled')s=await send('ack',{id:s.id})
     if(s.phase==='complete'||s.phase==='broken')focus.quietResult?.(s)
     paint()
   }
   function request(op,data={}){
     const payload={id:s.id,...data}
     queue=queue.then(async()=>apply(await send(op,payload))).catch(fail)
     return queue
   }
   btn.addEventListener('click',async e=>{
     if(focus.settle().end)return // Allow an older in-flight timer to finish.
     e.preventDefault();e.stopImmediatePropagation()
     if(pending)return
     pending=true
     try{
       if(!focus.quietResult)throw Error('Update app.js')
       localStorage.setItem('wv.quiet.check','1');localStorage.removeItem('wv.quiet.check')
       const alerts=ios?await send('permission'):false
       await request('prepare',{alerts})
     }catch(err){fail(err)}finally{pending=false}
   },true)
   function options(awake){request('options',{awake,seconds:+q('Length').value})}
   q('Lock').onclick=()=>options(false)
   q('Awake').onclick=()=>options(true)
   q('Length').onchange=()=>options(s.awake)
   q('Leave').onclick=()=>{
     if(s.phase==='prep')request('cancel')
     else if(confirm)request('break')
     else {confirm=true;paint()}
   }
   q('Done').onclick=()=>{
     if(confirm){confirm=false;paint()}
     else if(s.phase==='idle')d.close()
     else request('ack')
   }
   d.oncancel=e=>{e.preventDefault();if(s.phase==='prep')request('cancel');else if(!active())q('Done').click()}
   window.addEventListener('wv:quiet',()=>request('status'))
   document.addEventListener('visibilitychange',()=>request('status'))
   window.addEventListener('pageshow',()=>request('status'))
   if(!ios)window.addEventListener('pagehide',()=>webOp('hide',{}))
   setInterval(()=>{
     if(document.hidden||!(s.phase==='prep'||active()))return
     if(now()>=(s.phase==='prep'?s.prep:s.focusEndTime))request('status')
     else paint()
   },500)
   request('status')
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
 else mount()
})()
