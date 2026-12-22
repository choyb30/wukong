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
    TIGHT_DAMAGE_TAKEN: [[2, 1.3], [3, 1.4], [5, 1.5]] // [days missed in a row, damage taken]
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

  // 3. Steep Level 1 Enemy Scaling (0-indexed by mountainStages 0..9)
  // Designed so skipping habits results in getting slapped on later stages.
  const STAGE_SCALING = [
    { stage: 0, recommendedHabits: 0,  enemyHpMult: 1.00, enemyDmgMult: 1.00, label: 'Stone Birth' },
    { stage: 1, recommendedHabits: 1,  enemyHpMult: 1.05, enemyDmgMult: 1.05, label: 'Build the Raft' },
    { stage: 2, recommendedHabits: 3,  enemyHpMult: 1.15, enemyDmgMult: 1.20, label: 'The Crossing' },
    { stage: 3, recommendedHabits: 5,  enemyHpMult: 1.20, enemyDmgMult: 1.25, label: 'Water Curtain Cave' },
    { stage: 4, recommendedHabits: 7,  enemyHpMult: 1.35, enemyDmgMult: 1.40, label: 'Forest Ambush' },
    { stage: 5, recommendedHabits: 9,  enemyHpMult: 1.40, enemyDmgMult: 1.45, label: 'A New Name' },
    { stage: 6, recommendedHabits: 10, enemyHpMult: 1.45, enemyDmgMult: 1.50, label: 'Three Knocks' },
    { stage: 7, recommendedHabits: 11, enemyHpMult: 1.55, enemyDmgMult: 1.60, label: 'The Shrine Trial' },
    { stage: 8, recommendedHabits: 13, enemyHpMult: 1.65, enemyDmgMult: 1.70, label: 'The Warning' },
    { stage: 9, recommendedHabits: 15, enemyHpMult: 1.85, enemyDmgMult: 1.95, label: 'Rescue the Troop (Boss)' }
  ];

  // 4. Biome Gear Tier Caps (prevents Day-1 habit grinding from unlocking Ruyi Jingu Bang on Level 1)
  // Matches `gear` indices in app.js:
  //   slot 0 (Weapon): 0=Bare fists, 1=Stone knuckles(3), 2=Willow staff(10), 3=Iron staff(20), 4=Ruyi Jingu Bang(40)
  //   slot 1 (Armor):  0=Plain cloth, 1=Mountain vest(5), 2=Bronze armour(12), 3=Cloud mail(25), 4=Golden chain mail(50)
  const LEVEL_MAX_GEAR_INDEX = {
    0: 2, // Level 1 (Flower-Fruit Mountain): capped at Willow staff & Bronze armour
    1: 3, // Level 2: unlocks Iron staff & Cloud mail
    2: 4  // Level 3+: unlocks Ruyi Jingu Bang & Golden chain mail
  };

  // 5. Character Loadout (loadout-sheet.js). Eight slots, five tiers each (T1-T5).
  // LOADOUT TUNING · each tier is [name, habit checks needed, attack, defence].
  // Every point of defence adds 1 max HP. T1 is always owned.
  const LOADOUT = {
    head:      [['Weathered circlet',0,0,0],   ['Thunder-line circlet',6,0,3], ['Cloud-scroll circlet',14,0,7], ['Jade dragon circlet',28,0,12],   ['Phoenix flame crown',55,0,18]],
    chest:     [['Plain cloth',0,0,0],    ['Mountain vest',5,0,15],   ['Bronze armour',12,0,30],      ['Cloud mail',25,0,55],        ['Golden chain mail',50,0,90]],
    belt:      [['Rope belt',0,0,0],      ['Hunter’s belt',4,0,2], ['Talisman sash',11,0,5],       ['Jade braid',24,0,9],  ['Lion-guard belt',46,0,14]],
    weapon:    [['Bare fists',0,0,0],     ['Stone knuckles',3,3,0],   ['Willow staff',10,7,0],        ['Iron staff',20,12,0],        ['Ruyi Jingu Bang',40,20,0]],
    shoulders: [['Hemp mantle',0,0,0],    ['Hide pauldrons',7,0,4],   ['Bronze pauldrons',15,0,8],    ['Jade pauldrons',30,0,13],   ['Golden pauldrons',60,0,20]],
    gloves:    [['Linen wraps',0,0,0],    ['Beaded hide gloves',4,1,1],       ['Bronze gauntlets',9,2,2],       ['Jade-scale gauntlets',22,3,4],      ['Dragon-claw gauntlets',42,5,6]],
    pants:     [['Hemp trousers',0,0,0],  ['Russet trousers',3,0,2],  ['Bronze-hip trousers',10,0,5], ['Tide-blue trousers',21,0,9], ['Night-silk trousers',44,0,14]],
    shoes:     [['Straw sandals',0,0,0],    ['Iron-toe boots',2,0,2],       ['Bronze greaves',8,0,4],       ['Jade-wing boots',18,0,8],  ['Golden cloud boots',38,0,12]]
  };
  const LOADOUT_SLOTS = Object.keys(LOADOUT);
  // The weapon and chest rows double as app.js's `gear` table: [name, habits, power].
  const gearRows = slot => LOADOUT[slot].map(([name, need, atk, def]) => [name, need, atk + def]);

  // Highest tier (0-4) this habit total has earned, inside the story's biome cap.
  // Reads the lifetime total, so habits done before the sheet existed count too.
  function loadoutCap(slot, totalHabitsDone = 0, level = 0, story = true) {
    const cap = story && level === 0 ? getMaxGearIndex(level) : 4;
    let top = 0;
    LOADOUT[slot].forEach((tier, i) => { if (i <= cap && tier[1] <= totalHabitsDone) top = i; });
    return top;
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
  function loadoutStats(worn, totalHabitsDone = 0, level = 0, story = true, slots = LOADOUT_SLOTS) {
    let atk = 0, def = 0;
    for (const slot of slots) {
      const t = LOADOUT[slot][Math.min(worn?.[slot] ?? 0, loadoutCap(slot, totalHabitsDone, level, story))];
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
    if (kept(today)) {
      // One vow ends the penalty. After a tight band, the bonus waits for the full day.
      const allDone = typeof dueVows !== 'function' || dueVows().every(r => daysMap[today].done.includes(r.title));
      return missed < HEADBAND.TIGHT_DAMAGE_TAKEN[0][0] || allDone ? AURAS.cultivated : AURAS.easing;
    }
    if (!missed || excused(today)) return AURAS.neutral;
    const step = HEADBAND.TIGHT_DAMAGE_TAKEN.filter(([days]) => missed >= days).pop();
    return step ? { ...AURAS.rusty, missed, dmgTakenMult: step[1] } : { ...AURAS.snug, missed };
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
      hint: bottlenecked ? nextForm.bottleneckHint : (nextForm ? `Earn ${nextForm.minXp - totalXp} more Habit XP to reach ${nextForm.name}.` : 'Maximum form reached.')
    };
  }

  /**
   * Returns effective combat multipliers for the current stage.
   * Automatically returns 1.0x baseline in replay/test modes.
   */
  function getCombatModifiers({
    stageIndex = 0,
    daysMap = {},
    dateKeyFn = null,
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
        recommendedHabits: 0
      };
    }

    const aura = getDailyAura(daysMap, dateKeyFn);
    const scaling = STAGE_SCALING[Math.max(0, Math.min(STAGE_SCALING.length - 1, stageIndex))];

    return {
      bypassed: false,
      aura,
      playerAtkMult: aura.atkMult,
      playerDmgTakenMult: aura.dmgTakenMult,
      cooldownMult: aura.cooldownMult,
      enemyHpMult: scaling.enemyHpMult,
      enemyDmgMult: scaling.enemyDmgMult,
      recommendedHabits: scaling.recommendedHabits
    };
  }

  /**
   * Returns the maximum equippable gear index for a given level (prevents Level 1 steamroll).
   */
  function getMaxGearIndex(level = 0) {
    return LEVEL_MAX_GEAR_INDEX[level] ?? 4;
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
    const maxGear = getMaxGearIndex(level);
    const tips = [];

    if (aura.id === 'rusty') {
      tips.push(`Your headband is tight: ${aura.missed} days missed, so enemies hit ${Math.round((aura.dmgTakenMult - 1) * 100)}% harder. Keep 1 vow today to end the penalty.`);
    } else if (aura.band === 'easing') {
      tips.push('Your headband is easing. Finish today’s vows for +25% attack and 15% less damage taken.');
    } else if (aura.id === 'neutral') {
      tips.push('Keep 1 vow today to loosen your headband (+25% attack, 15% less damage taken).');
    }

    if (totalHabitsDone < scaling.recommendedHabits) {
      const gap = scaling.recommendedHabits - totalHabitsDone;
      let gearNote = '';
      if (Array.isArray(gearTable)) {
        const nextWeapon = gearTable[0]?.find((g, idx) => idx <= maxGear && g[1] > totalHabitsDone);
        const nextArmor = gearTable[1]?.find((g, idx) => idx <= maxGear && g[1] > totalHabitsDone);
        const nextUnlock = [nextWeapon, nextArmor].filter(Boolean).sort((a, b) => a[1] - b[1])[0];
        if (nextUnlock) {
          gearNote = ` (${nextUnlock[1] - totalHabitsDone} more for ${nextUnlock[0]})`;
        }
      }
      tips.push(`${scaling.label} recommends ${scaling.recommendedHabits}+ total habits—you are ${gap} short${gearNote}.`);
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
    LEVEL_MAX_GEAR_INDEX,
    LOADOUT,
    LOADOUT_SLOTS,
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
