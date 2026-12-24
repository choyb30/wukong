/**
 * LingtaiInterlude — Standalone Sub-Zone Blueprint for Wukong 23 (Level 1)
 *
 * Architecture:
 * - Preserves the 10-stage `mountainStages` array & collected IDs (99, 100–109).
 * - Uses a lightweight runtime/checkpoint flag (`subzone: 'lingtai' | null`)
 *   to swap the active arena during Stages 6–8 without changing save version 2.
 * - Older saves without `subzone` default cleanly to `null` (Map 0 Pine Terrace).
 */
const LingtaiInterlude = (() => {
  // Stages that take place on Mount Lingtai Fangcun (0-indexed: Stages 6, 7, 8)
  const INTERLUDE_STAGES = new Set([5, 6, 7]);

  // Compact sub-zone layout (reuses existing Pine Terrace / Gate / Shrine mechanics)
  const MAP_LAYOUT = {
    id: 'lingtai',
    name: 'Mount Lingtai Fangcun',
    subtitle: 'Cave of the Slanting Moon & Three Stars',
    bounds: { width: 1400, height: 960 },
    spawn: { x: 220, y: 760 }, // Foot of the cloud-shrouded stone stairs
    landmarks: {
      woodcutter: { x: 340, y: 690, label: 'Singing Woodcutter' },
      cavernGate: { x: 560, y: 520, label: 'Slanting Moon Archway' },
      yard:       { x: 780, y: 460, label: 'Pine Terrace Training Yard' },
      backGate:   { x: 980, y: 310, label: 'Subhuti’s Back Gate' },
      shrine:     { x: 1140, y: 220, label: 'Crescent Moon Shrine' },
      departure:  { x: 1220, y: 420, label: 'Cloud Overlook' }
    },
    // Optional non-blocking lore props (zero collision/blocker cache impact)
    props: [
      { id: 'plaque_xin', x: 510, y: 545, title: 'Constellation Plaque',
        lore: 'A slanting moon with three stars—together they form the character for Heart/Mind (心).' },
      { id: 'incense_cauldron', x: 615, y: 495, title: 'Bronze Incense Cauldron',
        lore: 'Wukong spent seven humble years sweeping courtyards and tending incense before learning magic.' },
      { id: 'water_basin', x: 720, y: 510, title: 'Stone Water Basin',
        lore: 'Clear mountain spring water carried daily by the Taoist novices.' }
    ]
  };

  // Transition cards (auto-skipped in #quests / #stealth automated replays)
  const TRANSITIONS = {
    departToLingtai: {
      id: 'depart_raft',
      title: 'Across the Eastern Sea',
      caption: 'Even a Monkey King must one day face King Yama. Wukong sets sail on a bamboo raft to seek immortality.',
      image: 'art/story-04-raft.webp',
      targetSubzone: 'lingtai'
    },
    returnToMountain: {
      id: 'return_cloud',
      title: 'Subhuti’s Farewell',
      caption: 'Sworn never to speak his master’s name, Wukong rides the Somersault Cloud home—just as danger strikes.',
      image: 'art/story-06-cloud.webp',
      targetSubzone: null
    }
  };

  // Upgraded dialogue for Stages 6–8 + Stage 9 return bridge (maps to storySpeakers[5..8])
  const DIALOGUE_OVERRIDES = {
    5: [
      'Subhuti',
      'The woodcutter’s song led you to the Cave of the Slanting Moon and Three Stars—the Heart itself. I name you Sun Wukong. Strike three wooden dummies in the Pine Terrace to prove your discipline.'
    ],
    6: [
      'Subhuti',
      'Three knocks upon your head, hands behind my back, leaving by the center door… Come to my back gate at the third watch, and I will teach you the 72 Transformations.'
    ],
    7: [
      'Senior Disciple',
      'Test your new arts at Crescent Moon Shrine—step clear of three red rings, or invoke your Stone form to shield a blow and master the Somersault Cloud.'
    ],
    8: [
      'Monkey Scout',
      'You’re back from across the sea! I followed the marks of Havoc’s cages up the north road, to a fence full of guards. Some of ours are still locked inside. Go in quietly. If a guard sees you, he rings his bell.'
    ]
  };

  /**
   * Determines whether a given 0-based stage index belongs in the Mount Lingtai sub-zone.
   */
  function isInterludeStage(stageIndex) {
    return INTERLUDE_STAGES.has(stageIndex);
  }

  /**
   * Evaluates if a stage transition should swap maps.
   * Call right after a stage completes (before spawning the next offer).
   */
  function checkTransition(prevStageIndex, nextStageIndex, isReplay = false) {
    if (prevStageIndex === 4 && nextStageIndex === 5) {
      return {
        swap: true,
        subzone: 'lingtai',
        card: isReplay ? null : TRANSITIONS.departToLingtai
      };
    }
    if (prevStageIndex === 7 && nextStageIndex === 8) {
      return {
        swap: true,
        subzone: null, // Return to Map 0 (Flower-Fruit Mountain)
        returnPoint: 'scout', // Land near Monkey Scout / Camp 9 approach
        card: isReplay ? null : TRANSITIONS.returnToMountain
      };
    }
    return { swap: false, subzone: isInterludeStage(nextStageIndex) ? 'lingtai' : null, card: null };
  }

  return {
    MAP_LAYOUT,
    TRANSITIONS,
    DIALOGUE_OVERRIDES,
    isInterludeStage,
    checkTransition
  };
})();

if (typeof window !== 'undefined') window.LingtaiInterlude = LingtaiInterlude;