// Added only by the GitHub check, never to the real app. Logs lines starting with SELFTEST.
addEventListener('error', e => console.log('SELFTEST error ' + e.message + ' ' + (e.filename || e.target?.src || '') + ':' + e.lineno), true)
addEventListener('load', async () => {
 const say = (k, v) => console.log('SELFTEST ' + k + ' ' + JSON.stringify(v)), wait = ms => new Promise(r => setTimeout(r, ms))
 try {
  localStorage.wukong25_onboarding_v1 ||= '1'
  if (!localStorage.selftest) { localStorage.selftest = 1; location.reload(); return }
  await wait(6000)
  document.querySelectorAll('dialog[open]').forEach(d => d.close()); await wait(1500)
  say('levels', levels)
  say('mounted', {focusButton: document.querySelectorAll('#mountainFocus').length, focusScreen: document.querySelectorAll('#quietVow').length, health: !!document.getElementById('healthSwitch'), bridges: Object.fromEntries(['vowHealth','vowWeather','vowCompanion','vowTaps'].map(n => [n, !!webkit.messageHandlers[n]]))})
  VowFocus.start(25, Date.now() - 1000, true)
  say('focus-bonus-after-25-minutes', VowFocus.rate())
  say('focus-saved', localStorage['vow.focus.v1'])
  say('shot', 'home'); await wait(5000)
  document.getElementById('mountainFocus').scrollIntoView({block: 'center'}); await wait(500)
  document.getElementById('mountainFocus').click(); await wait(2500); say('focus-open', !!document.querySelector('#quietVow[open]')); say('shot', 'focus'); await wait(5000)
  document.querySelectorAll('dialog[open]').forEach(d => d.close())
  location.hash = 'foothills-fight-1'; await wait(12000); say('shot', 'fight'); await wait(5000)
  say('finished', 'yes')
 } catch (e) { say('stopped', String(e)) }
})
