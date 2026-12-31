// Spirit Duels: every swing must be fair, and duels must be hard without being hopeless.
// Runs by itself: node tools/spirit-duel-test.js   (a simulated player; TABLE=1 prints every foe)
const fs=require('fs'),path=require('path'),assert=require('assert')
global.window={};eval(fs.readFileSync(path.join(__dirname,'../spirit-duel.js'),'utf8'))
const D=window.SpiritDuel
const who=r=>[...D.fits(r),...(r?[]:Object.keys(D.SPIRITS).filter(k=>D.SPIRITS[k].story))]   // the story's spirits stand on the first step
let seed=7;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd())
// 1. Fair: the zone is on the bar, seen long enough, and a tap on time always counts as perfect.
let shortest=1e9,narrow=1e9
for(let r=0;r<D.TIERS.length;r++)for(const id of who(r)){const f=D.foe(r,id);f.phases.forEach((_,ph)=>{for(let i=0;i<4000;i++){
  const s=D.swing(f,{guard:i%2>0,ph,round:i%12,back:i%4>1,rusty:i%3===0},rnd),z=s.read(s.hit).zone
  assert.equal(s.judge(s.hit),'perfect',f.name+' '+s.trick)
  assert(z>=0&&z<=1&&s.width>.04&&s.width<.4,f.name+' width '+s.width+' at '+z)
  let first=s.hit;while(first>0&&s.judge(first))first-=4
  shortest=Math.min(shortest,first-s.jump);narrow=Math.min(narrow,s.width)
}})}
console.log('shortest time to react',Math.round(shortest),'ms; narrowest zone',(narrow*100).toFixed(1)+'% of the bar')
assert(shortest>=400,'a zone comes too fast to react to')
// 2. Hard: skill = spread of the tap in ms; a trick makes it worse.
function duel([r,id],sd,b={}){
  const boost=(b.fit?1.15:1)*(b.fire?1.2:1),f=D.foe(r,id,boost)
  let hp=100+(b.peach?20:0),foe=f.hp,qi=(b.kept?1:0)+(b.focus?1:0)+(b.water?2:0),round=0,ms=0
  const atk=boost,o=()=>({ph:D.phase(f,foe),round,rested:b.rested,rusty:b.rusty})
  const tap=s=>s.judge(Math.max(0,s.hit+12+gauss()*sd*({feint:1.4,surge:1.3,drift:1.2}[s.trick]||1)))
  while(round<60){
    if(qi>=6){qi=0;foe-=D.BURST*atk;ms+=D.PAUSE}
    else{const s=D.swing(f,o(),rnd),g=tap(s);ms+=D.LEAD+s.hit+D.PAUSE;if(g){foe-=(g==='perfect'?D.PERFECT_STRIKE:D.STRIKE)*atk;qi+=g==='perfect'?2:1}else hp-=f.counter*(b.rusty?D.RUSTY_HURT:1)}
    if(foe<=0)return{won:1,round,ms};if(hp<=0)return{won:0,round,ms}
    const n=D.blows(f,D.phase(f,foe),rnd);let clean=true,perfect=true
    for(let i=0;i<n;i++){const s=D.swing(f,{...o(),guard:true},rnd),g=tap(s);ms+=D.LEAD+s.hit+D.COMBO_PAUSE
      if(g==='perfect')foe-=D.RIPOSTE;else{perfect=false;if(!g)clean=false}if(!g){hp-=f.atk*(b.rusty?D.RUSTY_HURT:1)}
      if(foe<=0)return{won:1,round,ms};if(hp<=0)return{won:0,round,ms}}
    if(clean)qi+=perfect?2:1
    qi=Math.min(6,qi);round++;ms+=D.PAUSE
  }return{won:0,round,ms}
}
const rate=(f,sd,b)=>{let w=0,ms=0;const N=1500;for(let i=0;i<N;i++){const x=duel(f,sd,b);w+=x.won;ms+=x.ms}return[Math.round(100*w/N),Math.round(ms/N/1000)]}
const full={peach:0,fire:1,kept:1,focus:1,fit:1,rested:1}
const people={careless:75,average:48,good:36,expert:26},out={}
for(let r=0;r<D.TIERS.length;r++)for(const id of who(r)){const f=[r,id],row={}
  for(const [n,sd] of Object.entries(people))row[n]=rate(f,sd,{}).join('% ')+'s',row[n+'+all']=rate(f,sd,full).join('% ')+'s'
  out['T'+(r+1)+' '+D.foe(r,id).name]=row}
console.table(out)
for(const r of [4,5])for(const id of D.fits(r)){assert(rate([r,id],people.average,full)[0]<=50,id+' falls to habits alone');assert(rate([r,id],people.expert,full)[0]>=50,id+' cannot be beaten')}
const top=[3,'crimson'],low=[0,'chief']
assert(rate(low,people.average,{})[0]>=35,'the first duel is hopeless')
assert(rate(low,people.careless,full)[0]<=50,'habits alone win the first duel')
assert(rate(top,people.average,full)[0]<=50,'habits alone win the last duel')
assert(rate(top,people.expert,full)[0]>=55,'nobody can win the last duel')
console.log('spirit duels: fair and hard')
