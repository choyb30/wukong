// Only for the GitHub check. Reports every second whether sound runs, without any touch.
(() => {
 const say = v => console.log('SELFTEST ' + JSON.stringify(v))
 try { localStorage.wukong25_onboarding_v1 ||= '1' } catch {}
 const join = AudioNode.prototype.connect
 AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode) { const c = this.context; if (!c.ear) { c.ear = c.createAnalyser() } join.call(this, c.ear) } return join.call(this, d, ...a) }
 addEventListener('error', e => say({error: e.message}), true)
 document.addEventListener('visibilitychange', () => say({t: performance.now() | 0, hidden: document.hidden}))
 let n = 0
 const timer = setInterval(() => {
  const c = window.__wvUiAudioCtx; let level = null
  if (c?.ear) { const d = new Float32Array(2048); let s = 0; c.ear.getFloatTimeDomainData(d); for (const v of d) s += v * v; level = Math.round(10 * Math.log10(s / 2048 + 1e-12)) }
  say({t: performance.now() | 0, hidden: document.hidden, proto: location.protocol, ctx: c?.state || 'none', clock: c?.currentTime, level, type: navigator.audioSession?.type, os: navigator.audioSession?.state, dialogs: [...document.querySelectorAll('dialog[open]')].map(d => d.id), today: !document.getElementById('today')?.hidden, muted: document.getElementById('wvHomeBreeze')?.getAttribute('aria-pressed')})
  if (++n > 24) { clearInterval(timer); console.log('SELFTEST finished') }
 }, 1000)
})()
