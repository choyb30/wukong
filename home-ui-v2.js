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
      <button type="button" id="v2BagBtn"><span class="v2-pack"></span>Rucksack<small>Food &amp; supplies</small></button>
      <button type="button" id="v2VestBtn"><span class="v2-pack"></span>Equipment<small>Weapon &amp; armour</small></button>
    </div>

    <h3>Daily rewards</h3>
    <details class="v2-reward-row">
      <summary>
        <div class="v2-coin-badge">\u25aa</div>
        <span id="v2DailyCopper">0 copper</span>
        <small id="v2DailyCopperToday">Today +0</small>
        ${CHEV_SVG}
      </summary>
      <p>Keep vows to earn copper. Spend it in your Rucksack on herbs and supplies.</p>
      <button type="button" class="v2-pill-btn" id="v2CopperHelpBtn">View habit rewards &amp; milestones</button>
    </details>
    <button type="button" class="v2-sleep-btn" id="v2SleepBtn">
      <img class="v2-moon-ico" src="art/home-moon.webp" alt="">
      <span>Sleep</span>
      <span class="v2-sleep-pill" id="v2SleepPill">+ Log sleep</span>
    </button>

    <h3>Habit power</h3>
    <div class="v2-habit-power">
      <button type="button" data-pillar="body"><img src="art/pillar-body.webp" alt="Body">Body</button>
      <button type="button" data-pillar="mind"><img src="art/pillar-mind.webp" alt="Mind">Mind</button>
      <button type="button" data-pillar="spirit"><img src="art/pillar-spirit.webp" alt="Spirit">Spirit</button>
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

  function syncHomeVisibility() {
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

    function resolveClip(evoIndex) {
      const entry = CLIPS[evoIndex];
      if (!entry) return null;
      if (evoIndex === 0) {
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
      return currentEvo === 0 && currentTimeSlot === 'night' && loadedSrc === CLIPS[0].night;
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
      loadedSrc = nextSrc;
      showStaticFallback(evo);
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
    v.onerror = () => {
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
      snug: ['Headband snug', 'Bonus lost \u00b7 no penalty yet'],
      easing: ['Headband easing', 'Penalty gone \u00b7 finish today\u2019s vows'],
      tight: ['Headband tight \u00b7 ' + h.missed + ' days missed', 'Enemies hit ' + pct(h.dmgTakenMult) + '% harder']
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
    const earnedXp = done * 10;
    const maxXp = total * 10;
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
    byId('v2DailyCopper').textContent = (db.satchel?.copper || 0).toLocaleString('en-US') + ' copper';
    byId('v2DailyCopperToday').textContent = 'Today +' + (day.copper || 0);
    const slept = day.log?.[0] || 0;
    const goal = db.goals?.[0] || 8;
    byId('v2SleepPill').textContent = slept ? `${slept} / ${goal} h` : '+ Log sleep';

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
    'wukong1_habits_first_v1', 'wukong25_loadout_v1', 'wukong25_loadout_practice_v1', 'wukong25_onboarding_v1', PROFILE_KEY];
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
          SAVE_KEYS.forEach(k => localStorage.removeItem(k));
          TRIP_KEYS.forEach(k => sessionStorage.removeItem(k));
        } catch {}
        history.replaceState(null, '', location.pathname);
        location.reload();
      };
    };
  };

  byId('v2BagBtn').onclick = () => { if (typeof satchel !== 'undefined') satchel.open(); syncHomeVisibility(); };
  byId('v2VestBtn').onclick = () => { if (window.LoadoutSheet?.open) LoadoutSheet.open(); syncHomeVisibility(); };
  byId('v2CopperHelpBtn').onclick = () => { if (typeof copperHelp === 'function') copperHelp(); syncHomeVisibility(); };
  byId('v2SleepBtn').onclick = () => { if (typeof edit === 'function') edit(0); syncHomeVisibility(); };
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

  window.WukongHomeUIv2 = { selectTab, syncLiveData, relight };
})();

