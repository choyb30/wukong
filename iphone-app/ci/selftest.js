// Added only by the GitHub check, never to the real app. Drives the game and logs lines starting with SELFTEST.
(() => {
 const say = (k, v) => console.log('SELFTEST ' + k + ' ' + (typeof v === 'string' ? v : JSON.stringify(v)))
 const wait = ms => new Promise(r => setTimeout(r, ms))
 addEventListener('error', e => say('error', String(e.message) + ' ' + (e.filename || e.target?.src || '') + ':' + e.lineno), true)
 addEventListener('unhandledrejection', e => say('rejection', String(e.reason)))
 addEventListener('load', async () => {
  try {
   const probe = document.createElement('div')
   probe.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
   document.body.append(probe)
   say('page', location.href + ' ' + innerWidth + 'x' + innerHeight + ' safe ' + getComputedStyle(probe).padding + ' secure ' + isSecureContext)
   if (!/index|\/$/.test(location.pathname)) return
   say('saved-before', localStorage.selftest || 'nothing'); localStorage.selftest = 'kept'
   say('backup-plugin', typeof window.Capacitor?.Plugins?.Backup?.share)
   for (const f of ['art/sfx/fight.m4a', 'art/sfx/steps.m4a', 'art/music/walk-1.m4a', 'art/music/fight.m4a']) {
    const r = await fetch(f), b = await r.arrayBuffer(), ctx = window.stAudio ||= new AudioContext()
    const d = await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); say('sound', f + ' ok=' + r.ok + ' seconds=' + d.duration.toFixed(1))
   }
   await document.fonts.ready; say('fonts', [...document.fonts].map(f => f.family + ':' + f.status))
   await wait(6000); say('safe-later', getComputedStyle(probe).padding + ' ' + innerWidth + 'x' + innerHeight + ' screen ' + screen.width + 'x' + screen.height); say('shot', '1-first-open'); await wait(4000)
   localStorage.wukong25_onboarding_v1 ||= '1'
   location.hash = 'foothills-fight-1'; await wait(14000); say('shot', '2-fight'); await wait(4000)
   location.hash = 'quests'; await wait(16000); say('shot', '3-map'); await wait(4000)
   let n = 0, t0 = performance.now(); await new Promise(done => { const f = () => { n++; performance.now() - t0 > 4000 ? done() : requestAnimationFrame(f) }; requestAnimationFrame(f) })
   say('frames-per-second', (n / 4).toFixed(0))
   location.hash = 'today'; await wait(2500); backup(); await wait(4000); say('shot', '4-backup'); await wait(4000)
   say('finished', 'yes')
  } catch (e) { say('stopped', String(e)) }
 })
})()
