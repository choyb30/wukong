// The Home Screen (look A): puts the Game tab's start screen in one painted scene with a single big button.
// The other ways to play wait under "More ways to play". The Today tab is drawn by draw() in app.js and
// renderInto in habits-first-w25-addon.js; all of the look is in home-screen.css (tuning at its top).
const HomeScreen=(()=>{
 // WORDS · what a button on the start screen says here: [part of its old text, name, short note]
 const WAYS=[
  ['Story · Save','Continue the story','Saves your progress and XP'],
  ['Challenge','Challenge','Limited health'],
  ['Play Flower-Fruit quests','Replay the quests','Your story stays as it is'],
  ['Misty Ravine','Misty Ravine','The tutorial'],
  ['The old sea map','The old sea map','The map that used to follow the mountain'],
  ['Walk the Underworld','Walk the Underworld','Map 2 so far, nothing is saved']
 ]
 // AREAS · which painting stands behind him (colours in home-screen.css). It follows the story, not his feet: the main
 // quest's number, 0 to 9, then the Dragon Palace and the Underworld. Nothing is saved for it.
 const NAMES={lingtai:'Mount Lingtai',palace:'Dragon Palace',underworld:'The Underworld'}   // the others are Flower-Fruit Mountain
 const AREAS=['foothills','peach','bamboo','bamboo','bamboo','lingtai','lingtai','lingtai','frost','frost']
 function area(){
  const cp=db.checkpoint
  if(db.under&&(db.wins>0||db.palace?.step>6)||db.wins===1&&db.palace?.step>6)return 'underworld'   // looking around there in practice doesn't count
  if(db.palace?.step||db.palace?.in)return 'palace'
  if(db.wins>0)return 'frost'          // Havoc is beaten, he is still on the mountain
  if(!cp||cp.fighter)return 'foothills'
  return cp.subzone==='lingtai'?'lingtai':AREAS[cp.wave]||'foothills'
 }
 const place=()=>{const a=area();if(document.body.dataset.area!==a)document.body.dataset.area=a}
 let open=false
 const el=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n}

 function dress(){
  if(run||!panel.querySelector('#idleSpace')||panel.querySelector('.homeGo'))return
  const main=panel.querySelector('button.gold'),title=panel.querySelector('h2'),lines=[...panel.querySelectorAll('p')]
  if(!main||!title)return
  const others=[...panel.querySelectorAll('button')].filter(b=>b!==main)
  const head=el('div','homeTitle'),him=el('div','homeHim'+(formStage===0?' first':'')),go=el('div','homeGo'),more=el('div','homeMore'),mat=el('div','vowMat')
  // The big name is the place he is in. The old text here was the next camp or quest ("Smoldering Foothill"),
  // which read as a wrong place name; the Logbook has the next goal.
  title.textContent=!freeMode&&!mountainReplay&&NAMES[area()]||$('arenaTitle').textContent
  if(!freeMode&&!mountainReplay){
    const kicker=el('span','wvStageKicker','Chapter '+(['I','II','III','IV','V','VI','VII'][db.wins||0]||((db.wins||0)+1))+' · Lv '+((db.wins||0)+1))
    const glyph=el('div','wvStageGlyph','<svg viewBox="0 0 80 24" aria-hidden="true"><path d="M3 14Q16 19 36 17V5H25V11H31 M77 14Q64 19 44 17V5H55V11H49" stroke="#9c5c20" stroke-width="4" fill="none"/></svg>')
    head.append(kicker,title,glyph)
  }else head.append(title)
  him.innerHTML='<img src="'+(formStage===0?'art/home-wukong.webp':WukongForms.portrait(formStage))+'" alt="'+names[formStage]+'">'
  const first=lines.find(p=>/^Demons/.test(p.textContent)),stat=lines[0]
  if(first)go.append(first)
  else if(!freeMode)go.append(el('p','',stat.textContent.replace('♥ ',', ').replace(' max HP',' health').replace('✦ ',', ').replace(/\s+,/g,',').trim()))
  if(freeMode&&/camp fights/.test(main.textContent))main.textContent='Start practice'
  go.append(main)
  if(typeof WVHealthPower!=='undefined'&&!freeMode&&!mountainReplay){
    if(!first)go.querySelector('p')?.remove()
    main.textContent='Play'
    go.classList.add('wvPlay')
    const rows=el('div','wvPower')
    go.prepend(rows)
    window.requestAnimationFrame(()=>window.dispatchEvent(new Event('vow:powerChanged')))
  }
  for(const b of others){
   const w=WAYS.find(w=>b.textContent.startsWith(w[0]))
   if(w)b.innerHTML='<b class=cut>'+w[1]+'</b><small>'+w[2]+'</small>'
   mat.append(b)
  }
  if(!freeMode&&!mountainReplay&&(db.wins>0||db.checkpoint)){
   const b=el('button','','<b class=cut>Unlimited practice</b><small>Any form and level, no XP</small>')
   b.onclick=()=>{open=false;setFree(true)}
   mat.prepend(b)
  }
  panel.replaceChildren(panel.querySelector('#idleSpace'),him,head,go)
  if(go.classList.contains('wvPlay')){
    const scene=document.createElement('div')
    scene.id='wvStone'
    go.before(scene)
    scene.append(head,him)
    const pic=him.querySelector('img')
    function ground(){
      if(!pic.naturalWidth)return
      try{
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=240
        const ctx=canvas.getContext('2d'),scale=240/Math.max(pic.naturalWidth,pic.naturalHeight)
        const w=scale*pic.naturalWidth,h=scale*pic.naturalHeight
        ctx.drawImage(pic,(240-w)/2,(240-h)/2,w,h)
        const pixels=ctx.getImageData(0,0,240,240).data
        let y=239
        for(;y>80;y--){
          let solid=0
          for(let x=0;x<240;x++)if(pixels[4*(y*240+x)+3]>150)solid++
          if(solid>=4)break
        }
        if(y>80)him.style.setProperty('--foot',(239-y)/2.4+'%')
      }catch{}
    }
    pic.addEventListener('load',ground)
    if(pic.complete)ground()
    if(!freeMode)WornGear.stand(pic,formStage)   // in the gear he has on
  }

  if(!mat.children.length)return
  const flip=el('button','hmOpener','More ways to play')
  const backdrop=el('div','hmBackdrop')
  const sheet=el('div','hmSheet')
  sheet.setAttribute('role','dialog')
  sheet.setAttribute('aria-modal','true')
  sheet.setAttribute('aria-label','More ways to play')
  const headRow=el('div','hmHead','<h3>More ways to play</h3><button type="button" class="hmClose" aria-label="Close">✕</button>')
  const closeBtn=headRow.querySelector('.hmClose')
  sheet.append(headRow,mat)
  const onEsc=e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false,true)}}
  const setOpen=(next,restoreFocus)=>{
   open=!!next
   more.classList.toggle('open',open)
   flip.setAttribute('aria-expanded',String(open))
   if(open){
    window.addEventListener('keydown',onEsc)
    window.HomeSounds?.unroll()
    requestAnimationFrame(()=>closeBtn.focus({preventScroll:true}))
   }else{
    window.removeEventListener('keydown',onEsc)
    if(restoreFocus)flip.focus({preventScroll:true})
   }
  }
  flip.onclick=()=>setOpen(!open,false)
  closeBtn.onclick=e=>{e.stopPropagation();setOpen(false,true)}
  backdrop.onclick=e=>{e.stopPropagation();setOpen(false,true)}
  more.append(backdrop,sheet,flip);setOpen(false,false);panel.append(more)
 }
 // ---- The strip behind the clock ----
 // On an iPhone the app starts below the clock (see .strip in home-screen.css). Today and Game rest scrolled down by the
 // height of that strip, so the painting shows behind the clock. #today?strip=62 in the address tries it on a computer.
 const TRY=+(location.search.match(/strip=(\d+)/)||[])[1]||0
 function strip(){
  if(TRY)return TRY
  if(!navigator.standalone||innerWidth>innerHeight)return 0
  const probe=el('div','');probe.style.cssText='position:fixed;height:env(safe-area-inset-top,0px)'
  document.body.append(probe);const room=probe.offsetHeight;probe.remove()
  const gap=screen.height-innerHeight
  return room<1&&gap>=20&&gap<=90?gap:0          // room: this phone already lets the page run up there
 }
 let held=false,wait=0
 function rest(smooth){
  const b=document.body,on=!b.classList.contains('playing')&&(!$('today').hidden||!!panel.querySelector('#idleSpace')),h=on?strip():0
  b.classList.toggle('strip',h>0);b.style.setProperty('--strip',h+'px')
  if(h&&!held&&scrollY<h)scrollTo({top:h,behavior:smooth?'smooth':'instant'})
 }
 const settle=()=>{clearTimeout(wait);wait=setTimeout(()=>rest(true),140)}
 addEventListener('scroll',settle,{passive:true})
 addEventListener('touchstart',()=>{held=true},{passive:true})
 for(const e of ['touchend','touchcancel'])addEventListener(e,ev=>{held=ev.touches.length>0;settle()},{passive:true})
 for(const e of ['hashchange','pageshow','resize'])addEventListener(e,()=>rest())
 // ---- The bamboo unrolls ----
 // As you scroll, the rolled-up end turns and gets thinner the more is open (numbers for home-screen.css).
 const TURN=9,THICK=.4   // pixels of scrolling for a quarter turn; how much thicker the roll is while a lot is still rolled up
 let due=0,shown=null
 function turn(){
  due=0
  const box=$('habits'),mat=box.querySelector('.vowMat');if(!mat||$('today').hidden)return
  const left=Math.max(0,mat.getBoundingClientRect().bottom-innerHeight)
  // One clack for each slat that rolls in or out at the bottom of the screen
  const slats=[...mat.children].filter(n=>n.getBoundingClientRect().bottom<innerHeight).length
  if(shown!==null&&slats!==shown)window.HomeSounds?.slat()
  shown=slats
  box.style.setProperty('--turn',(4-Math.ceil(left/TURN)%4)%4)   // stands still once everything is open
  box.style.setProperty('--thick',(1+THICK*Math.min(1,left/300)).toFixed(3))
 }
 const later=()=>{if(!due)due=requestAnimationFrame(turn)}
 addEventListener('scroll',later,{passive:true});addEventListener('resize',later)
 // Once when the app opens, and each time More ways to play opens
 function unroll(box){
  const mat=box.querySelector('.vowMat');if(!mat)return
  const m=mat.getBoundingClientRect(),over=Math.max(0,m.bottom-innerHeight)   // what lies below the screen stays rolled up
  box.style.setProperty('--over',over+'px');box.style.setProperty('--shut',Math.max(0,m.height-over-70)+'px')
  box.classList.add('unroll');setTimeout(()=>box.classList.remove('unroll'),1100)
 }
 const opened=setInterval(()=>{
  if(document.getElementById('wukongSplash')||$('today').hidden||!$('habits').querySelector('.vowMat'))return
  clearInterval(opened);later();if(!document.hidden){unroll($('habits'));window.HomeSounds?.unroll()}
 },60)
 const was=menu
 menu=function(){
  place();was.apply(this,arguments);dress()
  // Phase 08A: Ensure regular Battle/Walk Paused scroll always has an explicit Return to Home exit while bottom tabs are hidden
  if(run&&!run.ravine&&!mountainReplay&&!panel.querySelector('#idleSpace')&&panel.querySelector('h2')&&!panel.querySelector('#wvPauseHome')){
   const back=el('button','','Return to Home')
   back.id='wvPauseHome';back.type='button'
   back.onclick=()=>{if((run?.travel||run?.hall)&&!freeMode&&typeof saveQuest==='function')saveQuest(run);location.hash='today'}
   panel.append(back)
   panel.querySelector('button.gold')?.focus({preventScroll:true})
  }
  rest()
 }
 const drew=draw
 draw=function(){place();drew.apply(this,arguments);rest()}
 addEventListener('hashchange',()=>{open=false})
 place();dress();rest()
 return {dress,unroll,area}
})()

