// Every vow is a peach tree that grows on the days it is kept, a count of days kept for life, and a warm word after a missed day
// (Hayden, 2026-12-31). A missed day only makes a tree wait: nothing here shrinks, and nothing gives attack or health.
// The counting itself is in app.js: vowDays (one vow), daysKept, comebackDue. `db.trees` = the stage each vow was last cheered for.
window.VowTrees=(()=>{
 // PEACH TREE TUNING
 const STAGES=[1,7,21,66,150]        // days kept: seed, sprout, young tree, rooted, in blossom
 const PEACH_EVERY=100               // after the blossom: a peach every so many days, for ever
 const PEACH_GIFT=['ginseng',1,'+1 ginseng root in your Satchel']   // what a peach gives: satchel item, how many, the words
 const MARKS=[60,100,200,365]        // days kept that get a word; after the last one every 365
 const CARD=3600,WAIT=900            // ms: how long a card stays, and the pause between the tick and the tree
 const NAMES=['Seed','Sprout','Young tree','Rooted','In blossom'],TO=['be a seed','sprout','be a young tree','take root','blossom']
 const GROWN=[,'has sprouted','is a young tree','has taken root','is in blossom']
 const SAYS=[,'It’s up! Small, but it’s up.','Taller than my tail already.','Try to pull that out. I did.','The whole mountain can smell this one.']
 const PEACH_SAYS='A peach! Mine. Fine, half.'

 const $=id=>document.getElementById(id),plural=(n,w)=>n+' '+w+(n===1?'':'s')
 const last=STAGES.length
 const stageOf=n=>STAGES.filter(d=>n>=d).length+Math.max(0,Math.floor((n-STAGES.at(-1))/PEACH_EVERY))   // 0 = nothing yet, 6 = the first peach
 const peaches=s=>Math.max(0,s-last)
 const nextAt=s=>s<last?STAGES[s]:STAGES.at(-1)+PEACH_EVERY*(s-last+1)
 const live=()=>liveVows().filter(r=>r.id)
 const art=(s,big)=>'<i class="vtPic'+(peaches(s)?' vtFruit':'')+(big?' vtNow':'')+'" style="--n:'+(Math.min(s,last)-1)+'"></i>'
 const next=(s,n)=>{const d=nextAt(s)-n;return plural(d,'more day')+' to '+(s<last?TO[s]:peaches(s)?'the next peach':'its first peach')}

 // The small tree on a slat. habits-first-w25-addon.js puts it in the row and opens it on a tap.
 function mark(r){
  const n=vowDays(r),s=stageOf(n)
  return s?'<button type=button class=vowTree data-hf=tree aria-label="'+(peaches(s)?plural(peaches(s),'peach').replace('peachs','peaches'):NAMES[s-1])+', kept '+plural(n,'day')+'">'+art(s)+'</button>':''
 }
 const row=s=>'<div class=vtRow>'+STAGES.map((d,i)=>'<span'+(i<s?'':' class=vtLater')+'>'+art(i+1)+'<small>'+d+'</small></span>').join('')+'</div>'
 const shut=box=>{box.onclick=e=>{if(e.target.dataset?.g==='close')closeVowSheet()}}
 const close=(t,gold)=>'<button type=button data-g=close class="'+(gold?'gold':'vowLink')+'">'+t+'</button>'
 function open(r){
  const n=vowDays(r),s=stageOf(n);if(!s)return
  vowSheet('<h3>'+esc(r.title)+'</h3><div class=vtArt>'+art(s,true)+'</div><p class=graceText><b>'+(peaches(s)?'Peaches: '+peaches(s):NAMES[s-1])+'</b> · kept '+plural(n,'day')+'<br>'+next(s,n)+'</p>'+row(s)+
   '<p class=vowNote>Miss a day and it waits. It never shrinks. Change the vow and it keeps its tree.</p>'+close('Close',true),shut)
 }
 // A new stage: the old tree grows into the new one.
 function grew(r,s){
  const from=db.trees[r.id]||0,root=s===4,fruit=peaches(s),n=vowDays(r)
  if(fruit)db.satchel[PEACH_GIFT[0]]+=PEACH_GIFT[1]*(fruit-peaches(from))
  db.trees[r.id]=s;knows();persist()
  vowSheet('<h3>“'+esc(r.title)+'” '+(fruit?'grew a peach':GROWN[s-1])+'</h3><div class="vtArt vtGrow">'+(from?art(from).replace('vtPic','vtPic vtOld'):'')+art(s,true)+'</div>'+
   '<p class=graceText>Wukong: “'+(fruit?PEACH_SAYS:SAYS[s-1])+'”</p><p class=graceText><b>Kept '+plural(n,'day')+'.</b> '+(root?'Make it harder, or add a new vow?':fruit?PEACH_GIFT[2]:next(s,n))+'</p>'+
   (root?'<button type=button data-g=harder class=gold>Make it harder</button><button type=button data-g=new class=vtSecond>Add a new vow</button><p class=vowNote>A harder version keeps this tree.</p>'+close('Leave it as it is'):close('Good',true)),box=>{
   box.onclick=e=>{
    const a=e.target.dataset?.g;if(!a)return
    closeVowSheet()
    if(a==='harder')habitAdapter.editor(vowRecords().find(o=>o.id===r.id))
    if(a==='new')habitAdapter.editor()
   }
  })
 }
 const waiting=()=>live().map(r=>[r,stageOf(vowDays(r))]).find(([r,s])=>s>Math.max(1,db.trees[r.id]||0))
 // Saves from before the trees: the days already kept count, and they are told once.
 const knows=()=>{if(!db.tips.includes('trees'))db.tips=db.tips.concat('trees')}
 function start(){
  if(!db.trees)db.trees=Object.fromEntries(live().map(r=>[r.id,stageOf(vowDays(r))]))
  if(db.keptTold===undefined)db.keptTold=markOf(daysKept())
 }
 // The visit's one message (easy-start.js asks). True when something opened.
 function hello(){
  start()
  const w=waiting();if(w){grew(...w);return true}
  if(db.tips.includes('trees'))return false
  const best=live().map(r=>[r,stageOf(vowDays(r))]).sort((a,b)=>b[1]-a[1])[0]
  if(!best||best[1]<2)return false
  knows();persist()
  vowSheet('<h3>Your vows are peach trees</h3><div class=vtArt>'+art(best[1],true)+'</div><p class=graceText>Keep a vow and its tree grows that day. The days you already kept count: <b>“'+esc(best[0].title)+'”, '+plural(vowDays(best[0]),'day')+'</b>.</p>'+row(best[1])+
   '<p class=vowNote>Miss a day and it waits. It never shrinks. Tap the tree on a vow to see it.</p>'+close('Good',true),shut)
  return true
 }

 // Cards and trees come one after the other, and only while Home is free.
 const queue=[];let timer=0
 const free=()=>!document.hidden&&!$('today').hidden&&!document.body.classList.contains('playing')&&!document.querySelector('dialog[open],#wukongGuide,#wukongSplash,#vowSheet,#vtCard')
 function pump(){
  timer=0
  if(queue.length&&free())queue.shift()()
  if(queue.length)timer=setTimeout(pump,500)
 }
 const later=(f,ms=0)=>{queue.push(f);timer||=setTimeout(pump,ms)}
 function card(title,sub){
  const c=document.createElement('div');c.id='vtCard';c.setAttribute('role','status')
  c.innerHTML='<b>'+title+'</b><span>'+sub+'</span>';c.onclick=()=>c.remove()
  document.body.append(c);setTimeout(()=>c.remove(),CARD)
 }
 const markOf=n=>n>=MARKS.at(-1)?n-n%365:MARKS.filter(m=>n>=m).at(-1)||0
 const back=()=>later(()=>card('There you are. Ready when you are.','Comeback bonus +'+COMEBACK_XP+' XP'),200)
 function kept(name){   // a vow was just ticked
  start()
  const m=markOf(daysKept())
  if(m>db.keptTold){db.keptTold=m;persist();later(()=>card(m+' days kept.','This number never goes back'),200)}
  const r=live().find(o=>o.title===name);if(!r)return
  const s=stageOf(vowDays(r))
  if(s===1&&!db.trees[r.id]){db.trees[r.id]=1;persist();$('payout').textContent='Seed planted  ·  '+$('payout').textContent.replace(/^Habit complete\s*·\s*/,'')}
  else if(s>Math.max(1,db.trees[r.id]||0))later(()=>{const w=waiting();if(w)grew(...w)},WAIT)
 }

 // Days kept, small under the date.
 let line=null
 function paint(){
  const date=$('v2TodayDate');if(!date)return
  if(!line){const box=document.createElement('div');box.id='vtDate';date.before(box);line=document.createElement('small');line.id='vtDays';box.append(date,line)}
  const n=daysKept(),t=n?plural(n,'day')+' kept':'';line.hidden=!n;if(line.textContent!==t)line.textContent=t
 }
 const style=document.createElement('style')
 style.textContent=`
#vtDate{text-align:center}#vtDate strong{display:block}
#today #vtDays{display:block;margin-top:2px;color:inherit;letter-spacing:0;text-transform:none;font:600 12px/1.1 'Loadout Sans',system-ui,sans-serif;opacity:.9}#today #vtDays[hidden]{display:none}
.vtPic{display:block;width:100%;height:100%;position:relative;background:url(art/vow-trees.webp) calc(var(--n)*20%) 100%/600% 100% no-repeat}
.vtFruit::after{content:"";position:absolute;right:2%;bottom:0;width:46%;height:46%;background:url(art/vow-trees.webp) 100% 100%/600% 100% no-repeat}
#today #habits .vowMat .vowTree{position:relative;z-index:2;flex:none;width:36px;height:36px;min-width:0;min-height:0;margin:-6px 4px -6px 0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}
#today #habits .vowMat .vowTree::before{content:"";position:absolute;inset:-6px -5px;width:auto;height:auto;background:none}
#today #habits.editing .vowTree{display:none}
#today #habits .vowMat .kept .vowTree{opacity:1}
.vtArt{position:relative;width:176px;height:176px;margin:10px auto 12px;padding:10px;box-sizing:border-box;background:#f3e6c8;border-radius:16px}
.vtArt .vtPic{position:absolute;inset:10px;width:auto;height:auto}
.vtGrow .vtNow{transform-origin:50% 100%;animation:vtUp 1s .35s cubic-bezier(.3,1.4,.5,1) both}.vtGrow .vtOld{animation:vtGone .5s .35s both}
@keyframes vtUp{from{transform:scale(.35);opacity:0}40%{opacity:1}}@keyframes vtGone{to{opacity:0}}
.vtRow{display:flex;justify-content:center;gap:6px;margin:10px 0 2px}.vtRow span{width:44px;padding:3px;border-radius:9px;background:#f3e6c8;text-align:center}
.vtRow .vtPic{height:38px}.vtRow small{display:block;font:600 12px/1.3 'Loadout Sans',system-ui,sans-serif;color:#2b1d14}.vtRow .vtLater .vtPic{opacity:.25}
#vowSheet .vtSecond{display:block;width:100%;min-height:46px;margin-top:8px;font-size:16px}
#vtCard{position:fixed;z-index:1500;left:50%;top:calc(env(safe-area-inset-top,0px) + 96px);transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100vw - 28px);padding:11px 16px;text-align:center;background:#f3e6c8;color:#2b1d14;border:1.5px solid #8a6a3c;border-radius:14px;box-shadow:0 4px 14px #0005;animation:vtCard .25s both}
#vtCard b{display:block;color:#2b1d14;font:400 19px/1.2 'Wukong Wei',Georgia,serif}#vtCard span{display:block;margin-top:3px;font:600 15px/1.3 'Loadout Sans',system-ui,sans-serif;color:#b3261e}
@keyframes vtCard{from{opacity:0;translate:0 -8px}}
@media(prefers-reduced-motion:reduce){.vtGrow .vtNow,#vtCard{animation:none}.vtGrow .vtOld{display:none}}`
 document.head.append(style)
 const oldDraw=draw;draw=function(){const v=oldDraw.apply(this,arguments);paint();return v}
 start()
 return {mark,open,hello,kept,back,stageOf}
})()
draw()
