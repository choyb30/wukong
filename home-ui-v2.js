// Wukong's Vow — Home Screen UI Upgrade (UI-only overlay)
// Strictly presentation & navigation layer: leaves combat, progression, saves, abilities,
// maps, quests, and evolution requirements 100% untouched.
(() => {
  if (window.WukongHomeUIv2) return;
  const todayEl = document.getElementById('today');
  const habitsEl = document.getElementById('habits');
  if (!todayEl || !habitsEl) return;

  const byId = id => document.getElementById(id);
  const PREFS_KEY = 'wukong_home_ui_v2_prefs';
  const WEATHER_KEY = 'wukong_home_ui_v2_weather';
  const PROFILE_KEY = 'wukong_profile_v1';
  const CHEV_SVG = '<svg class="v2-row-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  let wukongReady = false, weatherReady = false;
  let reminderDismissed = false;
  let currentTimeSlot = 'arvo';
  let activeOverlay = null; // null | 'journey' | 'settings'
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let prefs = { light: '', area: '', band: '', animations: true };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    if (saved && typeof saved === 'object') prefs = { ...prefs, ...saved };
  } catch {}
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }
  function animationsOff() {
    return reducedMotion.matches || prefs.animations === false;
  }

  // ---------- 1. Build Upgraded Home DOM inside #today (never rebuilt by app.js draw()) ----------
  const v2Hero = document.createElement('section');
  v2Hero.id = 'v2Hero';
  v2Hero.innerHTML = `
    <div class="v2-hud-top">
      <h1 class="v2-game-title">Wukong\u2019s Vow</h1>
      <div class="v2-headband-block">
        <div class="v2-headband-title" id="v2BandTitle">Headband loose</div>
        <svg class="v2-headband-glyph" viewBox="0 0 80 24" aria-hidden="true">
          <path d="M3 14Q16 19 36 17V5H25V11H31 M77 14Q64 19 44 17V5H55V11H49" stroke="#9c5c20" stroke-width="4" fill="none"/>
        </svg>
        <div class="v2-headband-buffs" id="v2BandBuffs">+25% attack \u00b7 15% less damage taken</div>
        <div class="v2-reminder-pill" id="v2ReminderPill" hidden role="status">
          <svg class="v2-rem-bell" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span id="v2ReminderText">0 vows left today</span>
          <button type="button" id="v2ReminderDismiss" aria-label="Dismiss reminder">\u00d7</button>
        </div>
      </div>
    </div>
    <div class="v2-stage whole-tree" id="v2Stage" data-form="awakening">
      <img id="v2PineTree" src="art/home-ui/pine_full.png" alt="">
      <img id="v2StaticForm" alt="" hidden>
      <canvas id="v2Movie" width="800" height="450" aria-label="Animated Wukong resting on a pine branch" hidden></canvas>
    </div>
    <canvas id="v2Sky" aria-hidden="true"></canvas>
  `;

  const v2DateRow = document.createElement('section');
  v2DateRow.id = 'v2DateRow';
  v2DateRow.innerHTML = `
    <button type="button" id="v2HistoryBtn" aria-label="Open 30-Day Vow Scroll calendar">\u2039 History</button>
    <strong id="v2TodayDate"></strong>
    <button type="button" id="v2GraceBtn" aria-label="Grace Scrolls"><img src="art/vow-scroll.webp" alt=""><span id="v2GraceCount">0 Grace Scrolls</span></button>
  `;

  const v2QiBar = document.createElement('div');
  v2QiBar.className = 'v2-qi-wrap';
  v2QiBar.setAttribute('aria-live', 'polite');
  v2QiBar.innerHTML = `
    <div class="v2-qi-frame">
      <div class="v2-qi-track"><div class="v2-qi-fill" id="v2QiFill"></div></div>
      <svg class="v2-qi-svg" viewBox="0 0 380 30" preserveAspectRatio="none" aria-hidden="true">
        <polygon class="qi-outer" points="14,1.5 366,1.5 378,15 366,28.5 14,28.5 2,15" fill="none" stroke="#473a2b" stroke-width="1.6"/>
        <polygon class="qi-outer" points="16,4 364,4 373,15 364,26 16,26 7,15" fill="none" stroke="#63533d" stroke-width="0.9" opacity="0.65"/>
        <polygon class="qi-tip" points="2,15 11,9 8,15 11,21" fill="#473a2b"/>
        <polygon class="qi-tip" points="378,15 369,9 372,15 369,21" fill="#473a2b"/>
      </svg>
      <span class="v2-qi-label" id="v2QiLabel">0 / 0 vows \u00b7 +0 / 0 XP</span>
    </div>
  `;

  todayEl.insertBefore(v2Hero, habitsEl);
  todayEl.insertBefore(v2DateRow, habitsEl);
  todayEl.insertBefore(v2QiBar, habitsEl);

  // ---------- 2. Floating Navigation Island + Journey (Profile) + Settings + Weather Dialog ----------
  const navVeil = document.createElement('div');
  navVeil.id = 'v2NavVeil';
  navVeil.setAttribute('aria-hidden', 'true');

  const navIsland = document.createElement('nav');
  navIsland.id = 'v2Nav';
  navIsland.setAttribute('aria-label', 'Primary navigation');
  navIsland.innerHTML = `
    <button type="button" data-tab="home" class="chosen" aria-pressed="true">
      <svg viewBox="0 0 24 24"><path d="M2 11L12 3 22 11M5 10V21H10V15H14V21H19V10"/></svg>Home
    </button>
    <button type="button" data-tab="game" aria-pressed="false">
      <svg viewBox="0 0 24 24"><path d="M4 3L8 4 18 15 15 18 4 8ZM13 20L20 13M17 17L21 21M4 21L10 15M4 13L11 20M14 8L18 4 21 3 20 8 17 11"/></svg>Game
    </button>
    <button type="button" data-tab="journey" aria-pressed="false">
      <svg viewBox="0 0 24 24"><path d="M4 9Q4 5 8 5H16Q20 5 20 9V21H4ZM9 5V2H15V5M4 12H20M10 11H14V15H10Z"/></svg>Journey
    </button>
    <button type="button" data-tab="settings" aria-pressed="false">
      <svg viewBox="0 0 24 24"><path d="M3 7H6M10 7H21M3 17H14M18 17H21"/><circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/></svg>Settings
    </button>
  `;

  const journeyBook = document.createElement('article');
  journeyBook.id = 'v2Journey';
  journeyBook.className = 'v2-book';
  journeyBook.hidden = true;
  journeyBook.innerHTML = `
    <h3>Profile</h3>
    <details class="v2-pfCard" id="v2ProfileCard">
      <summary class="v2-pfSummary">
        <div class="v2-pfHeroRow">
          <div class="v2-pfBigAv"><img id="v2PfAvatar" src="art/head-awakening.webp" alt="Wukong avatar"></div>
          <div class="v2-pfHeroText">
            <small id="v2PfFormTag">AWAKENING \u00b7 LV 1</small>
            <h4 id="v2PfNameDisplay">Stone Pilgrim</h4>
            <span id="v2PfStreakText">0-day streak \u00b7 0 Grace Scrolls</span>
          </div>
          <svg class="v2-pfChev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </div>
        <div class="v2-pfCultWrap" aria-label="Cultivation progress">
          <div class="v2-pfCultFill" id="v2PfCultFill"></div>
          <span class="v2-pfCultPct" id="v2PfCultPct">0% to next title</span>
        </div>
      </summary>
      <div class="v2-pfDrawerBody">
        <div class="v2-pfStats">
          <div class="v2-pfStat"><small>Habits Logged</small><b id="v2PfHabitsVal">0</b></div>
          <div class="v2-pfStat"><small>Stages Cleared</small><b id="v2PfStageVal">0</b></div>
        </div>
        <form class="v2-pfForm" id="v2PfNameForm">
          <input type="text" maxlength="24" id="v2PfNameInput" placeholder="Display name" aria-label="Display name">
          <button type="submit" class="v2-red-cta" id="v2PfSaveBtn" hidden>Save name</button>
        </form>
        <button type="button" class="v2-calFullBtn" id="v2PfCalendarBtn">
          <span>30-Day Calendar</span>${CHEV_SVG}
        </button>
        <button type="button" class="v2-calFullBtn" id="v2PfEvoBtn">
          <span>Evolution &amp; Forms</span>${CHEV_SVG}
        </button>
        <details class="v2-pfLoreWrap" id="v2PfLore">
          <summary><img src="art/vow-scroll.webp" alt=""><span>Mountain lore</span></summary>
          <div class="v2-pfLoreBody" id="v2PfLoreBody"></div>
        </details>
        <div class="v2-pfEraseFooter">
          <button type="button" id="v2PfEraseBtn" class="v2-eraseLink">Erase progress</button>
        </div>
      </div>
    </details>

    <div class="v2-pair-cards">
      <button type="button" id="v2BagBtn">
        <span class="v2-pack"></span>
        <span class="v2-bag-meta">
          <strong>Rucksack</strong>
          <small>Food, herbs &amp; supplies</small>
          <em class="v2-bag-copper" id="v2DailyCopper">0 copper</em>
        </span>
        ${CHEV_SVG}
      </button>
      <button type="button" id="v2VestBtn">
        <span class="v2-pack"></span>
        <span class="v2-bag-meta">
          <strong>Equipment</strong>
          <small>Weapon, armour &amp; gear</small>
        </span>
        ${CHEV_SVG}
      </button>
    </div>
  `;

  const settingsBook = document.createElement('article');
  settingsBook.id = 'v2Settings';
  settingsBook.className = 'v2-book';
  settingsBook.hidden = true;
  settingsBook.innerHTML = `
    <h2>Settings</h2>
    <h3>Mountain</h3>
    <button type="button" id="v2ClimateBtn">Weather &amp; location <span>\u203a</span></button>
    <label>Lighting
      <select id="v2LightSel">
        <option value="">Local time</option>
        <option value="sunrise">Sunrise (Tea)</option>
        <option value="morning">Morning (Tea)</option>
        <option value="day">Afternoon (Peach)</option>
        <option value="dusk">Dusk (Peach)</option>
        <option value="night">Night (Resting)</option>
      </select>
    </label>
    <label>Story background
      <select id="v2AreaSel">
        <option value="">Follow story progress</option>
        <option value="foothills">Flower-Fruit Foothills</option>
        <option value="peach">Peach Blossom Valley</option>
        <option value="bamboo">Bamboo Gorge</option>
        <option value="lingtai">Mount Lingtai</option>
        <option value="frost">Frosty Mountain</option>
        <option value="palace">Dragon Palace</option>
        <option value="underworld">The Underworld</option>
      </select>
    </label>
    <label>Headband animation
      <select id="v2BandSel">
        <option value="">Follow vows</option>
        <option value="easing">Easing (relief)</option>
        <option value="snug">Snug (tightening)</option>
        <option value="tight">Tight (glowing pain)</option>
      </select>
    </label>
    <label>Animations
      <input type="checkbox" id="v2AnimToggle" checked>
    </label>

    <h3>Sound</h3>
    <label>Bamboo sounds<input type="checkbox" id="v2SetHomeSounds"></label>
    <label>Music and wind<input type="checkbox" id="v2SetMusic"></label>
    <label>Footsteps<input type="checkbox" id="v2SetSteps"></label>
    <label>Fight sounds and vow bell<input type="checkbox" id="v2SetFightSounds"></label>

    <h3>Game</h3>
    <label id="v2SetStaffRow" hidden>Carry the staff<input type="checkbox" id="v2SetCarryStaff"></label>
    <label>Show frame rate<input type="checkbox" id="v2SetFps"></label>
    <label>Unlimited arena<input type="checkbox" id="v2SetFree"></label>

    <h3>Vows &amp; progress</h3>
    <button type="button" id="v2EditGoalsBtn">Edit vows &amp; sleep goal <span>\u203a</span></button>
    <button type="button" id="v2CodexBtn">Guide to fights and bosses <span>\u203a</span></button>
    <button type="button" id="v2HistoryListBtn">Journey history list <span>\u203a</span></button>
    <p class="v2-set-note">Progress stays in this browser. Export a backup before switching devices.</p>
    <div class="v2-set-btns">
      <button type="button" class="v2-pill-btn" id="v2ExportBtn">Export progress</button>
      <button type="button" class="v2-pill-btn" id="v2ImportBtn">Import progress</button>
    </div>
    <input hidden type="file" accept=".json" id="v2RestoreFile">
    <details id="v2HabitPowerDetails">
      <summary><span>Habit power breakdown</span></summary>
      <div id="v2HabitPowerBody"></div>
    </details>
  `;

  const weatherDlg = document.createElement('dialog');
  weatherDlg.id = 'v2Weather';
  weatherDlg.innerHTML = `
    <button aria-label="Close" type="button" id="v2WeatherCloseX">\u2715</button>
    <h2>Mountain weather</h2>
    <p id="v2WeatherReport" aria-live="polite"></p>
    <form class="v2-w-form" id="v2WeatherSearch">
      <input required minlength="2" placeholder="City or town" aria-label="City or town">
      <button type="submit">Find</button>
    </form>
    <div id="v2WeatherPlaces"></div>
    <button type="button" id="v2WeatherLoc">Use current location</button>
    <select id="v2WeatherSample" aria-label="Preview weather">
      <option value="">Live weather (or none)</option>
      <option value="Clear">Clear (leaves)</option>
      <option value="Cloudy">Cloudy</option>
      <option value="Rain">Rain</option>
      <option value="Thunderstorm">Thunderstorm</option>
      <option value="Fog">Fog</option>
      <option value="Snow">Snow</option>
    </select>
    <div class="v2-w-foot">
      <button type="button" id="v2WeatherForget">Clear place</button>
      <button type="button" class="gold" id="v2WeatherDone">Done</button>
    </div>
  `;

  document.body.append(navVeil, navIsland, journeyBook, settingsBook, weatherDlg);

  // ---------- 3. Helpers & Visibility State ----------
  function isHomeVisible() {
    if (document.hidden) return false;
    if (document.body.classList.contains('playing')) return false;
    if (todayEl.hidden) return false;
    if (activeOverlay !== null) return false;
    if (weatherDlg.open) return false;
    const dlg = document.querySelector('dialog[open]');
    if (dlg) return false;
    const lo = byId('loadout');
    if (lo && !lo.hidden) return false;
    const vs = byId('vowScrollOverlay');
    if (vs && vs.classList.contains('open')) return false;
    return true;
  }


  // Gentle Home wind. Independent of bamboo, combat and Pilgrimage.
  function startHomeBreeze(){
    const key='wv.home.breeze.muted'
    const btn=document.createElement('button')
    btn.id='wvHomeBreeze'
    btn.type='button'
    btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path class="air" d="M15.5 8.7Q18.5 12 15.5 15.3M18.5 5.8Q24 12 18.5 18.2"/><path class="off" d="M16 9.5L21 14.5M21 9.5L16 14.5"/></svg>'
    const style=document.createElement('style')
    style.textContent=`
      #today #v2Hero #wvHomeBreeze{
        appearance:none;display:grid;place-items:center;position:absolute;z-index:6;
        top:calc(8px + var(--v2-top-pad,env(safe-area-inset-top,0px)));left:max(10px,env(safe-area-inset-left,0px));
        background:none;color:inherit;margin:0;padding:0;border:0;box-shadow:none;
        width:44px;height:44px;min-height:44px;pointer-events:auto;cursor:pointer;touch-action:manipulation}
      #wvHomeBreeze[aria-pressed=true] .air,#wvHomeBreeze[aria-pressed=false] .off{display:none}
      #wvHomeBreeze:focus-visible{outline:2px solid currentColor}
    `
    document.head.append(style)
    v2Hero.append(btn)
    let muted=false,ctx,out,timer,away=false,started=false
    try{muted=localStorage.getItem(key)==='1'}catch{}
    function label(){
      btn.setAttribute('aria-label','Mute Home ambience')
      btn.setAttribute('aria-pressed',String(muted))
      btn.title=muted?'Unmute Home ambience':'Mute Home ambience'
    }
    function build(){
      const Audio=window.AudioContext||window.webkitAudioContext
      ctx=new Audio()
      const buffer=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate)
      const data=buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
      // A low breeze and a quieter rustle, moving independently.
      for(const [hz,depth,rate,level,offset] of [[430,108,.061,.021,0],[1440,320,.098,.004,3]]){
        const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),vol=ctx.createGain()
        src.buffer=buffer;src.loop=true
        band.type='bandpass';band.frequency.value=hz;band.Q.value=.88
        vol.gain.value=level
        const wave=ctx.createOscillator(),swing=ctx.createGain()
        wave.frequency.value=rate;swing.gain.value=depth
        wave.connect(swing).connect(band.frequency)
        src.connect(band).connect(vol).connect(out)
        wave.start();src.start(0,offset)
      }
    }
    function sync(gesture=false){
      const on=!muted&&!away&&location.hash!=='#game'&&isHomeVisible()
      if(!ctx&&(!on||!gesture))return
      try{
        if(!ctx)build()
        if(on&&(gesture||!started)&&ctx.state!=='running')ctx.resume().catch(()=>{})
        if(on===started)return
        started=on;clearTimeout(timer)
        out.gain.setTargetAtTime(on?1:0,ctx.currentTime,on?.68:.045)
        if(!on)timer=setTimeout(()=>{if(!started)ctx.suspend().catch(()=>{})},240)
      }catch{
        ctx?.close().catch(()=>{});ctx=null;started=false;muted=true;label()
        btn.title='Home ambience unavailable'
      }
    }
    label()
    btn.onclick=e=>{
      e.stopPropagation();muted=!muted
      try{localStorage.setItem(key,muted?'1':'0')}catch{}
      label();sync(true)
    }
    function unlock(e){if(!btn.contains(e.target))sync(true)}
    document.addEventListener('click',unlock,true)
    document.addEventListener('touchend',unlock,{capture:true,passive:true})
    document.addEventListener('keydown',unlock,true)
    document.addEventListener('visibilitychange',()=>sync())
    window.addEventListener('hashchange',()=>sync())
    window.addEventListener('pagehide',()=>{away=true;sync()})
    window.addEventListener('pageshow',()=>{away=false;sync()})
    const observer=new MutationObserver(()=>sync())
    for(const node of [todayEl,document.body,journeyBook,settingsBook,byId('loadout'),byId('vowScrollOverlay')]){
      if(node)observer.observe(node,{attributes:true,attributeFilter:['hidden','class']})
    }
    observer.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})
    return sync
  }
  var syncBreeze
  queueMicrotask(()=>{syncBreeze=startHomeBreeze()})
  function syncHomeVisibility() {
    syncBreeze?.()
    if (wukongReady) wukongVideo.sync();
    if (weatherReady) weatherState.sync();
  }

  // ---------- 4. Lighting & Time-of-Day Slot ----------
  function computeTimeSlot() {
    const h = new Date().getHours();
    const ov = prefs.light || '';
    if (ov === 'sunrise' || ov === 'morning') return 'morning';
    if (ov === 'night') return 'night';
    if (ov === 'day' || ov === 'dusk') return 'arvo';
    return (h >= 5 && h < 12) ? 'morning' : (h >= 20 || h < 5) ? 'night' : 'arvo';
  }
  function relight() {
    const h = new Date().getHours();
    const ov = prefs.light || '';
    const light = ov === 'morning' ? 'day' : (ov || (h < 5 || h >= 20 ? 'night' : h < 8 ? 'sunrise' : h >= 17 ? 'dusk' : 'day'));
    document.body.dataset.light = light;
    const slot = computeTimeSlot();
    document.body.dataset.timeslot = slot;
    if (slot !== currentTimeSlot) {
      currentTimeSlot = slot;
      if (wukongReady) wukongVideo.onSlotChange();
    } else if (wukongReady) {
      wukongVideo.redrawNow();
    }
  }

  // ---------- 5. Weather Engine (Top-Half #v2Sky, Pauses When Hidden) ----------
  const weatherState = (() => {
    const sample = byId('v2WeatherSample');
    const msg = byId('v2WeatherReport');
    const places = byId('v2WeatherPlaces');
    const c = byId('v2Sky');
    const g = c.getContext('2d');
    let W = 390, H = 392;

    function sizeSky() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = v2Hero.clientWidth || Math.min(430, window.innerWidth || 390);
      H = v2Hero.clientHeight || 392;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeSky();
    window.addEventListener('resize', sizeSky);

    let timer = null, inView = true, mode = '', area = null, seq = 0, busy = false;
    const cloud = document.createElement('canvas');
    cloud.width = cloud.height = 128;
    const cg = cloud.getContext('2d');
    const grad = cg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#eef5ff99');
    grad.addColorStop(1, '#eef5ff00');
    cg.fillStyle = grad;
    cg.fillRect(0, 0, 128, 128);

    function paint() {
      const t = animationsOff() ? 3 : performance.now() / 1000;
      g.clearRect(0, 0, W, H);
      if (!mode) return;
      const storm = mode === 'Thunderstorm', rain = storm || mode === 'Rain', snow = mode === 'Snow';
      g.fillStyle = storm ? 'rgba(14,28,54,.44)' : rain ? 'rgba(38,60,82,.30)' : snow ? 'rgba(215,235,255,.18)' : mode === 'Cloudy' ? 'rgba(75,92,116,.20)' : 'transparent';
      g.fillRect(0, 0, W, H);
      if (mode !== 'Clear') {
        g.save();
        g.globalAlpha = mode === 'Fog' ? 0.72 : 0.42;
        g.scale(1, .28);
        for (let i = 0; i < 8; i++) {
          const x = (i * 187 + t * 7) % (W + 360) - 180;
          const y = (mode === 'Fog' ? 70 + i * 85 : 30 + i * 24) / .28;
          g.drawImage(cloud, x - 185, y - 185, 370, 370);
        }
        g.restore();
      }
      if (storm && !animationsOff() && t % 11 < .32) {
        g.strokeStyle = '#fff8cc';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(W * 0.26, 40);
        g.lineTo(W * 0.19, 118);
        g.lineTo(W * 0.24, 112);
        g.lineTo(W * 0.15, 208);
        g.stroke();
      }
      const count = rain ? 140 : snow ? 96 : mode === 'Clear' ? 8 : 0;
      for (let i = 0; i < count; i++) {
        const y = ((i * 79 + t * (rain ? 310 + i % 7 * 22 : snow ? 32 + i % 13 : 20)) % (H + 40)) - 20;
        const x = (i * 137 + W + 40 - y * .22 + Math.sin(t + i) * 8) % (W + 40) - 20;
        g.beginPath();
        if (rain) {
          g.strokeStyle = 'rgba(232,250,255,.55)';
          g.lineWidth = .95;
          g.moveTo(x, y);
          g.lineTo(x - 3.5, y + 15);
          g.stroke();
        } else {
          g.fillStyle = snow ? 'rgba(255,254,250,.88)' : 'rgba(186,117,44,.65)';
          g.ellipse(x, y, snow ? 1.2 + i % 3 * .65 : 4.5, snow ? 1.2 + i % 3 * .65 : 1.5, t + i, 0, 7);
          g.fill();
        }
      }
    }

    function redraw() {
      clearInterval(timer);
      timer = null;
      mode = sample.value || area?.kind || '';
      document.body.toggleAttribute('data-wet', !!mode && mode !== 'Clear');
      document.body.dataset.weather = mode || '';
      if (wukongReady) wukongVideo.redrawNow();
      sizeSky();
      paint();
      if (mode && inView && isHomeVisible() && !animationsOff()) {
        timer = setInterval(paint, 50);
      }
    }

    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; redraw(); }).observe(c);
    reducedMotion.addEventListener('change', redraw);
    sample.onchange = redraw;

    const saveArea = () => {
      try {
        if (area) localStorage.setItem(WEATHER_KEY, JSON.stringify(area));
        else localStorage.removeItem(WEATHER_KEY);
      } catch {}
    };
    async function getJson(url) {
      const control = new AbortController();
      const timeout = setTimeout(() => control.abort(), 10000);
      try {
        const r = await fetch(url, { signal: control.signal });
        if (!r.ok) throw Error();
        return await r.json();
      } finally { clearTimeout(timeout); }
    }
    function status() {
      msg.textContent = area ? area.name + ' \u00b7 ' + (area.kind || 'Waiting for weather') : 'Choose a city or preview weather below.';
    }
    async function refresh() {
      if (!area || busy || document.hidden || Date.now() - area.time < 1800000) return;
      const a = area; busy = true; msg.textContent = 'Checking ' + a.name + '\u2026';
      try {
        const data = await getJson('https://api.open-meteo.com/v1/forecast?latitude=' + a.lat + '&longitude=' + a.lon + '&current=weather_code');
        if (a !== area) return;
        const k = data.current.weather_code;
        if (!Number.isFinite(k)) throw Error();
        a.kind = k >= 95 ? 'Thunderstorm' : k >= 85 || (k >= 71 && k <= 77) ? 'Snow' : k >= 51 ? 'Rain' : k >= 45 ? 'Fog' : k >= 2 ? 'Cloudy' : 'Clear';
        a.time = Date.now();
        saveArea(); status(); redraw();
      } catch {
        if (a === area) { status(); msg.textContent += a.kind ? ' \u00b7 Last saved weather' : ' \u00b7 Weather unavailable.'; }
      } finally { if (a === area) busy = false; }
    }
    function choose(name, lat, lon) {
      seq++; busy = false; places.replaceChildren(); sample.value = '';
      area = name ? { name, lat: lat.toFixed(2), lon: lon.toFixed(2), time: 0 } : null;
      saveArea(); status(); redraw(); refresh();
    }
    byId('v2WeatherForget').onclick = () => { choose(); byId('v2WeatherSearch').reset(); };
    byId('v2WeatherDone').onclick = () => weatherDlg.close();
    byId('v2WeatherCloseX').onclick = () => weatherDlg.close();
    weatherDlg.addEventListener('close', syncHomeVisibility);
    byId('v2WeatherLoc').onclick = () => {
      const n = ++seq; msg.textContent = 'Finding your area\u2026';
      const fail = () => { if (n === seq) msg.textContent = 'Location unavailable. Search by city instead.'; };
      if (!navigator.geolocation) return fail();
      navigator.geolocation.getCurrentPosition(p => { if (n === seq) choose('My area', p.coords.latitude, p.coords.longitude); }, fail, { timeout: 10000 });
    };
    byId('v2WeatherSearch').onsubmit = async e => {
      e.preventDefault();
      const n = ++seq; places.replaceChildren(); msg.textContent = 'Searching\u2026';
      try {
        const q = encodeURIComponent(e.target.elements[0].value.trim());
        const data = await getJson('https://geocoding-api.open-meteo.com/v1/search?name=' + q + '&count=4&language=en&format=json');
        if (n !== seq) return;
        msg.textContent = data.results?.length ? 'Choose your area' : 'No matches. Try a nearby town.';
        for (const p of data.results || []) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = [p.name, p.admin1, p.country].filter(Boolean).join(', ');
          b.onclick = () => choose(b.textContent, p.latitude, p.longitude);
          places.append(b);
        }
      } catch { if (n === seq) msg.textContent = 'Search unavailable. Check your connection.'; }
    };
    try { area = JSON.parse(localStorage.getItem(WEATHER_KEY)); } catch {}
    status();
    setInterval(refresh, 60000);
    window.addEventListener('online', refresh);
    return { sync: redraw, refresh };
  })();

  // ---------- 6. GPU WebGL Chroma-Key + Despill + Day/Dusk/Night/Weather Shading + Night Sleep Ping-Pong ----------
  const wukongVideo = (() => {
    const stageEl = byId('v2Stage');
    const pineTree = byId('v2PineTree');
    const staticForm = byId('v2StaticForm');
    const canvas = byId('v2Movie');

    const CLIPS = {
      0: {
        morning: 'art/home-ui/awakening-morning.mp4',
        arvo: 'art/home-ui/awakening.mp4',
        night: 'art/home-ui/awakening-night.mp4',
        easing: 'art/home-ui/awakening-headband-easing.mp4',
        snug: 'art/home-ui/awakening-headband-snug.mp4',
        tight: 'art/home-ui/awakening-headband-tight.mp4'
      },
      1: { morning: 'art/home-ui/disciple.mp4', arvo: 'art/home-ui/disciple.mp4', night: 'art/home-ui/disciple.mp4' }
    };

    let currentBand = 'rest', prevLiveBand = '', reliefTimer = null, inRelief = false;


    // Living Wukong 1
    const living = {sleep:'art/home-ui/living-sleep.mp4',staff:'art/home-ui/living-staff.mp4',yawn:'art/home-ui/living-yawn.mp4'};
    const failedLiving = new Set();
    let action='', healthDay='', workout=false, tired=false;
    let staffDue=Infinity, yawnDue=Infinity;
    const later = seconds => Date.now()+seconds*1000*(1+Math.random());
    function nightNow(){
      const hour=new Date().getHours();
      return hour>=22 || hour<5;
    }
    function livingSource(){
      if (nightNow() && !failedLiving.has(living.sleep)) return living.sleep;
      if (!nightNow() && action && healthDay===new Date().toDateString()) return living[action];
      return '';
    }
    function updateLiving(){
      if (healthDay!==new Date().toDateString()) {
        workout=tired=false;
        staffDue=yawnDue=Infinity;
      }
      if (currentEvo!==0) { action=''; return; }
      if (nightNow() || (action==='staff' && !workout) || (action==='yawn' && !tired)) action='';
      if (document.hidden || !isHomeVisible() || animationsOff()) return;
      if (!nightNow() && !action && !inRelief) {
        const now=Date.now();
        if (Math.min(staffDue,yawnDue)<=now) action=staffDue<=yawnDue?'staff':'yawn';
      }
      if (resolveClip(0)!==loadedSrc) setEvolution(0);
    }
    function livingPower({detail}){
      const data=detail || {};
      const day=new Date().toDateString();
      const exercise=Number(data.exercise)>=30 && !failedLiving.has(living.staff);
      const sleepy=Number(data.sleep)>0 && Number(data.sleep)<360 && !failedLiving.has(living.yawn);
      if (!exercise) staffDue=Infinity;
      else if (!workout || day!==healthDay) staffDue=later(45);
      if (!sleepy) yawnDue=Infinity;
      else if (!tired || day!==healthDay) yawnDue=later(60);
      workout=exercise; tired=sleepy; healthDay=day;
      updateLiving();
    }
    function finishLiving(){
      if (!action || loadedSrc!==living[action]) return;
      if (action==='staff') staffDue=workout?later(45):Infinity;
      else yawnDue=tired?later(60):Infinity;
      action='';
      if (currentEvo===0) setEvolution(0);
    }
    function resolveClip(evoIndex) {
      const entry = CLIPS[evoIndex];
      if (!entry) return null;
      if (evoIndex === 0) {
        const special=livingSource();
        if (special) return special;
        if (currentBand === 'tight') return entry.tight;
        if (currentBand === 'snug') return entry.snug;
        if (currentBand === 'easing' || inRelief) return entry.easing;
      }
      return entry[currentTimeSlot] || entry.arvo || null;
    }

    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.autoplay = true;
    v.preload = 'auto';

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
      || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: true });

    let glProg = null, texCur = null, uniforms = {};
    let keyCalibrated = false;

    if (gl) {
      const vsSrc = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;
      const fsSrc = `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D uCur;
        uniform vec3 uKey;
        uniform vec3 uTint;
        uniform float uFog;

        vec2 rgbToCbCr(vec3 c) {
          float cb = -0.168736 * c.r - 0.331264 * c.g + 0.500000 * c.b;
          float cr =  0.500000 * c.r - 0.418688 * c.g - 0.081312 * c.b;
          return vec2(cb, cr);
        }

        void main() {
          vec3 c = texture2D(uCur, vUv).rgb;
          vec2 kCC = rgbToCbCr(uKey);
          vec2 pCC = rgbToCbCr(c);
          float dist = length(pCC - kCC);
          float maxRG = max(c.r, c.g);
          float blueExcess = c.b - maxRG;

          float alphaDist = smoothstep(0.085, 0.195, dist);
          float alphaBlue = 1.0 - smoothstep(0.11, 0.24, blueExcess);
          float a = clamp(max(alphaDist, alphaBlue * smoothstep(0.055, 0.115, dist)), 0.0, 1.0);
          if (dist < 0.075 && blueExcess > 0.14) a = 0.0;

          float spill = max(0.0, blueExcess - 0.035);
          if (spill > 0.0) {
            float spillWeight = clamp(1.0 - smoothstep(0.08, 0.28, dist), 0.0, 1.0);
            float suppress = mix(0.45, 0.96, 1.0 - a) * spillWeight;
            c.b = max(0.0, c.b - spill * suppress);
            c.r = min(1.0, c.r + spill * suppress * 0.14);
            c.g = min(1.0, c.g + spill * suppress * 0.10);
          }

          if (a < 0.02) a = 0.0;
          vec3 lit = mix(c * uTint, vec3(0.74, 0.79, 0.82) * uTint, uFog);
          gl_FragColor = vec4(lit * a, a);
        }
      `;
      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (vs && fs) {
        glProg = gl.createProgram();
        gl.attachShader(glProg, vs);
        gl.attachShader(glProg, fs);
        gl.linkProgram(glProg);
        gl.useProgram(glProg);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(glProg, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        texCur = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texCur);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        uniforms = {
          uCur: gl.getUniformLocation(glProg, 'uCur'),
          uKey: gl.getUniformLocation(glProg, 'uKey'),
          uTint: gl.getUniformLocation(glProg, 'uTint'),
          uFog: gl.getUniformLocation(glProg, 'uFog')
        };
        gl.uniform1i(uniforms.uCur, 0);
        gl.uniform3f(uniforms.uKey, 0.295, 0.463, 0.725);
        gl.uniform3f(uniforms.uTint, 1.0, 1.0, 1.0);
        gl.uniform1f(uniforms.uFog, 0.0);
        gl.clearColor(0, 0, 0, 0);
      }
    }

    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 4; probeCanvas.height = 4;
    const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
    function calibrateKeyColor() {
      try {
        const sx = Math.max(0, (v.videoWidth || 1280) - 20);
        probeCtx.drawImage(v, sx, 8, 4, 4, 0, 0, 4, 4);
        const p = probeCtx.getImageData(1, 1, 1, 1).data;
        if (p[2] > Math.max(p[0], p[1]) + 25 && gl && glProg) {
          gl.uniform3f(uniforms.uKey, p[0] / 255, p[1] / 255, p[2] / 255);
        }
      } catch {}
    }

    const SLEEP_START = 4.15, SLEEP_END = 5.45, SLEEP_FRAMES = 14;
    let sleepTexes = [], sleepLastCapture = -1, sleepPingPong = false, sleepTimer = 0;
    let currentEvo = -1, loadedSrc = '', rvfcId = null, rafId = null;

    function isNightSleepClip() {
      return loadedSrc===living.sleep || (currentEvo === 0 && currentTimeSlot === 'night' && loadedSrc === CLIPS[0].night);
    }
    function clearSleepBuffer() {
      if (gl && sleepTexes.length) sleepTexes.forEach(t => gl.deleteTexture(t));
      sleepTexes = [];
      sleepLastCapture = -1;
      sleepPingPong = false;
      sleepTimer = 0;
    }
    function captureSleepFrame() {
      if (!gl || sleepTexes.length >= SLEEP_FRAMES) return;
      const step = (SLEEP_END - SLEEP_START) / SLEEP_FRAMES;
      if (v.currentTime < SLEEP_START || v.currentTime - sleepLastCapture < step * 0.85) return;
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      sleepTexes.push(t);
      sleepLastCapture = v.currentTime;
    }

    function showStaticFallback(evoIndex) {
      stageEl.classList.remove('whole-tree');
      canvas.hidden = true;
      pineTree.hidden = false;
      const portrait = (typeof WukongForms !== 'undefined' && WukongForms.portrait) ? WukongForms.portrait(evoIndex) : 'art/portrait-awakening.webp';
      staticForm.src = portrait;
      staticForm.alt = (typeof names !== 'undefined' && names[evoIndex]) || 'Wukong';
      staticForm.hidden = false;
    }

    function drawTexture(tex) {
      if (!gl || !glProg) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const lm = document.body.dataset.light;
      const wm = document.body.dataset.weather || '';
      let tr = 1.0, tg = 1.0, tb = 1.0, fog = 0.0;
      if (lm === 'night') { tr = 0.48; tg = 0.63; tb = 0.84; }
      else if (lm === 'sunrise') { tr = 1.04; tg = 0.90; tb = 0.78; }
      else if (lm === 'dusk') { tr = 1.00; tg = 0.78; tb = 0.64; }
      if (wm === 'Cloudy') { tr *= 0.88; tg *= 0.90; tb *= 0.95; }
      else if (wm === 'Rain') { tr *= 0.74; tg *= 0.81; tb *= 0.91; }
      else if (wm === 'Thunderstorm') {
        tr *= 0.58; tg *= 0.66; tb *= 0.80;
        if (!animationsOff() && (performance.now() / 1000) % 11 < 0.30) {
          tr = Math.min(1.25, tr + 0.38); tg = Math.min(1.25, tg + 0.38); tb = Math.min(1.25, tb + 0.34);
        }
      } else if (wm === 'Fog') { tr *= 0.90; tg *= 0.92; tb *= 0.94; fog = 0.28; }
      else if (wm === 'Snow') { tr *= 0.92; tg *= 0.96; tb = Math.min(1.06, tb * 1.04); }
      gl.uniform3f(uniforms.uTint, tr, tg, tb);
      gl.uniform1f(uniforms.uFog, fog);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      stageEl.classList.add('whole-tree');
      staticForm.hidden = true;
      canvas.hidden = false;
    }

    function renderFrame(nowMs = performance.now()) {
      if (!resolveClip(currentEvo)) return;
      if (sleepPingPong && sleepTexes.length >= 2) {
        const phase = 0.5 - 0.5 * Math.cos((nowMs - sleepTimer) / 1450);
        const idx = Math.min(sleepTexes.length - 1, Math.floor(phase * sleepTexes.length));
        drawTexture(sleepTexes[idx]);
        return;
      }
      if (v.readyState < 2) return;
      if (!keyCalibrated) { calibrateKeyColor(); keyCalibrated = true; }
      if (isNightSleepClip()) {
        if (v.currentTime >= SLEEP_START && v.currentTime <= SLEEP_END) captureSleepFrame();
        if (v.currentTime >= SLEEP_END && sleepTexes.length >= 4) {
          sleepPingPong = true;
          sleepTimer = nowMs;
          v.pause();
          drawTexture(sleepTexes[sleepTexes.length - 1]);
          scheduleLoop();
          return;
        }
      }
      if (gl && glProg) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texCur);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        drawTexture(texCur);
      }
    }

    function cancelLoop() {
      if (rvfcId !== null && v.cancelVideoFrameCallback) { try { v.cancelVideoFrameCallback(rvfcId); } catch {} rvfcId = null; }
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    }
    function scheduleLoop() {
      cancelLoop();
      if (!resolveClip(currentEvo) || !isHomeVisible() || animationsOff()) return;
      if (sleepPingPong) {
        const tick = ts => { rafId = null; if (!isHomeVisible() || !sleepPingPong || animationsOff()) return; renderFrame(ts); rafId = requestAnimationFrame(tick); };
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (v.requestVideoFrameCallback) {
        const tick = () => { rvfcId = null; if (!isHomeVisible() || v.paused || sleepPingPong || animationsOff() || !resolveClip(currentEvo)) return; renderFrame(); rvfcId = v.requestVideoFrameCallback(tick); };
        rvfcId = v.requestVideoFrameCallback(tick);
      } else {
        const tick = ts => { rafId = null; if (!isHomeVisible() || v.paused || sleepPingPong || animationsOff() || !resolveClip(currentEvo)) return; renderFrame(ts); rafId = requestAnimationFrame(tick); };
        rafId = requestAnimationFrame(tick);
      }
    }

    function syncPlayback() {
      const src = resolveClip(currentEvo);
      if (!src) {
        cancelLoop();
        v.pause();
        showStaticFallback(Math.max(0, currentEvo));
        return;
      }
      if (!isHomeVisible() || animationsOff()) {
        cancelLoop();
        v.pause();
        if (v.readyState >= 2) renderFrame();
        else showStaticFallback(currentEvo);
      } else if (sleepPingPong) {
        renderFrame();
        scheduleLoop();
      } else {
        v.play().then(() => { renderFrame(); scheduleLoop(); }).catch(() => {
          if (v.readyState >= 2) renderFrame();
        });
      }
    }

    function setEvolution(evoIndex) {
      const evo = Number.isInteger(evoIndex) ? evoIndex : 0;
      const nextSrc = resolveClip(evo);
      if (evo === currentEvo && nextSrc === loadedSrc) {
        syncPlayback();
        return;
      }
      if (evo!==0) action='';
      currentEvo = evo;
      stageEl.dataset.form = evo === 0 ? 'awakening' : evo === 1 ? 'disciple' : 'other';
      cancelLoop();
      keyCalibrated = false;
      clearSleepBuffer();

      if (!nextSrc) {
        loadedSrc = '';
        v.pause();
        v.removeAttribute('src');
        v.load();
        showStaticFallback(evo);
        return;
      }
      const keepFrame = !canvas.hidden && (Object.values(living).includes(loadedSrc) || Object.values(living).includes(nextSrc));
      loadedSrc = nextSrc;
      v.loop = nextSrc!==living.staff && nextSrc!==living.yawn;
      if (!keepFrame) showStaticFallback(evo);
      v.src = nextSrc;
      v.load();
      syncPlayback();
    }

    v.onloadeddata = () => {
      if (!resolveClip(currentEvo)) return;
      keyCalibrated = false;
      clearSleepBuffer();
      renderFrame();
      syncPlayback();
    };
    window.addEventListener('vow:dailyPower',livingPower);
    document.addEventListener('visibilitychange',updateLiving);
    window.addEventListener('pageshow',updateLiving);
    setInterval(updateLiving,1000);
    v.onended = finishLiving;
    v.onerror = () => {
      if (currentEvo===0 && Object.values(living).includes(loadedSrc)) {
        failedLiving.add(loadedSrc);
        if (loadedSrc===living.staff) { workout=false; staffDue=Infinity; }
        if (loadedSrc===living.yawn) { tired=false; yawnDue=Infinity; }
        action='';
        setEvolution(0);
        return;
      }
      cancelLoop();
      showStaticFallback(Math.max(0, currentEvo));
    };
    reducedMotion.addEventListener('change', syncPlayback);
    window.addEventListener('pagehide', () => { cancelLoop(); v.pause(); });

    function setBand(band) {
      const next = band || 'rest';
      if (prevLiveBand && /tight|snug/.test(prevLiveBand) && /loose|easing/.test(next)) {
        inRelief = true;
        clearTimeout(reliefTimer);
        reliefTimer = setTimeout(() => {
          inRelief = false;
          const wanted = resolveClip(currentEvo);
          if (wanted !== loadedSrc) setEvolution(currentEvo);
        }, 2600);
      } else if (!/loose|easing/.test(next)) {
        inRelief = false;
        clearTimeout(reliefTimer);
      }
      prevLiveBand = next;
      currentBand = next;
      if (currentEvo >= 0) {
        const wanted = resolveClip(currentEvo);
        if (wanted !== loadedSrc) setEvolution(currentEvo);
      }
    }

    return {
      setEvolution,
      setBand,
      sync: syncPlayback,
      redrawNow: () => { if (isHomeVisible() && resolveClip(currentEvo) && v.readyState >= 2) renderFrame(); },
      onSlotChange: () => {
        const nextSrc = resolveClip(currentEvo);
        if (nextSrc !== loadedSrc) setEvolution(currentEvo);
      }
    };
  })();

  // ---------- 7. Live Data Binding (Reads app.js / WukongHabitProgression / WukongForms without altering saves) ----------
  function readProfileName() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      const n = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
      return n && n !== 'Profile' ? n : 'Stone Pilgrim';
    } catch { return 'Stone Pilgrim'; }
  }
  function saveProfileName(name) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: name || 'Stone Pilgrim' })); } catch {}
    if (window.WukongProfile?.renderHeaderButton) WukongProfile.renderHeaderButton();
  }

  function headbandCopy(h) {
    const pct = n => Math.round(Math.abs(n - 1) * 100);
    const looseAtk = typeof WukongHabitProgression !== 'undefined' ? pct(WukongHabitProgression.HEADBAND.LOOSE_ATTACK) : 25;
    return ({
      loose: ['Headband loose', '+' + pct(h.atkMult) + '% attack \u00b7 ' + pct(h.dmgTakenMult) + '% less damage taken'],
      rest: ['Headband at rest', 'Keep one vow today for +' + looseAtk + '% attack'],
      snug: ['Restless', 'Keep one vow to restore your bonus'],
      easing: ['Headband easing', 'Penalty gone \u00b7 finish today\u2019s vows'],
      tight: ['Headband tight', '+20% damage taken · '+(h.done||0)+' / '+(h.target||1)+' vows to clear']
    })[h.band] || ['Headband at rest', 'Keep your vows today'];
  }

  let savedProfileName = readProfileName();
  function syncSaveNameBtn() {
    const inp = byId('v2PfNameInput'), btn = byId('v2PfSaveBtn');
    if (!inp || !btn) return;
    const val = inp.value.trim();
    btn.hidden = !val || val === savedProfileName;
  }

  function syncLiveData() {
    if (typeof db === 'undefined' || typeof day === 'undefined') return;
    const evo = typeof stage === 'number' ? stage : 0;

    // Headband status (live from WukongHabitProgression, or optional Settings preview)
    let activeBand = 'rest';
    if (typeof WukongHabitProgression !== 'undefined' && typeof key === 'function') {
      const aura = WukongHabitProgression.getDailyAura(db.days, key);
      const previewBand = prefs.band || '';
      const displayAura = previewBand ? { ...aura, band: previewBand, missed: aura.missed || 2, dmgTakenMult: previewBand === 'tight' && aura.dmgTakenMult <= 1 ? 1.2 : aura.dmgTakenMult } : aura;
      activeBand = displayAura.band || 'rest';
      const [bt, bb] = headbandCopy(displayAura);
      v2Hero.dataset.band = activeBand;
      byId('v2BandTitle').textContent = bt;
      byId('v2BandBuffs').textContent = bb;
    }

    // Date & Grace Scrolls
    byId('v2TodayDate').textContent = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const scrolls = db.grace?.scrolls ?? 0;
    const rested = !!day.grace;
    byId('v2GraceCount').textContent = rested ? 'Rested' : (scrolls === 1 ? '1 Grace Scroll' : scrolls + ' Grace Scrolls');

    // Today's vows count, XP bar & dismissible reminder pill
    const recs = typeof vowRecords === 'function' ? vowRecords().filter(r => !r.archived) : (db.tasks || []).map(t => ({ title: t }));
    const isDue = r => typeof vowDue === 'function' ? vowDue(r) : true;
    const wkLeft = r => typeof weekLeft === 'function' ? weekLeft(r) : 0;
    const counted = recs.filter(r => isDue(r) || day.done.includes(r.title) || (r.sched?.type === 'week' && wkLeft(r) > 0));
    const total = counted.length;
    const done = counted.filter(r => day.done.includes(r.title)).length;
    const left = Math.max(0, total - done);
    const earnedXp = typeof VowFocus==='undefined'?done*10:VowFocus.earned(day);
    const projection = {...day};
    let maxXp = earnedXp;
    for(const r of counted)if(!day.done.includes(r.title)){
      maxXp += typeof VowFocus==='undefined'?10:(day.focusChecks?.find(v=>v[0]===r.title)?.[1]??VowFocus.paidCheck(projection,'focusXpFraction'));
    }
    const dayPct = total ? Math.round((done / total) * 100) : 0;

    byId('v2QiFill').style.width = dayPct + '%';
    byId('v2QiLabel').textContent = `${done} / ${total} vows \u00b7 +${earnedXp} / ${maxXp} XP`;

    const remPill = byId('v2ReminderPill');
    const showRem = !reminderDismissed && left > 0;
    remPill.hidden = !showRem;
    if (showRem) byId('v2ReminderText').textContent = left === 1 ? '1 vow left today' : `${left} vows left today`;

    // Animated Wukong evolution & headband state binding
    if (wukongReady) {
      wukongVideo.setBand(activeBand);
      wukongVideo.setEvolution(evo);
    }

    // Journey (Profile) screen live data
    const formName = (typeof names !== 'undefined' && names[evo]) || 'Awakening';
    const levelNum = (db.wins || 0) + 1;
    const streak = typeof activeStreak === 'function' ? activeStreak() : 0;
    const totalHabits = typeof habitsDone === 'function' ? habitsDone() : Object.values(db.days || {}).reduce((s, d) => s + (d.done?.length || 0), 0);
    const clearedStages = (db.wins || 0) * 8 + (db.checkpoint?.level === (db.wins || 0) ? (db.checkpoint?.wave || 0) : 0);

    byId('v2PfAvatar').src = (typeof WukongForms !== 'undefined' && WukongForms.face) ? WukongForms.face(evo) : 'art/head-awakening.webp';
    byId('v2PfFormTag').textContent = `${formName.toUpperCase()} \u00b7 LV ${levelNum}`;
    savedProfileName = readProfileName();
    byId('v2PfNameDisplay').textContent = savedProfileName;
    const nameInp = byId('v2PfNameInput');
    if (document.activeElement !== nameInp) {
      nameInp.value = savedProfileName;
      syncSaveNameBtn();
    }
    byId('v2PfStreakText').textContent = `${streak}-day streak \u00b7 ${scrolls === 1 ? '1 Grace Scroll' : scrolls + ' Grace Scrolls'}`;
    byId('v2PfHabitsVal').textContent = totalHabits.toLocaleString('en-US');
    byId('v2PfStageVal').textContent = String(clearedStages);

    // Merged Cultivation / Evolution progress bar
    let progPct = 0, progText = 'Peak reached';
    try {
      const curXp = typeof xp === 'number' ? xp : 0;
      if ((db.wins || 0) === 0 && typeof WukongHabitProgression?.getCultivationState === 'function') {
        const cleared = db.checkpoint?.level === 0 ? (db.checkpoint?.wave || 0) : 0;
        const fighting = !db.checkpoint || db.checkpoint.fighter;
        const fXp = fighting && typeof Fighter?.habitXP === 'function' ? Fighter.habitXP() : curXp;
        const st = WukongHabitProgression.getCultivationState(fXp, 0, fighting ? Math.max(4, cleared) : cleared);
        progPct = Math.max(0, Math.min(100, Math.round(st.progressPct || 0)));
        progText = `${progPct}% to next title`;
      } else if (typeof levels !== 'undefined' && levels[evo + 1]) {
        const span = Math.max(1, levels[evo + 1] - levels[evo]);
        progPct = Math.max(0, Math.min(100, Math.round(((curXp - levels[evo]) / span) * 100)));
        progText = `${progPct}% to ${names[evo + 1]}`;
      } else {
        progPct = 100;
        progText = 'Peak enlightenment';
      }
    } catch {}
    byId('v2PfCultFill').style.width = progPct + '%';
    byId('v2PfCultPct').textContent = progText;

    // Lore archive
    const loreBody = byId('v2PfLoreBody');
    if (typeof window.buildLoreArchiveHTML === 'function') {
      loreBody.innerHTML = window.buildLoreArchiveHTML();
    } else if (!loreBody.innerHTML) {
      loreBody.innerHTML = '<div class="loreItem"><b>Flower-Fruit Mountain</b><p>Where the stone egg cracked open beneath the spring wind. Every daily vow loosens the golden band and awakens older strength.</p></div>';
    }

    // Rucksack button visibility (keep accessible; live satchel opens for Level 1+)
    if (byId('v2DailyCopper')) byId('v2DailyCopper').textContent = (db.satchel?.copper || 0).toLocaleString('en-US') + ' copper';
    if (byId('v2DailyCopperToday')) byId('v2DailyCopperToday').textContent = 'Today +' + (day.copper || 0);
    const slept = day.log?.[0] || 0;
    const goal = db.goals?.[0] || 8;
    if (byId('v2SleepPill')) byId('v2SleepPill').textContent = slept ? `${slept} / ${goal} h` : '+ Log sleep';

    // Sync story-area Home background (follows live HomeScreen.area() unless overridden in Settings)
    const liveArea = (window.HomeScreen?.area ? HomeScreen.area() : document.body.dataset.area) || 'foothills';
    document.body.dataset.v2Area = prefs.area || liveArea;

    // Sync Settings toggles with real live game state
    byId('v2LightSel').value = prefs.light || '';
    byId('v2AreaSel').value = prefs.area || '';
    byId('v2BandSel').value = prefs.band || '';
    byId('v2AnimToggle').checked = prefs.animations !== false;
    document.body.dataset.anim = animationsOff() ? 'off' : 'on';
    if (window.HomeSounds?.on) byId('v2SetHomeSounds').checked = !!HomeSounds.on();
    if (window.GameMusic?.on) byId('v2SetMusic').checked = !!GameMusic.on();
    if (window.Footsteps?.on) byId('v2SetSteps').checked = !!Footsteps.on();
    if (window.FightSounds?.on) byId('v2SetFightSounds').checked = !!FightSounds.on();
    const hasStaff = !!window.StaffMoves?.has?.();
    byId('v2SetStaffRow').hidden = !hasStaff;
    if (hasStaff) byId('v2SetCarryStaff').checked = !!StaffMoves.wants();
    if (typeof speedMeter !== 'undefined') byId('v2SetFps').checked = !!speedMeter.on;
    if (typeof freeMode !== 'undefined') byId('v2SetFree').checked = !!freeMode;
    if (typeof habitPowerHTML === 'function') byId('v2HabitPowerBody').innerHTML = habitPowerHTML();
  }

  // ---------- 8. Wire Interactive Controls to Existing Live Functions ----------
  byId('v2ReminderDismiss').onclick = e => {
    e.stopPropagation();
    reminderDismissed = true;
    byId('v2ReminderPill').hidden = true;
  };
  byId('v2ReminderPill').onclick = () => habitsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

  function openCalendar() {
    if (window.WukongTodayFeedback?.openScroll) {
      WukongTodayFeedback.openScroll();
    } else if (typeof historyView === 'function') {
      historyView();
    }
    syncHomeVisibility();
  }
  byId('v2HistoryBtn').onclick = openCalendar;
  byId('v2PfCalendarBtn').onclick = openCalendar;
  byId('v2GraceBtn').onclick = () => { if (typeof graceSheet === 'function') graceSheet(); syncHomeVisibility(); };

  byId('v2PfNameInput').addEventListener('input', syncSaveNameBtn);
  byId('v2PfNameForm').onsubmit = e => {
    e.preventDefault();
    const val = byId('v2PfNameInput').value.trim() || 'Stone Pilgrim';
    savedProfileName = val;
    saveProfileName(val);
    byId('v2PfNameDisplay').textContent = val;
    byId('v2PfNameInput').value = val;
    syncSaveNameBtn();
  };
  byId('v2PfEvoBtn').onclick = () => { if (typeof evolution === 'function') evolution(); syncHomeVisibility(); };

  // Two-step Erase confirmation (exact same safe keys as profile-button-addon.js)
  const SAVE_KEYS = ['wukong1', 'wukong1_unreadable', 'wukong1_before_v2', 'wukongUnlimited', 'wukong25_habits_first_v1',
    'wukong1_habits_first_v1', 'wukong25_loadout_v1', 'wukong25_loadout_practice_v1', 'wukong25_onboarding_v1', PROFILE_KEY, 'vow.focus.v1', 'wv.browser.activity.1', 'wv.quiet.web.1', 'focusEndTime'];
  const TRIP_KEYS = ['wukong.eastSea.trip', 'wukong.eastSea.trip.frames'];
  byId('v2PfEraseBtn').onclick = () => {
    if (typeof popup !== 'function') return;
    popup(`
      <div class="pfErase">
        <h2>Erase all progress?</h2>
        <p>This wipes your vows, streaks, XP, copper, gear and story on this device, and starts the game from the beginning.</p>
        <p>Save a backup first if you might want it back. Settings can load it again.</p>
        <div class="pfActions">
          <button type="button" class="gold" id="v2Keep1">Keep my progress</button>
          <button type="button" id="v2Bak1">Save a backup</button>
          <button type="button" class="pfDanger" id="v2Next1">Continue to erase</button>
        </div>
      </div>
    `);
    byId('v2Keep1').onclick = () => modal.close();
    byId('v2Bak1').onclick = e => { if (typeof backup === 'function') backup(); e.currentTarget.textContent = 'Backup saved \u2713'; };
    byId('v2Next1').onclick = () => {
      const totalH = typeof habitsDone === 'function' ? habitsDone() : 0;
      const lvl = (db?.wins || 0) + 1;
      popup(`
        <div class="pfErase">
          <h2>Last check</h2>
          <p>${totalH.toLocaleString('en-US')} habits logged and Lv ${lvl} will be gone for good. This can\u2019t be undone.</p>
          <div class="pfActions">
            <button type="button" class="pfDanger" id="v2Wipe2">Yes, erase everything</button>
            <button type="button" class="gold" id="v2Keep2">Keep my progress</button>
          </div>
        </div>
      `);
      byId('v2Keep2').onclick = () => modal.close();
      byId('v2Wipe2').onclick = () => {
        if (typeof persist !== 'undefined') persist = () => true;
        try {
          SAVE_KEYS.forEach(k => localStorage.removeItem(k));const roadSave=JSON.parse(localStorage.getItem('vow.pilgrimage.1')||'null');if(roadSave?.road){delete roadSave.road.xp;delete roadSave.road.qi;delete roadSave.road.qiDay;localStorage.setItem('vow.pilgrimage.1',JSON.stringify(roadSave))}
          TRIP_KEYS.forEach(k => sessionStorage.removeItem(k));
        } catch {}
        history.replaceState(null, '', location.pathname);
        location.reload();
      };
    };
  };

  byId('v2BagBtn').onclick = () => { if (typeof satchel !== 'undefined') satchel.open(); syncHomeVisibility(); };
  byId('v2VestBtn').onclick = () => { if (window.LoadoutSheet?.open) LoadoutSheet.open(); syncHomeVisibility(); };
  if (byId('v2CopperHelpBtn')) byId('v2CopperHelpBtn').onclick = () => { if (typeof copperHelp === 'function') copperHelp(); syncHomeVisibility(); };
  if (byId('v2SleepBtn')) byId('v2SleepBtn').onclick = () => { if (typeof edit === 'function') edit(0); syncHomeVisibility(); };
  journeyBook.querySelectorAll('.v2-habit-power button').forEach(b => {
    b.onclick = () => { if (typeof pillarHelp === 'function') pillarHelp(); syncHomeVisibility(); };
  });

  // Settings controls
  byId('v2ClimateBtn').onclick = () => { weatherDlg.showModal(); syncHomeVisibility(); };
  byId('v2LightSel').onchange = e => { prefs.light = e.target.value; savePrefs(); relight(); };
  byId('v2AreaSel').onchange = e => {
    prefs.area = e.target.value;
    savePrefs();
    const liveArea = (window.HomeScreen?.area ? HomeScreen.area() : document.body.dataset.area) || 'foothills';
    document.body.dataset.v2Area = prefs.area || liveArea;
  };
  byId('v2BandSel').onchange = e => {
    prefs.band = e.target.value;
    savePrefs();
    syncLiveData();
  };
  byId('v2AnimToggle').onchange = e => {
    prefs.animations = !!e.target.checked;
    savePrefs();
    document.body.dataset.anim = animationsOff() ? 'off' : 'on';
    syncHomeVisibility();
  };
  byId('v2SetHomeSounds').onchange = e => { window.HomeSounds?.set?.(e.target.checked); };
  byId('v2SetMusic').onchange = e => { window.GameMusic?.set?.(e.target.checked); };
  byId('v2SetSteps').onchange = e => { window.Footsteps?.set?.(e.target.checked); };
  byId('v2SetFightSounds').onchange = e => { window.FightSounds?.set?.(e.target.checked); };
  byId('v2SetCarryStaff').onchange = e => { window.StaffMoves?.setCarry?.(e.target.checked); };
  byId('v2SetFps').onchange = e => { if (typeof speedMeter !== 'undefined') speedMeter.set(e.target.checked); };
  byId('v2SetFree').onchange = e => { if (typeof setFree === 'function') setFree(e.target.checked); };
  byId('v2EditGoalsBtn').onclick = () => { if (typeof edit === 'function') edit(2); syncHomeVisibility(); };
  byId('v2CodexBtn').onclick = () => { if (typeof codex === 'function') codex(); syncHomeVisibility(); };
  byId('v2HistoryListBtn').onclick = () => { if (typeof historyView === 'function') historyView(); syncHomeVisibility(); };
  byId('v2ExportBtn').onclick = () => { if (typeof backup === 'function') backup(); };
  byId('v2ImportBtn').onclick = () => byId('v2RestoreFile').click();
  byId('v2RestoreFile').onchange = e => { if (typeof restore === 'function') restore(e.target); };

  // ---------- 9. Floating Nav Island Routing ----------
  const navBtns = [...navIsland.querySelectorAll('button[data-tab]')];
  function updateNavHighlight() {
    const current = activeOverlay ? activeOverlay : (location.hash === '#game' ? 'game' : 'home');
    navBtns.forEach(b => {
      const on = b.dataset.tab === current;
      b.classList.toggle('chosen', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function selectTab(tab) {
    if (tab === 'home') {
      activeOverlay = null;
      journeyBook.hidden = true;
      settingsBook.hidden = true;
      if (location.hash === '#game') location.hash = '#today';
    } else if (tab === 'game') {
      activeOverlay = null;
      journeyBook.hidden = true;
      settingsBook.hidden = true;
      if (location.hash !== '#game') location.hash = '#game';
    } else if (tab === 'journey') {
      if (location.hash === '#game') location.hash = '#today';
      activeOverlay = 'journey';
      settingsBook.hidden = true;
      syncLiveData();
      journeyBook.hidden = false;
      journeyBook.scrollTop = 0;
    } else if (tab === 'settings') {
      if (location.hash === '#game') location.hash = '#today';
      activeOverlay = 'settings';
      journeyBook.hidden = true;
      syncLiveData();
      settingsBook.hidden = false;
      settingsBook.scrollTop = 0;
    }
    updateNavHighlight();
    syncHomeVisibility();
  }
  navBtns.forEach(b => { b.onclick = () => selectTab(b.dataset.tab); });

  // ---------- 10. Non-Invasive Hooks into draw() / route() / dialog / body.playing ----------
  if (typeof draw === 'function') {
    const origDraw = draw;
    draw = function () {
      const res = origDraw.apply(this, arguments);
      syncLiveData();
      return res;
    };
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#game') {
      activeOverlay = null;
      journeyBook.hidden = true;
      settingsBook.hidden = true;
    }
    updateNavHighlight();
    setTimeout(() => { syncLiveData(); syncHomeVisibility(); }, 20);
  });
  document.addEventListener('visibilitychange', () => {
    relight();
    syncHomeVisibility();
    if (!document.hidden) weatherState.refresh();
  });
  window.addEventListener('pageshow', () => { relight(); syncLiveData(); syncHomeVisibility(); });

  // Watch body.playing and native modal/satchel dialogs to pause/resume cleanly
  new MutationObserver(() => {
    syncHomeVisibility();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('close', () => { syncLiveData(); syncHomeVisibility(); });
  });

  // Boot cleanly
  weatherReady = true;
  wukongReady = true;
  document.body.dataset.anim = animationsOff() ? 'off' : 'on';
  relight();
  syncLiveData();
  updateNavHighlight();
  syncHomeVisibility();
  setInterval(relight, 15000);

  for (const ev of ['wukong:focus-completed', 'wukong:focus-broken', 'wukong:focus-reset']) window.addEventListener(ev, syncLiveData);
  window.WukongHomeUIv2 = { selectTab, syncLiveData, relight };
})();