// WV_HEALTH_POWER_1
;(()=>{
 const style=document.createElement('style')
 style.textContent=`
 #vowHomeHealth.wvFit .vh-goals .vh-line:first-child b{color:#804005;font-weight:800}
 #vowHomeHealth.wvFit .vh-goals .vh-line:first-child i:after{background:linear-gradient(90deg,#ba580e,#ffbe43)}
 #vowHomeHealth.wvRest .vh-stats>div:nth-child(2) b{color:#115638}
 #game #panel:has(.wvPlay) .homeHim{isolation:isolate}
 #game #panel .homeHim:is(.wvRest,.wvFit):after{content:'';position:absolute;inset:-9%;border-radius:50%;z-index:-1;pointer-events:none;background:var(--jade,linear-gradient(transparent,transparent)),var(--ember,linear-gradient(transparent,transparent))}
 #game .homeHim.wvRest{--jade:radial-gradient(ellipse 43% 48% at 43% 52%,#83ffce99,transparent 100%)}
 #game .homeHim.wvFit{--ember:radial-gradient(ellipse 40% 46% at 60% 47%,#ffb02a9c,transparent 100%)}
 #game #panel:has(#idleSpace) .wvPlay>p{display:none}
 #game #panel .wvPower{width:min(100%,406px);margin:auto;text-shadow:none;color:#392413;font:600 14px/1.1 'Loadout Sans',sans-serif}
 .wvPower>div{display:flex;background:url(data:image/webp;base64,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) 7.5% top/6% 100% no-repeat,url(data:image/webp;base64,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) 92.5% top/6% 100% no-repeat,url(art/slat0.png) center top/100% 100% no-repeat;box-sizing:border-box;min-height:clamp(48px,7.4dvh,64px);padding:6px 11%;align-items:center;justify-content:center}
 .wvPower>div>div{flex:1;text-align:center}
 .wvPower>div>div+div{border-left:1px solid #62360f55}
 #panel .wvPower b{display:block;font:700 clamp(20px,3dvh,26px)/1 'Loadout Sans',sans-serif;color:inherit}
 #panel .wvPower .powers{min-height:clamp(44px,6dvh,54px);gap:4px;padding-inline:9%}
 #panel .wvPower .powers span{display:flex;align-items:center;justify-content:center;gap:3px;border-radius:30px;padding:7px 4px;font:600 clamp(10px,3.1vw,13px)/1.1 'Loadout Sans',sans-serif;letter-spacing:0;color:#fff2ca;white-space:nowrap;background:#84420d;flex:0 1 48%}
 #panel .wvPower .powers span.rest{background:#245842}
 #game #panel .wvPower svg{width:1.14em;height:1.14em;flex:none} #game #panel .wvPower svg path{fill:currentColor!important;stroke:none!important}
 body:not(.playing) #game #panel:has(#idleSpace) .homeGo.wvPlay button.gold{background:#153b30!important;color:#fff2d2!important;border:0!important;border-radius:40px!important;box-shadow:none!important;text-shadow:none!important;margin:10px auto 0!important;width:min(58%,234px)!important;min-height:46px!important;height:clamp(46px,6.5dvh,56px)!important;padding:0!important;font:700 20px 'Loadout Sans',sans-serif!important}
 @media(orientation:portrait){
 body:not(.playing) #game #panel:not([hidden]):has(#idleSpace):has(.wvPlay){display:flex!important;flex-direction:column;align-items:center;justify-content:flex-start;box-sizing:border-box;overflow-y:auto;padding:calc(var(--hs-top,0px) + 12px) 0 calc(98px + env(safe-area-inset-bottom,0px))!important}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) :is(.homeTitle,.homeHim,.homeGo,.homeMore){position:relative!important;inset:auto!important;flex:none;transform:none!important;margin:0 auto;box-sizing:border-box;width:min(94%,480px);padding:0}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) .homeTitle{order:-1;margin-bottom:auto}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) .homeTitle h2{font-size:clamp(22px,4.4dvh,40px);margin:0}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) .homeHim{width:min(64vw,29dvh,248px);height:min(64vw,29dvh,248px);margin:6px auto}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) .homeMore{margin-top:4px;height:auto;max-height:none;overflow:visible;background:none}
 body:not(.playing) #game #panel:has(#idleSpace):has(.wvPlay) .homeMore>button{min-height:44px;margin:auto!important}
 }
 `
 document.head.append(style)
 function render(){
  if(typeof WVHealthPower==='undefined')return
  const fit=WVHealthPower.workout(),rest=WVHealthPower.rested()
  for(const e of document.querySelectorAll('#vowHomeHealth,#panel:has(.wvPlay) .homeHim')){
   if(e.classList.contains('wvFit')!==fit)e.classList.toggle('wvFit',fit)
   if(e.classList.contains('wvRest')!==rest)e.classList.toggle('wvRest',rest)
  }
  const rows=document.querySelector('#idleSpace ~ .wvPlay .wvPower')
  if(!rows||!stats)return
  const atk=Math.round(stats.atk*headband('atkMult')*VowFocus.combat(1)*10)/10
  const qi=HabitQi.max(null)
  const id=[stats.hp,atk,qi,fit,rest].join('/')
  if(rows.dataset.snap===id)return
  rows.dataset.snap=id
  const pill=(c,path,text)=>'<span class="'+c+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+text+'</span>'
  rows.innerHTML='<div>'+[[stats.hp,'HP'],[atk,'ATK'],[qi,'QI']].map(([n,k])=>'<div><b>'+n+'</b>'+k+'</div>').join('')+'</div>'+
    (fit||rest?'<div class="powers">'+(fit?pill('fit','M12 1Q23 13 19 19A9 9 0 0 1 4 13L8 7L9 12Q14 8 12 1','Workout · +15% ATK'):'')+(rest?pill('rest','M21 16A10 10 0 0 1 8 3A10 10 0 1 0 21 16','Rested · +15% QI'):'')+'</div>':'')
 }
 window.addEventListener('vow:powerChanged',render)
 document.addEventListener('visibilitychange',render)
 setInterval(()=>{if(!document.hidden&&!document.body.classList.contains('playing'))render()},1000)
})()

