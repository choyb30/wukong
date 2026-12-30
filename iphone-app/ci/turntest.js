// Only for the GitHub check: walks through the app and writes where it is, for TurnTests.swift.
(async () => {
 localStorage.wukong25_onboarding_v1 ||= '1'
 const wait = ms => new Promise(r => setTimeout(r, ms))
 const stage = async (n, s) => { const e = document.getElementById('ciStage') || document.body.appendChild(Object.assign(document.createElement('div'), {id: 'ciStage', style: 'position:fixed;left:45%;top:45%;z-index:2147483647;background:#fff;color:#000;font:12px sans-serif'})); e.textContent = 'STAGE ' + n; await wait(s * 1000) }
 // The page's hundreds of parts make the test's look at the screen time out: show it only the stage name.
 setInterval(() => { for (const e of document.body?.children || []) if (e.id !== 'ciStage') e.setAttribute('aria-hidden', 'true') }, 200)
 await new Promise(r => addEventListener('load', r)); await wait(6000)
 document.querySelectorAll('dialog[open]').forEach(d => d.close())
 await stage('home', 14); await stage('home-again', 16)
 location.hash = 'game'; await stage('start', 14)
 startFight(); active = true; await stage('game', 22)
 pauseFight(); await stage('pause', 14)
 location.hash = 'today'; await stage('back', 22)
 await stage('end', 600)
})()
