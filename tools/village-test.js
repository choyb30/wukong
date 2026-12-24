// The monkey village and its five games. Needs the server on port 8000: node tools/village-test.js
const {chromium}=require('playwright')
let failed=0;const check=(name,ok,more='')=>{console.log((ok?'PASS ':'FAIL ')+name+(more?' · '+more:''));if(!ok)failed++}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),p=await(await b.newContext({viewport:{width:393,height:852},hasTouch:true,serviceWorkers:'block'})).newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(m.text())})
 await p.goto('http://localhost:8000/?nosplash#game');await p.waitForTimeout(1200)
 const clean=await p.evaluate(()=>[migrate({...freshSave(),village:{best:{tiles:'x',peach:9,junk:4},won:['peach','peach','no'],tales:[1,1,99,'a'],fish:['koi','whale']}}).village,migrate(freshSave()).village])
 check('Damaged village saves are cleaned, old saves need none',JSON.stringify(clean[0])==='{"best":{"peach":9},"won":["peach"],"tales":[1],"fish":["koi"]}'&&!clean[1],JSON.stringify(clean[0]))
 await p.evaluate(()=>startFight());await p.waitForFunction(()=>run?.land?.wild&&run.travel)
 const go=(wave,x,y)=>p.evaluate(([w,x,y])=>{db.scenes=Object.keys(StoryScenes.SCENES);if(w>=0){run.fighter=null;run.wave=w}run.roamers=[];const V=MonkeyVillage.at;run.px=V.x+x;run.py=V.y+y;panel.innerHTML='';active=true},[wave,x,y])
 const looks=[];for(const w of [0,3,4,7,8,9]){await go(w,0,200);await p.waitForTimeout(150);looks.push(await p.evaluate(()=>MonkeyVillage.look+(run.land.folk.npcs.some(o=>o.who==='elder')?'e':'-')))}
 check('The village follows the story, and the elder is away during quest 9',looks.join()==='1e,1e,2e,2e,3-,3e',looks.join())
 for(const w of [3,5,8]){
  await go(w,0,200);await p.waitForTimeout(150)
  const lost=await p.evaluate(()=>{
   // Walk everywhere from the south road in steps of 12
   const V=MonkeyVillage.at,S=12,N=140,seen=new Set(['0,17']),q=[[0,17]],w=run.land.wild;while(q.length){const [i,j]=q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b,k=x+','+y;if(Math.abs(x)>N||Math.abs(y)>80||seen.has(k)||run.land.solid(V.x+x*S,V.y+y*S))continue;seen.add(k);q.push([x,y])}}
   const goals={respawn:[-160,58,30],shrine:[-160,0,60],elder:[-458,440,80],vendor:[146,170,80],board:[-128,192,60],peach:[530,-452,70],race:[-52,795,70],spar:[424,462,66],fish:[1292,664,60],orchard:[-160,-190,70],north:[18,-720,40],south:[-128,860,40],west:[-1100,60,30],east:[1000,140,40],yard:[560,500,20],kitchen:[-560,540,30],homes:[-760,-345,30],pond:[1296,640,24]}
   for(const o of w.lost)if(Math.abs(o.x-V.x)<1500&&Math.abs(o.y-V.y)<900)goals['peach'+o.id]=[o.x-V.x,o.y-V.y,34]
   for(const o of w.secrets)if(Math.abs(o.x-V.x)<1500&&Math.abs(o.y-V.y)<900)goals['secret'+o.id]=[o.x-V.x,o.y-V.y,o.r]
   return Object.entries(goals).filter(([k,[x,y,r]])=>![...seen].some(s=>{const [i,j]=s.split(',');return Math.hypot(i*S-x,j*S-y)<r})).map(([k])=>k)
  });check('Everything in the village can be walked to (quest '+(w+1)+')',!lost.length,lost.join())
 }
 const lane=await p.evaluate(()=>{const V=MonkeyVillage.at;let bad=[];for(const l of MonkeyVillage.LOOP)for(const q of MonkeyVillage.curve(l))if(run.land.solid(q.x,q.y))bad.push([q.x-V.x|0,q.y-V.y|0]);return bad.slice(0,4)})
 check('Nothing stands in the loop road',!lane.length,JSON.stringify(lane))
 // The games
 await go(5,0,200);const say=()=>p.evaluate(()=>panel.textContent)
 const prompts=[];for(const [x,y] of [[530,-430],[-52,810],[424,480],[1290,668],[-128,206]]){await go(5,x,y);await p.waitForTimeout(200);prompts.push(await p.evaluate(()=>$('attack').textContent))}
 check('Each game is offered where it is played',prompts.join('|')==='Play · Peach dodge|Play · Camp race|Play · Sparring|Play · Fishing|Read notice board',prompts.join('|'))
 await p.evaluate(()=>{db.village=undefined;VillageGames.start('tiles')})
 const play=()=>p.evaluate(async()=>{for(let i=0;i<60;i++){const g=VillageGames.tiles;if(g.over)break;if(!g.lock){const o=g.first?g.cells.find(q=>!q.up&&q.k===g.first.k):g.cells.find(q=>!q.up&&q.k==='trick')||g.cells.find(q=>!q.up);const where=o.k==='trick'?g.cells.map(c=>c.i).join():'';o.el.click();if(where){await new Promise(r=>setTimeout(r,1150));g.swapped=(g.swapped||0)+(g.cells.map(c=>c.i).join()!==where)}}await new Promise(r=>setTimeout(r,60))}await new Promise(r=>setTimeout(r,900));return [VillageGames.tiles.turns,VillageGames.tiles.swapped||0]})
 const one=await play();check('Tiles: six pairs first, then a tale and the trophy',one[0]===12&&one[1]===0&&/TALE/.test(await say())&&await p.evaluate(()=>db.village.won.includes('tiles')&&db.village.tales.length===1),one.join())
 await p.evaluate(()=>VillageGames.start('tiles'));const two=await play();check('Tiles: the two tricksters each swap two tiles',two[1]===2,two.join())
 for(const k of ['peach','race','spar','fish']){
  const xp=await p.evaluate(()=>JSON.stringify([db.habitQi,db.copper,db.wins,run.power,run.hp,run.wave]))
  await go(5,0,200);await p.evaluate(k=>VillageGames.start(k),k);await p.waitForTimeout(400)
  const on=await p.evaluate(()=>[run.mini?.kind,document.body.classList.contains('mini'),!vgBar.hidden])
  await p.waitForTimeout(2600);await p.evaluate(()=>{const m=run.mini;m.t=60;m.hearts=0;m.casts=0;if(m.kind==='fish'){m.phase='miss';m.left=0}if(m.kind==='race'){const f=m.flags.at(-1);m.goal=m.flags.length-1;m.rival.d=50;run.px=f.x;run.py=f.y}});await p.waitForTimeout(400)
  const end=await p.evaluate(()=>[!run.mini,!document.body.classList.contains('mini'),!!panel.querySelector('.vgCard'),JSON.stringify([db.habitQi,db.copper,db.wins,run.power,run.hp,run.wave])])
  check('Game starts, ends with a card and gives no power: '+k,on[0]===k&&on[1]&&on[2]&&end[0]&&end[1]&&end[2]&&end[3]===xp)
 }
 await p.evaluate(()=>VillageGames.start('peach'));await p.waitForTimeout(300);await p.locator('#vgBar button').click();check('Stop leaves the game',await p.evaluate(()=>!run.mini&&active&&!document.body.classList.contains('mini')))
 await go(8,530,-430);await p.waitForTimeout(200);check('After the raid nobody offers the orchard game',!/Play/.test(await p.evaluate(()=>$('attack').textContent)))
 check('No errors',!errors.length,errors.slice(0,3).join(' | '));await b.close();process.exit(failed?1:0)
})()
