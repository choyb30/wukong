// Wukong's Vow — Habit-to-RPG Feedback Pack for #today (Standalone Zero-Conflict Drop-In)
// 1. Tactile Check-Off Juice (brushstroke strike-through, Web Audio chime, arcing watercolor particles into ⚔ Game tab)
// 2. Cinnabar Seal 30-Day Vow Scroll (collapsible parchment bottom sheet stamped with red Chinese seals)
// 3. Morning Vow / Evening Recap Banner (1-tap dismissible daily card wired to live Aura, Streak & Fighter Camp data)
// Leaves app.js, style.css, fighter.js, and localStorage.wukong1 completely untouched.
(() => {
  if (window.WukongTodayFeedback) return;

  const BANNER_KEY = 'wukong25_vow_banner_v1';
  const FRET_GOLD = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Cpath fill='none' stroke='%23edc575' stroke-opacity='.7' d='M1 28V8h13V1H8v13H1V8h7V1h20'/%3E%3C/svg%3E\")";
  const FRET_INK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Cpath fill='none' stroke='%23a67f48' stroke-opacity='.58' d='M1 28V8h13V1H8v13H1V8h7V1h20'/%3E%3C/svg%3E\")";

  // 30 auspicious traditional seal characters for the 30-Day Vow Scroll
  const SEALS = [
    '印','福','祥','順','壽','吉','康','安','隆','旺',
    '盛','勇','誠','毅','靜','明','德','信','和','道',
    '智','仁','禮','義','忠','堅','定','悟','靈','勝'
  ];

  // Matches app.js perfect-day milestones exactly
  const MILESTONES = [
    { day: 3,  label: '+30 XP',  full: '3 Perfect Days · +30 XP & +30 Copper',  icon: '✦' },
    { day: 7,  label: '+75 XP',  full: '7 Perfect Days · +75 XP & +75 Copper',  icon: '◈' },
    { day: 14, label: '+150 XP', full: '14 Perfect Days · +150 XP & +150 Copper', icon: '🏺' },
    { day: 30, label: '+300 XP', full: '30 Perfect Days · +300 XP & +300 Copper', icon: '🪷' }
  ];

  const STYLES = `
/* 1. Morning Vow / Evening Recap Banner */
#vowBanner{
  position:relative;
  display:flex;
  align-items:flex-start;
  gap:11px;
  margin:0 0 12px;
  padding:12px 36px 12px 13px;
  border-radius:16px;
  background:linear-gradient(125deg,rgba(25,58,52,.90),rgba(12,30,31,.93) 68%,rgba(19,35,30,.92));
  border:1px solid rgba(214,164,64,.58);
  box-shadow:inset 0 1px 0 rgba(255,242,190,.2),0 8px 20px rgba(4,14,13,.42);
  -webkit-backdrop-filter:blur(8px);
  backdrop-filter:blur(8px);
  color:#faf3e5;
  overflow:hidden;
  transition:opacity .26s ease,transform .26s ease,max-height .3s ease,margin .3s ease,padding .3s ease;
  max-height:180px;
}
#vowBanner.evening{
  background:linear-gradient(125deg,rgba(21,42,52,.92),rgba(11,24,31,.94) 68%,rgba(17,32,36,.92));
  border-color:rgba(164,205,190,.48);
}
#vowBanner.out{
  opacity:0;
  transform:translateY(-8px) scale(.98);
  max-height:0;
  margin:0;
  padding-top:0;
  padding-bottom:0;
  border-width:0;
  pointer-events:none;
}
#vowBanner::before,#vowBanner::after{
  content:"";
  position:absolute;
  top:6px;left:6px;
  width:15px;height:15px;
  pointer-events:none;
  background:${FRET_GOLD} center/contain no-repeat;
}
#vowBanner::after{
  inset:auto 6px 6px auto;
  transform:rotate(180deg);
}
#vowBanner .vbIcon{
  flex:none;
  width:38px;height:38px;
  border-radius:11px;
  display:grid;place-items:center;
  background:radial-gradient(circle at 35% 30%,rgba(255,214,112,.32),rgba(19,49,44,.9));
  border:1px solid rgba(235,193,97,.48);
  font-size:19px;
  box-shadow:0 3px 10px rgba(0,0,0,.32);
}
#vowBanner .vbBody{min-width:0;flex:1}
#vowBanner .vbTitle{
  display:flex;align-items:center;gap:6px;
  font:700 11px/1.2 system-ui;
  letter-spacing:.16em;
  text-transform:uppercase;
  color:#ffdb82;
  margin-bottom:3px;
}
#vowBanner .vbBuff{
  font-size:13.5px;
  font-weight:650;
  color:#fff6df;
  line-height:1.32;
}
#vowBanner .vbNext{
  font-size:12px;
  color:#b6dfd0;
  margin-top:3px;
  line-height:1.3;
}
#vowBanner .vbClose{
  position:absolute;
  top:8px;right:8px;
  width:26px;height:26px;
  padding:0;
  border-radius:8px;
  border:1px solid rgba(235,205,140,.24);
  background:rgba(10,24,23,.55);
  color:#d9cfb9;
  font-size:13px;
  line-height:1;
  display:grid;place-items:center;
  cursor:pointer;
}
#vowBanner .vbClose:hover{color:#ffdf91;border-color:rgba(255,203,112,.6)}

/* 2. Cinnabar Seal Trigger Pill on Date/Streak Row */
#vowScrollTrigger{
  display:inline-flex;
  align-items:center;
  gap:5px;
  margin-left:8px;
  padding:4px 9px 4px 6px;
  border-radius:999px;
  background:rgba(24,49,48,.86);
  border:1px solid rgba(214,164,64,.55);
  color:#ffdf94;
  font:700 11.5px/1 system-ui;
  cursor:pointer;
  vertical-align:middle;
  box-shadow:0 2px 8px rgba(4,16,15,.38);
  transition:transform .14s,border-color .2s,background .2s;
  touch-action:manipulation;
}
#vowScrollTrigger:active{transform:scale(.95)}
#vowScrollTrigger:hover{border-color:#ffdb82;background:rgba(32,66,61,.92)}
#vowScrollTrigger .vsSealMini{
  display:inline-grid;place-items:center;
  width:18px;height:18px;
  border-radius:4px;
  background:#f5ead2;
  border:1.5px solid #b43528;
  color:#b43528;
  font:700 11px/1 Georgia,"Songti SC","Noto Serif SC",serif;
}

/* 3. Tactile Check-Off Juice */
#habits .row.vow-juiced label{
  position:relative;
  overflow:visible;
}
#habits .row.vow-juiced label::after{
  content:"";
  position:absolute;
  left:30px;right:62px;top:50%;
  height:3px;
  border-radius:4px;
  background:linear-gradient(90deg,rgba(255,212,110,.95),rgba(128,236,192,.85) 65%,rgba(255,212,110,.15));
  transform-origin:left center;
  transform:translateY(-50%) scaleX(0);
  pointer-events:none;
  animation:vowBrush .42s cubic-bezier(.22,1,.36,1) forwards;
}
@keyframes vowBrush{
  0%{transform:translateY(-50%) scaleX(0);opacity:1}
  70%{transform:translateY(-50%) scaleX(1);opacity:.9}
  100%{transform:translateY(-50%) scaleX(1);opacity:0}
}
#habits .row.vow-juiced{
  animation:vowRowFlash .55s ease-out;
}
@keyframes vowRowFlash{
  0%{background:rgba(255,209,102,.18);border-radius:10px}
  100%{background:transparent}
}

/* Game tab pulse on particle impact */
.tabs a.vow-game-hit{
  animation:vowTabPulse .46s cubic-bezier(.22,1,.36,1);
}
@keyframes vowTabPulse{
  0%{box-shadow:0 0 0 0 rgba(255,206,96,.85);transform:scale(1)}
  45%{box-shadow:0 0 18px 4px rgba(255,206,96,.72),inset 0 0 12px rgba(128,238,192,.5);transform:scale(1.045);color:#ffe7a0}
  100%{box-shadow:0 0 0 0 rgba(255,206,96,0);transform:scale(1)}
}

/* Floating particle & callout layer */
#vowFxLayer{
  position:fixed;
  inset:0;
  z-index:99980;
  pointer-events:none;
  overflow:hidden;
}
.vowMote{
  position:absolute;
  left:0;top:0;
  border-radius:50%;
  will-change:transform,opacity;
  pointer-events:none;
}
.vowFloatTag{
  position:absolute;
  left:0;top:0;
  padding:4px 10px;
  border-radius:999px;
  background:linear-gradient(120deg,rgba(20,56,48,.95),rgba(13,34,32,.95));
  border:1px solid #f4c76b;
  color:#ffeaad;
  font:700 12px/1.2 system-ui;
  white-space:nowrap;
  box-shadow:0 4px 14px rgba(0,0,0,.45);
  will-change:transform,opacity;
  pointer-events:none;
}

/* 4. 30-Day Vow Scroll Parchment Bottom Sheet */
#vowScrollOverlay{
  position:fixed;
  inset:0;
  z-index:99985;
  display:flex;
  align-items:flex-end;
  justify-content:center;
  background:rgba(5,16,16,.66);
  -webkit-backdrop-filter:blur(4px);
  backdrop-filter:blur(4px);
  opacity:0;
  transition:opacity .26s ease;
  overscroll-behavior:contain;
}
#vowScrollOverlay.open{opacity:1}
#vowScrollSheet{
  position:relative;
  width:min(100%,450px);
  max-height:86dvh;
  background-color:#f6ecd7;
  background-image:
    radial-gradient(ellipse at 14% 12%,rgba(217,183,128,.26),transparent 46%),
    radial-gradient(ellipse at 88% 82%,rgba(196,154,96,.24),transparent 52%),
    linear-gradient(180deg,#fbf4e3 0%,#f3e5c7 100%);
  color:#2b2015;
  border-radius:24px 24px 0 0;
  padding:10px 14px max(16px,env(safe-area-inset-bottom,16px));
  box-shadow:0 -12px 40px rgba(3,10,10,.55);
  transform:translateY(100%);
  transition:transform .34s cubic-bezier(.22,1,.36,1);
  overflow-y:auto;
  font-family:system-ui,-apple-system,sans-serif;
}
#vowScrollOverlay.open #vowScrollSheet{transform:translateY(0)}
#vowScrollSheet *{box-sizing:border-box}

#vowScrollSheet .vsHandle{
  width:42px;height:4px;
  border-radius:999px;
  background:rgba(116,86,50,.36);
  margin:0 auto 10px;
}
#vowScrollSheet .vsFrame{
  position:relative;
  border:1.5px solid rgba(168,130,74,.52);
  border-radius:16px;
  padding:14px 12px 12px;
  background:rgba(255,251,240,.35);
}
#vowScrollSheet .vsFrame::before,#vowScrollSheet .vsFrame::after{
  content:"";
  position:absolute;
  top:6px;left:6px;
  width:22px;height:22px;
  pointer-events:none;
  background:${FRET_INK} center/contain no-repeat;
}
#vowScrollSheet .vsFrame::after{
  inset:auto 6px 6px auto;
  transform:rotate(180deg);
}

#vowScrollSheet .vsHead{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:9px;
  margin-bottom:4px;
}
#vowScrollSheet .vsHeadSeal{
  width:28px;height:28px;
  border-radius:5px;
  border:2px solid #b43528;
  color:#b43528;
  display:grid;place-items:center;
  font:700 16px/1 Georgia,"Songti SC","Noto Serif SC",serif;
  background:rgba(180,53,40,.06);
}
#vowScrollSheet h2{
  margin:0;
  font:700 clamp(17px,4.8vw,21px)/1.15 Georgia,serif;
  letter-spacing:.04em;
  color:#241c13;
}
#vowScrollSheet .vsSub{
  text-align:center;
  font:700 10px/1.35 system-ui;
  letter-spacing:.045em;
  text-transform:uppercase;
  color:#5b442b;
  margin:2px 0 9px;
}
#vowScrollSheet .vsRule{
  display:flex;align-items:center;justify-content:center;gap:8px;
  margin:0 auto 11px;width:62%;
}
#vowScrollSheet .vsRule i{flex:1;height:1px;background:rgba(180,53,40,.35)}
#vowScrollSheet .vsRule b{color:#b43528;font-size:8px;line-height:1}

#vowScrollSheet .vsGrid{
  display:grid;
  grid-template-columns:repeat(7,minmax(0,1fr));
  gap:5px;
}
#vowScrollSheet .vsCell{
  position:relative;
  aspect-ratio:1;
  border-radius:8px;
  border:1px solid rgba(164,132,84,.36);
  background:rgba(255,250,238,.62);
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  padding:2px;
}
#vowScrollSheet .vsCell.pad{
  background:repeating-linear-gradient(-45deg,rgba(164,132,84,.06) 0 4px,rgba(164,132,84,.13) 4px 5px);
  border-color:rgba(164,132,84,.2);
}
#vowScrollSheet .vsNum{
  position:absolute;
  top:2px;left:4px;
  font-size:9px;
  font-weight:700;
  color:#7e6442;
  line-height:1;
}
#vowScrollSheet .vsStamp{
  width:62%;height:62%;
  margin:5px 0 0 3px;
  border:1.8px solid #b53427;
  border-radius:4px;
  display:grid;place-items:center;
  color:#b53427;
  font:700 clamp(12px,3.5vw,15px)/1 Georgia,"Songti SC","Noto Serif SC",serif;
  background:rgba(181,52,39,.05);
  box-shadow:inset 0 0 0 1px rgba(181,52,39,.18);
  transform:rotate(var(--rot,-2deg));
}
#vowScrollSheet .vsCell.perfect .vsStamp{
  border-color:#9e2217;
  background:rgba(181,52,39,.11);
  box-shadow:0 0 0 1.5px rgba(212,158,54,.65),inset 0 0 0 1px rgba(181,52,39,.25);
}
#vowScrollSheet .vsCell.today{
  border:2px solid #d49e36;
  background:#fff8e3;
  box-shadow:0 0 10px rgba(212,158,54,.36);
  z-index:1;
}
#vowScrollSheet .vsTodayTag{
  position:absolute;
  bottom:-6px;left:50%;
  transform:translateX(-50%);
  background:#cfa046;
  color:#231507;
  font:800 7.5px/1 system-ui;
  letter-spacing:.05em;
  padding:2px 4px;
  border-radius:4px;
  white-space:nowrap;
}
#vowScrollSheet .vsMile{
  font-size:8px;
  font-weight:700;
  color:#7a5b32;
  text-align:center;
  line-height:1.1;
  margin-top:6px;
}
#vowScrollSheet .vsMile b{
  display:block;
  font-size:11px;
  line-height:1;
  color:#b07a24;
  margin-bottom:1px;
}

#vowScrollSheet .vsFooter{
  margin-top:14px;
  text-align:center;
}
#vowScrollSheet .vsMilePill{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  max-width:100%;
  padding:7px 12px;
  border-radius:999px;
  background:linear-gradient(135deg,#183d36,#0e2422);
  border:1.5px solid #d9ab56;
  color:#ffe9b0;
  font:700 11px/1.25 system-ui;
  box-shadow:0 3px 12px rgba(20,38,34,.26);
}
#vowScrollSheet .vsHint{
  margin:8px 0 0;
  font-size:11.5px;
  color:#755c3e;
}

@media (prefers-reduced-motion:reduce){
  #habits .row.vow-juiced label::after,#habits .row.vow-juiced,.tabs a.vow-game-hit{animation:none}
  #vowScrollOverlay,#vowScrollSheet,#vowBanner{transition:none}
}
`;

  let audioCtx = null;
  let fxLayer = null;
  let lastCheckedCount = -1;
  let lastTapPos = null;
  let lastFxAt = 0;

  function ensureStyles() {
    if (document.getElementById('wukongTodayFeedbackCSS')) return;
    const s = document.createElement('style');
    s.id = 'wukongTodayFeedbackCSS';
    s.textContent = STYLES;
    document.head.appendChild(s);
  }

  function ensureFxLayer() {
    if (fxLayer && document.body.contains(fxLayer)) return fxLayer;
    fxLayer = document.createElement('div');
    fxLayer.id = 'vowFxLayer';
    document.body.appendChild(fxLayer);
    return fxLayer;
  }

  // Safe local date key helper matching app.js key(offset)
  function dateKey(offset = 0) {
    if (typeof key === 'function') return key(offset);
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }

  function readSave() {
    if (typeof db !== 'undefined' && db && typeof db === 'object') return db;
    try { return JSON.parse(localStorage.getItem('wukong1') || 'null') || { days: {}, tasks: [], wins: 0 }; }
    catch { return { days: {}, tasks: [], wins: 0 }; }
  }

  function dayScore(d) {
    if (!d) return 0;
    if (typeof score === 'function') return score(d);
    return (d.done?.length || 0) * 10;
  }

  function isPerfect(d) {
    if (!d) return false;
    if (typeof fullDay === 'function') return fullDay(d);
    return !!d.full && (d.done?.length || 0) >= d.full;
  }

  function getActiveStreak(save) {
    if (typeof activeStreak === 'function') { try { return activeStreak(); } catch {} }
    const days = save.days || {};
    let s = 0;
    const start = dayScore(days[dateKey(0)]) ? 0 : 1;
    while (dayScore(days[dateKey(start + s)])) s++;
    return s;
  }

  function getPerfectStreak(save) {
    if (typeof fullStreak === 'function') {
      const todayD = save.days?.[dateKey(0)];
      return fullStreak(isPerfect(todayD) ? 0 : 1);
    }
    const days = save.days || {};
    let s = 0;
    const start = isPerfect(days[dateKey(0)]) ? 0 : 1;
    while (isPerfect(days[dateKey(start + s)])) s++;
    return s;
  }

  function getLiveStatus(save) {
    const streak = getActiveStreak(save);
    const pStreak = getPerfectStreak(save);
    const days = save.days || {};
    const todayRec = days[dateKey(0)] || { done: [], copper: 0 };
    let totalTasks = (save.tasks || []).length || 5;
    if (typeof dueVows === 'function') { try { totalTasks = dueVows().length; } catch {} }
    const doneToday = todayRec.done?.length || 0;

    let aura = { id: 'neutral', label: 'Steady' };
    if (typeof WukongHabitProgression !== 'undefined') {
      aura = WukongHabitProgression.getDailyAura(days, dateKey);
    }

    let isKing = false;
    let habitXp = 0;
    let nextCampLine = 'Next: Enter Flower-Fruit Mountain';
    if (typeof Fighter !== 'undefined') {
      try {
        habitXp = typeof Fighter.habitXP === 'function' ? Fighter.habitXP() : 0;
        isKing = typeof Fighter.rank === 'function' ? !!Fighter.rank().king : false;
        const f = Fighter.normalize(save.fighter || {});
        if (Fighter.ready(f)) {
          nextCampLine = 'All 4 Foothill Camps cleared · Build the Raft at South Bank';
        } else {
          const idx = Fighter.index(f);
          const camp = Fighter.camps[Math.min(3, idx)];
          const armorNote = idx >= 2 && !isKing ? ` · ${Math.max(0, 100 - habitXp)} Habit XP to Armor Piercing` : ` · Drops ${camp.short}`;
          nextCampLine = `Next Camp: ${camp.name} (Stages ${camp.first}–${camp.last})${armorNote}`;
        }
      } catch {}
    }

    let buffText = 'Steady Aura · Standard combat stats';
    if (aura.id === 'cultivated') {
      buffText = isKing
        ? 'Cultivated + Monkey King · +25% ATK, −15% Dmg, Armor Piercing'
        : 'Cultivated Aura · +25% ATK, −15% Dmg Taken';
    } else if (aura.id === 'rusty') {
      buffText = 'Rusty Aura (−10% ATK, +30% Dmg) · Check 1 habit to restore';
    } else if (doneToday === 0) {
      buffText = 'Steady Aura · Check 1 habit today for +25% ATK';
    }

    return { streak, pStreak, doneToday, totalTasks, todayCopper: todayRec.copper || 0, aura, isKing, habitXp, buffText, nextCampLine };
  }

  // --- 1. Crisp Pentatonic Jade Chime (Web Audio API, zero external assets) ---
  function playChime(isFullDay = false) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      // Warm Chinese pentatonic interval (D5 -> A5, or D5 -> F#5 -> A5 -> D6 on full day)
      const notes = isFullDay ? [587.33, 739.99, 880.0, 1174.66] : [587.33, 880.0];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0.0001, now + i * 0.065);
        gain.gain.exponentialRampToValueAtTime(isFullDay ? 0.11 : 0.085, now + i * 0.065 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + (isFullDay ? 0.58 : 0.36));
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.62);
      });
    } catch {}
  }

  // --- 2. Watercolor Particles Arcing into ⚔ Game Tab ---
  function launchParticles(originX, originY, rewardLabel) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const gameTab = document.querySelector('.tabs a[href="#game"]');
    if (!gameTab) return;

    const layer = ensureFxLayer();
    const targetRect = gameTab.getBoundingClientRect();
    const tx = targetRect.left + targetRect.width * 0.5;
    const ty = targetRect.top + targetRect.height * 0.5;

    // Floating reward callout pill (+10 XP · +5 copper)
    if (rewardLabel) {
      const tag = document.createElement('div');
      tag.className = 'vowFloatTag';
      tag.textContent = rewardLabel;
      layer.appendChild(tag);
      const startTime = performance.now();
      const dur = 950;
      const startX = Math.max(16, Math.min(window.innerWidth - 180, originX - 55));
      const startY = originY - 12;
      const stepTag = (now) => {
        const p = Math.min(1, (now - startTime) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        const x = startX + (tx - 60 - startX) * ease * 0.28;
        const y = startY - 42 * ease;
        const op = p < 0.2 ? p / 0.2 : p > 0.72 ? (1 - p) / 0.28 : 1;
        tag.style.transform = `translate3d(${x}px,${y}px,0) scale(${0.92 + 0.1 * Math.sin(p * Math.PI)})`;
        tag.style.opacity = String(Math.max(0, op));
        if (p < 1) requestAnimationFrame(stepTag);
        else tag.remove();
      };
      requestAnimationFrame(stepTag);
    }

    // 14 golden/jade watercolor motes arcing along Bezier curves to ⚔ Game
    const colors = ['#ffe28a', '#f5bc4f', '#8ee6c0', '#fff4cc', '#e8a838'];
    let hitTriggered = false;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('span');
      mote.className = 'vowMote';
      const size = 4 + Math.random() * 5;
      const col = colors[i % colors.length];
      mote.style.width = size + 'px';
      mote.style.height = size + 'px';
      mote.style.background = col;
      mote.style.boxShadow = `0 0 ${size * 2}px ${col}`;
      layer.appendChild(mote);

      const sx = originX + (Math.random() - 0.5) * 44;
      const sy = originY + (Math.random() - 0.5) * 14;
      const cx = (sx + tx) * 0.5 + (Math.random() - 0.5) * 130;
      const cy = Math.min(sy, ty) - 30 - Math.random() * 65;
      const delay = i * 24;
      const dur = 500 + Math.random() * 220;
      const t0 = performance.now() + delay;

      const tick = (now) => {
        if (now < t0) {
          mote.style.opacity = '0';
          return requestAnimationFrame(tick);
        }
        const p = Math.min(1, (now - t0) / dur);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const u = 1 - e;
        const x = u * u * sx + 2 * u * e * cx + e * e * tx;
        const y = u * u * sy + 2 * u * e * cy + e * e * ty;
        const scale = p < 0.25 ? p * 4 : (1 - p) * 1.35;
        mote.style.transform = `translate3d(${x}px,${y}px,0) scale(${Math.max(0.2, scale)})`;
        mote.style.opacity = String(p > 0.85 ? (1 - p) / 0.15 : 0.92);
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          mote.remove();
          if (!hitTriggered) {
            hitTriggered = true;
            gameTab.classList.remove('vow-game-hit');
            void gameTab.offsetWidth;
            gameTab.classList.add('vow-game-hit');
            setTimeout(() => gameTab.classList.remove('vow-game-hit'), 500);
          }
        }
      };
      requestAnimationFrame(tick);
    }
  }

  function triggerCheckJuice(rowEl) {
    const now = performance.now();
    if (now - lastFxAt < 250) return;
    lastFxAt = now;
    const save = readSave();
    const todayRec = save.days?.[dateKey(0)] || { done: [] };
    const isFull = isPerfect(todayRec);

    // Brushstroke animation on the row
    if (rowEl) {
      rowEl.classList.remove('vow-juiced');
      void rowEl.offsetWidth;
      rowEl.classList.add('vow-juiced');
      setTimeout(() => rowEl.classList.remove('vow-juiced'), 650);
    }

    // Parse exact real reward from #payout if visible
    const payoutEl = document.getElementById('payout');
    let label = '+10 XP';
    if (payoutEl && !payoutEl.hidden && payoutEl.textContent) {
      const m = payoutEl.textContent.match(/\+\d+\s*XP(?:\s*·\s*\+\d+\s*copper)?/i);
      if (m) label = m[0];
    }

    let ox = window.innerWidth * 0.45;
    let oy = window.innerHeight * 0.55;
    if (rowEl) {
      const r = rowEl.getBoundingClientRect();
      ox = r.left + Math.min(r.width * 0.45, 140);
      oy = r.top + r.height * 0.5;
    } else if (lastTapPos) {
      ox = lastTapPos.x;
      oy = lastTapPos.y;
    }

    playChime(isFull);
    launchParticles(ox, oy, label);
    refreshBanner();
  }

  // --- 3. Morning Vow / Evening Recap Banner ---
  function isBannerDismissedToday() {
    const q = new URLSearchParams(location.search);
    if (q.has('showbanner')) return false;
    try { return localStorage.getItem(BANNER_KEY) === dateKey(0); }
    catch { return false; }
  }

  function dismissBannerToday() {
    try { localStorage.setItem(BANNER_KEY, dateKey(0)); }
    catch {}
  }

  function refreshBanner() {
    const todayEl = document.getElementById('today');
    if (!todayEl) return;
    if (isBannerDismissedToday()) {
      const old = document.getElementById('vowBanner');
      if (old) old.remove();
      return;
    }

    const save = readSave();
    const st = getLiveStatus(save);
    const hour = new Date().getHours();
    // Always greet as "Morning Vow" when starting a fresh day (0 habits logged yet) or before 6 PM;
    // switch to "Evening Recap" at/after 6 PM once habits have been logged.
    const evening = (hour >= 18 || hour < 5) && st.doneToday > 0;

    let banner = document.getElementById('vowBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'vowBanner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', evening ? 'Evening recap' : 'Morning vow');
      const hero = document.getElementById('hero');
      todayEl.insertBefore(banner, hero || todayEl.firstChild);
    }
    banner.classList.toggle('evening', evening);

    const streakLabel = st.streak > 0 ? `${st.streak}-Day Streak` : 'Day 1 Vow';
    const headline = evening
      ? `${st.doneToday}/${st.totalTasks} Habits Today · +${st.todayCopper} Copper`
      : `${streakLabel} · ${st.buffText}`;
    const subline = evening
      ? `${st.buffText} · ${st.nextCampLine}`
      : st.nextCampLine;

    banner.innerHTML = `
      <div class="vbIcon" aria-hidden="true">${evening ? '🏮' : '☀'}</div>
      <div class="vbBody">
        <div class="vbTitle">${evening ? 'Evening Recap' : 'Morning Vow'}</div>
        <div class="vbBuff">${headline}</div>
        <div class="vbNext">${subline}</div>
      </div>
      <button type="button" class="vbClose" aria-label="Dismiss daily vow banner">✕</button>
    `;

    banner.querySelector('.vbClose').addEventListener('click', (e) => {
      e.stopPropagation();
      dismissBannerToday();
      banner.classList.add('out');
      setTimeout(() => banner.remove(), 320);
    });
  }

  // --- 4. Cinnabar Seal 30-Day Vow Scroll ---
  function injectScrollTrigger() {
    const streakEl = document.getElementById('streak');
    if (!streakEl || !streakEl.parentElement) return;
    if (document.getElementById('vowScrollTrigger')) return;

    const btn = document.createElement('button');
    btn.id = 'vowScrollTrigger';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open 30-Day Vow Scroll calendar');
    btn.innerHTML = '<span class="vsSealMini" aria-hidden="true">印</span><span>30-Day</span>';
    btn.addEventListener('click', openScroll);

    // Group streak + button neatly on the right side of the date row
    const wrap = document.createElement('span');
    wrap.style.display = 'inline-flex';
    wrap.style.alignItems = 'center';
    wrap.style.flexShrink = '0';
    streakEl.parentElement.insertBefore(wrap, streakEl);
    wrap.appendChild(streakEl);
    wrap.appendChild(btn);
  }

  function build30DayCells(save) {
    const days = save.days || {};
    const todayStr = dateKey(0);
    const allDates = Object.keys(days).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && dayScore(days[k]) > 0).sort();

    // Anchor Day 1 to the earliest active day (rolling in 30-day cycles if >30 days elapsed),
    // or Today for brand-new users so their first seal stamps Day 1 immediately.
    let startDate = new Date(todayStr + 'T12:00:00');
    if (allDates.length) {
      const first = new Date(allDates[0] + 'T12:00:00');
      const diffDays = Math.max(0, Math.floor((startDate - first) / 86400000));
      const cycleStartOffset = Math.floor(diffDays / 30) * 30;
      startDate = new Date(first.getTime() + cycleStartOffset * 86400000);
    }

    const cells = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(startDate.getTime() + i * 86400000);
      const iso = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      const rec = days[iso];
      const completed = dayScore(rec) > 0;
      const perfect = isPerfect(rec);
      const isToday = iso === todayStr;
      const isFuture = iso > todayStr;
      const milestone = MILESTONES.find(m => m.day === i + 1);
      const rot = ((i * 7) % 7) - 3; // subtle organic hand-stamped angle (-3deg..+3deg)

      let inner = `<span class="vsNum">${i + 1}</span>`;
      if (!completed && rec?.grace) {
        inner += `<span class="vsStamp vsRest" style="--rot:${rot}deg" title="${iso} · Grace Scroll rest">休</span>`;
      } else if (completed) {
        inner += `<span class="vsStamp" style="--rot:${rot}deg" title="${iso}${perfect ? ' · Perfect Day' : ''}">${SEALS[i]}</span>`;
      } else if (milestone && isFuture) {
        inner += `<div class="vsMile"><b>${milestone.icon}</b>${milestone.label}</div>`;
      }
      if (isToday) {
        inner += `<span class="vsTodayTag">TODAY</span>`;
      }

      const cls = ['vsCell', completed ? 'done' : '', perfect ? 'perfect' : '', isToday ? 'today' : ''].filter(Boolean).join(' ');
      cells.push(`<div class="${cls}" aria-label="Day ${i + 1}${completed ? ', sealed' : ''}${isToday ? ', today' : ''}">${inner}</div>`);
    }
    // 5 subtle hatched padding slots to complete the 7x5 grid cleanly
    for (let p = 0; p < 5; p++) cells.push('<div class="vsCell pad" aria-hidden="true"></div>');
    return cells.join('');
  }

  function openScroll() {
    ensureStyles();
    const existing = document.getElementById('vowScrollOverlay');
    if (existing) existing.remove();

    const save = readSave();
    const st = getLiveStatus(save);
    const nextMile = MILESTONES.find(m => m.day > st.pStreak) || MILESTONES[MILESTONES.length - 1];
    const buffShort = st.aura.id === 'cultivated'
      ? 'ACTIVE BUFF: +25% ATK · −15% DMG'
      : st.aura.id === 'rusty'
        ? 'AURA RUSTY · CHECK 1 HABIT TODAY'
        : 'STEADY AURA · CHECK 1 HABIT FOR +25% ATK';

    const overlay = document.createElement('div');
    overlay.id = 'vowScrollOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '30-Day Vow Scroll');
    overlay.innerHTML = `
      <div id="vowScrollSheet">
        <div class="vsHandle" aria-hidden="true"></div>
        <div class="vsFrame">
          <div class="vsHead">
            <span class="vsHeadSeal" aria-hidden="true">印</span>
            <h2>30-DAY VOW SCROLL</h2>
          </div>
          <div class="vsSub">${st.streak}-DAY STREAK · ${buffShort}</div>
          <div class="vsRule" aria-hidden="true"><i></i><b>◆</b><i></i></div>
          <div class="vsGrid">${build30DayCells(save)}</div>
          <div class="vsFooter">
            <div class="vsMilePill">✦ Next Milestone: ${nextMile.full}</div>
            <p class="vsHint">Swipe down or tap outside to return to Today</p>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      overlay.classList.remove('open');
      window.removeEventListener('keydown', onEsc);
      setTimeout(() => overlay.remove(), 300);
    };
    const onEsc = (e) => { if (e.key === 'Escape') close(); };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    window.addEventListener('keydown', onEsc);

    document.body.appendChild(overlay);
    if (typeof window.attachSwipeDown === 'function') {
      window.attachSwipeDown(overlay.querySelector('#vowScrollSheet'), close);
    }
    requestAnimationFrame(() => overlay.classList.add('open'));
  }

  // --- Wire up live DOM listeners (non-invasive) ---
  function init() {
    ensureStyles();
    injectScrollTrigger();
    refreshBanner();

    const habitsEl = document.getElementById('habits');
    if (habitsEl) {
      // Remember pointer position for counter/timer completions too
      habitsEl.addEventListener('pointerdown', (e) => {
        lastTapPos = { x: e.clientX, y: e.clientY };
      }, { passive: true });

      // Track baseline done count
      lastCheckedCount = readSave().days?.[dateKey(0)]?.done?.length || 0;

      // Checkbox completion listener (fires right after app.js checkHabit updates DOM)
      habitsEl.addEventListener('change', (e) => {
        if (e.target && e.target.type === 'checkbox' && e.target.checked) {
          const rowId = e.target.closest('[data-record]')?.dataset.record;
          // Wait 1 microtask for app.js draw() to finish re-rendering #habits & #payout
          setTimeout(() => {
            const freshRow = rowId
              ? [...habitsEl.querySelectorAll('[data-record]')].find(el => el.dataset.record === rowId)
              : null;
            triggerCheckJuice(freshRow);
            lastCheckedCount = readSave().days?.[dateKey(0)]?.done?.length || 0;
          }, 20);
        } else {
          setTimeout(() => {
            lastCheckedCount = readSave().days?.[dateKey(0)]?.done?.length || 0;
            refreshBanner();
          }, 20);
        }
      });

      // Also catch counter/timer habit completions via #payout visibility changes
      const payoutEl = document.getElementById('payout');
      if (payoutEl) {
        const mo = new MutationObserver(() => {
          const nowCount = readSave().days?.[dateKey(0)]?.done?.length || 0;
          if (!payoutEl.hidden && nowCount > lastCheckedCount) {
            lastCheckedCount = nowCount;
            triggerCheckJuice(null);
          }
        });
        mo.observe(payoutEl, { attributes: true, attributeFilter: ['hidden'] });
      }
    }

    // Re-sync Morning Vow banner on tab switch, iOS PWA resume, focus, and calendar day rollover
    let lastDaySeen = dateKey(0);
    const syncDailyBanner = () => {
      const todayNow = dateKey(0);
      if (todayNow !== lastDaySeen) lastDaySeen = todayNow;
      if ((location.hash || '#today') === '#today') {
        injectScrollTrigger();
        refreshBanner();
      }
    };
    window.addEventListener('hashchange', syncDailyBanner);
    window.addEventListener('focus', syncDailyBanner);
    window.addEventListener('pageshow', syncDailyBanner);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncDailyBanner();
    });
    setInterval(() => {
      if (dateKey(0) !== lastDaySeen) syncDailyBanner();
    }, 60000);
  }

  window.WukongTodayFeedback = {
    openScroll,
    refreshBanner,
    resetBanner() {
      try { localStorage.removeItem(BANNER_KEY); } catch {}
      refreshBanner();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
