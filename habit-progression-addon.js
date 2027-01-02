/**
 * WukongHabitProgression — Standalone Habit-Driven Difficulty & Cultivation Bottleneck Add-on
 * Designed for Wukong-21 / Wukong-23 (Level 1: Flower-Fruit Mountain + Mount Lingtai Interlude).
 *
 * Zero save-schema changes:
 * - Reads existing `db.days`, `collected` IDs, `habitsDone()`, and `gear` from `app.js`.
 * - Preserves `localStorage.wukong1` version 2 and checkpoint world 4.
 * - Auto-bypasses difficulty scaling in `#quests`, `#stealth`, `#falls`, and `#trails`
 *   replay modes so Playwright smoke/quest/replay/stealth tests stay 100% green.
 */
const WukongHabitProgression = (() => {
  // 1. Story-Gated Evolution Forms (Cultivation Bottlenecks)
  // Players cannot evolve past a form until BOTH the Habit XP threshold AND the
  // matching story milestone are met.
  const FORMS = [
    {
      id: 'stone_monkey',
      name: 'Stone Monkey',
      minXp: 0,
      requiredLevel: 0,
      requiredStage: 0, // Available from start
      bottleneckHint: 'Begin your journey on Flower-Fruit Mountain.'
    },
    {
      id: 'monkey_king',
      name: 'Handsome Monkey King',
      minXp: 100,
      requiredLevel: 0,
      requiredStage: 4, // Must clear Stage 4 (Water Curtain Cave coronation)
      bottleneckHint: 'Leap through Water Curtain Falls and claim the Stone Hall to break through.'
    },
    {
      id: 'taoist_novice',
      name: 'Taoist Novice (Sun Wukong)',
      minXp: 250,
      requiredLevel: 0,
      requiredStage: 8, // Must clear Stage 8 (Subhuti's Crescent Moon Shrine)
      bottleneckHint: 'Complete Patriarch Subhuti’s trials on Mount Lingtai Fangcun to break through.'
    },
    {
      id: 'great_sage',
      name: 'Great Sage',
      minXp: 500,
      requiredLevel: 1, // Locked until Level 2 (Dragon Palace / Heaven)
      requiredStage: 0,
      bottleneckHint: 'Your Level 1 meridians are full. Defeat the Demon King of Havoc and reach Level 2 to ascend.'
    }
  ];

  // Max XP that can be banked in the Meridian Pool while waiting at a bottleneck
  const MAX_BANKED_QI = 150;
  // Copper awarded per excess habit check when both form and Meridian Pool are capped
  const OVERFLOW_COPPER_PER_HABIT = 4;

  // 2. The headband (daily momentum)
  // HEADBAND TUNING · 1.25 means +25%, 0.85 means 15% less.
  const HEADBAND = {
    LOOSE_ATTACK: 1.25,        // a vow is kept today
    LOOSE_DAMAGE_TAKEN: 0.85,
    LOOSE_GUARD_WAIT: 0.85,    // faster stone form
    TIGHT_DAMAGE_TAKEN: [[1, 1.2]] // [days missed in a row, damage taken]
  };
  // The ids are older than the headband and other files still use them.
  const steady = { atkMult: 1, dmgTakenMult: 1, cooldownMult: 1, missed: 0 };
  const AURAS = {
    cultivated: {
      ...steady, id: 'cultivated', band: 'loose', label: 'Headband loose',
      atkMult: HEADBAND.LOOSE_ATTACK, dmgTakenMult: HEADBAND.LOOSE_DAMAGE_TAKEN, cooldownMult: HEADBAND.LOOSE_GUARD_WAIT
    },
    neutral: { ...steady, id: 'neutral', band: 'rest', label: 'Headband at rest' },
    snug: { ...steady, id: 'neutral', band: 'snug', label: 'Headband snug' },
    easing: { ...steady, id: 'neutral', band: 'easing', label: 'Headband easing' },
    rusty: { ...steady, id: 'rusty', band: 'tight', label: 'Headband tight', dmgTakenMult: HEADBAND.TIGHT_DAMAGE_TAKEN[0][1] }
  };

  // 3. DIFFICULTY TUNING · the first map only (tweak freely)
  // The map is meant to take about 45 habit checks. Each row is one stage of the story:
  // habits = checks a player should have by then, hp and hurt = enemy health and enemy damage
  // compared with their base numbers. Nothing is locked: fewer habits only makes it harder.
  const FULL_POWER_HABITS = 45;  // at this many habits Wukong strikes for double and takes half damage
  // Set backwards from Wukong at his strongest on this map: 45 checks, the best gear it gives, every blessing.
  const PATROL_HITS = [5, 7];    // plain hits to beat one wandering mob: at the start, and from 20 checks on
  const MAX_POWER = 3.3;         // all blessings, shrines, charms and trail rewards of the map together
  const ENEMY_KEEP_UP = .5;      // how far enemies follow those blessings: 0 = not at all, 1 = blessings are worthless
  const HEAD_START = [3, 1.2];   // checks that still make a stage easier: 3 + 1.2 × the table's number; past that, enemies keep up
  const LAST_BOSS_HP = 2.3;      // extra health for the Demon King of Havoc in quest 10
  const CAMP_SCALING = [         // the four Foothill camps
    { habits: 0,  hp: 1.6, hurt: 1.8, label: 'Smoldering Foothill' },
    { habits: 1,  hp: 2.2, hurt: 2.7, label: 'Smoldering Foothill' },
    { habits: 2,  hp: 2.6, hurt: 2.8, label: 'Smoldering Foothill' },
    { habits: 4,  hp: 3.1, hurt: 3.1, label: 'The Hollow Grove' },
    { habits: 6,  hp: 3.3, hurt: 3.2, label: 'The Hollow Grove' },
    { habits: 8,  hp: 2.3, hurt: 2.7, label: 'The Timber Quarry' },
    { habits: 10, hp: 2.55, hurt: 2.8, label: 'The Timber Quarry' },
    { habits: 13, hp: 3.4, hurt: 3.5, label: 'Red Ridge Stronghold' },
    { habits: 15, hp: 3.7, hurt: 3.6, label: 'Red Ridge Stronghold' },
    { habits: 18, hp: 3.8, hurt: 2.7, label: 'Red Ridge Stronghold (Boss)' }
  ];
  const STAGE_SCALING = [        // the ten mountain quests; new players join at quest 3, after the camps
    { habits: 0,  hp: 1.0, hurt: 1.0, label: 'Stone Birth' },
    { habits: 3,  hp: 2.2, hurt: 1.5, label: 'Build the Raft' },
    { habits: 20, hp: 5.3, hurt: 4.0, label: 'The Crossing' },
    { habits: 22, hp: 5.0, hurt: 4.1, label: 'Water Curtain Cave' },
    { habits: 26, hp: 5.0, hurt: 4.2, label: 'Forest Ambush' },
    { habits: 29, hp: 4.75, hurt: 4.4, label: 'A New Name' },
    { habits: 32, hp: 4.65, hurt: 4.5, label: 'Three Knocks' },
    { habits: 36, hp: 4.6, hurt: 4.6, label: 'The Shrine Trial' },
    { habits: 40, hp: 4.6, hurt: 4.7, label: 'The Road North' },
    { habits: 45, hp: 4.75, hurt: 5.0, label: 'Rescue the Troop (Boss)' }
  ];
  const patrolHits = n => PATROL_HITS[0] + (PATROL_HITS[1] - PATROL_HITS[0]) * Math.min(1, n / 20);
  const powerShare = power => Math.max(1, Math.min(MAX_POWER, power || 1)) ** ENEMY_KEEP_UP;
  // Power from habits grows a little with every check, up to FULL_POWER_HABITS.
  const growth = n => Math.min(1, Math.max(0, n) / FULL_POWER_HABITS);
  const strikePower = n => 1 + growth(n);
  const damageKept = n => 1 - .5 * growth(n);
  // One plain hit from a player with n habits, wearing the gear those habits earn, headband loose.
  function typicalHit(n) {
    const worn = Object.fromEntries(LOADOUT_SLOTS.map(slot => [slot, 4]));
    const form = n >= 105 ? 2 : n >= 45 ? 1 : 0;   // when most players reach a form (EVOLUTION TUNING in app.js)
    return (12 + n + form * 2 + loadoutStats(worn, n, 0).atk) * strikePower(n) * (n ? HEADBAND.LOOSE_ATTACK : 1);
  }

  const expectedHit = n => typicalHit(n) / (n ? HEADBAND.LOOSE_ATTACK : 1); // without today's headband

  // 4. Biome Gear Tier Caps (which tiers the habits of each map can reach)
  // Matches `gear` indices in app.js:
  //   slot 0 (weapon) and slot 1 (chest); the numbers are in LOADOUT below
  const LEVEL_MAX_GEAR_INDEX = {
    0: 3, // Level 1 (Flower-Fruit Mountain): the jade and cloud pieces (T4), spread over 18 to 42 habits
    1: 4  // Later maps
  };
  const FISTS_ONLY = 2;  // no iron staff on the first map: he fights with his fists until the pillar of quest 13
  const GIFTS = ['weapon', 'chest', 'head', 'shoes']; // their T5 is never earned with habits: the Dragon Palace gives it (gear.js). Their number below only counts in practice

  // 5. Character Loadout (loadout-sheet.js). Eight slots, five tiers each (T1-T5).
  // LOADOUT TUNING · each tier is [name, habit checks needed, attack, defence].
  // Every point of defence adds 1 max HP. T1 is always owned.
  const LOADOUT = {
    head:      [['Weathered circlet',0,0,0],   ['Thunder-line circlet',6,0,3], ['Bronze circlet',14,0,7], ['Horned jade helmet',38,0,12],   ['Phoenix helmet',55,0,18]],
    chest:     [['Torn wrap top',0,0,0],    ['Patched tunic',5,0,15],   ['Bronze armour',12,0,30],      ['Jade dragon mail',34,0,55],        ['Golden dragon mail',50,0,90]],
    belt:      [['Rag belt',0,0,0],      ['Red sash',4,0,2], ['Fighter’s sash',11,0,5],       ['Warrior’s sash',30,0,9],  ['Jade-buckle sash',46,0,14]],
    weapon:    [['Bare fists',0,0,0],     ['Stone knuckles',3,3,0],   ['Willow staff',10,7,0],        ['Iron staff',20,12,0],        ['Ruyi Jingu Bang',40,20,0]],
    shoulders: [['Ragged cape',0,0,0],    ['Patched cape',7,0,4],   ['Spiked pauldron',15,0,8],    ['Horned pauldrons',42,0,13],   ['Dragon-head pauldrons',60,0,20]],
    gloves:    [['Linen strips',0,0,0],    ['Linen wraps',4,1,1],       ['Bronze bracers',9,2,2],       ['Jade-scale bracers',26,3,4],      ['Golden jade bracers',52,5,6]],
    pants:     [['Torn kilt',0,0,0],  ['Baggy trousers',3,0,2],  ['Bronze-hip trousers',10,0,5], ['Jade-plate trousers',22,0,9], ['Dragon-plate trousers',44,0,14]],
    shoes:     [['Straw sandals',0,0,0],    ['Wrapped sandals',2,0,2],       ['Bronze greaves',8,0,4],       ['Jade greaves',18,0,8],  ['Cloud-walking boots',38,0,12]]
  };
  const LOADOUT_SLOTS = Object.keys(LOADOUT);
  // The weapon and chest rows double as app.js's `gear` table: [name, habits, power].
  const gearRows = slot => LOADOUT[slot].map(([name, need, atk, def]) => [name, need, atk + def]);

  // Highest tier (0-4) this habit total has earned, inside the story's biome cap.
  // Reads the lifetime total, so habits done before the sheet existed count too.
  // `own` = tiers he has whatever his habits say, by slot: Gear.gifts().
  function loadoutCap(slot, totalHabitsDone = 0, level = 0, story = true, own = null) {
    const cap = story ? getMaxGearIndex(level, slot) : 4;
    let top = 0;
    LOADOUT[slot].forEach((tier, i) => { if (i <= cap && tier[1] <= totalHabitsDone) top = i; });
    return Math.max(top, own?.[slot] || 0);
  }
  // Older saves stored [weapon, armour], where empty meant "wear the strongest".
  // Turn that into what the player was actually wearing. New slots start at T1.
  function normalizeLoadout(old, totalHabitsDone = 0, level = 0) {
    const legacy = Array.isArray(old) ? { weapon: old[0], chest: old[1] } : old || {};
    const out = {};
    for (const slot of LOADOUT_SLOTS) {
      const v = legacy[slot];
      const strongest = (slot === 'weapon' || slot === 'chest') ? loadoutCap(slot, totalHabitsDone, level) : 0;
      out[slot] = Number.isInteger(v) && v >= 0 && v <= 4 ? v : strongest;
    }
    return out;
  }
  // Attack and defence of a set of worn tiers. Lost habits lower the tier in use.
  function loadoutStats(worn, totalHabitsDone = 0, level = 0, story = true, slots = LOADOUT_SLOTS, own = null) {
    let atk = 0, def = 0;
    for (const slot of slots) {
      const t = LOADOUT[slot][Math.min(worn?.[slot] ?? 0, loadoutCap(slot, totalHabitsDone, level, story, own))];
      atk += t[2]; def += t[3];
    }
    return { atk, def };
  }

  /**
   * Detects automated/preview replay modes where difficulty must stay at 1.0x baseline.
   */
  function isReplayMode(hash) {
    const h = typeof hash === 'string'
      ? hash
      : (typeof location !== 'undefined' ? location.hash : '');
    return ['#quests', '#stealth', '#falls', '#trails'].includes(h);
  }

  /**
   * How the headband sits today. Missed days are the days in a row before today
   * with no vow kept; Grace Scroll and scheduled rest days are skipped over.
   * A player who has never kept a vow has missed nothing yet.
   * @param {Object} daysMap - `db.days` object keyed by date string
   * @param {Function} dateKeyFn - `key(offset)` function from app.js (0 = today, 1 = yesterday)
   */
  function getDailyAura(daysMap = {}, dateKeyFn) {
    if (typeof dateKeyFn !== 'function') return AURAS.neutral;
    const kept = k => daysMap[k]?.done?.length || 0;
    const excused = k => !!daysMap[k]?.grace || (typeof vowExcused === 'function' && (() => { try { return vowExcused(k); } catch { return false; } })());
    const today = dateKeyFn(0);
    let missed = 0;
    if (Object.keys(daysMap).some(k => k < today && kept(k))) {
      for (let i = 1; i <= 60 && !kept(dateKeyFn(i)); i++) if (!excused(dateKeyFn(i))) missed++;
    }
    const due = typeof dueVows==='function' ? dueVows(today) : null;
    if(excused(today)||due?.length===0)return kept(today)?AURAS.cultivated:AURAS.neutral;
    // WV_QUIET_1. Clear only today's combat penalty, without altering vow history.
    let cleared = false;
    try { cleared = typeof VowFocus !== 'undefined' && VowFocus.quietClear?.(today); } catch {}
    if(missed && !cleared){
      const target=Math.ceil((due?.length??1)/2);
      const done=due?due.filter(r=>daysMap[today]?.done?.includes(r.title)).length:kept(today);
      if(done<target)return {...(done>0?AURAS.easing:AURAS.rusty),missed,target,done};
    }
    return kept(today)?AURAS.cultivated:AURAS.neutral;
  }

  /**
   * Resolves Wukong's active Evolution Form, bottleneck status, and banked Qi.
   * @param {number} totalXp - Computed XP from `db.days` + battle wins
   * @param {number} currentLevel - 0 for Level 1 (Flower-Fruit Mountain)
   * @param {number} clearedStages - Number of completed stages on current level (0..10)
   */
  function getCultivationState(totalXp = 0, currentLevel = 0, clearedStages = 0) {
    let activeForm = FORMS[0];
    let nextForm = null;

    for (let i = 1; i < FORMS.length; i++) {
      const f = FORMS[i];
      const storyMet = currentLevel > f.requiredLevel ||
        (currentLevel === f.requiredLevel && clearedStages >= f.requiredStage);
      if (totalXp >= f.minXp && storyMet) {
        activeForm = f;
      } else {
        nextForm = f;
        break;
      }
    }

    const bottlenecked = Boolean(nextForm && totalXp >= nextForm.minXp);
    const excessXp = bottlenecked ? totalXp - nextForm.minXp : 0;
    const bankedQi = Math.min(MAX_BANKED_QI, excessXp);
    const progressPct = nextForm
      ? Math.min(100, Math.round(((totalXp - activeForm.minXp) / Math.max(1, nextForm.minXp - activeForm.minXp)) * 100))
      : 100;

    return {
      activeForm,
      nextForm,
      bottlenecked,
      bankedQi,
      maxBankedQi: MAX_BANKED_QI,
      progressPct,
      overflowCopperPerHabit: bottlenecked && bankedQi >= MAX_BANKED_QI ? OVERFLOW_COPPER_PER_HABIT : 0,
      hint: bottlenecked ? nextForm.bottleneckHint : (nextForm ? `Earn ${nextForm.minXp - totalXp} more Habit XP for the title ${nextForm.name}.` : 'Maximum form reached.')
    };
  }

  // How much stronger than the stage expects a player is, once the head start is used up (1 = not at all).
  function overLevel(n, expected) {
    const most = HEAD_START[0] + expected * HEAD_START[1];
    if (n <= most) return { hp: 1, hurt: 1 };
    const armour = LOADOUT_SLOTS.map(slot => [slot, 4]);
    const health = k => 100 + k * 3 + loadoutStats(Object.fromEntries(armour), k, 0).def;
    return { hp: typicalHit(n) / typicalHit(most), hurt: health(n) / damageKept(n) / (health(most) / damageKept(most)) };
  }

  /**
   * Returns effective combat multipliers for the current stage.
   * Automatically returns 1.0x baseline in replay/test modes.
   */
  function getCombatModifiers({
    stageIndex = 0,
    daysMap = {},
    dateKeyFn = null,
    camps = false,
    totalHabitsDone = 0,
    freeMode = false,
    forceReplay = false
  } = {}) {
    if (forceReplay || freeMode || isReplayMode()) {
      return {
        bypassed: true,
        aura: AURAS.neutral,
        playerAtkMult: 1.0,
        playerDmgTakenMult: 1.0,
        cooldownMult: 1.0,
        enemyHpMult: 1.0,
        enemyDmgMult: 1.0,
        patrolHp: 0,
        bossHpMult: 1.0,
        recommendedHabits: 0
      };
    }

    const aura = getDailyAura(daysMap, dateKeyFn);
    const table = camps ? CAMP_SCALING : STAGE_SCALING;
    const scaling = table[Math.max(0, Math.min(table.length - 1, stageIndex))];

    const over = overLevel(totalHabitsDone, scaling.habits);
    return {
      bypassed: false,
      aura,
      playerAtkMult: aura.atkMult,
      playerDmgTakenMult: aura.dmgTakenMult,
      cooldownMult: aura.cooldownMult,
      enemyHpMult: scaling.hp * over.hp,
      enemyDmgMult: scaling.hurt * over.hurt,
      patrolHp: patrolHits(scaling.habits) * typicalHit(scaling.habits) * over.hp,
      bossHpMult: !camps && stageIndex === table.length - 1 ? LAST_BOSS_HP : 1,
      over, // how much the lines above rose for a player ahead of this stage
      recommendedHabits: scaling.habits
    };
  }

  /**
   * Returns the maximum equippable gear index for a given level (prevents Level 1 steamroll).
   */
  function getMaxGearIndex(level = 0, slot = '') {
    if (level === 0 && slot === 'weapon') return FISTS_ONLY;
    return Math.min(LEVEL_MAX_GEAR_INDEX[level] ?? 4, GIFTS.includes(slot) ? 3 : 4);
  }

  /**
   * Habit-gated battle carry cap for healing herbs & Lin's medicinal tonics.
   */
  function getHealCarryCap(totalHabitsDone = 0) {
    return Math.min(5, 2 + Math.floor(Math.max(0, totalHabitsDone) / 5));
  }

  /**
   * Checks whether Foothills gathering nodes / Lin's cooking pot should restock
   * based on completing at least one real-world habit today.
   */
  function canRestockCampToday(daysMap = {}, dateKeyFn) {
    if (typeof dateKeyFn !== 'function') return true;
    return (daysMap[dateKeyFn(0)]?.done?.length || 0) > 0;
  }

  /**
   * Builds a clear, motivating "Why You Lost" message for the defeat screen.
   */
  function getDefeatAdvice({
    stageIndex = 0,
    totalHabitsDone = 0,
    level = 0,
    daysMap = {},
    dateKeyFn = null,
    gearTable = null
  } = {}) {
    const aura = getDailyAura(daysMap, dateKeyFn);
    const scaling = STAGE_SCALING[Math.max(0, Math.min(STAGE_SCALING.length - 1, stageIndex))];
    const tips = [];

    if (aura.id === 'rusty') {
      tips.push(`Your headband is tight: ${aura.missed} days missed, so enemies hit ${Math.round((aura.dmgTakenMult - 1) * 100)}% harder. Keep ${aura.target} scheduled vows today to end the penalty.`);
    } else if (aura.band === 'easing') {
      tips.push('Your headband is easing. Finish today’s vows for +25% attack and 15% less damage taken.');
    } else if (aura.id === 'neutral') {
      tips.push('Keep 1 vow today to loosen your headband (+25% attack, 15% less damage taken).');
    }

    if (totalHabitsDone < scaling.habits) {
      const gap = scaling.habits - totalHabitsDone;
      let gearNote = '';
      if (Array.isArray(gearTable)) {
        const nextWeapon = gearTable[0]?.find((g, idx) => idx <= getMaxGearIndex(level, 'weapon') && g[1] > totalHabitsDone);
        const nextArmor = gearTable[1]?.find((g, idx) => idx <= getMaxGearIndex(level, 'chest') && g[1] > totalHabitsDone);
        const nextUnlock = [nextWeapon, nextArmor].filter(Boolean).sort((a, b) => a[1] - b[1])[0];
        if (nextUnlock) {
          gearNote = ` (${nextUnlock[1] - totalHabitsDone} more for ${nextUnlock[0]})`;
        }
      }
      tips.push(`${scaling.label} recommends ${scaling.habits}+ total habits—you are ${gap} short${gearNote}.`);
    }

    if (!tips.length) {
      tips.push('Your stats are ready for this fight—brew Lin’s Medicinal Tonic (35 HP) at the Foothills camp and watch the boss’s fury telegraph.');
    }

    return tips.join(' ');
  }

  return {
    FORMS,
    HEADBAND,
    AURAS,
    STAGE_SCALING,
    CAMP_SCALING,
    strikePower,
    damageKept,
    typicalHit,
    powerShare,
    expectedHit,
    MAX_POWER,
    LEVEL_MAX_GEAR_INDEX,
    LOADOUT,
    LOADOUT_SLOTS,
    GIFTS,
    gearRows,
    loadoutCap,
    normalizeLoadout,
    loadoutStats,
    isReplayMode,
    getDailyAura,
    getCultivationState,
    getCombatModifiers,
    getMaxGearIndex,
    getHealCarryCap,
    canRestockCampToday,
    getDefeatAdvice
  };
})();

if (typeof window !== 'undefined') {
  window.WukongHabitProgression = WukongHabitProgression;
}
