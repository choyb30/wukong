// The Six-Eared Macaque, Wukong's second mind (Hayden, 2026-12-31). He hides on the tall far mountain of the Home Screen, somewhere else each
// time, and comes one step closer for every missed day in a row; every kept day sends him one step back. After NEAR missed days he sits in
// Wukong's place: two kept vows, then the duel. Nothing in the game may name or explain him before that (Hayden).
// Hayden drew him himself (2027-01-01), the other fight poses are painted from that drawing: don't redraw him. Pictures: tools/mirror/pack.py. The duel's screen is `ambush` in home-ui-v2.js, how he fights is `mirror` in spirit-duel.js.
window.Mirror=(()=>{
 // MIRROR TUNING
 const NEAR=4                         // missed steps until he takes Wukong's place
 const CHANCE=.45,STAY=[14,26],AWAY=[45,110]   // far away: how often he shows up at all, seconds he stays, seconds until another try
 const FIGHT=2,GONE=5,WEAKER=.2       // vows until Wukong can face him, vows that send him off without a duel, health he loses for each vow between
 const FIND=5,PRIZE=50                // copper left behind when he is tapped (once a day), copper for the duel
 const TALL=[1.9,4.7,7.5]             // his height, as a share of the painting's width
 const LINES={
  come:[['???','You already broke it. Just quit.'],['Wukong','Two vows. Then I deal with you.']],
  ready:[['???','Two? You will stop again tomorrow.'],['Wukong','Then come and stop me today.']],
  beaten:[['???','I am not gone. I never am.'],['Wukong','Then watch me keep the next one.']],
  left:[['???','You really kept them.'],['Wukong','Get out of my tree.']]}
 // Places by story area, in hundredths of the painting's width. far = rows of the far mountain: [y, from x, to x], he may be anywhere on them.
 // near is baked into its picture, see tools/mirror/near.json (the same numbers).
 const SPOTS={
  foothills:{far:[[28,74,86],[33,72,87],[44,70,87]],mid:[[60,68.6],[75.5,64.5]],near:[84,79,17]},
  peach:{far:[[50,60,68],[54,54,88],[60,54,86]],mid:[[28,54.5],[63,65.5]],near:[83,80,17]},
  bamboo:{far:[[31,51,58],[38,51,78],[55,52,78]],mid:[[26,60.5],[64,77.5]],near:[78,72,17]},
  lingtai:{far:[[22,75,79],[26,72,83],[31,70,86]],mid:[[72.5,42],[72,60]],near:[78,86.5,17]},
  frost:{far:[[33,69,73],[38,67,76],[47,62,80]],mid:[[25,56.5],[70,63]],near:[86,69.5,15]},
  palace:{far:[[42,68,82],[52,62,88]],mid:[[80.5,43.5],[75,53.5]],near:[87,66.5,15]},
  underworld:{far:[[16,73,79],[28,72,86],[42,72,85]],mid:[[49,69],[82.5,49.5]],near:[84,85,14]}}
 // ---- end of tuning ----
 const today=$('today'),stage=$('v2Stage'),body=document.body,ART='art/mirror/',W=635,H=700,FOOT=[.59,.975],BODY=671
 const none={steps:()=>0};if(!today||!stage)return none
 const wanted=/[?&]mirror=([0-5])\b/.exec(location.search)?.[1],demo=wanted===undefined?-1:+wanted   // ?mirror=0 to 5 shows each step, nothing is saved
 const save=()=>{if(demo<0)persist()}
  // Only days from now on count. Asked each time: a restored backup may come without it.
 const me=demo<0?()=>{if(!db.mirror){db.mirror={from:key()};save()}return db.mirror}:(m=>()=>m)({from:key(),...(demo>3?{here:key(),met:true}:{})})
 if(demo===4)delete me().met
 me()
 const still=()=>body.dataset.anim==='off'||body.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches

 function steps(){
  if(demo>=0)return Math.min(NEAR,demo)
  const from=me().from;let c=0,i=0
  while(i<90&&key(i+1)>=from)i++
  for(;i>0;i--){const k=key(i);if(db.days[k]?.done?.length)c=Math.max(0,c-1);else if(!vowExcused(k))c=Math.min(NEAR,c+1)}
  return db.days[key()]?.done?.length?Math.max(0,c-1):c
 }
 const vows=()=>demo===5?FIGHT:Object.entries(db.days).reduce((n,[k,d])=>k>=me().here?n+d.done.length:n,0)

 const css=document.createElement('style')
 css.textContent=`
#mirrorFar{--mx:inherit;--my:inherit;position:absolute;inset:-24px;width:auto!important;max-width:none!important;margin:0!important;z-index:-2;overflow:hidden;pointer-events:none;transform:translate3d(calc(var(--mx,0)*-9px),calc(var(--my,0)*-6px),0) scale(1.06)} /* moves exactly like the painting, #today::before */
#mirrorFar>div{position:absolute;inset:0 0 auto;aspect-ratio:1}
.mirrorHim{position:absolute;aspect-ratio:${W}/${H};translate:${-FOOT[0]*100}% ${-FOOT[1]*100}%;opacity:0;transition:opacity 1.2s}
.mirrorHim.on{opacity:1}
.mirrorHim i{position:absolute;inset:0;background:center/100% 100% no-repeat}
.mirrorHim .mTail{transform-origin:74% 69%;animation:mirrorTail 5.5s ease-in-out infinite}
.mirrorHim .mEye{inset:auto;width:4.6%;height:1.8%;top:18%;border-radius:50%;background:#e8541c;animation:mirrorBlink 6s infinite}
.mirrorHim.far .mEye{width:6%;height:3.4%;top:17.2%}
.mirrorHim.gone{opacity:0;transform:translateY(-10%) scale(1.12);filter:blur(5px);transition:opacity .55s,transform .7s,filter .5s}
.mirrorHim.far.gone{filter:blur(1px)}
@keyframes mirrorTail{0%,62%,100%{transform:none}70%{transform:rotate(-6deg)}78%{transform:rotate(4deg)}86%{transform:rotate(-2deg)}}
@keyframes mirrorBlink{0%,93%,100%{transform:none}96%{transform:scaleY(.1)}}
body:is([data-anim=off],[data-motion=off]) .mirrorHim *{animation:none}
[data-light=dusk] .mirrorHim .mArt{filter:sepia(.2) brightness(.92)}[data-light=night] .mirrorHim .mArt{filter:brightness(.66) saturate(.8)}
body.playing #mirrorFar{display:none}
body.mirror-here #v2Stage :is(#v2Movie,#v2PineTree,#v2StaticForm,.v2-companion,.v2-dragon-companion){visibility:hidden}
body.mirror-here .wvBubble{visibility:hidden!important}
#mirrorTree{position:absolute;z-index:1;left:-13.5%;bottom:1.5%;width:113%;max-width:none;height:auto;pointer-events:none}  /* the same place as in Wukong's films */
[data-light=sunrise] #mirrorTree{filter:sepia(.16) saturate(1.14)}[data-light=dusk] #mirrorTree{filter:sepia(.26) saturate(1.12) brightness(.94)}[data-light=night] #mirrorTree{filter:brightness(.58) saturate(.78) hue-rotate(12deg)}
#mirrorSeat{position:absolute;z-index:3;left:27%;bottom:26.5%;width:41%;aspect-ratio:${W}/${H};pointer-events:none}
#mirrorSeat .mirrorHim{left:${FOOT[0]*100}%;top:${FOOT[1]*100}%;width:100%}
#mirrorSay{position:absolute;z-index:6;right:12px;bottom:10px;box-sizing:border-box;width:min(300px,45%);padding:11px 16px 12px;text-align:center;background:#f3e6c8;color:#2b1d14;border:1.5px solid #8a6a3c;border-radius:14px;box-shadow:0 4px 14px #0005;pointer-events:auto}
#mirrorSay b{display:block;font:400 18px/1.2 'Wukong Wei',Georgia,serif;color:#b3261e}#mirrorSay.wukong b{color:#3f5b3c}
#mirrorSay span{display:block;margin-top:3px;font:600 16px/1.3 'Loadout Sans',system-ui,sans-serif;color:#2b1d14}
#today #mirrorFace{position:absolute;z-index:6;left:50%;bottom:6px;transform:translateX(-50%);width:auto;min-width:190px;min-height:50px;margin:0;padding:12px 32px;border:0;border-radius:0;box-shadow:none;background:url(art/red-brush.webp) center/100% 100% no-repeat;color:#fff6de;font:400 19px/1.1 'Wukong Wei',Georgia,serif;pointer-events:auto}
#today #mirrorFace[hidden]{display:none}`
 const far=document.createElement('div');far.id='mirrorFar';far.setAttribute('aria-hidden','true');far.innerHTML='<div></div>'
 let him=null,timer=0,shown='',tapped='',lastSpot=null
 const area=()=>SPOTS[body.dataset.v2Area]?body.dataset.v2Area:'foothills'
 const home=()=>!document.hidden&&!today.hidden&&!body.classList.contains('playing')&&!window.TrainingGrounds?.on
 const free=()=>home()&&!document.querySelector('dialog[open],#wukongGuide,#wukongSplash,#vowSheet:not([hidden]),#vtCard,#mirrorSay')
 function figure(eyes=true){
  const e=document.createElement('div');e.className='mirrorHim'
  e.innerHTML='<i class="mArt mTail" style="background-image:url('+ART+'tail.webp)"></i><i class="mArt" style="background-image:url('+ART+'body.webp)"></i>'+(eyes?'<i class=mEye style="left:18%"></i><i class=mEye style="left:24%"></i>':'')
  return e
 }
 function place(e,x,y,h){e.style.left=x+'%';e.style.top=y+'%';e.style.width=h/BODY*W+'%'}
 // Anything on the screen that would cover him there: words, buttons, the phone's own bar.
 function covered(e){
  const r=e.getBoundingClientRect(),top=parseFloat(getComputedStyle(body).getPropertyValue('--v2-top-pad'))||0
  if(r.top<Math.max(6,top)||r.right>innerWidth-4)return true
  const hit=q=>q.width&&r.left<q.right+2&&r.right>q.left-2&&r.top<q.bottom+2&&r.bottom>q.top-2,line=document.createRange()
  if([...document.querySelectorAll('#wvCog,#wvHomeBreeze,#v2ReminderPill:not([hidden]),.wvBubble')].some(b=>hit(b.getBoundingClientRect())))return true
  const words=document.createTreeWalker($('v2Hero'),NodeFilter.SHOW_TEXT)            // the words themselves, their boxes are far wider
  while(words.nextNode()){if(!words.currentNode.data.trim())continue;line.selectNodeContents(words.currentNode);if([...line.getClientRects()].some(hit))return true}
  return false
 }
 function anywhere(rows){   // a random point between the rows
  const y=rows[0][0]+Math.random()*(rows.at(-1)[0]-rows[0][0]),i=Math.max(1,rows.findIndex(r=>r[0]>=y)),[a,b]=[rows[i-1],rows[i]],u=(y-a[0])/(b[0]-a[0])
  const l=a[1]+(b[1]-a[1])*u,r=a[2]+(b[2]-a[2])*u;return [l+Math.random()*(r-l),y]
 }
 function clear(){clearTimeout(timer);timer=0;him?.remove();him=null}
 function vanish(){if(!him)return;const e=him;him=null;e.classList.add('gone');setTimeout(()=>e.remove(),800)}
 const secs=([a,b])=>(a+Math.random()*(b-a))*1e3
 function hide(){                                                    // no missed days: now and then, somewhere on the mountain
  clearTimeout(timer)
  if(!home()){timer=setTimeout(hide,5e3);return}
  const s=SPOTS[area()],e=figure();e.classList.add('far');far.firstChild.append(e)
  let ok=false
  for(let n=0;n<40&&!ok;n++){
   const [x,y]=anywhere(s.far);place(e,x,y,TALL[0]);ok=!covered(e)&&!(lastSpot&&Math.hypot(x-lastSpot[0],y-lastSpot[1])<4)
   if(ok)lastSpot=[x,y]
  }
  if(!ok){e.remove();timer=setTimeout(hide,secs(AWAY));return}
  him=e;requestAnimationFrame(()=>e.classList.add('on'))
  timer=setTimeout(()=>{vanish();timer=setTimeout(again,secs(AWAY))},secs(STAY))
 }
 const again=()=>{Math.random()<CHANCE||demo===0?hide():timer=setTimeout(again,secs(AWAY))}
 function update(){
  if(body.classList.contains('playing')||window.TrainingGrounds?.on){if(shown){clear();shown='';leaveSeat()}return}
  let c=steps();const m=me()
  if(c>=NEAR&&!m.here){m.here=key();save()}
  if(m.here)c=NEAR
  const now=c+area();if(now!==shown){
   clear();shown=now;if(!css.isConnected)document.head.append(css);if(!far.isConnected)today.append(far)
   if(c<NEAR)leaveSeat()
   if(c===0)timer=setTimeout(again,demo===0?600:secs([4,20]))
   else if(c<NEAR&&tapped!==key()+c){
    const s=SPOTS[area()]
    if(c<3){him=figure();const [x,y]=s.mid[c-1];place(him,x,y,TALL[c])}
    else{him=figure(false);him.innerHTML='<i class=mArt style="background-image:url('+ART+'near-'+area()+'.webp)"></i>';place(him,...s.near)}
    far.firstChild.append(him);const e=him;requestAnimationFrame(()=>e.classList.add('on'))
   }
  }
  if(c===NEAR)sit()
 }
 // Tapped: he is gone in a puff of smoke, and something small lies there. No word about who it was.
 today.addEventListener('click',e=>{
  if(!him||e.target.closest('button,a,input,[role=button],dialog'))return
  const r=him.getBoundingClientRect(),pad=Math.max(6,(44-r.width)/2)
  if(e.clientX<r.left-pad||e.clientX>r.right+pad||e.clientY<r.top-pad||e.clientY>r.bottom+pad)return
  e.stopPropagation();vanish();clearTimeout(timer);const c=steps();tapped=key()+c;if(c===0)timer=setTimeout(again,secs(AWAY)*2)
  window.dispatchEvent(new CustomEvent('vow:tap',{detail:'dodge'}))
  if(me().find!==key()){me().find=key();if(demo<0){db.satchel.copper+=FIND;save();walletView()}setTimeout(()=>graceToast('Something was left behind  ·  +'+FIND+' copper'),700)}
 },true)

 // ---- the encounter ----
 let seat=null,tree=null,face=null,talking=false
 function leaveSeat(){if(!seat)return;seat.remove();tree.remove();face.remove();$('mirrorSay')?.remove();seat=face=null;talking=false;body.classList.remove('mirror-here')}
 function say(lines,then){
  talking=true;let i=0;const box=document.createElement('div');box.id='mirrorSay';box.setAttribute('role','button');box.tabIndex=0
  const show=()=>{const [who,text]=lines[i];box.className=who==='Wukong'?'wukong':'';box.innerHTML='<b>'+who+'</b><span>'+text+'</span>'}
  box.onclick=e=>{e.stopPropagation();if(++i<lines.length)show();else{box.remove();talking=false;then?.()}}
  box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box.click()}}
  show();$('v2Hero').append(box)
 }
 function sit(){
  if(!seat){
   tree=document.createElement('img');tree.id='mirrorTree';tree.alt='';stage.append(tree)   // the films bring their tree along, without Wukong there is none
   seat=document.createElement('div');seat.id='mirrorSeat';const e=figure(false);seat.append(e);stage.append(seat)
   face=document.createElement('button');face.type='button';face.id='mirrorFace';face.textContent='Face him';face.hidden=true;face.onclick=fight;$('v2Hero').append(face)
   body.classList.add('mirror-here');requestAnimationFrame(()=>e.classList.add('on'))
  }
  const a=area(),src=a==='foothills'?ART+'tree.webp':'art/home-ui/trees/tree-'+a+'.webp';if(tree.getAttribute('src')!==src)tree.src=src
  talk()
 }
 function talk(){
  if(!seat||talking)return
  if(!free()){clearTimeout(timer);timer=setTimeout(talk,700);return}
  const m=me(),n=vows()
  if(!m.met)return say(LINES.come,()=>{m.met=true;save();talk()})
  if(n>=GONE)return say(LINES.left,()=>gone(0))
  if(n>=FIGHT&&!m.ready)return say(LINES.ready,()=>{m.ready=true;save();talk()})
  face.hidden=n<FIGHT
 }
 function gone(coins){
  const e=seat?.firstChild;e?.classList.add('gone');face.hidden=true
  setTimeout(()=>{
   if(demo<0){db.mirror={from:key(),find:key()};if(coins)db.satchel.copper+=coins;save();walletView()}
   else{leaveSeat();return}
   shown='';update()
   if(coins)graceToast('Your place is yours again  ·  +'+coins+' copper')
  },800)
 }
 function fight(){
  if(!window.MirrorDuel)return gone(0)                               // the road's save can't be read: never stuck with him
  window.MirrorDuel({weak:Math.max(.4,1-WEAKER*(vows()-FIGHT)),won(){say(LINES.beaten,()=>gone(PRIZE))}})
 }

 const oldDraw=draw;draw=function(){const v=oldDraw.apply(this,arguments);update();return v}
 new MutationObserver(update).observe(body,{attributes:true,attributeFilter:['data-v2-area','class']})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
 update()
 return {steps,SPOTS,NEAR,hide}
})()