// WV_STONE_STAGE
;(()=>{
 const css=document.createElement('style')
 css.textContent=`
 /* WV_STAGE_POLISH */
 body #firstHint{display:none!important}
 #game #panel #wvStone .homeTitle{z-index:5!important}
 #game #panel #wvStone .homeHim{z-index:1}
 #game #panel #wvStone::after{
 content:"";position:absolute;inset:0;z-index:3;pointer-events:none;
 background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-sky-mid,#fff) 44%,var(--v2-tone,#fff) 85%);mix-blend-mode:multiply
 }
 body[data-light=night] #game #panel #wvStone .homeHim img{opacity:1}
 body[data-light=night] #game #panel #wvStone .homeHim{filter:brightness(1.32)}

 body[data-light]:not(.playing) #game:not([hidden]) #panel:not([hidden]):has(#idleSpace):has(#wvStone){
   display:flex!important;flex-direction:column;justify-content:flex-start;align-items:center;box-sizing:border-box;
   overflow:auto!important;padding:0 0 calc(96px + env(safe-area-inset-bottom,0px))!important;
   background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-tone,#fff) 72%),linear-gradient(#f3e9cd 0%,#9da56b 63%,#52623d 82%,#2a402e)!important;
   background-blend-mode:multiply,normal!important
 }
 #game #panel #wvStone{
   position:relative;isolation:isolate;width:100%;flex:0 0 auto;order:-2;
   height:max(292px,calc(100dvh + var(--strip,0px) - 262px - env(safe-area-inset-bottom,0px)));
   background:url(art/wv-stone-stage.jpg) center 82.6%/cover no-repeat;
   background-blend-mode:multiply,normal
 }
 #game #panel #wvStone{-webkit-mask-image:linear-gradient(black 91%,transparent);mask-image:linear-gradient(black 91%,transparent)}
 body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeTitle{
   position:absolute!important;inset:calc(var(--hs-top,0px) + 12px) auto auto 5%!important;width:85%!important;margin:0!important
 }
 body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeHim{
   --foot:2%;--size:min(44vw,21dvh,182px);
   position:absolute!important;inset:auto auto 17.4% 50%!important;
   width:var(--size)!important;height:var(--size)!important;transform:translate(-50%,var(--foot))!important;margin:0!important
 }
 #game #panel #wvStone .homeHim:before{bottom:calc(var(--foot) - 4%)}
 body:not(.playing) #game #panel:has(#wvStone) .homeGo.wvPlay{position:relative!important;inset:auto!important;width:min(87%,352px)!important;margin:max(-5.5dvh,-8vw) auto 0!important;flex:none}
 #game #panel:has(#wvStone) .wvPower>div{min-height:44px;padding-block:4px;font-size:12px}
 #game #panel:has(#wvStone) .wvPower b{font-size:19px}
 #game #panel:has(#wvStone) .wvPower .powers{min-height:39px;gap:3px}
 #game #panel:has(#wvStone) .wvPower .powers span{font-size:clamp(9px,2.85vw,12px);padding:5px 3px}
 body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeGo.wvPlay button.gold{height:44px!important;min-height:44px!important;width:49%!important;font-size:17px!important;margin:18px auto 0!important}
 body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeMore{position:relative!important;inset:auto!important;flex:none;margin:2px auto 0!important}
 body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeMore>button{font-size:14px!important;padding:0 13px!important;min-height:44px!important;height:44px!important;width:auto!important;border-radius:28px!important;margin:auto!important}
 `
 document.head.append(css)
})()