/* Trail and haptics 2 */
;(() => {
  const book=document.getElementById('v2Journey')
  if(!book || document.getElementById('pilgrim'))return
  const slot='vow.pilgrimage.1'
  const stops=[
    [1000,'Pine Gate','A broken bell lies beside the trail. A scout has taken its bronze tongue.','Bell of Dawn','The first note carries to the valley floor.'],
    [5000,'Reed Crossing','The ferryman has hidden his boat from the river bandits.','Reed Boat','A lantern drifts out across the water.'],
    [10000,'Peach Hollow','Someone has cut a path into the sacred orchard.','Wild Peach','A single pink blossom falls into your palm.'],
    [25000,'Shrine of Rain','A patrol has driven the keeper into the hills.','Summer Rain','The keeper lights incense for the travellers.'],
    [50000,'Cloud Stair','Shadows wait at the top of the stone steps.','White Cloud','The mist parts above the last stair.'],
    [100000,'Eastern Sea','The harbour watch has gone silent.','Jade Tide','The fishing fleet sails home at sunrise.']
  ]

  // WV_LIVING_ROAD — coordinates in percent, from upper left
  const spiritMap={
    route:[[14.834,96.197],[22.762,93.214],[34.868,90.231],[44.501,86.726],[47.57,84.787],[49.872,82.476],[52.685,80.984],[56.522,81.357],[60.699,80.239],[63.598,80.462],[71.697,78.673],[75.618,77.107],[76.215,75.988],[74.339,74.944],[70.332,74.273],[63.939,73.9],[62.234,72.931],[64.109,71.514],[69.48,69.575],[73.487,67.562],[74.169,66.219],[82.438,58.762],[84.143,57.644],[82.609,56.301],[82.012,55.257],[83.376,54.288],[85.337,53.542],[86.104,52.647],[85.337,51.827],[81.074,50.559],[72.634,49.292],[69.736,48.62],[59.165,50.037],[53.026,49.217],[50.213,48.471],[49.361,47.726],[50.043,46.905],[52.771,46.085],[55.072,45.488],[56.181,44.594],[56.095,43.326],[54.39,42.655],[47.656,41.611],[45.524,40.865],[44.416,40.194],[39.727,39.374],[38.448,38.628],[39.642,37.733],[42.711,37.136],[46.974,36.764],[49.616,35.57],[54.561,34.899],[56.181,34.079],[54.987,33.184],[56.692,32.513],[62.916,31.394],[65.132,30.574],[64.621,29.754],[62.148,29.008],[58.909,28.337],[58.568,27.89],[59.761,27.293],[62.319,26.622],[62.489,25.951],[58.994,24.981],[60.188,24.161],[61.637,23.565]],
    milestones:[.12,.27,.42,.59,.79,1].map((fraction,i)=>({fraction,steps:stops[i][0],name:stops[i][1]})),
    lights:[[63,20],[72,57],[81,58],[51,85]],
    mist:[[29,33,44,5,19],[70,49,48,6,24],[32,73,38,4,16]],
    particles:[{type:'petal',x:0,y:73,w:100,h:26,n:10},{type:'wisp',x:37,y:36,w:52,h:29,n:7}],
    cranes:{x:-20,y:14,w:144,period:14}
  }
  const fmt=n=>n.toLocaleString('en-AU')
  const date=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
  const box=document.createElement('div')
  box.id='pilgrim'
  book.prepend(box)
  const style=document.createElement('style')
  style.textContent=`
#pilgrim{margin:0 auto 24px;color:#382618;font:15px/1.4 'Loadout Sans',system-ui,sans-serif;text-align:left;max-width:400px}
#pilgrim .hill{position:relative;aspect-ratio:0.87;background:linear-gradient(transparent 70%,#f4e6c9 100%),url(art/home-ui/mountain_extended.jpg) center top/100% auto;isolation:isolate;border-radius:10px;overflow:hidden}
#pilgrim .top{padding:17px 16px 0;font:600 14px Georgia,serif;color:#56442a}
#pilgrim h2{font:normal 29px/1.15 'Wukong Wei',Georgia,serif;text-align:left;color:#372517;margin:0 0 9px}
#pilgrim .count{font:600 28px/1.1 Georgia,serif;color:#294d37}
#pilgrim .route{position:absolute;bottom:1px;left:5%;width:90%;font-weight:650;display:flex;justify-content:space-between;gap:5px;align-items:center}
#pilgrim .piltrack{height:5px;background:#b7a685;margin:10px 5% 6px;border-radius:4px}
#pilgrim .piltrack i{display:block;height:100%;background:#375c42;border-radius:4px}
#pilgrim .sub{margin:0 5% 15px;color:#624d37;font-size:14px}
#pilgrim .pilsheet{padding:15px 16px;background:#fffae650;border-block:1px solid #9a753f80}
#pilgrim .pilover{color:#92422b;letter-spacing:1.4px;font:bold 11px system-ui;text-transform:uppercase}
#pilgrim b{color:#74371f}
#pilgrim h4{font:bold 22px Georgia,serif;margin:6px 0;color:#36271a}
#pilgrim p{font:inherit;color:inherit;margin:6px 0 12px}
#pilgrim button,#pilgrim summary{display:block;box-sizing:border-box;width:100%;background:url(art/red-brush.webp) center/100% 100% no-repeat;color:#fff6de;border:0;border-radius:0;padding:12px 20px;min-height:48px;text-align:center;font:400 17px/1.1 'Wukong Wei',Georgia,serif;box-shadow:none;text-shadow:0 1px 2px #4c1109;margin:0;cursor:pointer}
#pilgrim summary{background:transparent;color:#58412a;text-align:left;border-radius:0;border-bottom:1px solid #a78760;list-style:none}
#pilgrim summary:after{content:'+';float:right}
#pilgrim details[open] summary:after{content:'−'}
#pilgrim .entry{border-bottom:1px solid #ac906c70;padding:12px 6px}
#pilgrim .seal{display:inline-block;color:#963b28;border:2px solid;padding:3px 7px;font:bold 15px Georgia;transform:rotate(-3deg);margin:3px 0}
`
  document.head.append(style)
  let s
  function error(){box.textContent='Travel journal unavailable. Check device storage. Your adventure can continue.'}
  try{
    s=JSON.parse(localStorage.getItem(slot)||'{"days":{},"won":0,"armed":false}')
    if(!s.days||!Number.isInteger(s.won)||s.won<0||s.won>stops.length||Object.values(s.days).some(n=>!Number.isSafeInteger(n)||n<0))throw Error()
  }catch{return error()}
  const total=()=>Object.values(s.days).reduce((a,b)=>a+b,0)
  const found=()=>stops.filter(([n])=>total()>=n).length
  function save(next){
    next={...next,road:advance(next.road?JSON.parse(JSON.stringify(next.road)):fresh(),Object.values(next.days).reduce((a,b)=>a+b,0))}
    try{localStorage.setItem(slot,JSON.stringify(next))}catch{return error()}
    s=next
    draw()
    return true
  }
  let note='',busy=false,checked=''
  const week=()=>Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-6+i)
    const key=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
    return {key,label:d.toLocaleDateString('en-AU',{weekday:'short'}),count:s.days[key]||0}
  })
  async function catchup(force=false){
    const toggle=document.querySelector('#healthSwitch')
    if(!s.sync||busy||!toggle?.checked||toggle.disabled||(!force&&checked===date()))return
    busy=true;note='Checking Apple Health…';draw()
    try{
      const results=await window.webkit.messageHandlers.vowHealth.postMessage('trail')
      if(!s.sync||!toggle.checked)return
      if(!results||typeof results!=='object')throw Error()
      const days={...s.days}
      let added=0
      for(const {key,count} of week().slice(0,6)){
        const value=Math.floor(results[key])
        if(Number.isSafeInteger(value)&&value>count){days[key]=value;added+=value-count}
      }
      checked=date()
      note=added?'Recovered '+fmt(added)+' steps.':'No additional steps found.'
      save({...s,days})
    }catch{note='Unlock your phone and retry in Journey.'}
    finally{busy=false;draw()}
  }
  const gap=()=>2500+Math.floor(Math.random()*2001)
  const kinds=['','Trial','Wayfarer','Cache','Omen']
  const tales=[null,
    ['Bamboo Ambush','A shadowed mountain spirit steps onto the misty path, blocking your ascent.','Face the Trial','A broken blade marks the reopened pass.'],
    ['Lantern at the Shrine','A cloaked stranger tends the shrine lantern. He asks you to carry a story down the mountain.','Hear his story','“Two brothers built this bridge from opposite shores. They met at the keystone.”'],
    ['Mist-Sealed Hollow','Beneath the roots, paper charms seal a stone chest.','Open the cache','You found a map fragment. Discovery Fortune rises by 15%.'],
    ['Watcher in the Clouds','The mountain fog parts to reveal an ancient silhouette above the steps.','Read the omen','The watcher lowers his blade. The next discovery has greater Fortune.']
  ]
  let active=0,message=''
  const fresh=()=>({cursor:0,next:gap(),last:0,omen:0,fortune:0,flags:[],serial:0,cleared:0,counts:[0,0,0,0,0],history:[]})
  function advance(r,n){
    if(n<=r.cursor)return r
    while(r.flags.length<5&&n>=r.next){
      const at=r.next, roll=Math.random(),luck=r.fortune/100
      const kind=at-r.omen>=25000||roll<.05+.20*luck?4:roll<.30+.30*luck?3:roll<.60?2:1
      if(kind===4)r.omen=at
      r.fortune=0
      r.flags.push({id:++r.serial,kind,at})
      r.last=at
      r.next=at+gap()
      if(r.next>r.omen+25000){
        const remaining=r.omen+25000-at
        if(remaining>=2500)r.next=r.omen+25000
        else if(kind!==4){r.flags[r.flags.length-1].kind=4;r.omen=at}
      }
    }
    if(r.flags.length===5){
      const extra=n-Math.max(r.cursor,r.last)
      r.fortune=Math.min(100,r.fortune+extra/100)
      r.next+=extra;r.last+=extra
    }
    r.cursor=n
    return r
  }
  const copyRoad=()=>JSON.parse(JSON.stringify(s.road))
  const selected=()=>s.road.flags.find(e=>e.id===active)
  function finish(r,e){
    r.flags=r.flags.filter(x=>x.id!==e.id)
    r.counts[e.kind]++
    if(e.kind===3||e.kind===4)r.fortune=Math.min(100,r.fortune+(e.kind===3?15:30))
    r.history.unshift(e);r.history.length=Math.min(20,r.history.length)
    if(e.kind===1)r.cleared++
  }
  // Painted route in source pixels. Each subpath skips a ridge that hides the trail.
  const trails=[
    [[174,1290],[267,1250],[409,1210],[522,1163],[558,1137],[585,1106],[618,1086],[663,1091],[712,1076],[746,1079],[841,1055],[887,1034],[894,1019],[872,1005],[825,996],[750,991],[730,978],[752,959],[815,933],[862,906],[870,888]],
    [[967,788],[987,773],[969,755],[962,741],[978,728],[1001,718],[1010,706],[1001,695],[951,678],[852,661],[818,652]],
    [[694,671],[622,660],[589,650],[579,640],[587,629],[619,618],[646,610],[659,598],[658,581],[638,572],[559,558],[534,548],[521,539],[466,528],[451,518],[465,506],[501,498],[551,493],[582,477],[640,468],[659,457],[645,445],[665,436],[738,421],[764,410],[758,399],[729,389],[691,380],[687,374],[701,366],[731,357],[733,348],[692,335],[706,324],[723,316]]
  ]
  let length=0
  const segments=trails.flatMap(points=>points.slice(1).map(([x,y],i)=>{
    const [a,b]=points[i],size=Math.hypot(x-a,y-b),start=length
    length+=size
    return {a,b,x,y,start,size}
  }))
  function point(unit){
    const d=unit*length
    const {x,y,a,b,start,size}=segments.find(p=>p.start+p.size>=d)||segments[segments.length-1]
    const t=(d-start)/size
    return [(a+t*(x-a))*400/1173,(b+t*(y-b))*460/1341,x<a]
  }
  const frame=document.createElement('div')
  frame.className='roadFrame'
  frame.innerHTML='<div class="terrain"><div class="roadPin"><img alt="Wukong"></div></div><div class="visions" aria-hidden="true">'+[1,2,3,4].map(i=>'<img src="art/spirit-road/'+i+'.webp" alt="">').join('')+'</div>'
  const panel=document.createElement('div'),heading=document.createElement('div')
  box.append(heading,frame,panel)
  function paintRoad(n,e){
    const unit=n?((n-1)%25000+1)/25000:0,[x,y]=point(unit)
    const walker=frame.querySelector('.roadPin'),img=walker.firstElementChild
    const form=typeof stage==='number'?Math.min(4,Math.max(0,stage)):0
    const src=typeof WukongForms!=='undefined' && WukongForms.face ? WukongForms.face(form) : (document.getElementById('v2PfAvatar')?.src || 'art/head-awakening.webp')
    if(img.getAttribute('src')!==src)img.src=src
    walker.style.left='clamp(19px,'+x/4+'%,calc(100% - 19px))'
    walker.style.top='clamp(19px,'+y/4.6+'%,calc(100% - 19px))'
    frame.querySelector('.terrain').inert=!!e
    frame.querySelectorAll('.visions img').forEach((v,i)=>v.style.opacity=e?.kind===i+1?'1':'0')
  }
  function card(n,k,current,e){
    const r=s.road,waiting=k-s.won
    const trial=e?.kind===1
    const button=(attr,text)=>'<button type="button" data-'+attr+'>'+text+'</button>'
    const game=button('game','Open Game')
    const close=button('leave','Leave for later')
    const story=waiting?'<h4>'+current[1]+'</h4><p>'+current[2]+' Win a fight for the <b>'+current[3]+'</b> seal.</p>'+button('fight','Quick ambush')+game:''
    if(e){
      const [title,desc,verb]=tales[e.kind]
      return '<div class="pilover">'+kinds[e.kind]+' · '+fmt(e.at)+' steps</div><h4>'+title+'</h4><p>'+desc+'</p>'+(e.kind===2?button('resolve',verb)+button('bless','Ask for a blessing'):button('fight',e.kind===4?'Challenge the watcher':e.kind===3?'Break the seal':verb))+(trial?game:'')+close
    }
    return '<div class="pilover">'+r.flags.length+' / 5 encounters · Fortune '+Math.floor(r.fortune)+'%</div><p role="status">'+(message||(r.flags.length?'Choose an encounter.':'Your spirit follows your steps.'))+'</p><p>'+(r.flags.length===5?'Five encounters waiting. Extra steps increase Fortune.':fmt(r.next-n)+' steps until the next encounter.')+'</p>'+r.flags.map(v=>button('discovery="'+v.id+'"',kinds[v.kind]+' · '+fmt(v.at)+' steps')).join('')+story
  }
  function wire(){
    const on=(name,fn)=>panel.querySelector('[data-'+name+']')?.addEventListener('click',fn)
    panel.querySelectorAll('[data-discovery]').forEach(b=>b.onclick=()=>{
      active=Number(b.dataset.discovery);message='';draw()
      panel.querySelector('[data-leave]')?.focus({preventScroll:true})
      frame.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    })
    on('leave',()=>{active=0;draw()})
    on('game',()=>document.querySelector('#v2Nav [data-tab="game"]')?.click())
    on('fight',ambush)
    on('bless',()=>{
      const e=selected()
      if(e?.kind!==2)return
      const sheet=panel.querySelector('.pilsheet')
      sheet.innerHTML='<h4>Lantern Shrine</h4><p>Choose one blessing for your next duel. It replaces any unused blessing.</p>'
      for(const [key,label] of [['fire','Incense · +20% strike'],['life','Peach · +20 HP'],['water','Water · +2 Qi'],['','Back']]){
        const b=document.createElement('button')
        b.type='button';b.textContent=label;sheet.append(b)
        b.onclick=()=>{
          if(!key)return draw()
          if(selected()?.id!==e.id)return
          const r=copyRoad();finish(r,e);r.blessing=key
          active=0;message=label+' on your next duel';save({...s,road:r})
        }
      }
    })
    on('resolve',()=>{
      const e=selected();if(!e||e.kind===1)return
      const r=copyRoad();finish(r,e);message=tales[e.kind][3];active=0
      if(save({...s,road:r}))window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
    })
  }
  function draw(){
    const n=total(),k=found(),r=s.road,e=selected()
    const current=stops[s.won],open=panel.querySelector('details')?.open
    const rows=week(),max=Math.max(1,...rows.map(d=>d.count))
    const health=document.querySelector('#healthSwitch')?.checked
    heading.innerHTML=`<div class="pilover">Pilgrimage · Crossing ${Math.max(1,Math.ceil(n/25000))}</div><h2>The Spirit Road</h2><div class="distance"><b>${fmt(n)} steps</b><span>+${fmt(s.days[date()]||0)} today</span></div>`
    paintRoad(n,e);frame.hidden=!e
    panel.innerHTML=`<div class="pilsheet">${card(n,k,current,e)}</div>
      <details ${open?'open':''}><summary>Travel journal · ${s.won} / 6 seals</summary>
      <p>${r.cleared} trials won · ${r.counts[2]} stories · ${r.counts[3]} caches · ${r.counts[4]} omens</p>
      <p>Walk 2,500–4,500 steps per encounter. Fortune favours caches and omens. At five encounters, resolve one to make space. Each crossing covers 25,000 steps.</p>
      ${r.history.map(v=>`<div class="entry"><b>${kinds[v.kind]} · ${fmt(v.at)}</b><br>${tales[v.kind][3]}</div>`).join('')}
      ${stops.map(([limit,name,,seal,lore],j)=>`<div class="entry"><b>${name}</b> · ${fmt(limit)} steps<br>${j<s.won?`<div class="seal">${seal}</div><br>${lore}`:j<k?'Discovered · waiting':'Unexplored'}</div>`).join('')}</details>
      <div style="margin-top:16px" class="pilover">Last 7 days · ${fmt(rows.reduce((a,d)=>a+d.count,0))} steps</div>
      <div class="weekRows">${rows.map((d,i)=>`<div style="font-size:12px;text-align:center;width:14%"><div style="height:${Math.max(2,d.count/max*50)}px;margin:0 auto 6px;width:12px;background:${i===6?'#973a26':'#596c43'};border-radius:3px"></div>${d.label}<br>${d.count?fmt(d.count):'–'}</div>`).join('')}</div>
      <label style="display:flex;justify-content:space-between;min-height:44px">Catch up missed days (iOS only)<input disabled type="checkbox" role="switch" ${s.sync?'checked':''}></label>
      <p style="font-size:13px">With catch-up on, Journey checks the previous six days of Apple Health steps. Only the highest daily totals stay on this phone. No past vows or XP change.</p>
      ${!health?'<p>Log steps on Home.</p>':s.sync?'<button type="button" class="again">Check previous days</button>':''}
      <p role="status">${s.sync&&health?note:''}</p>`
    box.querySelector('input').onchange=e=>{
      checked='';note=''
      save({...s,sync:e.target.checked})
      catchup()
    }
    const retry=box.querySelector('.again')
    if(retry){retry.disabled=busy;retry.onclick=()=>catchup(true)}
    wire()
    updateMap()
  }
  // Spirit Duels 1

  // WV_MOUNTAIN_TRIO_2
  const roadStyle=document.createElement('style')
  roadStyle.textContent=`
#v2Journey #pilgrim,#v2Journey #pilgrim *{font-family:'Loadout Sans',sans-serif!important}
#v2Journey #pilgrim :is(h2,h3,h4,summary,.seal){font-family:'Wukong Wei',serif!important;font-weight:400!important}
body:has(#trailDuel[open]) #v2Nav{display:none!important}
#trailDuel{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border:0;box-sizing:border-box;color:#ffeecc;background:#14232a;padding:calc(env(safe-area-inset-top,0px) + 9px) 0 calc(env(safe-area-inset-bottom,0px) + 6px);overflow:auto;overscroll-behavior:contain;font:16px/1.2 'Loadout Sans',sans-serif;text-align:center}
#trailDuel[open]{display:flex;flex-direction:column;align-items:center}
#trailDuel::backdrop{background:#101e22}
#trailDuel::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(#112336bc,#17334769 48%,#081620df),url(art/spirit-road/0.webp) center/cover;background-blend-mode:multiply;filter:saturate(.74)}
#trailDuel *{box-sizing:border-box}
#trailDuel [hidden]{display:none!important}
#trailDuel .paper{background:url(data:image/webp;base64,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) 7.5% top/6% 100% no-repeat,url(data:image/webp;base64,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) 92.5% top/6% 100% no-repeat,url(data:image/webp;base64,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) center top/100% 100% no-repeat;color:#362112;width:min(98%,460px);padding:12px 10%;flex:none}
#trailDuel h2,#trailDuel h3{font:normal clamp(20px,6vw,28px)/1.05 'Wukong Wei',serif;color:inherit;margin:0;text-align:center}
#trailDuel .gauge{background:#3e2a23;display:block;border-radius:12px;height:10px;overflow:hidden;box-shadow:0 0 0 1px #dab571}
#trailDuel .gauge i{display:block;height:100%;background:linear-gradient(#e75d45,#9d261e);transition:width .3s}
#trailDuel .enemyhp{width:min(76%,360px);margin:6px auto;flex:none}
#trailDuel .badges{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:420px}
#trailDuel .badges span{padding:5px 8px;border-radius:25px;background:#163d32ed;border:1px solid #a6dbbb;font-size:13px}
#trailDuel svg{width:13px;height:13px;fill:currentColor;vertical-align:-2px}
#trailDuel .arena{position:relative;flex:1;width:min(100%,480px);min-height:122px}
#trailDuel .arena>:not(header){position:absolute;bottom:3%;width:45%;height:min(83%,50vw,220px);background:center bottom/contain no-repeat}
#trailDuel .arena .hero{left:3%;background-image:url(art/home-wukong.webp);filter:drop-shadow(0 0 11px var(--fire,transparent)) drop-shadow(0 0 12px var(--jade,transparent))}
#trailDuel .arena .enemy{right:4%;width:min(42%,19dvh,195px);height:auto;aspect-ratio:1;filter:drop-shadow(0 0 8px #a7dbda60)}
#trailDuel .info{background:#101e21c9;padding:6px 14px;border-radius:14px;max-width:94%;margin:4px 0;min-height:32px}
#trailDuel button{touch-action:manipulation;cursor:pointer;font:600 17px 'Loadout Sans',sans-serif;min-height:44px;border:none;border-radius:36px;color:#fff2ce;background:#153b30;padding:7px 16px;margin:0;box-shadow:none}
#trailDuel .tap{width:min(60%,260px);margin-top:8px}
#trailDuel .back{font-size:14px;background:transparent;text-shadow:0 1px 4px black}
#trailDuel .track{width:100%;height:48px;background:linear-gradient(#3e281d,#533d30) center/100% 26px no-repeat;position:relative;display:block;overflow:visible;padding:0;border-radius:0}
#trailDuel .track span{position:absolute;top:11px;height:26px;transform:translateX(-50%);color:#ffd570;background:#c17b24;box-shadow:0 0 9px currentColor;border-inline:2px solid currentColor}
#trailDuel .guard span{color:#a5ffdb;background:#2c906d}
#trailDuel .track em{display:block;height:100%;background:currentColor;margin:auto;box-shadow:0 0 7px currentColor}
#trailDuel .track i{position:absolute;top:5px;height:38px;width:5px;background:#fff6cf;border-radius:50%;box-shadow:0 0 0 1px #4b2817,0 0 6px white;transform:translateX(-50%)}
#trailDuel .pair{display:grid;grid-template-columns:36% 60%;gap:4%;text-align:left;align-items:end;font-size:14px}
#trailDuel .pair .gauge{margin-top:4px}
#trailDuel .pair .gauge i.q{background:#19765d}
#trailDuel button.burst{font-size:14px;min-height:40px;width:100%;padding:4px;background:#195e47;box-shadow:0 0 10px #fff8ae}
#trailDuel button.burst:disabled{background:#42503d;box-shadow:none}
@media(max-height:640px){#trailDuel .paper{padding-block:7px}#trailDuel .arena{min-height:94px}#trailDuel .info{font-size:14px}}
`
  roadStyle.textContent+=`
#trailDuel.diagonal{isolation:isolate;overflow-x:hidden}
#trailDuel.diagonal::before{background:linear-gradient(#101e2330,transparent 50%,#160e0833);filter:none;z-index:-1}
#trailDuel.diagonal .scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:53% 50%;z-index:-2}
#trailDuel.diagonal .arena{width:min(100%,570px);min-height:295px}
#trailDuel.diagonal .arena:before,#trailDuel.diagonal .arena:after{content:'';position:absolute;pointer-events:none;top:29%;width:95%;height:22%;background:radial-gradient(ellipse,#fffbe36b,transparent 68%);animation:valleyWind 11s ease-in-out infinite alternate}
#trailDuel.diagonal .arena:after{width:15%;height:11%;top:51%;left:29%;background:radial-gradient(ellipse,#ffbb5170,transparent 67%);animation:campGlow 1.8s infinite alternate}
@keyframes valleyWind{from{transform:translateX(-40%)}to{transform:translateX(40%)}}
@keyframes campGlow{to{opacity:.28;transform:scale(.8)}}
#trailDuel.diagonal .arena :is(.hero,.enemy){background:none;filter:none;aspect-ratio:1;height:auto;width:calc(min(45vw,21dvh,212px)*var(--size));translate:-50% calc(-1 * var(--foot));z-index:1}
#trailDuel.diagonal .arena :is(.hero,.enemy):before{content:'';position:absolute;left:11%;width:78%;height:15%;top:calc(var(--foot) + var(--shadow) - 8%);background:radial-gradient(ellipse,#190e07cf,transparent 70%)}
#trailDuel.diagonal .arena :is(.hero,.enemy)>div{height:100%;background:center bottom/contain no-repeat;animation:roadBreath 3s ease-in-out infinite alternate;transform-origin:50% 94%;filter:drop-shadow(0 0 9px var(--fire,transparent)) drop-shadow(0 0 8px var(--jade,transparent))}
#trailDuel.diagonal .arena .enemy>div{background-size:400% 400%;background-position:left top;scale:-1 1;animation-delay:-1.6s}
@keyframes roadBreath{to{transform:scale(.994,1.023)}}
#trailDuel.diagonal .arena header.paper,#trailDuel.diagonal .arena .status{height:auto;bottom:auto;width:54%;left:1%;top:3%;text-align:center;z-index:2}
#trailDuel.diagonal .arena header.paper{position:absolute;padding:12px 7%}
#trailDuel.diagonal .arena .status{left:auto;right:0;top:auto;bottom:2%;width:55%}
#trailDuel.diagonal .status .paper{width:100%;padding:11px 14% 15px}
#trailDuel.diagonal h2{font-size:clamp(17px,5vw,24px)}
#trailDuel.diagonal small{font:bold 11px 'Loadout Sans';letter-spacing:.14em;text-transform:uppercase}
#trailDuel.diagonal .gauge{height:7px;width:100%}
#trailDuel.diagonal .pair{display:block;font-size:13px}
#trailDuel.diagonal .pair>div{display:grid;grid-template-columns:44% 56%;align-items:center;margin-top:3px}
#trailDuel.diagonal .pair .gauge{margin:0}
#trailDuel.diagonal .badges span{font-size:11px;padding:3px 7px;color:#fff2d8}
#trailDuel.diagonal .badges{margin-top:3px;gap:2px}
#trailDuel.diagonal .info{font-size:14px;text-align:center}
#trailDuel.diagonal section.paper{min-height:210px;padding:17px min(13vw,60px) 21px}
#trailDuel.diagonal .commands{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#trailDuel.diagonal .commands button{width:100%;margin:0;min-height:44px;font-size:16px;padding:3px;background:#133d32}
#trailDuel.diagonal .commands button:disabled{opacity:.56;box-shadow:none}
#trailDuel.diagonal .commands .burst:enabled{background:#126449;box-shadow:0 0 10px #8bffbf,inset 0 0 0 2px #89efc5}
#trailDuel.diagonal .commands .back{background:#263f35}
#trailDuel.diagonal .choose{position:absolute;top:105%;left:10%;font-size:13px;min-height:36px}
#trailDuel.diagonal:not(.settled) .track[hidden]{display:block!important;visibility:hidden}
#trailDuel.diagonal.settled section.paper{min-height:0}
#trailDuel.diagonal.settled .tap{grid-column:1/-1}
#trailDuel.diagonal.settled .commands{margin-top:10px}
@media(prefers-reduced-motion:reduce){#trailDuel.diagonal .arena:before,#trailDuel.diagonal .arena:after,#trailDuel.diagonal .arena :is(.hero,.enemy)>div{animation:none}}
`
  roadStyle.textContent+=`
#trailDuel.diagonal{padding:0 0 max(12px,env(safe-area-inset-bottom));--paperInk:#372417}
#trailDuel.diagonal::before{background:linear-gradient(#10181c94,transparent 30%,#42281510 65%,#2e1f1833)}
#trailDuel.diagonal .arena{min-height:310px}
#trailDuel.diagonal .arena :is(.hero,.enemy){width:calc(min(60vw,33dvh,330px)*var(--size))}
#trailDuel.diagonal .arena .hero{z-index:1}
#trailDuel.diagonal .arena .status{bottom:3%;width:51%;right:1%}
#trailDuel.diagonal .arena header.paper{top:max(15%,calc(env(safe-area-inset-top) + 8px));padding:12px 8%;width:54%}
#trailDuel.diagonal .status .paper{padding:13px 15% 15px}
#trailDuel.diagonal h2{text-align:left;font-size:clamp(16px,4.7vw,23px)}
#trailDuel.diagonal .hpLine,#trailDuel.diagonal .pair>div{display:flex;align-items:center;gap:5px;font:500 clamp(11px,3.3vw,15px) 'Loadout Sans',sans-serif;white-space:nowrap;margin-top:4px}
#trailDuel.diagonal .pair strong{min-width:1.25em}
#trailDuel.diagonal :is(small,b,strong){font:inherit;text-transform:none;letter-spacing:normal}
#trailDuel.diagonal .gauge{flex:1;margin:0;height:9px;border:1px solid #775233;border-radius:12px;padding:1px;background:#f3daaa80;box-shadow:none}
#trailDuel.diagonal .gauge i{border-radius:10px}
#trailDuel.diagonal .badges{justify-content:flex-start;margin-top:6px;gap:3px}
#trailDuel.diagonal .badges:empty{display:none}
#trailDuel.diagonal .badges span{font:500 clamp(10px,2.85vw,14px) 'Loadout Sans',sans-serif;padding:3px 6px;border:none}
#trailDuel.diagonal .badges svg{width:1em;height:1em}
#trailDuel.diagonal .info{position:absolute;top:calc(env(safe-area-inset-top) + 6px);z-index:5;pointer-events:none}
#trailDuel.diagonal.playing:not(.feedback,.settled) .info{opacity:0}
#trailDuel.diagonal.playing .choose{display:none}
#trailDuel.diagonal section.paper{position:relative;z-index:3;min-height:0;width:min(100%,500px);padding:16px min(12vw,60px) 19px;background-size:100% 100%}
#trailDuel.diagonal .paper{background-color:transparent;background-blend-mode:normal;isolation:isolate}
#trailDuel.diagonal section.paper{background-size:6% 54%,6% 54%,100% 54%}
#trailDuel.diagonal section.paper:before{content:'';position:absolute;inset:47% 0 0;z-index:-1;background:inherit;background-size:6% 100%,6% 100%,100% 100%}
#trailDuel.diagonal .status .paper{position:relative}
#trailDuel.diagonal .commands{gap:7px 10px}
#trailDuel.diagonal .commands button{min-height:44px;background:#153c34;color:#fff1d4;font-size:17px;box-shadow:0 3px 5px #4b311734}
#trailDuel.diagonal .commands button:disabled{opacity:1;background:#29483e;color:#d1c8ac}
#trailDuel.diagonal .commands button:enabled:not(.back){box-shadow:0 0 0 1px #fbedbb,0 3px 6px #54300b55}
#trailDuel.diagonal .commands button.burst:enabled{box-shadow:0 0 10px #23bb8e,inset 0 0 0 2px #98ffd6}
#trailDuel.diagonal .track{background:none;height:46px;isolation:isolate}
#trailDuel.diagonal .track:before{content:'';position:absolute;inset:13px 0;background:linear-gradient(#37261d,#53402c);border-radius:22px;box-shadow:0 0 0 2px #f6dbab,0 0 0 3px #805c39;z-index:-1}
#trailDuel.diagonal .track span{top:13px;height:20px;background:linear-gradient(90deg,#ce842364,#ffb328bf,#ce842364);border-radius:6px}
#trailDuel.diagonal .track.guard span{background:linear-gradient(90deg,#206e5b,#42cea4,#206e5b)}
#trailDuel.diagonal .track em{border-radius:50%;box-shadow:0 0 11px 3px currentColor}
#trailDuel.diagonal .track i{height:32px;top:7px;width:4px}
@media(max-height:680px){
 #trailDuel.diagonal .arena header.paper{padding-block:9px}
 #trailDuel.diagonal section.paper{padding-block:10px 14px}
 #trailDuel.diagonal .arena :is(.hero,.enemy){width:calc(min(60vw,29dvh)*var(--size))}
 #trailDuel.diagonal .arena .status{bottom:1%}
 #trailDuel.diagonal .status .paper{padding-block:9px}
}
`
  // WV_COMPACT_COURT
  roadStyle.textContent+=`
#trailDuel.diagonal .arena :is(.hero,.enemy){width:calc(min(43vw,23dvh,236px)*var(--size))}
#trailDuel.diagonal .arena header.paper{width:44%;padding:9px 6%;left:3%}
#trailDuel.diagonal .arena .status{width:43%;right:3%;bottom:6%}
#trailDuel.diagonal .status .paper{padding:10px 13% 11px}
#trailDuel.diagonal h2{font-size:clamp(14px,3.95vw,20px)}
#trailDuel.diagonal .hpLine,#trailDuel.diagonal .pair>div{font-size:clamp(11px,3vw,14px);margin-top:2px;gap:4px}
#trailDuel.diagonal .gauge{height:7px;padding:0}
#trailDuel.diagonal .badges{margin-top:4px}
#trailDuel.diagonal .badges span{font-size:clamp(10px,2.6vw,12px);padding:2px 4px}
#trailDuel.diagonal section.paper{width:min(84%,410px);padding:10px min(10.5vw,51px) 12px}
#trailDuel.diagonal h3{font-size:clamp(18px,5vw,23px)}
#trailDuel.diagonal .commands{gap:3px 7px}
#trailDuel.diagonal .commands button{font-size:15px;min-height:44px}
#trailDuel.diagonal .track{height:44px}
#trailDuel.diagonal .track span{height:18px}
#trailDuel.diagonal .track i{height:30px}
@media(max-width:365px){
 #trailDuel.diagonal .arena .status{width:47%}
 #trailDuel.diagonal .arena header.paper{width:47%}
 #trailDuel.diagonal .badges span{padding-inline:3px}
}
#trailDuel.diagonal{
 --duelTop:max(env(safe-area-inset-top,0px),var(--v2-top-pad,0px));
 --duelBottom:env(safe-area-inset-bottom,0px);
 --duelEdge:max(16px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));
 padding-bottom:max(20px,calc(var(--duelBottom) + 10px))
}
#trailDuel.diagonal .arena header.paper{left:var(--duelEdge);top:calc(var(--duelTop) + 14px)}
#trailDuel.diagonal .arena .status{right:var(--duelEdge)}
#trailDuel.diagonal .info{top:calc(var(--duelTop) + 80px);max-width:calc(100% - 2 * var(--duelEdge))}
#trailDuel.diagonal .choose{top:calc(100% + 58px)}
`
  roadStyle.textContent+=`
html body dialog#trailDuel#trailDuel{box-sizing:border-box!important;border:0!important;border-image:none!important;border-radius:0!important;max-width:none!important;max-height:none!important;width:100vw!important;height:100dvh!important;margin:0!important;--duelTop:max(env(safe-area-inset-top,0px),var(--v2-top-pad,0px));--duelEdge:max(20px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));padding:0 0 max(26px,calc(env(safe-area-inset-bottom,0px) + 14px))!important;filter:none!important;color:#fff2ce!important}
html body dialog#trailDuel#trailDuel.diagonal:not(.settled) .info{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal.settled .info{position:static!important;transform:none!important;width:max-content!important;max-width:calc(100% - 40px)!important;margin:0 auto 8px!important;padding:6px 14px!important;background:#122421e6!important;border:1px solid #d7b87a70!important;border-radius:999px!important;color:#fff2ce!important;font:600 13px/1.3 'Loadout Sans',system-ui!important;text-align:center!important;text-shadow:0 1px 2px #000!important;min-height:0!important;z-index:6!important}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper{box-sizing:border-box!important;display:block!important;position:absolute!important;left:var(--duelEdge,20px)!important;top:calc(var(--duelTop,env(safe-area-inset-top,0px)) + 16px)!important;width:min(64%,256px)!important;height:auto!important;padding:10px 30px 11px!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;text-align:left!important;overflow:visible!important}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper h2,html body dialog#trailDuel#trailDuel.diagonal .status .paper h2{display:block!important;padding:0!important;margin:0 0 3px!important;text-align:left!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;color:#372417!important;font-size:clamp(13px,3.5vw,16.5px)!important;line-height:1.15!important}
html body dialog#trailDuel#trailDuel.diagonal .arena .hpLine,html body dialog#trailDuel#trailDuel.diagonal .status .pair>div{display:flex!important;align-items:center!important;gap:5px!important;width:100%!important;margin-top:3px!important;color:#372417!important;font-size:clamp(10px,2.6vw,12px)!important}
html body dialog#trailDuel#trailDuel.diagonal .status{position:absolute!important;right:var(--duelEdge,20px)!important;bottom:4%!important;left:auto!important;top:auto!important;width:min(56%,228px)!important;height:auto!important}
html body dialog#trailDuel#trailDuel.diagonal .status .paper{display:block!important;width:100%!important;box-sizing:border-box!important;padding:10px 28px 11px!important;margin:0!important;border:0!important;border-radius:0!important;text-align:left!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;gap:8px!important;box-sizing:border-box!important;width:min(calc(100% - 40px),340px)!important;margin:0 auto!important;padding:4px 0 0!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;text-align:center!important;background:none!important;background-image:none!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper::before{display:none!important;content:none!important}
html body dialog#trailDuel#trailDuel.diagonal:not(.playing,.settled) section.paper h3,html body dialog#trailDuel#trailDuel.diagonal:not(.playing,.settled) section.paper .track{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper h3{display:block!important;width:100%!important;padding:0!important;margin:0!important;text-align:center!important;color:#372417!important;font:400 clamp(16px,4.2vw,20px)/1.1 'Wukong Wei',Georgia!important}
html body dialog#trailDuel#trailDuel.diagonal .commands{display:grid!important;grid-template-columns:1fr 1fr!important;gap:7px 8px!important;width:100%!important;margin:0!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;max-width:none!important;min-height:40px!important;height:auto!important;margin:0!important;padding:6px 10px!important;border:0!important;border-image:none!important;border-radius:0!important;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;color:#fff6de!important;font:400 15px/1.1 'Wukong Wei',Georgia,serif!important;text-shadow:0 1px 2px #4c1109!important;box-shadow:none!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button:disabled{opacity:.48!important;filter:grayscale(.22)!important;color:#f5ebd0!important;box-shadow:none!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button.back{filter:brightness(.82) saturate(.75)!important;color:#fff1d4!important}
html body dialog#trailDuel#trailDuel.diagonal .track{display:block!important;width:100%!important;max-width:none!important;height:36px!important;margin:2px 0!important;padding:0!important;border:0!important;border-image:none!important;background:none!important;box-shadow:none!important}
`
  document.head.append(roadStyle)
  const duelRegions=[
    {name:'Camp Chieftain',hp:100,atk:32,ms:2200,width:.32,positions:[.5],pace:[1],tile:'0% 0%'},
    {name:'Stone Guardian',hp:108,atk:34,ms:2100,width:.29,positions:[.42,.62,.36],pace:[1,.94,1.07],tile:'100% 100%'},
    {name:'Thunder General',hp:114,atk:36,ms:1950,width:.27,positions:[.65,.38,.55],pace:[1,1.1,.94],tile:'0% 100%'},
    {name:'Heavenly Marshal',hp:122,atk:38,ms:1900,width:.26,positions:[.44,.63,.31,.5],pace:[1,1.09,1.16],tile:'100% 0%'}
  ]
  // WV_COURT
  // WV_DIAGONAL — x and y measure foot position in the arena, shadow is relative to sprite height.
  const battleStage={
    scene:'art/spirit-road/camp-battle.jpg',
    hero:{src:'art/home-wukong.webp',x:25,y:95,scale:100,shadow:0,foot:95},
    enemy:{src:'art/mob-camp-chieftain.webp',x:72,y:69,scale:82,shadow:0,foot:90}
  }
  function ambush(){
    const ev=selected(),kind=ev?.kind||1,index=s.won,cache=kind===3
    if(kind===2||(!ev&&index>=found())||document.getElementById('trailDuel'))return
    const region=kind===4?3:Math.min(2,Math.floor((ev?.at||stops[index][0])/25000))
    const cfg={...duelRegions[region]}
    if(ev&&kind===1&&region>0){
      const variants=[
        {name:'Fox Demon',positions:[.32,.69,.38,.62],tile:'0% 0%'},
        {name:'Shadow Assassin',pace:[1.13,.97,1.15],tile:'0% 100%'},
        {name:'Mist Serpent',positions:[.25,.4,.55,.7],tile:'100% 100%'},
        {name:'Six-Eared Macaque',pace:[1,.87,1.13],tile:'100% 0%'},{}
      ]
      Object.assign(cfg,variants[ev.id%variants.length])
    }
    const d=document.createElement('dialog')
    d.id='trailDuel';d.setAttribute('aria-labelledby','duelName')
    d.innerHTML=`<header class="paper"><h2 id="duelName">${cache?'Mist-Sealed Hollow':cfg.name}</h2></header>
    <div class="gauge enemyhp"><i></i></div><div class="badges"></div>
    <div class="arena"><div class="hero"></div><div class="enemy"></div></div>
    <div class="info" role="status"></div>
    <section class="paper"><h3></h3>
    <button class="track" aria-label="Time your action"><span><em></em></span><i></i></button>
    <div class="pair"><div><b></b><div class="gauge"><i class="hp"></i></div></div>
    <div><button class="burst"></button><div class="gauge"><i class="q"></i></div></div></div></section>
    <button class="tap">Begin</button><button class="back">Retreat</button>`
    const q=x=>d.querySelector(x),hit=q('.tap'),bar=q('.track'),burst=q('.burst'),exit=q('.back'),hero=q('.hero'),enemy=q('.enemy'),info=q('.info')
    const parry=document.createElement('button')
    if(cache){
      enemy.style.maskImage='radial-gradient(ellipse,black 39%,transparent 71%)'
      enemy.style.backgroundSize='cover'
      enemy.style.backgroundImage='url(art/spirit-road/'+kind+'.webp)'
    }else{
      d.classList.add('diagonal')
      const arena=q('.arena'),head=q('header'),panel=q('section'),pair=q('.pair')
      const bg=new Image()
      bg.className='scene';bg.alt='';// WV_SCENE_RECOVERY
      bg.onerror=()=>{bg.onerror=null;bg.src='art/spirit-road/0.webp'}
      bg.src=battleStage.scene
      d.prepend(bg)
      arena.append(head)
      head.insertAdjacentHTML('beforeend','<div class="hpLine">HP <small>Tier '+(region+1)+'</small></div>')
      head.lastChild.insertBefore(q('.enemyhp'),head.querySelector('small'))
      const hud=document.createElement('div')
      hud.className='status'
      hud.innerHTML='<div class="paper"><h2>Wukong</h2></div>'
      arena.append(hud)
      hud.firstChild.append(pair)
      hud.firstChild.append(q('.badges'))
      pair.firstChild.prepend('HP')
      pair.firstChild.append(pair.querySelector('b'))
      pair.lastElementChild.insertAdjacentHTML('afterbegin','<strong>Qi</strong>')
      const buttons=document.createElement('div')
      buttons.className='commands';panel.append(buttons)
      parry.textContent='Deflect';parry.onclick=()=>{if(guard&&!locked)bar.click()}
      buttons.append(hit,parry,burst,exit)
      for(const [el,c] of [[hero,battleStage.hero],[enemy,battleStage.enemy]]){
        el.style.cssText='left:'+c.x+'%;top:'+c.y+'%;--foot:'+c.foot+'%;--shadow:'+c.shadow+'%;--size:'+c.scale/100
        const img=document.createElement('div')
        img.style.backgroundImage='url('+c.src+')'
        el.append(img)
      }
    }
    const focus=VowFocus.rate(),today=db.days[key()],due=dueVows()
    const rusty=!cache&&focus<=0&&!today?.done?.length&&WukongHabitProgression.getDailyAura(db.days,key).id==='rusty'
    const kept=due.length&&due.every(v=>today?.done?.includes(v.title))
    const fit=!cache&&WVHealthPower.workout(),rest=WVHealthPower.rested(),gift=!cache&&s.road.blessing
    const badge=(label,color,path='M12 1L21 12L12 23L3 12Z')=>q('.badges').insertAdjacentHTML('beforeend','<span style="background:'+color+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg> '+label+'</span>')
    if(fit){hero.style.setProperty('--fire','#ffac35b8');badge('Workout · +15% ATK','#753715','M13 1Q14 8 6 11Q0 22 12 23Q25 22 18 6L15 11Z')}
    if(rest){hero.style.setProperty('--jade','#70ffdfb8');badge('Rested · Wider Zone','#15513e','M18 2A11 11 0 1 0 22 18A11 11 0 0 1 18 2')}
    if(rusty)badge('Tight Band · +20% damage taken','#802e22')
    if(!cache&&focus)badge(focus>0?'Focus · +1 Qi':'Broken Focus · −20% rewards',focus>0?'#175345':'#802e22')
    if(!cache&&kept)badge('Vows · +1 Qi','#175345')
    if(gift)badge(({water:'Water · +2 Qi',fire:'Incense · +20% ATK',life:'Peach · +20 HP'})[gift],'#664623')
    if(!cache)for(const pill of d.querySelectorAll('.badges span')){
      pill.title=pill.textContent.trim()
      pill.lastChild.textContent=pill.lastChild.textContent.split(' · ')[0]
    }
    const width=cfg.width*(cache?1:.69)*(rest?1.16:1),max=cache?3:100+(gift==='life'?20:0),cap=cache?3:cfg.hp
    let hp=max,foe=cap,qi=cache?0:Number(!!kept)+Number(focus>0)+(gift==='water'?2:0)
    let turn=0,guard=false,raf,timer,locked=true,over=false,last,elapsed,pos,center
    const valid=()=>d.open&&index===s.won&&(!ev||s.road.flags.some(x=>x.id===ev.id))
    function paint(){
      q('.enemyhp i').style.width=100*foe/cap+'%'
      q('.enemyhp').setAttribute('aria-label',foe+' remaining')
      q('.hp').style.width=100*hp/max+'%';q('b').textContent=hp+(cache?' tries':' HP')
      q('.q').style.width=100*qi/6+'%'
      burst.textContent=cache?foe+' locks':qi>=6?'Qi Burst · Ready':'Qi Burst · '+qi+'/6'
      burst.disabled=cache||locked||qi<6
      hit.disabled=bar.disabled=locked
      if(!cache){
        parry.disabled=locked||!guard;hit.disabled=locked||guard
        q('.pair strong').textContent='QI';q('.pair strong').ariaLabel='Qi '+qi+' of 6'
        burst.textContent='Qi Burst'
      }
    }
    function stop(){
      locked=true;clearTimeout(timer);cancelAnimationFrame(raf)
    }
    function finishDuel(title,text){
      stop();over=true;paint()
      q('h3').textContent=title;info.textContent=text
      bar.hidden=q('.pair').hidden=exit.hidden=true
      if(!cache){d.classList.add('settled');burst.hidden=parry.hidden=true;q('.pair').hidden=false}
      hit.disabled=false;hit.textContent='Return to trail';hit.onclick=()=>d.close()
    }
    function win(){
      const r=copyRoad(),seal=!cache&&index<found(),award=cache?0:VowFocus.award(10)
      if(ev)finish(r,ev)
      if(!cache){
        r.xp=(r.xp||0)+award
        r.qi=(r.qiDay===key()?r.qi||0:0)+award
        r.qiDay=key()
      }
      const summary=cache?'Cache opened · +15 Fortune':'+'+award+' XP · +'+award+' Qi today'+(seal?' · '+stops[index][3]:'')+(kind===4?' · +30 Fortune':'')
      active=0;message=summary
      if(!save({...s,road:r,won:index+Number(seal),armed:seal?false:s.armed})){
        message=''
        return finishDuel('Storage full','Could not save. Your discovery remains.')
      }
      finishDuel('Victory',summary)
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
      if(!cache)window.dispatchEvent(new Event('wv:roadAward'))
    }
    function next(){
      if(!valid())return d.close()
      if(!cache){d.classList.add('playing');d.classList.remove('feedback')}
      guard=!cache&&turn%2===1
      const round=cache?turn:Math.floor(turn/2)
      // WV_CAMP_CHALLENGE
       const anchor=cfg.positions[round%cfg.positions.length]
       if(cache)center=anchor
       else{
         const prior=center
         const aim=.23+Math.random()*.54+(anchor-.5)*.22
         center=Math.abs(aim-prior)<.15?(prior>.5?.29:.71):aim
       }
      const period=cfg.ms*(cache?1.18:.76-.026*round)/(cfg.pace[round%cfg.pace.length]*(rusty?1.1:1))
      bar.hidden=false;bar.classList.toggle('guard',guard)
      q('.track span').style.left=center*100+'%';q('.track span').style.width=width*100+'%'
      q('.track em').style.width=(cache?5:3.2)/width+'%'
      q('h3').textContent=cache?'Break seal':guard?'Deflect':'Strike'
      hit.textContent=cache?'Tap to unlock':'Strike'
      hit.onclick=bar.onclick=()=>score(false,false)
      elapsed=0;last=null;locked=false;paint()
      info.textContent=cache?'Hit gold to open three locks':'Round '+(round+1)+' / 5 · '+(guard?'Block in jade':'Strike in gold')+' · Centre for Perfect'
      function move(t){
        if(locked||!d.open)return
        if(last!==null&&!document.hidden)elapsed+=Math.min(t-last,75)
        last=t
        const phase=elapsed/period
        pos=1-Math.abs(phase%2-1)
        q('.track i').style.left=pos*100+'%'
        if(phase>=2)return score(false,true)
        raf=requestAnimationFrame(move)
      }
      move(performance.now())
    }
    function score(power,timeout){
      if(locked||over||(power&&qi<6))return
      if(!valid())return d.close()
      stop()
      const diff=Math.abs(pos-center),good=!timeout&&diff<=width/2,perfect=good&&diff<=(cache?.025:.016)
      let dealt=0,hurt=0,label=''
      if(cache){
        if(good)dealt=1;else hurt=1
        label=good?'Lock released':'The lock resists'
      }else if(power){
        qi=0;dealt=60;label='Spirit Strike'
      }else if(guard){
        if(!good)hurt=cfg.atk*(rusty?1.2:1)
        else{qi+=perfect?2:1;if(perfect)dealt=6}
        label=perfect?'Perfect deflect':good?'Deflected':'Guard broken'
      }else{
        if(good){qi+=perfect?2:1;dealt=perfect?36:20}
        label=perfect?'Perfect strike':good?'Good strike':'Miss'
      }
      if(!cache&&(!guard||power))dealt*= (fit?1.15:1)*(gift==='fire'?1.2:1)
      dealt=Math.round(dealt*10)/10
      hp=Math.max(0,Math.round((hp-hurt)*10)/10);foe=Math.max(0,Math.round((foe-dealt)*10)/10)
      qi=Math.min(qi,6);paint()
      if(!cache)d.classList.add('feedback')
      info.textContent=label+(cache?'':hurt?' · −'+hurt+' HP':dealt?' · '+dealt+' damage':'')
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:guard&&!power?'dodge':'slam'}))
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const fx=(el,frames)=>el.animate?.(frames,{duration:420,easing:'ease-out'})
        const actor=guard&&!power?enemy:hero
        fx(actor,[{}, {transform:actor===hero?'translate(23%,-16%)':'translate(-23%,16%)'},{}])
        if(!cache&&guard&&good&&!power)fx(hero,[{},{filter:'brightness(1.7) drop-shadow(0 0 18px #78ffda)'},{}])
        if(!cache&&hurt)fx(q('.scene'),[{},{filter:'sepia(.8) saturate(4) hue-rotate(-40deg)'},{}])
        if(hurt){
          fx(hero,[{},{transform:'translateX(-7px)',filter:'sepia(1) saturate(6)'},{transform:'translateX(5px)'},{}])
          fx(d,[{},{boxShadow:'inset 0 0 80px #cb241dce'},{}])
        }else if(dealt||good)fx(dealt?enemy:hero,[{},{filter:'brightness(1.6) drop-shadow(0 0 18px '+(guard&&!power?'#79ffdb':'#ffd369')+')'},{}])
      }
      turn++
      if(!foe)return win()
      if(!hp||(!cache&&turn>=10))return finishDuel('Driven back','Discovery saved · No rewards this time')
      timer=setTimeout(next,1800)
    }
    burst.onclick=()=>score(true,false)
    exit.onclick=()=>!cache?d.close():finishDuel('Retreated','Discovery saved · No rewards this time')
    d.oncancel=e=>{if(!over){e.preventDefault();exit.click()}}
    d.onclose=()=>{stop();d.remove();panel.querySelector('[data-fight]')?.focus({preventScroll:true})}
    document.body.append(d);d.showModal()
    paint();bar.hidden=true;hit.disabled=false
    q('h3').textContent=cache?'Three locks':'Spirit Duel'
    info.textContent=cache?'Break three locks before three misses.':'Strike in gold · Deflect in jade · Aim for centre'
    hit.onclick=()=>{
      if(!valid())return d.close()
      if(gift){
        const r=copyRoad();delete r.blessing
        if(!save({...s,road:r}))return d.close()
      }
      next()
    }
  }
  window.addEventListener('vow:trailSteps',e=>{
    const steps=Math.floor(e.detail),d=date()
    if(Number.isSafeInteger(steps)&&steps>(s.days[d]||0))save({...s,days:{...s.days,[d]:steps}})
  })
  window.addEventListener('vow:trailSteps',()=>catchup())
  window.addEventListener('vow:trailWin',()=>{
    const e=selected()?.kind===1?selected():s.road.flags.find(v=>v.kind===1)
    const seal=s.won<found()
    if(!seal&&!e)return
    const r=copyRoad()
    if(e)finish(r,e)
    if(e?.id===active)active=0
    message=[seal?'Seal earned · '+stops[s.won][3]:'',e?'Trial won':''].filter(Boolean).join(' · ')
    if(save({...s,road:r,won:s.won+Number(seal),armed:false}))
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
  })

  const map=document.createElement('div'),sheet=document.createElement('div')
  map.id='wvRoadMap';sheet.id='wvRoadBook';sheet.hidden=true
  map.innerHTML=`
    <div class="land"><canvas aria-hidden="true"></canvas><div class="traveller"><img alt="Wukong" src="art/home-wukong.webp"><span></span></div></div>
    <div class="hud"><div class="scroll">
    <button class="journal" title="Travel journal" aria-label="Open travel journal"><svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg></button>
    <strong></strong>
    <button class="wind" title="Wind sounds" aria-label="Wind sounds" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 9H13a3 3 0 1 0-3-3M3 13H19a2 2 0 1 0-2-2M5 17H13a2.5 2.5 0 1 1-2.5 2.5"/><path class="slash" d="M4 3L21 21"/></svg></button>
    <div class="distanceBar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
    <div class="badges"></div></div><button class="enter"></button>`
  const closeMap=document.createElement('button')
  closeMap.textContent='Return to map'
  sheet.append(closeMap,heading,frame,panel)
  box.append(map,sheet)
  const el=sel=>map.querySelector(sel),land=el('.land'),canvas=el('canvas'),c=canvas.getContext('2d'),trav=el('.traveller'),enter=el('.enter'),wind=el('.wind')
  const nav=document.getElementById('v2Nav')
  const css=document.createElement('style')
  css.textContent=`
#v2Journey[data-page=trail]:has(#wvRoadMap){max-width:none!important;overflow:hidden!important;padding:0!important;background:#223429!important}
#v2Journey[data-page=trail]:has(#wvRoadMap)>.wvTip{display:none!important}
#v2Journey[data-page=trail] #pilgrim:has(#wvRoadMap){position:absolute;inset:0;max-width:none!important;padding:0!important;margin:0!important}
#wvRoadMap{position:absolute;inset:0;isolation:isolate;overflow:hidden;--nav:calc(76px + env(safe-area-inset-bottom,0px));background:#1c3028}
#wvRoadMap:before{content:'';position:absolute;inset:-5px;background:linear-gradient(#18242980,transparent 30%,#1b302344 66%,#182c21ba 90%,#13271fef),url(art/spirit-road/0.webp) center 97%/100% 215% no-repeat;filter:blur(5px)}
#wvRoadMap:after{content:'';position:absolute;inset:0 0 68%;background:linear-gradient(#18242999,transparent),url(art/spirit-road/0.webp) center top/100% 310% no-repeat;mask-image:linear-gradient(black 50%,transparent);-webkit-mask-image:linear-gradient(black 50%,transparent);z-index:-1}
#wvRoadMap:before{z-index:-2}
#wvRoadMap .land{position:absolute;inset:var(--sky,90px) 0 calc(var(--nav) + 65px)}
#wvRoadMap .land::before{content:"";position:absolute;inset:0;background:url(art/spirit-road/0.webp) center/100% 100% no-repeat;-webkit-mask-image:linear-gradient(transparent,black 10%,black 79%,rgba(0,0,0,.86) 88%,transparent 100%);mask-image:linear-gradient(transparent,black 10%,black 79%,rgba(0,0,0,.86) 88%,transparent 100%)}
#wvRoadMap canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#wvRoadMap .hud{position:absolute;top:calc(var(--v2-top-pad,env(safe-area-inset-top,0px)) + 7px);width:min(98%,440px);left:50%;transform:translateX(-50%);text-align:center}
#wvRoadMap .scroll{position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 14% 6px;height:clamp(54px,8dvh,70px);box-sizing:border-box;background:url(data:image/webp;base64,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) 7.5% top/6% 100% no-repeat,url(data:image/webp;base64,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) 92.5% top/6% 100% no-repeat,url(data:image/webp;base64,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) center top/100% 100% no-repeat;filter:drop-shadow(0 3px 4px #140e0c66)}
#v2Journey #pilgrim #wvRoadMap .scroll strong{font:400 clamp(17px,6.1vw,27px)/1 'Wukong Wei',serif!important;color:#3f2215;white-space:nowrap}
#pilgrim #wvRoadMap .scroll button{display:grid;place-items:center;padding:0;background:none;color:#492b1b;width:48px;height:48px;flex:none;justify-content:center!important;align-content:center!important}
#wvRoadMap .scroll svg{width:25px;height:25px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;fill:none}
#wvRoadMap .wind[aria-pressed=true] .slash{display:none}
#wvRoadMap .distanceBar{position:absolute;bottom:16%;left:20%;width:60%;height:5px;border-radius:8px;background:#5a412b;overflow:hidden}
#wvRoadMap .distanceBar i{display:block;height:100%;background:linear-gradient(90deg,#a77924,#ffe296);border-radius:8px}
#wvRoadMap .badges{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin-top:3px}
#wvRoadMap .badges span{border-radius:24px;color:#fff1ce;font-size:clamp(11px,3.25vw,14px);padding:4px 8px;border:1px solid #ffe2a380;box-shadow:0 1px 5px #15201344}
#wvRoadMap .badges svg{width:13px;height:13px;vertical-align:-2px;fill:currentColor}
#wvRoadMap .traveller{position:absolute;pointer-events:none;width:0;height:0}
#wvRoadMap .traveller img{display:block;position:absolute;width:var(--figure,48px);height:var(--figure,48px);object-fit:contain;max-width:none;left:0;bottom:0;filter:drop-shadow(0 1px 2px #31221199) drop-shadow(0 0 5px #ffd06688);transform:translate(-50%,var(--feet,3%))}
#wvRoadMap .traveller span{position:absolute;top:7px;left:0;transform:translateX(-50%);white-space:nowrap;color:#352312;font-size:13px;font-weight:700;text-shadow:0 1px 2px #fff6d1;background:radial-gradient(ellipse,#fff2cfff 34%,#fff0c7aa 55%,transparent 72%);padding:4px 22px}
#pilgrim #wvRoadMap .enter{position:absolute;bottom:var(--nav);width:max-content;max-width:92%;min-width:210px;min-height:50px;padding:12px 32px;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;left:50%;transform:translateX(-50%);font:400 18px/1.1 'Wukong Wei',Georgia,serif!important;color:#fff6de!important;text-shadow:0 1px 2px #4c1109!important}
#pilgrim #wvRoadMap .enter:disabled{opacity:.9;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;color:#fff4d8!important;font-size:16px!important}
#pilgrim #wvRoadBook{position:absolute;inset:0;z-index:3;overflow:auto;overscroll-behavior:contain;padding:calc(10px + env(safe-area-inset-top,0px)) max(16px,calc(50% - 200px)) calc(110px + env(safe-area-inset-bottom,0px));background:linear-gradient(#fff5deba,#f5e7ca 38%),url(art/menu-peaks.webp) top center/100% auto no-repeat,#f5e7ca}
#pilgrim #wvRoadBook[hidden],#pilgrim #wvRoadBook .roadFrame[hidden]{display:none!important}
#pilgrim #wvRoadBook>button:first-child{width:auto;padding-inline:20px;margin:0 auto 12px}
`
  document.head.append(css)
  const route=spiritMap.route,regions=spiritMap.milestones
  // Length in artwork space keeps progress independent of device aspect ratio.
  const dist=[0]
  for(let i=1;i<route.length;i++)dist.push(dist[i-1]+Math.hypot((route[i][0]-route[i-1][0])*1.173,(route[i][1]-route[i-1][1])*1.341))
  const endDist=dist[dist.length-1]
  function at(f){
    const d=f*endDist
    let i=1
    while(i<dist.length-1&&dist[i]<d)i++
    const a=route[i-1],b=route[i],t=(d-dist[i-1])/(dist[i]-dist[i-1]||1)
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  }
  let unit=0,W=0,H=0,live=false,raf=0,clock=0,prev=0,timer=0
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const animate=()=>!motion.matches&&document.body.dataset.anim!=='off'
  const dotList=Array.from({length:130},(_,i)=>at(i/129))
  const motes=spiritMap.particles.flatMap(z=>Array.from({length:z.n},(_,i)=>({z,i,seed:(.17+i*.618)%1})))
  const tau=Math.PI*2
  function render(t){
    if(!W||!H)return
    const X=x=>x*W/100,Y=y=>y*H/100
    c.clearRect(0,0,W,H)
    function halo(x,y,w,h,rgb,alpha){
      c.save();c.translate(x,y);c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    for(const [x,y,w,h,rate] of spiritMap.mist){
      const phase=t*5/rate+y, drift=23*Math.sin(phase)
      halo(X(x+drift),Y(y),X(w),Y(h),'246,248,239',.38)
      for(let j=-2;j<=2;j++){
        const u=x+drift+j*10, v=y+1.7*Math.sin(phase+j*.95)
        halo(X(u),Y(v),X(16+j),Y(2.1+.6*Math.sin(phase+j)),'252,250,237',.23)
        halo(X(100-u),Y(v+4),X(18),Y(1.25),'222,240,237',.16)
      }
    }
    for(const [x,y] of spiritMap.lights)halo(X(x),Y(y),19,21,'255,177,56',.55+.13*Math.sin(t*2+x)+.04*Math.sin(t*5+y))
    const step=H<455?2:1
    for(let i=0;i<dotList.length;i+=step){
      const [x,y]=dotList[i],lit=i/129<=unit
      c.fillStyle=lit?'#ffdf7b':'#583d25a6'
      c.beginPath();c.arc(X(x),Y(y),lit?1.8:1.25,0,tau);c.fill()
      if(lit){c.fillStyle='#ffb83e40';c.beginPath();c.arc(X(x),Y(y),3.5,0,tau);c.fill()}
    }
    for(const r of regions){
      const [x,y]=at(r.fraction)
      c.beginPath();c.arc(X(x),Y(y),4,0,tau);c.fillStyle=r.fraction<=unit?'#ffd56a':'#364737';c.fill();c.strokeStyle='#ffdf9c';c.stroke()
    }
    for(const {z,i,seed} of motes){
      const x=X(z.x+z.w*seed+2*Math.sin(t*.54+i))
      if(z.type==='petal'){
        const f=(t/(17+i)+i*.38)%1
        c.globalAlpha=.81*Math.sin(Math.PI*f);c.fillStyle='#ffc1c4'
        c.beginPath();c.ellipse(x,Y(z.y+z.h*f),3.7,1.65,i+t*.55,0,tau);c.fill();c.globalAlpha=1
      }else{
        const y=Y(z.y+z.h*((i*.37)%1)+1.4*Math.sin(t+i))
        halo(x,y,9,11,'118,255,201',.53+.17*Math.sin(i+t))
        c.fillStyle='#cbffeb';c.beginPath();c.arc(x,y,1.7,0,tau);c.fill()
      }
    }
    const flock=spiritMap.cranes,f=(t%flock.period)/flock.period
    if(f<.79){
      c.strokeStyle='#212920be';c.lineWidth=1.25;c.lineCap='round'
      for(let i=0;i<5;i++){
        const x=X(flock.x+flock.w*f/.79)-i*12,y=Y(flock.y+Math.sin(f*5))+[0,6,-5,10,-9][i]
        const flap=3*Math.sin(t*3+i)
        c.beginPath();c.moveTo(x-6,y+flap);c.quadraticCurveTo(x-3,y-3,x,y);c.quadraticCurveTo(x+2,y-3,x+6,y+flap);c.moveTo(x-3,y);c.lineTo(x+4,y);c.stroke()
      }
    }
    const [x,y]=at(unit),pulse=Math.sin(t*2)
    halo(X(x),Y(y),36,14,'255,200,73',.65)
    c.strokeStyle='#ffed9f';c.lineWidth=1.7;c.beginPath();c.ellipse(X(x),Y(y),21+pulse*2,6+pulse,0,0,tau);c.stroke()
    trav.style.marginTop=(-1.4*pulse)+'px'
  }
  function layoutMap(){
    if(!live)return
    const bottom=nav?.getBoundingClientRect()
    if(bottom?.height)map.style.setProperty('--nav',Math.max(70,map.getBoundingClientRect().bottom-bottom.top+10)+'px')
    const hud=el('.hud')
    map.style.setProperty('--sky',Math.max(0,hud.offsetTop+hud.offsetHeight-map.clientHeight*.026)+'px')
    W=land.clientWidth;H=land.clientHeight
    const markerX=at(unit)[0];el(".traveller span").style.marginLeft=markerX<23?Math.max(0,85-W*markerX/100)+"px":"0"
    land.style.setProperty("--figure",Math.max(34,Math.min(H*.105,58))+"px")
    const scale=Math.min(1.5,devicePixelRatio||1)
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);c.setTransform(scale,0,0,scale,0,0)
    render(clock)
  }
  const resizeMap=new ResizeObserver(layoutMap)
  resizeMap.observe(map);resizeMap.observe(el('.hud'));if(nav)resizeMap.observe(nav)
  const pic=el('.traveller img')
  function ground(){
    try{
      const tmp=document.createElement('canvas');tmp.width=tmp.height=96
      const ctx=tmp.getContext('2d'),k=96/Math.max(pic.naturalWidth,pic.naturalHeight)
      const w=pic.naturalWidth*k,h=pic.naturalHeight*k
      ctx.drawImage(pic,(96-w)/2,(96-h)/2,w,h)
      const pixels=ctx.getImageData(0,0,96,96).data
      for(let y=95;y>34;y--){
        let n=0
        for(let x=0;x<96;x++)if(pixels[(y*96+x)*4+3]>150)n++
        if(n>=2){pic.style.setProperty('--feet',(95-y)/.96+'%');break}
      }
    }catch{}
  }
  pic.onload=ground;if(pic.complete)ground()
  function updateMap(){
    if(!s.road)return
    const n=total(),k=found(),r=s.road,ready=k>s.won||r.flags.length>0
    const prevStop=regions[k-1],next=regions[k],low=prevStop?.steps||0,base=prevStop?.fraction||0
    const part=next?Math.max(0,Math.min(1,(n-low)/(next.steps-low))):1
    unit=next?base+(next.fraction-base)*part:1
    const [x,y]=at(unit)
    trav.style.left=x+'%';trav.style.top=y+'%'
    const name=next?(prevStop?.name||'Flower Fruit Mountain'):'Journey West'
    el('.traveller span').textContent=name
    el('.traveller span').style.top=y>93?'-1px':'7px'
    el('.traveller span').style.marginLeft=x<23?Math.max(0,85-land.clientWidth*x/100)+'px':'0'
    el('.scroll strong').textContent=fmt(s.days[date()]||0)+' steps'
    const bar=el('.distanceBar')
    bar.firstChild.style.width=(part*100)+'%'
    bar.setAttribute('aria-valuenow',Math.round(part*100));bar.setAttribute('aria-label',next?'To '+next.name:'Journey complete')
    const badges=el('.badges'),focus=typeof VowFocus!=='undefined'&&VowFocus.rate()>0
    const power=typeof WVHealthPower==='undefined'?null:WVHealthPower
    const flags=[power?.workout(),power?.rested(),focus].join('/')
    if(flags!==badges.dataset.power){
      badges.dataset.power=flags;badges.replaceChildren()
      const badge=(label,color,path)=>badges.insertAdjacentHTML('beforeend','<span style="background:'+color+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg> '+label+'</span>')
      if(power?.workout())badge('Workout · +15% ATK','#753715','M13 1Q14 8 6 11Q0 22 12 23Q25 22 18 6L15 11Z')
      if(power?.rested())badge('Rested · Wider Zone','#15513e','M18 2A11 11 0 1 0 22 18A11 11 0 0 1 18 2')
      if(focus)badge('Focus · +1 Qi','#175345','M12 1L21 12L12 23L3 12Z')
    }
    badges.hidden=!badges.childElementCount
    enter.disabled=!ready
    enter.textContent=ready?'Enter Encounter':fmt(Math.max(0,Math.min(next?.steps??Infinity,r.next)-n))+' steps to '+(next&&next.steps<=r.next?next.name:'discovery')
    if(live)render(clock)
  }
  function showBook(){
    sheet.hidden=false;map.inert=true;sheet.scrollTop=0;closeMap.focus({preventScroll:true});syncMap()
  }
  closeMap.onclick=()=>{
    sheet.hidden=true;map.inert=false;active=0;draw();syncMap()
    el('.journal').focus({preventScroll:true})
  }
  el('.journal').onclick=()=>{active=0;draw();panel.querySelector('details').open=true;showBook()}
  enter.onclick=()=>{
    const encounter=s.road.flags[0]
    active=encounter?.id||0
    draw()
    if(encounter?.kind===2){showBook();return}
    ambush()
    const duel=document.getElementById('trailDuel')
    if(duel)duel.addEventListener('close',()=>{active=0;draw();syncMap()},{once:true})
    syncMap()
  }
  // Quiet wind, synthesized locally. Only a user gesture unlocks audio.
  let audio,gain,wants=false,fade
  const windKey='vow.road.wind'
  try{wants=localStorage.getItem(windKey)==='on'}catch{}
  function windState(gesture=false){
    clearTimeout(fade)
    const on=wants&&live
    if(on&&gesture&&!audio){
      try{
        const AC=window.AudioContext||window.webkitAudioContext
        audio=new AC()
        const noise=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),samples=noise.getChannelData(0)
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
        const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),lfo=audio.createOscillator(),swing=audio.createGain()
        source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=405;filter.Q.value=.78
        lfo.frequency.value=.093;swing.gain.value=146;lfo.connect(swing).connect(filter.frequency)
        gain=audio.createGain();gain.gain.value=0;source.connect(filter).connect(gain).connect(audio.destination)
        lfo.start();source.start()
      }catch{wants=false;audio?.close();audio=null;wind.title='Wind unavailable'}
    }
    if(audio&&gain){
      if(on&&(gesture||audio.state==='suspended'))audio.resume().catch(()=>wind.setAttribute('aria-pressed','false'))
      gain.gain.setTargetAtTime(on?.054:0,audio.currentTime,on?.38:.055)
      if(!on)fade=setTimeout(()=>audio.suspend().catch(()=>{}),250)
    }
    wind.setAttribute('aria-pressed',String(wants&&!!audio))
  }
  wind.onclick=()=>{
    wants=!(wants&&audio&&audio.state==='running')
    windState(true)
    try{localStorage.setItem(windKey,wants?'on':'off')}catch{}
  }
  function tick(now){
    if(!live||!animate()){raf=0;return}
    if(now-prev>=48){clock+=Math.min(110,now-prev)/1000;prev=now;render(clock)}
    raf=requestAnimationFrame(tick)
  }
  function syncMap(){
    if(book.hidden||book.dataset.page!=='trail'){sheet.hidden=true;map.inert=false}
    const visible=!book.hidden&&book.dataset.page==='trail'&&!document.hidden&&sheet.hidden&&!document.querySelector('dialog[open]')&&map.getClientRects().length>0
    if(live!==visible){
      live=visible;clearInterval(timer)
      if(live){updateMap();layoutMap();setTimeout(layoutMap,350);timer=setInterval(updateMap,15000)}
      windState()
    }
    if(live&&animate()&&!raf){prev=performance.now();raf=requestAnimationFrame(tick)}
    if(!live||!animate()){cancelAnimationFrame(raf);raf=0}
  }
  const watch=new MutationObserver(syncMap)
  watch.observe(book,{attributes:true,attributeFilter:['hidden','data-page']})
  watch.observe(document.body,{attributes:true,attributeFilter:['data-anim','open'],subtree:true})
  motion.addEventListener('change',syncMap)
  document.addEventListener('visibilitychange',syncMap)
  window.addEventListener('pageshow',syncMap)
  window.addEventListener('pagehide',()=>{live=false;clearInterval(timer);cancelAnimationFrame(raf);raf=0;windState()})
  document.addEventListener('click',()=>{
    syncMap()
    if(live&&wants&&audio?.state!=='running')windState(true)
  })
  for(const signal of ['vow:powerChanged','wukong:focus-completed','wukong:focus-broken','wukong:focus-reset'])window.addEventListener(signal,()=>{if(live)updateMap()})
  queueMicrotask(syncMap)
  if(!s.road){if(!save({...s}))return}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()})
  document.querySelector('#v2Nav [data-tab="journey"]')?.addEventListener('click',()=>{draw();catchup()})
  draw()
})()

