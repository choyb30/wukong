// Reproducible iPhone-sized scene checks. replay-test.js handles live progression.
const fs = require('node:fs'), path = require('node:path')
const assert = require('node:assert/strict')
const { chromium, devices } = require('playwright')
const outDir = path.join(__dirname, 'snaps')
fs.mkdirSync(outDir, { recursive: true })

;(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'], serviceWorkers: 'block' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto((process.env.BASE_URL || 'http://127.0.0.1:8000') + '/#quests')
    await page.waitForFunction(() => !!run?.land?.route && props2.naturalWidth && places.naturalWidth)
    await page.evaluate(() => {
      active = false
      mountainTime.pause()
      // Freeze after the real interaction update, leaving the HUD visible.
      window.pose = (wave, point, ids = [], dx = 0, dy = 0) => {
        const r = run
        r.hall = null; r.wave = wave
        r.travel = {}
        r.collected = [99, 100 + wave, ...ids]
        r.px = point.x + dx
        r.py = point.y + dy
        r.action = ''
        r.companion = r.trial = null
        r.notice = 0
        r.time = 0
        startFight()
        explore(r, .02, 0, 0)
        active = false
      }
    })
    const snap = async (name, setup) => {
      await page.evaluate(setup)
      await page.evaluate(() => { active = false; paint() })
      await page.screenshot({ path: path.join(outDir, name + '.png') })
      console.log('Saved', name + '.png')
    }
    await snap('q2-reeds', () => pose(1, run.land.route.materials[0], [], 40, 32))
    await snap('q2-raft-built', () => {
      pose(1, run.land.route.raftLanding, [80,81,82])
      if (!missionAction(run) || !has(112) || run.wave !== 2) throw Error('Raft did not advance')
      startFight()
      explore(run, .02, 0, 0)
    })
    await snap('q3-bridgehead', () => pose(2, run.land.route.bridgeAmbush, [102,83,84,112], 0, 122))
    await snap('q4-eastern-ford', () => {
      const p = run.land.wild.fords.find(sp => sp.to === 'shortcut')?.crossing
      if (!p) throw Error('Missing ford')
      pose(3, p, [], 0, 75)
    })
    await snap('q4-falls', () => pose(3, run.land.wild.falls, [], 26, 56))
    await snap('q4-stone-hall', () => {
      pose(3, run.land.wild.secrets[0], [45,30])
      missionAction(run)
      paint()
    })
    await snap('q6-training-yard', () => pose(5, run.land.route.yard, [85]))
    await snap('q7-third-watch-gate', () => {
      mountainTime.set('third watch')
      pose(6, run.land.route.gate, [], 0, -58)
    })
    await snap('q8-shrine', () => {
      mountainTime.set('dawn')
      pose(7, run.land.shrines[2], [], 18, 25)
    })
    await snap('q9-stealth-pebble', () => {
      mountainTime.set('day')
      pose(8, run.land.route.pebbleSpot, [86])
      if (run.action !== 'Toss pebble') throw Error('Missing pebble')
    })
    await snap('q9-distraction', () => {
      missionAction(run)
      explore(run, .02, 0, 0)
      if (!run.sentryDistract) throw Error('Distraction failed')
    })
    await snap('q10-phase-two', () => {
      const n = run.land.nodes[9]
      pose(9, n, [], 0, 240)
      active = true
      if (run.travel) engage(run, n, false)
      run.y = n.y + 90
      run.foes = run.foes.slice(0,3)
      run.foes[0].hp = Math.floor(run.foes[0].max / 2)
      step(.03)
      if (!run.foes.some(f => f.featured && f.phase2)) throw Error('Missing second phase')
    })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exitCode = 1 })
