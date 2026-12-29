// Only runs inside the iPhone app (update-game.command adds it to the game's page).
// It fixes the few things that work in Safari but not in an app.
(() => {
 // On the website the game must know when it is offline, so nothing here may run there.
 if (location.protocol !== 'capacitor:' && !window.Capacitor?.isNativePlatform?.()) return

 // All art is inside the app, so the game never needs to skip pictures when the phone is offline.
 Object.defineProperty(navigator, 'onLine', {get: () => true, configurable: true})

 // The app hands over sound files without a success code, and the game would then ignore them.
 const realFetch = window.fetch.bind(window)
 window.fetch = async (...a) => {
  const r = await realFetch(...a)
  if (r.ok || r.status !== 0 || r.type === 'opaque') return r
  return new Response(await r.arrayBuffer(), {status: 200, headers: r.headers})
 }

 // Export progress: a web download does nothing in an app, so open the share sheet instead.
 const realClick = HTMLAnchorElement.prototype.click
 HTMLAnchorElement.prototype.click = function () {
  const backup = window.Capacitor?.Plugins?.Backup
  if (!this.download || !this.href.startsWith('blob:') || !backup) return realClick.call(this)
  realFetch(this.href).then(r => r.text()).then(text => backup.share({name: this.download, text}))
   .catch(() => alert('The backup could not be made. Please try again.'))
 }
})()
