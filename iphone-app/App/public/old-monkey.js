// Quest 3 of the Underworld, The old monkey, and the souls who wait in the town. Told through underworld-quests.js, which
// asks this file at every turn (task, tick, talk, before, won, begin). The people are drawn by Underworld.view (folk, lights).
// Story: in the Town of Waiting Souls somebody has seen another one with a tail. Peach stones lead up Grave hill to an old
// monkey of the troop who died in the winter. The Registrar comes with soldiers and takes him away on a cart. At the bone
// carters' camp Wukong beats the guards, but the kings' seal holds, and the old monkey tells him to go for the book instead.
// From the novel (chapter 3): the names of all monkeys stand in the book. The town, the old monkey and the cart are ours.
// Steps in db.under.step: 3 the seller, 4 the girl, 5 Grave hill, 6 the carters' camp, 7 done. Links: #underworld-story3 to -story7.
// Art: art/underworld-folk.webp and art/underworld-faces-2.webp from tools/cut-old-monkey.py, loaded here, so keep them out of sw.js.
window.OldMonkey=(()=>{
 // ===== OLD MONKEY TUNING =====
 const SIZE=.262                                  // map steps for one dot of the sheet
 const TALK=62,ARRIVE=215                         // how near he must be to talk; how near the hill's scene starts
 const LIGHT=.5                                   // how much people stand out from the dark, 0 to 1
 const LAMP=[120,'#ffc873'],CHARM=[150,'#ffd76a'],BOWL=[105,'#e8c99a'] // the girl's lantern, the charms on the cart, the old monkey's little candle
 const STONES=210                                 // steps between two peach stones on the way up the hill
 // Who waits in the town: where, which way they look (1 = right), and what they say. [who speaks, his face, the words]
 const SOULS={
  soldier:{at:[806,1378],face:-1,says:[['soldier','I held a bridge, alone, for a day and a night.'],['hero','That’s brave.'],['soldier','It was the wrong bridge.']]},
  merchant:{at:[800,1378.4],face:-1,says:[['merchant','I have counted it three times. It turns out I owe myself money.']]},
  bride:{at:[794,1378],face:-1,says:[['bride','Forty years in this queue. He said he would be right behind me.'],['hero','Maybe he’s still alive.'],['bride','Then he had better have a very good excuse.']]},
  monk:{at:[788,1378.4],face:-1,says:[['monk','All my life I told people there would be nothing here.'],['hero','And?'],['monk','It is busier than I said.']]},
  scholar:{at:[815,1391],face:-1,says:[['scholar','I have written the Ten Kings a complaint. They have had it for two hundred years.'],['hero','What is it about?'],['scholar','The waiting.']]},
  seller:{at:[817.5,1404.5],face:-1,says:[['seller','Still hungry? You can’t be. Nobody here is. It’s terrible for business.']]},
  girl:{at:[779,1392],face:1,says:[['girl','He’s up on Grave hill, under the dead tree. Follow the peach stones!']]},
  granny:{at:[846,1372],face:-1,says:[['granny','I am looking for my granddaughter. So high, two buns, never without that lantern.'],['hero','She’s right over there, by the houses.'],['granny','Is she? Oh. Oh, my knees. Tell her to stay where she is!']]}}
 const TOGETHER={granny:[['granny','Sixty years I waited for this one. Look at the state of her sleeves.']],girl:[['girl','She found me! She says my sleeves are a disgrace.']]}
 // =============================
 const BOX={sit:[0,0,172,183],glad:[176,0,171,197],stand:[351,0,160,224],talk:[515,0,159,226],walk:[678,0,177,231],step:[859,0,174,234],fright:[0,238,172,231],tied:[176,238,133,234],stick:[313,238,53,104],
  scholar:[370,238,111,243],seller:[485,238,101,234],soldier:[590,238,102,244],girl:[696,238,109,181],merchant:[809,238,88,248],granny:[901,238,119,214],monk:[0,490,100,244],bride:[104,490,117,239],cart:[225,490,638,414]}
 const WHEEL=[145,312,99],FLAME=[80,96]           // on the cart's picture: the wheel's middle and size; on the girl's: her lantern
 const Q=UnderworldQuests.kit,{STEP,pt,at,site,post,go,scene,card,led,hold,stroll,place,wake,say,near,base,ease,mix,span,F,M,U,K,ID,on}=Q
 const HILL=at(545,1427),TREE=at(549,1421.5),CART=at(1325,1041)
 let art=null
 const ready=()=>!!art?.naturalWidth
 function load(){if(!art){art=SeaMemory.image();art.src='art/underworld-folk.webp'}}
 function free(){if(art){art.removeAttribute('src');art=null}}

 // ---- One person: x, y = where the feet are ----
 function person(pic,x,y,face=1){
  return {pic,x,y,face,alpha:1,light:LIGHT,seed:x*.013%6,still:false,dy:0,turn:0,roll:0,burn:0,paint(g,u,v,t){
   if(!ready()||this.alpha<=0)return
   const b=BOX[this.pic],w=b[2]*SIZE,h=b[3]*SIZE,breath=this.still?1:1+Math.sin(t*1.7+this.seed)*.012
   if(this.pic!=='stick'&&g.globalCompositeOperation==='source-over'){g.save();g.globalAlpha*=this.alpha*.3;g.fillStyle='#0c090d';g.beginPath();g.ellipse(this.pic==='cart'?u-42:u,v-2,this.pic==='cart'?46:this.pic==='sit'||this.pic==='glad'?19:14,this.pic==='cart'?7:4.5,0,0,7);g.fill();g.restore()}
   g.save();g.globalAlpha*=this.alpha;g.translate(u,v+this.dy);if(this.face<0)g.scale(-1,1);if(this.turn)g.rotate(this.turn)
   g.drawImage(art,...b,-w/2,-h*breath,w,h*breath)
   if(this.pic==='cart'&&this.roll){   // the wheel turns
    const [cx,cy,r]=WHEEL;g.translate(-w/2+cx*SIZE,-h+cy*SIZE);g.beginPath();g.arc(0,0,r*SIZE,0,7);g.clip();g.rotate(this.roll);g.drawImage(art,b[0]+cx-r,b[1]+cy-r,r*2,r*2,-r*SIZE,-r*SIZE,r*2*SIZE,r*2*SIZE)
   }
   g.restore()
  }}
 }
 // Small things on the ground: a peach stone, and the ruts of the cart.
 const stone=p=>({x:p.x,y:p.y-14,light:.75,paint(g,u,v){g.save();g.translate(u,v+14);g.rotate(p.x%3);g.fillStyle='#8a5a34';g.strokeStyle='#2b1d14';g.lineWidth=1.2;g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(-2,-5,6,-1);g.quadraticCurveTo(1,5,-6,0);g.fill();g.stroke();g.strokeStyle='#5d3a20';g.lineWidth=.8;g.beginPath();g.moveTo(-3,0);g.quadraticCurveTo(1,-1.6,4,-.6);g.stroke();g.restore()}})
 const ruts=(a,b)=>({x:a.x,y:Math.min(a.y,b.y)-30,light:0,paint(g,u,v){const x=u-this.x,y=v-this.y;g.save();g.lineCap='round';g.strokeStyle='#1c141299';g.lineWidth=3.4;for(const d of [-7,8]){g.beginPath();g.moveTo(a.x+x,a.y+y+d);g.lineTo(b.x+x,b.y+y+d);g.stroke()}g.restore()}})

 // ---- Who is about ----
 function begin(r){
  if(r.uq.step>=STEP.open)load()
  r.uq.met.souls={};r.uq.q3={extra:[],crowd:null,seal:0};post('graveguard').gone=post('cartguard').gone=true
 }
 function crowd(r){
  const o=r.uq.q3;if(o.crowd)return o.crowd
  o.crowd={};for(const k in SOULS){const s=SOULS[k],p=at(...s.at);o.crowd[k]=person(k,p.x,p.y,s.face)}
  return o.crowd
 }
 let trail=null
 function stones(){
  if(trail)return trail
  const a=at(776,1388),way=[a,...U.route(a,HILL)||[]];trail=[];let left=60
  for(let i=1;i<way.length;i++){const p=way[i-1],q=way[i],d=Math.hypot(q.x-p.x,q.y-p.y);let s=left;for(;s<d;s+=STONES)trail.push(stone(pt(mix(p.x,q.x,s/d)+(trail.length%2?16:-14),mix(p.y,q.y,s/d)+(trail.length%3-1)*9)));left=s-d}
  return trail
 }
 // Everybody of this file, for Underworld.view.
 function folk(r){
  if(!on(r)){if(art)free();return []}
  const u=r.uq,o=u.q3;if(u.step<STEP.open)return []
  load();const list=[...Object.values(crowd(r)),...o.extra]
  if(!o.scene){
   if(u.step===STEP.girl||u.step===STEP.hill)if(!o.fled)list.push(o.old??=person('sit',TREE.x,TREE.y))
   if(u.step===STEP.hill)list.push(...stones())
   if(u.step===STEP.hill&&o.fled||u.step>=STEP.camp)list.push(o.stick??=Object.assign(person('stick',HILL.x+34,HILL.y+20),{turn:1.35,still:true}),o.ruts??=ruts(at(552,1430),at(604,1425.5)))
   if(u.step===STEP.camp)list.push(o.cart??=person('cart',CART.x,CART.y))
  }
  return list
 }
 function lights(r){
  if(!on(r)||r.uq.step<STEP.open)return []
  const g=crowd(r).girl,k=g.face*SIZE,out=[{x:g.x+(FLAME[0]-54)*k,y:g.y-(181-FLAME[1])*SIZE,size:LAMP[0],col:LAMP[1]}]
  const o=r.uq.q3,old=o.scene?o.extra.find(p=>p.pic==='sit'||p.pic==='glad'||p.pic==='talk'):r.uq.step<=STEP.hill&&!o.fled&&o.old
  if(old)out.push({x:TREE.x+26,y:TREE.y-10,size:BOWL[0],col:BOWL[1]})
  const cart=r.uq.step===STEP.camp,c=Math.max(o.seal,cart?.45:0);if(c>0)out.push({x:CART.x+(r.uq.q3.rolled||0),y:CART.y-70,size:CHARM[0]*c,col:CHARM[1]})
  return out
 }

 // He walks round people and round the cart, not through them.
 function solid(r,x,y){
  if(!on(r)||r.uq.step<STEP.open||r.uq.q3?.scene)return false
  for(const p of Object.values(crowd(r)))if(Math.abs(x-p.x)<13&&Math.abs(y+14-p.y)<9)return true
  return r.uq.step===STEP.camp&&x>CART.x-66&&x<CART.x+90&&Math.abs(y+12-CART.y)<15
 }

 // ---- What to do next ----
 function task(r,make){
  const u=r.uq,o=crowd(r)
  switch(u.step){
  case STEP.open:return make(3,'The old monkey',o.seller,'Ask in the Town of Waiting Souls','The dead wait here for a road that will take them. Somebody must know the way to the Ten Kings. Try the noodle seller.')
  case STEP.girl:return make(3,'The old monkey',o.girl,'Find the girl with the lantern','Somebody else with a tail is down here. The girl takes him his soup.')
  case STEP.hill:return u.q3.fled?make(3,'The old monkey',HILL,'Beat the Registrar’s soldiers','They are dragging the old monkey away.'):make(3,'The old monkey',HILL,'Follow the peach stones up Grave hill','He sits under the dead tree, west of the town.')
  case STEP.camp:return make(3,'The old monkey',pt(CART.x+60,CART.y+60),'Catch up with the prisoner cart','The wheel marks lead east, past the old lady’s soup, to the bone carters’ camp.')
  }
  return null
 }

 // ---- Every step on the road ----
 function tick(r){
  const u=r.uq,o=u.q3;if(u.step<STEP.open||o.scene)return
  if(u.step===STEP.hill&&!o.fled&&near(r,HILL,ARRIVE))return meet(r)
  let best=null,d=TALK;const all=crowd(r);for(const k in all){const e=Math.hypot(all[k].x-r.px,all[k].y-r.py);if(e<d){d=e;best=k}}
  o.who=best;if(best)r.action='Talk'
 }
 function talk(r){
  const u=r.uq,k=u.q3.who;if(!k)return false
  const id=k==='seller'&&u.step===STEP.open?'uw-seller':k==='girl'&&u.step===STEP.girl?'uw-girl':'uw-soul'
  play(r,id,[],()=>{
   wake()
   if(id==='uw-seller'){go(r,STEP.girl);say(r,'The girl with the lantern knows him',4)}
   else if(id==='uw-girl'){go(r,STEP.hill);say(r,'Follow the peach stones',4)}
   else if(k==='granny'&&!u.q3.found){u.q3.found=true;const a=u.q3.crowd;a.granny.x=a.girl.x-44;a.granny.y=a.girl.y+4;a.granny.face=1;a.girl.face=-1}
  })
  return true
 }
 // A scene of this file: while it runs, it alone says who stands about.
 function play(r,id,kinds,then){
  const o=r.uq.q3;o.busy=true
  scene(r,id,kinds,()=>{if(run!==r||!on(r))return;o.scene=o.busy=false;o.extra=[];o.seal=0;F.bring([]);then()})
 }
 function meet(r){
  const o=r.uq.q3;if(o.busy)return
  play(r,'uw-old',['ghost','registrar'],()=>{
   o.fled=true;const p=post('graveguard');p.gone=false;p.crew=null;place(r,p.x-30,p.y+10);wake();F.fight(r,p)
  })
 }
 // Before a fight on the road starts. Null: not one of ours.
 function before(r,o){
  if(o.id==='cartguard'&&!r.uq.met.cart){
   r.uq.met.cart=true;play(r,'uw-cart',['black','ghost'],()=>{place(r,o.x-70,o.y+30);wake();F.fight(r,o)});return true
  }
  return o.quest?false:null
 }
 function won(r,id){
  const u=r.uq
  if(id==='graveguard'&&u.step===STEP.hill){
   post('graveguard').gone=true;go(r,STEP.camp);post('cartguard').gone=false
   play(r,'uw-stick',[],()=>{wake();say(r,'Follow the wheel marks east',4)})
  }else if(id==='cartguard'&&u.step===STEP.camp){
   post('cartguard').gone=true;r.hp=stats.hp
   play(r,'uw-let',[],()=>{
    go(r,STEP.done);place(r,CART.x+40,CART.y+44)
    card('THE OLD MONKEY · COMPLETE','A peach stone in your hand','Pulling one monkey off one cart helps nobody. Every monkey of your mountain stands in that book. It lies across the river, in the City of Darkness, and you are going to get it.<br><br><b>Health full again.</b> The next quest is still being made. You can already walk the rest of the Underworld.','Keep the stone')
   })
  }
 }

 // ---- Scenes ----
 const own=(r,list)=>{const o=r.uq.q3;o.scene=true;o.extra=list}
 const lines=k=>(run.uq.q3.found&&TOGETHER[k]||SOULS[k].says).map(([who,text])=>['say',who,who,text])
 const facing=r=>{const p=crowd(r)[r.uq.q3.who];if(p){p.face=r.px<p.x?-1:1;r.face=-p.face}return p}
 const chat=r=>{const p=facing(r);return {...base,x:r.px,y:r.py,hero:{x:0,y:0},p,leave:{px:r.px,py:r.py,face:r.face}}}
 const seller=[
  ['act',.4,()=>{}],
  ['say','seller','seller','Noodles! Fresh noodles! Well. Noodles.'],
  ['say','hero','hero','I’m looking for the Ten Kings.'],
  ['say','seller','seller','Everybody is, dear. But you’re only the second one with a tail.'],
  ['say','hero','hero_scared','The second? There’s another monkey here?'],
  ['say','seller','seller','An old one. The girl with the lantern takes him his soup.']]
 const girl=[
  ['act',.4,()=>{}],
  ['say','girl','girl','You’re warm. Nobody here is warm.'],
  ['say','hero','hero','Do you know an old monkey?'],
  ['say','girl','girl','He tells me the one about the stone that hatched.'],
  ['say','hero','hero_scared','A stone that hatched?'],
  ['say','girl','girl','He lives on Grave hill, under the dead tree. He drops peach stones so I can find the way.']]
 const walkOff=(m,x,y,k,from)=>{stroll(m,mix(from.x,x,k),mix(from.y,y,k))}
 Object.assign(StoryScenes.SCENES,{
  'uw-seller':{title:'Another one with a tail',zone:ID,stage:chat,steps:seller},
  'uw-girl':{title:'The girl with the lantern',zone:ID,stage:chat,steps:girl},
  'uw-soul':{title:'Waiting',zone:ID,stage:r=>{SCENE().steps=[['act',.3,()=>{}],...lines(r.uq.q3.who)];return chat(r)},steps:[]},
  'uw-old':{title:'The old monkey',zone:ID,
   stage(r){
    const old=person('sit',TREE.x,TREE.y,1),stick=Object.assign(person('stick',TREE.x+34,TREE.y+8),{alpha:0,still:true}),far=HILL.x+430
    const reg=led('registrar',far+70,HILL.y+16,-1),a=led('ghost',far,HILL.y-6,-1),b=led('ghost',far+40,HILL.y+40,-1);for(const m of [reg,a,b])m.alpha=0
    own(r,[old,stick]);F.bring([reg,a,b]);F.sync(r)
    return {...base,x:HILL.x,y:HILL.y,hero:{x:92,y:24},old,stick,reg,a,b,r,leave:{px:HILL.x+92,py:HILL.y+24,face:-1}}
   },
   steps:[
   ['act',1.1,(k,s)=>{s.r.face=-1}],
   ['say','old','old','Put the soup down there, child. Mind the root. You are not the child.'],
   ['say','hero','hero_scared','You’re from Flower-Fruit Mountain!'],
   ['act',.5,(k,s)=>{s.old.pic='glad';s.old.dy=-Math.sin(k*Math.PI)*5}],
   ['say','old','old','Little stone one! I was there the day you fell out of that rock. You landed on my foot.'],
   ['say','hero','hero_sad','Uncle. We buried you in the winter.'],
   ['say','old','old','And very nicely. Thank you for the peaches.'],
   ['act',.5,(k,s)=>{s.old.pic='talk'}],
   ['say','old','old','They have a book here. My name was in it. So is yours, little king.'],
   ['say','old','old','So is every monkey on the mountain, down to the babies.'],
   ['say','hero','hero_angry','Who wrote them in?'],
   ['act',2,(k,s)=>{const q=ease(Math.min(1,k*1.05)),x=HILL.x;if(s.old.pic==='talk'&&k>.4)s.old.pic='stand';s.r.face=1
     for(const [m,to,from] of [[s.reg,x+205,x+500],[s.a,x+158,x+430],[s.b,x+190,x+470]]){m.alpha=Math.min(1,k*3);stroll(m,mix(from,to,q),m.y)}if(k>=1)for(const m of [s.reg,s.a,s.b])m.moving=0}],
   ['say','registrar','registrar','I did. One monkey, old. Delivered in the winter. Missing from the queue.'],
   ['act',1.2,(k,s)=>{if(s.reg.clip!=='notice')M.play(s.reg,'notice');s.reg.at=k*1.14}],
   ['say','registrar','registrar','And one who is not on today’s list at all. How untidy.'],
   ['say','hero','hero_angry','Then cross him out.'],
   ['say','registrar','registrar','I write names in. I do not cross them out. Soldiers!'],
   ['act',1.1,(k,s)=>{const q=ease(k);hold(s.reg,null);s.fa??=pt(s.a.x,s.a.y);s.fb??=pt(s.b.x,s.b.y);walkOff(s.a,TREE.x+44,TREE.y-6,q,s.fa);walkOff(s.b,TREE.x-40,TREE.y+14,q,s.fb)
     if(k>.45){s.old.pic='fright';s.old.dy=-Math.abs(Math.sin(k*22))*4;s.stick.alpha=1;const f=span(k,.45,.8);s.stick.dy=-30*(1-f*f);s.stick.turn=1.35*f;s.stick.x=TREE.x+34+f*14}}],
   ['say','old','old','Not the beard! Little king!'],
   ['act',2.6,(k,s)=>{const q=ease(k)*430;s.old.pic='tied';s.old.dy=-Math.abs(Math.sin(k*26))*3;s.old.x=TREE.x+q;s.old.y=TREE.y+span(k,0,.4)*22
     walkOff(s.a,TREE.x+44+q,TREE.y+14,1,s.a);walkOff(s.b,TREE.x-40+q,TREE.y+26,1,s.b);s.a.face=s.b.face=1;s.freg??=pt(s.reg.x,s.reg.y);walkOff(s.reg,s.freg.x+ease(span(k,.1,1))*300,s.freg.y,1,s.reg)
     for(const m of [s.a,s.b,s.reg,s.old])m.alpha=1-span(k,.6,.95)}],
   ['say','hero','hero_angry','Uncle! Out of my way!']]},
  'uw-stick':{title:'Wheel marks',zone:ID,stage(r){own(r,[Object.assign(person('stick',HILL.x+34,HILL.y+20),{turn:1.35,still:true}),ruts(at(552,1430),at(604,1425.5))]);r.face=-1;return {...base,x:HILL.x,y:HILL.y,hero:{x:78,y:30},r,leave:{px:HILL.x+78,py:HILL.y+30,face:1}}},steps:[
   ['act',.9,(k,s)=>{s.r.face=-1}],
   ['say','hero','hero_sad','His stick. He can’t walk ten steps without it.'],
   ['act',.5,(k,s)=>{s.r.face=1}],
   ['say','hero','hero_angry','And wheel marks. They’ve put him on a cart, and it’s going east.']]},
  'uw-cart':{title:'You again',zone:ID,
   stage(r){const o=post('cartguard'),cart=person('cart',CART.x,CART.y);own(r,[cart]);F.sync(r);const who=o.crew?.[0];if(who){who.led=true;who.face=-1;who.moving=0}
    return {...base,x:o.x,y:o.y,hero:{x:-70,y:30},who,r,leave:{px:o.x-70,py:o.y+30,face:1}}},steps:[
   ['act',.8,(k,s)=>{s.r.face=1}],
   ['say','black','black','You again.'],
   ['say','hero','hero','Where’s your brother?'],
   ['say','black','black','Still looking for his hat.'],
   ['say','hero','hero_angry','Open the cart.'],
   ['act',.6,(k,s)=>{if(s.who){hold(s.who,19);s.shake=k>.5?(1-k)*8:0}}],
   ['say','black','black','No.']]},
  'uw-let':{title:'The seal of the Ten Kings',zone:ID,
   stage(r){const cart=person('cart',CART.x,CART.y),o=r.uq.q3;own(r,[cart]);o.rolled=0;return {...base,x:CART.x,y:CART.y,hero:{x:46,y:44},cart,o,r,leave:{px:CART.x+46,py:CART.y+44,face:-1}}},steps:[
   ['act',.7,(k,s)=>{s.r.face=-1}],
   ['say','hero','hero','Mind your fingers, uncle.'],
   ['act',1.5,(k,s)=>{const n=(k*3)%1,hit=Math.max(0,1-n*3);s.shake=k<1?hit*9:0;s.o.seal=k<1?hit:0;s.cart.turn=k<1?Math.sin(n*30)*hit*.012:0}],
   ['say','hero','hero_scared','Three hits, and not a scratch?'],
   ['say','old','old','It has the kings’ seal on it. Save your arm.'],
   ['say','hero','hero_angry','Then I’ll carry the whole cart home.'],
   ['say','old','old','And tomorrow they write me in again. Me, and the little ones after me.'],
   ['say','old','old','Don’t pull one monkey off the cart. Pull all of us out of the book.'],
   ['say','hero','hero_sad','I’m not leaving you here.'],
   ['say','old','old','You’re not leaving me. You’re going ahead. Here, a peach stone. Plant it when you’re home.'],
   ['act',1,(k,s)=>{s.o.seal=k;s.shake=k<1?2:0}],
   ['say','old','old','Ah. It’s off again, all by itself. Go on, little king! I’ve waited in worse places!'],
   ['act',2.8,(k,s)=>{const x=ease(k*.8)*560;s.o.seal=1-span(k,.6,1);s.o.rolled=x;s.cart.x=CART.x+x;s.cart.roll=x/(WHEEL[2]*SIZE)+.001;s.cart.dy=-Math.abs(Math.sin(x*.05))*1.6;s.cart.alpha=1-span(k,.6,.95);s.r.face=1}],
   ['say','hero','hero_angry','I’m coming back for you, uncle. With the book.']]}
 })
 function SCENE(){return StoryScenes.SCENES['uw-soul']}
 return {folk,lights,solid,task,tick,talk,before,won,begin,free,ready,crowd,HILL,CART,SOULS}
})()
