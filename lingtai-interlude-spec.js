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

  // The painted map (places are map steps, the same as in lingtai.js). `ground` marks saves made on this map:
  // a save from the older, smaller Lingtai is put at a sensible place instead (restart in lingtai.js).
  const MAP_LAYOUT = {
    id: 'lingtai',
    ground: 2,
    name: 'Mount Lingtai Fangcun',
    subtitle: 'Cave of the Slanting Moon & Three Stars',
    bounds: { width: 1800, height: 3380 },
    spawn: { x: 902, y: 3050 },
    landmarks: {
      woodcutter: { x: 640, y: 2912, label: 'Singing Woodcutter' },
      moonGate:   { x: 902, y: 2500, label: 'Moon Gate' },
      yard:       { x: 905, y: 1915, label: 'Training Yard' },
      hall:       { x: 902, y: 1352, label: 'Teaching Hall' },
      backGate:   { x: 902, y: 960, label: 'Subhuti’s Back Gate' },
      shrine:     { x: 900, y: 396, label: 'Crescent Moon Shrine' },
      departure:  { x: 1606, y: 444, label: 'Cloud Ledge' }
    },
    // Things to look at. The clues to quest 7 are true, but none of them says the answer.
    props: [
      { id: 'pond', x: 436, y: 1158, near: 78, title: 'Moon pond',
        lore: 'The pond is dug in the shape of a new moon. Three round stones stand beside it, and the pupils sweep round them every morning.' },
      { id: 'mural', x: 712, y: 940, near: 62, title: 'Faded painting',
        lore: 'Someone painted a night sky on this wall long ago. The moon lies tipped over on its back. Three stars hang above it.' },
      { id: 'writing', x: 1112, y: 1330, near: 56, title: 'Writing practice',
        picture: '<div class="lingWords"><span>山</span><span>水</span><span>火</span><span>心</span></div>',
        lore: 'The new pupils’ first four words, hung up to dry. Under them, in small letters: mountain, water, fire, heart.' },
      { id: 'slippers', x: 1640, y: 1892, near: 40, title: 'Six slippers',
        lore: 'Three pairs, in a neat row. Nobody walks about here with shoes on at night. It wakes people.' }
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

  // What the quest givers say in quests 6 to 9 when he is at Lingtai or just back from it
  const DIALOGUE_OVERRIDES = {
    5: [
      'Subhuti',
      'Sun Wukong is your name now. My top pupil does not think you belong here. He is waiting in the ring. Show him.'
    ],
    6: [
      'Subhuti',
      'You have learned to stand and to fall. Come closer. I have a question for you.'
    ],
    7: [
      'Top Pupil',
      'Lights out, Sun Wukong. Nobody leaves the sleeping hall at night. One of us walks round the path with a lantern to make sure.'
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