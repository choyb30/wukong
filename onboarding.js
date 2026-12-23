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
  const PORTRAITS = ['awakening', 'infant', 'disciple', 'warrior', 'monkeyking']

  const STORAGE_KEY = 'wukong25_onboarding_v1'
  const PAGES = 3
  const still = matchMedia('(prefers-reduced-motion: reduce)')

  // Kept plain on purpose: polished jade, one picture, one line, one button.
  const CSS = `
#wukongGuide{position:fixed;inset:0;z-index:99990;overflow-y:auto;overscroll-behavior:contain;background:url("art/opening-jade.webp") center top/auto 116% no-repeat #164f40;color:#f5f3e4;font:16px/1.4 system-ui,-apple-system,sans-serif;opacity:0;transition:opacity .34s;-webkit-tap-highlight-color:transparent}
#wukongGuide.open{opacity:1}
#wukongGuide.closing{pointer-events:none}
#wukongGuide *{box-sizing:border-box}
#wukongGuide .wgPage{min-height:100%;width:100%;max-width:420px;margin:0 auto;display:flex;flex-direction:column;padding:max(10px,env(safe-area-inset-top,0px)) 24px max(22px,env(safe-area-inset-bottom,0px))}
#wukongGuide .wgTop{display:flex;align-items:center;justify-content:space-between;min-height:44px;flex:none}
#wukongGuide .wgStep{display:flex;gap:7px}
#wukongGuide .wgStep i{width:6px;height:6px;border-radius:50%;background:#ffffff45}
#wukongGuide .wgStep i.on{background:#f3d98f}
#wukongGuide button{margin:0;border:0;box-shadow:none;font:inherit;cursor:pointer}
#wukongGuide button:focus-visible{outline:3px solid #f3d98f;outline-offset:2px}
#wukongGuide .wgLink{min-height:44px;padding:0;background:none;color:#d3e6d8;font-size:16px}
#wukongGuide h2,#wukongGuide .wgGain{margin:0;font:400 clamp(30px,8.8vw,38px)/1.16 'Wukong Wei',Georgia,serif;color:#fbf8ea;text-align:center;text-shadow:none;text-wrap:balance;outline:0}
#wukongGuide .wgGain{color:#f7dc92}
#wukongGuide .wgSub{margin:8px auto 0;max-width:320px;text-wrap:balance;color:#d3e6d8;text-align:center}
#wukongGuide .wgFoot{margin-top:auto;padding-top:22px;text-align:center}
#wukongGuide .wgMain{width:100%;min-height:54px;border-radius:6px;background:#e3f0df;color:#123f34;font:400 23px/1 'Wukong Wei',Georgia,serif;padding:3px 0 0}
#wukongGuide .wgMain:disabled{background:#ffffff1f;color:#d3e6d8;opacity:1;cursor:default}

#wukongGuide .wgForms,#wukongGuide .wgHero{position:relative;flex:1;min-height:170px;display:grid;place-items:center}
#wukongGuide .wgForms{max-height:400px;margin:22px 0 0}
#wukongGuide .wgHero{max-height:270px;margin-bottom:14px}
#wukongGuide .wgForms img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .5s}
#wukongGuide .wgForms img.on{opacity:1}
#wukongGuide .wgForm{margin:8px 0 0;text-align:center;color:#d3e6d8;font:400 21px/1.2 'Wukong Wei',Georgia,serif}
#wukongGuide .wgPose{height:100%;aspect-ratio:1;background:url("art/home-awakening.webp") 0 0/400% 400% no-repeat}

#wukongGuide .wgList{display:grid;margin-top:22px}
#wukongGuide .wgRow{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:56px;padding:0 2px;border-bottom:1px solid #ffffff2e;border-radius:0;background:none;color:#f5f3e4;font-size:18px;text-align:left}
#wukongGuide .wgRow:last-child{border-bottom:0}
#wukongGuide .wgRow:after{content:"";flex:none;width:26px;height:26px;border-radius:50%;border:1.5px solid #b9d8c5;display:grid;place-items:center;color:#123f34;font-size:15px;font-weight:800;line-height:1}
#wukongGuide .wgRow[aria-pressed=true]:after{content:"✓";background:#e3f0df;border-color:#e3f0df}
#wukongGuide .wgRow:disabled{color:#a3c6b3;opacity:1}
#wukongGuide .wgRow:disabled:after{border-color:#ffffff40}

@media (max-height:700px){#wukongGuide{background-size:auto 142%}#wukongGuide .wgRow{min-height:50px}#wukongGuide .wgList{margin-top:14px}#wukongGuide .wgForm{margin-bottom:18px}}
@media (orientation:landscape) and (max-height:500px){#wukongGuide .wgPage{max-width:560px}#wukongGuide .wgForms,#wukongGuide .wgHero{flex:none;height:150px;min-height:0}#wukongGuide .wgForm{margin:4px 0 8px}}
@media (min-aspect-ratio:3/5){#wukongGuide{background-size:100% auto;background-position:center 35%}}
@media (prefers-reduced-motion:reduce){#wukongGuide,#wukongGuide *{transition:none!important}}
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
  const row = (kind, title, extra = '') => `<button type="button" class="wgRow" data-${kind}="${title}"${extra}>${title}</button>`

  const hook = () => `
    <h2 tabindex="-1">Your habits make Wukong stronger</h2>
    <div class="wgForms" aria-hidden="true">${PORTRAITS.map(n => `<img src="art/portrait-${n}.webp" alt="">`).join('')}</div>
    <div class="wgForm" aria-hidden="true"></div>
    <div class="wgFoot"><button type="button" class="wgMain" data-act="next">Start</button></div>`

  const choose = () => `
    <h2 tabindex="-1">Pick ${PICK} habits</h2>
    <p class="wgSub">You can change them later.</p>
    <div class="wgList">${HABITS.map(([t, pillar]) => row('pick', t, ` data-pillar="${pillar}"`)).join('')}</div>
    <div class="wgFoot"><button type="button" class="wgMain" data-act="next"></button></div>`

  const tick = () => `
    <div class="wgHero" aria-hidden="true"><div class="wgPose"></div></div>
    <div class="wgSay" aria-live="polite"></div>
    <div class="wgList">${picks.map(p => row('tick', p.title)).join('')}</div>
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
    if (page === 2) { pose(1, 1); paintTicks() }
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

  // Painted headband poses, the same sheet the Today card uses: [row, column].
  function pose(row, col) {
    const el = root?.querySelector('.wgPose')
    if (el) el.style.backgroundPosition = `${col * 100 / 3}% ${row * 100 / 3}%`
  }
  const isDone = t => demo ? ticked.includes(t) : day.done.includes(t)

  function paintTicks() {
    const won = picks.some(p => isDone(p.title)), pct = n => Math.round((n - 1) * 100)
    root.querySelector('.wgSay').innerHTML = won
      ? `<p class="wgGain">+${pct(WukongHabitProgression.HEADBAND.LOOSE_ATTACK)}% attack today</p><p class="wgSub">Loose headband: he hits harder and takes less damage. Miss two days and it squeezes tight.</p>`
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
    if (!now) return pose(1, 1)
    pose(3, 1)
    later(() => pose(3, 3), still.matches ? 0 : 500)
    later(() => pose(0, 1), 2600)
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
