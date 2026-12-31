// Wukong's Vow — Top-Left Profile Button & Modal (Standalone Zero-Conflict Add-on)
// Replaces the top-left "☼ WUKONG'S VOW" header text with a live Profile button showing
// the user's current Wukong form avatar, display name, and live cultivation rank / XP.
// Leaves app.js, style.css, and localStorage.wukong1 v2 completely untouched.
const WukongProfile = (() => {
 if (typeof draw !== 'function' || typeof popup !== 'function') return {}

 const STORE_KEY = 'wukong_profile_v1'

 const style = document.createElement('style')
 style.textContent = `
#habits [data-record] button[data-hf="edit"]{flex-shrink:0;white-space:nowrap}
#profileBtn{
 display:inline-flex;align-items:center;gap:9px;
 padding:5px 12px 5px 5px;margin:0;
 border-radius:999px;
 background:rgba(16,35,28,.82);
 border:1px solid rgba(236,194,96,.42);
 color:#fff3d0;
 box-shadow:0 2px 10px rgba(0,0,0,.32);
 cursor:pointer;text-align:left;min-width:0;max-width:62vw;
 transition:border-color .18s ease,background .18s ease,transform .12s ease;
}
#profileBtn:hover{border-color:#ffd778;background:rgba(22,48,38,.92);color:#fff8e3}
#profileBtn:active{transform:translateY(1px)}
#profileBtn .pfAv{
 width:32px;height:32px;border-radius:50%;flex:none;overflow:hidden;
 background:radial-gradient(circle at 50% 40%,#2a4b39,#0f2018);
 border:1.5px solid #e6b85c;
 display:grid;place-items:center;
}
#profileBtn .pfAv img{
 width:100%;height:100%;height:32px!important;object-fit:cover;display:block;filter:none;
}
#profileBtn .pfMeta{display:flex;flex-direction:column;min-width:0;line-height:1.15}
#profileBtn .pfName{
 font:700 13.5px/1.15 system-ui,-apple-system,sans-serif;
 color:#ffdf94;letter-spacing:.02em;
 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
#profileBtn .pfSub{
 font:500 11px/1.2 system-ui,-apple-system,sans-serif;
 color:#b8d7c7;
 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.pfHero{display:flex;align-items:center;gap:14px;margin:6px 0 14px}
.pfHero .pfBigAv{
 width:68px;height:68px;border-radius:50%;flex:none;overflow:hidden;
 border:2px solid #e6b85c;background:radial-gradient(circle,#2c503d,#0f2018);
 box-shadow:0 6px 18px rgba(0,0,0,.45);
}
.pfHero .pfBigAv img{width:100%;height:68px!important;object-fit:cover;display:block;filter:none}
.pfHero h2{margin:0 0 3px;font-size:21px;color:#ffe198}
.pfHero small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#8fd9b5}
.pfStats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0 14px}
.pfStat{
 padding:10px 12px;border-radius:12px;
 background:rgba(12,26,20,.65);border:1px solid rgba(230,184,92,.22);
}
.pfStat small{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9fc4b2}
.pfStat b{display:block;margin-top:4px;font-size:16px;color:#fff2cc}
.pfForm{display:flex;gap:8px;margin:10px 0 14px}
.pfForm input{flex:1;width:auto;min-width:0;padding:8px 10px;border-radius:10px}
.pfForm button{width:auto;margin:0;padding:8px 14px;white-space:nowrap}
.pfActions{display:grid;grid-template-columns:1fr;gap:8px;margin-top:6px}
.pfActions button{width:100%;margin:0}
.pfDanger{background:rgba(120,32,26,.5)!important;border-color:rgba(226,112,92,.6)!important;color:#ffc9bd!important}
.pfErase p{margin:8px 0;line-height:1.5;color:#d6e4dc}
.pfErase .pfActions{margin-top:16px}
.pfLoreWrap{margin-top:14px;border-top:1px solid rgba(230,184,92,.26);padding-top:12px}
.pfLoreWrap summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:10px 13px;border-radius:12px;background:rgba(14,34,29,.82);border:1px solid rgba(230,184,92,.36);color:#ffe29a;font-weight:700;font-size:14px;letter-spacing:.03em}
.pfLoreWrap summary::-webkit-details-marker{display:none}
.pfLoreWrap summary::after{content:'▾';font-size:13px;color:#e6b85c;transition:transform .2s ease}
.pfLoreWrap[open] summary::after{transform:rotate(180deg)}
.pfLoreBody{margin-top:10px;max-height:38dvh;overflow-y:auto;padding-right:2px}
.loreScroll{display:grid;gap:10px}
.loreIntro,.loreItem{padding:11px 12px;border-radius:12px;background:rgba(10,25,22,.72);border:1px solid rgba(214,164,64,.24);text-align:left}
.loreIntro b,.loreItemHead b{color:#ffe29a;font-size:14px}
.loreIntro p,.loreItem p{margin:5px 0 0;font-size:12.5px;line-height:1.45;color:#d6e4dc}
.loreItemHead{display:flex;align-items:center;justify-content:space-between;gap:8px}
.loreItemHead small{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#8fd9b5}
.loreFoes{margin-top:6px;font-size:11.5px;font-weight:700;color:#f3cf7b}
.loreNote{color:#b7cfc2!important}
.loreMore{display:block;text-align:center;font-size:11px;color:#93b6a6;padding:4px 0}
`
 document.head.append(style)

 function loadProfile() {
  try {
   const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
   return { name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 24) : 'Profile' }
  } catch {
   return { name: 'Profile' }
  }
 }
 function saveProfile(p) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(p)) } catch {}
 }

 function getSummary() {
  const totalHabits = typeof habitsDone === 'function' ? habitsDone() : Object.values(db?.days || {}).reduce((s, d) => s + (d.done?.length || 0), 0)
  const rankName = (() => {
   try {
    const level = db?.wins || 0
    const cleared = db?.checkpoint?.level === level ? db.checkpoint.wave : 0
    const fighting = !db?.checkpoint || db.checkpoint.fighter
    const curXp = fighting && typeof Fighter?.habitXP === 'function' ? Fighter.habitXP() : (typeof xp === 'number' ? xp : 0)
    const st = WukongHabitProgression?.getCultivationState?.(curXp, level, fighting ? Math.max(4, cleared) : cleared)
    return st?.activeForm?.name || names?.[stage] || 'Stone Monkey'
   } catch {
    return (typeof names !== 'undefined' && typeof stage === 'number' && names[stage]) || 'Stone Monkey'
   }
  })()
  const avatarSrc = (typeof WukongForms !== 'undefined' && typeof stage === 'number' && WukongForms.face(stage)) || 'icons/icon-192.png'
  const formName = (typeof names !== 'undefined' && typeof stage === 'number' && names[stage]) || 'Awakening'
  const streakText = ($('streak')?.textContent || '').replace(/^✦\s*/, '') || '0 day streak'
  return {
   totalHabits,
   rankName,
   avatarSrc,
   formName,
   streakText,
   xpVal: typeof xp === 'number' ? xp : 0,
   copper: db?.satchel?.copper || 0,
   wins: db?.wins || 0
  }
 }

 function openProfile() {
  const p = loadProfile()
  const s = getSummary()
  popup(`
   <div class="pfHero">
    <div class="pfBigAv"><img src="${s.avatarSrc}" alt="${esc(s.formName)}"></div>
    <div>
     <small>${esc(s.rankName)} · ${esc(s.formName)}</small>
     <h2>${esc(p.name === 'Profile' ? 'Sun Wukong' : p.name)}</h2>
     <span>${esc(s.streakText)}</span>
    </div>
   </div>
   <div class="pfStats">
    <div class="pfStat"><small>Total XP</small><b>${s.xpVal.toLocaleString('en-US')} XP</b></div>
    <div class="pfStat"><small>Copper</small><b>${s.copper.toLocaleString('en-US')}</b></div>
    <div class="pfStat"><small>Habits Logged</small><b>${s.totalHabits.toLocaleString('en-US')}</b></div>
    <div class="pfStat"><small>Stages Cleared</small><b>Lv ${s.wins + 1}</b></div>
   </div>
   <form class="pfForm" id="pfNameForm">
    <input type="text" maxlength="24" name="name" placeholder="Display name" value="${esc(p.name === 'Profile' ? '' : p.name)}">
    <button type="submit" class="gold">Save name</button>
   </form>
   <div class="pfActions">
    <button type="button" id="pfHist">Journey history</button>
    <button type="button" id="pfErase" class="pfDanger">Erase all progress</button>
   </div>
   <details class="pfLoreWrap" id="pfLore">
    <summary><img class="vowIcon" src="art/vow-scroll.webp" alt=""> Mountain lore</summary>
    <div class="pfLoreBody">${typeof window.buildLoreArchiveHTML === 'function' ? window.buildLoreArchiveHTML() : ''}</div>
   </details>
  `)
  const form = document.getElementById('pfNameForm')
  if (form) form.onsubmit = e => {
   e.preventDefault()
   const val = form.elements.name.value.trim()
   saveProfile({ name: val || 'Profile' })
   renderHeaderButton()
   openProfile()
  }
  const wire = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = () => { modal.close(); fn() } }
  wire('pfHist', () => historyView())
  wire('pfErase', askErase)
 }

 // Erase all progress: two screens, so one stray tap can never wipe a save. Music and frame rate settings stay.
 const SAVE_KEYS = ['wukong1', 'wukong1_unreadable', 'wukong1_before_v2', 'wukongUnlimited', 'wukong25_habits_first_v1',
  'wukong1_habits_first_v1', 'wukong25_loadout_v1', 'wukong25_loadout_practice_v1', 'wukong25_onboarding_v1', STORE_KEY, 'wukong.gym.1']
 const TRIP_KEYS = ['wukong.eastSea.trip', 'wukong.eastSea.trip.frames']

 function askErase() {
  popup(`
   <div class="pfErase">
    <h2>Erase all progress?</h2>
    <p>This wipes your vows, streaks, XP, copper, gear and story on this device, and starts the game from the beginning.</p>
    <p>Save a backup first if you might want it back. Settings can load it again.</p>
    <div class="pfActions">
     <button type="button" class="gold" id="pfKeep">Keep my progress</button>
     <button type="button" id="pfBackup">Save a backup</button>
     <button type="button" class="pfDanger" id="pfNext">Continue to erase</button>
    </div>
   </div>
  `)
  document.getElementById('pfKeep').onclick = () => modal.close()
  document.getElementById('pfBackup').onclick = e => { backup(); e.currentTarget.textContent = 'Backup saved ✓' }
  document.getElementById('pfNext').onclick = confirmErase
 }

 // The buttons swap places here, so tapping twice in the same spot keeps the save.
 function confirmErase() {
  const d = db.wins || 0
  popup(`
   <div class="pfErase">
    <h2>Last check</h2>
    <p>${getSummary().totalHabits.toLocaleString('en-US')} habits logged and Lv ${d + 1} will be gone for good. This can't be undone.</p>
    <div class="pfActions">
     <button type="button" class="pfDanger" id="pfWipe">Yes, erase everything</button>
     <button type="button" class="gold" id="pfKeep">Keep my progress</button>
    </div>
   </div>
  `)
  document.getElementById('pfKeep').onclick = () => modal.close()
  document.getElementById('pfWipe').onclick = eraseAll
 }

 // Only this game's own keys go: other pages on the same site share the storage.
 function eraseAll() {
  persist = () => true // nothing may write the old save back before the page reloads
  try {
   SAVE_KEYS.forEach(k => localStorage.removeItem(k))
   TRIP_KEYS.forEach(k => sessionStorage.removeItem(k))
  } catch {}
  history.replaceState(null, '', location.pathname)
  location.reload()
 }

 function renderHeaderButton() {
  const header = document.querySelector('body > header')
  if (!header) return
  const p = loadProfile()
  const s = getSummary()
  let btn = document.getElementById('profileBtn')
  if (!btn) {
   btn = document.createElement('button')
   btn.type = 'button'
   btn.id = 'profileBtn'
   btn.setAttribute('aria-label', 'Open profile')
   btn.onclick = openProfile
   const brand = header.querySelector('strong')
   if (brand) brand.replaceWith(btn)
   else header.prepend(btn)
  }
  btn.innerHTML = `<span class="pfAv"><img src="${s.avatarSrc}" alt=""></span><span class="pfMeta"><span class="pfName">${esc(p.name)}</span><span class="pfSub">${esc(s.formName)} · ${s.xpVal} XP</span></span>`
 }

 const _draw = draw
 draw = function () {
  _draw()
  renderHeaderButton()
 }

 renderHeaderButton()

 return { openProfile, renderHeaderButton }
})()
