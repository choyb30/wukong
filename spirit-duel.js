// The rules of the Spirit Duels on the Spirit Road: who fights how, and every swing of the needle.
// The duel's screen is in home-ui-v2.js (`ambush`). Nothing here draws or saves.
// Every window is a time in ms, so a faster needle never makes a hit pure luck. Test: tools/spirit-duel-test.js
window.SpiritDuel=(()=>{
  // ---- SPIRIT DUEL TUNING ----
  const STRIKE=20,PERFECT_STRIKE=36,BURST=60   // Wukong's damage
  const RIPOSTE=6                              // damage of a perfect deflect
  const FOLLOW=.6                             // a foe gains this share of Wukong's damage bonus as health (Hayden: they rise with him, he stays ahead)
  const PERFECT_MS=46                          // the middle of the zone, for every foe
  const RESTED=1.12                            // wider windows after a good night
  const RUSTY_PACE=1.1,RUSTY_HURT=1.2          // tight headband: faster needle, harder blows
  const REACT=480                              // a zone is always seen at least this long before the needle reaches it
  const FEINT_REACT=460                        // the same, after a feint has moved it
  const FASTEST=800                            // no sweep is ever quicker than this
  const TIRELESS=.025,TIRELESS_MAX=.2          // every round he gets this much faster, up to the maximum
  const PAUSE=1200,COMBO_PAUSE=300,PHASE_PAUSE=1900,INTRO=1900 // rest after a turn, between two blows, when he gets angry; his line at the start
  const LEAD=300                               // the needle stands still this long at the start of each sweep; taps don't count yet
  // hp; atk = one blow that lands; counter = what a missed strike costs; strike and block = the two windows;
  // sweep and swing = one pass of the needle in a strike and in a blow; passes = chances per strike.
  // phases: under = share of his health where it starts, blows = how many in a row, pace = speed.
  // tricks: feint = the zone jumps, surge = the needle changes speed, drift = the zone slides. `trick` = how often a pass is one.
  // The steps of the road. Who stands there is drawn from SPIRITS, so the road alone decides how hard it is.
  const TIERS=[
    {hp:190,atk:20,counter:10,strike:125,block:122,sweep:1450,swing:1300,passes:2,phases:[
      {under:1,blows:[1,2],pace:1,trick:0},
      {under:.5,blows:[2,3],pace:1.1,trick:.25}]},
    {hp:215,atk:23,counter:11,strike:120,block:117,sweep:1400,swing:1300,passes:1,phases:[
      {under:1,blows:[1,2],pace:1,trick:.35},
      {under:.5,blows:[2,3],pace:1.12,trick:.6}]},
    {hp:225,atk:18,counter:11,strike:118,block:115,sweep:1250,swing:1150,passes:1,phases:[
      {under:1,blows:[2,3],pace:1,trick:.45},
      {under:.5,blows:[3,4],pace:1.12,trick:.65}]},
    {hp:250,atk:16,counter:12,strike:118,block:114,sweep:1200,swing:1100,passes:1,phases:[
      {under:1,blows:[2,3],pace:1,trick:.4},
      {under:.6,blows:[3,4],pace:1.08,trick:.65},
      {under:.25,blows:[4,5],pace:1.16,trick:.75}]},
    // The second road, through the Underworld: up to its middle, then the second half and every omen.
    {hp:255,atk:16,counter:12,strike:117,block:113,sweep:1190,swing:1090,passes:1,phases:[
      {under:1,blows:[2,3],pace:1,trick:.45},
      {under:.6,blows:[3,4],pace:1.09,trick:.65},
      {under:.25,blows:[4,5],pace:1.16,trick:.75}]},
    {hp:265,atk:16,counter:12,strike:116,block:112,sweep:1170,swing:1070,passes:1,phases:[
      {under:1,blows:[2,3],pace:1,trick:.5},
      {under:.6,blows:[3,4],pace:1.1,trick:.7},
      {under:.25,blows:[4,5],pace:1.17,trick:.8}]}
  ]
  // Who can come: his name, the line at the start, the tiers he appears in (3 = the watcher in the clouds, 4 and 5 = the second road), and his way of fighting:
  // mix = his tricks by share, more = extra blows in a row, atk and pace = harder or faster than the tier, hp evens the odds out
  // (run the test with TABLE=1 after any change: nobody may be much easier or harder than the others of his tier).
  // look: the painted sheet of the map's enemy, its rows, cell size and foot point, body = his height in the cell, tall = height
  // beside Wukong (1 = like the Chieftain), pictures by number (four to a row): idle, wind = about to strike, strike, hurt, rage = when angry.
  const SPIRITS={
    imp:{name:'Cave Imp',say:'Quick blows, many of them',tiers:[0,1,2],more:1,pace:1.1,atk:.88,hp:1.06,mix:{surge:.4},
      look:{src:'imp',rows:6,cell:[300,256],foot:[.487,.922],body:222,tall:.72,idle:[0,1,2,3],wind:8,strike:10,hurt:16}},
    ghost:{name:'Ghost Soldier',say:'The zone never stands still',tiers:[0,1,2,4,5],hp:1.06,mix:{drift:1},
      look:{src:'ghost',rows:6,cell:[440,330],foot:[.466,.927],body:284,tall:.98,idle:[0],wind:1,strike:2,hurt:3,float:1}},
    shaman:{name:'Skull Shaman',say:'The zone jumps \u00b7 Don\u2019t rush',tiers:[0,1,2],hp:.92,mix:{feint:1},
      look:{src:'foothill-elites',rows:4,cell:[362,306],foot:[.411,.913],body:232,tall:.95,idle:[8],wind:9,strike:10,hurt:11}},
    demon:{name:'Horned Demon',say:'Few blows, heavy ones',tiers:[0,1,2],pace:.95,atk:1.2,hp:1,mix:{feint:.35,drift:.35},
      look:{src:'foothill-elites',rows:4,cell:[362,306],foot:[.411,.913],body:238,tall:1.05,idle:[12],wind:13,strike:14,hurt:15}},
    chief:{name:'Camp Chieftain',say:'He hits back in combos',tiers:[0,1,2],hp:1,mix:{feint:.4,surge:.4},
      look:{src:'camp-chieftain',rows:4,cell:[314,299],foot:[.457,.913],body:226,tall:1,idle:[0,1,2,3],wind:4,strike:6,hurt:12}},
    briar:{name:'Briar Stalker',say:'The needle changes speed',tiers:[0,1,2],hp:1,mix:{surge:1},
      look:{src:'briar-stalker',rows:4,cell:[274,255],foot:[.489,.913],body:220,tall:1,idle:[0,1,2,3],wind:8,strike:10,hurt:12}},
    boar:{name:'Boar Warlord',say:'Heavy blows \u00b7 The zone jumps',tiers:[1,2,3],atk:1.1,hp:.94,mix:{feint:.7},
      look:{src:'bamboo-warlord',rows:4,cell:[314,275],foot:[.477,.911],body:242,tall:1.05,idle:[0,1,2,3],wind:4,strike:5,hurt:12}},
    antler:{name:'Antlered Guardian',say:'The zone slides, the needle too',tiers:[1,2,3],hp:1.08,mix:{drift:.5,surge:.4},
      look:{src:'ravine',rows:3,cell:[310,318],foot:[.51,.914],body:270,tall:1.1,idle:[4],wind:5,strike:6,hurt:7}},
    frost:{name:'Frost Spirit',say:'Every trick there is',tiers:[1,2,3],hp:1,mix:{feint:.35,surge:.3,drift:.35},
      look:{src:'frost-spirit',rows:4,cell:[314,272],foot:[.45,.911],body:234,tall:1.08,idle:[0,1,2,3],wind:5,strike:6,hurt:12,float:1}},
    crimson:{name:'Crimson Commander',say:'Every trick \u00b7 Angry twice',tiers:[3],hp:1,mix:{feint:.4,surge:.4,drift:.2},
      look:{src:'peach-elites',rows:3,cell:[330,414],foot:[.538,.817],body:258,tall:1.12,idle:[4],wind:5,strike:6,hurt:7,rage:{idle:[8],wind:9,strike:10,hurt:11}}},
    // The Underworld's own, second road only
    white:{name:'White Summoner',say:'His chain slides \u00b7 So does the zone',tiers:[4,5],hp:1.04,mix:{drift:.6,feint:.3},
      look:{src:'white',rows:7,cell:[440,330],foot:[.466,.927],body:290,tall:1.08,idle:[0],wind:1,strike:5,hurt:3}},
    black:{name:'Black Summoner',say:'He pulls the zone away',tiers:[4,5],hp:.94,mix:{feint:.6,surge:.3},
      look:{src:'black',rows:7,cell:[440,330],foot:[.466,.927],body:290,tall:1.08,idle:[0],wind:1,strike:5,hurt:3}},
    ox:{name:'Ox-Head',say:'Few blows, heavy ones',tiers:[4,5],pace:.95,atk:1.16,hp:.96,mix:{feint:.4,drift:.35},
      look:{src:'ox',rows:7,cell:[440,330],foot:[.466,.927],body:300,tall:1.14,idle:[0],wind:13,strike:14,hurt:3}},
    horse:{name:'Horse-Face',say:'Fast, and never at one speed',tiers:[4,5],pace:1.06,atk:.96,hp:1.05,mix:{surge:.8},
      look:{src:'horse',rows:5,cell:[440,330],foot:[.466,.927],body:300,tall:1.12,idle:[0],wind:4,strike:2,hurt:3}},
    registrar:{name:'The Registrar',say:'Every trick \u00b7 He writes your fate',tiers:[5],hp:1,mix:{feint:.35,surge:.3,drift:.35},
      look:{src:'registrar',rows:7,cell:[440,330],foot:[.466,.927],body:265,tall:1,idle:[0],wind:4,strike:5,hurt:16}},
    // Spirits of the road's story (spirit-story.js): never drawn, only their page brings them
    ferryman:{name:'The Ferryman',say:'None shall cross without me',tiers:[],story:true,pace:.96,atk:1.1,hp:1.12,mix:{drift:.7,feint:.2},
      look:{src:'ferryman',rows:2,cell:[440,370],foot:[.495,.968],body:325,tall:1.06,idle:[0,0,1,1],wind:2,strike:3,hurt:4,rage:{idle:[5],wind:2,strike:6,hurt:4}}}
  }
  // Wukong's second mind, met at Home after missed days (mirror.js), never drawn on the road. Fights like the tier of the road he has reached.
  const MIRROR={name:'???',say:'He knows every move you make',hp:.95,mix:{feint:.35,surge:.3,drift:.35},
    look:{src:'mirror',shade:'saturate(.85) contrast(.98) brightness(1.06)',rows:2,cell:[560,440],foot:[.5,.8],body:300,tall:1.2,idle:[0,0,1,1],wind:2,strike:3,hurt:4,rage:{idle:[5],wind:6,strike:7,hurt:4}}}
  const NOT_AGAIN=3   // nobody who came in the last three duels comes again
  // ---- end of tuning ----
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const fits=tier=>Object.keys(SPIRITS).filter(k=>SPIRITS[k].tiers.includes(tier))
  // A new spirit for a duel. The road keeps him with the encounter, so opening it again brings the same one.
  function draw(tier,recent=[],rnd=Math.random){
    const all=fits(tier),fresh=all.filter(k=>!recent.slice(0,NOT_AGAIN).includes(k)),from=fresh.length?fresh:all
    return from[Math.floor(rnd()*from.length)]
  }
  function foe(tier,who,attack=1){
    const k=SPIRITS[who]?.story||SPIRITS[who]?.tiers.includes(tier)?who:fits(tier)[0]
    return build(TIERS[tier],k,SPIRITS[k],attack)
  }
  function mirror(tier,attack=1,weak=1){const f=build(TIERS[tier],'mirror',MIRROR,attack);f.hp=Math.round(f.hp*weak);return f}
  function build(t,k,o,attack){
    return{...t,who:k,name:o.name,say:o.say,look:o.look,hp:Math.round(t.hp*o.hp*(1+FOLLOW*(attack-1))),atk:Math.round(t.atk*(o.atk||1)),
      phases:t.phases.map(p=>({...p,pace:p.pace*(o.pace||1),blows:p.blows.map(n=>n+(o.more||0)),
        tricks:Object.fromEntries(Object.entries(o.mix).map(([n,v])=>[n,v*p.trick]))}))}
  }
  const phase=(f,hp)=>f.phases.reduce((n,p,i)=>hp<=f.hp*p.under?i:n,0)
  const blows=(f,ph,rnd=Math.random)=>{const b=f.phases[ph].blows;return b[Math.floor(rnd()*b.length)]}
  // One swing: read(t) = where needle and zone are at t ms, judge(t) = what a tap then is worth.
  function swing(f,{guard=false,ph=0,round=0,back=false,rested=false,rusty=false}={},rnd=Math.random){
    const p=f.phases[ph],passes=guard?1:f.passes
    const speed=p.pace*(rusty?RUSTY_PACE:1)*(1+Math.min(TIRELESS_MAX,TIRELESS*round))
    const time=(guard?f.block:f.strike)*(rested?RESTED:1),half=time/2
    let trick='',roll=rnd()
    if(passes===1)for(const [k,v] of Object.entries(p.tricks)){if(roll<v){trick=k;break}roll-=v}
    const period=Math.max(FASTEST,(guard?f.swing:f.sweep)/speed)*(trick==='feint'?1.2:1)
    // needle: straight, or quick and slow in two parts
    const k=.4,s=trick==='surge'?(rnd()<.65?.6:1.35):1
    const path=u=>u<k?u*s:k*s+(u-k)*(1-k*s)/(1-k)
    const jump=trick==='feint'?period*(.26+rnd()*.06):0
    const from=Math.min(period-half-30,Math.max(REACT+half,trick==='surge'?k*period+half+60:0,jump?jump+FEINT_REACT+half:0))
    const hit=from+rnd()*Math.max(0,period-half-30-from),spot=path(hit/period)
    let decoy=0
    if(jump){
      const early=hit-period*(.2+rnd()*.1),late=hit+period*(.16+rnd()*.06)
      decoy=path((late<period-half-20&&rnd()<.5?late:Math.max(early,jump+110+half))/period)
    }
    const slide=trick==='drift'?(rnd()<.5?-1:1)*(.14+rnd()*.08):0
    const zone=t=>jump&&t<jump?decoy:clamp(spot+slide*(1-t/hit),0,1)
    const rate=(path((hit+1)/period)-path((hit-1)/period))/2+slide/hit   // needle against zone, per ms, at the hit
    const width=time*rate,bright=PERFECT_MS*rate
    const flip=x=>back?1-x:x
    const needle=t=>{const u=t/period;return path(u<=1?Math.max(0,u):Math.max(0,2-u))}
    return{trick,period,width,bright,hit,jump,end:period*passes,
      read:t=>({needle:flip(needle(t)),zone:flip(zone(t))}),
      judge(t){const d=Math.abs(needle(t)-zone(t));return t>=period*passes||d>width/2?'':d<=bright/2?'perfect':'good'}}
  }
  return{STRIKE,PERFECT_STRIKE,BURST,RIPOSTE,RUSTY_HURT,PAUSE,COMBO_PAUSE,PHASE_PAUSE,INTRO,LEAD,NOT_AGAIN,TIERS,SPIRITS,fits,draw,foe,mirror,phase,blows,swing}
})()
