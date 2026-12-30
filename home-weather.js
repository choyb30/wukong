// The nature sounds of the Home Screen: birds, a stream, crickets at night, rain, wind and far-off thunder. They follow the
// same weather and light the picture shows (body data-weather, data-light, data-wind and data-area, set in home-ui-v2.js),
// so the two never disagree. When, and through which channel, Home may sound is decided by startHomeBreeze in home-ui-v2.js:
// it hands its channel over with `attach` and says `open(true/false)`. Its own made-up breeze needs no file, so it is there
// at once and also when a file is missing. Files: tools/make-home-weather.py. Test: tools/home-weather-test.js
window.HomeWeather=(()=>{
 // HOME WEATHER TUNING (loudness: 0 = silent; .1 is about as loud as the old breeze). Keep it low: it is background.
 const MIX={
  Clear:       {breeze:.6, birds:.17,stream:.065},
  Cloudy:      {breeze:1,  birds:.06,stream:.05,wind:.03},
  Fog:         {breeze:.5, birds:.04,stream:.085},
  Rain:        {breeze:.4, rain:.2},
  Thunderstorm:{breeze:.6, rain:.24,wind:.06,thunder:.5},
  Snow:        {breeze:.8, hush:.12}
 }
 const NIGHT={birds:0,crickets:.055}             // after dark the birds sleep; crickets only when it is dry and not blowing hard
 const WINDY={fresh:{wind:.07,birds:.7},heavy:{wind:.2,birds:.15}}   // wind: at least this loud, birds: times this much
 const HEAT={cicadas:.05,birds:.35,stream:.6},HEAT_NIGHT={cicadas:.018}   // a heatwave (home-temps.js): cicadas this loud, birds and stream times this much. Cicadas tire the ear fast, keep them low
 const COLD={birds:.35,stream:.5,hush:.1}   // a freezing day: few birds, a half frozen stream, a thin hollow wind at least this loud; no crickets
 const QUIET_AREAS=['frost','palace','underworld']   // no birds or crickets in front of these paintings
 const FIRST=1.2,CHANGE=5                       // seconds to come in, to change from one weather to another
 const THUNDER={flash:11,after:[1.6,3.2],every:[3,6],at:[[0,9.4],[9.5,10.9]]}   // the picture flashes every 11 s; every third to fifth flash is heard, a little later
 const KEEP=20                                    // seconds after leaving Home before the sounds leave the memory
 const LEAD=.25                                   // overlap in the files, see the tool
 const FILES={birds:['birds',48],stream:['stream',23],crickets:['crickets',30],cicadas:['cicadas',32],rain:['rain',32],wind:['wind',30],hush:['wind',30,520],thunder:['thunder',0]}   // file, seconds of the loop, only tones below this
 const got={},failed={},layers={}
 let ctx=null,out=null,breeze=null,on=false,closed=0,fresh=true,next=0,heard=0,now={}
 const look=()=>document.body.dataset
 function wish(){
  const d=look(),kind=MIX[d.weather]?d.weather:'Clear',m={...MIX[kind]},w=WINDY[d.wind]
  if(w){m.wind=Math.max(m.wind||0,w.wind);if(m.birds)m.birds*=w.birds;if(d.wind==='heavy')delete m.hush}
  if(d.light==='night'){delete m.birds;if(['Clear','Cloudy','Fog'].includes(kind)&&d.wind!=='heavy')m.crickets=NIGHT.crickets}
  if(d.heat){m.cicadas=(d.light==='night'?HEAT_NIGHT:HEAT).cicadas;for(const n of ['birds','stream'])if(m[n])m[n]*=HEAT[n];if(d.wind==='heavy')m.cicadas*=.6}
  if(d.cold){for(const n of ['birds','stream'])if(m[n])m[n]*=COLD[n];delete m.crickets;if(kind!=='Snow'&&!m.wind)m.hush=Math.max(m.hush||0,COLD.hush)}
  if(QUIET_AREAS.includes(d.area)){delete m.birds;delete m.crickets;delete m.cicadas}
  return m
 }
 function load(file){
  if(got[file]||Date.now()<(failed[file]||0))return
  failed[file]=Date.now()+20000   // one try at a time, the next one after 20 seconds
  fetch('art/sfx/home-'+file+'.m4a').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>ctx.decodeAudioData(d,ok,no))).then(b=>{got[file]=b;failed[file]=0;tick()}).catch(()=>{})
 }
 function start(name){
  const [file,length,below]=FILES[name],s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=got[file];g.gain.value=0
  s.loop=true;s.loopStart=LEAD;s.loopEnd=LEAD+length
  if(below){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=below;s.connect(f).connect(g)}else s.connect(g)
  g.connect(out);s.start(0,LEAD+Math.random()*length*.9)
  return layers[name]={s,g,level:0,still:0}
 }
 const stop=name=>{const l=layers[name];try{l.s.stop();l.g.disconnect()}catch{}delete layers[name]}
 const glide=(p,v,s)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(v,ctx.currentTime,s/3)}
 function thunder(loud){
  if(!got.thunder||document.hidden)return
  const t=performance.now()/1000
  if(!next)next=(Math.floor(t/THUNDER.flash)+1)*THUNDER.flash+THUNDER.after[0]+Math.random()*(THUNDER.after[1]-THUNDER.after[0])
  if(t<next)return
  if(t-next<2){   // else he was away: wait for the next flash
   const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?.(),[at,long]=THUNDER.at[heard++%2]
   s.buffer=got.thunder;g.gain.value=loud*(.65+Math.random()*.35);s.connect(g);if(p){p.pan.value=Math.random()*.8-.4;g.connect(p);p.connect(out)}else g.connect(out)
   s.onended=()=>{g.disconnect();p?.disconnect()};s.start(0,at,long)
  }
  const [a,b]=THUNDER.every;next=(Math.floor(t/THUNDER.flash)+a+Math.floor(Math.random()*(b-a)))*THUNDER.flash+THUNDER.after[0]+Math.random()*(THUNDER.after[1]-THUNDER.after[0])
 }
 function tick(){
  if(!ctx||ctx.state==='closed')return
  if(!on){
   if(closed&&Date.now()-closed>KEEP*1000){closed=0;for(const n in layers)stop(n);for(const f in got)delete got[f]}
   return
  }
  const m=now=wish(),pace=fresh?FIRST:CHANGE
  if(breeze&&breeze.level!==m.breeze){breeze.level=m.breeze;glide(breeze.gain,m.breeze,pace)}
  for(const n in FILES)if(m[n])load(FILES[n][0])
  for(const n in FILES){
   if(n==='thunder')continue
   const want=m[n]||0;let l=layers[n]
   if(want&&!l&&got[FILES[n][0]])l=start(n)
   if(!l)continue
   if(l.level!==want){l.level=want;l.still=want?0:Date.now();glide(l.g.gain,want,pace)}
   else if(!want&&l.still&&Date.now()-l.still>CHANGE*2500)stop(n)
  }
  if(m.thunder)thunder(m.thunder);else next=0
  if(Object.keys(layers).length)fresh=false
 }
 // `base` is the loudness of the made-up breeze. A new channel starts everything again from the sounds already in memory.
 function attach(c,o,base){for(const n in layers)stop(n);ctx=c;out=o;breeze={gain:base.gain,level:-1};fresh=true;next=0}
 function open(v){on=v;closed=v?0:Date.now();if(v)tick()}
 new MutationObserver(tick).observe(document.body,{attributes:true,attributeFilter:['data-weather','data-light','data-wind','data-area','data-heat','data-cold']})
 setInterval(tick,500)
 return {attach,open,get state(){return {on,mix:now,playing:Object.fromEntries(Object.entries(layers).map(([k,l])=>[k,l.level])),memory:Object.keys(got),thunder:heard}},MIX,THUNDER}
})()
