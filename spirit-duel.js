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
  // phases: under = share of his health where it starts, blows = how many in a row, pace = speed,
  // tricks = how often a pass is a trick: feint (zone jumps), surge (needle changes speed), drift (zone slides).
  const FOES=[
    {name:'Camp Chieftain',hp:190,atk:20,counter:10,strike:125,block:122,sweep:1450,swing:1300,passes:2,say:'He hits back in combos',phases:[
      {under:1,blows:[1,2],pace:1,tricks:{}},
      {under:.5,blows:[2,3],pace:1.1,tricks:{feint:.2}}]},
    {name:'Stone Guardian',hp:215,atk:23,counter:11,strike:120,block:117,sweep:1400,swing:1300,passes:1,say:'Heavy blows · The zone slides',phases:[
      {under:1,blows:[1,2],pace:1,tricks:{drift:.35}},
      {under:.5,blows:[2,3],pace:1.12,tricks:{drift:.4,feint:.2}}]},
    {name:'Thunder General',hp:225,atk:18,counter:11,strike:118,block:115,sweep:1250,swing:1150,passes:1,say:'The needle changes speed',phases:[
      {under:1,blows:[2,3],pace:1,tricks:{surge:.45}},
      {under:.5,blows:[3,4],pace:1.12,tricks:{surge:.5,feint:.15}}]},
    {name:'Heavenly Marshal',hp:250,atk:16,counter:12,strike:118,block:114,sweep:1200,swing:1100,passes:1,say:'Every trick · Angry twice',phases:[
      {under:1,blows:[2,3],pace:1,tricks:{feint:.2,surge:.2}},
      {under:.6,blows:[3,4],pace:1.08,tricks:{feint:.25,surge:.2,drift:.2}},
      {under:.25,blows:[4,5],pace:1.16,tricks:{feint:.3,surge:.25,drift:.2}}]}
  ]
  // Others met on the later roads: the region's foe with one habit of his own.
  const OTHERS=[
    {name:'Fox Demon',say:'The zone jumps · Don’t rush',trick:{feint:.55}},
    {name:'Shadow Assassin',say:'Quick blows, many of them',more:1,pace:1.1,atk:.9,trick:{surge:.25}},
    {name:'Mist Serpent',say:'The zone never stands still',trick:{drift:.8}},
    {name:'Six-Eared Macaque',say:'He copies every trick',trick:{feint:.25,surge:.25,drift:.25}},
    null
  ]
  // ---- end of tuning ----
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  function foe(region,id,attack=1){
    const base={...FOES[region],hp:Math.round(FOES[region].hp*(1+FOLLOW*(attack-1)))},own=id==null?null:OTHERS[id%OTHERS.length]
    if(!own)return base
    return{...base,name:own.name,say:own.say,atk:Math.round(base.atk*(own.atk||1)),
      phases:base.phases.map((p,i)=>({...p,pace:p.pace*(own.pace||1),blows:p.blows.map(n=>n+(own.more||0)),
        tricks:Object.fromEntries(Object.entries(own.trick).map(([k,v])=>[k,v*(i?1:.8)]))}))}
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
  return{STRIKE,PERFECT_STRIKE,BURST,RIPOSTE,RUSTY_HURT,PAUSE,COMBO_PAUSE,PHASE_PAUSE,INTRO,LEAD,FOES,OTHERS,foe,phase,blows,swing}
})()
