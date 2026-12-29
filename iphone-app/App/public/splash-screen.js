// Wukong's Vow — WHOOP-Style Floating Crown Launch Animation (Standalone Drop-In)
// Uses ONLY the isolated transparent Golden Circlet Crown (icons/crown-mark.png) floating in nocturnal jade-black.
// Pure 60fps GPU-composited transforms/opacity — zero dependencies, leaves app.js & style.css untouched.
(() => {
 if (document.getElementById('wukongSplash')) return
 if (location.search.includes('nosplash')) return

 const HOLD = location.search.includes('holdsplash')
 const BG = '#0b1611'
 const CROWN = 'icons/crown-mark.png'

 const style = document.createElement('style')
 style.id = 'wukongSplashCSS'
 style.textContent = `
#wukongSplash{
 position:fixed;inset:0;z-index:99999;
 display:flex;flex-direction:column;align-items:center;justify-content:center;
 padding:env(safe-area-inset-top,0px) 24px env(safe-area-inset-bottom,0px);
 background:${BG};
 overflow:hidden;
 touch-action:none;
 user-select:none;-webkit-user-select:none;
 opacity:1;
 will-change:opacity;
 transition:opacity .48s cubic-bezier(.16,1,.3,1);
}
#wukongSplash.out{opacity:0;pointer-events:none}

/* Subtle warm-gold radial bloom behind the floating crown */
#wukongSplash .wsGlow{
 position:absolute;left:50%;top:46%;width:420px;height:300px;
 margin:-150px 0 0 -210px;border-radius:50%;pointer-events:none;
 background:radial-gradient(ellipse at center,rgba(238,192,78,.28) 0%,rgba(44,94,66,.16) 42%,rgba(11,22,17,0) 72%);
 opacity:0;transform:scale(.5);
 will-change:transform,opacity;
 animation:wsGlowIn 1.35s cubic-bezier(.16,1,.3,1) .06s forwards;
}

/* Lockup zooms cleanly forward through the screen on exit (WHOOP signature) */
#wukongSplash .wsStage{
 position:relative;z-index:2;
 display:flex;flex-direction:column;align-items:center;
 will-change:transform,opacity;
 transition:transform .54s cubic-bezier(.22,1,.36,1),opacity .42s ease-out;
}
#wukongSplash.out .wsStage{
 transform:scale(1.22);
 opacity:0;
}

/* Floating Golden Crown + elliptical biometric pulse rings */
#wukongSplash .wsMark{
 position:relative;width:178px;height:92px;
 display:grid;place-items:center;
 will-change:transform,opacity;
 opacity:0;transform:translateY(14px) scale(.72);
 animation:wsMarkIn .92s cubic-bezier(.16,1,.3,1) .04s forwards;
}
#wukongSplash .wsPulseRing{
 position:absolute;left:50%;top:48%;
 width:182px;height:96px;margin:-48px 0 0 -91px;
 border-radius:50%;
 border:1.5px solid rgba(244,204,102,.78);
 opacity:0;transform:scale(.82);pointer-events:none;
 will-change:transform,opacity;
 animation:wsPulseOut 1.35s cubic-bezier(.16,1,.3,1) .26s ${HOLD ? 'infinite' : '1'} forwards;
}
#wukongSplash .wsPulseRing.r2{
 border-color:rgba(138,218,176,.5);
 animation-delay:.56s;
}
#wukongSplash .wsCrownWrap{
 position:relative;width:178px;height:92px;
 filter:drop-shadow(0 12px 26px rgba(0,0,0,.72)) drop-shadow(0 0 22px rgba(240,190,74,.26));
}
#wukongSplash .wsCrownWrap img{
 display:block;width:100%;height:100%;object-fit:contain;
}
/* Metallic light sweep masked strictly to the Golden Crown's silhouette */
#wukongSplash .wsSheenMask{
 position:absolute;inset:0;pointer-events:none;overflow:hidden;
 -webkit-mask-image:url(${CROWN});mask-image:url(${CROWN});
 -webkit-mask-size:contain;mask-size:contain;
 -webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
 -webkit-mask-position:center;mask-position:center;
}
#wukongSplash .wsSheenMask::after{
 content:"";position:absolute;inset:-40% -70%;
 background:linear-gradient(108deg,transparent 39%,rgba(255,252,230,.82) 50%,transparent 61%);
 transform:translateX(-115%);
 will-change:transform;
 animation:wsSweep 1.15s cubic-bezier(.25,.8,.25,1) .34s ${HOLD ? 'infinite' : '1'} forwards;
}

/* Minimalist tracked wordmark contraction */
#wukongSplash .wsWord{
 margin:28px 0 0;padding-left:.22em;
 font:700 clamp(21px,6.1vw,26px)/1 system-ui,-apple-system,"SF Pro Display",sans-serif;
 letter-spacing:.44em;text-transform:uppercase;
 background:linear-gradient(180deg,#fff7d6 0%,#edc162 62%,#c88b2e 100%);
 -webkit-background-clip:text;background-clip:text;color:transparent;
 opacity:0;transform:translateY(10px);
 will-change:transform,opacity,letter-spacing;
 animation:wsWordIn .82s cubic-bezier(.16,1,.3,1) .42s forwards;
}

/* Razor-thin gold accent line drawing from center */
#wukongSplash .wsLine{
 width:64px;height:1.5px;margin-top:14px;border-radius:2px;
 background:linear-gradient(90deg,transparent,#efc262,transparent);
 opacity:0;transform:scaleX(0);
 will-change:transform,opacity;
 animation:wsLineIn .65s cubic-bezier(.16,1,.3,1) .62s forwards;
}

@keyframes wsGlowIn{
 0%{opacity:0;transform:scale(.5)}
 60%{opacity:1;transform:scale(1.05)}
 100%{opacity:.92;transform:scale(1)}
}
@keyframes wsMarkIn{
 0%{opacity:0;transform:translateY(14px) scale(.72)}
 55%{opacity:1;transform:translateY(-3px) scale(1.04)}
 100%{opacity:1;transform:translateY(0) scale(1)}
}
@keyframes wsPulseOut{
 0%{opacity:0;transform:scale(.82)}
 18%{opacity:.82}
 100%{opacity:0;transform:scale(1.78)}
}
@keyframes wsSweep{
 0%{transform:translateX(-115%)}
 100%{transform:translateX(125%)}
}
@keyframes wsWordIn{
 0%{opacity:0;transform:translateY(10px);letter-spacing:.44em}
 100%{opacity:1;transform:translateY(0);letter-spacing:.22em}
}
@keyframes wsLineIn{
 0%{opacity:0;transform:scaleX(0)}
 100%{opacity:.9;transform:scaleX(1)}
}

@media (prefers-reduced-motion:reduce){
 #wukongSplash .wsGlow,#wukongSplash .wsMark,#wukongSplash .wsWord,#wukongSplash .wsLine{
  animation:none!important;opacity:1!important;transform:none!important;letter-spacing:.22em!important;
 }
 #wukongSplash .wsPulseRing,#wukongSplash .wsSheenMask::after{animation:none!important;opacity:0!important}
}
`
 document.head.append(style)

 const el = document.createElement('div')
 el.id = 'wukongSplash'
 el.setAttribute('role', 'status')
 el.setAttribute('aria-label', "Loading Wukong's Vow")
 el.innerHTML = `
  <div class="wsGlow" aria-hidden="true"></div>
  <div class="wsStage">
   <div class="wsMark">
    <div class="wsPulseRing" aria-hidden="true"></div>
    <div class="wsPulseRing r2" aria-hidden="true"></div>
    <div class="wsCrownWrap">
     <img src="${CROWN}" alt="Wukong's Vow golden circlet" decoding="sync" fetchpriority="high">
     <div class="wsSheenMask" aria-hidden="true"></div>
    </div>
   </div>
   <h1 class="wsWord">WUKONG’S VOW</h1>
   <div class="wsLine" aria-hidden="true"></div>
  </div>
 `

 const mount = () => {
  if (!el.isConnected && document.body) document.body.prepend(el)
 }
 if (document.body) mount()
 else document.addEventListener('DOMContentLoaded', mount, { once: true })

 const start = performance.now()
 const MIN_PLAY_MS = 1480
 const MAX_PLAY_MS = 2600
 let done = false

 function exit(immediate = false) {
  if (HOLD && !immediate) return
  if (done) return
  done = true
  const wait = immediate ? 0 : Math.max(0, MIN_PLAY_MS - (performance.now() - start))
  setTimeout(() => {
   el.classList.add('out')
   setTimeout(() => {
    el.remove()
    style.remove()
   }, 540)
  }, wait)
 }

 el.addEventListener('pointerdown', () => {
  if (performance.now() - start > 350) exit(true)
 })

 const crownReady = new Promise(res => {
  const img = el.querySelector('img')
  if (!img || img.complete) return res()
  img.onload = img.onerror = res
 })
 // Quietly decode heavy initial artwork behind the splash so #today paints with zero jank on iPhone
 for (const src of ['art/today-bg.webp', 'art/faces.webp']) {
  const pre = new Image()
  pre.src = src
  pre.decode?.().catch(() => {})
 }
 const pageReady = new Promise(res => {
  if (document.readyState === 'complete') return res()
  window.addEventListener('load', res, { once: true })
 })

 Promise.all([crownReady, pageReady]).then(() => exit(false))
 setTimeout(() => exit(false), MAX_PLAY_MS)
})()
