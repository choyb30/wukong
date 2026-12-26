// The iron staff: who has it, the draw, skipping it, putting it away, and a picture for every move. Needs the server on port 8000 and CHROME.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=(process.env.BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const p=await b.newPage({viewport:{width:390,height:500}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'?nosplash#game');await p.waitForTimeout(900)
 await p.evaluate(()=>{for(let i=0;i<5;i++){StaffMoves.sheet(i);WukongForms.sheet(i)}});await p.waitForFunction(()=>[0,1,2,3,4].every(i=>StaffMoves.sheet(i)&&WukongForms.sheet(i)))
 const out=await p.evaluate(()=>{
  const res={},camp=()=>{run=null;db.days={};refreshStats();db.fighter={cleared:[],materials:[],drinks:0,wait:0}
   db.checkpoint={world:4,level:0,fighter:true,wave:Fighter.camps[0].first-1,collected:[],hp:50,power:1,speed:1,px:0,py:0};startFight();active=false;const r=run,o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false);return r}
  // Before the palace he fights with his fists
  delete db.palace;let r=camp();step(.02);res.before=[StaffMoves.owns(r),!!r.staff];db.palace={step:4};res.pillar=StaffMoves.owns(r)
  // From the shrunken pillar on he draws it, and the enemies wait
  db.palace={step:5};r=camp();const f=r.foes[0],from=[f.x,f.y,f.t];let n=0,still=true;step(.02);while(StaffMoves.tick(r,0)&&n<200){still=still&&f.x===from[0]&&f.y===from[1]&&f.t===from[2];step(.02);n++}
  res.draw=[Math.abs(n*.02-StaffMoves.DRAW.spin)<.06,still];step(.02);res.after=f.t<from[2]
  // A tap skips the rest of the draw
  r=camp();step(.02);for(let i=0;i<14;i++)step(.02);r.tapQueued='basic';step(.02);res.skip=r.staff.t===StaffMoves.DRAW.spin
  // Afterwards it goes back in his ear, and he walks the map without it
  r.hp=40;retreatFight();active=false;step(.02);res.putting=r.staff?.put!=null;for(let i=0;i<30;i++)step(.02);res.away=!r.staff
  // Replays of the old quests stay bare-handed
  mountainReplay={};res.replay=StaffMoves.owns(r);mountainReplay=null
  // The Underworld and the test links lend it to him for that visit only
  mountainReplay={};StaffMoves.test(true);const walk={travel:{}};res.lent=[StaffMoves.owns(r),StaffMoves.carries(walk)];mountainReplay=null;db.palace={step:0};res.lent.push(StaffMoves.owns(r),StaffMoves.carries(walk));mountainReplay={};res.lent.push(StaffMoves.owns(r));mountainReplay=null;db.palace={step:5};res.lent.push(StaffMoves.owns(r),StaffMoves.carries(walk))
  // Every move of every form draws something
  const o=document.createElement('canvas');o.width=o.height=300;const g=o.getContext('2d'),full={t:9,put:null},base={time:1,staff:full,foes:[1],face:1,hp:100,walk:0,heading:0,swing:0,x:150,y:200,buff:[0,0,0,0,0,0]}
  const moves=[...[.05,.2,.4,.55,.7,.95].map(t=>({staff:{t,put:null}})),{},{charging:.5},...[.1,.4,.6,.75].map(t=>({punch:{heavy:true,t}})),...[0,1,2,3].flatMap(id=>[.02,.1,.2].map(t=>({punch:{t,id}}))),...[0,1,2,3].flatMap(combo=>[.9,.45,.1].map(swing=>({swing,combo}))),
   ...['sunder','pillar','decoy'].flatMap(kind=>[.1,.6,.95].map(t=>({qiCast:{kind,t,dur:1}}))),{hitAnim:{t:.1,dur:.44}},{hp:5},{walk:1},{walk:1,heading:-1.5},{dodge:{t:.1}},{dying:{t:.6,dur:2}},{staff:{t:9,put:.1}},{staff:{t:9,put:.3}}]
  res.blank=[];for(let form=0;form<5;form++)moves.forEach((m,i)=>{g.clearRect(0,0,300,300);let ok=false;try{ok=WukongForms.draw(g,{...base,...m},form,100)}catch(e){ok=false}
   const d=g.getImageData(0,0,300,300).data;let c=0;for(let k=3;k<d.length;k+=4)if(d[k]>200)c++;if(!ok||c<450)res.blank.push([form,i,c])})
  // Carried on the map: only once he owns it and only with the switch on; every picture he walks and runs with exists
  const go={travel:{},hp:100,time:1,walk:1,heading:0,face:1,foes:[],px:0,py:0,x:150,y:200,buff:[0,0,0,0,0,0]};StaffMoves.setCarry(false);res.carry=[StaffMoves.carries(go)];StaffMoves.setCarry(true);res.carry.push(StaffMoves.carries(go));db.palace={step:4};res.carry.push(StaffMoves.carries(go));db.palace={step:5}
  const shot=(form,h,i,fast,on)=>{StaffMoves.setCarry(on);const q={...go,travel:{},time:1,heading:h*Math.PI/4,face:h>2&&h<6?-1:1,walk:.1+i*Math.PI/2/[1,.9,.85,.8,.75][form]};if(fast)for(let n=0;n<30;n++){q.time+=.02;q.px+=6;WukongForms.running(q)}
   g.clearRect(0,0,300,300);WukongForms.draw(g,q,form,100);const d=g.getImageData(0,0,300,300).data;let c=0;for(let k=3;k<d.length;k+=4)if(d[k]>200)c++;return c}
  res.lost=[];const dash=()=>{for(let form=0;form<5;form++)for(let h=0;h<8;h++)for(let i=0;i<4;i++)for(const fast of [false,true]){let ok=false;try{ok=shot(form,h,i,fast,true)>shot(form,h,i,fast,false)-150}catch(e){res.error=e.message}if(!ok)res.lost.push([form,h,i,fast])}}
  dash();StaffMoves.setCarry(false)
  // The staff button: only where it may be used, on the run it grows in his hand, standing still he does the whole draw, a test link leaves his setting alone
  const on=q=>{const d={...go,travel:{},walk:0,...q};return d},spend=(q,s)=>{for(let t=0;t<s;t+=.02)StaffMoves.tick(q,.02)};db.palace={step:4};res.button=[StaffMoves.canToggle(on({}))];db.palace={step:5}
  res.button.push(StaffMoves.canToggle(on({})),StaffMoves.canToggle(on({travel:null})),StaffMoves.canToggle(on({travel:{full:true}})))
  let q=on({walk:1});StaffMoves.toggle(q);res.run=[StaffMoves.wants(),StaffMoves.carries(q),!q.staff];spend(q,.6);res.run.push(StaffMoves.carries(q),!q.pull);StaffMoves.toggle(q);res.run.push(StaffMoves.wants(),StaffMoves.carries(q));spend(q,.4);res.run.push(StaffMoves.carries(q))
  q=on({});StaffMoves.toggle(q);spend(q,.1);res.stand=[StaffMoves.pose(q,4,100)?.key];spend(q,1.2);res.stand.push(!q.staff,StaffMoves.carries(q));StaffMoves.toggle(q);spend(q,.1);res.stand.push(StaffMoves.pose(q,4,100)?.key);spend(q,.5);res.stand.push(!q.staff,StaffMoves.carries(q))
  mountainReplay={};StaffMoves.test();q=on({walk:1});StaffMoves.toggle(q);res.lent=[StaffMoves.carrying(q),StaffMoves.wants()];mountainReplay=null
  return res})
 assert.deepEqual(out,{before:[false,false],pillar:false,draw:[true,true],after:true,skip:true,putting:true,away:true,replay:false,lent:[true,true,false,false,false,true,false],blank:[],carry:[false,true,false],lost:[],button:[false,true,false,false],run:[true,false,true,true,true,false,true,false],stand:['reach',true,true,'up',true,false],lent:[true,false]})
 // On the screen: hidden for a save without the staff, there once he has it, gone on the map screen
 const seen=await p.evaluate(async()=>{const res=[],wait=()=>new Promise(r=>setTimeout(r,300)),look=()=>getComputedStyle(document.getElementById('staffBtn')).display!=='none'
  run=null;db.checkpoint=null;db.palace={step:4};startFight();active=true;await wait();res.push(look());db.palace={step:5};await wait();res.push(look());toggleMap();await wait();res.push(look());return res})
 assert.deepEqual(seen,[false,true,false])
 assert.deepEqual(errors,[]);console.log('PASS: staff owned from quest 13, draw, skip, put away, replays, every move of all five forms, carrying it on the map, the staff button')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
