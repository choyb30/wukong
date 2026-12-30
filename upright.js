// The Home screens stay upright; only the game itself may be turned sideways (Hayden, 2026-12-30).
// iPhone app: tells CapacitorView.swift ('vowTurn') when he is playing, and the phone itself holds the screen upright.
// Website: an iPhone browser gives a page no way to do that, so a cover asks him to turn the phone back.
(()=>{
 // ---- UPRIGHT TUNING ----
 const CHECK_MS=200        // how often it looks whether he is playing
 const PHONE_MAX=520       // a screen whose short side is wider than this is a tablet or computer: never covered
 const WORDS=['Turn your phone upright','The mountain only turns sideways while you play.']

 // Playing = a running game, also while it is paused. The Game tab before Play is still a Home screen.
 // The old East Sea page (dragon_palace.html) has no Today page and is all game.
 function playing(){
  const today=document.getElementById('today'),game=document.getElementById('game')
  if(!today||!game)return true
  return document.body.classList.contains('playing')||!game.hidden&&typeof run!=='undefined'&&!!run
 }
 // A Spirit Road encounter that is under way: covering it would lose it for him.
 const busy=()=>!!document.querySelector('#roadTrial,dialog[open].playing')
 const app=()=>window.webkit?.messageHandlers?.vowTurn
 const phone=()=>Math.min(screen.width,screen.height)<=PHONE_MAX&&matchMedia('(pointer:coarse)').matches
 // Asks the phone, not the page's shape: an open keyboard also makes the page wider than it is tall.
 const sideways=()=>screen.orientation?.type?screen.orientation.type.startsWith('landscape'):Math.abs(window.orientation||0)===90

 let cover,told
 function build(){
  const css=document.createElement('style')
  css.textContent=`
#turnUpright{position:fixed;inset:0;z-index:2147483600;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#efe3c6 var(--hs-pic,none) center/cover no-repeat;color:#2b1d14;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none}
#turnUpright::before{content:'';position:absolute;inset:0;background:#f3e6c8d9}
#turnUpright::backdrop{background:#efe3c6}
#turnUpright>*{position:relative;margin:0}
#turnUpright svg{width:64px;height:64px;overflow:visible}
#turnUpright g{transform-origin:32px 32px;animation:turnUpright 2.6s ease-in-out infinite}
#turnUpright h2{font:400 28px/1.1 'Wukong Wei',Georgia,serif;color:#2b1d14}
#turnUpright p{font:600 16px/1.35 'Loadout Sans',system-ui,sans-serif;color:#5f4526}
@keyframes turnUpright{0%,20%{transform:rotate(90deg)}60%,100%{transform:none}}
@media(prefers-reduced-motion:reduce){#turnUpright g{animation:none}}`
  document.head.append(css)
  // A popover, so it also lies over open dialogs.
  cover=document.createElement('div');cover.id='turnUpright';cover.setAttribute('role','alert');cover.hidden=true
  cover.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="18" y="6" width="28" height="52" rx="5" fill="#f8efd8"/><path d="M28 51h8" stroke="#b3261e"/></g></svg><h2>'+WORDS[0]+'</h2><p>'+WORDS[1]+'</p>'
  if(cover.showPopover)cover.popover='manual'
 }
 function show(on){
  if(!on&&!cover)return
  if(!cover)build()
  if(!on)return cover.remove()
  // An open window makes the rest of the page dead to touch, so the cover goes into the window itself.
  const host=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body
  if(cover.parentNode===host)return
  host.append(cover);cover.hidden=false
  try{cover.showPopover?.()}catch{}
 }
 function check(){
  if(!document.body)return
  const play=playing()
  if(play!==told){
   told=play
   try{app()?.postMessage(play?'game':'home')}catch{}
   // Android, when the game was added to the Home Screen: there the page may hold the screen itself.
   if(!app())try{screen.orientation?.lock?.(play?'any':'portrait')?.catch(()=>{})}catch{}
  }
  show(!play&&!app()&&phone()&&sideways()&&!busy())
 }
 setInterval(check,CHECK_MS)
 for(const n of ['orientationchange','resize','hashchange','pageshow'])addEventListener(n,()=>setTimeout(check))
 screen.orientation?.addEventListener?.('change',check)
 // No pinch zoom on a phone (Safari ignores the page's own "no zoom" setting). Double taps: first rule of style.css.
 if(navigator.maxTouchPoints)addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
 window.Upright={playing,check}
})()
