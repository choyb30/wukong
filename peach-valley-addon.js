// Peach Blossom Valley Overhaul — Flower-Fruit Mountain (Level 1 Southeast)
// 100% dedicated Peach Blossom Valley artwork (zero Foothills fort assets reused),
// styled with the same painterly organic ground, stone, water, and trail craft as the Foothills.
// Landmarks L1-L5, Escalating Enemy Camps C1-C4, 3 Friendly NPCs & 5 Unique Valley Enemies.
// Save IDs 150-157 only (disjoint from 0-148). Compatible with localStorage.wukong1 v2.
const PeachValley = (() => {
 const imgLM   = SeaMemory.image(); imgLM.src   = 'art/peach-valley-landmarks.webp?v=43'
 const imgCamp = SeaMemory.image(); imgCamp.src = 'art/peach-valley-camps.webp?v=43'
 const imgCast = SeaMemory.image(); imgCast.src = 'art/peach-valley-cast.webp?v=43'
 const imgArch = SeaMemory.image(); imgArch.src = 'art/peach-valley-stronghold.webp?v=43'

 const SITES = [
  { id:'L1', kind:'landmark', name:'Monkey Village Hub',       u:0.74, v:0.68, note:'Twin emerald halls, stone well, tea tables & Blossom Tea Stall.' },
  { id:'L2', kind:'landmark', name:'Wisteria Moon-Gate',       u:0.61, v:0.69, note:'Wisteria-draped stone archway marking the Valley threshold.' },
  { id:'L3', kind:'landmark', name:'Golden Peach Orchard',     u:0.86, v:0.71, note:'Three stepped stone peach terraces, tea brazier & Keeper Bao.' },
  { id:'L4', kind:'landmark', name:'Blossom Pavilion & Pond',  u:0.73, v:0.80, note:'Hexagonal emerald pavilion, cascade, arched bridge & Blossom Spirit.' },
  { id:'L5', kind:'landmark', name:'Whispering Spring Shrine', u:0.71, v:0.93, note:'Cliffside turquoise spring basin, wisteria & ribbon-draped altar.' },
  { id:'C1', kind:'camp', flag:151, tier:1, name:'Petal-Gate Roadblock',        u:0.58, v:0.81, roster:['PV_Raider','PV_Slinger'], reward:'Valley Timber Tally', note:'Raiders block the blossom trail with a spilled peach cart & bamboo spikes.' },
  { id:'C2', kind:'camp', flag:152, tier:2, name:'The Withered Grove',          u:0.89, v:0.62, roster:['PV_Raider','PV_Raider','PV_Slinger'], reward:'Stolen Orchard Ledger', note:'Charred peach stumps, lean-to camp & crates of stolen orchard fruit.' },
  { id:'C3', kind:'camp', flag:153, tier:3, name:"Jade-Bank Smuggler's Landing",u:0.80, v:0.58, roster:['PV_Smuggler','PV_Brute'], reward:"Smuggler's River Seal", note:'Timber jetty, moored loot skiff & smuggler camp along the Jade River bend.' },
  { id:'C4', kind:'camp', flag:154, tier:4, name:'Crimson Arbor Stronghold',    u:0.91, v:0.88, roster:['PV_Brute','PV_Commander'], reward:"Commander's Crimson Crest", note:'Fortified palisade compound, stone boss arena & Colossal Crimson-Sash Tree.' }
 ]

 const CAMP_FLAGS = [151, 152, 153, 154]

 function drawShadow(g, x, y, w, h) {
  if (typeof MountainRender !== 'undefined' && MountainRender.shadow) {
   MountainRender.shadow(g, x, y, w, h)
  } else {
   g.fillStyle = 'rgba(36,30,20,0.32)'
   g.beginPath(); g.ellipse(x, y - 2, w * 0.45, Math.max(4, h * 0.14), 0, 0, Math.PI * 2); g.fill()
  }
 }

 function drawCell(g, img, col, row, x, y, h, flip, alpha) {
  if (!img.naturalWidth) return
  g.save()
  if (alpha != null) g.globalAlpha = alpha
  g.translate(x, y)
  if (flip) g.scale(-1, 1)
  g.drawImage(img, col * 300, row * 300, 300, 300, -h * 0.5, -h, h, h)
  g.restore()
 }

 // Bespoke Peach-Valley Stronghold Architecture (art/peach-valley-stronghold.webp, 1200x400:
 // col 0 = dead-level straight palisade wall [12,168,376,224],
 // col 1 = dead-level straight open stockade gate [412,124,376,268],
 // col 2 = hand-painted octagonal carved stone command dais [812,111,376,281]).
 let palFlankCache = new Map()
 function getPalisadeFlank(dx, dy, h) {
  const key = dx + ',' + dy + ',' + h
  if (palFlankCache.has(key)) return palFlankCache.get(key)
  if (!imgArch.naturalWidth) return null
  // Slice crisp upright pointed timber logs from our native stronghold palisade wall (col 0)
  // and step 13 tightly overlapped posts smoothly along the angled isometric flank (matches FortArt.stockade!)
  const rx = Math.ceil(Math.abs(dx) * 0.5 + 16)
  const ry = Math.ceil(Math.abs(dy) * 0.5 + 4)
  const cv = SeaMemory.canvas()
  cv.width = rx * 4; cv.height = (h + ry * 2) * 2
  const g = cv.getContext('2d')
  g.scale(2, 2)
  const count = 13
  for (let i = 0; i < count; i++) {
   const q = i / (count - 1) - 0.5
   const px = rx + q * dx - 11
   const py = ry + q * dy
   const srcX = 36 + (i % 4) * 32
   g.drawImage(imgArch, srcX, 168, 34, 224, px, py, 22, h)
  }
  palFlankCache.set(key, cv)
  return cv
 }

 function makeRand(seed) {
  let s = seed >>> 0
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
 }

 function setup(w, nodes) {
  const byId = {}
  const list = SITES.map(s => {
   const o = { ...s, x: Math.round(s.u * edge), y: Math.round(s.v * edge) }
   byId[s.id] = o
   return o
  })

  const L1 = byId.L1, L2 = byId.L2, L3 = byId.L3, L4 = byId.L4, L5 = byId.L5
  const C1 = byId.C1, C2 = byId.C2, C3 = byId.C3, C4 = byId.C4

  const curve = (a, ctrl, b) => {
   const pts = []
   for (let k = 0; k <= 28; k++) {
    const t = k / 28, u = 1 - t
    pts.push({
     x: u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x,
     y: u * u * a.y + 2 * u * t * ctrl.y + t * t * b.y
    })
   }
   return pts
  }
  const addSpur = (a, ctrl, b, tag) => {
   const pts = curve(a, ctrl, b)
   const path = new Path2D()
   pts.forEach((p, i) => i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y))
   w.spurs.push({ pts, path, to: 'pv-' + tag })
  }

  // Valley trail network (rendered with painterly Foothills-style feathered dirt roads!)
  addSpur(L2, { x: (L2.x + L1.x) / 2, y: L1.y + 70 }, { x: L1.x - 120, y: L1.y + 62 }, 'gate-village')
  addSpur({ x: L1.x + 120, y: L1.y + 42 }, { x: (L1.x + L3.x) / 2, y: L1.y + 110 }, { x: L3.x - 40, y: L3.y + 120 }, 'village-orchard')
  addSpur({ x: L1.x - 20, y: L1.y + 150 }, { x: L4.x - 30, y: (L1.y + L4.y) / 2 }, { x: L4.x - 20, y: L4.y + 95 }, 'village-pavilion')
  addSpur({ x: L4.x - 30, y: L4.y + 110 }, { x: (L4.x + L5.x) / 2 - 80, y: (L4.y + L5.y) / 2 }, { x: L5.x + 30, y: L5.y + 60 }, 'pavilion-spring')
  addSpur({ x: L2.x - 40, y: L2.y + 70 }, { x: C1.x + 20, y: (L2.y + C1.y) / 2 }, { x: C1.x, y: C1.y + 20 }, 'gate-c1')
  addSpur({ x: C1.x + 90, y: C1.y + 10 }, { x: (C1.x + L4.x) / 2, y: L4.y + 70 }, { x: L4.x - 50, y: L4.y + 95 }, 'c1-pavilion')
  addSpur({ x: L3.x + 40, y: L3.y - 80 }, { x: (L3.x + C2.x) / 2 + 80, y: (L3.y + C2.y) / 2 }, { x: C2.x, y: C2.y + 40 }, 'orchard-c2')
  addSpur({ x: C2.x - 80, y: C2.y - 10 }, { x: (C2.x + C3.x) / 2, y: C3.y + 110 }, { x: C3.x + 20, y: C3.y + 75 }, 'c2-c3')
  addSpur({ x: L4.x + 120, y: L4.y + 95 }, { x: (L4.x + C4.x) / 2, y: C4.y + 80 }, { x: C4.x, y: C4.y + 245 }, 'pavilion-c4')
  addSpur({ x: L3.x + 55, y: L3.y + 115 }, { x: C4.x - 120, y: (L3.y + C4.y) / 2 }, { x: C4.x, y: C4.y + 245 }, 'orchard-c4')

  const keepR = { L1:210, L2:220, L3:320, L4:350, L5:280, C1:310, C2:330, C3:300, C4:410 }
  for (const s of list) {
   const r = keepR[s.id] || 280
   w.clearings.push({ x: s.x, y: s.y, r })
   w.keep.push({ x: s.x, y: s.y, r: r - 12 })
  }

  const addProp = (sheet, col, row, x, y, size, opts = {}) => {
   w.features.push({
    pv: true, sheet, col, row,
    kind: 'pv-' + sheet + '-' + col + '-' + row,
    x: Math.round(x), y: Math.round(y), size,
    flip: !!opts.flip,
    walkable: !!opts.walkable,
    solidR: opts.solidR ?? Math.round(size * 0.16),
    sway: !!opts.sway,
    glow: opts.glow || null,
    bob: !!opts.bob,
    site: opts.site || ''
   })
  }

  const addPalWall = (x, y, size, flip = false, angle = 0) => {
   w.features.push({
    pv: true, palWall: true, kind: 'pv-pal-h',
    x: Math.round(x), y: Math.round(y), size, width: Math.round(size * 1.68),
    flip, angle, solidR: 16
   })
  }

  const addPalFlank = (x, y, dx, dy, size) => {
   w.features.push({
    pv: true, palFlank: true, kind: 'pv-pal-v',
    x: Math.round(x), y: Math.round(y), size, side: [dx, dy], solidR: 12
   })
  }

  // ---- L1 · MONKEY VILLAGE HUB (0.74, 0.68) ----
  addProp('lm',   2, 0, L1.x + 158, L1.y + 42, 118, { solidR: 26, site: 'L1', glow: 'lantern' }) // Fruit & Blossom Tea Stall
  addProp('lm',   2, 2, L1.x + 226, L1.y + 68, 56,  { solidR: 12, site: 'L1' })                  // Peach Baskets & Ladder
  addProp('camp', 1, 2, L1.x - 240, L1.y + 18, 86,  { solidR: 10, site: 'L1', glow: 'lantern' }) // Watch-Lantern Post (moved off the Village orchard discovery spot)

  // ---- L2 · WISTERIA MOON-GATE (0.61, 0.69) ----
  addProp('lm',   1, 0, L2.x, L2.y - 8, 178, { walkable: true, solidR: 0, site: 'L2', glow: 'lantern' })
  w.features.push({ pv: true, blockerOnly: true, kind: 'pv-jamb', x: L2.x - 66, y: L2.y - 12, size: 22, solidR: 16 })
  w.features.push({ pv: true, blockerOnly: true, kind: 'pv-jamb', x: L2.x + 66, y: L2.y - 12, size: 22, solidR: 16 })
  addProp('camp', 1, 2, L2.x - 102, L2.y + 52, 82, { solidR: 10, site: 'L2', glow: 'lantern' })
  addProp('camp', 1, 2, L2.x + 102, L2.y + 52, 82, { solidR: 10, flip: true, site: 'L2', glow: 'lantern' })
  w.features.push({ kind: 'env_cherry', x: L2.x - 165, y: L2.y - 24, size: 138 })
  w.features.push({ kind: 'env_peach',  x: L2.x + 168, y: L2.y - 18, size: 132 })
  w.features.push({ kind: 'env_petals', x: L2.x - 24,  y: L2.y + 38, size: 54 })
  w.features.push({ kind: 'env_petals', x: L2.x + 42,  y: L2.y + 62, size: 48 })

  // ---- L3 · GOLDEN PEACH ORCHARD (0.86, 0.71) ----
  // Stepped hand-painted stone terrace walls flanking the upper tiers (leaving lower tea brazier & baskets fully open!)
  for (const ty of [L3.y - 76, L3.y - 4]) {
   for (const tx of [-152, 152]) {
    w.features.push({ kind: 'env_terracewall', x: L3.x + tx, y: ty, size: 78, flip: tx > 0, walkable: true })
   }
  }
  addProp('lm', 0, 1, L3.x - 148, L3.y - 118, 136, { solidR: 18, site: 'L3' })
  addProp('lm', 0, 1, L3.x + 6,   L3.y - 134, 146, { solidR: 18, flip: true, site: 'L3' })
  addProp('lm', 0, 1, L3.x + 152, L3.y - 112, 132, { solidR: 18, site: 'L3' })
  addProp('lm', 0, 1, L3.x - 178, L3.y - 18,  126, { solidR: 16, flip: true, site: 'L3' })
  addProp('lm', 0, 1, L3.x + 166, L3.y - 12,  130, { solidR: 16, site: 'L3' })
  addProp('lm', 1, 1, L3.x + 62,  L3.y + 64,  84,  { solidR: 18, site: 'L3', glow: 'brazier' })
  addProp('lm', 2, 2, L3.x - 108, L3.y + 64,  72,  { solidR: 16, site: 'L3' })
  addProp('lm', 2, 2, L3.x + 148, L3.y + 76,  58,  { solidR: 14, flip: true, site: 'L3' })
  w.features.push({ kind: 'pinkflowers', x: L3.x - 92, y: L3.y - 54, size: 32 })
  w.features.push({ kind: 'pinkflowers', x: L3.x + 96, y: L3.y - 52, size: 32 })
  w.features.push({ kind: 'env_silvergrass', x: L3.x - 184, y: L3.y + 44, size: 42 })
  w.features.push({ kind: 'env_silvergrass', x: L3.x + 188, y: L3.y + 40, size: 44, flip: true })

  // ---- L4 · BLOSSOM PAVILION & POND (0.73, 0.80) ----
  addProp('lm',   0, 0, L4.x - 74,  L4.y - 16, 174, { solidR: 26, site: 'L4', glow: 'lantern' })
  addProp('lm',   0, 1, L4.x - 188, L4.y - 34, 152, { solidR: 18, site: 'L4' })
  addProp('lm',   0, 1, L4.x + 228, L4.y - 46, 128, { solidR: 16, flip: true, site: 'L4' })
  addProp('lm',   2, 1, L4.x + 76,  L4.y + 44, 134, { walkable: true, solidR: 0, site: 'L4' })
  addProp('lm',   1, 2, L4.x + 154, L4.y + 72, 90,  { walkable: true, solidR: 0, bob: true, site: 'L4' })
  addProp('camp', 1, 2, L4.x - 144, L4.y + 74, 78,  { solidR: 10, site: 'L4', glow: 'lantern' })
  // Natural mossy cliff rocks & shoreline reeds/ferns framing the cascade and pond
  w.features.push({ kind: 'env_cliffedge',   x: L4.x + 112, y: L4.y - 84, size: 112 })
  w.features.push({ kind: 'env_mossboulder', x: L4.x + 62,  y: L4.y - 62, size: 62 })
  w.features.push({ kind: 'env_mossboulder', x: L4.x + 162, y: L4.y - 62, size: 64, flip: true })
  w.features.push({ kind: 'env_reeds',       x: L4.x + 234, y: L4.y + 32, size: 48 })
  w.features.push({ kind: 'env_waterfern',   x: L4.x + 214, y: L4.y + 92, size: 42 })
  w.features.push({ kind: 'env_reeds',       x: L4.x + 24,  y: L4.y + 104, size: 44, flip: true })
  w.features.push({ kind: 'env_petals',      x: L4.x - 52,  y: L4.y + 62, size: 56 })

  // ---- L5 · WHISPERING SPRING SHRINE (0.71, 0.93) ----
  addProp('lm',   0, 2, L5.x + 58, L5.y - 18, 148, { solidR: 26, site: 'L5', glow: 'shrine' })
  addProp('camp', 1, 2, L5.x + 6,  L5.y + 68, 78,  { solidR: 10, site: 'L5', glow: 'lantern' })
  addProp('camp', 1, 2, L5.x + 114, L5.y + 68, 78, { solidR: 10, flip: true, site: 'L5', glow: 'lantern' })
  w.features.push({ kind: 'env_wisteriarock', x: L5.x - 146, y: L5.y - 54, size: 96 })
  w.features.push({ kind: 'env_wisteriarock', x: L5.x - 42,  y: L5.y - 86, size: 92, flip: true })
  w.features.push({ kind: 'env_cliffedge',    x: L5.x + 148, y: L5.y - 52, size: 112 })
  w.features.push({ kind: 'env_cherry',       x: L5.x + 178, y: L5.y + 14, size: 132 })
  w.features.push({ kind: 'env_mossboulder',  x: L5.x - 166, y: L5.y + 38, size: 58 })
  w.features.push({ kind: 'env_waterfern',    x: L5.x - 134, y: L5.y + 68, size: 42 })
  w.features.push({ kind: 'env_reeds',        x: L5.x - 24,  y: L5.y + 52, size: 42 })

  // ---- C1 · PETAL-GATE ROADBLOCK (0.58, 0.81) — Pilot In-Game Grounded Section ----
  addProp('camp', 0, 0, C1.x - 134, C1.y + 38, 122, { solidR: 26, site: 'C1' })
  addProp('camp', 1, 0, C1.x - 112, C1.y - 56, 88,  { solidR: 22, site: 'C1' })
  addProp('camp', 1, 0, C1.x - 24,  C1.y - 98, 86,  { solidR: 22, flip: true, site: 'C1' })
  addProp('camp', 1, 0, C1.x + 18,  C1.y + 104, 88, { solidR: 22, site: 'C1' })
  addProp('camp', 2, 0, C1.x + 88,  C1.y - 96, 128, { solidR: 8, sway: true, site: 'C1' })
  addProp('camp', 2, 0, C1.x + 158, C1.y - 46, 116, { solidR: 8, flip: true, sway: true, site: 'C1' })
  addProp('camp', 1, 1, C1.x + 56,  C1.y + 18, 98,  { solidR: 18, site: 'C1', glow: 'fire' })
  addProp('lm',   0, 1, C1.x - 188, C1.y - 36, 146, { solidR: 22, flip: true, site: 'C1' })
  addProp('lm',   0, 1, C1.x + 188, C1.y - 68, 152, { solidR: 22, site: 'C1' })
  addProp('lm',   0, 1, C1.x + 178, C1.y + 66, 132, { solidR: 20, flip: true, site: 'C1' })

  // ---- C2 · THE WITHERED GROVE (0.89, 0.62) ----
  addProp('camp', 0, 1, C2.x - 134, C2.y - 26, 98,  { solidR: 20, site: 'C2' })
  addProp('camp', 0, 1, C2.x - 86,  C2.y + 72, 82,  { solidR: 18, flip: true, site: 'C2' })
  addProp('camp', 0, 1, C2.x + 124, C2.y + 78, 84,  { solidR: 18, site: 'C2' })
  addProp('camp', 2, 1, C2.x + 126, C2.y - 54, 142, { solidR: 28, site: 'C2' })
  addProp('lm',   2, 2, C2.x + 162, C2.y + 18, 68,  { solidR: 14, site: 'C2' })
  addProp('camp', 1, 1, C2.x - 4,   C2.y + 8,  92,  { solidR: 18, site: 'C2', glow: 'fire' })
  addProp('camp', 2, 0, C2.x - 166, C2.y - 82, 118, { solidR: 8, sway: true, site: 'C2' })
  addProp('camp', 1, 0, C2.x - 14,  C2.y + 114, 82, { solidR: 20, site: 'C2' })
  w.features.push({ kind: 'env_cherry', x: C2.x - 196, y: C2.y - 124, size: 138 })
  w.features.push({ kind: 'env_peach',  x: C2.x + 206, y: C2.y - 98,  size: 134 })

  // ---- C3 · JADE-BANK SMUGGLER'S LANDING (0.80, 0.58) ----
  // 100% Valley artwork (Timber Jetty & Skiff, Open Lean-To & Weapon Rack, Watch-Lantern Post, Campfire, Spikes, Banner)
  addProp('camp', 0, 2, C3.x - 124, C3.y - 58, 156, { solidR: 28, site: 'C3' })
  addProp('camp', 2, 1, C3.x + 132, C3.y - 54, 138, { solidR: 26, site: 'C3' })
  addProp('camp', 1, 2, C3.x - 18,  C3.y - 88, 96,  { solidR: 10, site: 'C3', glow: 'lantern' })
  addProp('camp', 1, 1, C3.x + 12,  C3.y + 14, 92,  { solidR: 18, site: 'C3', glow: 'fire' })
  addProp('camp', 1, 0, C3.x - 122, C3.y + 78, 84,  { solidR: 20, site: 'C3' })
  addProp('camp', 1, 0, C3.x + 114, C3.y + 76, 84,  { solidR: 20, flip: true, site: 'C3' })
  addProp('camp', 2, 0, C3.x + 180, C3.y + 18, 116, { solidR: 8, sway: true, site: 'C3' })
  addProp('lm',   2, 2, C3.x - 74,  C3.y - 14, 62,  { solidR: 12, site: 'C3' })
  w.features.push({ kind: 'env_reeds',  x: C3.x - 208, y: C3.y - 64, size: 46 })
  w.features.push({ kind: 'env_cherry', x: C3.x - 196, y: C3.y - 12, size: 128 })

  // ---- C4 · CRIMSON ARBOR STRONGHOLD (0.91, 0.88) ----
  // 100% bespoke Peach Blossom Valley Stronghold architecture (zero pasted paper halos, straight front-facing gate!)
  // North palisade (5 seamlessly overlapping segments spanning -264..+264)
  for (let j = 0; j < 5; j++) addPalWall(C4.x - 220 + j * 110, C4.y - 184, 72, !!(j % 2), 0)
  // Angled isometric west & east side palisades (natural compound taper matching FortArt Red Ridge!)
  for (let i = 0; i < 4; i++) addPalFlank(C4.x - 266 - i * 5, C4.y - 134 + i * 92, -5, 94, 72)
  for (let i = 0; i < 4; i++) addPalFlank(C4.x + 266 + i * 5, C4.y - 134 + i * 92, 5, 94, 72)
  // South palisade walls joining flush at dead-level baseline into BOTH wings of the straight Open Stockade Gate!
  addPalWall(C4.x - 226, C4.y + 188, 72, false, 0)
  addPalWall(C4.x - 124, C4.y + 188, 72, true,  0)
  addPalWall(C4.x + 124, C4.y + 188, 72, false, 0)
  addPalWall(C4.x + 226, C4.y + 188, 72, true,  0)
  // Dead-straight front-facing Fortified Stockade Gate (matches wall log height & iron straps 1:1!)
  w.features.push({ pv: true, palGate: true, kind: 'pv-gate', x: C4.x, y: C4.y + 190, size: 102, width: 144, walkable: true, solidR: 0, site: 'C4' })
  w.features.push({ pv: true, blockerOnly: true, kind: 'pv-gate-l', x: C4.x - 62, y: C4.y + 186, size: 28, solidR: 20 })
  w.features.push({ pv: true, blockerOnly: true, kind: 'pv-gate-r', x: C4.x + 62, y: C4.y + 186, size: 28, solidR: 20 })
  // Hand-painted Octagonal Carved Stone Command Dais (sorts cleanly underneath Colossal Tree roots & characters!)
  w.features.push({ pv: true, palDais: true, kind: 'pv-dais', x: C4.x, y: C4.y - 132, size: 174, width: 232, drawOffY: 96, walkable: true, solidR: 0, site: 'C4' })
  // Colossal Crimson-Sash Blossoming Tree crowning the Carved Stone Command Dais
  addProp('cast', 3, 0, C4.x, C4.y - 104, 218, { solidR: 32, site: 'C4' })
  // Twin Watch-Lanterns, Campfire Braziers, Crimson Banners, Lean-To Tent & Spikes (100% Valley sheet!)
  addProp('camp', 1, 1, C4.x - 104, C4.y - 78, 76,  { solidR: 16, site: 'C4', glow: 'fire' })
  addProp('camp', 1, 1, C4.x + 104, C4.y - 78, 76,  { solidR: 16, flip: true, site: 'C4', glow: 'fire' })
  addProp('camp', 2, 0, C4.x - 172, C4.y - 106, 126, { solidR: 8, sway: true, site: 'C4' })
  addProp('camp', 2, 0, C4.x + 172, C4.y - 106, 126, { solidR: 8, flip: true, sway: true, site: 'C4' })
  addProp('camp', 2, 1, C4.x - 196, C4.y + 38,  118, { solidR: 24, site: 'C4' })
  addProp('camp', 1, 0, C4.x + 196, C4.y + 66,  86,  { solidR: 20, flip: true, site: 'C4' })
  addProp('camp', 1, 2, C4.x + 196, C4.y - 18,  88,  { solidR: 10, site: 'C4', glow: 'lantern' })
  addProp('lm',   2, 2, C4.x - 186, C4.y + 114, 62,  { solidR: 14, site: 'C4' })

  const npcs = [
   { id:'teaVendor',     site:'L1', name:'Blossom Tea Vendor',   action:'Tea Shop · Vendor', x:L1.x + 126, y:L1.y + 58, castCol:0, scale:0.90, size:58 },
   { id:'orchardBao',    site:'L3', name:'Orchard Keeper Bao',   action:'Talk · Keeper Bao', x:L3.x - 18,  y:L3.y + 46, castCol:1, scale:1.00, size:65 },
   { id:'blossomSpirit', site:'L4', name:'Peach Blossom Spirit', action:'Commune · Spirit',  x:L4.x - 6,   y:L4.y + 26, castCol:2, scale:1.10, size:72, float:true },
   { id:'springAltar',   site:'L5', name:'Whispering Spring',    action:'Offer Incense',     x:L5.x + 58,  y:L5.y + 28, castCol:-1 }
  ]

  const guardOffsets = {
   C1: [[-48, 42], [116, -24]],
   C2: [[-56, 36], [68, 34], [62, -48]],
   C3: [[-52, 26], [64, -14]],
   C4: [[-72, 26], [42, 4]]
  }
  const camps = [C1, C2, C3, C4].map(c => {
   c.guards = c.roster.map((unit, idx) => {
    const [dx, dy] = (guardOffsets[c.id] && guardOffsets[c.id][idx]) || [0, 0]
    return {
     unit, x: c.x + dx, y: c.y + dy, homeX: c.x + dx, homeY: c.y + dy,
     boss: unit === 'PV_Commander', seed: idx * 2 + c.tier, region: 0, slot: unit === 'PV_Commander' ? 3 : 1,
     hp: 1, max: 1, heading: idx % 2 ? -1 : 1
    }
   })
   return c
  })

  w.peachValley = { sites: list, byId, npcs, camps }
 }

 // Painterly ground rendering directly into 512px cached tiles — matching Foothills brushwork & organic texture!
 // The bare earth of each place, for painted-ground.js: place, offset, half width and height, tint.
 const YARDS = [['L2', 0, 12, 165, 112], ['L3', 0, 60, 205, 92], ['L3', 0, -44, 62, 84], ['L4', -74, -4, 158, 110], ['L5', 58, 16, 124, 92], ['C1', 0, 0, 262, 192], ['C2', 0, 0, 280, 206, '#6d553e70'], ['C3', 12, 20, 232, 162], ['C4', 0, 6, 350, 264, '#a0602f60']]
 const yards = pv => YARDS.map(([id, x, y, rx, ry, tint]) => ({ x: pv.byId[id].x + x, y: pv.byId[id].y + y, rx, ry, tint }))

 function ground(g, w, X, Y) {
  const pv = w.peachValley
  if (!pv) return
  const near = (s, pad) => Math.abs(s.x - (X + 256)) < pad + 300 && Math.abs(s.y - (Y + 256)) < pad + 300

  function wash(x, y, rx, ry, col, a = 1) {
   g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(rx, ry)
   const zero = col.startsWith('rgba(') ? col.replace(/[\d.]+\)$/, '0)') : 'rgba(0,0,0,0)'
   const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1)
   gr.addColorStop(0, col); gr.addColorStop(0.57, col); gr.addColorStop(1, zero)
   g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore()
  }

  function dot(x, y, rx, ry, col, rot = 0) {
   g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill()
  }

  // Foothills-style weathered hand-cut stone stair slab
  function stoneStep(x, y, width, height, alt, R) {
   g.fillStyle = '#685c4d'; g.beginPath(); g.roundRect(x - width / 2, y + 2, width, height + 2, 3); g.fill()
   g.fillStyle = alt ? '#b8ad94' : '#ccbda2'; g.beginPath(); g.roundRect(x - width / 2, y, width, height, 3); g.fill()
   g.fillStyle = 'rgba(255,244,210,0.62)'; g.fillRect(x - width / 2 + 2, y + 0.5, width - 4, 1.5)
   for (let m = 0; m < 8; m++) {
    dot(x - width / 2 + 4 + R() * (width - 8), y + 2 + R() * (height - 3), 1 + R() * 2, 0.7 + R() * 0.6, R() < 0.5 ? 'rgba(92,72,50,0.28)' : 'rgba(255,248,232,0.45)', R() * 3)
   }
  }

  // Foothills-style organic soil clearing with feathered rim, pebbles & grain flecks (like FortArt.ground)
  function dirtClearing(cx, cy, rx, ry, rimCol, soilCol, seedId, petals = true) {
   const R = makeRand(seedId)
   g.save(); g.globalAlpha = 0.82
   if (!window.PaintedGround?.ready()) {   // else the yard is already there
   wash(cx, cy, rx * 1.18, ry * 1.18, rimCol)
   wash(cx, cy - 4, rx, ry, soilCol)
   for (let j = 0; j < 34; j++) {
    const t = j * 2.4, s = 0.55 + R() * 0.38
    wash(cx + Math.cos(t) * rx * 0.75 * s, cy + Math.sin(t) * ry * 0.75 * s, 58 + R() * 44, 48 + R() * 38, soilCol)
   }
   g.globalAlpha = 1
   for (let j = 0; j < 780; j++) {
    const a = R() * 6.28, d = Math.sqrt(R())
    const x = cx + Math.cos(a) * d * rx * 0.94, y = cy + Math.sin(a) * d * ry * 0.92
    const s = R()
    dot(x, y, 1 + s * 6.5, 0.4 + s * 1.9, j % 3 ? 'rgba(118,68,34,0.10)' : 'rgba(255,246,204,0.22)', (R() - 0.5) * 0.6)
    if (j % 16 === 0 && d > 0.42) {
     dot(x, y, 3.6, 1.9, 'rgba(89,62,43,0.48)')
     dot(x, y - 1.2, 3.4, 1.5, '#b69c74')
     dot(x - 0.8, y - 1.9, 1.9, 0.8, '#ecd9b2')
    }
   }
   }
   g.globalAlpha = 1
   if (petals) {
    for (let j = 0; j < 85; j++) {
     const a = R() * 6.28, d = 0.22 + R() * 0.82
     dot(cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, 2.2 + R() * 1.8, 1.1 + R() * 0.8, R() < 0.68 ? 'rgba(248,180,202,0.75)' : 'rgba(255,242,246,0.8)', R() * 6)
    }
   }
   g.restore()
  }

  // Painterly water pond matching app.js Jade River water texture (organic multi-lobe bank + stone rim)
  function organicPond(cx, cy, rx, ry, seedId) {
   const R = makeRand(seedId)
   const waterFill = (typeof tex === 'function' && tex(g, 'water', 0.45)) || '#4aa8ba'
   const traceLobe = (sx, sy) => {
    g.beginPath()
    const N = 36
    for (let i = 0; i <= N; i++) {
     const a = (i / N) * Math.PI * 2
     const wob = 1 + 0.065 * Math.sin(a * 3 + seedId) + 0.045 * Math.cos(a * 5 - seedId * 0.7)
     const px = cx + Math.cos(a) * sx * wob
     const py = cy + Math.sin(a) * sy * wob
     if (i === 0) g.moveTo(px, py); else g.lineTo(px, py)
    }
    g.closePath()
   }
   wash(cx, cy + 4, rx * 1.32, ry * 1.34, 'rgba(98,128,84,0.46)')
   g.save()
   traceLobe(rx + 14, ry + 11); g.fillStyle = 'rgba(122,102,74,0.68)'; g.fill()
   traceLobe(rx + 6, ry + 5);   g.fillStyle = '#8b7756'; g.fill()
   traceLobe(rx, ry);           g.fillStyle = waterFill; g.fill()
   // Soft turquoise shallow sheen in center + recessed north shadow
   g.clip()
   wash(cx - rx * 0.14, cy - ry * 0.12, rx * 0.82, ry * 0.72, 'rgba(118,224,218,0.45)')
   wash(cx, cy - ry * 0.78, rx * 0.95, ry * 0.35, 'rgba(24,52,60,0.34)')
   g.restore()
   // Scattered hand-painted shoreline pebbles & mossy bank stones
   for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + R() * 0.14
    const wob = 1 + 0.065 * Math.sin(a * 3 + seedId) + 0.045 * Math.cos(a * 5 - seedId * 0.7)
    const sx = cx + Math.cos(a) * (rx + 5 + R() * 6) * wob
    const sy = cy + Math.sin(a) * (ry + 4 + R() * 5) * wob
    dot(sx, sy + 1.5, 5 + R() * 5, 2.8 + R() * 2.2, 'rgba(54,48,38,0.42)', a)
    dot(sx, sy, 4.6 + R() * 4.5, 2.4 + R() * 2, i % 2 ? '#9f9b8c' : '#bab6a6', a)
    dot(sx - 1, sy - 1, 2.5 + R() * 2, 1.2 + R(), 'rgba(242,238,224,0.65)', a)
   }
  }

  // ---- L2 · WISTERIA MOON-GATE: Weathered Monkey-Village-style flagstones & petal drift ----
  const L2 = pv.byId.L2
  if (near(L2, 240)) {
   dirtClearing(L2.x, L2.y + 12, 175, 118, 'rgba(182,168,112,0.55)', 'rgba(222,194,142,0.72)', 202, true)
   const R = makeRand(202)
   for (let row = -2; row <= 4; row++) {
    for (let col = -1; col <= 1; col++) {
     const sx = L2.x + col * 34 + (row % 2) * 8
     const sy = L2.y - 36 + row * 21
     stoneStep(sx, sy, 31, 14, (row + col) & 1, R)
    }
   }
  }

  // ---- L3 · GOLDEN PEACH ORCHARD: Organic terraced sunlit slopes + weathered flagstones (no flat boxes!) ----
  const L3 = pv.byId.L3
  if (near(L3, 320)) {
   const R = makeRand(303)
   wash(L3.x, L3.y - 108, 240, 88, 'rgba(154,178,94,0.52)')
   wash(L3.x, L3.y - 24,  255, 92, 'rgba(174,190,104,0.52)')
   dirtClearing(L3.x, L3.y + 60, 215, 94, 'rgba(182,168,108,0.62)', 'rgba(224,194,136,0.78)', 305, true)
   // Central weathered stone steps climbing between the 3 hand-painted terrace walls
   for (let s = 0; s < 10; s++) {
    stoneStep(L3.x, L3.y - 96 + s * 17, 56 + (s % 2) * 4, 11, s & 1, R)
   }
   // Hand-painted stepping stones around the Stone Tea Brazier
   for (const [i, [dx, dy]] of [[-42, 8], [44, 6], [4, 34]].entries()) {
    if (typeof sprite === 'function') sprite(g, 'step' + (i % 4 + 1), L3.x + 56 + dx, L3.y + 64 + dy, 18)
   }
  }

  // ---- L4 · BLOSSOM PAVILION & POND: Painterly courtyard + organic Jade-River-style Lotus Pond ----
  const L4 = pv.byId.L4
  if (near(L4, 340)) {
   dirtClearing(L4.x - 74, L4.y - 4, 165, 114, 'rgba(176,164,108,0.55)', 'rgba(226,198,148,0.74)', 404, true)
   const px = L4.x + 112, py = L4.y + 42
   organicPond(px, py, 134, 78, 408)
   // Natural tapered cascade foam pouring from mossy cliff rocks into pond
   const cg = g.createLinearGradient(px, py - 92, px, py - 24)
   cg.addColorStop(0, 'rgba(232,254,252,0.88)'); cg.addColorStop(0.55, 'rgba(128,218,220,0.75)'); cg.addColorStop(1, 'rgba(74,168,186,0)')
   g.fillStyle = cg
   g.beginPath()
   g.moveTo(px - 14, py - 88); g.lineTo(px + 14, py - 88)
   g.quadraticCurveTo(px + 22, py - 54, px + 28, py - 24)
   g.lineTo(px - 28, py - 24)
   g.quadraticCurveTo(px - 22, py - 54, px - 14, py - 88)
   g.closePath(); g.fill()
   wash(px, py - 24, 34, 13, 'rgba(236,255,254,0.68)')
   // Hand-painted stepping stones from Pavilion to Arched Bridge
   for (const [i, [sx, sy]] of [[-44, 42], [-18, 56], [8, 62], [32, 58], [-12, 86], [24, 92]].entries()) {
    if (typeof sprite === 'function') sprite(g, 'step' + (i % 4 + 1), L4.x + sx, L4.y + sy, 21)
   }
  }

  // ---- L5 · WHISPERING SPRING SHRINE: Organic Cliffside Spring + Foothills-style stone stairs ----
  const L5 = pv.byId.L5
  if (near(L5, 290)) {
   const R = makeRand(505)
   wash(L5.x, L5.y - 44, 240, 118, 'rgba(72,92,82,0.52)')
   dirtClearing(L5.x + 58, L5.y + 16, 128, 96, 'rgba(156,154,124,0.58)', 'rgba(208,194,162,0.75)', 512, true)
   organicPond(L5.x - 94, L5.y + 18, 82, 50, 509)   // after the yard's earth, or it cuts the pool in half
   for (let s = 0; s < 5; s++) {
    stoneStep(L5.x + 58, L5.y + 38 + s * 13, 78 - s * 3, 10, s & 1, R)
   }
   for (let i = 0; i < 48; i++) {
    dot(L5.x - 140 + R() * 240, L5.y - 76 + R() * 54, 2.8 + R() * 2.2, 1.8 + R(), R() < 0.65 ? 'rgba(176,138,224,0.68)' : 'rgba(214,186,246,0.74)', R() * 6)
   }
  }

  // ---- C1 · PETAL-GATE ROADBLOCK ----
  const C1 = pv.byId.C1
  if (near(C1, 310)) {
   dirtClearing(C1.x, C1.y, 265, 195, 'rgba(168,150,86,0.66)', 'rgba(216,182,126,0.82)', 601, true)
   // Organic in-ground earth contact washes & campfire scorch so every C1 structure sits planted into the soil!
   wash(C1.x + 56,  C1.y + 12, 46, 26, 'rgba(78,52,32,0.44)')   // campfire scorch/ash bed
   wash(C1.x - 134, C1.y + 32, 64, 30, 'rgba(104,74,42,0.34)')  // spilled cart wheel ruts & shadow
   wash(C1.x - 112, C1.y - 60, 44, 18, 'rgba(98,70,40,0.28)')   // west spike barricade base
   wash(C1.x - 24,  C1.y - 102,44, 18, 'rgba(98,70,40,0.28)')   // north spike barricade base
   wash(C1.x + 18,  C1.y + 100,44, 18, 'rgba(98,70,40,0.28)')   // south spike barricade base
   wash(C1.x + 88,  C1.y - 100,26, 13, 'rgba(92,66,38,0.34)')   // banner cairn 1 base
   wash(C1.x + 158, C1.y - 50, 24, 12, 'rgba(92,66,38,0.34)')   // banner cairn 2 base
   wash(C1.x - 188, C1.y - 40, 56, 22, 'rgba(72,62,36,0.34)')   // west peach tree root shade
   wash(C1.x + 188, C1.y - 72, 58, 23, 'rgba(72,62,36,0.34)')   // northeast peach tree root shade
   wash(C1.x + 178, C1.y + 62, 48, 20, 'rgba(72,62,36,0.30)')   // southeast cherry tree root shade
  }

  // ---- C2 · THE WITHERED GROVE ----
  const C2 = pv.byId.C2
  if (near(C2, 320)) {
   dirtClearing(C2.x, C2.y, 285, 210, 'rgba(128,112,78,0.72)', 'rgba(176,144,98,0.84)', 602, true)
   wash(C2.x - 4,   C2.y + 4,   54, 30, 'rgba(64,46,32,0.46)')   // campfire scorch bed
   wash(C2.x + 126, C2.y - 58,  66, 32, 'rgba(84,62,40,0.34)')   // lean-to tent base
   wash(C2.x - 134, C2.y - 30,  46, 22, 'rgba(72,54,36,0.36)')   // charred stump 1
   wash(C2.x - 86,  C2.y + 68,  38, 18, 'rgba(72,54,36,0.34)')   // charred stump 2
   wash(C2.x + 124, C2.y + 74,  38, 18, 'rgba(72,54,36,0.34)')   // charred stump 3
   wash(C2.x - 166, C2.y - 86,  24, 12, 'rgba(80,58,38,0.32)')   // banner base
   wash(C2.x - 14,  C2.y + 110, 42, 18, 'rgba(86,62,38,0.28)')   // south spikes base
  }

  // ---- C3 · JADE-BANK SMUGGLER'S LANDING ----
  const C3 = pv.byId.C3
  if (near(C3, 300)) {
   organicPond(C3.x - 118, C3.y - 98, 124, 68, 603)
   dirtClearing(C3.x + 12, C3.y + 20, 238, 165, 'rgba(156,144,94,0.66)', 'rgba(214,184,132,0.82)', 604, true)
   wash(C3.x + 12,  C3.y + 10,  46, 24, 'rgba(76,50,30,0.44)')   // campfire scorch
   wash(C3.x + 132, C3.y - 58,  64, 30, 'rgba(92,66,40,0.34)')   // lean-to tent base
   wash(C3.x - 18,  C3.y - 92,  24, 12, 'rgba(84,62,38,0.32)')   // watch-lantern base
   wash(C3.x - 122, C3.y + 74,  42, 18, 'rgba(94,68,40,0.28)')   // west spikes
   wash(C3.x + 114, C3.y + 72,  42, 18, 'rgba(94,68,40,0.28)')   // east spikes
   wash(C3.x + 180, C3.y + 14,  24, 12, 'rgba(88,64,38,0.32)')   // banner base
  }

  // ---- C4 · CRIMSON ARBOR STRONGHOLD (Painterly Foothills-consistent boss ring + weathered masonry dais!) ----
  const C4 = pv.byId.C4
  if (near(C4, 420)) {
   const R = makeRand(608)
   dirtClearing(C4.x, C4.y + 6, 365, 275, 'rgba(154,116,74,0.76)', 'rgba(208,166,114,0.86)', 609, true)
   // Subtle trampled border path hugging inside the perimeter palisade (soft organic wash, zero flat boxes!)
   wash(C4.x, C4.y - 148, 255, 26, 'rgba(126,90,54,0.34)')
   wash(C4.x - 242, C4.y, 26, 175, 'rgba(126,90,54,0.32)')
   wash(C4.x + 242, C4.y, 26, 175, 'rgba(126,90,54,0.32)')
   // Hand-carved circular stone fighting ring (same weathered segmented stone block craft as Red Ridge!)
   dot(C4.x, C4.y + 38, 138, 96, 'rgba(92,58,34,0.44)')
   if (window.PaintedGround?.ready()) PaintedGround.ring(g, C4.x, C4.y + 34, 134, 92)
   else dot(C4.x, C4.y + 34, 134, 92, '#dec090')
   for (let j = 0; j < 44; j++) {
    const t = j * Math.PI / 22
    g.beginPath(); g.ellipse(C4.x, C4.y + 34, 130, 88, 0, t, t + 0.132)
    g.lineWidth = 8.5; g.strokeStyle = j % 3 ? '#9f7d58' : '#b49269'; g.stroke()
    g.beginPath(); g.ellipse(C4.x, C4.y + 32, 130, 88, 0, t, t + 0.128)
    g.lineWidth = 2; g.strokeStyle = '#ffebc0'; g.stroke()
   }
   // Subtle inner weathered flagstones & warm soil grain over the boss circle (grounded into earth like Red Ridge!)
   for (let j = 0; j < 18; j++) {
    const a = j * Math.PI / 9
    g.beginPath(); g.ellipse(C4.x, C4.y + 34, 62, 42, 0, a, a + 0.28)
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(136,104,70,0.34)'; g.stroke()
   }
   for (let j = 0; j < 260; j++) {
    const a = R() * 6.28, d = Math.sqrt(R()), s = R()
    dot(C4.x + Math.cos(a) * d * 124, C4.y + 34 + Math.sin(a) * d * 82, 1 + s * 6, 0.5 + s * 1.8, j % 3 ? 'rgba(122,78,42,0.12)' : 'rgba(255,244,200,0.20)', (R() - 0.5) * 0.6)
   }
   // Soft contact shadow wash beneath the hand-painted Carved Stone Command Dais (zero flat code rectangles!)
   wash(C4.x, C4.y - 84, 132, 62, 'rgba(68,50,34,0.44)')
   // Soft ground contact washes under palisade perimeter & doorway approach
   wash(C4.x, C4.y + 190, 68, 28, 'rgba(148,118,78,0.42)')
   // Crimson fallen blossom petals drifting across the boss arena
   for (let i = 0; i < 110; i++) {
    const a = R() * 6.28, d = 0.2 + R() * 0.85
    dot(C4.x + Math.cos(a) * d * 240, C4.y + Math.sin(a) * d * 175, 2.4 + R() * 2, 1.2 + R() * 0.9, R() < 0.65 ? 'rgba(246,168,194,0.82)' : 'rgba(184,48,44,0.52)', R() * 6)
   }
  }
 }

 function blocks(o, list) {
  if (o.walkable || !o.solidR) return
  if (o.palFlank && o.side) {
   for (let i = -2; i <= 2; i++) list.push({ x: o.x + i * o.side[0] / 5, y: o.y + i * o.side[1] / 5 - 6, r: 10, pv: true })
   return
  }
  if (o.palWall) {
   for (const dx of [-o.width * 0.36, 0, o.width * 0.36]) list.push({ x: o.x + dx, y: o.y - 8, r: 12, pv: true })
   return
  }
  list.push({ x: o.x, y: o.y - Math.max(4, o.solidR * 0.45), r: o.solidR, pv: true })
 }

 // Solid water ponds in Peach Blossom Valley (L4 Blossom Pond excluding its arched bridge, L5 Spring Pond, C3 River Pond).
 function solid(w, x, y) {
  const pv = w?.peachValley
  if (!pv) return false
  const L4 = pv.byId.L4
  if (L4) {
   const px = L4.x + 112, py = L4.y + 42
   const onBridge = Math.abs(x - (L4.x + 76)) < 54 && Math.abs(y - (L4.y + 44)) < 26
   if (!onBridge && ((x - px) / 128) ** 2 + ((y - py) / 72) ** 2 < 1) return true
  }
  const L5 = pv.byId.L5
  if (L5 && ((x - (L5.x - 94)) / 76) ** 2 + ((y - (L5.y + 18)) / 44) ** 2 < 1) return true
  const C3 = pv.byId.C3
  if (C3 && ((x - (C3.x - 118)) / 116) ** 2 + ((y - (C3.y - 98)) / 60) ** 2 < 1) return true
  return false
 }

 // Smooth circle push-out for Valley camp barricades & props during active combat so Wukong and foes cannot walk through spikes or carts.
 function resolveCombat(r, ent, pad = 12) {
  const camp = r?.roam?.pack?.pvCamp
  const feats = r?.land?.wild?.features
  if (!camp || !feats) return
  if (!camp._combatBlocks) {
   const list = []
   for (const o of feats) {
    if (!o.pv || o.walkable || !o.solidR) continue
    if (o.site === camp.id || Math.hypot(o.x - camp.x, o.y - camp.y) < 340) blocks(o, list)
   }
   camp._combatBlocks = list
  }
  for (const b of camp._combatBlocks) {
   const dx = ent.x - b.x, dy = ent.y - b.y, d = Math.hypot(dx, dy), minD = b.r + pad
   if (d < minD) {
    const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0
    ent.x = b.x + nx * minD
    ent.y = b.y + ny * minD
   }
  }
 }

 function drawProp(o, x, y, r) {
  if (o.blockerOnly) return
  const t = r.fxTime || r.time || 0
  const fade = (!o.palDais && o.y > r.py + 8 && o.y - r.py < o.size + 26 && Math.abs(o.x - r.px) < (o.width || o.size) * 0.44) ? 0.38 : 1

  if (o.palDais) {
   if (!imgArch.naturalWidth) return
   c.save()
   const dy = y + (o.drawOffY || 0)
   drawShadow(c, x, dy - 6, o.width * 0.96, o.size * 0.55)
   c.translate(x, dy)
   c.drawImage(imgArch, 812, 111, 376, 281, -o.width * 0.5, -o.size, o.width, o.size)
   c.restore()
   return
  }

  if (o.palGate) {
   if (!imgArch.naturalWidth) return
   c.save()
   for (const s of [-1, 1]) drawShadow(c, x + s * o.width * 0.36, y, o.width * 0.36, o.size * 0.6)
   c.translate(x, y)
   if (fade < 1) c.globalAlpha = fade
   c.drawImage(imgArch, 412, 124, 376, 268, -o.width * 0.5, -o.size, o.width, o.size)
   c.restore()
   return
  }

  if (o.palWall) {
   if (!imgArch.naturalWidth) return
   c.save()
   drawShadow(c, x, y, o.width * 0.98, o.size * 0.65)
   c.translate(x, y)
   if (o.angle) c.rotate(o.angle)
   if (o.flip) c.scale(-1, 1)
   if (fade < 1) c.globalAlpha = fade
   c.drawImage(imgArch, 12, 168, 376, 224, -o.width * 0.5, -o.size, o.width, o.size)
   c.restore()
   return
  }

  if (o.palFlank && o.side) {
   const panel = getPalisadeFlank(o.side[0], o.side[1], o.size)
   if (!panel) return
   c.save()
   c.translate(x, y)
   c.drawImage(panel, -panel.width / 4, -panel.height / 4 - o.size * 0.5, panel.width / 2, panel.height / 2)
   c.restore()
   return
  }

  const img = o.sheet === 'lm' ? imgLM : o.sheet === 'camp' ? imgCamp : imgCast
  if (!img.naturalWidth) return
  const bobY = o.bob ? Math.sin(t * 2.2 + o.x * 0.02) * 2.2 : 0

  c.save()
  if (!o.bob) drawShadow(c, x, y, o.size * 0.88, o.size * 0.65)
  c.translate(x, y + bobY)
  if (o.sway) c.transform(1, 0, 0.042 * Math.sin(t * 2.1 + o.x * 0.01), 1, 0, 0)
  drawCell(c, img, o.col, o.row, 0, 0, o.size, o.flip, fade)

  if (o.glow === 'fire' || o.glow === 'brazier') {
   const oy = -o.size * (o.glow === 'fire' ? 0.34 : 0.42)
   const rad = o.size * (0.68 + 0.05 * Math.sin(t * 8.5 + o.x))
   const lg = c.createRadialGradient(0, oy, 0, 0, oy, rad)
   lg.addColorStop(0, 'rgba(255,244,158,0.62)'); lg.addColorStop(0.45, 'rgba(255,148,46,0.22)'); lg.addColorStop(1, 'rgba(255,130,32,0)')
   c.fillStyle = lg; c.fillRect(-rad, oy - rad, rad * 2, rad * 2)
   for (let j = 0; j < 5; j++) {
    const q = (t * 0.62 + j * 0.21) % 1
    c.fillStyle = 'rgba(255,222,126,' + (1 - q) + ')'
    c.fillRect(Math.sin(j * 5 + t * 3) * 8, oy - o.size * 0.6 * q, 2, 2.5)
   }
  } else if (o.glow === 'lantern') {
   const oy = -o.size * 0.62, rad = o.size * 0.56
   const lg = c.createRadialGradient(0, oy, 0, 0, oy, rad)
   lg.addColorStop(0, 'rgba(255,236,158,0.42)'); lg.addColorStop(1, 'rgba(255,200,92,0)')
   c.fillStyle = lg; c.fillRect(-rad, oy - rad, rad * 2, rad * 2)
  } else if (o.glow === 'shrine' && typeof MountainRender !== 'undefined') {
   MountainRender.shrine(c, 0, -8, has(156))
  }
  c.restore()
 }

 function drawWorld(r, cy, h) {
  const pv = r.land.wild?.peachValley
  if (!pv) return
  const t = r.time || 0
  const wing = (typeof gameHUD !== 'undefined' && gameHUD.wing) ? gameHUD.wing : 0

  // L4 Waterfall animated foam & ripples
  const L4 = pv.byId.L4
  const l4x = L4.x - r.px + 200, l4y = L4.y - r.py + cy
  if (l4x > -280 - wing && l4x < 680 + wing && l4y > -200 && l4y < h + 240) {
   const cx = l4x + 112, ctop = l4y - 46
   c.save()
   for (let k = 0; k < 5; k++) {
    const q = (t * 1.45 + k * 0.2) % 1
    c.fillStyle = 'rgba(232,255,254,' + (0.65 * Math.sin(Math.PI * q)) + ')'
    c.fillRect(cx - 14 + k * 6.5, ctop + q * 54, 3.2, 14)
   }
   c.strokeStyle = 'rgba(235,255,254,0.58)'; c.lineWidth = 2
   const rr = 14 + (t * 22) % 24
   c.globalAlpha = Math.max(0, 1 - rr / 38)
   c.beginPath(); c.ellipse(cx, ctop + 56, rr, rr * 0.45, 0, 0, Math.PI * 2); c.stroke()
   c.restore()
  }

  // L5 Whispering Spring gentle ripples
  const L5 = pv.byId.L5
  const l5x = L5.x - r.px + 200, l5y = L5.y - r.py + cy
  if (l5x > -240 - wing && l5x < 640 + wing && l5y > -180 && l5y < h + 220) {
   c.save()
   const rr = 16 + (t * 16) % 42
   c.strokeStyle = 'rgba(218,255,250,' + Math.max(0, 0.55 - rr / 82) + ')'; c.lineWidth = 1.8
   c.beginPath(); c.ellipse(l5x - 94, l5y + 18, rr, rr * 0.55, 0, 0, Math.PI * 2); c.stroke()
   c.restore()
  }

  // Friendly NPCs (0.9x Tea Vendor, 1.0x Orchard Keeper Bao, 1.1x Peach Blossom Spirit)
  const safeTop = (typeof gameHUD !== 'undefined' && gameHUD.live) ? 124 : 74
  for (const n of pv.npcs) {
   const x = n.x - r.px + 200, y = n.y - r.py + cy
   if (x < -90 - wing || x > 490 + wing || y < -80 || y > h + 110) continue
   if (n.castCol >= 0) {
    const hover = n.float ? Math.sin(t * 2.4) * 5.5 - 4 : Math.sin(t * 3.1 + n.x) * 1.1
    drawShadow(c, x, y + 3, n.size * 0.72, n.size * 0.36)
    drawCell(c, imgCast, n.castCol, 0, x, y + hover, n.size, r.px < n.x)
    if (n.float) {
     for (let j = 0; j < 4; j++) {
      const a = t * 1.3 + j * 1.57
      c.fillStyle = 'rgba(255,196,216,0.82)'
      c.beginPath(); c.ellipse(x + Math.cos(a) * 26, y - 34 + Math.sin(a) * 14, 3.2, 1.6, a, 0, Math.PI * 2); c.fill()
     }
    }
    if (y - n.size - 10 >= safeTop) mapLabel(x, y - n.size - 10, n.name, '#ffe8b8')
   } else if (n.id === 'springAltar') {
    const sy = Math.max(safeTop, y - 118)
    placeLabel(x, sy, has(156) ? '✦ Whispering Spring' : '◇ Whispering Spring', has(156) ? '#9effdf' : '#ffe6a8')
   }
  }

  // Overworld enemy camp patrols (5 unique Valley cutouts at exact 0.85x-1.45x relative scales!)
  if (r.travel) {
   c.save(); c.translate(200 - r.px, cy - r.py)
   const viewer = { x: r.px, fxTime: r.fxTime, buff: r.buff }
   for (const camp of pv.camps) {
    const sx = camp.x - r.px + 200, sy = camp.y - r.py + cy
    if (sx < -260 - wing || sx > 660 + wing || sy < -220 || sy > h + 240) continue
    if (!has(camp.flag)) {
     for (const gUnit of camp.guards) {
      gUnit.heading = r.px >= gUnit.x ? 1 : -1
      drawFoe(gUnit, viewer, true)
     }
    }
   }
   c.restore()
  }

  // Area signage only drawn when safely below the mobile top HUD bar (zero HUD overlap!)
  for (const s of pv.sites) {
   const x = s.x - r.px + 200, y = s.y - r.py + cy
   if (x < -120 - wing || x > 520 + wing || y < -120 || y > h + 180) continue
   if (s.kind === 'camp') {
    const done = has(s.flag)
    const lift = s.id === 'C4' ? 208 : 138
    const ly = y - lift
    if (ly >= safeTop) placeLabel(x, ly, (done ? '✓ ' : '⚔ ') + s.id + ' · ' + s.name, done ? '#9effc8' : '#ffb8a6')
   } else if (s.id === 'L2' || s.id === 'L3' || s.id === 'L4') {
    const lift = s.id === 'L4' ? 186 : s.id === 'L2' ? 168 : 158
    const ly = y - lift
    if (ly >= safeTop) placeLabel(x, ly, '❀ ' + s.name, '#ffdce8')
   }
  }

  // Valley compass arrow when navigating to a chosen Valley landmark or camp
  if (r.pvGoal && r.travel && !r.travel.full) {
   const dx = r.pvGoal.x - r.px, dy = r.pvGoal.y - r.py, d = Math.hypot(dx, dy)
   if (d > 110) {
    const a = Math.atan2(dy, dx)
    c.save(); c.translate(200 + Math.cos(a) * 136, cy + Math.sin(a) * 136); c.rotate(a)
    c.fillStyle = '#ffb2cc'; c.strokeStyle = '#521d32'; c.lineWidth = 2
    c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, -9); c.lineTo(-4, 0); c.lineTo(-9, 9); c.closePath()
    c.fill(); c.stroke(); c.restore()
   }
  }
 }

 function inValley(r) {
  if (!r?.land?.wild?.peachValley || r.subzone || r.trial || r.hall || r.vista) return false
  return r.px > edge * 0.48 && r.py > edge * 0.50
 }

 const guideBtn = document.createElement('button')
 guideBtn.id = 'valleyGuide'
 guideBtn.textContent = 'Valley ›'
 guideBtn.hidden = true
 guideBtn.style.cssText = 'background:linear-gradient(180deg,#5b2842,#3b182a);border:1px solid #f0aac2;color:#ffeaf1'
 guideBtn.onclick = () => openGuide(run)

 function clearedCount() {
  return CAMP_FLAGS.filter(f => typeof has === 'function' && has(f)).length
 }

 function sync(r) {
  if (!guideBtn.parentNode) {
   const ta = document.getElementById('taskActions')
   if (ta) ta.append(guideBtn)
  }
  const show = !!(active && r?.travel && !r.travel.full && r.land?.wild?.peachValley && !r.subzone && !r.trial && !r.hall && !r.vista && (inValley(r) || r.pvPreview))
  if (guideBtn.hidden === show) guideBtn.hidden = !show
 }

 function nearNpc(r) {
  const pv = r?.land?.wild?.peachValley
  if (!pv || !r.travel) return null
  return pv.npcs.find(n => Math.hypot(r.px - n.x, r.py - n.y) < 86) || null
 }

 // Exact dirt clearing centers & dodge-friendly arena radii aligned to ground() dirtClearing() calls
 const ARENA_SPECS = {
  C1: { dx: 0,  dy: 0,  r: 278, wide: false },
  C2: { dx: 0,  dy: 0,  r: 298, wide: false },
  C3: { dx: 12, dy: 20, r: 268, wide: false },
  C4: { dx: 0,  dy: 6,  r: 356, wide: true  }
 }

 // Auto-Trigger on Camp Entry (no manual "Start Raid" button!):
 // Walking into an uncleared Valley camp clearing automatically wakes enemies, slides in the combat HUD, and flashes a non-blocking banner.
 function checkEntry(r) {
  if (!r?.travel || r.travel.full || !r.land?.wild?.peachValley || r.subzone || r.trial || r.hall || r.vista) return false
  if ((r.time || 0) < (r.pvGraceUntil || 0)) return false
  const camp = r.land.wild.peachValley.camps.find(c => {
   if (has(c.flag)) return false
   const sp = ARENA_SPECS[c.id] || { dx: 0, dy: 0, r: 278 }
   return Math.hypot(r.px - (c.x + sp.dx), r.py - (c.y + sp.dy)) < Math.min(182, sp.r * 0.62)
  })
  if (!camp) return false
  startCampBattle(r, camp)
  return true
 }

 function nearCamp(r) {
  const pv = r?.land?.wild?.peachValley
  if (!pv || !r.travel) return null
  return pv.camps.find(c => !has(c.flag) && Math.hypot(r.px - c.x, r.py - c.y) < 168) || null
 }

 function prompt(r) {
  if (!r?.travel || !r.land?.wild?.peachValley || r.subzone || r.trial) return ''
  const npc = nearNpc(r)
  if (npc) return npc.action
  if (r.pvGoal) {
   const d = Math.hypot(r.pvGoal.x - r.px, r.pvGoal.y - r.py)
   if (d < 92) return 'Arrived · ' + r.pvGoal.id
   return r.pvAuto ? 'Stop walking' : 'Walk to ' + r.pvGoal.id
  }
  return ''
 }

 function startCampBattle(r, camp) {
  const spec = ARENA_SPECS[camp.id] || { dx: 0, dy: 0, r: 278, wide: false }
  const arenaX = camp.x + spec.dx, arenaY = camp.y + spec.dy, arenaR = spec.r
  const hpTable = { PV_Raider: 58, PV_Slinger: 40, PV_Smuggler: 78, PV_Brute: 112, PV_Commander: 320 }
  const armorTable = { C1: 0, C2: 2, C3: 6, C4: 9 }
  const foes = camp.roster.map((unit, idx) => {
   const hp = hpTable[unit] || 60
   const ox = arenaX + [34, -78, 82][idx]
   const oy = arenaY + [-14, -52, -46][idx]
   const boss = unit === 'PV_Commander'
   return {
    x: ox, y: oy, homeX: ox, homeY: oy, region: 0,
    featured: boss, boss, slot: boss ? 3 : unit === 'PV_Slinger' ? 2 : 1,
    seed: idx * 3 + camp.tier, kind: boss ? 1 : 0, role: 'punch', unit,
    hp, max: hp, cycle: 0, t: 0.45 + idx * 0.35, faceAngle: Math.PI / 2,
    pvArmor: armorTable[camp.id] || 0
   }
  })
  const pack = { pvCamp: camp, name: camp.name, cx: arenaX, cy: arenaY, arenaX, arenaY, arenaR, wide: spec.wide, foes }
  r.pvGoal = null; r.pvAuto = false
  engageRoam(r, pack)
  if (r.combat && typeof Fighter !== 'undefined') Object.assign(r.combat, Fighter.rank())
  r.battleTime = 0
  if (typeof MobAnimator !== 'undefined') MobAnimator.begin(r)
  if (typeof gameHUD !== 'undefined' && gameHUD.banner) {
   gameHUD.banner(camp.name, 'Peach Blossom Valley')
  }
 }

 function afterFight(r, won, camp, dealt) {
  if (!camp) return
  r.mobFX = null
  if (won) {
   if (!has(camp.flag)) r.collected.push(camp.flag)
   r.hp = Math.min(stats.hp, r.hp + 25)
   r.message = '✓ ' + camp.name + ' cleared · Recovered ' + camp.reward + ' (' + clearedCount() + '/4)'
   if (typeof gameHUD !== 'undefined' && gameHUD.receipt) {
    gameHUD.receipt(camp.name + ' Cleared', '+25 HP · ' + camp.reward + (dealt ? ' · ' + dealt + ' dmg' : ''))
   }
  } else {
   r.message = 'Retreated from ' + camp.name + ' · Regroup'
  }
  r.notice = r.time + 3.6
  if (!r.pvPreview && !freeMode) saveQuest(r)
 }

 function showCard(icon, over, title, copy, buttons) {
  trailPause()
  panel.innerHTML = '<section class="campCard"><header><span></span><div><small></small><h2></h2></div></header><p></p><div class="jobs"></div></section>'
  panel.querySelector('header span').textContent = icon
  panel.querySelector('small').textContent = over
  panel.querySelector('h2').textContent = title
  panel.querySelector('p').textContent = copy
  const box = panel.querySelector('.jobs')
  for (const [label, fn, gold] of buttons) {
   const b = document.createElement('button')
   b.textContent = label
   if (gold) b.className = 'gold'
   b.onclick = () => { fn(); if (!panel.innerHTML) trailResume() }
   box.append(b)
  }
  const close = document.createElement('button')
  close.textContent = 'Close'
  close.onclick = () => trailResume()
  box.append(close)
  deck()
 }

 function visitNpc(r, n) {
  const done = clearedCount()
  if (n.id === 'teaVendor') {
   showCard('🍵', 'L1 · MONKEY VILLAGE HUB', 'Blossom Tea Vendor',
    'Freshly steeped peach-blossom tea! Drink a cup before raiding the valley camps, or rest by the well.',
    [
     ['Sip Blossom Tea (Restore +40 HP · Free)', () => {
      r.hp = Math.min(stats.hp, r.hp + 40)
      r.message = 'Blossom Dew Tea restored +40 HP'; r.notice = r.time + 2.8
      trailResume()
     }, true],
     ['Open Valley Guide', () => openGuide(r)]
    ])
  } else if (n.id === 'orchardBao') {
   const copy = done === 4
    ? (has(157) ? 'The golden peach terraces bloom in peace thanks to you, Great Sage!' : 'All four raider camps have fallen! Take this Golden Peach Elixir (+10% Power & Full HP).')
    : 'Raiders from the Crimson Arbor have seized the outer groves (' + done + '/4 camps cleared). Drive them from C1 through C4!'
   const btns = []
   if (done === 4 && !has(157)) {
    btns.push(['Claim Valley Reward (+10% Power)', () => {
     r.collected.push(157); r.power *= 1.10; r.hp = stats.hp
     r.message = 'Valley Liberated! +10% Power & Full HP'; r.notice = r.time + 3.6
     if (!r.pvPreview && !freeMode) saveQuest(r)
     trailResume()
    }, true])
   } else {
    if (!has(150)) { r.collected.push(150); if (!r.pvPreview && !freeMode) saveQuest(r) }
    const nextCamp = r.land.wild.peachValley.camps.find(c => !has(c.flag))
    if (nextCamp) btns.push(['Guide to ' + nextCamp.id + ' · ' + nextCamp.name, () => { walkTo(r, nextCamp.id); trailResume() }, true])
   }
   btns.push(['Open Valley Guide', () => openGuide(r)])
   showCard('🍑', 'L3 · GOLDEN PEACH ORCHARD', 'Orchard Keeper Bao', copy, btns)
  } else if (n.id === 'blossomSpirit') {
   const claimed = has(155)
   showCard('🌸', 'L4 · BLOSSOM PAVILION & POND', 'Peach Blossom Spirit',
    claimed
     ? 'The turquoise cascade sings softly. Rest beside the lotus pond whenever your spirit grows weary.'
     : 'Welcome to the heart of Peach Blossom Valley. Accept the Blossom Blessing to strengthen your vow.',
    [
     [claimed ? 'Rest by the Pond (Full HP)' : 'Receive Blossom Blessing (+8% Power & Full HP)', () => {
      if (!claimed) { r.collected.push(155); r.power *= 1.08; if (!r.pvPreview && !freeMode) saveQuest(r) }
      r.hp = stats.hp
      r.message = claimed ? 'Rested by the Blossom Pond · Full HP' : 'Blossom Blessing · +8% Power & Full HP'
      r.notice = r.time + 3.2
      trailResume()
     }, true]
    ])
  } else if (n.id === 'springAltar') {
   const lit = has(156)
   showCard('⛩', 'L5 · WHISPERING SPRING SHRINE', 'Whispering Spring Altar',
    lit
     ? 'Your crimson ribbon sways above the turquoise spring. The mountain listens.'
     : 'Light incense at the cliffside spring altar and tie a vow ribbon beneath the cascading wisteria.',
    [
     [lit ? 'Drink Spring Water (Full HP)' : 'Tie Vow Ribbon (+10% Power & Full HP)', () => {
      if (!lit) { r.collected.push(156); r.power *= 1.10; if (!r.pvPreview && !freeMode) saveQuest(r) }
      r.hp = stats.hp
      r.message = lit ? 'Whispering Spring refreshed your HP' : '✦ Whispering Spring blessed · +10% Power'
      r.notice = r.time + 3.4
      trailResume()
     }, true]
    ])
  }
 }

 function action(r) {
  if (!r?.travel || !r.land?.wild?.peachValley || r.subzone || r.trial) return false
  const npc = nearNpc(r)
  if (npc) { visitNpc(r, npc); return true }
  const camp = nearCamp(r)
  if (camp) { startCampBattle(r, camp); return true }
  if (r.pvGoal) {
   const d = Math.hypot(r.pvGoal.x - r.px, r.pvGoal.y - r.py)
   if (d < 92) {
    if (r.pvGoal.kind === 'camp' && !has(r.pvGoal.flag)) startCampBattle(r, r.pvGoal)
    else { r.pvGoal = null; r.pvAuto = false }
    return true
   }
   r.pvAuto = !r.pvAuto
   if (r.pvAuto && r.travel) r.travel.auto = false
   return true
  }
  return false
 }

 function steer(r) {
  if (!r?.pvGoal || !r.pvAuto || !r.travel) return null
  const dx = r.pvGoal.x - r.px, dy = r.pvGoal.y - r.py, d = Math.hypot(dx, dy)
  if (d < 64) {
   r.pvAuto = false
   if (r.pvGoal.kind !== 'camp') r.pvGoal = null
   return [0, 0]
  }
  const ang = Math.atan2(dy, dx), step = 28
  if (!r.land.solid(r.px + Math.cos(ang) * step, r.py + Math.sin(ang) * step)) return [dx, dy]
  for (const off of [0.55, -0.55, 1.05, -1.05, 1.55, -1.55]) {
   const a2 = ang + off
   if (!r.land.solid(r.px + Math.cos(a2) * step, r.py + Math.sin(a2) * step)) {
    return [Math.cos(a2) * 100, Math.sin(a2) * 100]
   }
  }
  return [dx, dy]
 }

 function walkTo(r, id) {
  const site = r?.land?.wild?.peachValley?.byId?.[id]
  if (!site) return
  r.pvGoal = site; r.pvAuto = true
  if (r.travel) r.travel.auto = false
  r.message = 'Walking to ' + site.id + ' · ' + site.name
  r.notice = r.time + 2.5
 }

 function warp(id) {
  const r = run
  const site = r?.land?.wild?.peachValley?.byId?.[id]
  if (!site) return false
  const offsets = { L1:[0,84], L2:[0,76], L3:[0,96], L4:[0,96], L5:[58,92], C1:[0,126], C2:[0,122], C3:[0,118], C4:[0,74] }
  const [dx, dy] = offsets[id] || [0, 96]
  if (r.travel?.full && typeof toggleMap === 'function') toggleMap()
  if (!r.travel) {
   r.travel = {}; r.foes = []; r.combat = null; r.mobFX = null; r.roam = null
  }
  r.px = site.x + dx; r.py = site.y + dy
  r.pvGoal = null; r.pvAuto = false
  if (r.travel) r.travel.auto = false
  r.message = (site.kind === 'camp' ? '⚔ ' : '❀ ') + site.id + ' · ' + site.name
  r.notice = r.time + 2.6
  if (typeof deck === 'function') deck()
  if (typeof paint === 'function') paint()
  return true
 }

 function openGuide(r) {
  if (!r?.land?.wild?.peachValley) return
  trailPause()
  const done = clearedCount()
  panel.innerHTML = `<section class="campCard" style="max-height:76vh;overflow-y:auto">
   <header><span>🌸</span><div><small>PEACH BLOSSOM VALLEY · ${done}/4 CAMPS</small><h2>Valley camps</h2></div></header>
   <p>Explore five blossom landmarks and clear four escalating raider camps from the Petal-Gate Roadblock to Crimson Arbor Stronghold.</p>
   <div class="jobs" id="pvGuideList"></div>
  </section>`
  const list = panel.querySelector('#pvGuideList')
  for (const s of r.land.wild.peachValley.sites) {
   const cleared = s.kind === 'camp' && has(s.flag)
   const b = document.createElement('button')
   b.style.cssText = 'text-align:left;display:flex;justify-content:space-between;align-items:center;gap:8px'
   b.innerHTML = '<span><b>' + s.id + '</b> · ' + s.name + '</span><small style="opacity:.82">' +
    (s.kind === 'camp' ? (cleared ? '✓ Cleared' : '⚔ Raid') : '❀ Visit') + '</small>'
   b.onclick = () => {
    if (r.pvPreview) { trailResume(); warp(s.id) }
    else { walkTo(r, s.id); trailResume() }
   }
   list.append(b)
  }
  const close = document.createElement('button')
  close.textContent = 'Close'; close.className = 'gold'
  close.onclick = () => trailResume()
  list.append(close)
  deck()
 }

 // Short names for the mountain map. Monkey Village (L1) is the map's own Village label.
 const MAP_NAMES = { L2:'Moon Gate', L3:'Peach Orchard', L4:'Blossom Pavilion', L5:'Spring Shrine',
  C1:'Petal Gate', C2:'Withered Grove', C3:'Jade Landing', C4:'Crimson Arbor' }
 function mapPlaces(r) {
  return (r.land?.wild?.peachValley?.sites || []).filter(s => MAP_NAMES[s.id])
   .map(s => ({ x:s.x, y:s.y, name:MAP_NAMES[s.id], camp:s.kind === 'camp', done:s.kind === 'camp' && has(s.flag) }))
 }
 BirdMap.places.push(mapPlaces)

 return { yards,
  setup, ground, blocks, solid, resolveCombat, drawProp, drawWorld,
  sync, checkEntry, prompt, action, steer, afterFight,
  openGuide, walkTo, warp, startCampBattle, mapPlaces,
  clearedCount
 }
})()
window.PeachValley = PeachValley
