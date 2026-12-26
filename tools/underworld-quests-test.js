// Quests 1 to 3 of the Underworld, start to finish without the scenes: the rope, the fights and their order, the shut gate,
// the way there, the springs, saving, losing, the old monkey. Needs the server on port 8000. About 40 seconds; PART=1 quests 1 and 2, PART=2 quest 3.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[]
const open=async(hash,save)=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(30000)
 if(save)await p.addInitScript(s=>{if(!localStorage.wukong1)localStorage.wukong1=s},JSON.stringify(save))
 await p.goto('http://127.0.0.1:8000/?nosplash#underworld-'+hash);await p.waitForFunction(()=>typeof run!=='undefined'&&run?.subzone==='underworld'&&Underworld.ready());return p}
const ok=(name,v)=>{assert.ok(v,name);console.log('ok  '+name)}
const part=process.env.PART,jobs=[async()=>{
 const p=await open('story')
 const drag=await p.evaluate(()=>{active=false;const r=run,out={say:mission(r).label};r.uq.wait=false
  for(let i=0;i<200;i++)explore(r,1/30,0,0);out.moved=Math.hypot(r.px-UnderworldMap.START[0]*12,r.py-UnderworldMap.START[1]*12);out.action=r.action;out.fight=!!r.roam
  for(let k=0;k<9;k++){missionAction(r);for(let i=0;i<20;i++)explore(r,1/30,0,0)}out.early=r.uq.rope.pulls
  for(let i=0;i<900;i++)explore(r,1/30,0,0);out.end=r.uq.rope.s>=r.uq.rope.end;return out})
 console.log(JSON.stringify(drag))
 ok('the two drag him along the road',drag.moved>500&&drag.action==='Pull!'&&!drag.fight&&drag.end);ok('the rope holds until they stand still',drag.early===4)
 await p.waitForFunction(()=>UnderworldMobs.ready('white')&&UnderworldMobs.ready('black'))
 const one=await p.evaluate(()=>{const r=run,out={};for(let k=0;k<3;k++){missionAction(r);for(let i=0;i<20&&r.travel;i++)explore(r,1/30,0,0)}
  active=false;out.first=r.roam?.pack?.uw;out.same=r.foes.length;roamDone(r,false);out.again=mission(r).label;out.step=r.uq.step
  const o=UnderworldFights.posts.find(o=>o.id==='summoners');r.uwGrace=0;UnderworldFights.sync(r);UnderworldFights.fight(r,o);roamDone(r,true);out.after=r.uq.step;out.saved=JSON.parse(localStorage.wukong1).under;out.goal=mission(r).number;out.card=!!panel.querySelector('.journeyCard');return out})
 console.log(JSON.stringify(one))
 ok('the rope snaps and both fight him',one.first==='summoners'&&one.same===2);ok('after a defeat they are still there',one.again==='Beat the two Summoners'&&one.step===0)
 ok('quest 1 is done and saved',one.after===1&&one.saved.step===1&&one.goal==='2/10'&&one.card)
},async()=>{
 const p=await open('story1')
 // Is there a way out of Yellow Springs with the gate shut? Spread over the ground in steps of 3 metres.
 const wall=await p.evaluate(()=>{active=false;const r=run,out={},N=584,spread=()=>{const seen=new Uint8Array(N*N),q=[Math.round(r.py/36)*N+Math.round(r.px/36)];seen[q[0]]=1;for(let i=0;i<q.length;i++){const x=q[i]%N,y=q[i]/N|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+b,k=v*N+u;if(u<0||v<0||u>=N||v>=N||seen[k])continue;if(r.land.solid((x+a/2)*36,(y+b/2)*36)||r.land.solid(u*36,v*36))continue;seen[k]=1;q.push(k)}}return (x,y)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(seen[(Math.round(y/3)+b)*N+Math.round(x/3)+a])return true;return false}}
  const at=id=>UnderworldMap.PLACES.find(o=>o.id===id).at;let s=spread();out.in=['springs','inn','flowers','lookout','gate'].filter(id=>!s(...at(id)));out.out=UnderworldMap.PLACES.filter(o=>!['start','rope','springs','inn','flowers','lookout','gate'].includes(o.id)&&s(...o.at)).map(o=>o.id)
  out.far=(Underworld.tap(r,{x:-999,y:0}),UnderworldQuests.tapped(r,UnderworldMap.PLACES.find(o=>o.id==='town'))&&!r.uq.pin);out.near=UnderworldQuests.tapped(r,UnderworldMap.PLACES.find(o=>o.id==='springs'))&&r.uq.pin.name;out.goal=mission(r).label
  // the wind leads there, and the spring heals
  const w=Underworld.route({x:r.px,y:r.py},mission(r).point);let k=0,n=0;while(k<w.length&&n++<5000){const q=w[k],d=Math.hypot(q.x-r.px,q.y-r.py);if(d<40){k++;continue}slideStep(r,Math.atan2(q.y-r.py,q.x-r.px),Math.min(10,d),WALK_TURNS)}
  missionTick(r,.1);out.pin=r.uq.pin;r.hp=20;out.what=r.action;missionAction(r);out.hp=r.hp===stats.hp;r.hp=20;missionTick(r,.1);missionAction(r);out.dry=r.hp===20
  r.uq.step=3;s=spread();out.open=s(...at('town'));return out})
 console.log(JSON.stringify(wall))
 ok('everything this side of the gate can be reached',!wall.in.length);ok('no way past the shut gate',!wall.out.length);ok('and through it once it is open',wall.open)
 ok('the map leads to places on this side only',wall.far&&wall.near===wall.goal);ok('the springs heal, then need time',wall.pin===null&&wall.what==='Drink'&&wall.hp&&wall.dry)
},async()=>{
 const p=await open('story',{version:2,under:{step:1}})
 const q=await p.evaluate(()=>{active=false;const r=run,out={from:r.uq.step,posts:UnderworldFights.posts.filter(o=>!o.gone).map(o=>o.id)},post=id=>UnderworldFights.posts.find(o=>o.id===id)
  UnderworldFights.fight(r,post('guard'));roamDone(r,true);out.guard=r.uq.step;UnderworldFights.fight(r,post('horse'));roamDone(r,true);out.horse=r.uq.step;out.back=db.under.step
  UnderworldFights.fight(r,post('ox'));roamDone(r,false);out.lost=r.uq.step;UnderworldFights.fight(r,post('ox'));roamDone(r,true);out.ox=r.uq.step;out.saved=JSON.parse(localStorage.wukong1).under.step;out.next=mission(r).label
  out.bad=[migrate({version:2,under:{step:'x'}}).under.step,migrate({version:2}).under];menu();out.menu=panel.textContent;return out})
 console.log(JSON.stringify(q))
 ok('he comes back where he left off',q.from===1&&!q.posts.includes('summoners')&&q.posts.includes('horse'));ok('Horse-Face, then Ox-Head',q.guard===1&&q.horse===2&&q.back===2&&q.lost===2&&q.ox===3&&q.saved===3)
 ok('then the wind leads on',/town/i.test(q.next));ok('odd and old saves are fine',q.bad[0]===0&&q.bad[1]===undefined);ok('the pause menu',/Leave the Underworld/.test(q.menu)&&/Start again/.test(q.menu))
 const free=await open('gate');ok('the plain links have no quests',await free.evaluate(()=>!run.uq&&!run.land.solid(UnderworldQuests.gate().x,UnderworldQuests.gate().y-14)))
},async()=>{   // quest 3: the town, Grave hill, the chase, the cart
 const p=await open('story',{version:2,under:{step:3}});await p.waitForFunction(()=>OldMonkey.ready())
 const q=await p.evaluate(()=>{active=false;const r=run,out={},post=id=>UnderworldFights.posts.find(o=>o.id===id),stand=(x,y)=>{Underworld.place(r,{x,y});missionTick(r,.1)}
  const reach=(a,g)=>{const w=Underworld.route(a,g);if(!w)return false;r.px=a.x;r.py=a.y;let k=0,n=0;while(k<w.length&&n++<9000){const q=w[k],d=Math.hypot(q.x-r.px,q.y-r.py);if(d<46){k++;continue}slideStep(r,Math.atan2(q.y-r.py,q.x-r.px),Math.min(10,d),WALK_TURNS)}return k===w.length}
  out.first=mission(r).label;out.town=reach({x:r.px,y:r.py},mission(r).point)
  const g=OldMonkey.crowd(r).seller;out.wall=r.land.solid(g.x,g.y-14);out.free=!Object.values(OldMonkey.crowd(r)).some(p=>Underworld.solid(p.x,p.y))
  stand(g.x-40,g.y);out.act=r.action;missionAction(r);out.girl=mission(r).label;out.s4=r.uq.step
  const old=OldMonkey.crowd(r).granny;stand(old.x-30,old.y);missionAction(r);out.found=r.uq.q3.found&&r.uq.step===4
  const k=OldMonkey.crowd(r).girl;stand(k.x+90,k.y);r.action='';missionTick(r,.1);out.far=r.action;stand(k.x+30,k.y);missionAction(r);out.s5=r.uq.step
  out.hill=reach({x:r.px,y:r.py},mission(r).point);active=false;return out})
 console.log(JSON.stringify(q))
 ok('the seller, then the girl',/Town/.test(q.first)&&q.town&&q.act==='Talk'&&q.s4===4&&/girl/.test(q.girl)&&q.s5===5&&q.far==='');ok('people stand on free ground and are solid',q.wall&&q.free);ok('the grandmother finds her girl, quest or not',q.found);ok('the way up Grave hill',q.hill)
 await p.evaluate(()=>{active=false;const p=UnderworldFights.posts.find(o=>o.id==='graveguard');Underworld.place(run,{x:p.x+60,y:p.y});p.gone=false;UnderworldFights.sync(run);p.gone=true});await p.waitForFunction(()=>UnderworldMobs.ready('ghost'))
 const h=await p.evaluate(()=>{active=false;const r=run,out={},post=id=>UnderworldFights.posts.find(o=>o.id===id);missionTick(r,.1);out.fight=r.roam?.pack?.uw;out.foes=r.foes.length;roamDone(r,false);out.lost=[r.uq.step,post('graveguard').gone,mission(r).label]
  UnderworldFights.fight(r,post('graveguard'));roamDone(r,true);out.won=[r.uq.step,JSON.parse(localStorage.wukong1).under.step,mission(r).label]
  const a={x:r.px,y:r.py},w=Underworld.route(a,mission(r).point);let k=0,n=0;while(k<w.length&&n++<20000){const q=w[k],d=Math.hypot(q.x-r.px,q.y-r.py);if(d<46){k++;continue}slideStep(r,Math.atan2(q.y-r.py,q.x-r.px),Math.min(10,d),WALK_TURNS)}out.way=k===w.length;UnderworldFights.sync(r);return out})
 console.log(JSON.stringify(h))
 ok('the Registrar’s soldiers, beaten the second time',h.fight==='graveguard'&&h.foes===3&&h.lost[0]===5&&!h.lost[1]&&h.won[0]===6&&h.won[1]===6&&/cart/.test(h.won[2])&&h.way)
 await p.waitForFunction(()=>UnderworldMobs.ready('black'))
 const c=await p.evaluate(()=>{const r=run,o=UnderworldFights.posts.find(o=>o.id==='cartguard'),out={};r.uwGrace=0;UnderworldFights.hooks.before(r,o);active=false;out.fight=r.roam?.pack?.uw;out.foes=r.foes.length;roamDone(r,true);out.step=r.uq.step;out.saved=JSON.parse(localStorage.wukong1).under.step;out.card=panel.textContent;out.next=mission(r).detail;out.ok=migrate({version:2,under:{step:7}}).under.step;return out})
 console.log(JSON.stringify(c));ok('the cart, and the end',c.fight==='cartguard'&&c.foes===3&&c.step===7&&c.saved===7&&/peach stone/i.test(c.card)&&/still being made/.test(c.next)&&c.ok===7)
}]
const all=await Promise.allSettled((part?part==='2'?jobs.slice(3):jobs.slice(0,3):jobs).map(f=>f()));await b.close();for(const r of all)if(r.status==='rejected')console.log('FAILED '+r.reason.message);assert.equal(errors.length,0);if(all.some(r=>r.status==='rejected'))process.exit(1);console.log('All passed')})()
