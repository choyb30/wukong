// Very hot and very cold days on the Home Screen, from the real temperature (body data-temp, set by home-ui-v2.js).
// Sets body data-heat or data-cold. Hot: warm light and the sun of the sunrise and sunset picture, burning hotter. Cold: pale light over the valley.
// The first and second Wukong have films for both (sweating, freezing, each awake and asleep): `LIVING` in home-ui-v2.js,
// made in Google Flow from the first picture of his normal film. The other forms keep theirs (Hayden, 2026-12-30). Sound: `HEAT`, `COLD` in home-weather.js.
window.HomeTemps=(()=>{
 // HOT AND COLD TUNING
 const HOT=35,HOT_NIGHT=28          // degrees Celsius from which it is a heatwave, by day and after dark
 const COLD=8                       // degrees Celsius from which down he freezes; snow always counts
 const TOO_WET=['Rain','Thunderstorm','Snow']   // no heatwave in these
 const SUN=50                       // size of the sun's disc in screen points; at sunrise it is 42 (home-ui-v2.css), its glow is in the css below
 const body=document.body,todayEl=document.getElementById('today')
 let built=false
 const css=document.createElement('style');css.textContent=`
.v2TempWash{position:absolute;inset:-24px;z-index:-1;pointer-events:none;opacity:0;transition:opacity 2.5s}
#v2HeatWash{background:linear-gradient(rgba(255,139,42,.44),rgba(255,184,84,.36) 300px,rgba(236,158,62,.34) 520px,rgba(150,84,30,.22))}
#v2ColdWash{background:linear-gradient(rgba(146,182,204,.5),rgba(206,224,232,.5) 300px,rgba(214,228,234,.46) 520px,rgba(120,146,160,.24))}
body[data-heat] #v2HeatWash,body[data-cold] #v2ColdWash{opacity:1}
body[data-light=night] #v2HeatWash{background:linear-gradient(rgba(168,72,52,.34),rgba(176,92,60,.26) 420px,rgba(90,40,34,.12))}
body[data-light=night] #v2ColdWash{background:linear-gradient(rgba(70,110,146,.34),rgba(120,160,186,.3) 420px,rgba(60,86,104,.16))}
#today #v2Hero>#v2HeatSun{display:none;position:absolute;left:50%;top:calc(${164-SUN/2}px + var(--v2-top-pad,0px));width:${SUN}px;height:${SUN}px;margin-left:-${SUN/2}px;z-index:0;pointer-events:none}
#v2HeatSun:before,#v2HeatSun:after{content:"";position:absolute;border-radius:50%}
#v2HeatSun:before{inset:-155px;background:radial-gradient(circle closest-side,rgba(255,190,84,.95) 14%,rgba(255,160,64,.62) 28%,rgba(255,136,50,.3) 52%,rgba(255,120,44,.09) 78%,rgba(255,120,44,0) 100%);animation:v2HeatSun 4.5s ease-in-out infinite}
#v2HeatSun:after{inset:0;background:radial-gradient(circle,#fffef4 0%,#fff3c0 60%,#ffd473 100%);box-shadow:0 0 26px 10px rgba(255,218,128,.9)}
body[data-heat]:not([data-light=night]) #today #v2Hero>#v2HeatSun{display:block}
body[data-heat]:not([data-light=night]) #today #v2Hero:after{display:none}
@keyframes v2HeatSun{0%,100%{transform:scale(.88);opacity:.8}50%{transform:scale(1.1);opacity:1}}
body[data-anim=off] #v2HeatSun:before,body[data-motion=off] #v2HeatSun:before{animation:none!important}
@media(prefers-reduced-motion:reduce){#v2HeatSun:before{animation:none!important}}
body.playing :is(.v2TempWash,#v2HeatSun){display:none}`
 function build(){
  const hero=document.getElementById('v2Hero');if(built||!hero)return built
  document.head.append(css)
  for(const id of ['v2HeatWash','v2ColdWash']){const w=document.createElement('div');w.id=id;w.className='v2TempWash';todayEl.append(w)}
  const sun=document.createElement('div');sun.id='v2HeatSun';hero.insertBefore(sun,hero.firstChild);return built=true
 }
 function check(){
  if(!build())return
  const d=body.dataset,known=d.temp!==undefined&&d.temp!=='',t=Number(d.temp)
  const heat=!!d.weather&&known&&!TOO_WET.includes(d.weather)&&t>=(d.light==='night'?HOT_NIGHT:HOT),cold=d.weather==='Snow'||!!d.weather&&known&&t<=COLD
  for(const [k,v] of [['heat',heat],['cold',cold]])if(v!==(k in d)){if(v)d[k]='1';else delete d[k]}
 }
 new MutationObserver(check).observe(body,{attributes:true,attributeFilter:['data-temp','data-light','data-weather']});check()
 return {check,get now(){check();const d=body.dataset;return d.heat?'heat':d.cold?'cold':''},HOT,HOT_NIGHT,COLD}
})()