// Home · manual Health log for browsers. The iOS shell supplies its own HealthKit UI.
;(() => {
  const vows = document.querySelector('#today #habits')
  if (!vows || !/^https?:$/.test(location.protocol) || window.webkit?.messageHandlers?.vowHealth ||
      document.getElementById('vowHomeHealth') || typeof key !== 'function') return

  const storage = 'wukong.manualHealth.today'
  const fields = [
    ['steps', 'Steps', 999999],
    ['kcal', 'Active kcal', 99999],
    ['exercise', 'Workout minutes', 1440],
    ['mind', 'Mindful minutes', 1440]
  ]
  const panel = document.createElement('div')
  panel.id = 'vowHomeHealth'
  panel.setAttribute('role','region')
  panel.setAttribute('aria-label','Daily Health')
  panel.innerHTML = `
    <style>
    #today #vowHomeHealth{box-sizing:border-box;position:relative;width:calc(100% - 44px);max-width:356px;margin:14px auto 6px;padding:0;color:#382314;font:500 14px/1 'Loadout Sans',system-ui,sans-serif;text-shadow:none;background:url(art/slat-rope0.webp) 7.5% top/6% 56px repeat-y,url(art/slat-rope1.webp) 92.5% top/6% 56px repeat-y,url(art/slat1.webp) center top/100% 56px repeat-y;filter:drop-shadow(0 3px 2px #1b130d42)}
    #vowHomeHealth .vh-head,#vowHomeHealth .vh-stats,#vowHomeHealth .vh-goals{box-sizing:border-box;width:74%;margin:0 auto;height:56px;display:grid;align-items:center;text-align:center}
    #vowHomeHealth .vh-head{grid-template-columns:1fr auto 1fr}
    #vowHomeHealth .vh-head strong{font:400 clamp(17px,5.25vw,22px)/1 'Wukong Wei',Georgia,serif;color:inherit}
    #vowHomeHealth .vh-head small{justify-self:start;color:inherit;font:500 clamp(11px,3.3vw,13px)/1 'Loadout Sans',system-ui,sans-serif}
    #vowHomeHealth .vh-stats{grid-template-columns:repeat(3,minmax(0,1fr))}
    #vowHomeHealth .vh-stats b{display:block;color:#28190c;font:400 clamp(16px,4.7vw,19px)/1.2 'Wukong Wei',Georgia,serif;white-space:nowrap}
    #vowHomeHealth .vh-stats small{color:inherit;font:500 13px/1.2 'Loadout Sans',system-ui,sans-serif}
    #vowHomeHealth .vh-goals{grid-template-columns:1fr 1fr;gap:6%;padding-bottom:3px}
    #vowHomeHealth .vh-line{display:grid;grid-template-columns:auto auto;align-items:center;justify-content:space-between;row-gap:5px;font:500 clamp(12px,3.6vw,14px)/1 'Loadout Sans',system-ui,sans-serif}
    #vowHomeHealth .vh-line b{font:inherit;color:inherit}
    #vowHomeHealth .vh-line i{grid-column:1/-1;grid-row:2;display:block;height:10px;background:#533d24;clip-path:polygon(5px 0,calc(100% - 5px) 0,100% 50%,calc(100% - 5px) 100%,5px 100%,0 50%)}
    #vowHomeHealth .vh-line i:after{content:"";display:block;margin:1px;height:8px;clip-path:inherit;background:linear-gradient(90deg,#396448,#678b58 var(--done,0%),#f5e4b9 var(--done,0%))}
    #vowHomeHealth .vh-head small,#vowHomeHealth .vh-stats button small{letter-spacing:normal;white-space:nowrap}
    @media(max-width:350px){#vowHomeHealth .vh-stats button small{font-size:12px}}
    #vowHomeHealth .vh-head button,#vowHomeHealth .vh-stats button {
      font:inherit;box-shadow:none;background:none;border:0;padding:0;margin:0;
      width:100%;min-height:44px;color:#382314;border-radius:0
    }
    #vowHomeHealth .vh-head button{color:#90251a;font-weight:700;text-align:right}
    #vowHomeHealth .vh-stats button+button{border-left:1px solid #663b1e65}
    #vowHomeHealth .vh-stats button:active,#vowHomeHealth .vh-head button:active{opacity:.65}
    #vowHomeHealth .vh-stats button small{display:block}
    #vowHomeHealth .vh-goals{cursor:pointer}
    #vhManualForm input{font-size:16px;width:35%;min-width:80px}
    #vhManualForm label{display:flex;align-items:center;justify-content:space-between;padding:8px 0}
    </style>
    <div class="vh-head"><small>Manual</small><strong>Daily Health</strong>
      <button type="button" aria-label="Edit daily activity">Edit</button>
    </div>
    <div class="vh-stats">
      <button type="button"><b></b><small>Steps</small></button>
      <button type="button" data-sleep><b></b><small>Sleep</small></button>
      <button type="button"><b></b><small>Active kcal</small></button>
    </div>
    <div class="vh-goals">
      <div class="vh-line">Workout<i></i><b></b></div>
      <div class="vh-line">Mindful<i></i><b></b></div>
    </div>`
  vows.after(panel)

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(storage))
      if (saved?.date === key()) return saved
    } catch {}
    return {}
  }
  function render() {
    const data = read()
    const number = n => Number.isInteger(n) ? n.toLocaleString() : '—'
    const [steps, sleep, kcal] = panel.querySelectorAll('.vh-stats b')
    steps.textContent = number(data.steps)
    kcal.textContent = number(data.kcal)
    const minutes = Math.round((db.days[key()]?.log?.[0] || 0) * 60)
    sleep.textContent = minutes ? Math.floor(minutes/60)+'h '+minutes%60+'m' : '+ Log'
    panel.querySelectorAll('.vh-line').forEach((row,i) => {
      const value = i ? data.mind : data.exercise
      const goal = i ? 10 : 30
      row.querySelector('b').textContent = number(value)+'/'+goal+'m'
      row.querySelector('i').style.setProperty('--done', Math.min(100,100*(value || 0)/goal)+'%')
    })
  }
  function logActivity() {
    const date = key(), data = read()
    popup('<h2>Daily Health</h2><p>Manual entries stay in this browser for today. Tap Sleep separately to use your sleep log.</p>'+
      '<form id="vhManualForm">'+fields.map(([name,label,max]) =>
        '<label>'+label+'<input type="number" inputmode="numeric" min="0" max="'+max+'" step="1" name="'+name+'"></label>'
      ).join('')+'<p role="alert"></p><button type="submit">Save activity</button></form>')
    const form = document.getElementById('vhManualForm')
    for (const [name] of fields) form.elements.namedItem(name).value = data[name] ?? ''
    form.onsubmit = event => {
      event.preventDefault()
      const warning = form.querySelector('[role=alert]')
      if (date !== key()) {
        warning.textContent = 'The day changed. Close and reopen this log.'
        return
      }
      const record = {date}
      for (const [name] of fields) {
        const input = form.elements.namedItem(name)
        if (input.value !== '') record[name] = input.valueAsNumber
      }
      try {
        if (Object.keys(record).length === 1) localStorage.removeItem(storage)
        else localStorage.setItem(storage, JSON.stringify(record))
      } catch {
        warning.textContent = 'Unable to save. Check your browser storage.'
        return
      }
      modal.close()
      render()
    }
  }
  panel.addEventListener('click', event => {
    if (event.target.closest('[data-sleep]')) document.getElementById('v2SleepBtn')?.click()
    else if (event.target.closest('button,.vh-goals')) logActivity()
  })
  modal.addEventListener('close', render)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render() })
  window.addEventListener('storage', event => { if (event.key === storage) render() })
  const sleepPill = document.getElementById('v2SleepPill')
  if (sleepPill) new MutationObserver(render).observe(sleepPill, {childList:true})
  render()
})()
