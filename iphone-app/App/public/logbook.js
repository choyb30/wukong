// The Logbook (Hayden, 2026-12-25: "a quest logbook or something to track what they are up to"). One book, three pages:
//   Now      what he is doing, who asked and what they said, and the way there by landmarks
//   So far   what has happened, newest first. Only things that are done, so nothing is given away
//   Finds    the 12 optional discoveries (this was the Trail journal)
// Display only: it reads the save and changes nothing, except pinning a find. It opens from the pill at the top right,
// from the quest card and from the Map. Small faces: art/log-faces.webp, cut by tools/pack-log-faces.py.
// Directions are checked against the real roads. If a road, a camp or a quest place moves, check its line here too.
const Logbook=(()=>{
 // ===== LOGBOOK WORDS =====
 const FACES=['hero','elder','kid','fisher','scout','pale','subhuti','havoc','pupil','king','crab','wolf']   // order in the picture
 const WHO={'Elder Gibbon':'elder','Monkey Elder':'elder','Old Fisher':'fisher','Young Monkey':'pale','Wounded Monkey':'scout','Monkey Scout':'scout','Subhuti':'subhuti','Master Subhuti':'subhuti','Top Pupil':'pupil','Senior Disciple':'pupil',
  'Demon King of Havoc':'havoc','Ao Guang':'king','Crab General':'crab','Little Monkey':'kid'}
 // Havoc's four camps: what to do, what was said, the way there, and the line for So far.
 const CAMPS=[
  {goal:'Break Havoc’s first camp and take its hemp rope.',told:['Elder Gibbon','He left deep footprints on the west road. Follow them.'],
   way:'From the campfire, take the road west and look for black smoke. It bends south-west just before the camp.',
   past:'You broke Havoc’s first camp and took its hemp rope.'},
  {goal:'Break the second camp and take its waterproof pitch.',told:['Elder Gibbon','Three of his camps stand between here and Red Ridge. You must break them first.'],
   way:'Keep going west from Smoldering Foothill, past the stone you were born from. The grove is at the end of that road.',
   past:'The second camp fell. You took its waterproof pitch.'},
  {goal:'Break the third camp and take its lashed logs.',told:['Elder Gibbon','Three of his camps stand between here and Red Ridge. You must break them first.'],
   way:'From the Hollow Grove, the road goes straight north to the quarry.',
   past:'The third camp fell. You took its lashed logs.'},
  {goal:'Beat Havoc and free the two little monkeys.',told:['Demon King of Havoc','Want them back? Come to Red Ridge and try.'],
   way:'From the Timber Quarry, follow the road north-east. The stronghold is where it ends.',
   past:'You beat Havoc and the two little ones ran to you. He slipped away, but his words stayed: you will grow old, and he will not.'}]
 const RAFT={title:'Build the raft',goal:'You have all four parts. Build the raft and push it into the river to break Havoc’s spell.',told:['Demon King of Havoc','Every bridge on this river is sealed. No one will come to help you.'],
  way:'Go back to the crossroads by the start camp. Take the road north-east, then north to the river. The landing is on the near bank, just west of the bridge.'}
 // The mountain quests, by place in the story. find: before the quest is accepted. go: after it. Missing words come from the quest itself.
 const QUESTS={
  2:{find:['A young monkey needs help to get over the river.','South of the main bridge, beside the road. From the raft landing, walk back down the road.'],
     go:r=>!has(84)?['Take the young monkey over the bridge.','The bridge is straight up the road, to the north.']:!has(113)?['Clear the two imps off the north bank.','They wait just past the north end of the bridge.']:['Bring the young monkey to the camp.','Straight up the road, north of the bridge.']},
  3:{find:['The Monkey Elder wants to talk about the troop’s old home.','He is at the camp up the road, north of the main bridge.'],
     go:r=>has(30)?['Go into the stone hall and face the Jade Lion.','Behind the falls. Cross the stone bridge inside and look at the hearth.']:has(45)?['Step through the waterfall.','The lanterns are lit and the water has parted. Walk in behind it.']:
      ['Light the three lanterns at Jade Falls: sun, then moon, then star.','From the camp north of the bridge, take the road north-east. Then turn west on the path to the falls.']},
  4:{find:['A wounded monkey is calling for you.','He is right beside the pool at Jade Falls.'],
     go:()=>['Beat both waves of scouts in the trees.','From the falls, go back east to the main road. Then follow it west to the edge of the trees.']},
  8:{find:['Find the Monkey Scout. He knows where the troop was taken.','He is in the burnt monkey village, near the big tree in the square.'],
     go:(r,q)=>q.label!=='Follow the drag marks'?null:['Find Havoc’s guard post and open the two cages.','Leave the village by its north-west road and cross the river. Keep north, past Jade Falls on your left, up into the snow. Follow the drag marks to the fence.']},
  9:{find:['Talk to Elder Gibbon.','He is outside the east gate of the guard post.'],
     go:()=>[null,'From the guard post, follow the snow road east. The camp is where it ends. The way in is on its south side.']}
 }
 // Before a quest is accepted, this is the last thing somebody said about it.
 const LAST={3:['Little Monkey','The bridges! They’re open!'],4:['Elder Gibbon','Careful, little king. That is a big vow.'],8:['Monkey Scout','Havoc knew. He came while you were gone. He took nearly all of them.'],9:['Elder Gibbon','Do not count the fences. Count the cages. Everyone he took is in there.']}
 const RIDDLE=['Subhuti','You won’t learn this. You won’t learn that. What are you waiting for, monkey?']
 // The ice cave and the Dragon Palace, by quest title.
 const LATER={'The Dragon Palace':['Ao Guang, the Dragon King, has more weapons than he can count.','Elder Gibbon'],'Too light':['A fork of 3,600 pounds. A halberd of 7,200. If you can lift one, it’s yours.','Ao Guang'],
  'The iron pillar':['It holds up … well, I forget what it holds up. Or down.','Ao Guang'],'The gate':['The East Sea is closed. No beggars, no peddlers, and no monkeys.','Crab General']}
 // So far, in the order it happens: [it has happened, title, words]. s is where the story is (see where()).
 const PAST=[
  [s=>s.camps,'The sealed bridges','The Demon King of Havoc came down on the start camp. He took two little monkeys, sealed every bridge on the river and told you to come to Red Ridge.'],
  ...['Smoldering Foothill','The Hollow Grove','The Timber Quarry','Red Ridge'].map((name,i)=>[s=>s.camps?.cleared[i],name,CAMPS[i].past]),
  [s=>s.camps?has(112):s.wave>0,'Two lost little ones','You drove the imps out of camp and found two young monkeys. One was at Flower-Fruit Hill, the other under a peach tree.'],
  [s=>s.wave>1,'The raft',s=>s.camps?'Old Fisher helped you push the raft into the river. The running water broke Havoc’s spell, and the bridges opened.':'You gathered reeds and a log, and built a raft with Old Fisher on the south bank.'],
  [s=>s.seen('village')||s.wave>3,'The monkey village','The troop lives in a village east of the start camp. The Jade Lion drove them out of their real home, the cave behind the waterfall.'],
  [s=>s.wave>2,'The crossing','You walked a frightened young monkey over the bridge and beat the imps on the north bank.'],
  [s=>s.wave>3,'King behind the falls','You lit the sun, the moon and the star, stepped through the water and beat the Jade Lion. The troop made you their king.'],
  [s=>s.wave>4,'Even a king must die','You beat the scouts in the trees. That night you thought about growing old, and you sailed over the sea to find a teacher.'],
  [s=>s.wave>5,'A new name','On Mount Lingtai, Master Subhuti named you Sun Wukong. His top pupil did not think you belonged, so you beat him in the ring.'],
  [s=>s.wave>6,'Three taps','The master tapped your head three times. It meant: come at the third watch, by the back gate. The word he wanted was heart.'],
  [s=>s.wave>7,'The secret lesson','You slipped past the sleeping pupils. The master taught you seventy-two changes, the cloud somersault and how to make copies from your hairs. Then you showed off, and he sent you home. You must never say who taught you.'],
  [s=>s.wave>8||s.wave===8&&(s.seen('empty')||s.has(108)),'The burnt village','Havoc came while you were away. He burned the village and took nearly all of the troop.'],
  [s=>s.wave>8,'The road north','You slipped into Havoc’s guard post in the snow and opened both cages.'],
  [s=>s.has(190)||s.wins>0,'Rescue the troop','You beat Havoc’s three guards in his snow camp, and then Havoc, with his own blade. The troop is home.'],
  [s=>s.wolf,'The Frost Wolf King','You tracked him to the ice cave, beat him and let him live. Now he walks with you.'],
  [s=>s.palace>1,'The Coral Gate','You dived under the waterfall to the East Sea and beat the Crab General at the Coral Gate.'],
  [s=>s.palace>3,'Too light','Ao Guang let you try a sword, a fork and a halberd. All of them were too light.'],
  [s=>s.palace>5,'The iron pillar','You shrank the iron pillar and it became your staff. It had been holding down a sea serpent, so you beat that too.'],
  [s=>s.palace>6,'A king’s armour','The four dragon kings gave you golden armour, and asked you to leave.']
 ]
 // Finds. The hints are in trailStops (app.js).
 const SOUTH=[121,123,126,131]          // finds that can be reached while the bridges are sealed
 // =========================
 const DIRS=['east','south-east','south','south-west','west','north-west','north','north-east']
 const can=r=>!!(r?.travel&&!r.ravine&&!r.hall&&!r.den&&!r.room&&!r.mini&&(!r.subzone||r.subzone==='lingtai'||r.subzone==='palace'))
 const home=()=>!!mountainReplay?.home,own=()=>!freeMode||home()     // false in practice and in a story replay
 function where(r){
  const seen=id=>(mountainReplay?.scenes||(own()?db.scenes:null)||[]).includes(id),first=!!r.land.route
  const f=r.fighter||(own()?db.fighter:null)
  // While he hunts the camps, r.wave counts their fights and not the story.
  return {wins:own()?db.wins:0,seen,has,camps:f&&(r.fighter||f.cleared?.[0])?f:null,wave:!first||home()?99:r.fighter?0:r.wave,
   wolf:has(191)||own()&&!!db.wolf?.won,palace:own()?db.palace?.step||0:r.seaTest?.step||0}
 }
 // What the Now page says.
 function now(r){
  if(r.localGoal)return {title:r.localGoal.name,goal:southCamp.detail(r,r.localGoal),point:r.localGoal}
  const q=mission(r)
  if(r.fighter){
   if(Fighter.ready(r.fighter))return {...RAFT,point:q.point,parts:r.fighter}
   const i=Fighter.index(r.fighter),early=Fighter.tooEarly(r);return {title:Fighter.camps[i].name,...CAMPS[i],goal:CAMPS[i].goal+(early?' He is too strong for now. '+early:''),point:q.point,parts:r.fighter}
  }
  if(!q){const [title,goal]=quest(r);return {title,goal,point:goalOf(r)}}
  const out={title:q.title,goal:q.label,way:q.detail,point:q.quiet?null:q.point},offer=q.type==='offer'
  if(q.type==='den'||q.type==='palace'){const l=LATER[q.title];if(l)out.told=[l[1],l[0]];return out}
  out.told=offer?LAST[r.wave]:r.wave===6&&r.subzone?RIDDLE:storySpeaker(r)
  // On Mount Lingtai the quests explain themselves, and the riddle must stay one.
  const own=!r.subzone&&!r.legacyFight&&QUESTS[r.wave],words=own&&(offer?own.find:own.go(r,q))
  if(words){out.goal=words[0]||out.goal;out.way=words[1]}
  if(r.wave===1&&!offer&&r.land.wild.forts&&/camps/.test(q.label)){out.goal='Get the raft parts from Havoc’s four camps.';out.way='The camps are in the west of the foothills. Open the Map and tap Track camps.';out.point=r.land.wild.forts[Math.min(3,Fighter.index(db.fighter||Fighter.normalize()))]}
  return out
 }
 const goalOf=r=>r.land.nodes[r.wave]
 function far(r,p){
  if(!p)return ''
  const x=p.x-r.px,y=p.y-r.py,m=Math.hypot(x,y)/unitsPerMetre
  return m<14?'You are right there.':'In a straight line: '+(m<100?Math.round(m/5)*5:Math.round(m/10)*10)+' m '+DIRS[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8]
 }

 // ---- The book ----
 let root,page='now',wasActive=false,back=null
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 function button(cls,text,fn){const b=make('button',cls,text);b.type='button';b.onclick=fn;return b}
 function quote([name,line]){
  const box=make('div','lbQuote'),i=FACES.indexOf(WHO[name]),say=make('div')
  if(i>=0){const f=make('i');f.style.backgroundPosition=i*100/(FACES.length-1)+'% 0';box.append(f)}
  say.append(make('p','','“'+line+'”'),make('small','',name));box.append(say);return box
 }
 const pages={
  now(r,box){
   const n=now(r),way=far(r,n.point)
   box.append(make('h3','',n.title),make('p','lbGoal',n.goal))
   if(n.told)box.append(quote(n.told))
   if(n.way||way){
    box.append(make('h4','','The way'))
    if(n.way)box.append(make('p','',n.way))
    if(way)box.append(make('p','lbFar',way))
   }
   if(n.parts){
    box.append(make('h4','','Raft parts'));const l=make('ul','lbParts')
    for(const o of Fighter.camps){const got=n.parts.materials.includes(o.item);const li=make('li',got?'got':'',o.short);li.setAttribute('aria-label',o.short+(got?', found':', missing'));l.append(li)}
    box.append(l)
   }
   box.append(button('lbMain','Show on the map',()=>{close();if(run?.travel&&!run.travel.full)toggleMap()}))
  },
  past(r,box){
   const s=where(r),list=PAST.filter(e=>e[0](s)).map(([,title,text])=>[title,typeof text==='function'?text(s):text])
   // Later maps: the stages of this chapter that are done.
   if(!r.land.route)for(const e of volume().slice(3,3+r.wave))list.push(e.split('|'))
   if(!list.length)box.append(make('p','lbGoal','Your story starts here. What you do will be written down on this page.'))
   const l=make('ol','lbPast')
   for(const [title,text] of list.reverse()){const li=make('li');li.append(make('h3','',title),make('p','',text||''));l.append(li)}
   box.append(l)
  },
  finds(r,box){
   const sealed=!!r.fighter&&BridgeSeal.closed(r)
   box.append(make('p','lbGoal','Small things to find on the mountain. None of them are needed for the story.'))
   const l=make('ul','lbFinds')
   for(const o of [...r.stops].sort((a,b)=>has(a.id)-has(b.id))){
    const done=has(o.id),shut=sealed&&!SOUTH.includes(o.id),li=make('li',done?'got':''),t=make('div')
    t.append(make('b','',o.name),make('p','',done?'Found':o.hint))
    if(!done)t.append(make('small','',shut?'Over the river. The bridges are sealed.':far(r,o)))
    li.append(t)
    if(!done&&!shut)li.append(button('lbPin',r.pin===o?'Unpin':'Pin',()=>{const off=r.pin===o;southCamp.stop(r);r.pin=off?null:o;if(off)show('finds');else close()}))
    l.append(li)
   }
   box.append(l)
  }
 }
 function show(name){
  const r=run;page=name==='finds'&&!r.stops?'now':name
  const found=r.stops?.filter(o=>has(o.id)).length
  for(const b of root.querySelectorAll('.lbTabs button')){
   const id=b.dataset.page;b.setAttribute('aria-selected',String(id===page));b.hidden=id==='finds'&&!r.stops
   if(id==='finds'&&r.stops)b.textContent='Finds '+found+'/'+r.stops.length
  }
  const box=root.querySelector('.lbPage');box.replaceChildren();pages[page](r,box);box.scrollTop=0
 }
 function build(){
  root=make('div');root.id='logbook';root.hidden=true
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Logbook')
  const sheet=make('div','lbSheet'),head=make('div','lbHead'),x=button('lbClose','✕',close),tabs=make('div','lbTabs')
  x.setAttribute('aria-label','Close logbook');head.append(make('h2','','Logbook'),x);tabs.setAttribute('role','tablist')
  for(const [id,name] of [['now','Now'],['past','So far'],['finds','Finds']]){const b=button('',name,()=>show(id));b.dataset.page=id;b.setAttribute('role','tab');tabs.append(b)}
  sheet.append(head,tabs,make('div','lbPage'));root.append(sheet)
  root.addEventListener('keydown',e=>{
   e.stopPropagation();if(e.key==='Escape')close()
   if(e.key==='Tab'){
    const all=[...root.querySelectorAll('button')].filter(b=>b.offsetParent),k=all.indexOf(document.activeElement)
    if(e.shiftKey?k<=0:k===all.length-1){e.preventDefault();all[e.shiftKey?all.length-1:0].focus()}
   }
  })
  document.body.append(root)
 }
 const release=()=>{drag=null;combatTouch=null;travelTouch=null;keys.clear()}
 function open(name='now'){
  if(!can(run)||modal.open||window.LoadingScreen?.busy||StoryScenes.busy)return
  if(!root)build()
  if(!root.hidden)return
  if(run.travel.full)toggleMap()
  back=document.activeElement;release();run.travel.auto=false
  wasActive=active;active=false;book.used=true
  root.hidden=false;show(name);root.querySelector('.lbClose').focus({preventScroll:true})
 }
 function close(){
  if(!root||root.hidden)return
  root.hidden=true;release()
  if(wasActive&&run&&location.hash==='#game'&&!panel.innerHTML){active=true;last=performance.now();resizeViewport();deck();paint()}
  wasActive=false
  if(back?.isConnected)back.focus({preventScroll:true})
 }
 addEventListener('hashchange',()=>{wasActive=false;close()})

 // ---- The ways in: a pill at the top right and a button on the quest card. The Map has its own (bird-map.js). ----
 const pill=button('','Logbook',()=>open());pill.id='logPill';$('packField').before(pill)
 const card=button('','Logbook ›',()=>open());card.id='logOpen';$('taskActions').append(card)
 const deckWas=deck
 deck=function(){deckWas.apply(this,arguments);const on=can(run);pill.hidden=card.hidden=!on}
 const book={open,close,now,where,can,used:false,PAST,get shown(){return !!root&&!root.hidden},get page(){return page}}
 return book
})()
window.Logbook=Logbook