/* WV_RED_PLAY_1 */
;(()=>{
 const style=document.createElement('style')
 style.textContent=`
 body[data-light]:not(.playing) #game:not([hidden]) #panel:not([hidden]):has(#idleSpace):has(#wvStone){
 background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-tone,#fff) 59%),
 linear-gradient(transparent 60%,rgba(21,44,29,.16) 76%,rgba(13,36,26,.35)),
 url(art/home-ui/mountain_extended.jpg) center bottom/cover no-repeat!important;
 background-blend-mode:multiply,normal,normal!important
 }
 #game #panel #wvStone{
 background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-sky-mid,#fff) 44%,var(--v2-tone,#fff) 85%),
 url(art/wv-stone-stage.jpg) center 82.6%/cover no-repeat!important;
 background-blend-mode:multiply,normal!important
 }
 #game #panel #wvStone::after{content:none!important}
 body[data-light] #game #panel #wvStone .homeHim{
 filter:none!important;transition:filter 1s
 }
 body[data-light=sunrise] #game #panel #wvStone .homeHim,
 body[data-light=dusk] #game #panel #wvStone .homeHim{
 filter:sepia(.12) brightness(.95) saturate(1.08)!important
 }
 body[data-light=night] #game #panel #wvStone .homeHim{
 filter:brightness(.84) saturate(.84) drop-shadow(0 0 5px #b5dafa25)!important
 }
 body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeGo.wvPlay button.gold{
 background:transparent url(art/red-brush.webp) center/100% 100% no-repeat!important;
 border-radius:0!important;color:#fff2d2!important;font-family:'Wukong Wei',Georgia,serif!important;font-weight:400!important
 }
/* WV_STAGE_HERO_POLISH_2 */
@keyframes wvStageBreath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.014,1.026)}}
body[data-light]:not(.playing) #game:not([hidden]) #panel:not([hidden]):has(#idleSpace):has(#wvStone){
  background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-tone,#fff) 59%),
  linear-gradient(transparent 54%,rgba(14,29,20,.44) 78%,rgba(10,22,15,.82) 100%),
  url(art/home-ui/mountain_extended.jpg) center bottom/cover no-repeat!important;
  background-blend-mode:multiply,normal,normal!important;
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone{
  height:max(310px,calc(100dvh + var(--strip,0px) - 274px - env(safe-area-inset-bottom,0px)))!important;
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeTitle{
  position:absolute!important;
  top:calc(max(var(--v2-top-pad,0px),env(safe-area-inset-top,0px)) + 18px)!important;
  left:50%!important;right:auto!important;bottom:auto!important;
  transform:translateX(-50%)!important;
  width:min(90%,356px)!important;
  margin:0!important;padding:0!important;
  text-align:center!important;
  display:flex!important;flex-direction:column!important;align-items:center!important;gap:4px!important;
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .wvStageKicker{
  display:block;
  font:700 11px/1.2 'Loadout Sans',system-ui,sans-serif;
  letter-spacing:.18em;text-transform:uppercase;
  color:#5b3d20;
  text-shadow:0 1px 6px rgba(255,248,228,.75);
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeTitle h2{
  text-align:center!important;margin:0!important;padding:0!important;
  font-size:clamp(28px,7.6vw,36px)!important;line-height:1.06!important;
  color:#2d1d10!important;
  text-shadow:0 1px 10px rgba(255,248,228,.72)!important;
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .wvStageGlyph{
  width:56px;height:16px;margin-top:1px;opacity:.92;
  filter:drop-shadow(0 1px 2px rgba(255,248,228,.55));
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .wvStageGlyph svg{
  width:100%;height:100%;display:block;
}
body[data-light=night]:not(.playing) #game #panel:has(#idleSpace) #wvStone .wvStageKicker{
  color:#e8cf94!important;text-shadow:0 1px 5px #081525!important;
}
body[data-light=night]:not(.playing) #game #panel:has(#idleSpace) #wvStone .wvStageGlyph path{
  stroke:#e6b85c!important;
}
body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeHim::after{
  content:"";position:absolute;left:50%;bottom:calc(var(--foot,2%) + 2%);
  transform:translateX(-50%);
  width:52%;height:12%;border-radius:50%;
  background:radial-gradient(ellipse,rgba(24,20,12,.48) 0%,rgba(24,20,12,.18) 55%,transparent 78%);
  pointer-events:none;z-index:-1;
}
body:not(.playing):not([data-anim="off"]) #game #panel:has(#idleSpace) #wvStone .homeHim img{
  transform-origin:50% 94%;
  animation:wvStageBreath 3.2s ease-in-out infinite;
}
/* Him in his own gear (WornGear.stand): three still sheets, feet where the picture's feet were. Tail and wheat swing a little. */
#game #panel #wvStone .homeHim img[hidden]{display:none!important}
#game #panel #wvStone .wornHim{position:absolute;z-index:1;left:50%;bottom:calc(var(--foot,2%) - 5%);height:134%;aspect-ratio:400/620;margin:0;translate:-50% 0}
#game #panel #wvStone .wornHim canvas{position:absolute;inset:0;width:100%;height:100%}
@keyframes wornTail{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(3.5deg)}}
@keyframes wornWheat{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}
body:not(.playing):not([data-anim="off"]) #game #panel #wvStone .wornHim{transform-origin:50% 95%;animation:wvStageBreath 3.2s ease-in-out infinite}
body:not(.playing):not([data-anim="off"]) #game #panel #wvStone .wornTail{animation:wornTail 4.6s ease-in-out infinite}
body:not(.playing):not([data-anim="off"]) #game #panel #wvStone .wornWheat{animation:wornWheat 3.7s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){
  #game #panel #wvStone :is(.wornHim,.wornHim canvas){animation:none!important}
  body:not(.playing) #game #panel:has(#idleSpace) #wvStone .homeHim img{animation:none!important}
}
body:not(.playing) #game #panel:has(#wvStone) .homeGo.wvPlay{
  width:min(calc(100% - 40px),356px)!important;
  margin:8px auto 0!important;
}
#game #panel:has(#wvStone) .wvPower>div{
  min-height:64px!important;padding:14px 12.5%!important;font-size:9.5px!important;line-height:1!important;
  letter-spacing:.08em;text-transform:uppercase;
}
#game #panel:has(#wvStone) .wvPower>div>div{
  display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1px 0;
}
#game #panel:has(#wvStone) .wvPower>div>div+div{
  border-left:1px solid #62360f44;
}
#game #panel:has(#wvStone) .wvPower b{
  font:400 17.5px/1 'Wukong Wei',Georgia,serif!important;
  margin-bottom:2px;
  color:#2b1a0c!important;
}
body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeGo.wvPlay button.gold{
  width:min(84%,286px)!important;
  height:56px!important;min-height:56px!important;
  margin:14px auto 0!important;
  font-size:22px!important;letter-spacing:.05em!important;
  filter:drop-shadow(0 5px 12px rgba(10,22,14,.52))!important;
}
body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeMore{
  margin:6px auto 0!important;
}
body:not(.playing) #game #panel:has(#idleSpace):has(#wvStone) .homeMore>button{
  color:#efe3c4!important;text-shadow:0 1px 4px rgba(0,0,0,.65)!important;
}
/* CoreMotion 3D Parallax on Game Tab Stone Stage */
body:not(.playing):not([data-anim="off"]):not([data-motion="off"]) #game #panel:has(#idleSpace) #wvStone .homeTitle{
  transform:translate3d(calc(-50% + var(--mx,0) * -4px), calc(var(--my,0) * -2.5px), 0)!important;
}
body:not(.playing):not([data-anim="off"]):not([data-motion="off"]) #game #panel:has(#idleSpace) #wvStone .homeHim{
  transform:translate3d(calc(-50% + var(--mx,0) * 3px), calc(var(--foot,2%) + var(--my,0) * 2px), 0)!important;
}
body:not(.playing):not([data-anim="off"]):not([data-motion="off"]) #game #panel:has(#idleSpace) .wvPower>div,
body:not(.playing):not([data-anim="off"]):not([data-motion="off"]) #game #panel:has(#idleSpace) .homeGo.wvPlay button.gold{
  transform:translate3d(calc(var(--mx,0) * 5px), calc(var(--my,0) * 3px), 0)!important;
}
`
 document.head.append(style)
})()
