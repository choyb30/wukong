// Speed-up for tests that check rules, not pictures. The game still runs every step, but only draws one frame in
// EVERY, because drawing is most of the work on a computer without a graphics card. Never loaded by the game itself.
// A crash while drawing is still caught, since frames are still drawn, just fewer. Don't use it in picture or freeze tests.
module.exports=(context,every=12)=>context.addInitScript(every=>addEventListener('DOMContentLoaded',()=>{
 const draw=window.paint;let n=0
 window.paint=(...a)=>{if(n++%every===0)return draw(...a)}
}),every)
