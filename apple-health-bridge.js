// Wukong's Vow — Apple Health Sync via iOS Shortcuts (Standalone Zero-Conflict Add-on)
// Exact UI:
//  - Gold "♥ Sync Apple Health" pill inside #habits (turns into jade "♥ Synced from Apple Health · N habits done" pill after sync)
//  - Inline Apple Health sub-tags directly beneath matching habits ("♥ Apple Health · steps" -> "♥ 8,412 / 8,000 steps ✓")
//  - Launches shortcuts://run-shortcut?name=Sync%20Wukong
//  - Reads ?steps=8412&workouts=1 (plus optional sleep, mindful, water, kcal, protein, carbs, fat) on load
//  - Routes all completions through checkHabit() so XP, copper, streaks & day.paid double-pay guard stay authoritative
//  - Zero per-frame in-game cost; leaves app.js, style.css, and localStorage.wukong1 v2 untouched.
const WukongAppleHealth = (() => {
 if (typeof draw !== 'function' || typeof checkHabit !== 'function') return {}

 const STORE_KEY = 'wukong_apple_health_v1'
 const SHORTCUT_NAME = 'Sync Wukong'
 const LIVE_BASE = location.protocol.startsWith('http')
  ? (location.origin + location.pathname).replace(/index\.html$/, '')
  : 'https://choyb30.github.io/wukong/'

 const style = document.createElement('style')
 style.textContent = `
#ahBarWrap{margin:10px 0 6px;display:flex;align-items:center;gap:6px}
#today #ahSyncBtn{
 flex:1;display:flex;align-items:center;justify-content:center;gap:7px;
 min-height:40px;padding:8px 14px;border-radius:12px;
 background:linear-gradient(180deg,#f6cf78,#dfa848);
 color:#231407!important;border:1px solid #ffe9ae;
 font:700 13.5px/1.2 system-ui,-apple-system,sans-serif;
 box-shadow:0 3px 10px rgba(0,0,0,.28);cursor:pointer;margin:0;
}
#today #ahSyncBtn:active{transform:translateY(1px)}
#today #ahSyncBtn span:not(.ahHeart){color:inherit!important;font:inherit}
#today #ahSyncBtn .ahHeart{color:#d93f52;font-size:14px;line-height:1}
#today #ahSyncBtn.synced{
 background:linear-gradient(180deg,rgba(24,58,44,.95),rgba(15,39,30,.95));
 color:#dff8eb!important;border:1px solid rgba(114,224,174,.45);
 font-weight:600;font-size:12.5px;box-shadow:none;
}
#today #ahSyncBtn.synced .ahHeart{color:#6ee7b7}
#today #ahHelpBtn{
 flex:none;min-height:40px;padding:0 11px;border-radius:12px;margin:0;
 background:rgba(18,38,30,.85);color:#cfe5d9;border:1px solid rgba(230,190,108,.28);
 font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;white-space:nowrap;
}
#habits [data-record] button[data-hf="edit"]{flex-shrink:0;white-space:nowrap}
.ahRowCol{flex:1;min-width:0;display:flex;flex-direction:column}
.ahInlineTag{
 display:block;margin-top:2px;padding-left:28px;
 font:600 11.5px/1.25 system-ui,-apple-system,sans-serif;
 color:#e49ca6;letter-spacing:.01em;text-decoration:none!important;
}
.ahInlineTag .ahH{color:#e25563;margin-right:3px}
.ahInlineTag.met{color:#7ee8b8}
.ahInlineTag.met .ahH{color:#6ee7b7}
.ahInlineTag.partial{color:#f2d28b}
.ahInlineTag.partial .ahH{color:#f2b857}
.ahGuideList{margin:10px 0 12px;padding-left:18px;font-size:13px;line-height:1.45}
.ahGuideList li{margin-bottom:6px}
.ahCode{
 display:block;padding:9px 10px;border-radius:10px;margin:8px 0;
 background:#0b1813;border:1px solid rgba(230,184,92,.35);color:#ffe7a8;
 font:12px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all;
}
.ahModalBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
`
 document.head.append(style)

 const STEP_RE = /\b(steps?|walk|walking|run|running|jog)\b/i
 const WORKOUT_RE = /\b(exercise|workout|workouts|gym|cardio|train|training|lift|lifting)\b/i
 const MINDFUL_RE = /\b(meditate|meditation|mindful|mindfulness|breath|breathing)\b/i
 const WATER_RE = /\b(water|hydrate|hydration)\b/i

 function loadStore() {
  try {
   const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
   return {
    stepGoal: Number.isFinite(raw.stepGoal) && raw.stepGoal >= 500 ? Math.round(raw.stepGoal) : 8000,
    days: raw.days && typeof raw.days === 'object' ? raw.days : {}
   }
  } catch {
   return { stepGoal: 8000, days: {} }
  }
 }
 function saveStore(st) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(st)) } catch {}
 }

 function num(raw, min, max, decimals = 0) {
  if (raw == null || raw === '') return null
  const cleaned = String(raw).replace(/,/g, '').trim()
  const v = Number(cleaned)
  if (!Number.isFinite(v) || v < min) return null
  const pow = 10 ** decimals
  return Math.round(Math.min(max, v) * pow) / pow
 }

 function parseParams(input) {
  let q = String(input || '').trim()
  if (!q) return null
  const qi = q.indexOf('?')
  if (qi >= 0) q = q.slice(qi + 1)
  const hi = q.indexOf('#')
  if (hi >= 0) q = q.slice(0, hi)
  const sp = new URLSearchParams(q)
  const data = {
   steps: num(sp.get('steps') ?? sp.get('step'), 0, 150000, 0),
   workouts: num(sp.get('workouts') ?? sp.get('workout') ?? sp.get('exercise'), 0, 20, 0),
   sleep: num(sp.get('sleep') ?? sp.get('sleep_hours'), 0, 24, 1),
   kcal: num(sp.get('kcal') ?? sp.get('calories') ?? sp.get('cal'), 0, 15000, 0),
   protein: num(sp.get('protein'), 0, 1000, 0),
   carbs: num(sp.get('carbs'), 0, 1500, 0),
   fat: num(sp.get('fat'), 0, 500, 0),
   mindful: num(sp.get('mindful') ?? sp.get('meditate') ?? sp.get('mindfulness'), 0, 600, 0),
   water: num(sp.get('water') ?? sp.get('cups'), 0, 40, 1)
  }
  return Object.values(data).some(v => v !== null) ? data : null
 }

 // Detect what Apple Health signal a habit maps to + parse custom goal from title (e.g., "Walk 8,000 steps" -> 8000)
 function matchHabit(title, defaultStepGoal) {
  if (!title) return null
  if (STEP_RE.test(title)) {
   const m = title.match(/(\d[\d,]{2,})/)
   const parsedGoal = m ? Number(m[1].replace(/,/g, '')) : defaultStepGoal
   const target = Number.isFinite(parsedGoal) && parsedGoal >= 500 ? parsedGoal : defaultStepGoal
   return { kind: 'steps', target, label: 'steps' }
  }
  if (WORKOUT_RE.test(title)) return { kind: 'workouts', target: 1, label: 'workouts' }
  if (MINDFUL_RE.test(title)) {
   const m = title.match(/(\d+)\s*(m|min)/i)
   return { kind: 'mindful', target: m ? Math.max(1, Number(m[1])) : 5, label: 'mindful' }
  }
  if (WATER_RE.test(title)) {
   const m = title.match(/(\d+)/)
   return { kind: 'water', target: m ? Math.max(1, Number(m[1])) : 6, label: 'water' }
  }
  return null
 }

 function applyHealthSync(data) {
  if (!data) return false
  const st = loadStore()
  const todayKey = key()
  const prev = st.days[todayKey] || {}
  const merged = {
   steps: data.steps ?? prev.steps ?? null,
   workouts: data.workouts ?? prev.workouts ?? null,
   sleep: data.sleep ?? prev.sleep ?? null,
   kcal: data.kcal ?? prev.kcal ?? null,
   mindful: data.mindful ?? prev.mindful ?? null,
   water: data.water ?? prev.water ?? null,
   syncedAt: Date.now(),
   matchedCount: prev.matchedCount || 0
  }

  // Ensure today's record exists
  const d = db.days[todayKey] ?? (db.days[todayKey] = { paid: 0, copper: 0, full: 0, bonus: 0, done: [], log: [0, 0, 0, 0, 0], goals: db.goals.slice() })
  if (data.sleep != null) d.log[0] = data.sleep
  if (data.kcal != null) d.log[1] = data.kcal
  if (data.protein != null) d.log[2] = data.protein
  if (data.carbs != null) d.log[3] = data.carbs
  if (data.fat != null) d.log[4] = data.fat

  // Auto-check every active habit whose Apple Health target is met (never unchecks, routes via checkHabit for real XP & copper)
  const tasks = Array.isArray(db.tasks) ? db.tasks : []
  const records = typeof habitAdapter?.getRecords === 'function' ? habitAdapter.getRecords() : []
  let doneViaHealth = 0

  for (let i = 0; i < tasks.length; i++) {
   const title = tasks[i]
   const m = matchHabit(title, st.stepGoal)
   if (!m) continue
   const val = merged[m.kind]
   if (val == null) continue

   // Sync counter progress if this habit is tracked as a counter in Habits First
   const rec = records.find(r => !r.archived && r.title === title)
   const target = rec && rec.type === 'counter' ? rec.target : m.target
   if (rec && rec.type === 'counter') {
    d.habitProgress = d.habitProgress || {}
    d.habitProgress[rec.id] = { value: Math.min(target, Math.max(0, Math.floor(val))), started: 0 }
   }

   const met = val >= target
   if (met) {
    doneViaHealth++
    if (!d.done.includes(title)) checkHabit(i)
   }
  }

  merged.matchedCount = doneViaHealth
  st.days[todayKey] = merged
  saveStore(st)
  draw()
  return true
 }

 function triggerShortcut() {
  location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`
 }

 async function pasteSync() {
  let text = ''
  try {
   if (navigator.clipboard?.readText) text = await navigator.clipboard.readText()
  } catch {}
  if (!text || !parseParams(text)) {
   text = prompt('Paste your Shortcut URL or params (e.g. ?steps=8412&workouts=1):', '') || ''
  }
  const parsed = parseParams(text)
  if (!parsed) return alert('No Apple Health values found. Expected e.g. ?steps=8412&workouts=1')
  applyHealthSync(parsed)
 }

 function openSetupModal() {
  const st = loadStore()
  const tpl = `${LIVE_BASE}?steps=[Steps]&workouts=[Workouts]`
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone
  popup(`
   <h2>Apple Health Sync</h2>
   <p>One tap runs an iPhone Shortcut that reads today’s steps &amp; workouts and ticks matching habits here. Health data stays on your phone.</p>
   <ol class="ahGuideList">
    <li>Open the <b>Shortcuts</b> app on iPhone → tap <b>+</b> → name it <b>${SHORTCUT_NAME}</b>.</li>
    <li>Add <b>Find Health Samples</b> → Type: <b>Steps</b>, Start Date: <b>is Today</b> → add <b>Calculate Statistics (Sum)</b>.</li>
    <li>Add <b>Find Workouts</b> → Start Date: <b>is Today</b> → add <b>Count (Items)</b>.</li>
    <li>Add <b>URL</b> with the template below (replacing <code>[Steps]</code> and <code>[Workouts]</code> with your variables).</li>
    <li>Add <b>Open URL</b> (for Safari) — or <b>Copy to Clipboard</b> if you launch Wukong’s Vow from your iPhone Home Screen, then tap <b>Paste sync</b> below.</li>
   </ol>
   <code class="ahCode">${esc(tpl)}</code>
   <p style="font-size:12px;opacity:.85">Default step target: <b>${st.stepGoal.toLocaleString('en-US')}</b> (or put any number in your habit name, e.g. <i>Walk 8,000 steps</i>). Also accepts optional <code>&amp;sleep=</code>, <code>&amp;mindful=</code>, <code>&amp;water=</code>, <code>&amp;kcal=</code>.</p>
   <div class="ahModalBtns">
    <button class="gold" id="ahCopyUrl">Copy URL template</button>
    ${isStandalone ? '<button id="ahPasteBtn">Paste sync</button>' : '<button id="ahPasteBtn">Paste sync</button>'}
    <button id="ahDemoSync">Preview sync (8,412 steps · 1 workout)</button>
   </div>
  `)
  const copyBtn = document.getElementById('ahCopyUrl')
  if (copyBtn) copyBtn.onclick = async () => {
   try { await navigator.clipboard.writeText(tpl); copyBtn.textContent = 'Copied ✓' }
   catch { prompt('Copy URL template:', tpl) }
  }
  const pasteBtn = document.getElementById('ahPasteBtn')
  if (pasteBtn) pasteBtn.onclick = () => { modal.close(); pasteSync() }
  const demoBtn = document.getElementById('ahDemoSync')
  if (demoBtn) demoBtn.onclick = () => {
   modal.close()
   applyHealthSync({ steps: 8412, workouts: 1, sleep: null, kcal: null, protein: null, carbs: null, fat: null, mindful: null, water: null })
  }
 }

 // Decorate #habits in place to match Hayden's exact Apple Health Sync UI
 function decorateHabits() {
  const box = $('habits')
  if (!box) return
  const header = box.firstElementChild
  if (!header) return

  const st = loadStore()
  const todayData = st.days[key()] || null
  const synced = !!todayData?.syncedAt
  const doneCount = todayData?.matchedCount || 0

  // 1. Insert the gold "♥ Sync Apple Health" button (or jade "♥ Synced from Apple Health · N habits done" pill) right under "Daily habits  0 / N"
  const oldBar = document.getElementById('ahBarWrap')
  if (oldBar) oldBar.remove()
  const bar = document.createElement('div')
  bar.id = 'ahBarWrap'
  const syncText = synced
   ? `Synced from Apple Health · ${doneCount} habit${doneCount === 1 ? '' : 's'} done`
   : 'Sync Apple Health'
  bar.innerHTML = `<button type="button" id="ahSyncBtn" class="${synced ? 'synced' : ''}"><span class="ahHeart">♥</span><span>${esc(syncText)}</span></button><button type="button" id="ahHelpBtn" aria-label="Apple Health Shortcut setup">Setup</button>`
  header.after(bar)
  bar.querySelector('#ahSyncBtn').onclick = triggerShortcut
  bar.querySelector('#ahHelpBtn').onclick = openSetupModal

  // 2. Add inline Apple Health sub-tags directly beneath each matching habit row (Steps, Exercise/Workouts, and Mindful/Water if synced)
  const records = typeof habitAdapter?.getRecords === 'function' ? habitAdapter.getRecords() : []
  for (const row of box.querySelectorAll('[data-record]')) {
   const rec = records.find(r => r.id === row.dataset.record)
   if (!rec || rec.archived) continue
   const m = matchHabit(rec.title, st.stepGoal)
   if (!m) continue
   // Show pre-sync tags cleanly for steps & workouts (like mockup); show mindful/water tags once synced
   if ((m.kind === 'mindful' || m.kind === 'water') && todayData?.[m.kind] == null) continue

   const target = rec.type === 'counter' ? rec.target : m.target
   const val = todayData?.[m.kind]
   let cls = 'ahInlineTag'
   let text = `Apple Health · ${m.label}`
   if (val != null) {
    const met = val >= target
    cls += met ? ' met' : ' partial'
    if (m.kind === 'steps') {
     text = `${val.toLocaleString('en-US')} / ${target.toLocaleString('en-US')} steps${met ? ' ✓' : ''}`
    } else if (m.kind === 'workouts') {
     text = `${val} / ${target} workout${target === 1 ? '' : 's'}${met ? ' ✓' : ''}`
    } else if (m.kind === 'mindful') {
     text = `${val} / ${target} min${met ? ' ✓' : ''}`
    } else if (m.kind === 'water') {
     text = `${val} / ${target} water${met ? ' ✓' : ''}`
    }
   }

   const labelEl = row.querySelector('label') || row.querySelector('div')
   if (!labelEl) continue
   const tag = document.createElement('span')
   tag.className = cls
   tag.innerHTML = `<span class="ahH">♥</span>${esc(text)}`
   if (labelEl.tagName === 'LABEL') {
    const col = document.createElement('div')
    col.className = 'ahRowCol'
    labelEl.parentNode.insertBefore(col, labelEl)
    col.append(labelEl, tag)
   } else {
    tag.style.paddingLeft = '0'
    labelEl.append(tag)
   }
  }
 }

 const _draw = draw
 draw = function () {
  _draw()
  decorateHabits()
 }

 // On startup, check URL params (?steps=...&workouts=...) once and clean URL cleanly
 function bootFromUrl() {
  const incoming = parseParams(location.search)
  if (!incoming) { decorateHabits(); return }
  applyHealthSync(incoming)
  try {
   const cleanHash = location.hash || '#today'
   history.replaceState(null, '', location.pathname + cleanHash)
  } catch {}
 }

 bootFromUrl()

 return { applyHealthSync, parseParams, openSetupModal, triggerShortcut, pasteSync, decorateHabits }
})()
