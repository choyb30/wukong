;(()=>{
 if(!['http:','https:'].includes(location.protocol)||typeof VowFocus==='undefined')return
 function setup(){
   const home=document.querySelector('#today #habits')
   if(!home||document.getElementById('mountainFocus'))return
   const btn=document.createElement('button')
   btn.id='mountainFocus'
   btn.type='button'
   btn.style.cssText="margin:12px auto 4px;padding:10px 18px;min-height:44px;border:0;background:#17372e;color:#ffe7ac;border-radius:24px;font:600 16px 'Loadout Sans',system-ui"
   home.after(btn)
   const focus=typeof VowFocus==='undefined'?null:VowFocus
   let styled=null,end=focus?.settle().end||0,busy=false,open=null
   function tick(){
     const left=Math.ceil((end-Date.now())/1000)
     const minutes=focus?.settle().minutes||25
     const text=left>0?'End focus · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):(window.wvQuietMounted?'Focus · 25 min':'Focus · '+minutes+' min'),style=[['display','flex'],['align-items','center'],['justify-content','center'],['width','fit-content'],['min-width','180px'],['padding','9px 22px'],['min-height','38px'],['height','auto'],['font-size','14px'],['border-radius','999px'],['margin-left','auto'],['margin-right','auto'],['align-self','center'],['flex','0 0 auto']]
     // Only what changed: doing it all every second re-styled the page, a small hitch each time.
     if(btn.textContent!==text)btn.textContent=text
     if(btn.style.cssText!==styled){style.forEach(([k,v])=>btn.style.setProperty(k,v,'important'));styled=btn.style.cssText}
     if(['fixed','absolute'].includes(getComputedStyle(btn).position)&&btn.style.left!=='0px'){btn.style.setProperty('left','0','important');btn.style.setProperty('right','0','important');btn.style.setProperty('transform','none','important');styled=btn.style.cssText}
     if(end&&left<=0&&!document.hidden){
       end=0;open?.close();timer('status')
     }
   }
   function timer(action,minutes=25){
     if(action==='start')focus.start(minutes,Date.now()+minutes*60000,true)
     if(action==='stop')focus.stop(Date.now())
     end=focus.settle().end||0
     tick()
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
   const log=document.createElement('details')
   log.style.cssText='box-sizing:border-box;width:calc(100% - 28px);max-width:356px;margin:12px auto 125px;padding:14px 18px;background:#f6e7c9ed;border-radius:14px;color:#382312;font:16px "Loadout Sans",sans-serif'
   log.innerHTML='<summary>Daily activity · manual</summary><form><p>Enter totals for today. Steps can only increase. Leave unknown values blank.</p><button type="submit">Save today</button><p role="status"></p></form>'
   log.querySelectorAll('p').forEach(p=>p.style.cssText='color:#543817!important;opacity:1;font-size:15px')
   btn.after(log)
   const form=log.querySelector('form'),msg=log.querySelector('p[role]')
   for(const [name,title,max,step] of [['steps','Steps',200000,1],['exercise','Workout minutes',1440,1],['hours','Sleep hours',24,.01]]){
     const row=document.createElement('label')
     row.style.cssText='display:flex;justify-content:space-between;align-items:center;margin:8px 0'
     row.innerHTML=title+'<input style="background:#fff3d6!important;color:#382312!important;width:96px;min-height:40px;font-size:16px" type="number" name="'+name+'" min="0" max="'+max+'" step="'+step+'">'
     form.querySelector('button').before(row)
   }
   const storage='wv.browser.activity.1'
   const today=()=>new Date().toDateString()
   let data={}
   function publish(){
     dispatchEvent(new CustomEvent('vow:dailyPower',{detail:{exercise:data.exercise,sleep:data.hours==null?null:Math.floor(data.hours*60)}}))
     if(data.steps>0)dispatchEvent(new CustomEvent('vow:trailSteps',{detail:data.steps}))
   }
   function restore(){
     try{data=JSON.parse(localStorage.getItem(storage))||{}}catch{data={}}
     if(data.date!==today())data={date:today()}
     for(const k of ['steps','exercise','hours'])form.elements[k].value=data[k]??''
     msg.textContent=''
     publish()
   }
   form.onsubmit=e=>{
     e.preventDefault()
     if(data.date!==today()){restore();msg.textContent='New day. Enter today’s totals.';return}
     const next={date:today()}
     for(const k of ['steps','exercise','hours'])next[k]=form.elements[k].value===''?null:form.elements[k].valueAsNumber
     next.steps=next.steps==null?(data.steps??null):Math.floor(next.steps)
     if(next.steps!=null&&next.steps<(data.steps||0)){msg.textContent='Steps cannot decrease.';return}
     try{localStorage.setItem(storage,JSON.stringify(next))}catch{msg.textContent='Storage unavailable.';return}
     data=next;for(const k of ['steps','exercise','hours'])form.elements[k].value=data[k]??'';publish();msg.textContent='Saved on this browser.'
   }
   restore();tick()
   setInterval(()=>{if(!document.hidden){tick();if(data.date!==today())restore()}},1000)
   document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(data.date!==today())restore();tick()}})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true})
 else setup()
})()
