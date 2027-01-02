// Wukong's Vow — Habit-to-RPG Feedback Pack for #today (Standalone Zero-Conflict Drop-In)
// 1. Tactile Check-Off Juice (brushstroke strike-through, Web Audio chime, arcing watercolor particles into ⚔ Game tab)
// 2. Cinnabar Seal 30-Day Vow Scroll (collapsible parchment bottom sheet stamped with red Chinese seals)
// 3. Morning Vow / Evening Recap Banner (1-tap dismissible daily card wired to live Aura, Streak & Fighter Camp data)
// Leaves app.js, style.css, fighter.js, and localStorage.wukong1 completely untouched.
(() => {
  if (window.WukongTodayFeedback) return;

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
  touch-action:pan-x pan-y;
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

#vowScrollSheet button.vsCell{
  margin:0;min-height:0;min-width:0;width:100%;
  font:inherit;color:inherit;box-shadow:none;
  cursor:pointer;touch-action:pan-x pan-y;
}
#vowScrollSheet button.vsCell.today{box-shadow:0 0 10px rgba(212,158,54,.36)}
#vowScrollSheet button.vsCell[aria-pressed="true"]{outline:2.5px solid #1f5a4c;outline-offset:1px;background:#fffdf4}
#vowScrollSheet [hidden]{display:none!important}
#vowScrollSheet .vsNav{display:flex;align-items:center;justify-content:space-between;margin:0 0 9px;font:600 12px/1 system-ui;color:#5b442b}
#vowScrollSheet .vsNav button,#vowScrollSheet .vdClose{
  margin:0;min-height:34px;padding:0 11px;border-radius:9px;
  background:rgba(255,250,238,.8);border:1px solid rgba(164,132,84,.5);
  color:#5b442b;font:600 12px/1 system-ui;box-shadow:none;
}
#vowScrollSheet .vsNav button:disabled{opacity:.35}
#vowScrollSheet .vsDay{margin-top:14px;padding:12px;border-radius:12px;background:rgba(255,252,243,.86);border:1px solid rgba(164,132,84,.45);text-align:left;color:#2b2015}
#vowScrollSheet .vdHead{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
#vowScrollSheet .vdHead strong{display:block;font:700 17px/1.2 Georgia,serif;color:#241c13}
#vowScrollSheet .vdHead small{display:block;margin-top:3px;font:600 12px/1.3 system-ui;letter-spacing:0;text-transform:none;color:#a03125}
#vowScrollSheet .vdClose{width:34px;padding:0;flex:none}
#vowScrollSheet .vdEarned{display:flex;gap:6px;margin-top:9px}
#vowScrollSheet .vdEarned span{padding:4px 9px;border-radius:999px;background:#183d36;color:#ffe9b0;font:700 11.5px/1.2 system-ui}
#vowScrollSheet .vdVows{list-style:none;margin:10px 0 0;padding:0;font:500 14px/1.35 system-ui}
#vowScrollSheet .vdVows li{position:relative;padding:4px 0 4px 22px;overflow-wrap:anywhere}
#vowScrollSheet .vdVows li::before{content:"✓";position:absolute;left:2px;color:#1f6b57;font-weight:800}
#vowScrollSheet .vdHealth{margin:9px 0 0;padding-top:8px;border-top:1px solid rgba(164,132,84,.35);font:500 13px/1.4 system-ui}
#vowScrollSheet .vdHealth div{display:flex;justify-content:space-between;gap:12px;padding:2px 0}
#vowScrollSheet .vdHealth dt{color:#755c3e}
#vowScrollSheet .vdHealth b{color:inherit}
#vowScrollSheet .vdHealth dd{margin:0;color:#2b2015;text-align:right}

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
  #vowScrollOverlay,#vowScrollSheet{transition:none}
}
`;

  let audioCtx = null;
  let fxLayer = null;
  let lastCheckedCount = -1;
  let lastTapPos = null;
  let lastFxAt = 0;
  let rewardHoldTimer = 0;
  let rewardFadeTimer = 0;

  function motionReduced() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.anim === 'off';
  }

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
    let aura = { id: 'neutral', label: 'Headband at rest' };
    if (typeof WukongHabitProgression !== 'undefined') {
      aura = WukongHabitProgression.getDailyAura(days, dateKey);
    }

    return { streak, pStreak, aura };
  }

  // --- 1. Vow bell: a small temple bell, soft and slow to fade (no sound file). Settings > Fight sounds and vow bell. ---
  const BELL_LOUD = 0.05;                                        // 0 = silent, 1 = full
  const BELL = [[1, 1, 1.1], [2.76, 0.32, 0.5], [5.4, 0.1, 0.2]]; // pitch, loudness and seconds of each part of the ring
  function playChime(isFullDay = false) {
    window.HomeSounds?.keep();                                   // two bamboo knocks under the bell, own switch
    if (window.FightSounds && !FightSounds.on()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
      if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = (window.__wvUiAudioCtx && window.__wvUiAudioCtx.state !== 'closed') ? window.__wvUiAudioCtx : (window.__wvUiAudioCtx = new AC());
      }
      const fire = () => {
        if (!audioCtx || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime;
        // Warm Chinese pentatonic interval (D5 -> A5, or D5 -> F#5 -> A5 -> D6 on full day)
        const notes = isFullDay ? [587.33, 739.99, 880.0, 1174.66] : [587.33, 880.0];
        notes.forEach((freq, i) => {
          const at = now + i * 0.13;
          for (const [pitch, loud, fade] of BELL) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.value = freq * pitch;
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(BELL_LOUD * loud, at + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + fade);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(at);
            osc.stop(at + fade + 0.05);
          }
        });
      };
      if (audioCtx.state === 'running') fire();
      else audioCtx.resume().then(fire).catch(() => {});
    } catch {}
  }

  // --- 2. Compact Anchored Reward Pill in Hero/Date Clearing (Phase 2) ---
  function clearAnchoredReward(immediate = false) {
    clearTimeout(rewardHoldTimer);
    clearTimeout(rewardFadeTimer);
    const pill = document.getElementById('wvRewardPill');
    if (!pill) {
      document.body.classList.remove('wv-reward-anchored');
      return;
    }
    if (immediate || motionReduced()) {
      pill.remove();
      document.body.classList.remove('wv-reward-anchored');
      return;
    }
    pill.classList.remove('show');
    pill.classList.add('hiding');
    rewardFadeTimer = setTimeout(() => {
      pill.remove();
      document.body.classList.remove('wv-reward-anchored');
    }, 155);
  }

  function showAnchoredReward(rewardLabel) {
    if (!rewardLabel) return;
    clearAnchoredReward(true);

    // Measure actual live clearing between Hero and Date row (never fixed screenshot coordinates)
    const dateRow = document.getElementById('v2DateRow');
    const heroEl = document.getElementById('v2Hero');
    const todayEl = document.getElementById('today');
    if (!dateRow || !todayEl || todayEl.hidden) return;

    const dateRect = dateRow.getBoundingClientRect();
    const heroTop = heroEl ? heroEl.getBoundingClientRect().top : 0;
    const minTop = Math.max(heroTop + 96, 84);
    const targetTop = Math.round(dateRect.top - 34);
    const hasClearing = dateRect.width > 0 && targetTop >= minTop && dateRect.top <= window.innerHeight - 100;

    if (!hasClearing) {
      // Fall back to existing inline #payout status area in normal flow
      document.body.classList.remove('wv-reward-anchored');
      return;
    }

    document.body.classList.add('wv-reward-anchored');
    const pill = document.createElement('div');
    pill.id = 'wvRewardPill';
    pill.setAttribute('aria-hidden', 'true'); // #payout remains the single role="status" live region
    pill.textContent = rewardLabel;
    pill.style.top = targetTop + 'px';
    document.body.appendChild(pill);

    if (motionReduced()) {
      pill.classList.add('show');
    } else {
      requestAnimationFrame(() => pill.classList.add('show'));
    }
    rewardHoldTimer = setTimeout(() => clearAnchoredReward(false), 1400);
  }

  function triggerCheckJuice(rowEl) {
    const now = performance.now();
    if (now - lastFxAt < 250) return;
    lastFxAt = now;
    const save = readSave();
    const todayRec = save.days?.[dateKey(0)] || { done: [] };
    const isFull = isPerfect(todayRec);

    // 160ms seal settle animation on the newly stamped row (respects reduced motion via CSS)
    if (rowEl && !motionReduced()) {
      rowEl.classList.remove('vow-juiced');
      void rowEl.offsetWidth;
      rowEl.classList.add('vow-juiced');
      setTimeout(() => rowEl.classList.remove('vow-juiced'), 240);
    }

    // Acknowledge ONLY real rewards reported by #payout (never invent copper/XP on undo or recheck)
    const payoutEl = document.getElementById('payout');
    let label = '';
    if (payoutEl && !payoutEl.hidden && payoutEl.textContent) {
      const m = payoutEl.textContent.match(/\+\d+\s*XP(?:\s*[·•]\s*\+\d+\s*copper)?/i);
      label = m ? m[0].replace(/•/g, '·') : payoutEl.textContent.trim();
    }

    playChime(isFull);
    if (label) showAnchoredReward(label);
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
    btn.innerHTML = '<span class="vsSealMini" aria-hidden="true">印</span><span>Last 30 days</span>';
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

  function build30DayCells(save, back = 0) {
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
      const cycle = Math.max(0, cycleStartOffset / 30 - back);
      startDate = new Date(first.getTime() + cycle * 30 * 86400000);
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
      const name = `Day ${i + 1}${completed ? ', sealed' : ''}${isToday ? ', today' : ''}`;
      // Today and every past day opens its record.
      cells.push(isFuture ? `<div class="${cls}" aria-label="${name}">${inner}</div>`
        : `<button type="button" class="${cls}" data-day="${iso}" data-num="${i + 1}" aria-pressed="false" aria-label="${name}, ${niceDate(iso)}">${inner}</button>`);
    }
    // 5 subtle hatched padding slots to complete the 7x5 grid cleanly
    for (let p = 0; p < 5; p++) cells.push('<div class="vsCell pad" aria-hidden="true"></div>');
    return cells.join('');
  }

  const esc30 = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const niceDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  // How many full 30-day scrolls lie behind the current one.
  function pastScrolls(save) {
    const first = Object.keys(save.days || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && dayScore(save.days[k]) > 0).sort()[0];
    return first ? Math.max(0, Math.floor((new Date(dateKey(0) + 'T12:00:00') - new Date(first + 'T12:00:00')) / 86400000 / 30)) : 0;
  }

  // The record of one day. View only: past days cannot be changed.
  function dayRecord(save, iso, num) {
    const rec = save.days?.[iso], done = rec?.done || [], log = rec?.log || [], goals = rec?.goals || [];
    const isToday = iso === dateKey(0);
    const state = isPerfect(rec) ? 'Perfect day' : done.length ? done.length + (done.length === 1 ? ' vow kept' : ' vows kept')
      : rec?.grace ? 'Rest day · Grace Scroll' : isToday ? 'Nothing logged yet' : dayScore(rec) ? 'Health logged' : 'Nothing logged';
    const amount = (v, goal, unit) => `<b>${(+v).toLocaleString('en-US')}</b>${goal ? ' / ' + (+goal).toLocaleString('en-US') : ''} ${unit}`;
    const health = [
      log[0] > 0 && ['Sleep', amount(log[0], goals[0], 'h')],
      log[1] > 0 && ['Calories', amount(log[1], goals[1], 'kcal')],
      (log[2] > 0 || log[3] > 0 || log[4] > 0) && ['Macros', `<b>${+log[2] || 0}</b>g protein · <b>${+log[3] || 0}</b>g carbs · <b>${+log[4] || 0}</b>g fat`]
    ].filter(Boolean);
    return `<div class="vdHead"><div><strong>${niceDate(iso)}</strong><small>Day ${num} · ${state}</small></div><button type="button" class="vdClose" aria-label="Close this day">✕</button></div>
      ${dayScore(rec) || rec?.copper ? `<div class="vdEarned"><span>+${dayScore(rec)} XP</span><span>+${rec.copper || 0} copper</span></div>` : ''}
      ${done.length ? `<ul class="vdVows">${done.map(t => `<li>${esc30(t)}</li>`).join('')}</ul>` : ''}
      ${health.length ? `<dl class="vdHealth">${health.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}`;
  }

  function openScroll() {
    ensureStyles();
    const existing = document.getElementById('vowScrollOverlay');
    if (existing) existing.remove();

    const save = readSave();
    const st = getLiveStatus(save);
    const nextMile = MILESTONES.find(m => m.day > st.pStreak) || MILESTONES[MILESTONES.length - 1];
    const rustyNeed = Math.max(1, (st.aura.target || 1) - (st.aura.done || 0));
    const buffShort = (st.aura.label + (st.aura.id === 'cultivated' ? ` · +${Math.round((st.aura.atkMult - 1) * 100)}% ATK` : st.aura.id === 'rusty' ? ` · keep ${rustyNeed} ${rustyNeed === 1 ? 'vow' : 'vows'} today` : ''));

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
            <h2>Last 30 days</h2>
          </div>
          <div class="vsSub">${st.streak} day streak · ${buffShort}</div>
          <div class="vsNav"${pastScrolls(save) ? '' : ' hidden'}><button type="button" class="vsOlder">‹ Earlier</button><span></span><button type="button" class="vsNewer">Later ›</button></div>
          <div class="vsGrid"></div>
          <div class="vsDay" aria-live="polite" hidden></div>
          <div class="vsFooter">
            <div class="vsMilePill">Next milestone: ${nextMile.full}</div>
            <p class="vsHint">Tap a past day to see its record</p>
          </div>
        </div>
      </div>
    `;

    // Browse scrolls and open days
    const grid = overlay.querySelector('.vsGrid'), dayBox = overlay.querySelector('.vsDay');
    const footer = overlay.querySelector('.vsFooter'), nav = overlay.querySelector('.vsNav');
    const total = pastScrolls(save);
    let back = 0;
    const showDay = (cell) => {
      grid.querySelectorAll('[aria-pressed="true"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      dayBox.hidden = !cell;
      footer.hidden = !!cell;
      if (!cell) return;
      cell.setAttribute('aria-pressed', 'true');
      dayBox.innerHTML = dayRecord(readSave(), cell.dataset.day, cell.dataset.num);
      dayBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const showScroll = () => {
      grid.innerHTML = build30DayCells(save, back);
      nav.querySelector('.vsOlder').disabled = back >= total;
      nav.querySelector('.vsNewer').disabled = back <= 0;
      nav.querySelector('span').textContent = 'Scroll ' + (total - back + 1) + ' of ' + (total + 1);
      showDay(null);
    };
    nav.querySelector('.vsOlder').onclick = () => { back = Math.min(total, back + 1); showScroll(); };
    nav.querySelector('.vsNewer').onclick = () => { back = Math.max(0, back - 1); showScroll(); };
    grid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-day]');
      if (cell) showDay(cell.getAttribute('aria-pressed') === 'true' ? null : cell);
    });
    dayBox.addEventListener('click', (e) => { if (e.target.closest('.vdClose')) showDay(null); });
    showScroll();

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

    const habitsEl = document.getElementById('habits');
    if (habitsEl) {
      // Phase 2: 80ms bamboo press state (cleared on release, scroll, or pointer cancel)
      let pressedRow = null;
      let pressStartY = 0;
      const clearRowPress = () => {
        if (pressedRow) {
          pressedRow.classList.remove('wv-vow-press');
          pressedRow = null;
        }
      };
      habitsEl.addEventListener('pointerdown', (e) => {
        lastTapPos = { x: e.clientX, y: e.clientY };
        if (habitsEl.classList.contains('editing')) return;
        if (e.target.closest('.vowTools, .vowEdit')) return;
        const row = e.target.closest('.vowMat > .row');
        if (!row) return;
        clearRowPress();
        pressedRow = row;
        pressStartY = e.clientY;
        row.classList.add('wv-vow-press');
      }, { passive: true });
      habitsEl.addEventListener('pointermove', (e) => {
        if (pressedRow && Math.abs(e.clientY - pressStartY) > 8) clearRowPress();
      }, { passive: true });
      window.addEventListener('pointerup', clearRowPress, { passive: true });
      window.addEventListener('pointercancel', clearRowPress, { passive: true });
      window.addEventListener('scroll', clearRowPress, { passive: true });

      // Track baseline done count
      lastCheckedCount = readSave().days?.[dateKey(0)]?.done?.length || 0;

      // Checkbox completion listener (fires right after app.js checkHabit updates DOM)
      habitsEl.addEventListener('change', (e) => {
        clearRowPress();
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
          // Undo: restore open circle cleanly with no reward or celebration
          clearAnchoredReward(true);
          setTimeout(() => {
            lastCheckedCount = readSave().days?.[dateKey(0)]?.done?.length || 0;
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

    // Phase 2: Bottom nav 70ms touch preview + preserve scroll on repeat tap of active tab
    const wireNavFeedback = () => {
      const nav = document.getElementById('v2Nav');
      if (!nav || nav.dataset.wvPhase2Nav) return;
      nav.dataset.wvPhase2Nav = '1';
      let pressedTab = null;
      let tabStartX = 0, tabStartY = 0;
      const clearTabPress = () => {
        if (pressedTab) {
          pressedTab.classList.remove('wv-tab-press');
          pressedTab = null;
        }
      };
      nav.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('button');
        if (!btn || btn.disabled) return;
        clearTabPress();
        if (!btn.classList.contains('chosen')) {
          pressedTab = btn;
          tabStartX = e.clientX;
          tabStartY = e.clientY;
          btn.classList.add('wv-tab-press');
        }
      }, { passive: true });
      nav.addEventListener('pointermove', (e) => {
        if (pressedTab && (Math.abs(e.clientX - tabStartX) > 10 || Math.abs(e.clientY - tabStartY) > 10)) {
          clearTabPress();
        }
      }, { passive: true });
      nav.addEventListener('pointerleave', clearTabPress, { passive: true });
      window.addEventListener('pointerup', clearTabPress, { passive: true });
      window.addEventListener('pointercancel', clearTabPress, { passive: true });

      // Tapping the already-active tab preserves current page and scroll position
      nav.addEventListener('click', (e) => {
        clearTabPress();
        const btn = e.target.closest('button');
        if (btn && btn.classList.contains('chosen')) {
          const y = window.scrollY;
          requestAnimationFrame(() => {
            if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
          });
        }
      }, true);
    };
    wireNavFeedback();
    setTimeout(wireNavFeedback, 250);

    // Phase 2: Rucksack & parchment scroll dialog 200ms open / 150ms close + focus & scroll restore
    if (!window.__wvDialogMotionPatched && typeof HTMLDialogElement !== 'undefined') {
      window.__wvDialogMotionPatched = true;
      const origShowModal = HTMLDialogElement.prototype.showModal;
      const origClose = HTMLDialogElement.prototype.close;
      const dlgState = new WeakMap();

      HTMLDialogElement.prototype.showModal = function () {
        if (this.id === '_') return origShowModal.apply(this, arguments);
        const st = dlgState.get(this) || {};
        clearTimeout(st.closeTimer);
        st.closing = false;
        st.invoker = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        st.scrollY = window.scrollY;
        dlgState.set(this, st);

        this.classList.remove('wv-dlg-closing');
        if (!motionReduced()) {
          this.classList.add('wv-dlg-opening');
        }
        origShowModal.apply(this, arguments);
        if (!motionReduced()) {
          void this.offsetWidth;
          requestAnimationFrame(() => this.classList.remove('wv-dlg-opening'));
        }
      };

      const finishClose = (dlg, args) => {
        const st = dlgState.get(dlg);
        if (st) {
          clearTimeout(st.closeTimer);
          st.closing = false;
        }
        dlg.classList.remove('wv-dlg-opening', 'wv-dlg-closing');
        if (dlg.open) origClose.apply(dlg, args);
        if (st) {
          if (typeof st.scrollY === 'number' && Math.abs(window.scrollY - st.scrollY) > 2) {
            window.scrollTo(0, st.scrollY);
          }
          if (st.invoker && document.body.contains(st.invoker) && !st.invoker.disabled) {
            try { st.invoker.focus({ preventScroll: true }); } catch {}
          }
          st.invoker = null;
        }
      };

      HTMLDialogElement.prototype.close = function () {
        if (!this.open || this.id === '_') return origClose.apply(this, arguments);
        const st = dlgState.get(this) || {};
        const args = arguments;
        if (motionReduced() || st.closing) {
          return finishClose(this, args);
        }
        st.closing = true;
        dlgState.set(this, st);
        this.classList.remove('wv-dlg-opening');
        this.classList.add('wv-dlg-closing');
        st.closeTimer = setTimeout(() => finishClose(this, args), 150);
      };

      // Smooth Escape key dismissal through the same 150ms close + focus restore path
      document.addEventListener('cancel', (e) => {
        const dlg = e.target;
        if (dlg instanceof HTMLDialogElement && dlg.open && dlg.id !== '_') {
          e.preventDefault();
          dlg.close();
        }
      }, true);
    }

    // Re-check the date row on tab switch, iOS PWA resume, focus, and calendar day rollover
    let lastDaySeen = dateKey(0);
    const syncDay = () => {
      const todayNow = dateKey(0);
      if (todayNow !== lastDaySeen) lastDaySeen = todayNow;
      if ((location.hash || '#today') === '#today') {
        injectScrollTrigger();
      }
    };
    window.addEventListener('hashchange', syncDay);
    window.addEventListener('focus', syncDay);
    window.addEventListener('pageshow', syncDay);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncDay();
    });
    setInterval(() => {
      if (dateKey(0) !== lastDaySeen) syncDay();
    }, 60000);
  }

  window.WukongTodayFeedback = {
    openScroll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
