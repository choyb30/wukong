// Wukong's Vow: the opening for new players. Three screens, played once, before the first visit to Today.
//   1 the hook, 2 pick three habits, 3 tick one and watch the headband loosen, then straight into the game.
// Replay it from Settings > View tutorial. A replay is only a demo: it never changes habits or ticks.
// The short tips that come up later, during play, are in first-tips.js.
(() => {
  if (window.WukongOnboarding) return

  // OPENING TUNING · the habits on offer, how many to pick, and seconds each form is shown.
  const PICK = 3
  const FORM_SECONDS = 1.5
  const HABITS = [['Drink water', 'body'], ['Exercise', 'body'], ['Read 10 pages', 'mind'], ['Plan my day', 'mind'], ['Meditate', 'spirit'], ['Sleep on time', 'spirit']] // [name, pillar]
  const PILLAR_INFO = {
    body: { label: 'Body', gain: '+HP & Armour' },
    mind: { label: 'Mind', gain: '+Crit & Damage' },
    spirit: { label: 'Spirit', gain: '+Extra Heals' }
  }
  const PORTRAITS = ['awakening', 'second', 'third', 'fourth', 'monkeyking']

  const STORAGE_KEY = 'wukong25_onboarding_v1'
  const PAGES = 3
  const still = matchMedia('(prefers-reduced-motion: reduce)')

  // The look of the Home Screen (home-screen.css has the colours): its painting, one title, habits on bamboo.
  const CSS = `
#wukongGuide{--og-him:min(340px,42dvh);--og-pose:min(290px,33dvh);--og-slat:58px;--og-name:23px;   /* Wukong on screen 1 and 3, a bamboo slat, the words on it */
 position:fixed;inset:0;z-index:99990;overflow-y:auto;overscroll-behavior:contain;background:linear-gradient(#f7e3b8f0,#f7e3b899 24%,transparent 44%,transparent 60%,var(--hs-ground) 94%),url("art/opening-scene.webp") 56% 0/cover no-repeat var(--hs-ground);color:var(--hs-ink);font:500 17px/1.3 var(--hs-text);opacity:0;transition:opacity .34s;-webkit-tap-highlight-color:transparent}
#wukongGuide.open{opacity:1}
#wukongGuide.closing{pointer-events:none}
#wukongGuide *{box-sizing:border-box}
#wukongGuide .wgPage{min-height:100%;width:100%;max-width:460px;margin:0 auto;display:flex;flex-direction:column;padding:max(10px,env(safe-area-inset-top,0px)) 18px max(20px,env(safe-area-inset-bottom,0px))}
#wukongGuide .wgTop{display:flex;align-items:center;justify-content:space-between;min-height:44px;flex:none}
#wukongGuide .wgStep{display:flex;gap:7px}
#wukongGuide .wgStep i{width:22px;height:4px;border-radius:60% 30% 70% 20%/90% 60% 80% 50%;background:#2b1d1440}
#wukongGuide .wgStep i.on{background:var(--hs-ink)}
#wukongGuide button{margin:0;border:0;box-shadow:none;text-shadow:none;cursor:pointer}
#wukongGuide button:focus-visible{outline:2px solid var(--hs-ink);outline-offset:-3px}
#wukongGuide .wgLink{min-height:44px;padding:0 4px;background:none;color:var(--hs-ink);font:500 17px/1 var(--hs-text);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
#wukongGuide h2,#wukongGuide .wgGain{margin:6px 0 0;font:400 clamp(36px,11vw,46px)/1.02 var(--hs-title);letter-spacing:0;color:inherit;text-align:left;text-shadow:none;text-wrap:balance;outline:0}
#wukongGuide .wgSub{margin:6px 0 0;color:inherit;font:500 17px/1.3 var(--hs-text);text-align:left;text-wrap:pretty}
#wukongGuide .wgFoot{flex:none;order:4;display:flex;flex-direction:column;justify-content:flex-end;min-height:92px;padding-top:14px;text-align:center}
#wukongGuide .wgList~.wgFoot{margin-top:auto}
#wukongGuide .wgHero~.wgFoot{margin-top:0}   /* the page does not jump when the button comes */
#wukongGuide .wgFoot .wgLink{color:var(--hs-on)}
#wukongGuide .wgMain{display:block;width:100%;height:78px;padding:3px 8px 0;background:url(art/red-brush.webp) center/100% 100% no-repeat;color:var(--hs-on);font:400 29px/1 var(--hs-title)}
#wukongGuide .wgMain:active{transform:scale(.98)}
#wukongGuide .wgMain:disabled{background:none;color:var(--hs-on);opacity:1;cursor:default}

#wukongGuide .wgForms,#wukongGuide .wgHero{position:relative;flex:none;margin:auto auto 0;width:var(--og-him);height:var(--og-him)}
#wukongGuide .wgHero{width:var(--og-pose);height:var(--og-pose);margin-top:auto}
#wukongGuide :is(.wgForms,.wgHero)::before{content:"";position:absolute;left:22%;width:58%;bottom:-2%;height:10%;border-radius:50%;background:radial-gradient(#070a03d0,#070a0370 45%,transparent 72%)}
#wukongGuide .wgForms img{position:absolute;left:-5.55%;bottom:0;width:111.1%;height:100%;max-width:none;opacity:0;transition:opacity .5s}
#wukongGuide .wgForms img.on{opacity:1}
#wukongGuide .wgForm{margin:10px 0 0;text-align:center;color:var(--hs-on);font:400 23px/1.15 var(--hs-title);text-shadow:0 1px 4px #000c}
#wukongGuide .wgLoop{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0 2px}
#wukongGuide .wgLoopItem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 5px 7px;border-radius:5px 7px 4px 8px;background:rgba(246,233,198,.92);border:1.6px solid #33200f;box-shadow:0 2px 6px rgba(14,22,12,.25);text-align:center}
#wukongGuide .wgLoopItem svg{width:17px;height:17px;stroke:#7a3819;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
#wukongGuide .wgLoopItem b{display:block;font:400 14.5px/1.1 var(--hs-title);color:#33200f;letter-spacing:0}
#wukongGuide .wgLoopItem small{display:block;font:500 11.5px/1.2 var(--hs-text);color:#5f4526;letter-spacing:0;text-transform:none}
#wukongGuide .wgPose{position:relative;height:100%;aspect-ratio:1;background:url("art/opening-poses.webp") 0 0/400% 100% no-repeat}
#wukongGuide .wgSay{order:0;min-height:118px}
#wukongGuide .wgSay :is(h2,.wgGain){font-size:clamp(32px,9.6vw,44px)}
#wukongGuide .wgHero{order:1}

/* The habits: one bamboo scroll, a slat each; a brush tick on a picked one, the red seal on a kept one */
#wukongGuide .wgList{order:2;position:relative;flex:none;display:grid;margin:14px -11px 0}
#wukongGuide .wgHero~.wgList{margin-top:10px}
#wukongGuide .wgList::after{content:"";height:0;padding-bottom:min(11.6%,54px);margin-top:-2px;background:url(art/slat-roll.webp) 0 0/100% 400% no-repeat}
#wukongGuide .wgRow{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:9px;width:100%;min-height:var(--og-slat);padding:10px calc(12.5% + 44px) 10px calc(9.2% + 14px);border-radius:0;background:url(art/slat0.png) 0 0/100% 100% no-repeat;--seal:url(art/home-seal0.webp);--turn:-9deg;text-align:left}
#wukongGuide .wgRow:nth-child(4n+2){background-image:url(art/slat1.png)}
#wukongGuide .wgRow:nth-child(4n+3){background-image:url(art/slat2.png)}
#wukongGuide .wgRow:nth-child(4n){background-image:url(art/slat3.png)}
#wukongGuide .wgRow:nth-child(5n+2){--seal:url(art/home-seal1.webp);--turn:5deg}
#wukongGuide .wgRow:nth-child(5n+3){--seal:url(art/home-seal2.webp);--turn:-3deg}
#wukongGuide .wgRow:nth-child(5n+4){--seal:url(art/home-seal3.webp);--turn:10deg}
#wukongGuide .wgRow:nth-child(5n+5){--seal:url(art/home-seal4.webp);--turn:-6deg}
#wukongGuide .wgPic{flex:none;width:30px;height:30px;object-fit:contain;opacity:.92;pointer-events:none;filter:none}
#wukongGuide .wgTxt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#wukongGuide .wgRow span{font:400 var(--og-name)/1.08 var(--hs-title);color:var(--hs-slip)}
#wukongGuide .wgRow small{display:block;font:600 12.5px/1.15 var(--hs-text);color:var(--hs-slipsoft);letter-spacing:0;text-transform:none}
#wukongGuide .wgRow::before,#wukongGuide .wgRow::after{content:"";position:absolute;z-index:1;top:0;bottom:-7px;left:calc(9.2% - 11px);width:22px;background:url(art/slat-rope0.webp) 0 0/100% 100%}
#wukongGuide .wgRow::after{left:auto;right:calc(12.5% - 11px);background-image:url(art/slat-rope1.webp)}
#wukongGuide .wgRow:nth-child(2n)::before{background-image:url(art/slat-rope3.webp)}
#wukongGuide .wgRow:nth-child(2n)::after{background-image:url(art/slat-rope2.webp)}
#wukongGuide .wgRow:first-child::before{background-image:url(art/slat-bow0.webp)}
#wukongGuide .wgRow:first-child::after{background-image:url(art/slat-bow1.webp)}
#wukongGuide .wgRow i{position:absolute;right:calc(12.5% + 10px);top:50%;width:26px;height:26px;margin-top:-13px;background:var(--seal) center/contain no-repeat;transform:rotate(var(--turn));opacity:0}
#wukongGuide .wgRow[data-pick] i{width:30px;height:26px;margin-top:-13px;background:url(art/opening-tick.webp) center/contain no-repeat;transform:none}   /* picked: a brush tick. The seal is only for done */
#wukongGuide .wgRow[data-pick][aria-pressed=true] i{opacity:1;animation:wgTick .28s ease-out}
@keyframes wgTick{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
#wukongGuide .wgRow[data-tick][aria-pressed=true] i{opacity:1;animation:sealDown .2s cubic-bezier(.3,0,.8,1)}
#wukongGuide .wgRow:disabled{opacity:1}
#wukongGuide .wgRow:disabled span{opacity:.5}

@media (max-height:700px){#wukongGuide{--og-him:min(260px,33dvh);--og-slat:50px;--og-name:20px;--og-pose:28dvh}#wukongGuide h2,#wukongGuide .wgGain{font-size:32px}#wukongGuide .wgMain{height:64px;font-size:25px}#wukongGuide .wgFoot{min-height:72px;padding-top:8px}#wukongGuide .wgSay{min-height:94px}#wukongGuide .wgList{margin-top:10px}#wukongGuide .wgLoop{margin-top:8px}#wukongGuide .wgLoopItem{padding:7px 4px}#wukongGuide .wgPic{width:26px;height:26px}}
@media (orientation:landscape) and (max-height:500px){#wukongGuide{--og-him:150px;--og-pose:140px;background-attachment:local}#wukongGuide .wgPage{max-width:560px}#wukongGuide .wgForm{margin-top:6px}}
@media (min-aspect-ratio:1){#wukongGuide{background-position:50% 74%}#wukongGuide .wgMain{max-width:380px;margin-inline:auto}}
@media (prefers-reduced-motion:reduce){#wukongGuide,#wukongGuide *{transition:none!important;animation:none!important}}
`

  let root = null, page = 0, demo = false, picks = [], ticked = [], timers = [], prevOverflow = ''

  const stop = () => { timers.forEach(clearTimeout); timers = [] }
  const later = (fn, ms) => timers.push(setTimeout(fn, ms))
  const store = (fn, fallback) => { try { return fn() } catch { return fallback } }
  const hasSeen = () => store(() => localStorage.getItem(STORAGE_KEY) === 'done', false)
  const markSeen = () => store(() => localStorage.setItem(STORAGE_KEY, 'done'))

  function hasExistingProgress() {
    if (db.wins > 0 || db.fighter || db.ravine?.step || db.ravine?.done) return true
    if (db.checkpoint && (db.checkpoint.wave > 0 || db.checkpoint.level > 0)) return true
    return Object.values(db.days).some(d => d.done.length || d.log.some(v => v > 0))
  }
  // Only a player who still has the starter habits, untouched, gets their list replaced.
  const mayWrite = () => !hasExistingProgress() && String(db.tasks) === String(freshSave().tasks)

  function shouldAutoOpen() {
    const q = new URLSearchParams(location.search)
    if (q.has('notutorial')) return false
    if (q.has('tutorial') || q.has('onboarding')) return true
    if (navigator.webdriver) return false
    return ['', '#today'].includes(location.hash.toLowerCase()) && !hasSeen() && !hasExistingProgress()
  }

  // ----- Screens -----
  const row = (kind, title, pillar = '', extra = '') => {
    const info = PILLAR_INFO[pillar]
    const pic = info ? `<img class="wgPic" src="art/pillar-${pillar}.webp" alt="${info.label}">` : ''
    const sub = info ? `<small>${info.label} · ${info.gain}</small>` : ''
    return `<button type="button" class="wgRow" data-${kind}="${title}"${extra}>${pic}<span class="wgTxt"><span>${title}</span>${sub}</span><i></i></button>`
  }

  const hook = () => `
    <h2 tabindex="-1">Your habits make Wukong stronger</h2>
    <div class="wgForms" aria-hidden="true">${PORTRAITS.map(n => `<img src="art/opening-wukong-${n}.webp" alt="">`).join('')}</div>
    <div class="wgForm" aria-hidden="true"></div>
    <div class="wgLoop" aria-label="Three pillars of the journey">
      <div class="wgLoopItem">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11L12 3 22 11M5 10V21H10V15H14V21H19V10"/></svg>
        <b>Vows &amp; Focus</b>
        <small>Power up Wukong</small>
      </div>
      <div class="wgLoopItem">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 18.8L18.8 2.8A1.7 1.7 0 0 1 21.2 5.2L5.2 21.2A1.7 1.7 0 0 1 2.8 18.8ZM5.4 15L9 18.6M15 5.4L18.6 9"/></svg>
        <b>Mountain</b>
        <small>Fight &amp; evolve</small>
      </div>
      <div class="wgLoopItem">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 21C5.5 16 11 15 10.5 11.2C10 8.2 7.5 6.8 10 3M20.5 21C19 16 15.5 14.8 15 11.2C14.6 8.2 12.6 6.8 14 3M12 19.8L12.4 17.2M12.8 14.1L12.7 11.8"/></svg>
        <b>Spirit Road</b>
        <small>Walk for companions</small>
      </div>
    </div>
    <div class="wgFoot"><button type="button" class="wgMain" data-act="next">Start</button></div>`

  const choose = () => `
    <h2 tabindex="-1">Pick ${PICK} habits</h2>
    <p class="wgSub">Each vow trains Body (HP), Mind (Damage), or Spirit (Heals).</p>
    <div class="wgList">${HABITS.map(([t, pillar]) => row('pick', t, pillar, ` data-pillar="${pillar}"`)).join('')}</div>
    <div class="wgFoot"><button type="button" class="wgMain" data-act="next"></button></div>`

  const tick = () => `
    <div class="wgHero" aria-hidden="true"><div class="wgPose"></div></div>
    <div class="wgSay" aria-live="polite"></div>
    <div class="wgList">${picks.map(p => row('tick', p.title, p.pillar)).join('')}</div>
    <div class="wgFoot"></div>`

  function show(n) {
    stop()
    page = Math.max(0, Math.min(PAGES - 1, Number(n) || 0))
    if (page === 2 && picks.length < PICK) page = 1
    root.innerHTML = `<div class="wgPage"><div class="wgTop"><span class="wgStep" role="img" aria-label="Screen ${page + 1} of ${PAGES}">${
      Array.from({ length: PAGES }, (_, i) => `<i class="${i <= page ? 'on' : ''}"></i>`).join('')}</span>${
      page === 2 ? '' : `<button type="button" class="wgLink" data-act="skip">${demo ? 'Close' : 'Skip'}</button>`}</div>${[hook, choose, tick][page]()}</div>`
    root.scrollTop = 0
    if (page === 0) playForms()
    if (page === 1) paintPicks()
    if (page === 2) { pose('worried'); paintTicks() }
    root.querySelector('h2')?.focus({ preventScroll: true })
  }

  function playForms() {
    const imgs = [...root.querySelectorAll('.wgForms img')], label = root.querySelector('.wgForm')
    const step = i => {
      imgs.forEach((el, k) => el.classList.toggle('on', k === i))
      label.textContent = names[i]
      if (!still.matches) later(() => step((i + 1) % imgs.length), (i === imgs.length - 1 ? 2 : 1) * FORM_SECONDS * 1000)
    }
    step(still.matches ? imgs.length - 1 : 0)
  }

  function paintPicks() {
    const left = PICK - picks.length, next = root.querySelector('.wgMain')
    for (const b of root.querySelectorAll('.wgRow')) {
      const on = picks.some(p => p.title === b.dataset.pick)
      b.setAttribute('aria-pressed', on)
      b.disabled = !on && !left
    }
    next.disabled = left > 0
    next.textContent = left ? `${left} to go` : 'Next'
  }

  // Painted headband poses, big and sharp, in one row (tools/sharp-wukong.py).
  const STEPS = ['worried', 'loosens', 'relief', 'happy']
  function pose(name) {
    const el = root?.querySelector('.wgPose')
    if (el) el.style.backgroundPosition = `${STEPS.indexOf(name) * 100 / 3}% 0`
  }
  const isDone = t => demo ? ticked.includes(t) : day.done.includes(t)

  function paintTicks() {
    const won = picks.some(p => isDone(p.title)), pct = n => Math.round((n - 1) * 100)
    root.querySelector('.wgSay').innerHTML = won
      ? `<p class="wgGain">+${pct(WukongHabitProgression.HEADBAND.LOOSE_ATTACK)}% attack today</p><p class="wgSub">Loose headband: he hits harder and takes less damage. Miss a day and it squeezes tight.</p>`
      : `<h2 tabindex="-1">Done one today?</h2><p class="wgSub">Tick it to loosen his headband. When it’s loose, he fights better.</p>`
    for (const b of root.querySelectorAll('.wgRow')) b.setAttribute('aria-pressed', isDone(b.dataset.tick))
    root.querySelector('.wgFoot').innerHTML = demo
      ? '<button type="button" class="wgMain" data-act="skip">Close</button>'
      : won ? '<button type="button" class="wgMain" data-act="play">Enter the game</button>'
        : '<button type="button" class="wgLink" data-act="play">Not yet, start the game</button>'
  }

  function tickHabit(title) {
    const before = picks.some(p => isDone(p.title))
    if (demo) ticked = ticked.includes(title) ? ticked.filter(t => t !== title) : ticked.concat(title)
    else { const i = db.tasks.indexOf(title); if (i >= 0) checkHabit(i) }
    const now = picks.some(p => isDone(p.title))
    paintTicks()
    if (now === before) return
    stop()
    if (!now) return pose('worried')
    pose('loosens')
    later(() => pose('relief'), still.matches ? 0 : 500)
    later(() => pose('happy'), 2600)
  }

  function next() {
    if (page === 1 && !demo) {
      habitAdapter.setRecords(picks.map(p => ({ title: p.title, type: 'check', target: 1, pillar: p.pillar })))
      draw()
    }
    show(page + 1)
  }

  function onClick(e) {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    const { act, pick, tick } = b.dataset
    if (pick) {
      const on = picks.some(p => p.title === pick)
      picks = on ? picks.filter(p => p.title !== pick) : picks.concat({ title: pick, pillar: b.dataset.pillar })
      paintPicks()
    } else if (tick) tickHabit(tick)
    else if (act === 'next') next()
    else if (act === 'skip') close()
    else if (act === 'play') {
      close()
      addEventListener('hashchange', () => setTimeout(startFight), { once: true })
      adventure()
    }
  }
  const onKey = e => { if (e.key === 'Escape') close() }

  // ----- Open and close -----
  function open(startPage = 0, replay = true) {
    if (!document.getElementById('wukongGuideCSS')) {
      const s = document.createElement('style')
      s.id = 'wukongGuideCSS'; s.textContent = CSS
      document.head.append(s)
    }
    if (root) root.remove(); else { prevOverflow = document.body.style.overflow; addEventListener('keydown', onKey) }
    demo = replay || !mayWrite()
    picks = []; ticked = []
    root = document.createElement('div')
    root.id = 'wukongGuide'
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Welcome to Wukong’s Vow')
    root.addEventListener('click', onClick)
    document.body.append(root)
    document.body.style.overflow = 'hidden'
    show(startPage)
    const el = root
    requestAnimationFrame(() => el.classList.add('open'))
  }

  function close() {
    if (!root) return
    const el = root
    root = null
    stop(); markSeen()
    removeEventListener('keydown', onKey)
    document.body.style.overflow = prevOverflow
    el.classList.remove('open'); el.classList.add('closing')
    setTimeout(() => el.remove(), 340)
  }

  // Replay button at the bottom of the Settings dialog.
  function addReplayButton() {
    const body = document.getElementById('body')
    new MutationObserver(() => {
      if (body.querySelector('h2')?.textContent.trim() !== 'Settings' || body.querySelector('#wgSettingsBtn')) return
      const wrap = document.createElement('div'), b = document.createElement('button')
      wrap.style.cssText = 'margin-top:12px;padding-top:12px;border-top:var(--line)'
      b.id = 'wgSettingsBtn'; b.type = 'button'; b.textContent = 'View tutorial'; b.style.width = '100%'
      b.addEventListener('click', () => { body.closest('dialog')?.close(); open(0) })
      wrap.append(b); body.append(wrap)
    }).observe(body, { childList: true })
  }

  function launch() {
    addReplayButton()
    if (!shouldAutoOpen()) return
    // Plays only once, even if the app is closed halfway through.
    markSeen()
    if (!document.getElementById('wukongSplash')) return open(0, false)
    const wait = new MutationObserver(() => {
      if (document.getElementById('wukongSplash')) return
      wait.disconnect()
      setTimeout(() => open(0, false), 60)
    })
    wait.observe(document.documentElement, { childList: true, subtree: true })
  }

  window.WukongOnboarding = { open, close, goTo: n => root && show(n), reset: () => store(() => localStorage.removeItem(STORAGE_KEY)) }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', launch, { once: true })
  else launch()
})()