;(()=>{
 const bridge=window.webkit?.messageHandlers?.vowTaps
 const anchor=document.querySelector('#v2SetHomeSounds')?.closest('label')
 if(!bridge||!anchor||document.getElementById('vowTaps'))return
 const slot='vow.taps.1'
 let state={on:true,daily:true,battle:true,strength:55},last=-Infinity
 try{Object.assign(state,JSON.parse(localStorage.getItem(slot)||'{}'))}catch{}
 const send=cue=>{try{bridge.postMessage({cue,strength:state.strength/100})}catch{}}
 const pulse=(cue,preview=false)=>{
   const battle=cue==='slam'||cue==='dodge'
   if(document.hidden||!state.on||!state[battle?'battle':'daily'])return
   const now=performance.now()
   if(!preview&&now-last<(cue==='dodge'?90:350))return
   last=now;send(cue)
 }
 const root=document.createElement('details')
 root.id='vowTaps'
 root.innerHTML=`<style>
 #vowTaps{color:#442e1c;margin:10px 0}
 #vowTaps summary{font:600 18px Georgia,serif}
 #vowTaps label{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:44px}
 #vowTaps input[type=range]{appearance:auto;accent-color:#3a573b;width:100%;height:36px}
 #vowTaps .vgrid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
 #vowTaps .vgrid button{min-height:46px;padding:6px;justify-content:center;background:linear-gradient(#edd09a,#dfb673);border:1px solid #99673380;border-radius:6px;color:#412b17;font:600 15px Georgia,serif;text-shadow:none}
 #vowTaps button:disabled{opacity:.45}
 </style><summary>Haptics <small></small></summary>
 <label>Haptic feedback<input type="checkbox" role="switch" data-k="on"></label>
 <div class="controls"><label for="vStrength">Intensity <output></output></label>
 <input type="range" id="vStrength" min="10" max="100" step="5" data-k="strength">
 <label>Vows, seals and focus<input type="checkbox" role="switch" data-k="daily"></label>
 <label>Combat<input type="checkbox" role="switch" data-k="battle"></label>
 <p>Tap to feel each pattern</p><div class="vgrid">
 <button type="button" data-c="stamp">Vow stamp</button><button type="button" data-c="band">Golden Band</button>
 <button type="button" data-c="dodge">Perfect dodge</button><button type="button" data-c="slam">Heavy hit</button></div></div>`
 anchor.after(root)
 const draw=()=>{
   root.querySelector('small').textContent=state.on?state.strength+'%':'Off'
   root.querySelector('output').textContent=state.strength+'%'
   root.querySelector('.controls').hidden=!state.on
   root.querySelectorAll('button').forEach(b=>b.disabled=!state[/slam|dodge/.test(b.dataset.c)?'battle':'daily'])
 }
 for(const el of root.querySelectorAll('input')){
   const k=el.dataset.k,range=k==='strength'
   if(range)el.value=state[k];else el.checked=state[k]
   el.oninput=()=>{
     state[k]=range?Number(el.value):el.checked
     if(!state[k])send('stop')
     try{localStorage.setItem(slot,JSON.stringify(state))}catch{}
     draw()
   }
 }
 root.querySelectorAll('button').forEach(b=>b.onclick=()=>pulse(b.dataset.c,true))
 draw()
 addEventListener('vow:tap',e=>pulse(e.detail))
 addEventListener('wukong:focus-broken',()=>pulse('band'))
 addEventListener('wukong:focus-completed',()=>pulse('relief'))
})()

