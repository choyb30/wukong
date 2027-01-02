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

  // ---------- 0. Live Audio Volume Mixer (Master, Music, Background Sounds) ----------
  const AUDIO_MIX_KEY = 'wv.audio.mix.v1';
  let audioMix = { master: 100, music: 100, bg: 100 };
  try {
    const savedMix = JSON.parse(localStorage.getItem(AUDIO_MIX_KEY) || '{}');
    if (savedMix && typeof savedMix === 'object') {
      for (const k of ['master', 'music', 'bg']) {
        const v = Number(savedMix[k]);
        if (Number.isFinite(v)) audioMix[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    }
  } catch {}
  function saveAudioMix() {
    try { localStorage.setItem(AUDIO_MIX_KEY, JSON.stringify(audioMix)); } catch {}
  }
  const busRegistry = new Map();
  function computeBusGain(kind) {
    const m = (audioMix.master ?? 100) / 100;
    if (kind === 'music') return m * ((audioMix.music ?? 100) / 100);
    if (kind === 'bg') return m * ((audioMix.bg ?? 100) / 100);
    return m;
  }
  function applyAudioMix() {
    for (const [ctx, buses] of busRegistry) {
      if (!ctx || ctx.state === 'closed') { busRegistry.delete(ctx); continue; }
      const now = ctx.currentTime;
      for (const kind of ['master', 'music', 'bg']) {
        const node = buses[kind];
        if (!node) continue;
        const target = computeBusGain(kind);
        try {
          node.gain.cancelScheduledValues(now);
          node.gain.setTargetAtTime(target, now, 0.025);
        } catch {
          node.gain.value = target;
        }
      }
    }
  }
  const origAudioConnect = typeof AudioNode !== 'undefined' ? AudioNode.prototype.connect : null;
  function getAudioBus(ctx, kind = 'master') {
    if (!ctx || !origAudioConnect) return null;
    let buses = busRegistry.get(ctx);
    if (!buses) {
      buses = {};
      busRegistry.set(ctx, buses);
    }
    if (!buses[kind]) {
      const g = ctx.createGain();
      g.__wvBus = true;
      g.gain.value = computeBusGain(kind);
      origAudioConnect.call(g, ctx.destination);
      buses[kind] = g;
    }
    return buses[kind];
  }
  if (origAudioConnect && !AudioNode.prototype.__wvMixPatched) {
    AudioNode.prototype.__wvMixPatched = true;
    AudioNode.prototype.connect = function (dest, ...rest) {
      if (dest && this.context && dest === this.context.destination && !this.__wvBus) {
        let kind = this.__wvChannel || '';
        if (!kind) {
          const st = (new Error().stack || '');
          if (/music\.js\b/i.test(st)) kind = 'music';
          else if (/underworld-sound\.js\b/i.test(st)) kind = 'bg';
          else kind = 'master';
        }
        const bus = getAudioBus(this.context, kind);
        if (bus) return origAudioConnect.call(this, bus, ...rest);
      }
      return origAudioConnect.call(this, dest, ...rest);
    };
  }
  window.__wvAudioMix = {
    get: () => ({ ...audioMix }),
    set: (k, v) => {
      if (!(k in audioMix)) return;
      audioMix[k] = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      saveAudioMix();
      applyAudioMix();
    }
  };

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
      <div id="v2Companion" class="v2-companion" hidden role="button" tabindex="0" aria-label="Pet Jade Rabbit">
        <canvas id="v2CompanionCanvas" width="320" height="548"></canvas>
        <img id="v2CompanionImg" src="art/companions/jade-rabbit.png" alt="Jade Rabbit companion">
      </div>
      <div id="v2DragonCompanion" class="v2-dragon-companion" hidden role="button" tabindex="0" aria-label="Interact with Jade Dragon">
        <canvas id="v2DragonCanvas" width="420" height="360"></canvas>
        <img id="v2DragonImg" src="art/companions/jade-dragon.png" alt="Jade Dragon companion">
      </div>
    </div>
  `;

  const v2SkyCanvas = document.createElement('canvas');
  v2SkyCanvas.id = 'v2Sky';
  // Speed: mist and haze have no fine detail, so they are painted small, on their own sheet, 16 times fewer pixels.
  const v2SkySoft = document.createElement('canvas');
  v2SkySoft.id = 'v2SkySoft';
  v2SkySoft.setAttribute('aria-hidden', 'true');
  v2SkyCanvas.setAttribute('aria-hidden', 'true');

  const v2SunGlint = document.createElement('canvas');   // a tiny picture the graphics chip stretches and moves (see drawGlint)
  v2SunGlint.id = 'v2SunGlint';
  v2SunGlint.setAttribute('aria-hidden', 'true');

  const v2FgCanopy = document.createElement('div');
  v2FgCanopy.id = 'v2FgCanopy';
  v2FgCanopy.setAttribute('aria-hidden', 'true');

  const v2FgFerns = document.createElement('div');
  v2FgFerns.id = 'v2FgFerns';
  v2FgFerns.setAttribute('aria-hidden', 'true');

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
  todayEl.append(v2SunGlint, v2FgCanopy, v2FgFerns, v2SkySoft, v2SkyCanvas);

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
      <svg viewBox="0 0 24 24"><path d="M2.8 18.8L18.8 2.8A1.7 1.7 0 0 1 21.2 5.2L5.2 21.2A1.7 1.7 0 0 1 2.8 18.8ZM5.4 15L9 18.6M6.9 13.7L10.3 17.1M13.7 6.9L17.1 10.3M15 5.4L18.6 9"/></svg>Game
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
          <span class="v2-pfCultPct" id="v2PfCultPct">0%</span>
        </div>
      </summary>
      <div class="v2-pfDrawerBody">
        <div class="v2-pfStats">
          <div class="v2-pfStat"><small>Habits Logged</small><b id="v2PfHabitsVal">0</b></div>
          <div class="v2-pfStat"><small>Stages Cleared</small><b id="v2PfStageVal">0</b></div>
        </div>
        <details class="v2-pfAbilAcc" id="v2PfAbilities">
          <summary>
            <span class="v2-pfAbilTitle">Abilities &amp; Moves</span>
            <span class="v2-pfAbilMeta">
              <em id="v2PfAbilCount">0 / 13</em>
              <span class="v2-plus" aria-hidden="true"></span>
            </span>
          </summary>
          <div class="v2-pfAbilBody" id="v2PfAbilBody"></div>
        </details>
        <button type="button" class="v2-pfLinkRow" id="v2PfEvoBtn">
          <span>Evolution &amp; Forms</span>${CHEV_SVG}
        </button>
        <div class="v2-pfNameField">
          <label class="v2-pfNameLabel" for="v2PfNameInput">Display name</label>
          <form class="v2-pfForm" id="v2PfNameForm">
            <input type="text" maxlength="24" id="v2PfNameInput" placeholder="Display name">
            <button type="submit" class="v2-red-cta" id="v2PfSaveBtn" hidden>Save name</button>
          </form>
        </div>
      </div>
    </details>

    <div class="v2-pair-cards v2-kit-stack">
      <section class="v2-kit-card v2-kit-gear">
        <div class="v2-kit-row v2-kit-gearHead">
          <span class="v2-pack v2-pack-vest"></span>
          <div class="v2-kit-info">
            <span class="v2-kit-kicker" id="v2KitForm">AWAKENING · LV 1</span>
            <strong>Equipment</strong>
            <small id="v2KitWorn">Bare fists · Plain cloth</small>
            <div class="v2-kit-stats">
              <span id="v2KitAtk">+0 ATK</span>
              <span id="v2KitDef">+0 DEF</span>
            </div>
          </div>
        </div>
        <button type="button" class="v2-kit-cta" id="v2VestBtn">Change Equipment</button>
      </section>

      <section class="v2-kit-card v2-kit-bag">
        <div class="v2-kit-row v2-kit-bagHead">
          <span class="v2-pack"></span>
          <div class="v2-kit-info">
            <div class="v2-kit-titleLine">
              <strong>Rucksack</strong>
              <em class="v2-bag-copper" id="v2DailyCopper">0 copper</em>
            </div>
            <small id="v2KitBagSub">Food, herbs &amp; supplies</small>
          </div>
        </div>
        <div class="v2-kit-slots" id="v2KitSlots" aria-label="Supplies preview">
          <div class="v2-kit-slot empty" data-item="berries" title="Jujube Berries"><i style="--x:100%;--y:33.33%"></i><b>0</b></div>
          <div class="v2-kit-slot empty" data-item="lingzhi" title="Mountain Lingzhi"><i style="--x:33.33%;--y:0%"></i><b>0</b></div>
          <div class="v2-kit-slot empty" data-item="ginseng" title="Ginseng Root"><i style="--x:0%;--y:33.33%"></i><b>0</b></div>
          <div class="v2-kit-slot empty" data-item="peaches" title="Golden Peach"><i style="--x:0%;--y:0%"></i><b>0</b></div>
        </div>
        <button type="button" class="v2-kit-cta" id="v2BagBtn">Open Rucksack</button>
      </section>

      <section class="v2-kit-card v2-kit-lore">
        <div class="v2-kit-row v2-kit-loreHead">
          <img class="v2-kit-scrollIco" src="art/vow-scroll.webp" alt="">
          <div class="v2-kit-info">
            <div class="v2-kit-titleLine">
              <strong>Lore &amp; Story</strong>
              <em class="v2-kit-chapter" id="v2KitChapter">Flower-Fruit Mountain</em>
            </div>
            <small>Chronicles &amp; foes</small>
          </div>
        </div>
        <details class="v2-pfLoreWrap v2-kit-loreAcc" id="v2PfLore">
          <summary><span>Mountain Lore</span>${CHEV_SVG}</summary>
          <div class="v2-pfLoreBody" id="v2PfLoreBody"></div>
        </details>
        <div class="v2-kit-links">
          <button type="button" class="v2-kit-link" id="v2CodexBtn">
            <span>Fights &amp; Bosses Codex</span>${CHEV_SVG}
          </button>
        </div>
      </section>
    </div>
  `;

  const settingsBook = document.createElement('article');
  settingsBook.id = 'v2Settings';
  settingsBook.className = 'v2-book';
  settingsBook.hidden = true;
  settingsBook.innerHTML = `
    <h2>Settings</h2>

    <section class="v2-set-card">
      <div class="v2-set-head">
        <h3>Sound</h3>
        <p>Volume levels and sound effects</p>
      </div>
      <div class="v2-vol-group">
        <div class="v2-vol-row">
          <div class="v2-vol-head">
            <div class="v2-set-txt">
              <label for="v2VolMaster">Master volume</label>
              <small>Overall volume for the whole app</small>
            </div>
            <output id="v2VolMasterOut" for="v2VolMaster">100%</output>
          </div>
          <input type="range" class="v2-vol-range" id="v2VolMaster" min="0" max="100" step="1" value="100">
        </div>
        <div class="v2-vol-row">
          <div class="v2-vol-head">
            <div class="v2-set-txt">
              <label for="v2VolMusic">Music</label>
              <small>Exploration melodies &amp; fight drums</small>
            </div>
            <output id="v2VolMusicOut" for="v2VolMusic">100%</output>
          </div>
          <input type="range" class="v2-vol-range" id="v2VolMusic" min="0" max="100" step="1" value="100">
        </div>
        <div class="v2-vol-row">
          <div class="v2-vol-head">
            <div class="v2-set-txt">
              <label for="v2VolBg">Background sounds</label>
              <small>Mountain breeze, wind &amp; ambience</small>
            </div>
            <output id="v2VolBgOut" for="v2VolBg">100%</output>
          </div>
          <input type="range" class="v2-vol-range" id="v2VolBg" min="0" max="100" step="1" value="100">
        </div>
      </div>
      <div class="v2-set-subhead">Sound switches</div>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Bamboo knocks</b><small>Wood taps on bamboo menus &amp; slats</small></span>
        <input type="checkbox" id="v2SetHomeSounds">
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Music &amp; mountain wind</b><small>Background score while exploring</small></span>
        <input type="checkbox" id="v2SetMusic">
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Footsteps</b><small>Grass, stone, snow &amp; wood steps</small></span>
        <input type="checkbox" id="v2SetSteps">
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Combat &amp; vow bell</b><small>Hits, blade warnings &amp; vow chime</small></span>
        <input type="checkbox" id="v2SetFightSounds">
      </label>
      <p class="v2-set-note">Rain recorded by Alex36917, thunder by Digifish Music (freesound.org, CC BY 4.0, edited)</p>
    </section>

    <section class="v2-set-card">
      <div class="v2-set-head">
        <h3>World &amp; Visuals</h3>
        <p>Sky, weather, lighting and motion</p>
      </div>
      <button type="button" class="v2-set-row" id="v2ClimateBtn">
        <span class="v2-set-txt"><b>Weather &amp; location</b><small id="v2ClimateSub">Live local weather or rain &amp; snow preview</small></span>
        <span class="v2-set-chev">\u203a</span>
      </button>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Time of day</b><small>Follow clock or pick a sky mood</small></span>
        <select id="v2LightSel">
          <option value="">Local time</option>
          <option value="sunrise">Sunrise (Tea)</option>
          <option value="morning">Morning (Tea)</option>
          <option value="day">Afternoon (Peach)</option>
          <option value="dusk">Dusk (Peach)</option>
          <option value="night">Night (Resting)</option>
        </select>
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Home backdrop</b><small>Follow story chapter or pick a realm</small></span>
        <select id="v2AreaSel">
          <option value="">Follow story</option>
          <option value="foothills">Flower-Fruit Foothills</option>
          <option value="peach">Peach Blossom Valley</option>
          <option value="bamboo">Bamboo Gorge</option>
          <option value="lingtai">Mount Lingtai</option>
          <option value="frost">Frosty Mountain</option>
          <option value="palace">Dragon Palace</option>
          <option value="underworld">The Underworld</option>
        </select>
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Animations</b><small>Animated Wukong, mist &amp; weather</small></span>
        <input type="checkbox" id="v2AnimToggle" checked>
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>3D Tilt parallax</b><small>Depth shift when tilting your phone</small></span>
        <input type="checkbox" id="v2MotionToggle" checked>
      </label>
      <details class="v2-set-more">
        <summary><span>Visual previews</span>${CHEV_SVG}</summary>
        <div class="v2-set-moreBody">
          <label class="v2-set-row">
            <span class="v2-set-txt"><b>Headband state</b><small>Preview easing, snug or tight clips</small></span>
            <select id="v2BandSel">
              <option value="">Follow vows</option>
              <option value="easing">Easing</option>
              <option value="snug">Snug</option>
              <option value="tight">Tight</option>
            </select>
          </label>
          <button type="button" class="v2-set-row" id="v2TestClimbBtn">
            <span class="v2-set-txt"><b>Climb mist preview</b><small>Preview elevation mist on Home</small></span>
            <span class="v2-set-chev">&#9650;</span>
          </button>
        </div>
      </details>
    </section>

    <section class="v2-set-card">
      <div class="v2-set-head">
        <h3>Gameplay</h3>
        <p>Combat and practice options</p>
      </div>
      <label class="v2-set-row" id="v2SetStaffRow" hidden>
        <span class="v2-set-txt"><b>Carry the staff</b><small>Hold staff while walking instead of keeping it in ear</small></span>
        <input type="checkbox" id="v2SetCarryStaff">
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Unlimited arena</b><small>Practice fights with unlimited HP (no XP)</small></span>
        <input type="checkbox" id="v2SetFree">
      </label>
      <label class="v2-set-row">
        <span class="v2-set-txt"><b>Show frame rate</b><small>Display live FPS counter while playing</small></span>
        <input type="checkbox" id="v2SetFps">
      </label>
    </section>

    <section class="v2-set-card" id="v2BackupCard">
      <div class="v2-set-head">
        <h3>Save &amp; Backup</h3>
        <p>Saved on this device. Export a backup before switching.</p>
      </div>
      <div class="v2-set-btns">
        <button type="button" class="v2-pill-btn" id="v2ExportBtn">Export backup</button>
        <button type="button" class="v2-pill-btn" id="v2ImportBtn">Import backup</button>
      </div>
      <input hidden type="file" accept=".json" id="v2RestoreFile">
      <div id="v2SetTipsSlot"></div>
      <div class="v2-set-eraseZone">
        <p class="v2-set-eraseNote">Save a backup before starting over.</p>
        <button type="button" id="v2PfEraseBtn" class="v2-eraseLink">Erase progress</button>
      </div>
    </section>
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
      <option value="Windy">Heavy wind</option>
      <option value="Heatwave">Heatwave</option>
      <option value="Freezing">Freezing cold</option>
    </select>
    <div class="v2-w-foot">
      <button type="button" id="v2WeatherForget">Clear place</button>
      <button type="button" class="gold" id="v2WeatherDone">Done</button>
    </div>
  `;

  const v2ClimbMist = document.createElement('div');
  v2ClimbMist.id = 'v2ClimbMist';
  v2ClimbMist.setAttribute('aria-hidden', 'true');
  v2ClimbMist.innerHTML = '<div class="v2-mist-band v2-mist-a"></div><div class="v2-mist-band v2-mist-b"></div><div class="v2-mist-band v2-mist-c"></div>';

  const v2ClimbPill = document.createElement('div');
  v2ClimbPill.id = 'v2ClimbPill';
  v2ClimbPill.setAttribute('role', 'status');
  v2ClimbPill.setAttribute('aria-live', 'polite');
  v2ClimbPill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18L9.5 8L14 14.5L17 10.5L21 18"/><path d="M12 3v4M9.5 5.5L12 3l2.5 2.5"/></svg><span id="v2ClimbPillText">Ascending the Peak</span>';

  document.body.append(navVeil, navIsland, journeyBook, settingsBook, weatherDlg, v2ClimbMist, v2ClimbPill);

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
        width:44px;height:44px;min-height:44px;pointer-events:auto;cursor:pointer;touch-action:pan-x pan-y}
      #wvHomeBreeze[aria-pressed=true] .air,#wvHomeBreeze[aria-pressed=false] .off{display:none}
      #wvHomeBreeze:focus-visible{outline:2px solid currentColor}
    `
    document.head.append(style)
    v2Hero.append(btn)
    // WIND LOUDNESS: 1 was about -51 dB, too faint to hear on a phone, so Home seemed silent until a vow rang its bell.
    const WIND=2.6
    // The iPhone app may play sound without a touch, so there the wind starts as the app opens. Safari waits for the first touch.
    const free=location.protocol==='capacitor:'
    let muted=false,ctx,out,timer,away=false,started=false
    try{muted=localStorage.getItem(key)==='1'}catch{}
    function label(){
      btn.setAttribute('aria-label','Mute Home ambience')
      btn.setAttribute('aria-pressed',String(muted))
      btn.title=muted?'Unmute Home ambience':'Mute Home ambience'
    }
    function build(){
      const Audio=window.AudioContext||window.webkitAudioContext
      try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
      ctx=(window.__wvUiAudioCtx&&window.__wvUiAudioCtx.state!=='closed')?window.__wvUiAudioCtx:(window.__wvUiAudioCtx=new Audio())
      started=false   // a new channel starts silent
      const buffer=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate)
      const data=buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      out=ctx.createGain();out.__wvChannel='bg';out.gain.value=0;out.connect(ctx.destination)
      const base=ctx.createGain();base.connect(out)   // how loud this breeze is under the birds, rain and so on of home-weather.js
      // A low breeze and a quieter rustle, moving independently.
      for(const [hz,depth,rate,level,offset] of [[430,108,.061,.021,0],[1440,320,.098,.004,3]]){
        const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),vol=ctx.createGain()
        src.buffer=buffer;src.loop=true
        band.type='bandpass';band.frequency.value=hz;band.Q.value=.88
        vol.gain.value=level*WIND
        const wave=ctx.createOscillator(),swing=ctx.createGain()
        wave.frequency.value=rate;swing.gain.value=depth
        wave.connect(swing).connect(band.frequency)
        src.connect(band).connect(vol).connect(base)
        wave.start();src.start(0,offset)
      }
      window.HomeWeather?.attach(ctx,out,base)
    }
    function sync(gesture=false){
      // With the weather sheet open it goes on, so a weather can be tried by ear.
      const on=!muted&&!away&&!document.hidden&&location.hash!=='#game'&&(isHomeVisible()||weatherDlg.open&&!document.body.classList.contains('playing'))
      if(!ctx&&(!on||!(gesture||free)))return
      try{
        if(!ctx||ctx.state==='closed')build()
        if(on&&ctx.state!=='running')ctx.resume().catch(()=>{})
        if(on===started)return
        started=on;clearTimeout(timer)
        out.gain.setTargetAtTime(on?1:0,ctx.currentTime,on?.68:.045)
        window.HomeWeather?.open(on)
      }catch{
        ctx=null;started=false   // the watch below tries again
      }
    }
    // An iPhone can refuse to start sound, or cut it off, without telling the page. It used to stay silent until a touch.
    // So this looks every second whether the wind really runs. After a call or another app's sound it only insists
    // for the first seconds after opening or coming back, or it would stop his own music.
    const WATCH_MS=1000,INSIST_MS=12000
    let fresh=performance.now(),touched=false
    const again=()=>{fresh=performance.now()}
    document.addEventListener('visibilitychange',again);window.addEventListener('pageshow',again);window.addEventListener('focus',again)
    document.addEventListener('touchend',()=>{touched=true},{capture:true,passive:true})
    document.addEventListener('click',()=>{touched=true},true)
    setInterval(()=>{
      if(document.hidden||!(free||touched))return
      if(ctx?.state==='interrupted'&&performance.now()-fresh>INSIST_MS)return
      sync(touched)
      window.SoundRest?.check()
    },WATCH_MS)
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
    sync()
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
  // The light that glides over the page. Colours and sizes per time of day; the CSS moves it.
  const GLINT = {
    day: [.4465, .325, .3143, '255,244,200,.24', '255,226,158,.08', .42, '255,226,158,0'],
    dusk: [.4596, .325, .3298, '255,196,132,.22', '255,158,92,.07', .44, '255,158,92,0'],
    night: [.3677, .2786, .2833, '188,218,255,.16', '140,180,230,.05', .42, '140,180,230,0']
  };
  let glintDrawn = '';
  function drawGlint(light) {
    const key = GLINT[light] ? light : 'day';
    if (key === glintDrawn) return;
    glintDrawn = key;
    const [rx, ry, cy, a, b, mid, off] = GLINT[key], W = v2SunGlint.width = 128, H = v2SunGlint.height = 192;
    const g = v2SunGlint.getContext('2d');
    g.setTransform(W * rx, 0, 0, H * ry, W / 2, H * cy);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, `rgba(${a})`); glow.addColorStop(mid, `rgba(${b})`);
    glow.addColorStop(key === 'night' ? .7 : .72, `rgba(${off})`); glow.addColorStop(1, `rgba(${off})`);
    g.fillStyle = glow; g.fillRect(-1, -1, 2, 2);
  }
  function relight() {
    const h = new Date().getHours();
    const ov = prefs.light || '';
    const light = ov === 'morning' ? 'day' : (ov || (h < 5 || h >= 20 ? 'night' : h < 8 ? 'sunrise' : h >= 17 ? 'dusk' : 'day'));
    document.body.dataset.light = light;
    drawGlint(light);
    const slot = computeTimeSlot();
    document.body.dataset.timeslot = slot;
    if (slot !== currentTimeSlot) {
      currentTimeSlot = slot;
      if (wukongReady) wukongVideo.onSlotChange();
    } else if (wukongReady) {
      wukongVideo.redrawNow();
    }
    if (weatherReady) weatherState.sync();
  }

  // ---------- 5. Weather Engine (Full-Screen Painterly #v2Sky, Pauses When Hidden) ----------
  const weatherState = (() => {
    const sample = byId('v2WeatherSample');
    const msg = byId('v2WeatherReport');
    const places = byId('v2WeatherPlaces');
    const c = byId('v2Sky');
    const g = c.getContext('2d');
    const soft = byId('v2SkySoft'), sg = soft.getContext('2d'), SOFT = .5;   // SOFT: sheet pixels per screen point
    let W = 390, H = 844;

    function sizeSky() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth || v2Hero.clientWidth || 390;
      H = window.innerHeight || 844;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      soft.width = Math.round(W * SOFT);
      soft.height = Math.round(H * SOFT);
      sg.setTransform(SOFT, 0, 0, SOFT, 0, 0);
    }
    sizeSky();
    window.addEventListener('resize', sizeSky);

    let rafId = null, lastPaint = 0, inView = true, mode = '', area = null, seq = 0, busy = false;
    const cloud = document.createElement('canvas');
    cloud.width = cloud.height = 128;
    const cg = cloud.getContext('2d');
    const grad = cg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#eef5ff88');
    grad.addColorStop(1, '#eef5ff00');
    cg.fillStyle = grad;
    cg.fillRect(0, 0, 128, 128);

    // Deterministic organic raindrop seeds across 3 depth layers (far drizzle, mid, sparse near)
    const DROPS = Array.from({ length: 120 }, (_, i) => {
      const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const h3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);
      const r3 = h3 - Math.floor(h3);
      // 0 = far gentle drizzle (56), 1 = mid (46), 2 = sparse near (18)
      const layer = i < 56 ? 0 : i < 102 ? 1 : 2;
      return {
        layer,
        x0: r1,
        y0: r2,
        phase: r3 * 6.283,
        speed: layer === 0 ? 210 + r3 * 85 : layer === 1 ? 370 + r3 * 130 : 560 + r3 * 170,
        len: layer === 0 ? 13 + r3 * 9 : layer === 1 ? 22 + r3 * 15 : 32 + r3 * 18,
        width: layer === 0 ? 0.65 : layer === 1 ? 0.95 : 1.2,
        alpha: layer === 0 ? 0.16 + r3 * 0.08 : layer === 1 ? 0.25 + r3 * 0.12 : 0.30 + r3 * 0.13
      };
    });

    // Subtle time-of-day ambient life seeds (night fireflies, morning dust motes, perfect-day petals)
    const LIFE = Array.from({ length: 20 }, (_, i) => {
      const s1 = Math.sin(i * 97.3 + 17.1) * 43758.5453;
      const s2 = Math.sin(i * 211.7 + 53.9) * 43758.5453;
      const s3 = Math.sin(i * 347.9 + 89.3) * 43758.5453;
      return {
        x0: s1 - Math.floor(s1),
        y0: s2 - Math.floor(s2),
        p: (s3 - Math.floor(s3)) * 6.283,
        r: 0.65 + (s3 - Math.floor(s3)) * 0.9,
        spd: 0.6 + (s2 - Math.floor(s2)) * 0.75
      };
    });

    function ambientFlags() {
      const light = document.body.dataset.light || 'day';
      const slot = document.body.dataset.timeslot || 'arvo';
      const perfect = document.body.dataset.perfectDay === '1';
      return {
        fireflies: light === 'night' && !document.body.dataset.cold,
        motes: !mode && (light === 'sunrise' || slot === 'morning'),
        petals: perfect
      };
    }

    function paint() {
      const t = animationsOff() ? 3.4 : performance.now() / 1000;
      const amb = ambientFlags();
      const hasAmb = amb.fireflies || amb.motes || amb.petals;
      const hazy = !!mode && mode !== 'Clear', sharp = (!!mode && mode !== 'Cloudy' && mode !== 'Fog') || hasAmb;
      soft.style.visibility = hazy ? '' : 'hidden';
      c.style.visibility = sharp ? '' : 'hidden';   // hidden, not removed: an empty sheet still has to be laid over the page
      if (hazy) sg.clearRect(0, 0, W, H);
      if (sharp) g.clearRect(0, 0, W, H);
      if (!mode && !hasAmb) return;
      const painted = () => document.body.classList.contains('training') || document.body.classList.contains('painted-storm');
      const storm = mode === 'Thunderstorm', rain = storm || mode === 'Rain', snow = mode === 'Snow';

      // Soft upper-sky atmospheric wash that fades cleanly before the bamboo habit list
      if (mode && mode !== 'Clear' && !(storm && painted())) { // that storm is painted dark already
        const wash = sg.createLinearGradient(0, 0, 0, H);
        if (storm) {
          wash.addColorStop(0, 'rgba(14,28,50,.36)');
          wash.addColorStop(0.50, 'rgba(18,34,54,.18)');
          wash.addColorStop(1, 'rgba(14,26,38,.08)');
        } else if (rain) {
          wash.addColorStop(0, 'rgba(34,56,74,.20)');
          wash.addColorStop(0.52, 'rgba(34,56,74,.09)');
          wash.addColorStop(1, 'rgba(24,42,54,.03)');
        } else if (snow) {
          wash.addColorStop(0, 'rgba(215,235,255,.16)');
          wash.addColorStop(0.65, 'rgba(215,235,255,.06)');
          wash.addColorStop(1, 'rgba(215,235,255,0)');
        } else if (mode === 'Cloudy') {
          wash.addColorStop(0, 'rgba(72,90,112,.18)');
          wash.addColorStop(0.55, 'rgba(72,90,112,.04)');
          wash.addColorStop(1, 'rgba(72,90,112,0)');
        } else if (mode === 'Fog') {
          wash.addColorStop(0, 'rgba(220,232,238,.20)');
          wash.addColorStop(0.6, 'rgba(220,232,238,.12)');
          wash.addColorStop(1, 'rgba(220,232,238,.04)');
        }
        sg.fillStyle = wash;
        sg.fillRect(0, 0, W, H);
      }

      // Soft drifting mountain mist banks across the upper peaks
      if (mode && mode !== 'Clear') {
        sg.save();
        sg.globalAlpha = mode === 'Fog' ? 0.54 : rain ? 0.24 : 0.34;
        sg.scale(1, .28);
        const bankCount = mode === 'Fog' ? 8 : 6;
        for (let i = 0; i < bankCount; i++) {
          const x = (i * 193 + t * (rain ? 10 : 6)) % (W + 380) - 190;
          const y = (mode === 'Fog' ? 80 + i * 95 : 28 + i * 30) / .28;
          sg.drawImage(cloud, x - 190, y - 190, 380, 380);
        }
        sg.restore();
      }

      // Subtle distant lightning flash & bolt in Thunderstorm
      if (storm && !animationsOff() && t % 11 < .32 && !painted()) { // home-storm.js and the training grounds have painted lightning
        const flash = Math.sin((t % 11) / .32 * Math.PI);
        g.fillStyle = `rgba(235,244,255,${(flash * 0.14).toFixed(3)})`;
        g.fillRect(0, 0, W, H * 0.52);
        g.strokeStyle = `rgba(255,248,204,${(0.45 + flash * 0.5).toFixed(2)})`;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(W * 0.26, 40);
        g.lineTo(W * 0.19, 118);
        g.lineTo(W * 0.24, 112);
        g.lineTo(W * 0.15, 208);
        g.stroke();
      }

      if (rain) {
        // Gentle breeze sway + 3-layer tapered painterly watercolor raindrops covering full screen
        const wind = (storm ? -0.19 : -0.12) + Math.sin(t * 0.35) * 0.025;
        const activeCount = storm ? DROPS.length : 104;
        const pad = 60;
        const spanH = H + pad * 2;
        const spanW = W + pad * 2;
        g.lineCap = 'round';
        for (let i = 0; i < activeCount; i++) {
          const d = DROPS[i];
          const spd = storm ? d.speed * 1.22 : d.speed;
          const y = ((d.y0 * spanH + t * spd) % spanH) - pad;
          const rawX = d.x0 * spanW + y * wind + Math.sin(t * 0.7 + d.phase) * 5;
          const x = ((rawX % spanW) + spanW) % spanW - pad;
          const len = storm ? d.len * 1.15 : d.len;
          const dx = len * wind;
          const dy = len;

          // Gently feather opacity over the lower habit-slat region so text stays crisp & legible
          const lowerSoften = y > H * 0.52 ? Math.max(0.62, 1 - (y - H * 0.52) / (H * 1.05)) : 1;
          const a = Math.min(0.48, d.alpha * (storm ? 1.18 : 1.0) * lowerSoften);

          const streak = g.createLinearGradient(x - dx, y - dy, x, y);
          streak.addColorStop(0, 'rgba(224,240,248,0)');
          streak.addColorStop(0.65, `rgba(224,240,248,${(a * 0.70).toFixed(3)})`);
          streak.addColorStop(1, `rgba(240,250,255,${a.toFixed(3)})`);

          g.strokeStyle = streak;
          g.lineWidth = d.width;
          g.beginPath();
          g.moveTo(x - dx, y - dy);
          g.lineTo(x, y);
          g.stroke();
        }

        // Delicate occasional micro-splashes along the pine boughs & ferns (very subtle)
        if (!animationsOff()) {
          const splashCount = storm ? 7 : 5;
          for (let i = 0; i < splashCount; i++) {
            const period = 1.6 + (i % 3) * 0.45;
            const p = ((t + i * 0.57) % period) / period;
            if (p > 0.45) continue;
            const prog = p / 0.45;
            const cycle = Math.floor((t + i * 0.57) / period);
            const sx = ((Math.sin(cycle * 91.7 + i * 43.1) * 43758.5453) % 1 + 1) % 1 * (W - 40) + 20;
            const sy = H * (0.30 + (((Math.sin(cycle * 53.3 + i * 19.7) * 43758.5453) % 1 + 1) % 1) * 0.58);
            const rx = 2 + prog * 7.5;
            const ry = rx * 0.36;
            const sa = (1 - prog) * 0.18;
            g.strokeStyle = `rgba(226,244,252,${sa.toFixed(3)})`;
            g.lineWidth = 0.7;
            g.beginPath();
            g.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
            g.stroke();
          }
        }
      } else if (mode) {
        const count = snow ? 88 : mode === 'Clear' ? 8 : 0;
        for (let i = 0; i < count; i++) {
          const y = ((i * 79 + t * (snow ? 30 + i % 13 : 20)) % (H + 40)) - 20;
          const x = (i * 137 + W + 40 - y * .16 + Math.sin(t * 0.9 + i) * 10) % (W + 40) - 20;
          const lowerSoften = y > H * 0.55 ? 0.65 : 1;
          g.beginPath();
          g.fillStyle = snow ? `rgba(255,254,250,${(0.75 * lowerSoften).toFixed(2)})` : `rgba(186,117,44,${(0.55 * lowerSoften).toFixed(2)})`;
          g.ellipse(x, y, snow ? 1.1 + i % 3 * .6 : 4.2, snow ? 1.1 + i % 3 * .6 : 1.4, t + i, 0, 7);
          g.fill();
        }
      }

      // Subtle time-of-day life: night fireflies, sunlit morning motes, perfect-day petals
      if (amb.fireflies) {
        for (let i = 0; i < 16; i++) {
          const f = LIFE[i];
          const band = H * 0.44;
          const rise = (f.y0 * band + t * (10 + f.spd * 7)) % band;
          const y = H * 0.62 - rise;
          const x = (f.x0 * W + Math.sin(t * (0.55 + f.spd * 0.25) + f.p) * 26 + W) % W;
          const edgeFade = Math.sin(Math.min(1, rise / band) * Math.PI);
          const pulse = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * (1.4 + f.spd * 0.9) + f.p));
          const a = pulse * edgeFade * 0.78;
          if (a < 0.04) continue;
          const rad = 6 + f.r * 5;
          const halo = g.createRadialGradient(x, y, 0.5, x, y, rad);
          halo.addColorStop(0, `rgba(255,244,174,${a.toFixed(3)})`);
          halo.addColorStop(0.45, `rgba(188,238,150,${(a * 0.42).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(188,238,150,0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(x, y, rad, 0, Math.PI * 2);
          g.fill();
        }
      }
      if (amb.motes) {
        for (let i = 0; i < 18; i++) {
          const m = LIFE[i];
          const span = H * 0.46;
          const y = H * 0.07 + ((m.y0 * span + t * (4 + m.spd * 3.5)) % span);
          const x = (m.x0 * W + t * (4.5 * m.spd) + Math.sin(t * 0.6 + m.p) * 14) % (W + 20) - 10;
          const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.1 + m.p));
          const a = tw * 0.34;
          g.fillStyle = `rgba(255,244,202,${a.toFixed(3)})`;
          g.beginPath();
          g.arc(x, y, 1.1 + m.r * 1.1, 0, Math.PI * 2);
          g.fill();
        }
      }
      if (amb.petals) {
        for (let i = 0; i < 14; i++) {
          const p = LIFE[i];
          const spanH = H * 0.78;
          const y = ((p.y0 * spanH + t * (18 + p.spd * 12)) % (spanH + 30)) - 15;
          const x = (p.x0 * (W + 60) - t * (9 + p.spd * 5) + Math.sin(t * 1.2 + p.p) * 18 + W + 60) % (W + 60) - 30;
          const lowerSoften = y > H * 0.48 ? Math.max(0.32, 1 - (y - H * 0.48) / (H * 0.45)) : 1;
          const a = 0.62 * lowerSoften;
          g.save();
          g.translate(x, y);
          g.rotate(t * (0.8 + p.spd * 0.4) + p.p);
          g.fillStyle = i % 2 ? `rgba(252,202,210,${a.toFixed(3)})` : `rgba(255,230,232,${a.toFixed(3)})`;
          g.beginPath();
          g.ellipse(0, 0, 3.8 + p.r * 1.4, 2.0 + p.r * 0.6, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
    }

    function loop(now) {
      if (!rafId) return;
      if (now - lastPaint >= 32) {
        lastPaint = now;
        paint();
      }
      rafId = requestAnimationFrame(loop);
    }

    function redraw() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      const windy = sample.value === 'Windy';   // a preview: the clear picture with the sound of heavy wind
      const degrees = { Heatwave: 40, Freezing: 2 }[sample.value];   // previews: the clear picture at this temperature, see home-temps.js
      mode = windy || degrees ? 'Clear' : sample.value || area?.kind || '';
      const temp = String(degrees ? degrees : sample.value ? '' : area?.temp ?? '');
      if ((document.body.dataset.temp || '') !== temp) document.body.dataset.temp = temp;
      const blow = windy ? 'heavy' : sample.value ? '' : area?.wind || '';
      if ((document.body.dataset.wind || '') !== blow) document.body.dataset.wind = blow;   // only heard, see home-weather.js
      document.body.toggleAttribute('data-wet', !!mode && mode !== 'Clear');
      document.body.dataset.weather = mode || '';
      if (wukongReady) wukongVideo.redrawNow();
      sizeSky();
      paint();
      const amb = ambientFlags();
      const needsAnim = !!mode || amb.fireflies || amb.motes || amb.petals;
      if (needsAnim && inView && isHomeVisible() && !animationsOff()) {
        lastPaint = 0;
        rafId = requestAnimationFrame(loop);
      }
    }

    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; redraw(); }).observe(c);
    reducedMotion.addEventListener('change', redraw);
    sample.onchange = redraw;

    const nativeWeather = window.webkit?.messageHandlers?.vowWeather;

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
      msg.textContent = area ? area.name + ' \u00b7 ' + (!sample.value && /heat|cold/.test(window.HomeTemps?.now) && Number.isFinite(area.temp) ? (HomeTemps.now === 'heat' ? 'Heatwave' : 'Freezing cold') + ', ' + area.temp + '\u00b0' : area.kind || 'Waiting for weather') : 'Choose a city or preview weather below.';
    }
    async function refresh() {
      if (!area || busy || document.hidden || Date.now() - area.time < 1800000) return;
      const a = area; busy = true; msg.textContent = 'Checking ' + a.name + '\u2026';
      try {
        const data = await getJson('https://api.open-meteo.com/v1/forecast?latitude=' + a.lat + '&longitude=' + a.lon + '&current=weather_code,wind_speed_10m,wind_gusts_10m,temperature_2m');
        if (a !== area) return;
        const k = data.current.weather_code;
        if (!Number.isFinite(k)) throw Error();
        a.kind = k >= 95 ? 'Thunderstorm' : k >= 85 || (k >= 71 && k <= 77) ? 'Snow' : k >= 51 ? 'Rain' : k >= 45 ? 'Fog' : k >= 2 ? 'Cloudy' : 'Clear';
        // Wind in km/h. HEAVY: branches sway and it is hard to miss. FRESH: small trees move.
        const speed = data.current.wind_speed_10m || 0, gusts = data.current.wind_gusts_10m || 0;
        a.wind = speed >= 38 || gusts >= 60 ? 'heavy' : speed >= 22 || gusts >= 42 ? 'fresh' : '';
        a.temp = Number.isFinite(data.current.temperature_2m) ? Math.round(data.current.temperature_2m) : '';   // Celsius, see home-temps.js
        a.time = Date.now();
        saveArea(); redraw(); status();
      } catch {
        if (a === area) { status(); msg.textContent += a.kind ? ' \u00b7 Last saved weather' : ' \u00b7 Weather unavailable.'; }
      } finally { if (a === area) busy = false; }
    }
    function choose(name, lat, lon) {
      seq++; busy = false; places.replaceChildren(); sample.value = '';
      area = name ? { name, lat: Number(lat).toFixed(2), lon: Number(lon).toFixed(2), time: 0 } : null;
      saveArea(); status(); redraw(); refresh();
    }
    byId('v2WeatherForget').onclick = () => { choose(); byId('v2WeatherSearch').reset(); };
    byId('v2WeatherDone').onclick = () => weatherDlg.close();
    byId('v2WeatherCloseX').onclick = () => weatherDlg.close();
    weatherDlg.addEventListener('close', syncHomeVisibility);
    byId('v2WeatherLoc').onclick = async () => {
      const n = ++seq; msg.textContent = 'Finding your area\u2026';
      const fail = () => { if (n === seq) msg.textContent = 'Location unavailable. Search by city instead.'; };
      if (nativeWeather) {
        try {
          const res = await nativeWeather.postMessage({ action: 'locate' });
          if (n !== seq) return;
          if (res && Number.isFinite(res.lat) && Number.isFinite(res.lon)) {
            choose(res.name || 'My area', res.lat, res.lon, res);
            return;
          }
        } catch {}
      }
      if (!navigator.geolocation) return fail();
      navigator.geolocation.getCurrentPosition(p => { if (n === seq) choose('My area', p.coords.latitude, p.coords.longitude); }, fail, { timeout: 10000 });
    };
    byId('v2WeatherSearch').onsubmit = async e => {
      e.preventDefault();
      const n = ++seq; places.replaceChildren(); msg.textContent = 'Searching\u2026';
      const rawQuery = e.target.elements[0].value.trim();
      try {
        let items = [];
        if (nativeWeather) {
          try {
            const res = await nativeWeather.postMessage({ action: 'search', query: rawQuery });
            if (n !== seq) return;
            if (Array.isArray(res) && res.length) items = res;
          } catch {}
        }
        if (!items.length) {
          const q = encodeURIComponent(rawQuery);
          const data = await getJson('https://geocoding-api.open-meteo.com/v1/search?name=' + q + '&count=4&language=en&format=json');
          if (n !== seq) return;
          items = (data.results || []).map(p => ({
            name: [p.name, p.admin1, p.country].filter(Boolean).join(', '),
            lat: p.latitude,
            lon: p.longitude
          }));
        }
        msg.textContent = items.length ? 'Choose your area' : 'No matches. Try a nearby town.';
        for (const p of items) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = p.name;
          b.onclick = () => choose(p.name, p.lat, p.lon);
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
      1: {
        morning: 'art/home-ui/wanderer-morning.mp4',
        arvo: 'art/home-ui/wanderer.mp4',
        night: 'art/home-ui/wanderer-night.mp4',
        easing: 'art/home-ui/wanderer-headband-easing.mp4',
        snug: 'art/home-ui/wanderer-headband-snug.mp4',
        tight: 'art/home-ui/wanderer-headband-tight.mp4'
      },
      // This film shows the Warrior (jade armour, staff), whatever its file name says. Forms without a film show their painting.
      3: { morning: 'art/home-ui/disciple.mp4', arvo: 'art/home-ui/disciple.mp4', night: 'art/home-ui/disciple.mp4' }
    };

    let currentBand = 'rest', prevLiveBand = '', reliefTimer = null, inRelief = false;


    // Living Wukong 1 (Awakening & Wanderer)
    const LIVING = {
      0: { sleep: 'art/home-ui/living-sleep.mp4', staff: 'art/home-ui/living-staff.mp4', yawn: 'art/home-ui/living-yawn.mp4',
           heat: 'art/home-ui/awakening-heat.mp4', heatSleep: 'art/home-ui/awakening-heat-sleep.mp4', cold: 'art/home-ui/awakening-cold.mp4', coldSleep: 'art/home-ui/awakening-cold-sleep.mp4' },
      1: { sleep: 'art/home-ui/wanderer-living-sleep.mp4', staff: 'art/home-ui/wanderer-living-staff.mp4', yawn: 'art/home-ui/wanderer-living-yawn.mp4',
           heat: 'art/home-ui/wanderer-heat.mp4', heatSleep: 'art/home-ui/wanderer-heat-sleep.mp4', cold: 'art/home-ui/wanderer-cold.mp4', coldSleep: 'art/home-ui/wanderer-cold-sleep.mp4' }
    };
    const livingFor = evo => LIVING[evo] || null;
    const isAnyLivingSrc = src => !!src && Object.values(LIVING).some(m => Object.values(m).includes(src));
    const isOneShotLiving = src => !!src && Object.values(LIVING).some(m => src === m.staff || src === m.yawn);
    const failedLiving = new Set();
    let action='', healthDay='', workout=false, tired=false;
    let staffDue=Infinity, yawnDue=Infinity;
    const later = seconds => Date.now()+seconds*1000*(1+Math.random());
    function nightNow(){
      const hour=new Date().getHours();
      return hour>=22 || hour<5;
    }
    function livingSource(evo){
      const liv = livingFor(evo);
      if (!liv) return '';
      const asleep = window.HomeTemps?.now + 'Sleep';   // sweating or freezing in his sleep
      if (nightNow() && liv[asleep] && !failedLiving.has(liv[asleep])) return liv[asleep];
      if (nightNow() && !failedLiving.has(liv.sleep)) return liv.sleep;
      if (!nightNow() && action && healthDay===new Date().toDateString() && !failedLiving.has(liv[action])) return liv[action];
      return '';
    }
    function updateLiving(){
      if (healthDay!==new Date().toDateString()) {
        workout=tired=false;
        staffDue=yawnDue=Infinity;
      }
      const liv = livingFor(currentEvo);
      if (!liv) { action=''; return; }
      if (nightNow() || (action==='staff' && !workout) || (action==='yawn' && !tired)) action='';
      if (document.hidden || !isHomeVisible() || animationsOff()) return;
      if (!nightNow() && !action && !inRelief) {
        const now=Date.now();
        if (Math.min(staffDue,yawnDue)<=now) action=staffDue<=yawnDue?'staff':'yawn';
      }
      if (resolveClip(currentEvo)!==loadedSrc) setEvolution(currentEvo);
    }
    function livingPower({detail}){
      const data=detail || {};
      const day=new Date().toDateString();
      const liv = livingFor(currentEvo) || LIVING[0];
      const exercise=Number(data.exercise)>=30 && !failedLiving.has(liv.staff);
      const sleepy=Number(data.sleep)>0 && Number(data.sleep)<360 && !failedLiving.has(liv.yawn);
      if (!exercise) staffDue=Infinity;
      else if (!workout || day!==healthDay) staffDue=later(45);
      if (!sleepy) yawnDue=Infinity;
      else if (!tired || day!==healthDay) yawnDue=later(60);
      workout=exercise; tired=sleepy; healthDay=day;
      updateLiving();
    }
    function finishLiving(){
      const liv = livingFor(currentEvo);
      if (!liv || !action || loadedSrc!==liv[action]) return;
      if (action==='staff') staffDue=workout?later(45):Infinity;
      else yawnDue=tired?later(60):Infinity;
      action='';
      setEvolution(currentEvo);
    }
    function resolveClip(evoIndex) {
      if (window.TrainingGrounds?.on) return null;   // the training grounds show their own film
      const entry = CLIPS[evoIndex];
      if (!entry) return null;
      if (evoIndex === 0 || evoIndex === 1) {
        const special=livingSource(evoIndex);
        if (special) return special;
        if (currentBand === 'tight') return entry.tight;
        const outside = !inRelief && livingFor(evoIndex)?.[window.HomeTemps?.now];   // sweating or freezing, see home-temps.js
        if (outside && !failedLiving.has(outside)) return outside;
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
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        varying vec2 vUv;
        uniform sampler2D uCur;
        uniform sampler2D uTree;
        uniform sampler2D uMatte;
        uniform float uArea;
        uniform vec2 uSpan;
        uniform vec2 uCell;
        uniform vec2 uGrid;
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
          if (uArea < 0.5) { gl_FragColor = vec4(lit * a, a); return; }
          // the story area's own tree (home-trees.js): only Wukong is left of the film
          vec2 q = vec2((vUv.x - uSpan.x) / (uSpan.y - uSpan.x), vUv.y);
          float him = (q.x > 0.0 && q.x < 1.0) ? texture2D(uMatte, (uCell + clamp(q, 0.004, 0.996)) / uGrid).r : 0.0;
          a *= smoothstep(0.12, 0.80, him);
          vec4 t = texture2D(uTree, vUv);
          vec3 tree = mix(t.rgb * uTint, vec3(0.74, 0.79, 0.82) * uTint * t.a, uFog);
          gl_FragColor = vec4(lit * a + tree * (1.0 - a), a + t.a * (1.0 - a));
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
          uFog: gl.getUniformLocation(glProg, 'uFog'),
          uArea: gl.getUniformLocation(glProg, 'uArea'),
          uSpan: gl.getUniformLocation(glProg, 'uSpan'),
          uCell: gl.getUniformLocation(glProg, 'uCell'),
          uGrid: gl.getUniformLocation(glProg, 'uGrid')
        };
        gl.uniform1i(uniforms.uCur, 0);
        gl.uniform1i(gl.getUniformLocation(glProg, 'uTree'), 1);
        gl.uniform1i(gl.getUniformLocation(glProg, 'uMatte'), 2);
        gl.uniform1f(uniforms.uArea, 0.0);
        gl.uniform3f(uniforms.uKey, 0.295, 0.463, 0.725);
        gl.uniform3f(uniforms.uTint, 1.0, 1.0, 1.0);
        gl.uniform1f(uniforms.uFog, 0.0);
        gl.clearColor(0, 0, 0, 0);
      }
    }

    // The story area's tree in place of the film's own (home-trees.js). False = its pictures are still on the way.
    const areaTex = [null, null], areaImg = [null, null];
    function setAreaTree(time) {
      const set = window.HomeTrees?.forFilm(loadedSrc);
      if (set === 'wait') return false;
      gl.uniform1f(uniforms.uArea, set ? 1 : 0);
      if (!set) return true;
      [set.tree, set.matte].forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        if (areaImg[i] === img) { gl.bindTexture(gl.TEXTURE_2D, areaTex[i]); return; }
        if (!areaTex[i]) areaTex[i] = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, areaTex[i]);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
        const kind = i ? gl.LUMINANCE : gl.RGBA;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !i);
        gl.texImage2D(gl.TEXTURE_2D, 0, kind, kind, gl.UNSIGNED_BYTE, img);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        areaImg[i] = img;
      });
      const [col, row] = HomeTrees.cell(time, v.duration, set.rows);
      gl.uniform2f(uniforms.uSpan, HomeTrees.X[0], HomeTrees.X[1]);
      gl.uniform2f(uniforms.uCell, col, row);
      gl.uniform2f(uniforms.uGrid, HomeTrees.COLS, set.rows);
      return true;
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
    let filmTime = null;   // exact time of the film frame being drawn, where the browser tells it
    let currentEvo = -1, loadedSrc = '', rvfcId = null, rafId = null;

    function isNightSleepClip() {
      const liv = livingFor(currentEvo);
      const entry = CLIPS[currentEvo];
      return (liv && loadedSrc === liv.sleep) || ((currentEvo === 0 || currentEvo === 1) && currentTimeSlot === 'night' && entry && loadedSrc === entry.night);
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
      t.filmTime = filmTime ?? v.currentTime;
      sleepTexes.push(t);
      sleepLastCapture = v.currentTime;
    }

    // Forms without a film stand on the area's tree too: the one of the films, at the films' place.
    function dressStill() {
      const a = window.HomeTrees?.area() || '', src = a ? HomeTrees.treeSrc(a, '') : 'art/home-ui/pine_full.png';
      if (pineTree.getAttribute('src') !== src) pineTree.src = src;
      stageEl.classList.toggle('area-tree', !!a);
    }
    function showStaticFallback(evoIndex) {
      dressStill();
      stageEl.classList.remove('whole-tree');
      canvas.hidden = true;
      pineTree.hidden = false;
      const portrait = (typeof WukongForms !== 'undefined' && WukongForms.portrait) ? WukongForms.portrait(evoIndex) : 'art/portrait-awakening.webp';
      staticForm.src = portrait;
      staticForm.alt = (typeof names !== 'undefined' && names[evoIndex]) || 'Wukong';
      staticForm.hidden = false;
    }

    function drawTexture(tex, time) {
      if (!gl || !glProg || !setAreaTree(time)) return;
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
      if (document.body.dataset.heat) { tr *= 1.06; tg *= 0.97; tb *= 0.84; }
      else if (document.body.dataset.cold && wm !== 'Snow') { tr *= 0.93; tg *= 0.98; tb *= 1.05; }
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
        drawTexture(sleepTexes[idx], sleepTexes[idx].filmTime);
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
          drawTexture(sleepTexes[sleepTexes.length - 1], sleepTexes[sleepTexes.length - 1].filmTime);
          scheduleLoop();
          return;
        }
      }
      if (gl && glProg) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texCur);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        drawTexture(texCur, filmTime ?? v.currentTime);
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
        const tick = (now, frame) => { rvfcId = null; if (!isHomeVisible() || v.paused || sleepPingPong || animationsOff() || !resolveClip(currentEvo)) return; filmTime = frame?.mediaTime ?? null; renderFrame(); filmTime = null; rvfcId = v.requestVideoFrameCallback(tick); };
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
      if (!livingFor(evo)) action='';
      currentEvo = evo;
      stageEl.dataset.form = evo === 0 ? 'awakening' : evo === 1 ? 'wanderer' : CLIPS[evo] ? 'disciple' : 'other';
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
      const keepFrame = !canvas.hidden && (isAnyLivingSrc(loadedSrc) || isAnyLivingSrc(nextSrc));
      loadedSrc = nextSrc;
      v.loop = !isOneShotLiving(nextSrc);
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
      const liv = livingFor(currentEvo);
      if (liv && Object.values(liv).includes(loadedSrc)) {
        failedLiving.add(loadedSrc);
        if (loadedSrc===liv.staff) { workout=false; staffDue=Infinity; }
        if (loadedSrc===liv.yawn) { tired=false; yawnDue=Infinity; }
        action='';
        setEvolution(currentEvo);
        return;
      }
      cancelLoop();
      showStaticFallback(Math.max(0, currentEvo));
    };
    reducedMotion.addEventListener('change', syncPlayback);
    const treeChanged = () => { dressStill(); if (currentEvo >= 0 && isHomeVisible() && resolveClip(currentEvo) && v.readyState >= 2) renderFrame(); };
    window.HomeTrees?.onLoad(treeChanged);
    new MutationObserver(treeChanged).observe(document.body, { attributes: true, attributeFilter: ['data-v2-area'] });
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
    const nextPerfect = (total > 0 && done >= total) ? '1' : '0';
    if (document.body.dataset.perfectDay !== nextPerfect) {
      document.body.dataset.perfectDay = nextPerfect;
      if (weatherReady) weatherState.sync();
    }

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

    // Progress to the next evolution (EVOLUTION TUNING in app.js)
    let progPct = 0, progText = 'Peak reached';
    try {
      const curXp = typeof xp === 'number' ? xp : 0;
      if (typeof levels !== 'undefined' && levels[evo + 1]) {
        const from = formFrom(), span = Math.max(1, levels[evo + 1] - from);
        progPct = Math.max(0, Math.min(100, Math.round(((curXp - from) / span) * 100)));
        progText = `${progPct}% to ${names[evo + 1]}`;
      } else {
        progPct = 100;
        progText = 'Peak enlightenment';
      }
    } catch {}
    byId('v2PfCultFill').style.width = progPct + '%';
    byId('v2PfCultPct').textContent = progText;

    // Profile Abilities & Combat Moves archive (moved out of Boss Codex)
    renderProfileAbilities();
    syncBossCodexDiscoveries();

    // Lore archive
    const loreBody = byId('v2PfLoreBody');
    if (typeof window.buildLoreArchiveHTML === 'function') {
      loreBody.innerHTML = window.buildLoreArchiveHTML();
    } else if (!loreBody.innerHTML) {
      loreBody.innerHTML = '<div class="loreItem"><b>Flower-Fruit Mountain</b><p>Where the stone egg cracked open beneath the spring wind. Every daily vow loosens the golden band and awakens older strength.</p></div>';
    }

    // Rucksack button visibility (keep accessible; live satchel opens for Level 1+)
    if (byId('v2DailyCopper')) byId('v2DailyCopper').textContent = (db.satchel?.copper || 0).toLocaleString('en-US') + ' copper';
    // Traveler's Kit live Equipment & Rucksack preview
    if (byId('v2KitForm')) {
      if (byId('v2KitForm')) byId('v2KitForm').textContent = `${formName.toUpperCase()} · LV ${levelNum}`;
      try {
        const rawLo = db.loadout; // the gear he wears; wukong25_loadout_v1 holds the skill slots
        if (typeof WukongHabitProgression !== 'undefined' && WukongHabitProgression.normalizeLoadout) {
          const worn = WukongHabitProgression.normalizeLoadout(rawLo, totalHabits, db.wins || 0);
          const st = WukongHabitProgression.loadoutStats(worn, totalHabits, db.wins || 0, true, undefined, Gear.gifts());
          const wTier = Math.min(worn.weapon ?? 0, WukongHabitProgression.loadoutCap('weapon', totalHabits, db.wins || 0, true, Gear.gifts()));
          const cTier = Math.min(worn.chest ?? 0, WukongHabitProgression.loadoutCap('chest', totalHabits, db.wins || 0, true, Gear.gifts()));
          const wName = Gear.name('weapon',wTier) || 'Bare fists';
          const cName = Gear.name('chest',cTier) || 'Plain cloth';
          if (byId('v2KitWorn')) byId('v2KitWorn').textContent = `${wName} · ${cName}`;
          if (byId('v2KitAtk')) byId('v2KitAtk').textContent = `+${st.atk} ATK`;
          if (byId('v2KitDef')) byId('v2KitDef').textContent = `+${st.def} DEF`;
        }
      } catch {}
      const sat = db.satchel || {};
      const counts = {
        berries: sat.berries || 0,
        lingzhi: sat.lingzhi || 0,
        ginseng: sat.ginseng || 0,
        peaches: Array.isArray(db.checkpoint?.collected) ? [40,41,42,43,44].filter(i => db.checkpoint.collected.includes(i)).length : 0
      };
      const totalItems = counts.berries + counts.lingzhi + counts.ginseng + counts.peaches;
      if (byId('v2KitBagSub')) byId('v2KitBagSub').textContent = totalItems ? `${totalItems} ${totalItems === 1 ? 'item' : 'items'} · Food & herbs` : 'Food, herbs & supplies';
      const slotsEl = byId('v2KitSlots');
      if (slotsEl) {
        slotsEl.querySelectorAll('.v2-kit-slot').forEach(slot => {
          const n = counts[slot.dataset.item] || 0;
          slot.classList.toggle('empty', n <= 0);
          const b = slot.querySelector('b');
          if (b) b.textContent = n > 0 ? '×' + n : '';
        });
      }
    }
    if (byId('v2DailyCopperToday')) byId('v2DailyCopperToday').textContent = 'Today +' + (day.copper || 0);
    syncSpiritCompanions();
    const slept = day.log?.[0] || 0;
    const goal = db.goals?.[0] || 8;
    if (byId('v2SleepPill')) byId('v2SleepPill').textContent = slept ? `${slept} / ${goal} h` : '+ Log sleep';

    // Sync story-area Home background (follows live HomeScreen.area() unless overridden in Settings)
    const liveArea = (window.HomeScreen?.area ? HomeScreen.area() : document.body.dataset.area) || 'foothills';
    document.body.dataset.v2Area = prefs.area || liveArea;
    if (byId('v2KitChapter')) {
      const areaNames = {
        foothills: 'Flower-Fruit Mountain',
        peach: 'Peach Blossom Valley',
        bamboo: 'Bamboo Gorge',
        lingtai: 'Mount Lingtai',
        frost: 'Frosty Mountain',
        palace: 'Dragon Palace',
        underworld: 'The Underworld'
      };
      byId('v2KitChapter').textContent = areaNames[liveArea] || 'Flower-Fruit Mountain';
    }

    // Sync Settings toggles with real live game state
    byId('v2LightSel').value = prefs.light || '';
    byId('v2AreaSel').value = prefs.area || '';
    byId('v2BandSel').value = prefs.band || '';
    byId('v2AnimToggle').checked = prefs.animations !== false;
    document.body.dataset.anim = animationsOff() ? 'off' : 'on';
    const motionToggle = byId('v2MotionToggle');
    if (motionToggle) motionToggle.checked = prefs.motion !== false;
    syncMotionState();
    if (window.HomeSounds?.on) byId('v2SetHomeSounds').checked = !!HomeSounds.on();
    if (window.GameMusic?.on) byId('v2SetMusic').checked = !!GameMusic.on();
    if (window.Footsteps?.on) byId('v2SetSteps').checked = !!Footsteps.on();
    if (window.FightSounds?.on) byId('v2SetFightSounds').checked = !!FightSounds.on();
    syncVolumeSliders();
    const hasStaff = !!window.StaffMoves?.has?.();
    byId('v2SetStaffRow').hidden = !hasStaff;
    if (hasStaff) byId('v2SetCarryStaff').checked = !!StaffMoves.wants();
    if (typeof speedMeter !== 'undefined') byId('v2SetFps').checked = !!speedMeter.on;
    if (typeof freeMode !== 'undefined') byId('v2SetFree').checked = !!freeMode;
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
  byId('v2GraceBtn').onclick = () => { if (typeof graceSheet === 'function') graceSheet(); syncHomeVisibility(); };

  byId('v2PfNameInput').addEventListener('input', syncSaveNameBtn);
  byId('v2PfNameInput').addEventListener('focus', () => {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches && document.body.dataset.anim !== 'off';
    setTimeout(() => byId('v2PfNameForm')?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' }), 120);
  });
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
    'wukong1_habits_first_v1', 'wukong25_loadout_v1', 'wukong25_loadout_practice_v1', 'wukong25_onboarding_v1', PROFILE_KEY, 'vow.focus.v1', 'wv.browser.activity.1', 'wv.quiet.web.1', 'focusEndTime', 'wv.ui.bosses.seen.v1', 'wukong.gym.1'];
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
  byId('v2LightSel').onchange = e => { prefs.light = e.target.value; savePrefs(); relight(); startRabbitAnimator(); startDragonAnimator(); };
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
  // ---------- 8b. CoreMotion Living 3D Parallax & Browser Pointer/Gyro Fallback ----------
  const nativeMotion = window.webkit?.messageHandlers?.vowMotion;
  // Speed: the tilt numbers go only on the things that move. On the whole page they made the phone work out the look of
  // every one of its 4,000 parts again, 30 times a second, even in the middle of a fight.
  const TILTS = {
    home: '#today,#v2Moon,#v2Stage,#v2SkySoft,#v2Sky,#v2SunGlint,#v2FgCanopy,#v2FgFerns,.v2-qi-frame',
    game: '#wvStone .homeTitle,#wvStone .homeHim,#panel .wvPower>div,#panel .homeGo.wvPlay button.gold',
    book: '.v2-kit-card,#wvRoadMap[data-live] .land'
  };
  const tilted = new WeakMap();
  let mTargetX = 0, mTargetY = 0, mCurX = 0, mCurY = 0, mRaf = 0;

  function motionAllowed() {
    return !animationsOff() && prefs.motion !== false && !document.hidden;
  }
  function applyMotionVars(x, y) {
    const cx = Math.max(-1, Math.min(1, Number(x) || 0));
    const cy = Math.max(-1, Math.min(1, Number(y) || 0));
    if (document.body.classList.contains('playing')) return;
    const mx = cx.toFixed(3), my = cy.toFixed(3), key = mx + ',' + my;
    const where = activeOverlay !== null ? TILTS.book : todayEl.hidden ? TILTS.game : TILTS.home;
    for (const el of document.querySelectorAll(where)) {
      if (tilted.get(el) === key) continue;
      tilted.set(el, key);
      el.style.setProperty('--mx', mx);
      el.style.setProperty('--my', my);
    }
  }
  window.__wvApplyMotion = (x, y) => {
    if (!motionAllowed()) return;
    applyMotionVars(x, y);
  };
  function stepBrowserMotion() {
    mRaf = 0;
    if (!motionAllowed()) { applyMotionVars(0, 0); return; }
    mCurX += (mTargetX - mCurX) * 0.12;
    mCurY += (mTargetY - mCurY) * 0.12;
    applyMotionVars(mCurX, mCurY);
    if (Math.abs(mTargetX - mCurX) > 0.004 || Math.abs(mTargetY - mCurY) > 0.004) {
      mRaf = requestAnimationFrame(stepBrowserMotion);
    }
  }
  function nudgeBrowserMotion(nx, ny) {
    if (nativeMotion || !motionAllowed()) return;
    mTargetX = Math.max(-1, Math.min(1, nx));
    mTargetY = Math.max(-1, Math.min(1, ny));
    if (!mRaf) mRaf = requestAnimationFrame(stepBrowserMotion);
  }
  if (!nativeMotion) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
      const ny = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
      nudgeBrowserMotion(nx, ny);
    }, { passive: true });
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null || e.beta == null) return;
      nudgeBrowserMotion(e.gamma / 22, (e.beta - 45) / 22);
    }, { passive: true });
  }
  function syncMotionState() {
    const on = prefs.motion !== false && !animationsOff();
    document.body.dataset.motion = on ? 'on' : 'off';
    if (!on) {
      mTargetX = mTargetY = mCurX = mCurY = 0;
      applyMotionVars(0, 0);
    }
    try { nativeMotion?.postMessage(on ? 'start' : 'stop'); } catch {}
  }

  byId('v2AnimToggle').onchange = e => {
    prefs.animations = !!e.target.checked;
    savePrefs();
    document.body.dataset.anim = animationsOff() ? 'off' : 'on';
    syncMotionState();
    syncHomeVisibility();
  };
  byId('v2MotionToggle').onchange = e => {
    prefs.motion = !!e.target.checked;
    savePrefs();
    syncMotionState();
  };

  // ---------- 8c. Real-World Climbing (CMAltimeter Barometer Mist & Peak Pill) ----------
  let climbTodayM = 0;
  let climbPillTimer = 0;
  let climbMistTimer = 0;

  function playClimbWindSwell() {
    try {
      if (localStorage.getItem('wv.home.breeze.muted') === '1') return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (window.__wvUiAudioCtx && window.__wvUiAudioCtx.state !== 'closed')
        ? window.__wvUiAudioCtx
        : (window.__wvUiAudioCtx = new AC());
      const fire = () => {
        try {
          const now = ctx.currentTime;
          const dur = 2.4;
          const len = Math.floor(ctx.sampleRate * dur);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const ch = buf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            last = (last + 0.045 * w) / 1.045;
            ch[i] = last * 2.2;
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 1.4;
          bp.frequency.setValueAtTime(260, now);
          bp.frequency.exponentialRampToValueAtTime(640, now + 1.15);
          bp.frequency.exponentialRampToValueAtTime(320, now + dur);
          const gain = ctx.createGain();
          gain.__wvChannel = 'bg';
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.065, now + 0.75);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          src.connect(bp);
          bp.connect(gain);
          gain.connect(ctx.destination);
          src.start(now);
          src.stop(now + dur + 0.05);
        } catch {}
      };
      if (ctx.state !== 'running') {
        ctx.resume().then(fire).catch(() => {});
      } else {
        fire();
      }
    } catch {}
  }

  function updateSpiritRoadClimbBadge() {
    const meters = Math.round(climbTodayM);
    const badge = document.getElementById('v2ClimbStat');
    if (badge) {
      if (meters >= 1) {
        badge.textContent = `\u2191 ${meters}m climbed today`;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }
  }

  function triggerClimbEffect(gainM = 3, isPreview = false) {
    if (animationsOff()) return;
    const rounded = Math.max(1, Math.round(Number(gainM) || 3));
    const pillText = byId('v2ClimbPillText');
    if (pillText) {
      pillText.textContent = isPreview
        ? `Ascending the Peak \u00b7 +${rounded}m (Preview)`
        : `Ascending the Peak \u00b7 +${rounded}m`;
    }
    // Restart CSS keyframe drift cleanly
    v2ClimbMist.classList.remove('ascending');
    void v2ClimbMist.offsetWidth;
    v2ClimbMist.classList.add('ascending');
    v2ClimbPill.classList.add('show');

    playClimbWindSwell();

    clearTimeout(climbPillTimer);
    clearTimeout(climbMistTimer);
    climbPillTimer = setTimeout(() => v2ClimbPill.classList.remove('show'), 4200);
    climbMistTimer = setTimeout(() => v2ClimbMist.classList.remove('ascending'), 5400);
  }

  window.__wvTriggerClimb = (gainM = 3, isPreview = true) => triggerClimbEffect(gainM, isPreview);
  window.__wvGetClimbTodayM = () => Math.round(climbTodayM);

  window.addEventListener('wv:altitude', e => {
    const d = e.detail || {};
    if (typeof d.todayM === 'number' && !Number.isNaN(d.todayM)) {
      climbTodayM = Math.max(0, d.todayM);
      updateSpiritRoadClimbBadge();
    }
    if (d.climbing && prefs.motion !== false && !animationsOff()) {
      triggerClimbEffect(d.gainM || 3, false);
    }
  });

  try { nativeMotion?.postMessage('altitudeSync'); } catch {}

  // ---------- 8d. Spirit Companions (100% Cosmetic UI — Read-Only Milestone Tracking) ----------
  const COMP_UI_KEY = 'wv.ui.companions.v1';
  const SPIRIT_COMPANIONS = [
    { id: 'jade-rabbit', name: 'Jade Rabbit', glyph: '\u5154', req: 'Complete 10 Focus sessions', goal: 10, unit: 'Focus sessions', art: 'art/companions/jade-rabbit.png' },
    { id: 'jade-dragon', name: 'Jade Dragon', glyph: '\u9f99', req: 'Complete 30 perfect days', goal: 30, unit: 'perfect days', art: 'art/companions/jade-dragon.png' },
    { id: 'golden-cicada', name: 'Golden Cicada', glyph: '\u8749', req: 'Maintain a 14-day streak', goal: 14, unit: 'day streak', art: '' },
    { id: 'cloud-crane', name: 'Cloud Crane', glyph: '\u9e64', req: 'Walk 100,000 steps', goal: 100000, unit: 'steps', art: '' },
    { id: 'white-tiger', name: 'White Tiger', glyph: '\u864e', req: 'Complete 20 workouts', goal: 20, unit: 'workouts', art: '' },
    { id: 'spirit-fox', name: 'Spirit Fox', glyph: '\u72d0', req: 'Discover 15 encounters', goal: 15, unit: 'encounters', art: '' }
  ];

  let compUi = { active: '', jadeSkin: 'classic', dragonOn: false, dragonSkin: 'classic', focusSessions: 0, lastFocusStamp: '', workoutDays: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(COMP_UI_KEY) || '{}');
    if (raw && typeof raw === 'object') {
      compUi = {
        active: typeof raw.active === 'string' ? raw.active : '',
        jadeSkin: raw.jadeSkin === 'hat' ? 'hat' : 'classic',
        dragonOn: !!raw.dragonOn,
        dragonSkin: raw.dragonSkin === 'flaming' ? 'flaming' : 'classic',
        focusSessions: Math.max(0, Number(raw.focusSessions) || 0),
        lastFocusStamp: typeof raw.lastFocusStamp === 'string' ? raw.lastFocusStamp : '',
        workoutDays: Array.isArray(raw.workoutDays) ? raw.workoutDays.filter(Boolean) : []
      };
    }
  } catch {}

  const DRAGON_SKINS = {
    classic: {
      full: 'art/companions/jade-dragon.png',
      idle: 'art/companions/jade-dragon.png',
      body: 'art/companions/jade-dragon.png',
      flame: '',
      eyeXOff: -122
    },
    flaming: {
      full: 'art/companions/jade-dragon-skin2.png',
      idle: 'art/companions/jade-dragon-skin2-idle.png',
      body: 'art/companions/jade-dragon-skin2-body.png',
      flame: 'art/companions/jade-dragon-skin2-flame.png',
      eyeXOff: 0
    }
  };
  function currentDragonSkin() {
    return DRAGON_SKINS[compUi.dragonSkin] || DRAGON_SKINS.classic;
  }

  const JADE_SKINS = {
    classic: {
      full: 'art/companions/jade-rabbit.png',
      body: 'art/companions/jade-rabbit-body.png',
      earL: 'art/companions/jade-rabbit-ear-l.png',
      earR: 'art/companions/jade-rabbit-ear-r.png',
      earLPivot: [86, 122],
      earRPivot: [128, 112],
      ox: 21
    },
    hat: {
      full: 'art/companions/jade-rabbit-skin2.png',
      body: 'art/companions/jade-rabbit-skin2-body.png',
      earL: 'art/companions/jade-rabbit-skin2-ear-l.png',
      earR: 'art/companions/jade-rabbit-skin2-ear-r.png',
      earLPivot: [80, 94],
      earRPivot: [124, 88],
      ox: 16
    }
  };
  function currentJadeSkin() {
    return JADE_SKINS[compUi.jadeSkin] || JADE_SKINS.classic;
  }

  function saveCompUi() {
    try { localStorage.setItem(COMP_UI_KEY, JSON.stringify(compUi)); } catch {}
  }

  function recordFocusSessionUi() {
    const stamp = String(Math.floor(Date.now() / 10000));
    if (compUi.lastFocusStamp === stamp) return;
    compUi.lastFocusStamp = stamp;
    compUi.focusSessions = (compUi.focusSessions || 0) + 1;
    saveCompUi();
    syncSpiritCompanions();
  }

  function readCompanionStats() {
    let focusSessions = compUi.focusSessions || 0;
    try {
      const f = JSON.parse(localStorage.getItem('vow.focus.v1') || 'null');
      if (f && (f.state === 'done' || f.completed) && focusSessions === 0) {
        focusSessions = 1;
      }
    } catch {}

    let streak = typeof activeStreak === 'function' ? activeStreak() : 0;
    let perfectDays = 0;
    let habitWorkoutDays = new Set(compUi.workoutDays || []);
    try {
      const todayStamp = typeof key === 'function' ? key() : new Date().toISOString().slice(0, 10);
      if (typeof WVHealthPower !== 'undefined' && WVHealthPower.workout && WVHealthPower.workout()) {
        if (!habitWorkoutDays.has(todayStamp)) {
          habitWorkoutDays.add(todayStamp);
          compUi.workoutDays = [...habitWorkoutDays];
          saveCompUi();
        }
      }
    } catch {}

    try {
      if (typeof db !== 'undefined' && db?.days) {
        const isExercise = title => /exercise|workout|gym|\brun|train|lift|swim|walk/i.test(String(title));   // done holds the vows' titles
        const dayKeys = Object.keys(db.days).sort();
        let runStreak = 0, bestStreak = 0, prevTime = 0;
        for (const k of dayKeys) {
          const d = db.days[k];
          if (!d) continue;
          const doneArr = Array.isArray(d.done) ? d.done : [];
          if (doneArr.length > 0) {
            const t = Date.parse(k + 'T00:00:00Z');
            if (prevTime && Math.round((t - prevTime) / 86400000) === 1) runStreak++;
            else runStreak = 1;
            prevTime = t;
            if (runStreak > bestStreak) bestStreak = runStreak;
          }
          if (fullDay(d)) perfectDays++;   // every vow of that day kept, as the streak counts it
          if (doneArr.some(isExercise)) {
            habitWorkoutDays.add(k);
          }
        }
        if (bestStreak > streak) streak = bestStreak;
      }
    } catch {}

    let steps = 0, encounters = 0;
    try {
      const pil = JSON.parse(localStorage.getItem('vow.pilgrimage.1') || 'null');
      if (pil?.days && typeof pil.days === 'object') {
        steps = Object.values(pil.days).reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0);
      }
      if (pil?.road) {
        const r = pil.road;
        const c = Array.isArray(r.counts) ? r.counts : [];
        encounters = Math.max(0, Number(r.cleared) || 0)
          + Math.max(0, Number(c[2]) || 0)
          + Math.max(0, Number(c[3]) || 0)
          + Math.max(0, Number(c[4]) || 0)
          + Math.max(0, Number(c[5]) || 0);
      }
    } catch {}

    return {
      'jade-rabbit': focusSessions,
      'golden-cicada': streak,
      'cloud-crane': steps,
      'white-tiger': habitWorkoutDays.size,
      'spirit-fox': encounters,
      'jade-dragon': perfectDays
    };
  }

  function syncSpiritCompanions() {
    const vals = readCompanionStats();
    let unlockedCount = 0;
    const unlockedMap = {};
    for (const c of SPIRIT_COMPANIONS) {
      const ok = (vals[c.id] || 0) >= c.goal;
      unlockedMap[c.id] = ok;
      if (ok) unlockedCount++;
    }

    // Auto-summon Jade Rabbit once naturally unlocked if nothing chosen yet
    if (unlockedMap['jade-rabbit'] && !compUi.active) {
      compUi.active = 'jade-rabbit';
      saveCompUi();
    }

    const shownId = (compUi.active && unlockedMap[compUi.active])
      ? compUi.active
      : '';   // a companion he has not earned never comes to Home (Hayden, 2026-12-31)
    const shownComp = SPIRIT_COMPANIONS.find(c => c.id === shownId && c.art);

    const stageEl = byId('v2Companion');
    const stageImg = byId('v2CompanionImg');
    const skin = currentJadeSkin();
    if (stageEl && stageImg) {
      if (shownComp && shownComp.id === 'jade-rabbit') {
        if (stageImg.getAttribute('src') !== skin.full) stageImg.setAttribute('src', skin.full);
        stageImg.alt = shownComp.name;
        stageEl.dataset.companion = 'jade-rabbit';
        stageEl.dataset.skin = compUi.jadeSkin || 'classic';
        stageEl.hidden = false;
        if (typeof startRabbitAnimator === 'function') startRabbitAnimator();
      } else {
        stageEl.hidden = true;
        if (typeof stopRabbitAnimator === 'function') stopRabbitAnimator();
      }
    }

    // Jade Dragon Home Stage visibility (independent companion slot floating in the upper-right sky!)
    const dragonUnlocked = unlockedMap['jade-dragon'];
    const dragonShown = dragonUnlocked && !!compUi.dragonOn;
    const dSkin = currentDragonSkin();
    const dragonStageEl = byId('v2DragonCompanion');
    const dragonStageImg = byId('v2DragonImg');
    if (dragonStageEl && dragonStageImg) {
      if (dragonShown) {
        if (dragonStageImg.getAttribute('src') !== dSkin.full) dragonStageImg.setAttribute('src', dSkin.full);
        dragonStageEl.dataset.skin = compUi.dragonSkin || 'classic';
        dragonStageEl.hidden = false;
        if (typeof startDragonAnimator === 'function') startDragonAnimator();
      } else {
        dragonStageEl.hidden = true;
        if (typeof stopDragonAnimator === 'function') stopDragonAnimator();
      }
    }

    const jadeCardArt = byId('v2JadeCardImg');
    if (jadeCardArt && jadeCardArt.getAttribute('src') !== skin.full) {
      jadeCardArt.setAttribute('src', skin.full);
    }
    document.querySelectorAll('#v2CompJadeCard .v2-comp-skinBtn').forEach(btn => {
      const on = btn.dataset.skin === (compUi.jadeSkin || 'classic');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    const dragonCardArt = byId('v2DragonCardImg');
    if (dragonCardArt && dragonCardArt.getAttribute('src') !== dSkin.full) {
      dragonCardArt.setAttribute('src', dSkin.full);
    }
    document.querySelectorAll('#v2CompDragonCard .v2-comp-skinBtn').forEach(btn => {
      const on = btn.dataset.skin === (compUi.dragonSkin || 'classic');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    const countEl = byId('v2CompCount');
    if (countEl) countEl.textContent = `${unlockedCount} / ${SPIRIT_COMPANIONS.length}`;

    // Featured Jade Rabbit card
    const jadeVal = vals['jade-rabbit'] || 0;
    const jadeUnlocked = unlockedMap['jade-rabbit'];
    const jadePct = Math.min(100, Math.round((jadeVal / 10) * 100));
    const jadeShown = shownId === 'jade-rabbit';
    if (byId('v2JadeBar')) byId('v2JadeBar').style.width = `${jadePct}%`;
    if (byId('v2JadeProg')) byId('v2JadeProg').textContent = `${Math.min(jadeVal, 10)} / 10 Focus sessions`;
    const jadeTag = byId('v2JadeTag');
    if (jadeTag) {
      jadeTag.textContent = jadeUnlocked ? 'Unlocked' : `${Math.min(jadeVal, 10)} / 10`;
      jadeTag.classList.toggle('unlocked', jadeUnlocked);
    }
    const jadeBtn = byId('v2JadeToggleBtn');
    if (jadeBtn) {
      if (jadeUnlocked) {
        jadeBtn.textContent = jadeShown ? 'With Wukong' : 'Summon';
      } else {
        jadeBtn.textContent = 'Locked';
      }
      jadeBtn.disabled = !jadeUnlocked;
      document.querySelector('#v2CompJadeCard .v2-comp-skins').hidden = !jadeUnlocked;   // looks are for a companion he has
      jadeBtn.classList.toggle('active', jadeShown);
    }

    // Featured Jade Dragon card
    const dragonVal = vals['jade-dragon'] || 0;
    const dragonPct = Math.min(100, Math.round((dragonVal / 30) * 100));
    if (byId('v2DragonBar')) byId('v2DragonBar').style.width = `${dragonPct}%`;
    if (byId('v2DragonProg')) byId('v2DragonProg').textContent = `${Math.min(dragonVal, 30)} / 30 perfect days`;
    const dragonTag = byId('v2DragonTag');
    if (dragonTag) {
      dragonTag.textContent = dragonUnlocked ? 'Unlocked' : `${Math.min(dragonVal, 30)} / 30`;
      dragonTag.classList.toggle('unlocked', dragonUnlocked);
    }
    const dragonBtn = byId('v2DragonToggleBtn');
    if (dragonBtn) {
      if (dragonUnlocked) {
        dragonBtn.textContent = dragonShown ? 'With Wukong' : 'Summon';
      } else {
        dragonBtn.textContent = 'Locked';
      }
      dragonBtn.disabled = !dragonUnlocked;
      document.querySelector('#v2CompDragonCard .v2-comp-skins').hidden = !dragonUnlocked;
      dragonBtn.classList.toggle('active', dragonShown);
    }

    // Remaining 4 companion slots (ready for Hayden's future drawings!)
    const moreList = byId('v2CompMoreList');
    if (moreList) {
      const fmtNum = n => Number(n || 0).toLocaleString();
      moreList.innerHTML = SPIRIT_COMPANIONS.filter(c => c.id !== 'jade-rabbit' && c.id !== 'jade-dragon').map(c => {
        const cur = vals[c.id] || 0;
        const pct = Math.min(100, Math.round((cur / c.goal) * 100));
        const ok = cur >= c.goal;
        return `<div class="v2-comp-row">
          <div class="v2-comp-glyph" aria-hidden="true">${c.glyph}</div>
          <div class="v2-comp-rowInfo">
            <div class="v2-comp-rowTop"><b>${c.name}</b><span>${ok ? 'Ready soon' : 'Coming soon'}</span></div>
            <div class="v2-comp-rowSub"><span>${c.req}</span><span>${fmtNum(Math.min(cur, c.goal))} / ${fmtNum(c.goal)}</span></div>
            <div class="v2-comp-bar"><i style="width:${pct}%"></i></div>
          </div>
        </div>`;
      }).join('');
    }
  }

  // ---------- 8e. Animated Jade Rabbit Rig & Exact Scene-Lighting Integration ----------
  const rabCanvas = byId('v2CompanionCanvas');
  const rabCtx = rabCanvas ? rabCanvas.getContext('2d') : null;
  const rabOff = document.createElement('canvas');
  rabOff.width = 320;
  rabOff.height = 548;
  const rabOffCtx = rabOff.getContext('2d');

  const rabRigCache = {};
  let rabRaf = 0;
  let rabLastT = 0;
  let rabNextBlink = 0;
  let rabBlinkStart = -1;
  let rabBlinkDur = 175;
  let rabDoubleBlink = false;
  let rabNextTwitch = 0;
  let rabTwitchStart = -1;
  let rabTwitchSide = 0;
  let rabNextHop = 0;
  let rabHopStart = -1;
  let rabJoyUntil = 0;
  let rabSparkles = [];

  function playJadeChime() {
    try {
      if (localStorage.getItem('wv.home.breeze.muted') === '1' || localStorage.getItem('wukongHomeSounds') === 'off') return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
      const ctx = (window.__wvUiAudioCtx && window.__wvUiAudioCtx.state !== 'closed')
        ? window.__wvUiAudioCtx
        : (window.__wvUiAudioCtx = new AC());
      const strike = () => {
        try {
          const t0 = ctx.currentTime + 0.01;
          const out = ctx.createGain();
          out.__wvChannel = 'bg';
          out.gain.value = 0.22;
          out.connect(ctx.destination);
          // Soft warm jade chime (pentatonic G5 + D6 harmonic pair)
          for (const [freq, delay, amp, dur] of [[784, 0, 0.45, 0.95], [1174.66, 0.055, 0.30, 1.05], [1567.98, 0.10, 0.14, 0.75]]) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t0 + delay);
            g.gain.setValueAtTime(0.0001, t0 + delay);
            g.gain.linearRampToValueAtTime(amp, t0 + delay + 0.016);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur);
            osc.connect(g).connect(out);
            osc.start(t0 + delay);
            osc.stop(t0 + delay + dur + 0.05);
          }
        } catch {}
      };
      if (ctx.state === 'running') strike();
      else ctx.resume().then(strike).catch(() => {});
    } catch {}
  }

  function petJadeRabbit(e) {
    if (e) e.stopPropagation();
    const now = performance.now();
    rabHopStart = now;
    rabTwitchStart = now;
    rabTwitchSide = 2;
    rabJoyUntil = now + 2600;
    const rig = loadRabbitRig();
    const ox = rig?.cfg?.ox ?? 21;
    const baseX = ox + 152, baseY = 315;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7 + (Math.random() - 0.5) * 0.25;
      rabSparkles.push({
        t0: now + i * 35,
        dur: 820 + Math.random() * 340,
        x0: baseX + (Math.random() - 0.5) * 44,
        y0: baseY + (Math.random() - 0.5) * 32,
        vx: Math.cos(a) * (32 + Math.random() * 28),
        vy: -54 - Math.random() * 44,
        size: 4 + Math.random() * 3.5,
        gold: i % 2 === 0
      });
    }
    playJadeChime();
    try { window.webkit?.messageHandlers?.vowTaps?.postMessage({ cue: 'stamp', strength: 0.28 }); } catch {}
    startRabbitAnimator();
  }

  const companionHitEl = byId('v2Companion');
  if (companionHitEl) {
    companionHitEl.addEventListener('click', petJadeRabbit);
    companionHitEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        petJadeRabbit(e);
      }
    });
  }

  function getRabbitRig(skinKey) {
    const key = JADE_SKINS[skinKey] ? skinKey : 'classic';
    if (!rabRigCache[key]) {
      const cfg = JADE_SKINS[key];
      const rig = { body: new Image(), earL: new Image(), earR: new Image(), loaded: 0, cfg };
      const onLoad = () => {
        rig.loaded++;
        if (rig.loaded >= 3 && (compUi.jadeSkin || 'classic') === key) {
          const el = byId('v2Companion');
          if (el) el.classList.remove('fallback');
          renderRabbitFrame(performance.now());
        }
      };
      rig.body.onload = onLoad;
      rig.earL.onload = onLoad;
      rig.earR.onload = onLoad;
      rig.body.src = cfg.body;
      rig.earL.src = cfg.earL;
      rig.earR.src = cfg.earR;
      rabRigCache[key] = rig;
    }
    return rabRigCache[key];
  }

  function loadRabbitRig() {
    return getRabbitRig(compUi.jadeSkin || 'classic');
  }

  function rabbitLightingPalette() {
    const light = document.body.dataset.light || 'day';
    const wet = document.body.hasAttribute('data-wet');
    // Gentle scene tint calibrated to match Wukong's crisp storybook brightness (never muddy/over-darkened)
    let mult = '#fcfaf4';
    let bounce = 'rgba(66, 94, 58, 0.14)';
    let shadow = 'rgba(18, 28, 18, 0.34)';
    let jadeGlow = 0.08;
    let sleeping = false;

    if (light === 'sunrise') {
      mult = '#fae8d4';
      bounce = 'rgba(92, 74, 52, 0.16)';
      shadow = 'rgba(34, 22, 14, 0.34)';
      jadeGlow = 0.14;
    } else if (light === 'morning') {
      mult = '#fcfaf4';
      bounce = 'rgba(68, 96, 62, 0.14)';
      shadow = 'rgba(18, 28, 18, 0.32)';
      jadeGlow = 0.10;
    } else if (light === 'dusk') {
      mult = '#efd4bc';
      bounce = 'rgba(84, 54, 40, 0.20)';
      shadow = 'rgba(30, 16, 14, 0.38)';
      jadeGlow = 0.22;
    } else if (light === 'night') {
      mult = '#92aec9';
      bounce = 'rgba(20, 36, 52, 0.28)';
      shadow = 'rgba(6, 12, 22, 0.50)';
      jadeGlow = 0.38;
      sleeping = true;
    }
    return { mult, bounce, shadow, jadeGlow, wet, sleeping };
  }

  function renderRabbitFrame(now) {
    const rig = loadRabbitRig();
    if (!rabCtx || !rabOffCtx || !rig || rig.loaded < 3) return;
    const CW = 320, CH = 548;
    const OX = rig.cfg.ox, OY = 30;
    const staticMode = animationsOff();
    const pal = rabbitLightingPalette();
    const asleep = pal.sleeping && now > rabJoyUntil;

    // Schedule organic timers
    if (!rabNextBlink) rabNextBlink = now + 2200 + Math.random() * 2400;
    if (!rabNextTwitch) rabNextTwitch = now + 2600 + Math.random() * 3400;
    if (!rabNextHop) rabNextHop = now + 9000 + Math.random() * 7000;

    // 1. Breathing (slower & gentler when dozing at night)
    const breathPhase = staticMode ? 0 : Math.sin(now * (asleep ? 0.00145 : 0.00215));
    let scaleY = 1 + breathPhase * (asleep ? 0.022 : 0.016);
    let scaleX = 1 - breathPhase * (asleep ? 0.010 : 0.007);
    let hopY = 0;

    // 2. Cute little bunny hop (daytime idle or vow celebration)
    if (!staticMode) {
      if (!asleep && rabHopStart < 0 && now >= rabNextHop) {
        rabHopStart = now;
        rabNextHop = now + 13000 + Math.random() * 9000;
      }
      if (rabHopStart >= 0) {
        const dt = (now - rabHopStart) / 680;
        if (dt >= 1) {
          rabHopStart = -1;
        } else if (dt < 0.18) {
          // anticipation squash
          const p = Math.sin((dt / 0.18) * Math.PI);
          scaleY *= 1 - p * 0.075;
          scaleX *= 1 + p * 0.055;
        } else if (dt < 0.78) {
          // airy arc
          const p = (dt - 0.18) / 0.60;
          const arc = Math.sin(p * Math.PI);
          hopY = -arc * 22;
          scaleY *= 1 + arc * 0.045;
          scaleX *= 1 - arc * 0.03;
        } else {
          // soft mossy landing squash
          const p = Math.sin(((dt - 0.78) / 0.22) * Math.PI);
          scaleY *= 1 - p * 0.06;
          scaleX *= 1 + p * 0.045;
        }
      }
    }

    // 3. Ear angles (gentle sway + adorable springy twitch + sleepy droop at night)
    let earLDeg = asleep ? -7.5 : Math.sin(now * 0.0011) * 1.4;
    let earRDeg = asleep ? -3.5 : Math.cos(now * 0.00095) * 1.3;
    if (!staticMode) {
      if (rabTwitchStart < 0 && now >= rabNextTwitch) {
        rabTwitchStart = now;
        rabTwitchSide = Math.random() < 0.62 ? 0 : (Math.random() < 0.5 ? 1 : 2);
        rabNextTwitch = now + (asleep ? 7500 : 3800) + Math.random() * 4200;
      }
      if (rabTwitchStart >= 0) {
        const dt = (now - rabTwitchStart) / 480;
        if (dt >= 1) {
          rabTwitchStart = -1;
        } else {
          const flick = Math.sin(dt * Math.PI * 2.5) * (1 - dt) * 10.5;
          if (rabTwitchSide === 0 || rabTwitchSide === 2) earLDeg -= flick;
          if (rabTwitchSide === 1 || rabTwitchSide === 2) earRDeg += flick * 0.85;
        }
      }
      if (hopY < -1) {
        earLDeg -= Math.abs(hopY) * 0.28;
        earRDeg -= Math.abs(hopY) * 0.20;
      }
    }

    // 4. Blink state (natural blink during day, peacefully closed eyes at night)
    let blinkAmt = asleep ? 1 : 0;
    if (!staticMode && !asleep) {
      if (rabBlinkStart < 0 && now >= rabNextBlink) {
        rabBlinkStart = now;
        rabDoubleBlink = Math.random() < 0.24;
        rabBlinkDur = 175;
        rabNextBlink = now + (rabDoubleBlink ? 270 : 3100 + Math.random() * 3200);
      }
      if (rabBlinkStart >= 0) {
        const dt = (now - rabBlinkStart) / rabBlinkDur;
        if (dt >= 1) {
          rabBlinkStart = -1;
        } else {
          blinkAmt = Math.sin(dt * Math.PI);
        }
      }
    }

    // ---- Draw rabbit into offscreen canvas so ambient scene multiply affects the whole silhouette cleanly ----
    rabOffCtx.clearRect(0, 0, CW, CH);
    rabOffCtx.save();
    // Anchor squash/stretch, forward rock-slope tilt (+7.5deg), & hop at the paws resting on the mossy boulder
    const pivotX = OX + 145, pivotY = OY + 486;
    const forwardTilt = 9.5 * Math.PI / 180;
    rabOffCtx.translate(pivotX, pivotY + hopY);
    rabOffCtx.rotate(forwardTilt);
    rabOffCtx.scale(scaleX, scaleY);
    rabOffCtx.translate(-pivotX, -pivotY);

    // Left ear
    const [eLX, eLY] = rig.cfg.earLPivot;
    rabOffCtx.save();
    rabOffCtx.translate(OX + eLX, OY + eLY);
    rabOffCtx.rotate(earLDeg * Math.PI / 180);
    rabOffCtx.translate(-(OX + eLX), -(OY + eLY));
    rabOffCtx.drawImage(rig.earL, OX, OY);
    rabOffCtx.restore();

    // Right ear
    const [eRX, eRY] = rig.cfg.earRPivot;
    rabOffCtx.save();
    rabOffCtx.translate(OX + eRX, OY + eRY);
    rabOffCtx.rotate(earRDeg * Math.PI / 180);
    rabOffCtx.translate(-(OX + eRX), -(OY + eRY));
    rabOffCtx.drawImage(rig.earR, OX, OY);
    rabOffCtx.restore();

    // Body on top (includes straw hat & carrot on Skin 2!)
    rabOffCtx.drawImage(rig.body, OX, OY);

    // Seamless warm cream eyelid + curved hand-drawn sleeping lash when blinking / sleeping
    if (blinkAmt > 0.32) {
      const a = Math.min(1, (blinkAmt - 0.32) / 0.42);
      rabOffCtx.save();
      rabOffCtx.globalAlpha = a;
      rabOffCtx.fillStyle = '#f5eee4';
      rabOffCtx.beginPath();
      rabOffCtx.ellipse(OX + 130, OY + 163, 21.5, 16, -0.08, 0, Math.PI * 2);
      rabOffCtx.fill();
      rabOffCtx.strokeStyle = '#2d231b';
      rabOffCtx.lineWidth = 3.3;
      rabOffCtx.lineCap = 'round';
      rabOffCtx.beginPath();
      rabOffCtx.moveTo(OX + 113, OY + 164);
      rabOffCtx.quadraticCurveTo(OX + 130, OY + 173, OX + 147, OY + 162);
      rabOffCtx.stroke();
      rabOffCtx.restore();
    }

    // ---- Blend Jade Rabbit DIRECTLY into the mountain lighting (multiply + moss ground bounce) ----
    rabOffCtx.save();
    rabOffCtx.globalCompositeOperation = 'source-atop';

    // Exact scene ambient light multiply (so white fur melts into sunset/moonlight like Wukong!)
    rabOffCtx.globalCompositeOperation = 'source-atop';
    rabOffCtx.fillStyle = pal.mult;
    // Apply via multiply on pixels already present by using multiply over the alpha mask:
    // Use a lightweight 2-pass: multiply tint clipped to rabbit's silhouette
    rabOffCtx.restore();

    // True alpha-preserving multiply tint using destination-in on a scratch? Even cleaner:
    // Save alpha by drawing multiply into a second composite step directly via rabCtx!
    rabOffCtx.restore();

    // Composite onto visible #v2CompanionCanvas
    rabCtx.clearRect(0, 0, CW, CH);

    // 1. Soft grounded contact shadow tilted to match the mossy rock slope
    const shScale = Math.max(0.68, 1 + hopY * 0.012);
    rabCtx.save();
    const shGrad = rabCtx.createRadialGradient(pivotX + 4, pivotY + 6, 8, pivotX + 4, pivotY + 6, 102 * shScale);
    shGrad.addColorStop(0, pal.shadow);
    shGrad.addColorStop(0.55, pal.shadow.replace(/[\d.]+\)$/, '0.16)'));
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    rabCtx.fillStyle = shGrad;
    rabCtx.beginPath();
    rabCtx.ellipse(pivotX + 4, pivotY + 6, 102 * shScale, 21 * shScale, 9.5 * Math.PI / 180, 0, Math.PI * 2);
    rabCtx.fill();
    rabCtx.restore();

    // 2. Apply scene ambient lighting multiply inside rabOff (preserve alpha via globalCompositeOperation = 'multiply' + 'destination-in')
    // Wait: we can do the exact multiply cleanly on rabOff right now without another canvas!
    // Actually draw rabOff onto rabCtx with ambient multiply using a reusable 320x548 tint buffer
    if (!renderRabbitFrame.tintBuf) {
      const tb = document.createElement('canvas');
      tb.width = CW; tb.height = CH;
      renderRabbitFrame.tintBuf = tb;
      renderRabbitFrame.tintCtx = tb.getContext('2d');
    }
    const tCtx = renderRabbitFrame.tintCtx;
    tCtx.clearRect(0, 0, CW, CH);
    tCtx.globalCompositeOperation = 'source-over';
    tCtx.drawImage(rabOff, 0, 0);

    // Multiply exact sky/mountain ambient color onto rabbit
    tCtx.globalCompositeOperation = 'multiply';
    tCtx.fillStyle = pal.mult;
    tCtx.fillRect(0, 0, CW, CH);

    // If raining/overcast, add subtle misty overcast wash
    if (pal.wet) {
      tCtx.fillStyle = '#e2eaee';
      tCtx.fillRect(0, 0, CW, CH);
    }

    // Soft mossy root bounce light rising across lower paws so the rabbit sits IN the moss
    tCtx.globalCompositeOperation = 'source-atop';
    const mossGrad = tCtx.createLinearGradient(0, OY + 350, 0, OY + 506);
    mossGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mossGrad.addColorStop(1, pal.bounce);
    tCtx.fillStyle = mossGrad;
    tCtx.fillRect(0, OY + 350, CW, 170);

    // Restore exact original alpha mask (critical after multiply fillRect!)
    tCtx.globalCompositeOperation = 'destination-in';
    tCtx.drawImage(rabOff, 0, 0);

    // Subtle moonlit jade pendant shimmer (softly glows at dusk/night or when celebrating a vow!)
    const joyBoost = now < rabJoyUntil ? 0.55 : 0;
    const glint = pal.jadeGlow + joyBoost + (staticMode ? 0 : Math.sin(now * 0.0026) * 0.06);
    if (glint > 0.06) {
      tCtx.globalCompositeOperation = 'lighter';
      const gx = OX + 159, gy = OY + 292 + hopY;
      const jg = tCtx.createRadialGradient(gx, gy, 2, gx, gy, 28 + joyBoost * 24);
      jg.addColorStop(0, `rgba(148, 240, 196, ${Math.min(0.65, glint).toFixed(3)})`);
      jg.addColorStop(1, 'rgba(148, 240, 196, 0)');
      tCtx.fillStyle = jg;
      tCtx.beginPath();
      tCtx.arc(gx, gy, 28 + joyBoost * 24, 0, Math.PI * 2);
      tCtx.fill();
    }

    // Draw final scene-blended animated rabbit onto visible stage canvas
    rabCtx.drawImage(renderRabbitFrame.tintBuf, 0, 0);

    // Floating jade & gold sparkles when Hayden taps/pets the Jade Rabbit
    if (rabSparkles.length) {
      rabSparkles = rabSparkles.filter(sp => now - sp.t0 < sp.dur);
      rabCtx.save();
      for (const sp of rabSparkles) {
        const dt = (now - sp.t0) / sp.dur;
        if (dt < 0) continue;
        const ease = 1 - Math.pow(1 - dt, 2);
        const sx = sp.x0 + sp.vx * ease;
        const sy = sp.y0 + sp.vy * ease;
        const a = Math.sin(dt * Math.PI) * 0.92;
        const r = sp.size * (0.7 + 0.5 * Math.sin(dt * Math.PI));
        rabCtx.globalAlpha = a;
        rabCtx.fillStyle = sp.gold ? '#fff2b0' : '#a8f7cf';
        rabCtx.beginPath();
        // Delicate 4-point star sparkle
        rabCtx.moveTo(sx, sy - r * 1.5);
        rabCtx.quadraticCurveTo(sx, sy, sx + r * 1.5, sy);
        rabCtx.quadraticCurveTo(sx, sy, sx, sy + r * 1.5);
        rabCtx.quadraticCurveTo(sx, sy, sx - r * 1.5, sy);
        rabCtx.quadraticCurveTo(sx, sy, sx, sy - r * 1.5);
        rabCtx.fill();
      }
      rabCtx.restore();
    }
  }

  function tickRabbit(now) {
    rabRaf = 0;
    const stageEl = byId('v2Companion');
    if (!stageEl || stageEl.hidden || document.hidden || document.body.classList.contains('playing') || activeOverlay) return;
    if (now - rabLastT >= 28) { // ~35fps storybook frame cadence (silky & battery-friendly!)
      rabLastT = now;
      renderRabbitFrame(now);
    }
    if (!animationsOff()) {
      rabRaf = requestAnimationFrame(tickRabbit);
    }
  }

  function startRabbitAnimator() {
    const rig = loadRabbitRig();
    const stageEl = byId('v2Companion');
    if (!stageEl || stageEl.hidden) return;
    if (rig && rig.loaded >= 3) renderRabbitFrame(performance.now());
    if (!rabRaf && !animationsOff() && !document.hidden) {
      rabRaf = requestAnimationFrame(tickRabbit);
    }
  }

  function stopRabbitAnimator() {
    if (rabRaf) { cancelAnimationFrame(rabRaf); rabRaf = 0; }
  }

  // ---------- 8e2. Animated Jade Dragon Rig (Classic Pearl Glow + Flaming Animated Fire Breath!) ----------
  const drgCanvas = byId('v2DragonCanvas');
  const drgCtx = drgCanvas ? drgCanvas.getContext('2d') : null;
  const drgTint = document.createElement('canvas');
  drgTint.width = 420;
  drgTint.height = 360;
  const drgTintCtx = drgTint.getContext('2d');

  const drgRigCache = {};
  let drgRaf = 0;
  let drgLastT = 0;
  let drgJoyUntil = 0;
  let drgBreathStart = -1;
  let drgBreathDur = 2900;
  let drgNextBreath = 0;
  let drgNextBlink = 0;
  let drgBlinkStart = -1;
  let drgBlinkDur = 185;
  let drgDoubleBlink = false;
  let drgEmbers = [];
  let drgSparkles = [];

  function getDragonRig(skinKey) {
    const key = DRAGON_SKINS[skinKey] ? skinKey : 'classic';
    if (!drgRigCache[key]) {
      const cfg = DRAGON_SKINS[key];
      const hasSplitIdle = cfg.idle && cfg.idle !== cfg.body;
      const need = 1 + (hasSplitIdle ? 1 : 0) + (cfg.flame ? 1 : 0);
      const rig = {
        cfg,
        idle: hasSplitIdle ? new Image() : null,
        body: new Image(),
        flame: cfg.flame ? new Image() : null,
        loaded: 0,
        need
      };
      const onLoad = () => {
        rig.loaded++;
        if (rig.loaded >= rig.need && (compUi.dragonSkin || 'classic') === key) {
          const el = byId('v2DragonCompanion');
          if (el) el.classList.remove('fallback');
          renderDragonFrame(performance.now());
        }
      };
      rig.body.onload = onLoad;
      rig.body.src = cfg.body;
      if (rig.idle) {
        rig.idle.onload = onLoad;
        rig.idle.src = cfg.idle;
      } else {
        rig.idle = rig.body;
      }
      if (rig.flame) {
        rig.flame.onload = onLoad;
        rig.flame.src = cfg.flame;
      }
      drgRigCache[key] = rig;
    }
    return drgRigCache[key];
  }

  function playDragonFlameWhoosh() {
    try {
      if (localStorage.getItem('wv.home.breeze.muted') === '1' || localStorage.getItem('wukongHomeSounds') === 'off') return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
      const ctx = (window.__wvUiAudioCtx && window.__wvUiAudioCtx.state !== 'closed')
        ? window.__wvUiAudioCtx
        : (window.__wvUiAudioCtx = new AC());
      const fire = () => {
        try {
          const now = ctx.currentTime + 0.01;
          const dur = 1.45;
          const len = Math.floor(ctx.sampleRate * dur);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const ch = buf.getChannelData(0);
          let pink = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            pink = (pink + 0.055 * w) / 1.055;
            ch[i] = pink * 2.5 + w * 0.25;
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 1.1;
          bp.frequency.setValueAtTime(220, now);
          bp.frequency.exponentialRampToValueAtTime(760, now + 0.34);
          bp.frequency.exponentialRampToValueAtTime(280, now + dur);
          const gain = ctx.createGain();
          gain.__wvChannel = 'bg';
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          src.connect(bp).connect(gain).connect(ctx.destination);
          src.start(now);
          src.stop(now + dur + 0.05);
        } catch {}
      };
      if (ctx.state === 'running') fire();
      else ctx.resume().then(fire).catch(() => {});
    } catch {}
  }

  function spawnDragonEmbers(now, mouthX, mouthY, count) {
    for (let i = 0; i < count; i++) {
      const angle = (122 + Math.random() * 34) * Math.PI / 180;
      const spd = 72 + Math.random() * 98;
      drgEmbers.push({
        t0: now + Math.random() * 140,
        dur: 680 + Math.random() * 620,
        x0: mouthX + (Math.random() - 0.5) * 14,
        y0: mouthY + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lift: -26 - Math.random() * 30,
        size: 1.8 + Math.random() * 2.8,
        hot: Math.random() < 0.55
      });
    }
    if (drgEmbers.length > 48) drgEmbers = drgEmbers.slice(-48);
  }

  function triggerDragonReaction(e) {
    if (e) e.stopPropagation();
    const now = performance.now();
    drgJoyUntil = now + 2600;
    const isFlaming = (compUi.dragonSkin || 'classic') === 'flaming';
    if (isFlaming) {
      drgBreathStart = now;
      drgBreathDur = 2900;
      drgNextBreath = now + 6800;
      spawnDragonEmbers(now, 152, 146, 16);
      playDragonFlameWhoosh();
    } else {
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8 + (Math.random() - 0.5) * 0.2;
        drgSparkles.push({
          t0: now + i * 35,
          dur: 880 + Math.random() * 320,
          x0: 76 + (Math.random() - 0.5) * 32,
          y0: 215 + (Math.random() - 0.5) * 26,
          vx: Math.cos(a) * (28 + Math.random() * 28),
          vy: -42 - Math.random() * 38,
          size: 4 + Math.random() * 3,
          gold: i % 2 === 0
        });
      }
      playJadeChime();
    }
    try { window.webkit?.messageHandlers?.vowTaps?.postMessage({ cue: 'stamp', strength: 0.30 }); } catch {}
    startDragonAnimator();
  }

  const dragonHitEl = byId('v2DragonCompanion');
  if (dragonHitEl) {
    dragonHitEl.addEventListener('click', triggerDragonReaction);
    dragonHitEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerDragonReaction(e);
      }
    });
  }

  function renderDragonFrame(now) {
    const skinKey = compUi.dragonSkin || 'classic';
    const rig = getDragonRig(skinKey);
    if (!drgCtx || !rig || rig.loaded < rig.need) return;
    const CW = 420, CH = 360;
    const staticMode = animationsOff();
    const pal = rabbitLightingPalette();
    const isFlaming = skinKey === 'flaming';

    const joyAmt = now < drgJoyUntil ? Math.sin(Math.min(1, (drgJoyUntil - now) / 2600) * Math.PI) : 0;
    const glidePhase = staticMode ? 0 : now * 0.00058;
    const glideX = staticMode ? 0 : Math.sin(glidePhase) * 14;
    const bankDeg = staticMode ? 0 : Math.cos(glidePhase) * 1.4;
    const dragonStageEl = byId('v2DragonCompanion');
    if (dragonStageEl) {
      dragonStageEl.style.transform = staticMode ? '' : `translate3d(${glideX.toFixed(2)}px, 0, 0)`;
    }
    const hoverY = staticMode ? 0 : Math.sin(now * 0.0021) * 10 - joyAmt * 14;
    let swayDeg = staticMode ? 0 : Math.sin(now * 0.00145) * 2.1 + bankDeg - joyAmt * 3.5;
    const breathe = staticMode ? 0 : Math.sin(now * 0.0028) * 0.014;

    // Jaw-opening + billowing fire-breath cycle (tap-only: stays peacefully closed until tapped!)
    let jawOpen = 0;
    let breathIntensity = 0;
    if (isFlaming && !staticMode && drgBreathStart >= 0) {
      const p = (now - drgBreathStart) / drgBreathDur;
      if (p >= 1) {
        drgBreathStart = -1;
      } else if (p < 0.14) {
        // Mouth opens right before fire erupts + subtle inhale tilt
        const k = p / 0.14;
        jawOpen = Math.sin(k * Math.PI * 0.5);
        swayDeg += Math.sin(k * Math.PI) * 3.2;
        breathIntensity = k > 0.45 ? ((k - 0.45) / 0.55) * 0.55 : 0;
      } else if (p < 0.74) {
        jawOpen = 1;
        const k = Math.min(1, (p - 0.14) / 0.10);
        breathIntensity = (0.55 + k * 0.35) + Math.sin(now * 0.024) * 0.07 + Math.cos(now * 0.039) * 0.04;
        swayDeg -= 1.8;
      } else {
        // Flame dies down first, then jaw closes smoothly back into idle pose
        const k = (p - 0.74) / 0.26;
        breathIntensity = Math.max(0, 1 - k * 1.45);
        jawOpen = k < 0.35 ? 1 : Math.max(0, 1 - (k - 0.35) / 0.65);
      }
    }

    // Natural blinking (just like Jade Rabbit! Blinks during day, closes eyes peacefully at night unless roaring/tapped)
    const asleep = pal.sleeping && now > drgJoyUntil && jawOpen < 0.1;
    let blinkAmt = asleep ? 1 : 0;
    if (!staticMode && !asleep && jawOpen < 0.15) {
      if (!drgNextBlink) drgNextBlink = now + 2400 + Math.random() * 2600;
      if (drgBlinkStart < 0 && now >= drgNextBlink) {
        drgBlinkStart = now;
        drgDoubleBlink = Math.random() < 0.22;
        drgBlinkDur = 185;
        drgNextBlink = now + (drgDoubleBlink ? 290 : 3200 + Math.random() * 3400);
      }
      if (drgBlinkStart >= 0) {
        const dt = (now - drgBlinkStart) / drgBlinkDur;
        if (dt >= 1) {
          drgBlinkStart = -1;
        } else {
          blinkAmt = Math.sin(dt * Math.PI);
        }
      }
    }

    const scale = isFlaming ? 0.455 : 0.48;
    const drawW = rig.body.naturalWidth * scale;
    const drawH = rig.body.naturalHeight * scale;
    const dx = isFlaming ? 28 : 54;
    const dy = (CH - drawH) * 0.5 + 4;

    // Prepare dragon pose onto offscreen wiggle buffer so we can apply a slow serpentine body/tail wave!
    if (!renderDragonFrame.poseBuf) {
      const pb = document.createElement('canvas');
      pb.width = CW; pb.height = CH;
      renderDragonFrame.poseBuf = pb;
      renderDragonFrame.poseCtx = pb.getContext('2d');
    }
    const pCtx = renderDragonFrame.poseCtx;
    pCtx.clearRect(0, 0, CW, CH);
    pCtx.globalCompositeOperation = 'source-over';

    if (isFlaming && rig.idle && rig.idle !== rig.body) {
      // Crisp 100%-opaque 2D frame swap (closed-mouth idle ↔ roaring open jaw) so alpha never drops or washes out white!
      pCtx.drawImage(jawOpen >= 0.35 ? rig.body : rig.idle, dx, dy, drawW, drawH);
    } else {
      pCtx.drawImage(rig.body, dx, dy, drawW, drawH);
    }

    // Seamless jade-green eyelids + hand-drawn curved lashes when blinking / sleeping
    if (blinkAmt > 0.28) {
      const a = Math.min(1, (blinkAmt - 0.28) / 0.42);
      const exOff = rig.cfg?.eyeXOff || 0;
      const sx = x => dx + (x + exOff) * scale;
      const sy = y => dy + y * scale;
      pCtx.save();
      pCtx.globalAlpha = a;
      pCtx.fillStyle = '#82aa90';
      // Left eye cover
      pCtx.beginPath();
      pCtx.ellipse(sx(222), sy(188), 14.5 * scale, 13.5 * scale, 0.14, 0, Math.PI * 2);
      pCtx.fill();
      // Right eye cover
      pCtx.beginPath();
      pCtx.ellipse(sx(301), sy(191), 21.5 * scale, 13.5 * scale, -0.14, 0, Math.PI * 2);
      pCtx.fill();
      // Hand-drawn curved ink closed lashes
      pCtx.strokeStyle = '#261e18';
      pCtx.lineWidth = Math.max(1.5, 3.6 * scale);
      pCtx.lineCap = 'round';
      pCtx.beginPath();
      pCtx.moveTo(sx(209), sy(186));
      pCtx.quadraticCurveTo(sx(222), sy(196), sx(235), sy(190));
      pCtx.moveTo(sx(281), sy(194));
      pCtx.quadraticCurveTo(sx(302), sy(201), sx(321), sy(186));
      pCtx.stroke();
      pCtx.restore();
    }

    drgTintCtx.clearRect(0, 0, CW, CH);
    drgTintCtx.globalCompositeOperation = 'source-over';
    drgTintCtx.save();
    drgTintCtx.translate(CW * 0.5, CH * 0.5 + hoverY);
    drgTintCtx.rotate(swayDeg * Math.PI / 180);
    drgTintCtx.scale(1 - breathe * 0.5, 1 + breathe);
    drgTintCtx.translate(-CW * 0.5, -CH * 0.5);

    if (staticMode) {
      drgTintCtx.drawImage(renderDragonFrame.poseBuf, 0, 0);
    } else {
      // Slow serpentine flight wave flowing from neck → coiled body → tail (head & mouth stay crisp and locked!)
      const neckX = Math.floor(dx + (isFlaming ? 355 : 233) * scale);
      const tailX = Math.min(CW, Math.ceil(dx + (isFlaming ? 765 : 643) * scale));
      const span = Math.max(1, tailX - neckX);
      const wavePhase = now * 0.00205;
      // Draw steady head + front claw in one crisp pass
      if (neckX > 0) {
        drgTintCtx.drawImage(renderDragonFrame.poseBuf, 0, 0, neckX, CH, 0, 0, neckX, CH);
      }
      // Draw serpentine body + tail in smooth 2px vertical wave slices
      const sliceW = 2;
      for (let x = neckX; x < tailX; x += sliceW) {
        const w = Math.min(sliceW, tailX - x);
        const t = (x - neckX) / span;
        const env = Math.pow(t, 1.35);
        const wy = Math.sin(wavePhase - t * 4.8) * (9.5 * env);
        drgTintCtx.drawImage(renderDragonFrame.poseBuf, x, 0, w, CH, x, wy, w, CH);
      }
    }

    drgTintCtx.restore();

    if (!renderDragonFrame.maskBuf) {
      const mb = document.createElement('canvas');
      mb.width = CW; mb.height = CH;
      renderDragonFrame.maskBuf = mb;
      renderDragonFrame.maskCtx = mb.getContext('2d');
    }
    const mCtx = renderDragonFrame.maskCtx;
    mCtx.clearRect(0, 0, CW, CH);
    mCtx.drawImage(drgTint, 0, 0);

    drgTintCtx.globalCompositeOperation = 'multiply';
    drgTintCtx.fillStyle = pal.mult;
    drgTintCtx.fillRect(0, 0, CW, CH);
    if (pal.wet) {
      drgTintCtx.fillStyle = '#e2eaee';
      drgTintCtx.fillRect(0, 0, CW, CH);
    }
    drgTintCtx.globalCompositeOperation = 'destination-in';
    drgTintCtx.drawImage(renderDragonFrame.maskBuf, 0, 0);

    if (isFlaming && breathIntensity > 0.05) {
      drgTintCtx.globalCompositeOperation = 'source-atop';
      const mouthX = dx + 260 * scale;
      const mouthY = dy + 267 * scale + hoverY;
      const fg = drgTintCtx.createRadialGradient(mouthX, mouthY, 4, mouthX, mouthY, 130);
      fg.addColorStop(0, `rgba(255, 168, 62, ${(breathIntensity * 0.52).toFixed(3)})`);
      fg.addColorStop(0.55, `rgba(255, 118, 36, ${(breathIntensity * 0.22).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 118, 36, 0)');
      drgTintCtx.fillStyle = fg;
      drgTintCtx.fillRect(0, 0, CW, CH);
    }

    drgCtx.clearRect(0, 0, CW, CH);
    drgCtx.drawImage(drgTint, 0, 0);

    // Subtle pearlescent glow on the held dragon pearl whenever mouth is closed (tight radius, never washes out the dragon)
    const showPearlGlow = !isFlaming || jawOpen < 0.35;
    if (showPearlGlow) {
      const pearlX = dx + (isFlaming ? 226 : 104) * scale;
      const pearlY = dy + 356 * scale + hoverY;
      const tapBoost = isFlaming ? 0 : joyAmt * 0.42;
      const pGlow = pal.jadeGlow * 0.65 + 0.10 + tapBoost + (staticMode ? 0 : Math.sin(now * 0.0032) * 0.05);
      const pRad = isFlaming ? 22 : (28 + joyAmt * 18);
      drgCtx.save();
      drgCtx.globalCompositeOperation = 'lighter';
      const pg = drgCtx.createRadialGradient(pearlX, pearlY, 1, pearlX, pearlY, pRad);
      pg.addColorStop(0, `rgba(255, 250, 224, ${Math.min(0.55, pGlow).toFixed(3)})`);
      pg.addColorStop(0.5, `rgba(176, 245, 214, ${(Math.min(0.40, pGlow) * 0.5).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(176, 245, 214, 0)');
      drgCtx.fillStyle = pg;
      drgCtx.beginPath();
      drgCtx.arc(pearlX, pearlY, pRad, 0, Math.PI * 2);
      drgCtx.fill();
      drgCtx.restore();
    }

    if (isFlaming && rig.flame && breathIntensity > 0.02) {
      const mouthX = dx + 260 * scale;
      const mouthY = dy + 267 * scale;
      const flickX = staticMode ? 1 : 0.96 + Math.sin(now * 0.029) * 0.055 + Math.cos(now * 0.047) * 0.03;
      const flickY = staticMode ? 1 : 0.96 + Math.cos(now * 0.025) * 0.065;
      const tongueRot = staticMode ? 0 : Math.sin(now * 0.021) * 3.2;
      const grow = 0.14 + breathIntensity * 0.92;

      drgCtx.save();
      drgCtx.translate(CW * 0.5, CH * 0.5 + hoverY);
      drgCtx.rotate(swayDeg * Math.PI / 180);
      drgCtx.scale(1 - breathe * 0.5, 1 + breathe);
      drgCtx.translate(-CW * 0.5, -CH * 0.5);

      drgCtx.translate(mouthX, mouthY);
      drgCtx.rotate(tongueRot * Math.PI / 180);
      drgCtx.scale(grow * flickX, grow * flickY);
      drgCtx.translate(-mouthX, -mouthY);

      drgCtx.save();
      drgCtx.globalCompositeOperation = 'lighter';
      const glowX = dx + 148 * scale, glowY = dy + 420 * scale;
      const fg = drgCtx.createRadialGradient(glowX, glowY, 8, glowX, glowY, 128);
      fg.addColorStop(0, `rgba(255, 185, 68, ${(breathIntensity * 0.44).toFixed(3)})`);
      fg.addColorStop(0.55, `rgba(255, 96, 24, ${(breathIntensity * 0.24).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 80, 16, 0)');
      drgCtx.fillStyle = fg;
      drgCtx.beginPath();
      drgCtx.arc(glowX, glowY, 128, 0, Math.PI * 2);
      drgCtx.fill();
      drgCtx.restore();

      drgCtx.globalAlpha = Math.min(1, breathIntensity * 1.15);
      drgCtx.drawImage(rig.flame, dx, dy, drawW, drawH);

      drgCtx.globalCompositeOperation = 'lighter';
      drgCtx.globalAlpha = breathIntensity * (0.20 + (staticMode ? 0 : Math.sin(now * 0.036) * 0.08));
      drgCtx.drawImage(rig.flame, dx, dy, drawW, drawH);
      drgCtx.restore();

      if (!staticMode && breathIntensity > 0.35 && Math.random() < 0.42) {
        spawnDragonEmbers(now, mouthX, mouthY + hoverY, 1);
      }
    }

    if (drgEmbers.length) {
      drgEmbers = drgEmbers.filter(em => now - em.t0 < em.dur);
      drgCtx.save();
      drgCtx.globalCompositeOperation = 'lighter';
      for (const em of drgEmbers) {
        const dt = (now - em.t0) / em.dur;
        if (dt < 0) continue;
        const ex = em.x0 + em.vx * dt + Math.sin(dt * 9 + em.x0) * 6;
        const ey = em.y0 + em.vy * dt + em.lift * dt * dt;
        const a = Math.sin(dt * Math.PI) * 0.92;
        drgCtx.globalAlpha = a;
        drgCtx.fillStyle = em.hot ? '#fff0a8' : '#ff7a24';
        drgCtx.beginPath();
        drgCtx.arc(ex, ey, em.size * (1 - dt * 0.45), 0, Math.PI * 2);
        drgCtx.fill();
      }
      drgCtx.restore();
    }

    if (drgSparkles.length) {
      drgSparkles = drgSparkles.filter(sp => now - sp.t0 < sp.dur);
      drgCtx.save();
      for (const sp of drgSparkles) {
        const dt = (now - sp.t0) / sp.dur;
        if (dt < 0) continue;
        const ease = 1 - Math.pow(1 - dt, 2);
        const sx = sp.x0 + sp.vx * ease;
        const sy = sp.y0 + sp.vy * ease;
        const a = Math.sin(dt * Math.PI) * 0.94;
        const r = sp.size * (0.7 + 0.5 * Math.sin(dt * Math.PI));
        drgCtx.globalAlpha = a;
        drgCtx.fillStyle = sp.gold ? '#fff2b0' : '#a8f7cf';
        drgCtx.beginPath();
        drgCtx.moveTo(sx, sy - r * 1.5);
        drgCtx.quadraticCurveTo(sx, sy, sx + r * 1.5, sy);
        drgCtx.quadraticCurveTo(sx, sy, sx, sy + r * 1.5);
        drgCtx.quadraticCurveTo(sx, sy, sx - r * 1.5, sy);
        drgCtx.quadraticCurveTo(sx, sy, sx, sy - r * 1.5);
        drgCtx.fill();
      }
      drgCtx.restore();
    }
  }

  function tickDragon(now) {
    drgRaf = 0;
    const stageEl = byId('v2DragonCompanion');
    if (!stageEl || stageEl.hidden || document.hidden || document.body.classList.contains('playing') || activeOverlay) return;
    if (now - drgLastT >= 28) {
      drgLastT = now;
      renderDragonFrame(now);
    }
    if (!animationsOff()) {
      drgRaf = requestAnimationFrame(tickDragon);
    }
  }

  function startDragonAnimator() {
    const rig = getDragonRig(compUi.dragonSkin || 'classic');
    const stageEl = byId('v2DragonCompanion');
    if (!stageEl || stageEl.hidden) return;
    if (rig && rig.loaded >= rig.need) renderDragonFrame(performance.now());
    if (!drgRaf && !animationsOff() && !document.hidden) {
      drgRaf = requestAnimationFrame(tickDragon);
    }
  }

  function stopDragonAnimator() {
    if (drgRaf) { cancelAnimationFrame(drgRaf); drgRaf = 0; }
  }

  // Happy hop + jade sparkle (and dragon celebration flame!) whenever Hayden stamps a vow!
  window.addEventListener('vow:tap', e => {
    if (e.detail === 'stamp' || e.detail === 'relief') {
      const now = performance.now();
      rabHopStart = now;
      rabTwitchStart = now;
      rabTwitchSide = 2;
      rabJoyUntil = now + 2600;
      startRabbitAnimator();
      drgJoyUntil = now + 2600;
      startDragonAnimator();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopRabbitAnimator(); stopDragonAnimator(); }
    else { startRabbitAnimator(); startDragonAnimator(); }
  });

  window.__wvSyncSpiritCompanions = syncSpiritCompanions;
  window.__wvSetJadeSkin = skinKey => {
    compUi.jadeSkin = skinKey === 'hat' ? 'hat' : 'classic';
    saveCompUi();
    syncSpiritCompanions();
  };
  window.__wvToggleJadeCompanion = () => {
    const vals = readCompanionStats();
    const unlocked = (vals['jade-rabbit'] || 0) >= 10;
    if (!unlocked) return;
    compUi.active = compUi.active === 'jade-rabbit' ? '' : 'jade-rabbit';
    saveCompUi();
    syncSpiritCompanions();
  };
  window.__wvSetDragonSkin = skinKey => {
    compUi.dragonSkin = skinKey === 'flaming' ? 'flaming' : 'classic';
    drgBreathStart = -1;
    saveCompUi();
    syncSpiritCompanions();
  };
  window.__wvToggleDragonCompanion = () => {
    const vals = readCompanionStats();
    const unlocked = (vals['jade-dragon'] || 0) >= 30;
    if (!unlocked) return;
    compUi.dragonOn = !compUi.dragonOn;
    drgBreathStart = -1;
    saveCompUi();
    syncSpiritCompanions();
  };

  window.addEventListener('wukong:focus-completed', recordFocusSessionUi);
  window.addEventListener('vow:powerChanged', syncSpiritCompanions);

  function syncVolumeSliders() {
    for (const [key, inpId, outId] of [
      ['master', 'v2VolMaster', 'v2VolMasterOut'],
      ['music', 'v2VolMusic', 'v2VolMusicOut'],
      ['bg', 'v2VolBg', 'v2VolBgOut']
    ]) {
      const val = audioMix[key] ?? 100;
      const inp = byId(inpId), out = byId(outId);
      if (inp) {
        inp.value = String(val);
        inp.style.setProperty('--pct', val + '%');
      }
      if (out) out.textContent = val === 0 ? 'Muted' : val + '%';
    }
  }
  for (const [key, inpId] of [['master', 'v2VolMaster'], ['music', 'v2VolMusic'], ['bg', 'v2VolBg']]) {
    const inp = byId(inpId);
    if (!inp) continue;
    inp.addEventListener('input', e => {
      audioMix[key] = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
      saveAudioMix();
      applyAudioMix();
      syncVolumeSliders();
    });
  }
  syncVolumeSliders();

  byId('v2TestClimbBtn').onclick = () => {
    selectTab('home');
    setTimeout(() => triggerClimbEffect(3, true), 180);
  };
  byId('v2SetHomeSounds').onchange = e => { window.HomeSounds?.set?.(e.target.checked); };
  byId('v2SetMusic').onchange = e => { window.GameMusic?.set?.(e.target.checked); };
  byId('v2SetSteps').onchange = e => { window.Footsteps?.set?.(e.target.checked); };
  byId('v2SetFightSounds').onchange = e => { window.FightSounds?.set?.(e.target.checked); };
  byId('v2SetCarryStaff').onchange = e => { window.StaffMoves?.setCarry?.(e.target.checked); };
  byId('v2SetFps').onchange = e => { if (typeof speedMeter !== 'undefined') speedMeter.set(e.target.checked); };
  byId('v2SetFree').onchange = e => { if (typeof setFree === 'function') setFree(e.target.checked); };
  byId('v2CodexBtn').onclick = () => { openBossCodex(); syncHomeVisibility(); };
  byId('v2ExportBtn').onclick = () => { if (typeof backup === 'function') backup(); };
  byId('v2ImportBtn').onclick = () => byId('v2RestoreFile').click();
  byId('v2RestoreFile').onchange = e => { if (typeof restore === 'function') restore(e.target); };

  // ---------- 8f. Profile Abilities Reference & Map 1 Bosses / Mini-Bosses Codex ----------
  const BOSS_SEEN_KEY = 'wv.ui.bosses.seen.v1';
  let bossesSeen = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(BOSS_SEEN_KEY) || '[]');
    if (Array.isArray(raw)) bossesSeen = new Set(raw.filter(x => typeof x === 'string'));
  } catch {}

  function saveBossesSeen() {
    try { localStorage.setItem(BOSS_SEEN_KEY, JSON.stringify([...bossesSeen])); } catch {}
  }

  function hasCollectedId(id) {
    if (typeof db === 'undefined' || !db) return false;
    if (Array.isArray(db.checkpoint?.collected) && db.checkpoint.collected.includes(id)) return true;
    if (Array.isArray(db.alternateStory?.collected) && db.alternateStory.collected.includes(id)) return true;
    if (typeof run !== 'undefined' && Array.isArray(run?.collected) && run.collected.includes(id)) return true;
    return false;
  }

  function storyWaveReached() {
    if (typeof db === 'undefined' || !db) return 0;
    if ((db.wins || 0) > 0) return 99;
    let w = 0;
    for (const cp of [db.checkpoint, db.alternateStory]) {
      if (cp && !cp.fighter && Number.isInteger(cp.wave)) w = Math.max(w, cp.wave);
    }
    return w;
  }

  const MAP1_BOSSES = [
    {
      id: 'havoc-ridge',
      tier: 'boss',
      name: 'Demon King of Havoc (Red Ridge)',
      area: 'Red Ridge Stronghold · Foothills',
      note: 'Your first clash with the Demon King. Heavy blade swings and brute force.',
      seen: () => !!(db?.fighter?.cleared?.[3] || db?.fighter?.built || (db?.wins || 0) > 0),
      beaten: () => !!(db?.fighter?.cleared?.[3] || db?.fighter?.built || (db?.wins || 0) > 0),
      phases: [
        { title: 'Phase 1 · Blade & Brute Force', text: 'Uses Backhand, Cleave, Slam, Guillotine, and Wind Rush across the ridge.' },
        { title: 'Phase 2 · Below 50% HP', text: 'Shorter rests, faster warnings, chained combos, Tempest whirlwind, and ranged Gale Slash waves.' }
      ]
    },
    {
      id: 'havoc-north',
      tier: 'boss',
      name: 'Demon King of Havoc (Northern Peak)',
      area: 'Snow Camp Throne Ring · Quest 10',
      note: 'The true fight at the top of the mountain. Watch for his shadow behind you.',
      seen: () => hasCollectedId(190) || storyWaveReached() >= 10,
      beaten: () => hasCollectedId(190) || storyWaveReached() >= 10,
      phases: [
        { title: 'Phase 1 · Black Wind', text: 'Opens with Black Wind behind you, Blade Throw boomerang (he takes extra damage while bare-handed), Cleave, Slam, and Guillotine.' },
        { title: 'Phase 2 · Below 50% HP', text: 'Chains attacks straight into each other, unleashes Three Gales crescent fans, and spins into Tempest bursts.' }
      ]
    },
    {
      id: 'frost-wolf',
      tier: 'boss',
      name: 'Frost Wolf King',
      area: 'Frozen Lake Ice Cave · Bonus Boss',
      note: 'Freed from Havoc\u2019s chain. Bait a leap into an ice pillar to daze him.',
      seen: () => hasCollectedId(191) || !!db?.wolf?.won,
      beaten: () => hasCollectedId(191) || !!db?.wolf?.won,
      phases: [
        { title: 'Phase 1 · The Hunter', text: 'Combines Bite, Tail Sweep, Leap, Frost Breath cone (safe behind him), and Antler Quake ice lines.' },
        { title: 'Phase 2 · Below 67% HP (The Pack)', text: 'Casts Moon Howl frost ring, calls two pack wolves to the lake, and chains double leaps.' },
        { title: 'Phase 3 · Below 33% HP (Darkness)', text: 'The cave goes dark. Uses Black Hunt with three pairs of eyes; watch for the real pair that flashes before he strikes, plus triple leaps.' }
      ]
    },
    {
      id: 'sea-serpent',
      tier: 'boss',
      name: 'Treasury Sea Serpent',
      area: 'Dragon Palace Treasury · Quest 13',
      note: 'Pinned beneath the iron pillar for ages. Dodge her lunges to catch her dizzy.',
      seen: () => (db?.palace?.step || 0) >= 6,
      beaten: () => (db?.palace?.step || 0) >= 6,
      phases: [
        { title: 'Phase 1 · Awakened Coil', text: 'Strikes with Lunge bites (leaves her dizzy on a miss), wide Tail sweeps, and a tracking Water Jet.' },
        { title: 'Phase 2 · Below 50% HP (Maelstrom)', text: 'Chains double lunges and spins up Whirlpool to drag you in before snapping shut; run or dodge out to leave her worn out.' }
      ]
    },
    {
      id: 'camp-chieftain',
      tier: 'mini',
      name: 'Camp Chieftain & Warlord',
      area: 'Red Ridge Stronghold · Foothills',
      note: 'Commanders of Havoc\u2019s foothill camps, backed by Cinder Shamans.',
      seen: () => !!(db?.fighter?.cleared?.[3] || db?.fighter?.built || (db?.wins || 0) > 0),
      beaten: () => !!(db?.fighter?.cleared?.[3] || db?.fighter?.built || (db?.wins || 0) > 0),
      phases: [
        { title: 'Phase 1 · Stronghold Guard', text: 'Heavy close-range blows while Cinder Shamans pressure from behind.' },
        { title: 'Phase 2 · Below 50% HP', text: 'Moves and strikes faster, chaining 3 blows in a row before leaving an opening.' }
      ]
    },
    {
      id: 'jade-lion',
      tier: 'mini',
      name: 'Jade Lion',
      area: 'Water Curtain Cave · Quest 4',
      note: 'Stone guardian of the hall behind the falls. Sidestep the charge to punish.',
      seen: () => hasCollectedId(118) || hasCollectedId(119) || storyWaveReached() >= 4,
      beaten: () => hasCollectedId(119) || storyWaveReached() >= 4,
      phases: [
        { title: 'Phase 1 · Three-Move Cycle', text: 'Cycles cleanly through Bell Charge across the hall, Stone Slam shockwave, and Claw Sweep.' }
      ]
    },
    {
      id: 'pine-warden',
      tier: 'mini',
      name: 'Pine Warden',
      area: 'Pine Court Seal · Northwest Trail',
      note: 'Awakens beneath the sealed hall guarding a jade crown fragment.',
      seen: () => hasCollectedId(129),
      beaten: () => hasCollectedId(129),
      phases: [
        { title: 'Phase 1 · Sealed Guardian', text: 'Guards the Pine Court seal with heavy melee strikes.' },
        { title: 'Phase 2 · Below 50% HP', text: 'Enrages below half health with shorter rests between swings.' }
      ]
    },
    {
      id: 'blossom-commander',
      tier: 'mini',
      name: 'Blossom-Bane Commander',
      area: 'Crimson Arbor Stronghold · Peach Valley',
      note: 'Leader of the valley raiders inside the palisade compound.',
      seen: () => hasCollectedId(154),
      beaten: () => hasCollectedId(154),
      phases: [
        { title: 'Phase 1 · Valley Stronghold', text: 'Fights beside an Arbor Brute with heavy forward strikes.' },
        { title: 'Phase 2 · Below 50% HP', text: 'Enrages into faster movement and 3-hit chained swings before resting.' }
      ]
    },
    {
      id: 'bamboo-warlord',
      tier: 'mini',
      name: 'Bamboo-Fang Warlord',
      area: 'Emerald Fang Cavern · Bamboo Gorge',
      note: 'Armoured twin-blade fighter paired with a Venom Herbalist.',
      seen: () => hasCollectedId(174),
      beaten: () => hasCollectedId(174),
      phases: [
        { title: 'Phase 1 · Twin Blades', text: 'High-armour Twin I and Twin II blade combos while spores poison the floor.' },
        { title: 'Phase 2 · Below 50% HP (Mist Clone)', text: 'Dashes forward through a mist clone before launching his follow-up blade.' }
      ]
    },
    {
      id: 'top-pupil',
      tier: 'mini',
      name: 'Subhuti\u2019s Top Pupil',
      area: 'Mount Lingtai Training Yard · Quest 6',
      note: 'Bare-handed sparring match in the yard ring. Dodge his kick to catch him off balance.',
      seen: () => hasCollectedId(116) || storyWaveReached() >= 6,
      beaten: () => hasCollectedId(116) || storyWaveReached() >= 6,
      phases: [
        { title: 'Phase 1 · Sparring Ring', text: 'Open Palm double combo, Low Sweep, and Flying Kick (leaves him off balance if missed).' },
        { title: 'Phase 2 · Below 50% HP', text: 'Stops holding back: adds Wind Palm knockback gust, 3-palm combos, and double flying kicks.' }
      ]
    },
    {
      id: 'iron-yak',
      tier: 'mini',
      name: 'The Iron Yak',
      area: 'Snow Camp · Yard 1 (Quest 10)',
      note: 'First of Havoc\u2019s three bodyguards. Let his charge crash into the fence.',
      seen: () => hasCollectedId(180) || storyWaveReached() >= 10,
      beaten: () => hasCollectedId(180) || storyWaveReached() >= 10,
      phases: [
        { title: 'Phase 1 · Heavy Hammer', text: 'Uses Slam, Sweep follow-ups, and Ice Quake cracks straight through the snow.' },
        { title: 'Phase 2 · Below 50% HP (Stampede)', text: 'Roars, rings his slams with ice spikes, runs repeated Charges (leaves him dizzy), and uses Hammer Spin.' }
      ]
    },
    {
      id: 'snow-leopard',
      tier: 'mini',
      name: 'The Snow Leopard',
      area: 'Snow Camp · Yard 2 (Quest 10)',
      note: 'Second bodyguard. Fast ambusher who hides in the blizzard.',
      seen: () => hasCollectedId(181) || storyWaveReached() >= 10,
      beaten: () => hasCollectedId(181) || storyWaveReached() >= 10,
      phases: [
        { title: 'Phase 1 · Stalker', text: 'Circles the yard before cutting in with Twin Knives and Pounce.' },
        { title: 'Phase 2 · Below 50% HP (Whiteout)', text: 'Vanishes into the snow (follow her footprints), slashes through Frost Cross dashes, and throws fans of Ice Knives.' }
      ]
    },
    {
      id: 'cage-keeper',
      tier: 'mini',
      name: 'The Cage Keeper',
      area: 'Snow Camp · Yard 3 (Quest 10)',
      note: 'Third bodyguard. Avoid his chain hook or he drags you into the frost lantern.',
      seen: () => hasCollectedId(182) || storyWaveReached() >= 10,
      beaten: () => hasCollectedId(182) || storyWaveReached() >= 10,
      phases: [
        { title: 'Phase 1 · Chain & Lantern', text: 'Uses Chain Hook pull into Frost Lantern blast, Chain Whirl, and homing Frost Wisps.' },
        { title: 'Phase 2 · Below 50% HP (Sky Hunter)', text: 'Rises out of sight for triple Talon Dive drops (watch his shadow; lands winded) and summons rings of Ice Spikes.' }
      ]
    },
    {
      id: 'crab-general',
      tier: 'mini',
      name: 'The Crab General',
      area: 'Dragon Palace · Coral Gate (Quest 11)',
      note: 'Bars the Coral Gate under the East Sea. Dodge his sideways rush to tangle his legs.',
      seen: () => (db?.palace?.step || 0) >= 2,
      beaten: () => (db?.palace?.step || 0) >= 2,
      phases: [
        { title: 'Phase 1 · Coral Gate', text: 'Uses Great Glaive, Claw Hammer shockwave ring, Side Rush (tangles his legs on a miss), Foam volley, and Behind His Claw guard.' },
        { title: 'Phase 2 · Below 50% HP (Tidal Fury)', text: 'Double glaive swings, wider 5-shot foam volleys, and faster sideways rushes.' }
      ]
    }
  ];

  function markBossSeen(id) {
    if (!id || bossesSeen.has(id)) return false;
    bossesSeen.add(id);
    saveBossesSeen();
    return true;
  }

  function syncBossCodexDiscoveries() {
    let changed = false;
    for (const b of MAP1_BOSSES) {
      try {
        if (b.seen() && markBossSeen(b.id)) changed = true;
      } catch {}
    }
    // Live combat read-only sniffer: records any Map 1 boss/mini-boss the instant you face them
    try {
      if (typeof run !== 'undefined' && run && Array.isArray(run.foes) && run.foes.length) {
        for (const f of run.foes) {
          if (!f) continue;
          if (f.jade) changed = markBossSeen('jade-lion') || changed;
          else if (f.unit === 'PV_Commander') changed = markBossSeen('blossom-commander') || changed;
          else if (f.gorgeUnit && f.boss) changed = markBossSeen('bamboo-warlord') || changed;
          else if (f.unit === 'Havoc') changed = markBossSeen('havoc-ridge') || changed;
          else if (f.unit === 'Chieftain' || f.skin === 'Warlord') changed = markBossSeen('camp-chieftain') || changed;
          else if (f.pupil) changed = markBossSeen('top-pupil') || changed;
          else if (f.guard === 'yak') changed = markBossSeen('iron-yak') || changed;
          else if (f.guard === 'leopard') changed = markBossSeen('snow-leopard') || changed;
          else if (f.guard === 'owl') changed = markBossSeen('cage-keeper') || changed;
          else if (f.den === 'king') changed = markBossSeen('frost-wolf') || changed;
          else if (f.sea === 'crab') changed = markBossSeen('crab-general') || changed;
          else if (f.sea === 'serpent') changed = markBossSeen('sea-serpent') || changed;
          else if (f.boss && f.featured && f.region === 0 && !f.unit && !f.uw) changed = markBossSeen('havoc-north') || changed;
        }
        if (typeof run.roam?.name === 'string' && /pine\s*(warden|court)/i.test(run.roam.name)) {
          changed = markBossSeen('pine-warden') || changed;
        }
      }
    } catch {}
    return changed;
  }

  setInterval(() => {
    if (document.body.classList.contains('playing')) syncBossCodexDiscoveries();
  }, 900);

  function renderProfileAbilities() {
    const body = byId('v2PfAbilBody');
    const countEl = byId('v2PfAbilCount');
    if (!body) return;
    if (typeof Abilities === 'undefined' || !Array.isArray(Abilities.list)) {
      if (countEl) countEl.textContent = '0';
      body.innerHTML = '<p class="v2-pfAbilNote">Abilities appear once the game loads.</p>';
      return;
    }
    const list = Abilities.list;
    const knownCount = list.filter(k => Abilities.knows(k)).length;
    if (countEl) countEl.textContent = `${knownCount} / ${list.length}`;

    const habitsCount = typeof stats !== 'undefined' ? (stats.n || 0) : 0;
    const rankLine = (typeof freeMode !== 'undefined' && freeMode)
      ? 'Practice mode has every ability open.'
      : `Learned through the story. Habits strengthen them at ${Abilities.RANK_HABITS.slice(1).join(' and ')} kept (${habitsCount} kept).`;

    const rows = list.map(k => {
      const known = Abilities.knows(k);
      const form = k > 10 && k < 14 && typeof forms72 !== 'undefined' ? forms72[k - 11] : null;
      const wait = k === 14
        ? 12
        : k > 14
          ? (typeof HabitQi !== 'undefined' && typeof gameHUD !== 'undefined' ? HabitQi.SKILLS[gameHUD.qiSkills[k - 15].key].cd : 10)
          : form
            ? 18
            : (typeof arts !== 'undefined' && arts[k - 5] ? arts[k - 5][4] : 10);
      const iconHtml = (typeof gameHUD !== 'undefined' && gameHUD.ink)
        ? gameHUD.ink(k === 14 ? 0 : gameHUD.slotInk(k))
        : '';
      const why = Abilities.why(k);
      const desc = known
        ? `${Abilities.about(k)} ${Abilities.grows(k)}`
        : (why === 'a later map' ? 'Taught on a later map.' : `${why} to learn it.`);
      const formLines = (form && known)
        ? `<div class="v2-pfAbilMoves">${form.slice(2).map(([lbl, txt]) => `<span><b>${lbl}:</b> ${txt}</span>`).join('')}</div>`
        : '';
      return `<div class="v2-pfAbilRow${known ? '' : ' locked'}">
        <div class="v2-pfAbilHead">
          <b>${iconHtml}${Abilities.name(k)}</b>
          <span>${known ? `Rank ${Abilities.rank() + 1}/3 · ${wait}s` : 'Locked'}</span>
        </div>
        <p>${desc}</p>
        ${formLines}
      </div>`;
    }).join('');

    body.innerHTML = `
      <div class="v2-pfControls">
        <span>Tap: Combo</span>
        <span>Hold: Heavy</span>
        <span>Drag: Dodge</span>
      </div>
      <p class="v2-pfAbilNote">${rankLine}</p>
      <div class="v2-pfAbilList">${rows}</div>
    `;
  }

  const bossCodexModal = document.createElement('div');
  bossCodexModal.id = 'wvBossCodex';
  bossCodexModal.hidden = true;
  bossCodexModal.innerHTML = `
    <div class="v2-bc-card" role="dialog" aria-modal="true" aria-labelledby="v2BcTitle">
      <div class="v2-bc-head">
        <h3 id="v2BcTitle">Fights &amp; Bosses</h3>
        <button type="button" class="v2-bc-x" id="v2BcCloseX" aria-label="Close codex"></button>
      </div>
      <p class="v2-bc-sub" id="v2BcSub">Map 1 · Flower-Fruit Mountain &amp; East Sea · 0 / 14 discovered</p>
      <div class="v2-bc-body" id="v2BcBody"></div>
      <button type="button" class="v2-bc-done" id="v2BcCloseBtn">Return</button>
    </div>
  `;
  document.body.append(bossCodexModal);

  const CODEX_PREVIEW = /[?&]codexPreview=1\b/.test(location.search);

  function renderBossRow(b) {
    const unlocked = CODEX_PREVIEW || bossesSeen.has(b.id) || !!b.seen();
    if (!unlocked) {
      return `<div class="v2-bc-row locked">
        <div class="v2-bc-seal" aria-hidden="true">\u5c01</div>
        <div class="v2-bc-info">
          <div class="v2-bc-rowTop">
            <b>???</b>
            <span class="v2-bc-tag locked">Locked</span>
          </div>
          <p class="v2-bc-hint">Undiscovered · Encounter on Map 1 to reveal</p>
        </div>
      </div>`;
    }
    const beaten = CODEX_PREVIEW ? (b.id === 'havoc-ridge' || b.id === 'jade-lion' || b.id === 'iron-yak') : !!b.beaten();
    const phasesHtml = b.phases.map(p => `
      <div class="v2-bc-phaseItem">
        <strong>${p.title}</strong>
        <p>${p.text}</p>
      </div>
    `).join('');
    return `<div class="v2-bc-row">
      <div class="v2-bc-seal open" aria-hidden="true">${b.tier === 'boss' ? '\u738b' : '\u5c06'}</div>
      <div class="v2-bc-info">
        <div class="v2-bc-rowTop">
          <b>${b.name}</b>
          <span class="v2-bc-tag${beaten ? ' beaten' : ''}">${beaten ? 'Defeated' : 'Encountered'}</span>
        </div>
        <small class="v2-bc-area">${b.area}</small>
        <p class="v2-bc-note">${b.note}</p>
        <details class="v2-bc-phases">
          <summary><span>Phases (${b.phases.length})</span><span class="v2-plus" aria-hidden="true"></span></summary>
          <div class="v2-bc-phaseList">${phasesHtml}</div>
        </details>
      </div>
    </div>`;
  }

  function renderBossCodex() {
    syncBossCodexDiscoveries();
    const body = byId('v2BcBody');
    const sub = byId('v2BcSub');
    if (!body) return;
    const isUnlocked = b => CODEX_PREVIEW || bossesSeen.has(b.id) || !!b.seen();
    const discovered = MAP1_BOSSES.filter(isUnlocked).length;
    if (sub) sub.textContent = `Map 1 · ${discovered} / ${MAP1_BOSSES.length} discovered${CODEX_PREVIEW ? ' (Preview)' : ''}`;
    const mainBosses = MAP1_BOSSES.filter(b => b.tier === 'boss');
    const miniBosses = MAP1_BOSSES.filter(b => b.tier === 'mini');
    body.innerHTML = `
      <div class="v2-bc-group">
        <h4>Bosses (${mainBosses.filter(isUnlocked).length}/${mainBosses.length})</h4>
        <div class="v2-bc-list">${mainBosses.map(renderBossRow).join('')}</div>
      </div>
      <div class="v2-bc-group">
        <h4>Mini-Bosses (${miniBosses.filter(isUnlocked).length}/${miniBosses.length})</h4>
        <div class="v2-bc-list">${miniBosses.map(renderBossRow).join('')}</div>
      </div>
    `;
  }

  function openBossCodex() {
    renderBossCodex();
    bossCodexModal.hidden = false;
    const body = byId('v2BcBody');
    if (body) body.scrollTop = 0;
  }

  function closeBossCodex() {
    bossCodexModal.hidden = true;
    syncHomeVisibility();
  }

  byId('v2BcCloseX').onclick = closeBossCodex;
  byId('v2BcCloseBtn').onclick = closeBossCodex;
  bossCodexModal.onclick = e => { if (e.target === bossCodexModal) closeBossCodex(); };
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !bossCodexModal.hidden) closeBossCodex();
  });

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
    bossCodexModal.hidden = true;
    if (tab === 'home') {
      activeOverlay = null;
      journeyBook.hidden = true;
      settingsBook.hidden = true;
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      if (location.hash === '#game') location.hash = '#today';
      startRabbitAnimator();
      startDragonAnimator();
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

  // Subtle 1-line Focus caption right below #mountainFocus so new players know why to use Focus
  function syncFocusHint() {
    const fBtn = byId('mountainFocus');
    if (!fBtn) return;
    let hint = byId('v2FocusHint');
    if (!hint) {
      hint = document.createElement('p');
      hint.id = 'v2FocusHint';
      hint.textContent = '+15% XP & Qi for 25 min. 10 sessions unlock Jade Rabbit';
      fBtn.after(hint);
    }
    const activeTimer = typeof VowFocus !== 'undefined' && !!VowFocus.settle?.().end;
    hint.hidden = activeTimer;
  }
  const focusHintPoll = setInterval(() => {
    if (byId('mountainFocus')) { syncFocusHint(); clearInterval(focusHintPoll); }
  }, 250);
  window.addEventListener('DOMContentLoaded', syncFocusHint);

  for (const ev of ['wukong:focus-completed', 'wukong:focus-broken', 'wukong:focus-reset']) window.addEventListener(ev, () => { syncLiveData(); syncFocusHint(); });
  window.WukongHomeUIv2 = { selectTab, syncLiveData, relight };
})();

/* Trail and haptics 2 */
;(() => {
  const book=document.getElementById('v2Journey')
  if(!book || document.getElementById('pilgrim'))return
  const slot='vow.pilgrimage.1'
  const stops=[
    [1000,'Pine Gate','A broken bell lies beside the trail. A scout has taken its bronze tongue.','Bell of Dawn','The first note carries to the valley floor.'],
    [5000,'Reed Crossing','An old ferryman keeps a small fire by the black water. He waves.','Reed Boat','A lantern burns at the water’s edge.'],
    [10000,'Peach Hollow','Someone has cut a path into the sacred orchard.','Wild Peach','A single pink blossom falls into your palm.'],
    [25000,'Shrine of Rain','A patrol has driven the keeper into the hills.','Summer Rain','The keeper lights incense for the travellers.'],
    [50000,'Cloud Stair','Shadows wait at the top of the stone steps.','White Cloud','The mist parts above the last stair.'],
    [100000,'Eastern Sea','The harbour watch has gone silent.','Jade Tide','The fishing fleet sails home at sunrise.'],
    // The second road, through the Underworld. It opens when the sixth seal is won, and steps beyond 100,000 already count.
    [101000,'Ghost Gate','The guards want a name for their list. Wukong struck his out long ago.','Gate Pass','Two lamps burn again under the old roof.'],
    [105000,'Old Ferry','The boatman will not push off. Something waits in the middle of the lake.','Ferry Coin','A lamp hangs over the bow again.'],
    [110000,'Bridge of No Return','The dead crowd the bank and nobody dares to cross.','Soul Lantern','Small lights drift out from under the arch.'],
    [125000,'Isle of Graves','Someone has scratched the names off the stones.','Red Lily','Three red lilies open between the graves.'],
    [150000,'Homeward Pavilion','From here the dead look home one last time. Someone in a straw hat stood here for a long while.','Last Look','A warm light stays on in the pavilion.'],
    [200000,'City of Darkness','The gate stands open. No guard, no sound, only his own footprints going in.','Black Gate','One window lights up, then another.']
  ]
  const ROAD=100000,EACH=6                          // steps and seals of one road
  const legKey='vow.road.leg'                       // he has gone through the last gate (only this device; the seals are in the save)
  let crossed=false,lookBack=false
  try{crossed=localStorage.getItem(legKey)==='1'}catch{}
  const open2=()=>s.won>=EACH                       // the second road is open
  const leg=()=>open2()&&crossed&&!lookBack?1:0     // the road on the screen
  const under=n=>open2()&&n>=ROAD                   // this many steps lie on the second road

  // WV_LIVING_ROAD: the painted road, its path and all that lives on it are in spirit-road.js
  const spiritMaps=SpiritRoad.ROADS.map((r,n)=>({
    route:r.route,
    milestones:r.stops.map((fraction,i)=>({fraction,steps:stops[n*EACH+i][0],name:stops[n*EACH+i][1]}))
  }))
  // WV_ROAD_STORY: the storybook pages and the spirits of the story, words and order in spirit-story.js. `road.tale` = how many of its BEATS
  // are done, `road.past` = he was beyond the Reed Crossing before there was a story, so its bridge always stood for him.
  const storyAt=()=>s.road?.tale||0,beat=()=>SpiritStory.BEATS[storyAt()]
  const FERRY=1,FERRY_BEAT=SpiritStory.beaten('ferryman')                        // his seal in `stops`; BEATS done once he is beaten
  const bridge=()=>!!s.road?.past||s.won>FERRY||storyAt()>=FERRY_BEAT
  const rests=()=>!!beat()?.day&&s.road?.told===date()                         // one visit a day: the next part opens tomorrow
  const reached=()=>{const b=beat();return !!b&&total()>=b.at&&!rests()&&(!(b.fight||b.seal)||s.won>=FERRY)}   // a fight waits for the seal before it
  let dared=false                                   // he lost to him or walked away just now: the other encounters come first
  const storyNow=()=>reached()&&!(dared&&beat().fight&&s.road.flags.length)
  function told(n){if(n<=storyAt())return true;return save({...s,road:{...copyRoad(),tale:n,told:date()}})}
  const away=()=>s.won===FERRY&&storyAt()<FERRY_BEAT&&!storyNow()              // the seal of the Reed Crossing is his, and he is not here now
  // Everything the story has waiting: the unread pages one after the other, then the fight, or the talk and its page.
  function goStory(){
    if(!reached()||document.querySelector('dialog[open]'))return
    const b=beat(),from=storyAt(),back=()=>{draw();syncMap()}
    if(b.fight)return ambush(null,b.fight)
    const list=[];let n=from
    while(SpiritStory.BEATS[n]?.page&&total()>=SpiritStory.BEATS[n].at&&(n===from||!SpiritStory.BEATS[n].talk))list.push(SpiritStory.BEATS[n++].page)
    const open=()=>SpiritStory.pages(list,{seen(p){told(SpiritStory.BEATS.findIndex(x=>x.page===p)+1)},done(){back();if(beat()?.follows&&reached())goStory()}})
    if(b.talk)SpiritStory.talk(b.talk,b.page?open:()=>{told(from+1);back();if(beat()?.follows&&reached())goStory()});else open()
    syncMap()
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
  const found=()=>stops.filter(([n],i)=>total()>=n&&(i<EACH||open2())).length
  function save(next){
    const before=next.road?.tale===undefined           // the story is new to this save
    next={...next,road:advance(next.road?JSON.parse(JSON.stringify(next.road)):fresh(),Object.values(next.days).reduce((a,b)=>a+b,0))}
    if(before){next.road.tale=0;if(next.road.cursor>=stops[FERRY][0])next.road.past=true}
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
  const kinds=['','Trial','Wayfarer','Cache','Omen','Cliff path']   // caches and cliff paths are played in spirit-trials.js
  const tales=[null,
    ['Bamboo Ambush','A shadowed mountain spirit steps onto the misty path, blocking your ascent.','Face the Trial','A broken blade marks the reopened pass.'],
    ['Lantern at the Shrine','A cloaked stranger tends the shrine lantern. He asks you to carry a story down the mountain.','Hear his story','“Two brothers built this bridge from opposite shores. They met at the keystone.”'],
    ['Mist-Sealed Hollow','Beneath the roots, paper charms seal a stone chest.','Open the cache','You found a map fragment. Discovery Fortune rises by 15%.'],
    ['Watcher in the Clouds','The mountain fog parts to reveal an ancient silhouette above the steps.','Read the omen','The watcher lowers his blade. The next discovery has greater Fortune.'],
    ['The Cliff Path','The trail runs out along a knife-edge of rock, high above the clouds. The wind is waiting.','Cross the path','He crossed the ridge without looking down.']
  ]
  const talesUnder=[null,
    ['Guard on the Causeway','An armoured ghost steps out of the mist and lowers his trident across the stones.','Face the guard','His trident lies on the lake bed now.'],
    ['The Boatman','A boatman of the Underworld waits with his lamp lit. He asks for no coin, only for someone to listen.','Hear his story','“I have rowed everybody across. Nobody has ever asked me where I come from.”'],
    ['The Drowned Chest','A chest hangs in the roots of a dead tree, wrapped in wet chains and paper charms.','Open the chest','The chains fell away. Discovery Fortune rises by 15%.'],
    ['The Judge in the Mist','A judge as tall as the cave looks up from his book. He is searching for one name.','Read the omen','He closed the book. The next discovery has greater Fortune.'],
    ['The Cliff Path','The causeway has sunk here. The only way on climbs through a crack in the rock and along a knife-edge.','Cross the path','He crossed the ridge without looking down.']
  ]
  const tale=e=>(under(e.at)?talesUnder:tales)[e.kind]
  let active=0,message=''
  const fresh=()=>({cursor:0,next:gap(),last:0,omen:0,fortune:0,flags:[],serial:0,cleared:0,counts:[0,0,0,0,0,0],history:[]})
  function advance(r,n){
    if(n<=r.cursor)return r
    while(r.flags.length<5&&n>=r.next){
      const at=r.next, roll=Math.random(),luck=r.fortune/100
      // The first find after this update is a cliff path, so everybody meets it once; after that it is 15% of them, taken from the trials.
      const kind=!r.cliff?5:at-r.omen>=25000||roll<.05+.20*luck?4:roll<.30+.30*luck?3:roll<.60?2:roll<.85?1:5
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
      if(r.flags[r.flags.length-1].kind===5)r.cliff=true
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
    r.counts[e.kind]=(r.counts[e.kind]||0)+1   // older saves have no place for cliff paths yet
    if(e.kind===3||e.kind===4)r.fortune=Math.min(100,r.fortune+(e.kind===3?15:30))
    r.history.unshift(e);r.history.length=Math.min(20,r.history.length)
    if(e.kind===1)r.cleared++
  }
  // The same path, for the small picture of an encounter.
  const trails=[spiritMaps[0].route.map(([x,y])=>[x*11.73,y*13.41])]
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
  frame.innerHTML='<div class="terrain"><div class="roadPin"><img alt="Wukong"></div></div><div class="visions" aria-hidden="true">'+['dusk-1','dusk-2','dusk-3','dusk-4',5].map(i=>'<img src="art/spirit-road/'+i+'.webp" alt="">').join('')+'</div>'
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
    if(e)frame.querySelectorAll('.visions img').forEach((v,i)=>{const src='art/spirit-road/'+(i===4?5:(under(e.at)?'lake-':'dusk-')+(i+1))+'.webp';if(v.getAttribute('src')!==src)v.src=src})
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
      const [title,desc,verb]=tale(e)
      return '<div class="pilover">'+kinds[e.kind]+' · '+fmt(e.at)+' steps</div><h4>'+title+'</h4><p>'+desc+'</p>'+(e.kind===2?button('resolve',verb)+button('bless','Ask for a blessing'):button('fight',e.kind===4?under(e.at)?'Challenge the judge':'Challenge the watcher':e.kind===3?'Pick the locks':verb))+(trial?game:'')+close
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
    on('fight',()=>ambush())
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
      const r=copyRoad();finish(r,e);message=tale(e)[3];active=0
      if(save({...s,road:r}))window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
    })
  }
  function draw(){
    const n=total(),k=found(),r=s.road,e=selected()
    const current=stops[s.won],open=panel.querySelector('details')?.open
    const rows=week(),max=Math.max(1,...rows.map(d=>d.count))
    const health=document.querySelector('#healthSwitch')?.checked
    const climbedM = typeof window.__wvGetClimbTodayM === 'function' ? window.__wvGetClimbTodayM() : 0
    heading.innerHTML=`<div class="pilover">Pilgrimage · Crossing ${Math.max(1,Math.ceil(n/25000))}</div><h2>The Spirit Road</h2><div class="distance"><b>${fmt(n)} steps</b><span>+${fmt(s.days[date()]||0)} today</span><span id="v2ClimbStat" class="v2-climb-badge"${climbedM>=1?'':' hidden'}>${climbedM>=1?`\u2191 ${climbedM}m climbed today`:''}</span></div>`
    paintRoad(n,e);frame.hidden=!e
    panel.innerHTML=`<div class="pilsheet">${card(n,k,current,e)}</div>
      <details ${open?'open':''}><summary>Travel journal · ${s.won} / ${open2()?2*EACH:EACH} seals</summary>
      <p>${r.cleared} trials won · ${r.counts[2]} stories · ${r.counts[3]} caches · ${r.counts[4]} omens · ${r.counts[5]||0} cliff paths</p>
      <p>Walk 2,500–4,500 steps per encounter. Fortune favours caches and omens. At five encounters, resolve one to make space. Each crossing covers 25,000 steps.</p>
      ${r.history.map(v=>`<div class="entry"><b>${kinds[v.kind]} · ${fmt(v.at)}</b><br>${tale(v)[3]}</div>`).join('')}</details>
      ${SpiritStory.vows(storyAt()).length?'<div style="margin-top:16px" class="pilover">Black Vows undone</div>'+SpiritStory.vows(storyAt()).map(v=>'<div class="entry"><b>'+v.who+'</b>'+SpiritStory.slat(v).outerHTML+'</div>').join(''):''}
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
#trailDuel::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(#112336bc,#17334769 48%,#081620df),url(art/spirit-road/dusk.webp) center/cover;background-blend-mode:multiply;filter:saturate(.74)}
#trailDuel *{box-sizing:border-box}
#trailDuel [hidden]{display:none!important}
#trailDuel .paper{background:url(data:image/webp;base64,UklGRuoOAABXRUJQVlA4WAoAAAAQAAAARwAAwwAAQUxQSEIFAAABBk/YNp21qG1bBSNzWy3f9n0v27pt27Zt+27Ztm3btm0uG1dGkmqMzKsyU7nRPCoiJoA5/kztPxOn72xN4rRCzeGE5uom8bsYYWrcYBK3pem9bjDhpTnMNHhBzWd4eenadDUvahenTWs6o3aCmj8pTh9rw4vab+6ltYlXtddeWlvpRe3i9Tjbrb1g6yonYUO89phO8KL2k7xc/kATXlBz76V4zdqCF9ClaI4yFV4gWc5xU6q1d8OTBwN+UOO1/DSnGVZ+IOWd70nz/+jp7nmUjsgbxPEqL13ZEXl8ZinuLkvx9mop2GspumMc1Xk80BEGHP3IkMKPWsXv2yy39YMFP43lKD9YftssBbIUw+P8DAbwo9bk568W/Bxlaf1gwU9pubofLLIYN14M/gvoDRdzpMYDHP3JgKODDGtHGHDULsbPDcnR6w34qZLhBn5Q44f9HDEYruJHzX5ubLm7n08ZzhW/ajx85ac3IG4LNfZ+sODnq5bWzzUs+FHrS/20FvGr1mYx5L+OYjFkMc5bjG8thizGVrkU4te0z2UXolUWgoc/xEtlOVH8Wn57uZWX61hAvKqxW/tJBritGzVedD9ZiBOkXob246V4LQyIY8PVGz+XNohjNd7YUW/AkS5FY2j3dtP8yID4VePrCy/Fq4a8QfyqtfHSXL41nCpu1bqfm2f0FnGr5tJNMolb/b9dsxiyGJ9eDNwMpnu66U3iVs3P8FIeasILmAYvV769icbJTdUuXif4XOmjOsmGeLV1l3VSrE38svaBTihOD1qb+h85QZMlqZPyHWp+2zar0fnAnQ3DIwUoABktmE3zbgPSCBXAl0dlxprfXbQRGrkEJ4WOxiXm0+Uh0Mh1FIhR2IEKiLzIeVxRhTxOB0BHh/VkpZg1exDgvZo0s9fJ2OXXEUFErBi51ClHZCDFr9Gkma3uN9lha40IIkJoNi77y5PTdv847P3KmsykP5apS6VX6BXuHrIS0F4zPws9un3X6pulnKiQtea+VIAH6u1uvx3rXjMH5aFSM/UJmpnQr9elcOXPfGC7jsxBeeOVpZGpL31BDrQqsJI/67T9c0tZyeRq7W5wJaG6QzdFOv++QsUODAb4bSW8QCfsuJkUspNnaG9IKqXc5iRTr9xSKnb0Uueotf+dXFTPOsPQ6jl7S80OF7+1wM1/9xcd8k7V7xdSs8OF7Npahlf89ONqPP31QiEzVPMT1Tjo66RmjsXVdG2g7/JAGpnprmpsNT9duKvMtZSPJbKMSW8txVwAhZ6JeIbMublJdDptrzeRak7Apfe//Jl/nIAzpZFZ18EhUgy29CepmXshheiE+9QSc6Pi0hPcVjYL5lTUUvzJdsEzfvj9IhDqmE2J7H2O2geFIPYOoZkL3EHpbQw92ivcMmSm5R6v047cgbHxCHhOWQA7VvETTZrbYU6obFalqcwqVvI3bTX/tK9bIP1tj4gQYwPSIKxGGuHK2pGdvi7Yxq+8f04NsDfUQWyyeqgOmrsOBCJMwwanlduVwpsjfh0hPFU24/PaqvHuK0GhN4y2Kpk/rnX0x0FsQtLMdcRhIUDEWmMChntWY80V9PwWOlAG3WzXmr+LsJLN+LVO+/cxtNfxHu03NTu9N6REgBIh0iSMvfkuOv0AKtkVOkzx/WLkzm/ZAeA6DTk019EubKfKuKapEpc4CTGHkrD8bp+R6vOapkmKQFiCL6MkyEh6i2+MwAu1G2wRvDAKEHMhRCh0m0NEaLxDxldyR500ZOIVQkTo9oGsxtiSg39oOxjZYhrYQuDgzXcCcvCWAFZQOCCCCQAAUCkAnQEqSADEAD4xFohCoiEhF2olQCADBLEIoCVrpQAZmGAHUUXh7H+PH5afMhY37p+L+KtMT19/tvZp6VfME/VXpX+YD9c/2w90L+7fq57yP1y9gD9cvVE9VD0AP4l/Uf/X65PsRfuX6P//i6wDhRP5f6CvFivQLsMMLNDVN791O1Z+gB/Kv69yaNQb9c/1r7W3oQfqqjQex7/8HjWEwvzG5sBdAFmsYDQg1jSEB4aX3aIav+BmMqtVmPpyMweiccEW9HaDBhTxTUcIShmU7GPKD5DA91H05NAxy2oH1NaHauPDL0YiCrZD3HwYGPmxUQMHtWbKG5d++XvM1rmp7tqSL2WJFMQlAL5/sqgUPlIjxvkgGuAVQVRqAWD4kqhS5kUxykEw9ZBYxVRnJMRl5Vd1HedWPG69ISUjJxjyaHUXKZ497h2biyxJ/PVI5Re8VICAAP7xx97VXyfxKXTEg6ODtYM40sER8SrjwrrFDGd/Z0U7AlOXNvAdSYa23FBPiJCH1//w09PnHpYhWjBzdLYKYq8GhyP+SDSXSYwfSxlLTYx3QvtKXx6Zls+KnMbif+1eb6UrkiAyam04/M4B+PCqQmEFg0t4C+KDsxiV0ZcprRjT1MZQddxRjq4d4QoR//zGbnWNS0EoSz1LOgSrPehK/6cQHw+GiUdiUs6A7oVua8/JJgG0jDgzbSuWAVduDmDnedr2C0XC443X6N7i/HLPyu2ABNRlQFehJnsdLQClFVSkE+7ecQ3Wsh4VYWh15FEwALU5kjj9Ikv+SWszGWYuAg2kyBnSKrVjWT31eXyj6h/CUwcBNq6PJAe3UpbfkttooVMpB7fYV0tn4gmIUSPU+HMUWvfQhcLZzb1y7aEqayCEB0Lp5gpsWKKXIQbAvy+7c8WOFoEEyyeYfuy5PJ786AgCVqQUmuXc4Xir+YqhKisRMLkYcKJmnyB9yWt0CK8CUevTjKVNidy8BRc0uQ/+bHqH4OdW/skYs12P/U5ORzeS8Pz32//7gZvso4RhYLzO+DuqiT9b/AfdPwbLAMSIbS+T/xLZRwRp0LpQ4f43X6BL6W4Ji+AbcLkMGOAMzRRT9d/6ONWUS+SkEYgD43nN8CxQhlUy/FMstFAHrJ50n7Rpy9Byq8kl89Dq5pry42AB6+QKlEVKqsqXQ6XB2/D1k25aXKS31tKfRw8QZ4bz203UxtyQUETH3EJHpGlWF/VipO8N8VR4X48nKTWZPQ6befqsx6kosDLWbh+FDAjR3/ctHu/hR9PpVav/fHST6rkf28VI8NPcSABc2C6iDVwuEcGGVG4Ux9ctdFhXyJkvVTHGxJLlGHNICzejI4inZw2z7RlfJC5+JqGMLYIZSnML0a924Hn/6nbWBHpyAxCCSW1sLQg9sbru1Ro2XZ7KmVQbZkj8SiN7lyZdWStgrdPl/6KmD0WPG+j241nRVPWCvSSWmMCty76fkNIOIVPVI9AJexA0Fc/SzvFdK92XzgE33ihIS+tw+hM+YeHd8QIX/7lytFRiBfBtQYuBBWDU/UOMK6f6KXDsrSOPizEWgWi0xc2kxvfGNJHEGwqX/+/oeqS7jNOOK7+b9WHSRZvNSA312iBp5X8YxIao8JNTsKyy30COAYtpzZK2LIRb8C8bSvOCEWQ6w3cIm1pD1YhX+kOHqzc8iUsch9SwSMfFLOoRBDc/LlfbpF1441KZkcBtOcBn5QOWZV0NA9Ho1eveAw/n7u3/w1pQgsVxAi2YHn6hI2YAjp5IsMVCOvqy2s9lzU0qxPDl04OXfR49HfQ+5UbLcrjSGZ60q1TU/xVjde9YAmAQq/xjGbtVrjII/vGqH5CjunBVbvmp2Rphms3umoybW2OVqV7HR3iyajMxmzXGhH10vXtY4s8suSQoYYGxgxVuxjcnrjNhJWca8FBoBPRawOVaHeSVAb6/BTnBxX9qI01G1zotvPP4vTSoC0KFmWS7qp78f4BAENlxyfII00PkzK7s8P7TzuqW/0f7+i8o3GY7BG8M4nV/B6sorxh3xhO3rKFTV1HXDdEK0jYF/+JS4PNg9hLhz34o1+1bP/T04MTqZfSWK8fjvc3USuVnWsS7Je2x2/QbOS66OII0Et7rO1+N3fxyGQAtl5551uuFTk9eRy16qYHe8NJQiHbbAD3gkfMRZP3fiYb3rPbrdA6UrZZUkaZB53Bg5mzTfmQLPpANJ8GEyQ/w3HTnNK/mQ4c/R0AhJvygSXgVrPwyPb8mz8/IPLOEG9FIfPR+235+QzFNxvDJEghxbCqPgitXYgRKjrMc/J95hzRyEjY1IUmCm+/DXbTXn0URYHANevwu2HVHnTH+82Z8LRNrA7RxocEHww0Apej4iVSoqsOuuxT8RWb1xVV+oTIAXrqTKVb8QYT4GWIhVJKPocSQj311wjhlti0/TLa2KT0xOI7aPNFT4wsLnZ5yXeQOMeZWkdeoOSWxpFPbOp1j83nuZZ4Y02HtZue2dF3bP5DdkqZycrTNVKywh86ODHt2N//+m85Cq5shXCaVxadbF4cCMbS6NXp9cdKI6LD89NHh01Rtjd7sVh8qHFqiWuolvH7XmnHldyTRafOczbFBzJiDQ6Nc4K4Uk+bt+QyFSL/S6WRaGLkYyxkCXweDwT1At91349sucqrilJg31ViH7DTU64fW3UvdqBm5Dhug5lhJc5c4d2TKsX9kni4MvKcMBHS2N7gLBzD5XgLawdyWMZcVtc3NriqSAi7zveCKji2j6vN4K4UY1Yp2baW3fVjaoI04qdZ04Ddi7tFUGzvW08afNr3t2qOfuvd3P+q3mlXyjsAlbAmfw9WlYPV3d+Qh8hoRmSlIKiQecgwkN4CI0tf81Kk7gMN7Sfd+mfDJb//3NbvZDRyJYZ+Di3iZ4aSbf+0/l+l0JQz5c6rWnYcN9WJ0vuLb53PkTvrcl/S89fwP/NqZL9DEa/8LFvts75YNgOMsw0hVB0azyxM7kOJ4ktTLZH3d43fjN9f7sHtokx6LcIG9lV0OyYf0clrQHxl1kHPsBO8vD5ZyI1MCtapKgsfSKtLVej//jQ4vcVL9YH35V9hECbuYD0yvN6kaa0FZqaxBR/U5YgD44tXekZSV4yKOHIDN3ckaorrgc3GR8st/9AJwmIAsCrG76AXcK/44fUxIx4ATK0M1jUhs8Ww4wnPEs4PPxQAAd/aM2w/6nFr6luqXHKjwPFuPcRQ/7DhoAv+8kwYvHBnWWhHpbUAMxJluEwAAAA==) 7.5% top/6% 100% no-repeat,url(data:image/webp;base64,UklGRkQSAABXRUJQVlA4WAoAAAAQAAAARwAAwwAAQUxQSGAHAAABoEZrmyFJejMrUbO2bdu2bdu2bdvo6bVt27bVY7OUGRHvObWdX1RVxOhfRECQJDduM5Ag85DkJCQAHvkA2pcEt7FGQWrsRgwnEuHgodQ+gDKOZMMLUhzLTKDOOxF5oTLe5Ak1dvmTPaETYe+ejjxoAmr/Me6QqfMORD6onC8ujdBRlSXeFpt/g5chClwQAK+Kd9Nono/IEe+xLpGxaya4Uu/KNHgyynClbJyK1BneqHdtnDbhq9fkB+V8ZB4EcCNLvcOMst3zxj70dWgfrEzo9qqEDT+lEnkAkSu2/UG0w4oDjwECD/xCzp+3gTP/ewhz0dB8vporYqzxGQU01W2uEil2Gm9kx/CZO3apablnf+iKIMLOpPFAIcV6EnU+gZK7G9eXUOx/uDOVYIUB9irOHjpXRi3wqTsizDtaLPjCqTJUPiRCRHuPKh6a+WMRQmcH/mNW7Nj/bhq4vPQwK15v/j/hgWrwA2/4CoAPaKrHXVaJm9mCJR6eouRQiQx1RojyGeOpPFARZvqANBJ9nCUCzNzfw2xD/eysiLyoMnJ+BIEXiv/Nh9gDqMlFkTjjXzsTvHqPxkgs4TD7RdJ4oABM9THr0o0Pz4/IVUfCm6xLahVEcIklMeXMG3acySnDqfygm8pMfLI9Vc7kLW+Vs/Owgcz98AufUHtkz33zd4qVgxOEzvhLZMy6gA9xBQ3HLYTYGT+Jd6pHZ0HkjN+Z+xrn+JE91lV2hJk/tcS307qKS2PMMYqGXsTbs/e3qNShGmZXLseznqC9wUxsmLNCPXFRc4yV1UCH7X+Wb3xp/3NWBaU49rKpEPgzr+JMjReU5qgXnp4Tkatx8XvNbJv9dMU7cpWRCyEInPVre7YHVRr8bq5FEgQu+5EH2THmFdHMu2dC5F4pDj8+ROjI2wU7G2qxShy6momf+UpDI/C5y3nLBf3ojzEW/4Q0xfNRlACX88zy+u+EToJNZLomeBVh5VekdVKTn+XHen2DV6EUuLqeMC4ztnVAl+tcEqcghbt1t7qUPX4Pd0ORc0ZLvtewa36UXK6TSmyOMlzxjoUtkcIbNfnKRO62oxEEXqz7Kx7gzf6BE1H2AjN6VyR+ZO+FKPCD55Zx5xas+3MOc2aHw/DR5sW5XwiARb5nw7qPxRGH9FD5uK8m4+1TIXDE+5Z2q3g5Irf7auS4wm3CgzjnvDHUMg+43Scm3/wR3FSOcVMzaV+v90BpjrukF2HalHKpo1H7Vt9R2/fRxX16PyJKHO4zfKBJkmC5m6+8+vK7N0afToalxzGT7MzD8yKMcebz79NQc+ARCF3FkyejD/CApmo0pWZ4a7vtviAtJD5eD5jh1+an3n+qKj9t09ZZHnWKuLa5FbDKT2L43R4BpltskUUXXWTJOcI4LGH7n6mL5BviXOZGMDuKfds6Z+piRir2HNJLrfudMPP54hyXib2hbipnotROz+nm+LwpVf625bxpiKnPlH6BH/0i/VJq/HHTtqxphK5Cz1GGH8wEuYqSBpI654PzYar2GljfYg/MFbsXwbHibUoLLbh+fBlpe5buygq1ZHc3xMznkIY2yTh4zzCI2nkXwqOHMackz66EjVog59CTUQrbe0Ww6Z8yim/MupadGi9Fn6BtA77O38wsO0oPXWCU9bPK9kfSAU/QpZWRf+bbsLGhlo9BayLtiMXsli1mxgcOlcsM81dnR9wZi3lof9uPrRuWFw1PO+SqghKukYuZNyx38P1pEHbKpZxrcSmWvJyfztUxBxMEOI6mRXI+ttZCHfVNS35I6taOAdshCTt6LFShaYoVza1RDjs8R1T6dMAI2g5Dfr9858PkIMZdHEIb6oIZUXLgwLfa40QZxcpxZYRuQoolPqa8QPFv5GpeL5zlNPGNGYdMi3Lk4lLGygPkQOmHBXrZs9BBwa7jjVzSc/49n/35+Hodr5PiamYt9AFjTN/Oxl1BiN1+l/xKXvC5WhvFkWuUk469Iwyx2M/CaeyP/W0VpEnckWdEWHWkuIJYe+GZkZZNwRevtCiCtKVHl8ppmia9J1qjGH0OHaaM+KLQMr1CrfjWwYdGLfi7OC0VHpcmSRphzZcsEe0vy6Wb/W5xgo3cMLtxBnvnjLHja/c9/PDtZyyDErDrIz3UukiVH64M9DCzWsBaxg+XRWzhrm//7PVrN3++/dH7745hlolGYeTh/xvCh+t2Q2iq3BFlC5+wljdF2EGhRRO1Vzh9CES4ppgUX7a9jVGN4jfWqim2n3etXi4yTHF4wVm0898Aj45o1XjrOs1cSIJCS97bHhbUea6F50e1iFFs3DFNsS3EWPKHhjHtQWVaOqv88ZFbgFBqTLPlrOZygTkMicgFA5i3QL3CG5HGgRhKTX9JD/NqJrr0k21u4gaaRgt+9qrdVkXZGrqssePbbGQFafDxJSw9oE90P3OlLUZOHxC3YOCCtITlNj6++DLVQrvFXLOcJN+SceDSKLXkaEtJhKlWWr4gK8+MwG6e+sw656kjqAp//3eDoOV5mDBuzeEBVlA4IL4KAABQLQCdASpIAMQAPjEWiEMiISEXKJVUIAMEsRukwYPIDK6cADNAF8AfgAjZ9g/mf4AdtZaLtH8g/a/8o/mGsv9K++3EUGe9O/cL97/U+qb5gf67dJz+r/8X1AfsB+uXs3/7f+ie5v9jPYA/kX9T/9vrK+w9+wHsAfxD+q+rF/yPYg/bb9w/gR/nH9w/9fWAf+j1AOwt/m/bb/jPxv8//LqJWNoNt1RP17v9NVzwPrhNAD86f7T2W/8jyH/U/sC/zj+pf9T1xvOO9iP9eEXMovKFud8vqrA+rnVMkpSs3/kBSQLbIZw7M4+xkf9hLOpOSuBpvZRufKn8EpqrF6LYG93+vbJZsFOibkU4pFhby7pzE5ZkPpnkl39O/np1RSJKJLwoHk2kyng1X7zDYfOLvo6pXv3qOG8ACleJ3J7mJt0LS1pjFHEOQF8IM9LSbEt7rSUc8NZcrJVSHL5E1eVaeQWNMrXn60lmYZwCgvmNkPn0FOwoQAD+8cf2OgugDEODGKQt4/O1djuEAYXTqAF2L7LqMDyWoEdBwFmRLHkJsLwMYI2CDv2hUCIat8tZnqvapqZKGcYNcvqSm3W9PtPzCd0M/D5uv/57528j9/kWxGSiFsSPouKonhezUW6U/YUVhhe0TlvTfpT9+18/zb1m6T9+a3gAP2uvn+Tr//l34eO4UicAcZOpAIqPMkJDttbF7FloODuwKXUAcqviCZmo6N/KTntL8OIlugdaERr+NxKufmtbe172HvKAG5JnmexqP+GZypcBlGuuzxtqOxcU5FoMWn+/KVcsjqL/4+PaNVJLMUOANSUhEvqpSTFcGqSzHTPW/em2F6fzqP/Dar43Nhpq4nTSh/VJkYR6mhN4wFfzm0KiRMRn9mhc6xIBfrcIM8kLfVR7b+s+gUdz9fKR9YdlsfNqBS//yFPbRYmHShUdKViAE8JYffpr38KvnPEaXT858mUvPu2Rt5iP1tLYOI7fzC4sdyJwrPdMBIA3816fkQqfRO5M8ANddMPc4MbvzXmph0i9A/+0YF74i9YXw/K7+arW0s1/2KhJ/L9AAOzgdzxZsLYkPjXlmwie4XCd36cJ7aIyVxlM248Q3VQAv75RYlpJtCJ0YWY4r/YrJy/gJlPUQKWCSSThvuQasfpVGFmsAo7leDx3/5RHriH+VluusGcjLynt1l6d78y1siBc/M8RsiSd8EF185/Fqjl5f2lr58LkF7ZoG1YZgHIzpU1p0LoA7tWHwI4HL6vr4tRTRm+famuvdE7/mJgXAb2coA7/80w4ygMEW2Ce5LopT7bdGHCSOs/N/JxzOSgfLivsJBGYcX7kLvVq994ycA1Eg/exNNTzt8iFtR9YYhw6xHyO0mabPTvHRazsiFvTFy2p5Kk/gCynOyts3fhL9R9O1XHQBx5dupBKY3ErWnF+dpov3qPeBp2ekvBrL6sg9SIPUXwfxzThmk6WsjrCKENnNjLmjF5fB8vxjO+LZVFztb0TDVTi8Kv0gwBMqqjJnOjJbXCRtYyAHpWt5i+10IVHtAd7XxbTmP/Ce5/7Em5KqhrpWpAyrm0WEX3LhUuDcdRhbE5BQ+nbrx3k6wPoNwAYbAvFoJziU3wiOxJ9UlGFzqUZ2/UB8wys3W55yWLUeFG9YBbOVc/d5IERv/1l/g/4A4dcmb3o9gC8U8Sz2C4+9OvrVhICq0kALqlBXOIiEdP8Cx5bjwpt6iifFbkcQVHnBj8qzs093959KEI/R5ROIzFsmJIRWWtbcBYMNURpTfMdd5EE89DcwR6x/2c1kxF7zJtpSe6TCziwiiYnOXh+VtxxHlNNme/AgJTV3ax/El2bEFP+yySSUh8fCKpP+IbVl8AXYmeMyZUB2qnexRJo02dQ/CIfEX0MjcZ+J4E9vE0Q32efKJf/SgO0n+tE4gNmboRkKrNoWMaG62XIo66ne7x6eL9meBJldDZSPqSDHUNLSAvPhhlmNoqDF03K7QBezOyA8c+CUNaNkmVsSL7DLwy5EPwBNTo89GOUzXy0ehQ//ndWi9KlxGYAepyBC3nz3NeRg+MNlJC+ZvdoQWINTKzXLp6wk2jIIeZjEFoCfR+XVff7haxSXnIQ6MV2+Qp96TJ+dHb6Sp3pcWGCwcspsMuK45od6wgoOwVOnXTo3nE/+BC/Wb6RiTVIwuwiDCPpIeagepxrO3ddhtbD3Y4iLNh8oD/50G14l+uP7Vs7PqzpbM3UqCPH7+FqIOAKEPYV4WVsuR5p4eQcu8NcP0BiA4mfpf0vmpqtrmkmfM7nAUXOO5MO7Zc6RpkrMt5r1HkfKRELiV68r3WT+XRZ/kl0rwdQ+CYrOk2+nu+cWHDpIuHAhTwHXgwOrbj3WVnbWwkAZ8QCy6j26sUzZ8XCSiXC3eBcOU9tfFFdnhRzl2DTl4Iw7/AdEE5IndFFXbblFafzLSka6lasG7x6UX1JGwyaEgIcXnlfJMFtT9xltlARYUpDSXCrG7w0NS2tC/aQ3o59r1WNi78Q/LKuec4/nOu+ACl+l0zy0qruXHHSi91xTR/djgd4kyomvaoIRpbSwXj1/Pip/bkR5YRG5wHJRWJLoYZOSj9YR10+AB2hUYPDg55BaVkXWDWlLK76PbiRE08/H/p1HrFYvB9ruuj9uJXtL8GKLz9XD/QIMQ6JQ2uYzxEtJ4zr8/D13G6ADtDace1PpzaRGLk1zrJTeJFmofJGXqozGM5qoZkaCulHzvo0BrEEJRfiXosX3aqVl5RegHNx51GKV4vTWyxnavibZh/5Q6G02AmkMhSELCrYNBJHPSOsUqAheZToMnr6eBAcM0sFKXvbkOHvGtMxV6EX3asnf+sH8SfWUo6zvHyLZEIJzvtshXoF4IdyODUh3SMoUDLq+VLVoay4qQ4T36Pz3/7lhBBwuvSSyP//V3mGQ7pkAXDV0rz+lvK6oVuHQextmDPls0yhwiJ4S0oz9kcAN7HaAnHwR/4m57sq8G4M/g+sADFtNBQhKQd+Z3KhZV1K+IJIj6441CJ5q5xrxQSaEDOuo+qwhFGJGDeI5WnMxdqp8VaaItOLhSKgN7VEeA68n5W5e6Gfls9zJ/ohYg+8Py2D8t+rivr73WnSa6Z2L4g0bBVEWdpU60QkPP3GzJUIuDGaN5DCWxvyYYF+573L6smYz5uv07lqvx19/gWZ2cIgW/GVo0MJwHNGeyuyE5H5EDbXF5p+nevfUgasEXPDYMAw1i42sk8OYRDM2PG3/xhYVn/VupHFL2jkWX0bFKt3921nGGFmdaF/F0H4u6VuOz+rev/Y5pNQd/sCNTuLQsl7GOmTSBc2feckV+o16TOfY6mMNhC0wrAr92Ka82VYNT14bpqP//9CiXxy7PaeXb5AQDvWORhPPcKXVSR0wV4sbCnRbCk9FkkCSRXdz1Kau4EF7FWQXFooz/hiiUGNFNomEFwja83W8a7pQP84nX5hvC8c/PyZEP7pT7+PjbPhAZnDnJvVg/lV4+GuGuYwPEgCpyEcSfyTBH23f/qnXP+FQn+fm1e3+/Uf5OUfK0fXMGnOgb5AQ/l/o13nX89P/Pz07/KZz7r4JrWzRB1VhXp53E+uKz1YltAoKNDtw0LzQlD/1jV6fDvrkqA9vscPOBtiA65XaoemPoBNQOw0odfjsuwA6Of9Lftcu5vPCC5LgAAAAA==) 92.5% top/6% 100% no-repeat,url(art/slat0.png) center top/100% 100% no-repeat;color:#362112;width:min(98%,460px);padding:12px 10%;flex:none}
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
#trailDuel button{touch-action:pan-x pan-y;cursor:pointer;font:600 17px 'Loadout Sans',sans-serif;min-height:44px;border:none;border-radius:36px;color:#fff2ce;background:#153b30;padding:7px 16px;margin:0;box-shadow:none}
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
#trailDuel.diagonal .arena{width:min(100%,570px);min-height:295px;background:none}
#trailDuel.diagonal .arena:before,#trailDuel.diagonal .arena:after{content:'';position:absolute;pointer-events:none;top:29%;width:95%;height:22%;background:radial-gradient(ellipse,#fffbe36b,transparent 68%);animation:valleyWind 11s ease-in-out infinite alternate}
#trailDuel.diagonal .arena:after{display:none}
@keyframes valleyWind{from{transform:translateX(-40%)}to{transform:translateX(40%)}}
@keyframes campGlow{to{opacity:.28;transform:scale(.8)}}
#trailDuel.diagonal .arena :is(.hero,.enemy){background:none;filter:none;aspect-ratio:1;height:auto;width:calc(min(45vw,21dvh,212px)*var(--size));translate:-50% calc(-1 * var(--foot));z-index:1}
#trailDuel.diagonal .arena :is(.hero,.enemy):before{content:'';position:absolute;left:11%;width:78%;height:15%;top:calc(var(--foot) + var(--shadow) - 8%);background:radial-gradient(ellipse,#190e07cf,transparent 70%)}
#trailDuel.diagonal .arena :is(.hero,.enemy)>div{height:100%;background:center bottom/contain no-repeat;animation:roadBreath 3s ease-in-out infinite alternate;transform-origin:50% 94%;filter:var(--shade) drop-shadow(0 0 9px var(--fire,transparent)) drop-shadow(0 0 8px var(--jade,transparent))}
#trailDuel.diagonal .hero{--shade:saturate(.7) contrast(.88) brightness(.95)}
#trailDuel.diagonal .enemy{--shade:saturate(.42) contrast(.9) brightness(.94)}
#trailDuel.diagonal .arena :is(.hero,.enemy):after{content:'';position:absolute;z-index:1;left:4%;width:92%;height:13%;top:calc(var(--foot) - 7%);background:radial-gradient(ellipse,#dfe3e4c4,#dfe3e45c 48%,transparent 71%);pointer-events:none}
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
#trailDuel.diagonal::before{background:linear-gradient(#10181c94,transparent 30%,#1a263010 65%,#16202b40)}
#trailDuel.diagonal .arena{min-height:310px}
#trailDuel.diagonal .arena :is(.hero,.enemy){width:calc(min(60vw,33dvh,330px)*var(--size))}
#trailDuel.diagonal .arena .hero{z-index:2}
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
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper{box-sizing:border-box!important;display:block!important;position:absolute!important;left:var(--duelEdge,20px)!important;top:calc(var(--duelTop,env(safe-area-inset-top,0px)) + 16px)!important;width:min(64%,256px)!important;height:auto!important;padding:15px 32px 16px!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;text-align:left!important;overflow:visible!important}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper h2,html body dialog#trailDuel#trailDuel.diagonal .status .paper h2{display:block!important;padding:0!important;margin:0 0 2px!important;text-align:left!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;color:#372417!important;font-size:clamp(12px,3.2vw,15px)!important;line-height:1.1!important}
html body dialog#trailDuel#trailDuel.diagonal .arena .hpLine,html body dialog#trailDuel#trailDuel.diagonal .status .pair>div{display:flex!important;align-items:center!important;gap:5px!important;width:100%!important;margin-top:2px!important;color:#372417!important;font-size:clamp(9.5px,2.4vw,11.5px)!important;line-height:1.1!important}
html body dialog#trailDuel#trailDuel.diagonal .status{position:absolute!important;right:var(--duelEdge,20px)!important;bottom:4%!important;left:auto!important;top:auto!important;width:min(58%,236px)!important;height:auto!important}
html body dialog#trailDuel#trailDuel.diagonal .status .paper{display:block!important;width:100%!important;box-sizing:border-box!important;padding:16px 30px 17px!important;margin:0!important;border:0!important;border-radius:0!important;text-align:left!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;gap:8px!important;box-sizing:border-box!important;width:min(calc(100% - 40px),340px)!important;margin:0 auto!important;padding:4px 0 0!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;text-align:center!important;background:none!important;background-image:none!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper::before{display:none!important;content:none!important}
html body dialog#trailDuel#trailDuel.diagonal:not(.playing,.settled) section.paper h3,html body dialog#trailDuel#trailDuel.diagonal:not(.playing,.settled) section.paper .track{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper h3{display:block!important;width:100%!important;padding:0!important;margin:0!important;text-align:center!important;color:#372417!important;font:400 clamp(16px,4.2vw,20px)/1.1 'Wukong Wei',Georgia!important}
html body dialog#trailDuel#trailDuel.diagonal .commands{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px 0!important;width:100%!important;margin:2px 0 0!important;align-items:center!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;width:100%!important;max-width:none!important;min-height:40px!important;height:auto!important;margin:0!important;padding:6px 10px!important;border:0!important;border-image:none!important;border-radius:0!important;background:none!important;color:#efe5cc!important;font:500 15px/1.1 'Loadout Sans',system-ui,sans-serif!important;text-shadow:0 1px 3px rgba(6,10,14,.85)!important;box-shadow:none!important;filter:none!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button:is(.tap,.parry){grid-column:1/-1!important;min-height:54px!important;padding:10px 24px!important;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;color:#fff7e2!important;font:400 22px/1 'Wukong Wei',Georgia,serif!important;letter-spacing:.05em!important;text-transform:uppercase!important;text-shadow:0 1px 3px #4c1109!important}
html body dialog#trailDuel#trailDuel.diagonal:not(.is-guard) .commands button.parry{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal.is-guard .commands button.tap{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button.burst{color:#d8e8dc!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button.burst:before{content:'';width:16px;height:16px;flex:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2388c9a5' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M12 3a9 9 0 1 0 9 9 6 6 0 1 1-6-6 3 3 0 1 1-3 3'/%3E%3C/svg%3E") center/contain no-repeat}
html body dialog#trailDuel#trailDuel.diagonal .commands button.burst:enabled{color:#a8f7cf!important;text-shadow:0 0 10px rgba(104,230,170,.65)!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button.back{border-left:1px solid rgba(235,224,200,.28)!important;color:#dfd5be!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button.back:before{content:'';width:15px;height:15px;flex:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23dfd5be' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 10l5-5-5-5'/%3E%3Cpath d='M4 20v-7a4 4 0 0 1 4-4h12'/%3E%3C/svg%3E") center/contain no-repeat}
html body dialog#trailDuel#trailDuel.diagonal .commands button[hidden]{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal.settled .track{display:none!important}
html body dialog#trailDuel#trailDuel.diagonal::after{content:none!important}
/* the shade lies behind the words and buttons only, never over Wukong and his bar (Hayden, 2027-01-01) */
html body dialog#trailDuel#trailDuel.diagonal section.paper::before{content:''!important;display:block!important;position:absolute!important;inset:-16px -60px -80px!important;width:auto!important;height:auto!important;z-index:-1!important;pointer-events:none!important;background:linear-gradient(#17222a00,#141d24e0 26px,#0e151bf7 90px)!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper{position:relative!important;z-index:4!important;padding:8px 0 0!important}
html body dialog#trailDuel#trailDuel.diagonal section.paper h3{color:#f5ebd2!important;font:400 clamp(18px,4.8vw,22px)/1.1 'Wukong Wei',Georgia,serif!important;letter-spacing:.04em!important;text-transform:uppercase!important;text-shadow:0 2px 8px rgba(6,10,14,.9)!important}
html body dialog#trailDuel#trailDuel.diagonal .commands button:disabled{opacity:.44!important;filter:grayscale(.25)!important;box-shadow:none!important}
/* Hand-torn aged parchment title cards for Enemy (top-left) and Wukong (mid-right) */
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper,
html body dialog#trailDuel#trailDuel.diagonal .status .paper{
  background:url(art/spirit-road/duel-tag.png) center/100% 100% no-repeat!important;
  background-color:transparent!important;
  clip-path:none!important;
  filter:drop-shadow(0 4px 10px rgba(8,14,20,.52))!important;
  padding:13px 22px 14px 20px!important;
}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper::before{
  content:'';position:absolute;left:9px;top:9px;bottom:9px;width:3px;border-radius:2px;
  background:linear-gradient(#9b6e3f,#c69c65,#7c542b);opacity:.72;pointer-events:none;
}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper{padding-left:22px!important;width:min(66%,256px)!important}
html body dialog#trailDuel#trailDuel.diagonal .status .paper{padding:13px 20px 14px 18px!important}
html body dialog#trailDuel#trailDuel.diagonal .arena header.paper h2,
html body dialog#trailDuel#trailDuel.diagonal .status .paper h2{
  color:#261b12!important;font:400 clamp(14px,3.8vw,18px)/1.1 'Wukong Wei',Georgia,serif!important;
  letter-spacing:.03em!important;text-transform:uppercase!important;margin:0 0 5px!important;
}
html body dialog#trailDuel#trailDuel.diagonal .gauge{
  height:8px!important;border:1.2px solid #59412b!important;border-radius:999px!important;
  background:#d8caa9!important;padding:0!important;overflow:hidden!important;
}
html body dialog#trailDuel#trailDuel.diagonal .gauge i{background:linear-gradient(90deg,#9c2c23,#c44233)!important}
html body dialog#trailDuel#trailDuel.diagonal .gauge i.q{background:linear-gradient(90deg,#477861,#6da387)!important}
/* Sleek minimalist timing track with sage-jade zone and bright-gold needle */
html body dialog#trailDuel#trailDuel.diagonal .track{display:block!important;width:100%!important;max-width:none!important;height:38px!important;margin:2px 0 4px!important;padding:0!important;border:0!important;border-image:none!important;background:none!important;box-shadow:none!important}
html body dialog#trailDuel#trailDuel.diagonal .track:before{inset:14px 0!important;background:rgba(15,22,28,.82)!important;border-radius:999px!important;box-shadow:0 0 0 1.4px #dfd3b8,0 2px 8px rgba(0,0,0,.5)!important}
html body dialog#trailDuel#trailDuel.diagonal .track span{top:14px!important;height:10px!important;border-radius:999px!important;background:linear-gradient(90deg,#a66f24,#deb056,#a66f24)!important}
html body dialog#trailDuel#trailDuel.diagonal .track.guard span{background:linear-gradient(90deg,#598169,#89b497,#598169)!important}
html body dialog#trailDuel#trailDuel.diagonal .track em{background:#f7f1db!important;box-shadow:0 0 8px 2px rgba(255,244,205,.85)!important}
html body dialog#trailDuel#trailDuel.diagonal .track i{top:4px!important;height:30px!important;width:3.5px!important;border-radius:999px!important;background:#fff4c2!important;box-shadow:0 0 10px 3px rgba(255,224,132,.9)!important}
`
  document.head.append(roadStyle)
  // Chest lock only. The duels' foes and numbers are in spirit-duel.js.
  const duelRegions=[
    {name:'Camp Chieftain',hp:100,atk:32,ms:2200,width:.32,positions:[.5],pace:[1],tile:'0% 0%'},
    {name:'Stone Guardian',hp:108,atk:34,ms:2100,width:.29,positions:[.42,.62,.36],pace:[1,.94,1.07],tile:'100% 100%'},
    {name:'Thunder General',hp:114,atk:36,ms:1950,width:.27,positions:[.65,.38,.55],pace:[1,1.1,.94],tile:'0% 100%'},
    {name:'Heavenly Marshal',hp:122,atk:38,ms:1900,width:.26,positions:[.44,.63,.31,.5],pace:[1,1.09,1.16],tile:'100% 0%'}
  ]
  // WV_COURT
  // WV_DIAGONAL — x and y measure foot position in the arena, shadow is relative to sprite height.
  const battleStage={
    scenes:['art/spirit-road/duel-mountain.webp','art/spirit-road/duel-lake.webp'],   // one for each road
    hero:{src:'art/home-wukong.webp',x:25,y:95,scale:100,shadow:0,foot:95},
    enemy:{src:'art/mob-camp-chieftain.webp',x:67,y:69,scale:82,shadow:0,foot:90}
  }
  // Wukong in a duel: his own fight pictures from the map, made sharp and big by tools/make-duel-wukong.py (it prints cell and foot).
  // tall = his height as a share of the picture's box. Pictures by number, four to a row:
  // 0 fists up, 2 lunging (small form), 3 winding up, 4 and 5 punches, 6 guard, 7 leap, 8 down on the ground, 9 run, 10 and 11 hurt, 12 to 15 falling.
  const FIGHTERS=['awakening','infant','disciple','warrior','monkeyking'].map((name,i)=>({src:'spirit-road/wukong-'+name,rows:4,body:440,
    cell:[[723,470],[517,480],[510,475],[508,475],[557,549]][i],foot:[[.572,.960],[.531,.967],[.538,.967],[.533,.967],[.512,.971]][i],tall:[.82,1,1.02,1.04,1.02][i],
    idle:i?0:3,guard:i?6:2,fall:i?[[11,130],[12,260],[13,260],[14,260],[15,0]]:[[11,260],[12,320],[13,260],[14,0]]}))
  const HERO_MOVES={                                // [picture, milliseconds]; the last one before he stands again
    punch:[[[3,60],[4,330]],[[3,60],[5,330]]],burst:[[7,240],[5,430]],burstBig:[[7,260],[8,480]],deflect:[[6,260]],riposte:[[4,260]],hurt:[[10,170],[11,260]]}
  const HERO_STEP={far:58,up:-50,ms:470}            // how far he steps in for a punch, in percent of his box
  const HERO_DOWN='translate(9%,-30%)'              // where he lies when he loses: clear of his name plate
  const fighter=()=>FIGHTERS[Math.max(0,Math.min(4,typeof stage==='number'?stage:0))]
  const warmed=new Set()
  function warmFighter(){const src='art/'+fighter().src+'.webp';if(!warmed.has(src)){warmed.add(src);new Image().src=src}}
  // The spirit of a duel: the painted sheet of a map enemy (`look` in spirit-duel.js), standing on the spot of `battleStage.enemy`.
  // He breathes, winds up on his turn, strikes, and flinches when hit.
  const SPIRIT_TALL=.756      // height of a spirit with tall 1, as a share of the picture's box
  function spiritPose(look,spot=battleStage.enemy,share=SPIRIT_TALL){
    const el=document.createElement('div'),h=share*look.tall*look.cell[1]/look.body*100,w=h*look.cell[0]/look.cell[1],[fx,fy]=look.foot
    el.style.cssText='position:absolute;width:'+w+'%;height:'+h+'%;left:'+(50-fx*w)+'%;top:'+(spot.foot-fy*h)+'%;background-size:400% '+look.rows*100+'%;transform-origin:'+fx*100+'% '+fy*100+'%'
    el.style.backgroundImage='url(art/'+(spot===battleStage.hero?'':'mob-')+look.src+'.webp)'
    let set=look,now='idle',step=0,until=0,back='idle',timer,later=0
    const frame=n=>{el.style.backgroundPosition=n%4/3*100+'% '+Math.floor(n/4)/(look.rows-1)*100+'%';el.dataset.pose=now}
    function draw(){
      if(until===Infinity)return                                                   // a row of pictures is playing
      if(until&&performance.now()>=until){until=0;now=back;step=0}
      const f=set[now];frame(Array.isArray(f)?f[step++%f.length]:f)
    }
    draw();timer=setInterval(()=>{if(!document.hidden)draw()},210)
    return {el,
      hold(p){back=p;if(!until){now=p;step=0;draw()}},                               // until told otherwise
      flash(p,ms){now=p;until=performance.now()+ms;step=0;draw()},                   // for a moment
      rage(){if(look.rage)set=look.rage;el.parentNode?.style.setProperty('--fire','#ff4a26b0');draw()},
      play(list,stay){                                                              // a row of [picture, ms]; stay: keeps the last one
        clearTimeout(later);until=Infinity;const go=i=>{if(i>=list.length){until=0;now=back;return draw()}frame(list[i][0]);if(!stay||i<list.length-1)later=setTimeout(()=>go(i+1),list[i][1])};go(0)},
      stop(){clearInterval(timer);clearTimeout(later)}}
  }
  // The chest's lock and the cliff path: the games are in spirit-trials.js, what they pay is here.
  function roadTrial(ev){
    const cliff=ev.kind===5,valid=()=>s.road.flags.some(x=>x.id===ev.id)
    const box=SpiritTrials.open({kind:cliff?'cliff':'lock',art:under(ev.at)?'lake-3':'',name:tale(ev)[0],level:Math.min(2,Math.floor(ev.at/25000)),rested:WVHealthPower.rested(),valid,win(){
      if(!valid())return {title:'Already done',text:'This discovery is behind you.'}
      const r=copyRoad(),award=cliff?VowFocus.award(10):0
      finish(r,ev)
      if(cliff){r.xp=(r.xp||0)+award;r.qi=(r.qiDay===key()?r.qi||0:0)+award;r.qiDay=key()}
      const text=cliff?'+'+award+' XP · +'+award+' Qi today':'+15 Fortune'
      active=0;message=(cliff?'Cliff path crossed · ':'Cache opened · ')+text
      if(!save({...s,road:r})){message='';return {title:'Storage full',text:'Could not save. Your discovery remains.'}}
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
      if(cliff)window.dispatchEvent(new Event('wv:roadAward'))
      return {title:cliff?'Safely across':'The chest is open',text}
    }})
    box?.addEventListener('close',()=>panel.querySelector('[data-fight]')?.focus({preventScroll:true}))
  }
  // `mirror` ({weak, won}): the duel at Home against the Six-Eared Macaque (mirror.js). Same screen, but it leaves the road alone.
  // `story`: a spirit of the road's story by name (spirit-story.js). He guards the Reed Crossing, so his fight wins that seal if it is still open.
  function ambush(mirror,story){
    const ev=mirror||story?null:selected(),kind=ev?.kind||1,index=s.won,cache=kind===3
    if(kind===2||(!mirror&&!story&&!ev&&index>=found())||document.getElementById('trailDuel'))return
    if(!mirror&&!story&&!ev&&index===FERRY&&storyAt()<FERRY_BEAT){if(reached())return goStory();message='The old ferryman is not at the crossing now. Look again tomorrow.';return draw()}
    if((cache||kind===5)&&window.SpiritTrials)return roadTrial(ev)
    const steps=mirror?total():story?stops[FERRY][0]:ev?.at||stops[index][0],deep=!mirror&&under(steps)
    const region=deep?kind===4||steps>=ROAD*1.5?5:4:kind===4?3:Math.min(2,Math.floor(steps/25000))
    const cfg={...duelRegions[Math.min(3,region)]}
    // Duel rules, foes and numbers: spirit-duel.js. The cfg above is only the chest's now.
    const rules=window.SpiritDuel,attack=(WVHealthPower.workout()?1.15:1)*(s.road.blessing==='fire'?1.2:1)
    // Which spirit comes is drawn once and kept with the encounter (`foe`, or `sealFoe` for a seal's guardian), so opening it again,
    // or after a defeat, brings the same one. `met` = who came lately, so nobody comes twice in a row. Nothing saved: still a duel.
    const sounds=window.DuelSounds,kept0=ev?ev.foe:s.road.sealFoe?.at===index?s.road.sealFoe.who:null
    const who=story||(cache||mirror?null:rules.fits(region).includes(kept0)?kept0:rules.draw(region,s.road.met))
    if(who&&!story&&who!==kept0){
      const r=copyRoad(),mine=r.flags.find(x=>x.id===ev?.id)
      if(mine)mine.foe=who;else r.sealFoe={at:index,who}
      r.met=[who,...(r.met||[])].slice(0,rules.NOT_AGAIN)
      save({...s,road:r})
    }
    const rival=cache?null:mirror?rules.mirror(region,attack,mirror.weak):rules.foe(region,who,attack),pose=cache?null:spiritPose(rival.look)
    const me=cache?null:spiritPose(fighter(),battleStage.hero,1);let punches=0
    if(rival)cfg.name=rival.name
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
      enemy.style.backgroundImage='url(art/spirit-road/'+(deep?'lake-':'dusk-')+kind+'.webp)'
    }else{
      d.classList.add('diagonal')
      const arena=q('.arena'),head=q('header'),panel=q('section'),pair=q('.pair')
      const bg=new Image()
      bg.className='scene';bg.alt='';// WV_SCENE_RECOVERY
      bg.onerror=()=>{bg.onerror=null;bg.src='art/spirit-road/'+(deep?'lake':'dusk')+'.webp'}
      bg.src=battleStage.scenes[Number(deep)]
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
      parry.className='parry';parry.textContent='Deflect';parry.onclick=()=>{if(guard)duelTap()}
      buttons.append(hit,parry,burst,exit)
      for(const [el,c] of [[hero,battleStage.hero],[enemy,battleStage.enemy]]){
        el.style.cssText='left:'+c.x+'%;top:'+c.y+'%;--foot:'+c.foot+'%;--shadow:'+c.shadow+'%;--size:'+c.scale/100
        if(el===enemy){el.append(pose.el);if(rival.look.shade)el.style.setProperty('--shade',rival.look.shade);if(rival.look.float&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate?.([{translate:'0 0'},{translate:'0 -3.5%'}],{duration:1700,iterations:Infinity,direction:'alternate',easing:'ease-in-out',composite:'add'});continue}
        el.append(me.el)
        const sheet=new Image()                       // no net and never loaded: the old still picture
        sheet.onerror=()=>{const img=document.createElement('div');img.style.backgroundImage='url('+c.src+')';me.stop();me.el.replaceWith(img)}
        sheet.src='art/'+fighter().src+'.webp'
      }
    }
    const focus=VowFocus.rate(),today=db.days[key()],due=dueVows()
    const rusty=!cache&&focus<=0&&!today?.done?.length&&WukongHabitProgression.getDailyAura(db.days,key).id==='rusty'
    const kept=due.length&&due.every(v=>today?.done?.includes(v.title))
    const fit=!cache&&WVHealthPower.workout(),rest=WVHealthPower.rested(),gift=!cache&&!mirror&&s.road.blessing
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
    const width=cfg.width*(cache?1:.69)*(rest?1.16:1),max=cache?3:100+(gift==='life'?20:0),cap=cache?3:rival.hp
    let hp=max,foe=cap,qi=cache?0:Number(!!kept)+Number(focus>0)+(gift==='water'?2:0)
    let turn=0,guard=false,raf,timer,locked=true,over=false,last,elapsed,pos,center
    let won=false,swing=null,blow=0,blows=0,clean=true,flawless=true,anger=0,back=false,combo=false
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
        const live=!locked||combo // buttons stay lit between two blows of one combo
        parry.disabled=!live||!guard;hit.disabled=!live||guard;bar.disabled=!live
        burst.disabled=locked||guard||qi<6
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
      if(!cache){d.classList.remove('is-guard');d.classList.add('settled');burst.hidden=parry.hidden=true;q('.pair').hidden=false}
      hit.disabled=false;hit.textContent=mirror?'Return home':'Return to trail';hit.onclick=()=>d.close()
    }
    function win(){
      if(mirror){finishDuel('Victory','Your place is yours again');window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}));won=true;return}
      const r=copyRoad(),seal=!cache&&index<found()&&(!story||index===FERRY),award=cache?0:VowFocus.award(10)
      if(ev)finish(r,ev)
      if(!cache){
        r.xp=(r.xp||0)+award
        r.qi=(r.qiDay===key()?r.qi||0:0)+award
        r.qiDay=key()
      }
      const summary=cache?'Cache opened · +15 Fortune':'+'+award+' XP · +'+award+' Qi today'+(seal?' · '+stops[index][3]:'')+(kind===4?' · +30 Fortune':'')
      if(story)r.tale=Math.max(r.tale||0,FERRY_BEAT)
      active=0;message=summary
      if(!save({...s,road:r,won:index+Number(seal),armed:seal?false:s.armed})){
        message=''
        return finishDuel('Storage full','Could not save. Your discovery remains.')
      }
      finishDuel('Victory',summary);won=true
      if(story)hit.textContent='Go to him'
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:'relief'}))
      if(!cache)window.dispatchEvent(new Event('wv:roadAward'))
    }
    // One turn of a duel: Wukong strikes once, then the foe answers with a row of blows.
    function duelTurn(){
      if(!valid())return d.close()
      if(blow>=blows){
        guard=turn%2===1;blow=0;blows=guard?rules.blows(rival,anger):1
        clean=flawless=true;back=false
      }
      d.classList.add('playing');d.classList.remove('feedback');d.classList.toggle('is-guard',guard)
      pose.hold(guard?'wind':'idle');me.hold(guard?'guard':'idle');if(guard)sounds?.swing()
      swing=rules.swing(rival,{guard,ph:anger,round:turn>>1,back,rested:rest,rusty})
      if(guard)back=!back
      const zone=q('.track span'),needle=q('.track i')
      bar.hidden=false;bar.classList.toggle('guard',guard)
      zone.style.width=swing.width*100+'%'
      q('.track em').style.width=100*swing.bright/swing.width+'%'
      q('h3').textContent=!guard?'Strike':blows>1?'Deflect '+(blow+1)+' of '+blows:'Deflect'
      hit.textContent='Strike';hit.onclick=bar.onclick=()=>duelTap()
      elapsed=-rules.LEAD;last=null;locked=false;combo=false;paint()
      function move(t){
        if(locked||!d.open)return
        if(last!==null&&!document.hidden)elapsed+=Math.min(t-last,75)
        last=t
        const at=swing.read(Math.max(0,elapsed))
        needle.style.left=at.needle*100+'%';zone.style.left=at.zone*100+'%'
        if(elapsed>=swing.end)return duelTap(false,true)
        raf=requestAnimationFrame(move)
      }
      move(performance.now())
    }
    function strikeFx(guard,hurt,dealt,good,power){
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const fx=(el,frames)=>el.animate?.(frames,{duration:420,easing:'ease-out'})
        const actor=guard?enemy:hero
        if(me&&actor===hero){                          // he steps in, hits, and steps back; for the Qi Burst he jumps
          const near='translate('+HERO_STEP.far+'%,'+HERO_STEP.up+'%) scale(.9)'
          hero.animate?.([{},...(power?[{transform:'translate('+HERO_STEP.far*.6+'%,'+(HERO_STEP.up-34)+'%) scale(.96)',offset:.3}]:[]),{transform:near,offset:power?.42:.2},{transform:near,offset:.68},{}],{duration:HERO_STEP.ms*(power?1.6:1),easing:'ease-out'})
        }else fx(actor,[{}, {transform:actor===hero?'translate(23%,-16%)':'translate(-23%,16%)'},{}])
        if(!cache&&guard&&good)fx(hero,[{},{filter:'brightness(1.7) drop-shadow(0 0 18px #78ffda)'},{}])
        if(!cache&&hurt)fx(q('.scene'),[{},{filter:'brightness(.62) contrast(1.15)'},{}])
        if(hurt){
          fx(hero,[{},{transform:'translateX(-7px)',filter:'brightness(1.35) drop-shadow(0 0 12px #a8322a)'},{transform:'translateX(5px)'},{}])
          fx(d,[{},{boxShadow:'inset 0 0 80px #cb241dce'},{}])
        }else if(dealt||good)fx(dealt?enemy:hero,[{},{filter:'brightness(1.6) drop-shadow(0 0 18px '+(guard?'#79ffdb':'#ffd369')+')'},{}])
      }
    }
    function duelTap(power,timeout){
      if(locked||over||(power?guard||qi<6:elapsed<0))return
      if(!valid())return d.close()
      const grade=power||timeout?'':swing.judge(elapsed),perfect=grade==='perfect'
      let dealt=0,hurt=0,label
      if(power){qi=0;dealt=rules.BURST*attack;label='Spirit Strike'}
      else if(guard){
        clean=clean&&!!grade;flawless=flawless&&perfect
        if(!grade)hurt=rival.atk;else if(perfect)dealt=rules.RIPOSTE
        label=perfect?'Perfect deflect':grade?'Deflected':'Guard broken'
      }else{
        if(grade){qi+=perfect?2:1;dealt=(perfect?rules.PERFECT_STRIKE:rules.STRIKE)*attack}
        else hurt=rival.counter
        label=perfect?'Perfect strike':grade?'Good strike':'Missed'
      }
      blow++
      const ended=blow>=blows
      if(guard&&ended&&clean)qi+=flawless?2:1
      stop();combo=guard&&!ended
      dealt=Math.round(dealt);hurt=Math.round(hurt*(rusty?rules.RUSTY_HURT:1))
      hp=Math.max(0,hp-hurt);foe=Math.max(0,foe-dealt);qi=Math.min(qi,6)
      if(!foe||!hp)combo=false
      paint()
      d.classList.add('feedback')
      const angrier=foe>0&&hp>0&&ended&&rules.phase(rival,foe)>anger
      if(angrier)anger=rules.phase(rival,foe)
      info.textContent=label+(hurt?' · −'+hurt+' HP':dealt?' · '+dealt+' damage':'')+(angrier?' · He is angry now':'')
      // The line above the bar is the one the screen shows while playing.
      q('h3').textContent=angrier?'He is angry now':hurt?label+' · −'+hurt+' HP':label
      window.dispatchEvent(new CustomEvent('vow:tap',{detail:guard?'dodge':'slam'}))
      strikeFx(guard,hurt,dealt,!!grade,power)
      if(!hp){me.play(fighter().fall,true);hero.animate?.([{},{transform:HERO_DOWN}],{duration:700,easing:'ease-out',fill:'forwards'})}
      else if(power)me.play(fighter()===FIGHTERS[0]?HERO_MOVES.burst:HERO_MOVES.burstBig)
      else if(hurt&&guard)me.play(HERO_MOVES.hurt)
      else if(guard)me.play(dealt?HERO_MOVES.riposte:HERO_MOVES.deflect)
      else me.play(hurt?[...HERO_MOVES.punch[0],...HERO_MOVES.hurt]:HERO_MOVES.punch[punches++%2])
      if(!foe||!hp)me.hold('idle')
      pose.hold('idle')
      if(guard||hurt)pose.flash('strike',guard&&dealt?170:380);else pose.flash('hurt',420)
      if(guard&&dealt)setTimeout(()=>pose.flash('hurt',300),170)
      if(sounds){
        if(power)sounds.burst(!foe);else if(guard)grade?sounds.deflect(perfect,!foe):sounds.hurt(!hp)
        else grade?sounds.strike(perfect,!foe):sounds.miss(!hp)
        if(angrier)sounds.rage();else if(!foe)sounds.win();else if(!hp)sounds.lose()
      }
      if(angrier)setTimeout(()=>pose.rage(),420)
      if(!foe&&story){pose.play([[4,500],[7,0]],true);enemy.style.setProperty('--fire','#0000');return win()}   // he falls to his knees and stays
      if(!foe){enemy.animate?.([{},{opacity:0,filter:'brightness(2) blur(6px)'}],{duration:900,delay:380,fill:'forwards',easing:'ease-in'});return win()}
      if(!hp)return finishDuel('Driven back',mirror?'You lost nothing · Face him again any time':'Discovery saved · No rewards this time')
      if(ended)turn++
      timer=setTimeout(next,combo?rules.COMBO_PAUSE:angrier?rules.PHASE_PAUSE:rules.PAUSE)
    }
    // A duel is judged when the finger lands, not when it lifts. The click that follows is dropped.
    let landed=false
    if(!cache){
      const strike=e=>{
        landed=swing!==null&&!over
        if(landed&&e.isPrimary!==false&&!e.button&&(e.currentTarget===bar||(e.currentTarget===parry)===guard))duelTap()
      }
      for(const b of [hit,parry,bar])b.addEventListener('pointerdown',strike)
      for(const b of [burst,exit])b.addEventListener('pointerdown',()=>{landed=false})
      d.addEventListener('click',e=>{
        if(landed&&e.detail){e.stopPropagation();e.preventDefault()}
        landed=false
      },true)
    }
    function next(){
      if(!cache)return duelTurn()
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
      strikeFx(guard&&!power,hurt,dealt,good)
      turn++
      if(!foe)return win()
      if(!hp||(!cache&&turn>=10))return finishDuel('Driven back','Discovery saved · No rewards this time')
      timer=setTimeout(next,1800)
    }
    burst.onclick=()=>cache?score(true,false):duelTap(true)
    exit.onclick=()=>!cache?d.close():finishDuel('Retreated','Discovery saved · No rewards this time')
    d.oncancel=e=>{if(!over){e.preventDefault();exit.click()}}
    d.onclose=()=>{stop();pose?.stop();me?.stop();if(!cache)sounds?.close();d.remove();if(mirror){if(won)mirror.won()}else if(story){dared=!won;active=0;draw();if(won)goStory();else syncMap()}else panel.querySelector('[data-fight]')?.focus({preventScroll:true})}
    document.body.append(d);d.showModal()
    if(!cache)sounds?.open(kind===4?'omen':'road',rival.look.tall)
    paint();bar.hidden=true;hit.disabled=false
    q('h3').textContent=cache?'Three locks':mirror?'Mirror Duel':'Spirit Duel'
    info.textContent=cache?'Break three locks before three misses.':rival.say
    hit.onclick=()=>{
      if(!valid())return d.close()
      if(gift){
        const r=copyRoad();delete r.blessing
        if(!save({...s,road:r}))return d.close()
      }
      if(!cache){ // his habit first, then the first strike
        sounds?.begin()
        d.classList.add('playing');hit.disabled=true;q('h3').textContent=rival.say
        timer=setTimeout(next,rules.INTRO);return
      }
      next()
    }
  }
  window.MirrorDuel=m=>ambush(m)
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

  const map=document.createElement('div'),sheet=document.createElement('div'),questsSheet=document.createElement('div'),loreModal=document.createElement('div')
  map.id='wvRoadMap';sheet.id='wvRoadBook';sheet.hidden=true
  questsSheet.id='wvSpiritQuests';questsSheet.hidden=true
  loreModal.id='wvRoadLore';loreModal.hidden=true
  for(const page of [sheet,questsSheet,loreModal])page.setAttribute('role','tabpanel')
  loreModal.setAttribute('aria-label','Spirit Road Lore')
  map.innerHTML=`
    <div class="land"><i class="near"></i><canvas aria-hidden="true"></canvas><div class="traveller"><img alt="Wukong" src="art/home-wukong.webp"><span></span></div></div>
    <div class="hud"><div class="scroll">
    <button class="journal" title="Book of the road" aria-label="Open the book: journey, quests and lore"><svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg><i class="new" hidden></i></button>
    <strong></strong>
    <button class="wind" title="Wind sounds" aria-label="Wind sounds" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 9H13a3 3 0 1 0-3-3M3 13H19a2 2 0 1 0-2-2M5 17H13a2.5 2.5 0 1 1-2.5 2.5"/><path class="slash" d="M4 3L21 21"/></svg></button>
    <div class="distanceBar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
    <div class="badges"></div></div><button class="enter"></button>`
  // The book: one row of tabs over three pages. Quests stays away until easy-start.js shows companions.
  const tabs=document.createElement('div');tabs.id='wvRoadTabs';tabs.hidden=true
  tabs.innerHTML=`<div role="tablist" aria-label="Book of the road">${[['journey','Journey'],['quests','Quests'],['lore','Lore']].map(([k,n])=>`<button type="button" role="tab" data-tab="${k}">${n}<i class="new" hidden></i></button>`).join('')}</div><button type="button" class="shut" aria-label="Close the book">✕</button>`
  sheet.append(heading,frame,panel)
  loreModal.innerHTML=`
    <div class="rl-card" role="document">
      <div class="rl-head">
        <div class="rl-headTxt">
          <h2 id="v2RoadLoreTitle">The Unseen Road</h2>
        </div>
      </div>
      <p class="rl-intro" id="v2RoadLoreIntro"></p>
      <div class="rl-next" id="v2RoadLoreNext"></div>
      <div class="rl-secLabel" id="v2StoryLabel">The Story So Far</div>
      <div id="v2StoryBook"></div>
      <div class="rl-secLabel">The Six Seals (<span id="v2RoadLoreSeals">0 / 6</span>)</div>
      <div class="rl-list" id="v2RoadLoreList"></div>
      <button type="button" class="rl-done" id="v2RoadLoreSwap" style="margin-bottom:8px" hidden></button>
    </div>
  `
  questsSheet.innerHTML=`
    <div class="sq-head">
      <h2>Spirit Quests</h2>
      <p>Companions join Wukong on the mountain once you earn their trust. (<span id="v2CompCount">0 / 6</span>)</p>
    </div>
    <div class="sq-sectionLabel">Spirit Companions</div>
    <div class="v2-comp-featured" id="v2CompJadeCard">
      <div class="v2-comp-artWrap"><img id="v2JadeCardImg" src="art/companions/jade-rabbit.png" alt="Jade Rabbit"></div>
      <div class="v2-comp-meta">
        <div class="v2-comp-topLine">
          <b>Jade Rabbit</b>
          <span class="v2-comp-tag" id="v2JadeTag">0 / 10</span>
        </div>
        <div class="v2-comp-req">Complete 10 Focus sessions</div>
        <div class="v2-comp-bar"><i id="v2JadeBar"></i></div>
        <div class="v2-comp-skins" role="group" aria-label="Jade Rabbit looks">
          <button type="button" class="v2-comp-skinBtn active" data-skin="classic" aria-pressed="true">Classic</button>
          <button type="button" class="v2-comp-skinBtn" data-skin="hat" aria-pressed="false">Bamboo Hat</button>
        </div>
        <div class="v2-comp-foot">
          <small id="v2JadeProg">0 / 10 Focus sessions</small>
          <button type="button" class="v2-comp-btn" id="v2JadeToggleBtn">Locked</button>
        </div>
      </div>
    </div>
    <div class="v2-comp-featured" id="v2CompDragonCard">
      <div class="v2-comp-artWrap v2-comp-dragonArt"><img id="v2DragonCardImg" src="art/companions/jade-dragon.png" alt="Jade Dragon"></div>
      <div class="v2-comp-meta">
        <div class="v2-comp-topLine">
          <b>Jade Dragon</b>
          <span class="v2-comp-tag" id="v2DragonTag">0 / 30</span>
        </div>
        <div class="v2-comp-req">Complete 30 perfect days</div>
        <div class="v2-comp-bar"><i id="v2DragonBar"></i></div>
        <div class="v2-comp-skins" role="group" aria-label="Jade Dragon looks">
          <button type="button" class="v2-comp-skinBtn active" data-skin="classic" aria-pressed="true">Classic</button>
          <button type="button" class="v2-comp-skinBtn" data-skin="flaming" aria-pressed="false">Flaming</button>
        </div>
        <div class="v2-comp-foot">
          <small id="v2DragonProg">0 / 30 perfect days</small>
          <button type="button" class="v2-comp-btn" id="v2DragonToggleBtn">Locked</button>
        </div>
      </div>
    </div>
    <div class="sq-sectionLabel">More Companions</div>
    <div class="v2-comp-list" id="v2CompMoreList"></div>
  `
  box.append(map,sheet,questsSheet,loreModal,tabs)
  function renderRoadLore(){
    const n=total(),k=found(),road=leg(),first=road*EACH,last=first+EACH
    loreModal.querySelector('#v2RoadLoreTitle').textContent=road?'The Drowned Lake':'The Unseen Road'
    loreModal.querySelector('#v2RoadLoreIntro').textContent=road?'The gate at the Eastern Sea led down into the Underworld. The road goes on across a drowned lake, and your real steps still carry him. Six more seals lie on the way.':'The golden band tore half of Wukong’s soul loose. It woke on a cold road under a sky with no sun, and your real steps carry him on. Six seals lie on the way to the Eastern Sea.'
    const swap=loreModal.querySelector('#v2RoadLoreSwap');swap.hidden=!(open2()&&crossed)
    swap.textContent=lookBack?'Back to the Underworld':'Look back at the first road'
    const sealsEl=loreModal.querySelector('#v2RoadLoreSeals')
    if(sealsEl)sealsEl.textContent=`${Math.max(0,Math.min(EACH,s.won-first))} / ${EACH}`
    const nextBox=loreModal.querySelector('#v2RoadLoreNext')
    if(nextBox){
      const cur=s.won<last?stops[s.won]:null
      if(cur){
        const prevLimit=s.won>0?stops[s.won-1][0]:0
        const pct=Math.max(0,Math.min(100,Math.round(((n-prevLimit)/Math.max(1,cur[0]-prevLimit))*100)))
        const reached=k>s.won
        nextBox.innerHTML=`
          <div class="rl-nextTop"><span>${reached?'Waypoint Reached':'Next Waypoint'}</span><b>${fmt(Math.min(n,cur[0]))} / ${fmt(cur[0])} steps</b></div>
          <h4>${cur[1]}</h4>
          <p>${cur[2]}</p>
          <div class="rl-bar"><i style="width:${pct}%"></i></div>
        `
      }else{
        nextBox.innerHTML=`
          <div class="rl-nextTop"><span>${road?'Six Seals Won':'The First Road Is Behind You'}</span><b>${fmt(n)} steps</b></div>
          <h4>${road?'City of Darkness':'Eastern Sea Reached'}</h4>
          <p>${road?'Someone was here before him. The far gate stands open, and cold air blows in from the mountains beyond. Your steps still awaken new encounters and fortune.':'The last gate stands open. The road goes on, under the earth.'}</p>
        `
      }
    }
    // The Ferryman's Chapter I Lore Page: vignette, Black Vow crossed out in red, New Vow underneath, and the whole story on one screen!
    const read=SpiritStory.read(storyAt()),unlockedTalks=SpiritStory.talks(storyAt()),vowList=SpiritStory.vows(storyAt()),book=loreModal.querySelector('#v2StoryBook')
    const showChapter=read.length>0||unlockedTalks.length>0
    loreModal.querySelector('#v2StoryLabel').hidden=book.hidden=!showChapter
    book.replaceChildren()
    if(showChapter){
      const card=document.createElement('div');card.className='rl-chapter-page'
      const vow=vowList[0]
      const vowHtml=vow?`
        <div class="rl-vow-block">
          <div class="rl-vow-cap">Black Vow</div>
          <div class="rl-vow-old"><span>${vow.old}</span></div>
          <div class="rl-vow-cap">New Vow</div>
          <div class="rl-vow-new">${vow.now}</div>
        </div>
      `:`<div class="rl-vow-block rl-vow-pending"><div class="rl-vow-cap">Black Vow</div><div class="rl-vow-wait">Still bound in the mist…</div></div>`
      const storyHtml=read.map(pg=>`
        <div class="rl-story-sec">
          <div class="rl-story-pg">Page ${pg}</div>
          ${(SpiritStory.PAGES[pg]||[]).map(line=>`<p>${line}</p>`).join('')}
        </div>
      `).join('')
      const talksHtml=unlockedTalks.length?`
        <div class="rl-talks-row">
          ${unlockedTalks.map(t=>`<button type="button" class="rl-talk-chip" data-talk="${t.id}">${t.title}</button>`).join('')}
        </div>
      `:''
      card.innerHTML=`
        <div class="rl-chapter-art" aria-hidden="true">
          <div class="rl-chapter-bg"></div>
          <div class="rl-chapter-portrait"></div>
        </div>
        <div class="rl-chapter-kicker"><i class="rl-chop" aria-hidden="true">印</i><span>Chapter I</span></div>
        <h3 class="rl-chapter-title">The Ferryman</h3>
        <div class="rl-chapter-rule" aria-hidden="true"></div>
        ${vowHtml}
        <button type="button" class="rl-replay-btn" id="v2ReplayChapterBtn">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg>
          <span>Replay Chapter</span>
        </button>
        ${storyHtml?`<div class="rl-story-all">${storyHtml}</div>`:''}
        ${talksHtml}
      `
      card.querySelector('#v2ReplayChapterBtn').onclick=()=>{
        if(read.length)SpiritStory.pages(read)
        else if(unlockedTalks.length)SpiritStory.talk(unlockedTalks[0].id)
      }
      card.querySelectorAll('.rl-talk-chip').forEach(btn=>{
        btn.onclick=()=>SpiritStory.talk(btn.dataset.talk)
      })
      book.append(card)
    }
    const listEl=loreModal.querySelector('#v2RoadLoreList')
    if(listEl){
      listEl.innerHTML=stops.slice(first,last).map(([limit,name,clue,seal,verse],i)=>{
        const j=first+i,won=j<s.won,cur=j===s.won
        return `<div class="rl-row${won?' won':cur?' cur':''}">
          <div class="rl-rowTop">
            <b>${i+1}. ${name}</b>
            <span>${won?seal:fmt(limit)+' steps'}</span>
          </div>
          <p>${won?verse:cur?clue:'Still hidden in the mist.'}</p>
        </div>`
      }).join('')
    }
  }
  questsSheet.querySelector('#v2JadeToggleBtn').onclick=()=>{window.__wvToggleJadeCompanion?.()}
  questsSheet.querySelectorAll('#v2CompJadeCard .v2-comp-skinBtn').forEach(btn=>{
    btn.onclick=()=>{window.__wvSetJadeSkin?.(btn.dataset.skin)}
  })
  questsSheet.querySelector('#v2DragonToggleBtn').onclick=()=>{window.__wvToggleDragonCompanion?.()}
  questsSheet.querySelectorAll('#v2CompDragonCard .v2-comp-skinBtn').forEach(btn=>{
    btn.onclick=()=>{window.__wvSetDragonSkin?.(btn.dataset.skin)}
  })
  if(window.__wvSyncSpiritCompanions)window.__wvSyncSpiritCompanions()
  const el=sel=>map.querySelector(sel),land=el('.land'),canvas=el('canvas'),c=canvas.getContext('2d'),trav=el('.traveller'),enter=el('.enter'),wind=el('.wind')
  const nav=document.getElementById('v2Nav')
  const css=document.createElement('style')
  css.textContent=`
#v2Journey[data-page=trail]:has(#wvRoadMap){max-width:none!important;overflow:hidden!important;padding:0!important;background:#26303a!important}
#v2Journey[data-page=trail]:has(#wvRoadMap)>.wvTip{display:none!important}
#v2Journey[data-page=trail] #pilgrim:has(#wvRoadMap){position:absolute;inset:0;max-width:none!important;padding:0!important;margin:0!important}
#wvRoadMap{position:absolute;inset:0;isolation:isolate;overflow:hidden;--nav:calc(76px + env(safe-area-inset-bottom,0px));background:#26303a}
#wvRoadMap:before{content:'';position:absolute;inset:-5px;background:linear-gradient(#1a2430,#303c4c 26%,#515c66 82%,#1d2731)}
#wvRoadMap:before{z-index:-2}
/* Tilt (Hayden, 2026-12-31): the whole picture leans with its top held still, so what is near moves most and Wukong, lanterns and stops stay on
   the road. --over = how far the picture
   reaches past the screen, so no edge ever shows. The near cliffs and rocks (NAME-near.webp, tools/make-road-depth.py) move a little more. Mist: MIST_TILT in spirit-road.js. */
#wvRoadMap{--lean:.95deg;--slide:2px;--rise:3px;--near:5px;--over:calc(2px + 1.4vh);--roadArt:url(art/spirit-road/dusk-back.webp);--roadNear:url(art/spirit-road/dusk-near.webp)}
#wvRoadMap[data-leg='1']{--roadArt:url(art/spirit-road/lake-back.webp);--roadNear:url(art/spirit-road/lake-near.webp)}
#wvRoadMap[data-leg='1']:before{background:linear-gradient(#0d151f,#1d2a38 30%,#2a3846 60%,#111a25)}
#wvRoadMap .land{position:absolute;inset:var(--sky,90px) calc(var(--over)*-1) calc(var(--nav) + 65px)}
#wvRoadMap .land::before{content:"";position:absolute;inset:0;background:var(--roadArt) center/100% 100% no-repeat;-webkit-mask-image:linear-gradient(transparent,black 10%,black 79%,rgba(0,0,0,.86) 88%,transparent 100%);mask-image:linear-gradient(transparent,black 10%,black 79%,rgba(0,0,0,.86) 88%,transparent 100%)}
#wvRoadMap .near{position:absolute;inset:0;background:var(--roadNear) center/100% 100% no-repeat;pointer-events:none}
body:not([data-anim=off]):not([data-motion=off]) #wvRoadMap .land{transform-origin:50% 0;transform:translate3d(calc(var(--mx,0)*var(--slide)),calc(var(--my,0)*var(--rise)),0) skewX(calc(var(--mx,0)*var(--lean)));will-change:transform}
body:not([data-anim=off]):not([data-motion=off]) #wvRoadMap .near{--mx:inherit;--my:inherit;transform:translate3d(calc(var(--mx,0)*var(--near)),calc(var(--my,0)*var(--near)*.6),0);will-change:transform}
#wvRoadMap canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#wvRoadMap .hud{position:absolute;top:calc(var(--v2-top-pad,env(safe-area-inset-top,0px)) + 7px);width:min(98%,440px);left:50%;transform:translateX(-50%);text-align:center;pointer-events:none}
#wvRoadMap .scroll{position:relative;width:246px;height:48px;margin:0 auto;background:url(art/slat0.png) center top/100% 100% no-repeat;filter:drop-shadow(0 3px 4px #140e0c66);pointer-events:auto}
#v2Journey #pilgrim #wvRoadMap .scroll strong{position:absolute;left:88px;width:122px;top:14px;text-align:center;font:400 16.5px/1 'Wukong Wei',serif!important;color:#3f2215;white-space:nowrap}
#pilgrim #wvRoadMap .scroll button{position:absolute;top:1px;display:grid;place-items:center;margin:0;padding:0;background:none;color:#492b1b;width:44px;height:44px;min-height:44px;justify-content:center!important;align-content:center!important}
#pilgrim #wvRoadMap .scroll .journal{left:20px}#pilgrim #wvRoadMap .scroll .wind{left:208px}
#wvRoadMap .scroll svg{width:20px;height:20px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;fill:none}
#wvRoadMap .scroll .wind svg{width:17px;height:17px}
#pilgrim .new{position:absolute;top:8px;right:7px;width:9px;height:9px;box-sizing:content-box;border-radius:50% 45% 55% 50%;background:#b3261e;border:1.5px solid #f3e6c8}#pilgrim .new[hidden]{display:none!important}
#wvRoadMap .wind[aria-pressed=true] .slash{display:none}
#wvRoadMap .distanceBar{position:absolute;bottom:10.5px;left:112px;width:74px;height:3px;border-radius:8px;background:#5a412b;overflow:hidden}
#wvRoadMap .distanceBar i{display:block;height:100%;background:linear-gradient(90deg,#a77924,#ffe296);border-radius:8px}
#wvRoadMap .badges{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin-top:3px}
#wvRoadMap .badges span{border-radius:24px;color:#fff1ce;font-size:clamp(11px,3.25vw,14px);padding:4px 8px;border:1px solid #ffe2a380;box-shadow:0 1px 5px #15201344}
#wvRoadMap .badges svg{width:13px;height:13px;vertical-align:-2px;fill:currentColor}
#wvRoadMap .traveller{position:absolute;pointer-events:none;width:0;height:0}
#wvRoadMap .traveller img{display:block;position:absolute;width:var(--figure,48px);height:var(--figure,48px);object-fit:contain;max-width:none;left:0;bottom:0;filter:saturate(.72) contrast(.84) brightness(.96) drop-shadow(0 1px 2px #1a243088);transform:translate(-50%,var(--feet,3%))}
#wvRoadMap .traveller::after{content:'';position:absolute;left:-30px;top:-9px;width:60px;height:15px;background:radial-gradient(ellipse,#dfe3e4b0,#dfe3e455 50%,transparent 72%)}
#wvRoadMap .traveller span{position:absolute;top:7px;left:0;transform:translateX(-50%);white-space:nowrap;color:#352312;font-size:13px;font-weight:700;text-shadow:0 1px 2px #eef0ee;background:radial-gradient(ellipse,#e6e9e8f2 34%,#e6e9e8a0 55%,transparent 72%);padding:4px 22px}
#pilgrim #wvRoadMap .enter{position:absolute;bottom:var(--nav);width:max-content;max-width:92%;min-width:210px;min-height:50px;padding:12px 32px;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;left:50%;transform:translateX(-50%);font:400 18px/1.1 'Wukong Wei',Georgia,serif!important;color:#fff6de!important;text-shadow:0 1px 2px #4c1109!important}
#pilgrim #wvRoadMap .enter:disabled{opacity:.9;background:url(art/red-brush.webp) center/100% 100% no-repeat!important;color:#fff4d8!important;font-size:16px!important}
#pilgrim{--bookTop:calc(max(var(--v2-top-pad,0px) - 8px,env(safe-area-inset-top,0px) + 10px) + 49px)}
#pilgrim #wvRoadTabs{position:absolute;inset:0 0 auto;z-index:5;height:var(--bookTop);box-sizing:border-box;display:flex;align-items:flex-end;gap:4px;padding:0 max(10px,calc(50% - 208px));border-bottom:2px solid #6b4526;background:url(art/menu-peaks.webp) center 30%/cover no-repeat,#e9d5a6}
#pilgrim #wvRoadTabs[hidden]{display:none!important}
#pilgrim #wvRoadTabs>div{flex:1;min-width:0;display:flex;align-items:flex-end;gap:4px}
#v2Journey #pilgrim #wvRoadTabs [role=tab]{position:relative;flex:1;min-width:0;width:auto;min-height:44px;height:44px;margin:0;padding:0 4px;border:1.5px solid #6b4526;border-bottom:0;border-radius:7px 9px 0 0;background:#d8bf88;box-shadow:none;color:#5f4526;font:400 18px/1 'Wukong Wei',serif!important;text-align:center!important;text-shadow:none;display:grid;place-items:center!important;place-content:center!important}
body:has(#wvRoadTabs:not([hidden])) #wvCog{display:none!important}
#v2Journey #pilgrim #wvRoadTabs [role=tab][aria-selected=true]{height:49px;margin-bottom:-2px;background:#f6e9c6;color:#33200f}
#pilgrim #wvRoadTabs [role=tab] .new{top:5px}
#pilgrim #wvRoadTabs .shut{flex:none;width:44px;height:44px;min-height:44px;margin:0 0 2px;padding:0;border:0;border-radius:0;box-shadow:none;background:url(art/menu-close.webp) center/32px no-repeat;color:transparent;font-size:0}
#pilgrim :is(#wvRoadBook,#wvSpiritQuests,#wvRoadLore){position:absolute;inset:var(--bookTop) 0 0;z-index:4;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px max(18px,calc(50% - 200px)) calc(110px + env(safe-area-inset-bottom,0px));background:#e9d5a6;color:#33200f}
#pilgrim :is(#wvRoadBook,#wvSpiritQuests,#wvRoadLore)[hidden],#pilgrim #wvRoadBook .roadFrame[hidden]{display:none!important}
/* Ferryman Chapter I Lore Page (vow transformation + full story on one parchment screen) */
#pilgrim #v2StoryBook{display:block!important;margin:8px 0 18px!important}
#pilgrim .rl-chapter-page{position:relative;overflow:hidden;padding:14px 18px 26px;border-radius:10px;border:1px solid rgba(107,69,38,.34);background:url(art/spirit-road/parchment-paper.jpg) center/cover no-repeat,#efe4cc;color:#261d16;text-align:center;box-shadow:0 3px 12px rgba(42,26,12,.14)}
#pilgrim .rl-chapter-page:after{content:'';position:absolute;left:0;right:0;bottom:0;height:68px;background:url(art/menu-peaks.webp) center bottom/100% auto no-repeat;opacity:.22;pointer-events:none}
#pilgrim .rl-chapter-art{position:relative;width:100%;height:172px;margin:0 auto 10px;overflow:hidden;-webkit-mask-image:radial-gradient(ellipse 68% 66% at 50% 48%,#000 48%,rgba(0,0,0,.45) 74%,transparent 100%);mask-image:radial-gradient(ellipse 68% 66% at 50% 48%,#000 48%,rgba(0,0,0,.45) 74%,transparent 100%)}
#pilgrim .rl-chapter-bg{position:absolute;inset:0;background:url(art/spirit-story/page-5.webp) center 55%/cover no-repeat;opacity:.75;filter:saturate(.65)}
#pilgrim .rl-chapter-portrait{position:absolute;top:0;right:8%;width:154px;height:176px;background:url(art/spirit-story/ferryman.webp) 100% 0/300% auto no-repeat;filter:contrast(1.02)}
#pilgrim .rl-chapter-kicker{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:600 12px/1 'Loadout Sans',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#4a3c2f;margin-bottom:4px}
#pilgrim .rl-chop{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:3px;background:#a32b22;border:1px solid #7d1d16;box-shadow:inset 0 0 0 1.5px rgba(246,236,214,.32);color:#f5ead2;font:600 11px/1 Georgia,serif;font-style:normal;letter-spacing:0}
#pilgrim .rl-chapter-title{margin:2px 0 0;font:400 30px/1.1 'Wukong Wei',Georgia,serif;color:#231b14}
#pilgrim .rl-chapter-rule{width:84%;height:1px;margin:14px auto 16px;background:linear-gradient(90deg,transparent,rgba(82,58,36,.42),transparent)}
#pilgrim .rl-vow-block{margin:0 auto 18px}
#pilgrim .rl-vow-cap{font:600 11.5px/1 'Loadout Sans',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#5a4a3a;margin:14px 0 6px}
#pilgrim .rl-vow-cap:first-child{margin-top:0}
#pilgrim .rl-vow-old{position:relative;display:inline-block;padding:0 10px;font:400 20px/1.25 'Wukong Wei',Georgia,serif;color:#3d3228}
#pilgrim .rl-vow-old:after{content:'';position:absolute;left:-4px;right:-4px;top:52%;height:4px;background:linear-gradient(90deg,transparent,#b82b20 12%,#c43125 50%,#b82b20 88%,transparent);border-radius:999px;transform:rotate(-1.8deg);opacity:.92;pointer-events:none}
#pilgrim .rl-vow-new{font:400 21px/1.3 'Wukong Wei',Georgia,serif;color:#231b14;max-width:26ch;margin:0 auto}
#pilgrim .rl-vow-wait{font:italic 16px/1.3 'Loadout Sans',system-ui,sans-serif;color:#6d5a46}
#pilgrim #v2StoryBook .rl-replay-btn{position:relative;z-index:1;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;width:auto!important;min-width:200px!important;height:auto!important;aspect-ratio:auto!important;margin:2px auto 16px!important;padding:12px 26px!important;border:0!important;border-radius:999px!important;background:radial-gradient(ellipse 96% 88% at 50% 50%,#23292d 74%,#1b2024 90%,transparent 100%)!important;color:#f5ebd4!important;font:400 18px/1 'Wukong Wei',Georgia,serif!important;box-shadow:0 3px 10px rgba(18,22,26,.28)!important;cursor:pointer}
#pilgrim #v2StoryBook .rl-replay-btn span{position:static!important;right:auto!important;bottom:auto!important;left:auto!important;min-width:0!important;padding:0!important;border-radius:0!important;background:none!important;color:#f5ebd4!important;font:inherit!important}
#pilgrim #v2StoryBook .rl-replay-btn svg{width:18px;height:18px;stroke:#f5ebd4;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#pilgrim .rl-story-all{position:relative;z-index:1;text-align:left;border-top:1px solid rgba(82,58,36,.24);padding-top:14px;margin-top:4px;display:flex;flex-direction:column;gap:12px}
#pilgrim .rl-story-sec{padding:0 4px}
#pilgrim .rl-story-pg{font:600 11px/1 'Loadout Sans',system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#7a5838;margin-bottom:4px}
#pilgrim .rl-story-sec p{margin:0 0 5px;font:400 16px/1.45 'Wukong Wei',Georgia,serif;color:#2e241b;text-align:left}
#pilgrim .rl-story-sec p:last-child{margin-bottom:0}
#pilgrim .rl-talks-row{position:relative;z-index:1;display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(82,58,36,.2)}
#pilgrim #v2StoryBook .rl-talk-chip{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;padding:6px 12px!important;border-radius:999px!important;border:1px solid rgba(107,69,38,.4)!important;background:rgba(255,248,232,.72)!important;color:#3d2b1a!important;font:600 13px/1.1 'Loadout Sans',system-ui,sans-serif!important;box-shadow:none!important}
`
  document.head.append(css)
  let route,regions,dist,endDist,dotList,shown=-1
  // Length in artwork space keeps progress independent of device aspect ratio.
  function pickRoad(){
    const n=leg();if(n===shown)return
    shown=n;route=spiritMaps[n].route;regions=spiritMaps[n].milestones;dist=[0]
    for(let i=1;i<route.length;i++)dist.push(dist[i-1]+Math.hypot((route[i][0]-route[i-1][0])*1.173,(route[i][1]-route[i-1][1])*1.341))
    endDist=dist[dist.length-1];dotList=Array.from({length:130},(_,i)=>at(i/129))
    map.dataset.leg=n;SpiritRoad.use(n)
    if(live)visitRoad()                             // already open: he has just gone through the gate, or looks back
  }
  const visitRoad=()=>{warmFighter();shapeOf();SpiritRoad.visit(place(total()),beaten(),Math.max(0,Math.min(EACH,s.won-shown*EACH)))}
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
    SpiritRoad.paint(c,{t,W,H,unit,at,still:!animate(),tilt:document.body.dataset.motion==='off'?0:+land.style.getPropertyValue('--mx')||0})
    const step=H<455?2:1
    for(let i=0;i<dotList.length;i+=step){
      const [x,y]=dotList[i],lit=i/129<=unit
      c.fillStyle=lit?'#1f2a35':'#5a646c80'
      c.beginPath();c.arc(X(x),Y(y),lit?1.8:1.25,0,tau);c.fill()
      if(lit){c.fillStyle='#1f2a3522';c.beginPath();c.arc(X(x),Y(y),3.5,0,tau);c.fill()}
    }
    for(const r of regions){
      if(!shown&&r===regions[FERRY]&&!bridge())continue      // nothing there yet but water
      const [x,y]=at(r.fraction)
      c.beginPath();c.arc(X(x),Y(y),4,0,tau);c.fillStyle=r.fraction<=unit?'#1f2a35':'#eceeea';c.fill();c.strokeStyle=r.fraction<=unit?'#dfe4e5':'#1f2a35';c.stroke()
    }
    const [x,y]=at(unit),pulse=Math.sin(t*2)
    halo(X(x),Y(y),36,14,'70,84,96',.45)
    c.strokeStyle='#3a4650';c.lineWidth=1.7;c.beginPath();c.ellipse(X(x),Y(y),21+pulse*2,6+pulse,0,0,tau);c.stroke()
    trav.style.marginTop=(-1.4*pulse)+'px'
  }
  function layoutMap(){
    if(!live)return
    const bottom=nav?.getBoundingClientRect()
    if(bottom?.height)map.style.setProperty('--nav',Math.max(70,map.getBoundingClientRect().bottom-bottom.top+10)+'px')
    const hud=el('.hud')
    map.style.setProperty('--sky',Math.max(0,hud.offsetTop+hud.offsetHeight-map.clientHeight*.026)+'px')
    W=land.clientWidth;H=land.clientHeight
    const markerX=at(unit)[0];el(".traveller span").style.marginLeft=markerX<23?Math.max(0,85+(W-map.clientWidth)/2-W*markerX/100)+"px":"0"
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
  // How far along the road a number of steps is, 0 to 1.
  const BANK=.094                                   // the last dry ground before the ferryman's water
  const DOOR=.035                                   // where he stands with no steps yet: on the screen, not on its edge
  const place=n=>Math.max(DOOR,placeOf(n))
  function placeOf(n){
    if(!shown&&!bridge()&&n>=stops[0][0]){const a=regions[0].fraction;return a+(BANK-a)*Math.min(1,(n-stops[0][0])/(stops[FERRY][0]-stops[0][0]))}
    const k=regions.filter(r=>n>=r.steps).length,a=regions[k-1],b=regions[k],base=a?.fraction||0,low=a?.steps||shown*ROAD
    return b?base+(b.fraction-base)*Math.max(0,(n-low)/(b.steps-low)):1
  }
  // Who stands in the mist: at his own spot, or just ahead of a traveller who is already beyond it.
  function shapeOf(){
    const b=shown?null:beat(),left=b?Math.max(0,b.at-total()):0
    SpiritRoad.story({who:b?.shape||'',x:left,rest:!!b&&!left&&rests(),ahead:!!s.road.past,bridge:bridge()})
  }
  // Every fight he has won on the road, newest first: encounters with a spirit and the guardians of the seals.
  const beaten=()=>[
    ...s.road.history.filter(e=>(e.kind===1||e.kind===4)&&under(e.at)===!!shown).map(e=>({at:place(e.at),who:e.foe,steps:e.at})),
    ...stops.slice(shown*EACH,Math.min(s.won,(shown+1)*EACH)).map(([n],i)=>({at:regions[i].fraction,who:s.road.sealFoe?.at===i+shown*EACH?s.road.sealFoe.who:'',steps:n})).filter(e=>e.steps!==stops[FERRY][0])   // the ferryman is at peace
  ].sort((a,b)=>b.steps-a.steps)
  function updateMap(){
    if(!s.road)return
    pickRoad()
    const n=total(),r=s.road,gate=open2()&&!leg(),tell=storyNow()&&!(gate&&beat().fight),ready=tell||gate||(found()>s.won&&!away())||r.flags.length>0,late=away()&&total()>=beat().at&&rests(),k=regions.filter(p=>n>=p.steps).length
    const prevStop=regions[k-1],next=regions[k],low=prevStop?.steps||shown*ROAD
    const part=next?Math.max(0,Math.min(1,(n-low)/(next.steps-low))):1
    unit=place(n);shapeOf();SpiritRoad.walked(unit)
    const [x,y]=at(unit)
    trav.style.left=x+'%';trav.style.top=y+'%'
    const name=next?(prevStop?.name||(shown?'Eastern Sea':'Flower Fruit Mountain')):shown?prevStop.name:'Journey West'
    el('.traveller span').textContent=name
    el('.traveller span').style.top=y>93?'-1px':'7px'
    el('.traveller span').style.marginLeft=x<23?Math.max(0,85+(land.clientWidth-map.clientWidth)/2-land.clientWidth*x/100)+'px':'0'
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
    const b=beat(),mist=b?.shape&&!b.fight&&b.at>n&&b.at<=Math.min(next?.steps??Infinity,r.next)
    enter.textContent=tell?b.go:gate?lookBack?'Back to the Underworld':'Go through the gate':ready?'Enter Encounter':late?'The Ferryman rests until tomorrow':mist?fmt(b.at-n)+' steps to the shape in the mist':fmt(Math.max(0,Math.min(next?.steps??Infinity,r.next)-n))+' steps to '+(next&&next.steps<=r.next?next.name:'discovery')
    news()
    if(live)render(clock)
  }
  // The book. `page` = journey, quests or lore.
  const pages={journey:sheet,quests:questsSheet,lore:loreModal},tabOf=k=>tabs.querySelector('[data-tab='+k+']')
  function openBook(page){
    if(page==='lore')renderRoadLore()
    if(page==='quests')window.__wvSyncSpiritCompanions?.()
    for(const k in pages){pages[k].hidden=k!==page;tabOf(k).setAttribute('aria-selected',String(k===page))}
    tabs.hidden=false;map.inert=true;pages[page].scrollTop=0;news(page)
    tabOf(page).focus({preventScroll:true});syncMap()
  }
  function closeBook(){
    for(const k in pages)pages[k].hidden=true
    tabs.hidden=true;map.inert=false;active=0;draw();syncMap();el('.journal').focus({preventScroll:true})
  }
  const showBook=()=>openBook('journey')
  // A red dot on the book: a companion or a story page he has not looked at there. Kept on this device; what he has on the first day counts as seen.
  const newsKey='vow.road.book'
  function news(opened){
    const now={quests:parseInt(document.getElementById('v2CompCount')?.textContent)||0,lore:SpiritStory.read(storyAt()).length+SpiritStory.talks(storyAt()).length}
    let seen=null;try{seen=JSON.parse(localStorage.getItem(newsKey))}catch{}
    const old=JSON.stringify(seen);seen=seen||{...now};if(opened in now)seen[opened]=now[opened]
    if(JSON.stringify(seen)!==old)try{localStorage.setItem(newsKey,JSON.stringify(seen))}catch{}
    let any=false
    for(const k in now){const fresh=now[k]>(seen[k]||0);tabOf(k).querySelector('.new').hidden=!fresh;any=any||fresh}
    el('.journal .new').hidden=!any
  }
  tabs.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>{if(b.dataset.tab==='journey'){active=0;draw();panel.querySelector('details').open=true}openBook(b.dataset.tab)}})
  tabs.querySelector('.shut').onclick=closeBook
  loreModal.querySelector('#v2RoadLoreSwap').onclick=()=>{lookBack=!lookBack;closeBook()}
  el('.journal').onclick=()=>tabOf('journey').click()
  enter.onclick=()=>{
    if(storyNow()&&!(open2()&&!leg()&&beat().fight))return goStory()
    if(open2()&&!leg()){                            // the first road is done: on into the Underworld
      lookBack=false;crossed=true;try{localStorage.setItem(legKey,'1')}catch{}
      updateMap();layoutMap();return
    }
    const encounter=s.road.flags[0]
    active=encounter?.id||0
    draw()
    if(encounter?.kind===2){showBook();return}
    ambush()
    const duel=document.querySelector('#trailDuel,#roadTrial')
    if(duel)duel.addEventListener('close',()=>{active=0;draw();syncMap()},{once:true})
    syncMap()
  }
  // The sound of the road (loudness in spirit-road.js). Only a user gesture unlocks audio. On until he turns it off here, or all Home sounds in Settings.
  let audio,gain,wants=true,hearing=0,closing=0
  const windKey='vow.road.wind'
  try{const kept=localStorage.getItem(windKey);wants=kept?kept==='on':localStorage.wukongHomeSounds!=='off'}catch{}
  function windState(gesture=false){
    clearInterval(hearing);clearTimeout(closing)
    const on=wants&&live
    if(on)hearing=setInterval(()=>SpiritRoad.hear(audio,gain),400)
    else closing=setTimeout(SpiritRoad.quiet,500)
    if(on&&(gesture||audio)&&(!audio||audio.state==='closed')){   // closed: SoundRest made a new channel
      try{
        const AC=window.AudioContext||window.webkitAudioContext
        try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
        audio=(window.__wvUiAudioCtx&&window.__wvUiAudioCtx.state!=='closed')?window.__wvUiAudioCtx:(window.__wvUiAudioCtx=new AC())
        gain=audio.createGain();gain.__wvChannel='bg';gain.gain.value=0;gain.connect(audio.destination)
      }catch{wants=false;audio=null;wind.title='Wind unavailable'}
    }
    if(audio&&gain){
      if(on&&audio.state!=='running')audio.resume().catch(()=>wind.setAttribute('aria-pressed','false'))
      gain.gain.setTargetAtTime(on?1:0,audio.currentTime,on?.6:.055)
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
  let firstPage=0
  function syncMap(){
    if(book.hidden||book.dataset.page!=='trail'){sheet.hidden=true;questsSheet.hidden=true;loreModal.hidden=true;tabs.hidden=true;map.inert=false}
    const visible=!book.hidden&&book.dataset.page==='trail'&&!document.hidden&&sheet.hidden&&questsSheet.hidden&&loreModal.hidden&&!document.querySelector('dialog[open],#roadTrial')&&map.getClientRects().length>0
    if(live!==visible){
      live=visible;clearInterval(timer);map.toggleAttribute('data-live',live)
      if(live){if(s.road){pickRoad();visitRoad()}updateMap();layoutMap();setTimeout(layoutMap,350);timer=setInterval(updateMap,15000)}
      windState()
    }
    if(live&&!storyAt()&&!firstPage&&!(navigator.webdriver&&!/[?&]story\b/.test(location.search)))firstPage=setTimeout(()=>{firstPage=0;if(live&&!storyAt())goStory()},1300)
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
  if(s.road?.tale===undefined){if(!save({...s}))return}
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
