// The painted thunderstorm of the normal Home Screen (Hayden, 2026-12-31): storm clouds behind the first mountain, lightning together with
// the thunder of home-weather.js. Pictures: tools/make-home-storm.py. They load only when it storms. The training grounds have their own.
window.HomeStorm=(()=>{
 // HOME STORM TUNING
 const AREAS={foothills:'mountain-storm'}          // which story areas have a storm painting, in art/home-ui
 const PICTURE=[1080,3106],BOLTS=[200,560]         // size of the painting; where the bolts lie on it: top, height
 const STRIKE=11,SECOND=5.5                        // seconds between strikes; when the small one on the right follows
 const BRIGHT=.3                                   // how much the clouds light up
 const ART='art/home-ui/',body=document.body,today=document.getElementById('today')
 if(!today)return {on:()=>false,AREAS}
 const pc=(a,b)=>(a/b*100).toFixed(3)+'%',css=document.createElement('style'),box=document.createElement('div')
 css.textContent=`
#homeStorm{--mx:inherit;--my:inherit;position:absolute;inset:-24px;width:auto!important;max-width:none!important;margin:0!important;z-index:-2;overflow:hidden;pointer-events:none;transform:translate3d(calc(var(--mx,0)*-9px),calc(var(--my,0)*-6px),0) scale(1.06)} /* moves exactly like the painting, #today::before */
#homeStorm>div{position:absolute;left:0;right:0;top:0;aspect-ratio:${PICTURE.join('/')}}
#homeStorm i{position:absolute;top:${pc(BOLTS[0],PICTURE[1])};height:${pc(BOLTS[1],PICTURE[1])};width:50%;left:0;background:url(${ART}storm-bolts.webp) 0 0/200% 100% no-repeat}
#homeStorm i+i{left:50%;background-position:100% 0}
#homeStorm b{position:absolute;inset:0 0 auto;height:${pc(1000,PICTURE[1])};background:radial-gradient(60% 45% at 18% 26%,rgba(240,244,248,${BRIGHT}),rgba(240,244,248,0))}
body:not(.painted-storm) #homeStorm,body.playing #homeStorm{display:none}
body.painted-storm #today #v2Hero :is(.v2-headband-title,.v2-headband-buffs){color:#fff4d5;text-shadow:0 0 3px #1d2833,0 1px 4px #1d2833,0 0 12px rgba(29,40,51,.9)}
body.painted-storm :is(#wvCog,#wvHomeBreeze){color:#fff4d5!important}
body.painted-storm:is([data-anim=off],[data-motion=off]) #homeStorm{transform:scale(1.06)}
${Object.entries(AREAS).map(([a,n])=>`body.painted-storm[data-v2-area=${a}]:not(.playing) #today:not([hidden])::before{background-image:linear-gradient(to bottom,transparent 42%,rgba(18,28,20,.14) 68%,rgba(16,26,18,.38) 100%),linear-gradient(to bottom,var(--v2-sky-top,#fff) 0%,var(--v2-sky-mid,#fff) calc(310px + var(--v2-top-pad)),var(--v2-tone,#fff) calc(460px + var(--v2-top-pad)),var(--v2-tone,#fff) 100%),url(${ART}${n}.webp),none}`).join('\n')}`
 box.id='homeStorm';box.setAttribute('aria-hidden','true');box.innerHTML='<div><b></b><i></i><i></i></div>'
 const [lit,big,small]=box.firstElementChild.children,have={};let strikes=[]
 function fetchArt(name){
  if(have[name])return;have[name]=1
  Promise.all([name,'storm-bolts'].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=ok;i.onerror=no;i.src=ART+n+'.webp'}))).then(()=>{have[name]=2;check()},()=>setTimeout(()=>{have[name]=0;check()},9000))
 }
 function lightning(run){
  const still=body.dataset.anim==='off';lit.style.opacity=still?0:''            // animations off: the bolts simply stay
  if(!run||still){strikes.forEach(a=>a.cancel());strikes=[];return}
  if(strikes.length)return
  const bolt=[[0,0],[.05,1],[.16,.45],[.24,1],[.7,.9],[1.5,0],[STRIKE,0]],glow=[[0,0],[.06,1],[.16,.35],[.26,.8],[1,0],[STRIKE,0]]
  strikes=[[big,bolt,0],[lit,glow,0],[small,bolt,SECOND]].map(([e,k,at])=>{const a=e.animate(k.map(([t,opacity])=>({offset:t/STRIKE,opacity})),{duration:STRIKE*1e3,iterations:Infinity,fill:'backwards'});a.startTime=at*1e3;return a})
 }
 function check(){
  const d=body.dataset,name=!window.TrainingGrounds?.on&&d.weather==='Thunderstorm'&&AREAS[d.v2Area];if(name)fetchArt(name)
  const run=!!name&&have[name]===2
  if(run&&!box.isConnected){document.head.append(css);today.append(box)}
  if(body.classList.contains('painted-storm')!==run)body.classList.toggle('painted-storm',run)
  lightning(run&&!body.classList.contains('playing'))
 }
 new MutationObserver(check).observe(body,{attributes:true,attributeFilter:['data-weather','data-v2-area','data-anim','class']});check()
 return {on:()=>body.classList.contains('painted-storm'),AREAS}
})()