;(()=>{
 if(!window.webkit?.messageHandlers?.vowCompanion || typeof VowFocus==='undefined')return
 const profile=document.querySelector('#v2ProfileCard .v2-pfDrawerBody')
 if(!profile)return
 const note=document.createElement('div')
 note.id='vowEffects'
 note.style.cssText='padding:10px 0;color:#472f1e;font:500 16px/1.35 "Loadout Sans",system-ui;white-space:pre-line;border-block:1px solid #91623c50;margin-bottom:12px'
 profile.prepend(note)
 const avatar=document.getElementById('v2PfAvatar')
 let activity=null
 function refresh(){
   if(!day||day!==db.days[key()])return
   const r=VowFocus.rate(),sleep=day.log[0]
   let lines=[names[stage]+' · '+xp+' XP',WukongHabitProgression.getDailyAura(db.days,key).id==='rusty'?'Restless · +20% damage taken until half your scheduled vows are kept':'Headband · '+WukongHabitProgression.getDailyAura(db.days,key).label,day.done.length+' vows kept · '+VowFocus.earned(day)+' vow XP · '+HabitQi.max(null)+' starting Qi in Story',
   r<0?'Tightened Band · −20% XP and Qi':r>0?'Enlightened Mind · +'+r+'% XP and Qi':'Focus · '+(VowFocus.settle().end?'In session':'At rest')]
   if(sleep>0)lines.push(rewards(day)[1]?'Rested · +20 sleep XP':'Below sleep goal · no rest bonus')
   if(activity?.date===key()&&document.querySelector('#healthSwitch')?.checked){
     if(activity.exercise>=30)lines.push('Training complete · 30 min')
     if(activity.mind>=10)lines.push('Meditation complete · 10 min')
   }
   try{
     const t=JSON.parse(localStorage.getItem('vow.pilgrimage.1'))
     if(t)lines.push((t.days?.[[new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate()].join('-')]||0).toLocaleString()+' steps today · '+t.won+' seals'+(t.armed?' · Trial active':''))
   }catch{}
   const text=lines.join('\n')
   if(note.textContent!==text)note.textContent=text
 }
 window.addEventListener('vow:training',e=>{activity={...e.detail,date:key()};refresh()})
 for(const event of ['vow:trailSteps','vow:trailWin','wukong:focus-broken','wukong:focus-completed','wukong:focus-reset'])window.addEventListener(event,()=>queueMicrotask(refresh))
 avatar?.addEventListener('load',refresh)
 const box=document.getElementById('pilgrim')
 if(box)new MutationObserver(refresh).observe(box,{childList:true})
 new MutationObserver(refresh).observe(document.getElementById('v2Journey'),{attributes:true,attributeFilter:['hidden','data-page']})
 document.getElementById('v2ProfileCard').addEventListener('toggle',refresh)
 refresh()
})()
