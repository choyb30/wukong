// When Wukong learns each ability, and how habits make it stronger (Hayden, 2026-12-26).
// The story teaches an ability. Habits never unlock one, they only raise its rank.
// Ids are the ones of the two skill slots: 5 to 10 arts, 11 to 13 animal forms, 14 Stone form, 15 to 17 Qi attacks.
const Abilities=(()=>{
 // ABILITY TUNING
 const RANK_HABITS=[0,20,45]           // habits kept, in all, for rank 1, 2 and 3 (45 is about the end of map 1)
 // Where each one is learned, in story order. camp: Havoc's foothill camps beaten. quest: mountain quests done.
 // palace: Dragon Palace step reached (6 = the sea serpent is beaten). maps: whole maps finished.
 const LEARN=[
  {k:15,start:true},                                             // Sunder Slam, from the first step
  {k:16,camp:2,quest:2,how:'Break Havoc’s second camp'},         // Jade Pillar
  {k:17,quest:2,how:'Build the raft'},                           // Stone Decoy
  {k:14,quest:4,how:'Win back the cave behind the waterfall'},   // Stone form
  {k:11,quest:6,how:'Beat the top pupil'},                       // Hawk
  {k:5,quest:7,how:'Solve the master’s riddle'},                 // Cloud Strike
  {k:6,quest:8,how:'Finish the master’s lessons'},               // Hair Clones
  {k:10,palace:6,how:'Win the iron pillar in the Dragon Palace'},// Ruyi Jingu Bang
  {k:13,maps:2},{k:7,maps:3},{k:8,maps:3},{k:9,maps:4},{k:12,maps:5}   // Carp, Immobilization, Fiery Eyes, Tiger, Serpent: later maps
 ]
 // What an ability does at rank 1, 2 and 3, and the words for it.
 const POWER={
  5:[[4,5,6],v=>v+' s of fast attacks'],
  6:[[2,3,5],v=>v+' copies'],
  7:[[3,3.5,4],v=>v+' s frozen'],
  8:[[7,8.5,10],v=>v+' s'],
  9:[[8,10,12],v=>v+' s'],
  10:[[2,2.3,2.6],v=>v+'× damage'],
  11:[[10,12,14],v=>v+' s'],12:[[10,12,14],v=>v+' s'],13:[[10,12,14],v=>v+' s'],
  14:[[3,3.5,4],v=>v+' s'],
  15:[[2.15,2.45,2.8],v=>v+'× damage'],
  16:[[4.2,5,6],v=>v+' s'],
  17:[[3,3.75,4.5],v=>v+' s']
 }
 const CLONE_HIT=[.8,.67,.56]          // damage of each hair copy, as a share of his attack: more copies hit a little softer each
 const CLONE_SPOTS=[[-42,0],[42,0],[0,-44],[-74,-26],[74,-26]]   // where the copies stand around him
 // =========================
 // Before this, form and habit count unlocked abilities: [form, habits]. Only used to let older saves keep what they had.
 const BEFORE={5:[1,1],6:[2,3],7:[2,5],8:[3,8],9:[4,12],10:[4,15],11:[2,5],12:[3,8],13:[4,12]}
 const at=k=>LEARN.find(o=>o.k===k),just=new Set()
 // Practice, quest replays and test links have everything.
 const free=()=>freeMode||!!mountainReplay
 const quests=()=>db.wins>0?10:Math.max(0,...[db.checkpoint,db.alternateStory].map(c=>c&&!c.fighter&&Number.isInteger(c.wave)?c.wave:0))
 const camps=()=>db.fighter?.cleared?.filter(Boolean).length||0
 function reached(o){
  return !!o.start||quests()>=(o.quest??99)||camps()>=(o.camp??99)||(db.palace?.step||0)>=(o.palace??99)||db.wins>=(o.maps??99)
 }
 const knows=k=>k<5||free()||!!at(k)?.start||!!db.learned?.includes(k)
 const rank=()=>RANK_HABITS.filter(n=>stats.n>=n).length-1
 const value=k=>POWER[k][0][rank()]
 // A save from before this rule keeps every ability it had. Runs once, when his form is known (draw in app.js).
 function keepOld(form,habits){
  if(Array.isArray(db.learned))return
  db.learned=[14,15,16,17,...Object.keys(BEFORE).map(Number).filter(k=>form>=BEFORE[k][0]&&habits>=BEFORE[k][1])]
  db.tips=[...new Set([...db.tips,...db.learned.map(k=>'art'+k)])]
  persist()
 }
 // Called whenever the buttons are refreshed: learns what the story has reached, and puts it into an empty slot.
 function sync(){
  if(free()||!Array.isArray(db.learned))return
  const news=LEARN.filter(o=>!o.start&&!db.learned.includes(o.k)&&reached(o)).map(o=>o.k)
  if(!news.length)return
  db.learned.push(...news)
  for(const k of news){just.add(k);if(k!==14)gameHUD.lend(k)}
  persist()
 }
 const name=k=>k===14?'Stone form':k>14?gameHUD.qiSkills[k-15].name:k<11?arts[k-5][2]:forms72[k-11][0]+' form'
 const about=k=>k===14?'Turn to stone. Nothing can hurt you.':k>14?gameHUD.qiAbout[gameHUD.qiSkills[k-15].key]:k<11?arts[k-5][3]:'Take animal form, with three moves of its own.'
 const now=k=>POWER[k][1](value(k)),nextRank=()=>RANK_HABITS[rank()+1]||0
 // What it does now, and what more habits will do.
 function grows(k){
  const [v,say]=POWER[k],n=rank()
  return 'Now '+now(k)+(n<2?'. '+RANK_HABITS[n+1]+' habits: '+say(v[n+1]):', the most')+'.'
 }
 // The lines on a quest card. Nothing for an ability he already had.
 function card(k){
  if(!free()&&!just.has(k))return ''
  return '<div class="newArt">'+gameHUD.ink(k===14?0:gameHUD.slotInk(k))+'<p><small>NEW ABILITY</small><b>'+name(k)+'</b><span>'+about(k)+'</span></p></div>'
 }
 // The next one the story will teach, for the ability picker.
 function next(){const o=LEARN.find(o=>o.how&&!knows(o.k));return o?{name:name(o.k),how:o.how}:null}
 const why=k=>knows(k)?'':at(k)?.how||'a later map'
 return {LEARN,RANK_HABITS,CLONE_SPOTS,knows,why,rank,value,keepOld,sync,name,about,now,nextRank,grows,card,next,
  get cloneHit(){return CLONE_HIT[rank()]},get list(){return LEARN.map(o=>o.k)}}
})()
window.Abilities=Abilities
