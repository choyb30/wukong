// The story of the Spirit Road (Hayden's own, "Arc 1", 2026-12-31), told like a storybook: a shape stands in the mist ahead with the steps
// left, and reaching it opens a page: one painting and a few short sentences. This file has the words, the page and the talk; where they
// come in is `goStory` in home-ui-v2.js, the shape on the map is `shape` in spirit-road.js. How far he is: `road.tale` in the road's save
// (number of BEATS done). Old saves start at page 1 and may read on at once.
// Paintings: Google Flow, art/spirit-story/, packed by tools/spirit-story/pack.py. Hayden's outline has the last word on every line.
// The hooded pilgrim is never named and his face never shown. Test: tools/spirit-story-test.js
window.SpiritStory=(()=>{
 // ===== SPIRIT STORY TUNING =====
 const TURN=.45            // seconds a page takes to fade in
 const TAP_GAP=450         // ms a new page or line ignores taps, so a double tap skips nothing
 // One row for everything that happens, in this order. at = steps. page = the painting and its words; fight = the spirit he meets (his
 // numbers are in spirit-duel.js); talk = the scene before the page. shape = who stands in the mist until then, go = the red button.
 const BEATS=[
  {at:0,page:1,go:'Open the first page'},
  {at:500,page:2,shape:'pilgrim',go:'Open the page'},
  {at:1500,talk:'fire',shape:'ferryman',go:'Sit by the fire'},
  {at:2500,page:3,shape:'ferryman',go:'Open the page'},
  {at:3500,talk:'oar',shape:'ferryman',go:'Offer to row'},
  {at:4500,page:4,shape:'ferryman',go:'Open the page'},
  {at:4500,talk:'act',shape:'ferryman',go:'Turn around',follows:true},      // follows: comes straight after the page before it
  {at:5000,fight:'ferryman',shape:'ferryman',go:'Face the Ferryman'},
  {at:5000,talk:'ferryman',page:5,shape:'ferryman',go:'Go to the Ferryman'}]
 const PAGES={
  1:['He remembered the camp, and the fight. Then nothing.','He woke on a cold road under a sky with no sun, and moss had grown on his sleeve.'],
  2:['There was only one road, so he took it.','Twice he turned around. Twice there was nobody there.'],
  3:['He knew every soul on the bank by name, and had a joke for each.','“Next trip, little fish,” he told a small girl, and she laughed.','When I am old, Wukong thought, I want to be like him.'],
  4:['Wukong got up early, to ready the boat for him.','The rope would not come loose. Moss had grown over the knot.','The boat had never left the bank.'],
  5:['Where the boat had been, there was a bridge.','The last soul crossed, and the old man went with the mist.','“May they find their way, even without me.”']}
 // The talks. [who, line, face, sound]: '' is told, him, hero and girl speak, 'hush' = no words at all for so many ms. His faces are in
 // FACE, Wukong's are sad (left out) or 'glad'. The last word is what is heard (CUES in story-sounds.js). `fire` was written with Hayden line
 // by line; everything he says there is true, he only leaves out the ropes. `ferryman` is Hayden's scene word for word, without `added`.
 const FACE={cold:0,weep:1,peace:2,kind:2,wry:2},{cold,weep,peace,kind,wry}=FACE
 const TALKS={
 fire:{name:'The Ferryman',title:'By the fire',art:'art/spirit-story/ferryman.webp',scene:'art/spirit-story/fire.webp',lines:[
  ['him','“Sit, little one. The fire is small, but it is honest.”',kind],
  ['hero','“Old man, what is this place?”'],
  ['him','“I have asked the river for a thousand years. It never answers.”',kind],
  ['him','“It seems we are in some kind of afterlife. A void. No stars, no sun.”',kind],
  ['hero','“Afterlife? I was in a fight. I didn’t die.”'],
  ['','The fire cracks.',,'pop'],
  ['hero','“…Did I?”'],
  ['','The old man scoffs.',wry,'scoff'],
  ['him','“I asked that too. At first I counted the days. Then I counted the souls.”',wry],
  ['hero','“So you’re lost too?”'],
  ['him','“Lost is not so bad, with company.”',kind],
  ['','Wukong laughs.','glad','warm'],
  ['hero','“Well, if it’s the afterlife… what happened with you?”','glad'],
  ['','The old man looks at the fire for a long time.',,'pop'],
  ['him','“I had a boat, and a village on the river. Forty years I rowed them. Day or night, they called my name and I came.”',kind],
  ['hero','“That’s nice of you. Did you ever get paid for helping people cross?”','glad'],
  ['him','“A coin, if they had one. Most did not.”',kind],
  ['him','“There was a small girl. She paid me with half her rice cake.”',kind,'warm'],
  ['hero','“Only half?”','glad'],
  ['him','“The bigger half. Every time.”',kind],
  ['','He smiles at that.',kind],
  ['hero','“I’d row all day for rice cake.”','glad'],
  ['him','“So did I, little one.”',kind],
  ['him','“Then they built a bridge. A fine bridge. After that, it was quiet on my side of the river.”',wry,'low'],
  ['him','“One night a storm came. They all ran for the bridge, and the ropes gave way.”',weep,'low'],
  ['him','“She was on it too.”',weep,'low'],
  ['him','“They called my name from the water. All of them. I rowed until my hands bled.”',weep,'low'],
  ['hush','',4200,'hush'],
  ['him','“When I woke up here, they were waiting on the bank. So now I carry them. It is the least I can do.”',weep,'low'],
  ['','The fire burns low.',,'low'],
  ['hero','“I would have come to see you, old man.”',,'low'],
  ['','The Ferryman smiles. He does not answer.',kind,'low']]},
 oar:{name:'The Ferryman',title:'The oar',art:'art/spirit-story/ferryman.webp',scene:3,lines:[
  ['','The old man is polishing his oar. He hums while he works.',kind,'oar'],
  ['hero','“Let me row tonight. You look tired.”','glad'],
  ['him','“These arms know the way. Yours would drown us both.”',kind],
  ['','They both laugh.','glad','warm'],
  ['hero','“So when do they cross?”'],
  ['him','“Next trip, little one. The water is too high tonight.”',kind],
  ['','The river lies as flat as glass.',,'still'],
  ['hero','“Then wake me for it. I want to help.”','glad'],
  ['him','“You have a good heart.”',kind],
  ['','He holds the oar a little too tightly.',,'grip']]},
 act:{name:'The Ferryman',title:'The knot',art:'art/spirit-story/ferryman.webp',scene:4,lines:[
  ['','The small girl stands behind him.',,'girl'],
  ['girl','“He says ‘next trip’ every night.”'],
  ['hero','“How many nights?”'],
  ['girl','“I can only count to a thousand.”'],
  ['','Somebody steps out of the mist.',,'steps'],
  ['him','“You should be asleep, little one.”',kind],
  ['hero','“You never carried anyone.”'],
  ['him','“They need me.”',kind],
  ['hero','“They need to cross.”'],
  ['','The kind face goes out like a lamp.',cold,'snuff'],
  ['him','“None shall cross without me.”',cold,'black'],
  ['','He takes up his oar. At the crossing, the water begins to rise.',cold,'rise']]},
 ferryman:{title:'The crossing',peace:5,name:'The Ferryman',art:'art/spirit-story/ferryman.webp',scene:3,lines:[
  ['','After the battle, the Ferryman falls to his knees beside his shattered boat.',,'knees'],
  ['him','“Without me, how will they reach the other side?”',cold],
  ['hero','“You have carried them for a thousand years. Tell me, how many have reached the other shore?”'],
  ['','The Ferryman falls silent. The mist begins to clear. Beneath the water lie the remains of the bridge he destroyed.',,'clears'],
  ['hero','“Did you wish to save them… or did you wish to be needed?”'],
  ['','The Ferryman looks towards the waiting souls. Among them, he recognises the villagers who drowned that night.',,'souls'],
  ['him','“I knew the bridge would fall.”',1],
  ['him','“I loosened the ropes myself.”',1,'rope'],
  ['him','“I wanted them to call my name again.”',1,'name'],
  ['','He begins to weep.',1,'weeps'],
  ['him','“Forgive me. I have kept you waiting long enough.”',1],
  ['','He dismantles his boat, using its timber to rebuild the crossing.',2,'builds'],
  ['','One by one, the spirits walk across. The Ferryman remains behind until the last soul has departed.',2,'cross'],
  // Added for Hayden (asked for 2026-12-31, go given): he hears his name
  ['','The last one is the small girl. In the middle of the bridge she turns and runs back.',2,'girl'],
  ['','She puts half a rice cake in his hand.',2],
  ['girl','“The bigger half, Old Shen.”','glad','cake'],
  ['','The old man holds it in both hands.',1,'weeps'],
  ['vow','His Black Vow cracks.',2,'vow']]}}
 // The Black Vows he has undone, in the travel journal: after = the beat it is won with.
 const VOWS=[{after:8,who:'The Ferryman',old:'None shall cross without me.',now:'May they find their way, even without me.'}]
 // ===============================
 const css=document.createElement('style')
 css.textContent=`
html body dialog#storyPage#storyPage{position:fixed;inset:0;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-image:none!important;border-radius:0!important;background:#141a21!important;overflow:hidden;color:#262b31;font:400 clamp(20px,5.6vw,25px)/1.4 'Wukong Wei',Georgia,serif;text-align:left;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#storyPage::backdrop{background:#141a21}
#storyPage *{box-sizing:border-box}
#storyPage .leaf{position:absolute;inset:0;margin:auto;width:100%;max-width:520px;background:#d9d7cd;animation:storyTurn ${TURN}s ease-out}
#storyPage .leaf img{display:block;width:100%;height:64%;object-fit:cover;object-position:50% 62%;-webkit-mask-image:linear-gradient(#000 82%,transparent);mask-image:linear-gradient(#000 82%,transparent)}
#storyPage .words{padding:2px 32px 0;max-height:30%}
#storyPage p{margin:0;font:inherit!important;color:inherit!important;text-align:left!important}
#storyPage .words p{margin:0 0 .5em}
#storyPage .foot{position:absolute;left:32px;right:32px;bottom:calc(18px + env(safe-area-inset-bottom,0px));display:flex;justify-content:space-between;font-size:16px;color:#565c64}
#storyPage [data-skip]{cursor:pointer;padding:12px;margin:-12px}
#storyPage [data-skip]:focus-visible{outline:2px solid #565c64}
#storyPage .talk{position:absolute;inset:0;margin:auto;width:100%;max-width:520px;overflow:hidden;background:#141a21}
#storyPage .talk>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 50%;opacity:.5;transition:opacity 1s}
#storyPage .talk:after{content:'';position:absolute;inset:0;background:linear-gradient(#141a2130,transparent 40%,#141a21d0 78%)}
#storyPage .bust{position:absolute;z-index:1;bottom:calc(238px + env(safe-area-inset-bottom,0px));height:min(46vh,74vw,390px);background-repeat:no-repeat;opacity:0;transition:opacity .35s,transform .35s;-webkit-mask-image:linear-gradient(#000 80%,transparent);mask-image:linear-gradient(#000 80%,transparent)}
#storyPage .bust.him{right:-6px;aspect-ratio:300/447;background-size:300% 100%;transform:translateX(16px)}
#storyPage .bust.hero{left:-2px;height:min(36vh,60vw,310px);transform:translateX(-16px);filter:grayscale(.72) brightness(.9) sepia(.06)}
#storyPage .bust.girl{right:14px;height:min(30vh,50vw,260px);aspect-ratio:2/3;background-size:contain;background-position:50% 100%;transform:translateX(16px)}
#storyPage .hushed>img{opacity:1}
#storyPage .hushed:after{opacity:0}
#storyPage .talk:after{transition:opacity 1s}
#storyPage .hushed .say{opacity:0;pointer-events:none}
#storyPage .say{transition:opacity .8s}
#storyPage .hero canvas{height:100%;width:auto;display:block}
#storyPage .hero[data-face=glad] [data-face=sad],#storyPage .hero:not([data-face=glad]) [data-face=glad]{display:none}
#storyPage .bust.on{opacity:1;transform:none}
#storyPage .say{position:absolute;z-index:2;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom,0px));min-height:222px;padding:18px 22px 46px;border-radius:14px;background:#d9d7cdf5;box-shadow:0 6px 24px #0008}
#storyPage .say b{display:block;font:400 21px/1.1 'Wukong Wei',serif;color:#5b2c22;margin:0 0 7px}
#storyPage .say p{animation:storyTurn .3s}
#storyPage .say.told p{color:#545b65!important}
#storyPage .say .foot{left:22px;right:22px;bottom:12px;font-size:15px}
.blackVow{position:relative;display:block;margin:10px 0 0;padding:10px 16px;border-radius:7px;background:linear-gradient(#2d2b2c,#1b1a1c);color:#cfc8ba;text-align:center;font:400 18px/1.25 'Wukong Wei',serif;box-shadow:inset 0 0 0 1px #0a0a0b,inset 0 1px 0 #57504c}
.blackVow s{display:block;opacity:.6;color:#cfc8ba!important;font:inherit!important;text-decoration-color:#a8322a;text-decoration-thickness:2px}
.blackVow em{display:block;font:inherit!important;color:#f4ecd8!important;margin-top:5px}
#storyPage .blackVow s{animation:storyCrack 1.6s both}
#storyPage .blackVow em{animation:storyTurn 1.8s 1.5s both}
#v2StoryBook{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0 14px}
#pilgrim #v2StoryBook button{all:unset;display:block;cursor:pointer;aspect-ratio:4/5;border-radius:7px;background:center 65%/cover no-repeat;box-shadow:0 1px 4px #0006;position:relative}
#pilgrim #v2StoryBook button:focus-visible{outline:2px solid #fff6de}
#pilgrim #v2StoryBook button span{position:absolute;right:4px;bottom:4px;min-width:20px;text-align:center;border-radius:10px;padding:1px 5px;background:#d9d7cde8;color:#262b31;font:400 13px/1.35 'Wukong Wei',serif}
#pilgrim #v2StoryBook button.talked span{left:4px}
@keyframes storyTurn{from{opacity:0}}
@keyframes storyCrack{0%{opacity:1;text-decoration-color:transparent}35%{transform:translateX(-3px)}42%{transform:translateX(3px)}50%{transform:none}100%{opacity:.6}}
@media(max-height:620px){#storyPage .leaf img{height:55%}html body dialog#storyPage#storyPage{font-size:17px}}
@media(prefers-reduced-motion:reduce){#storyPage *{animation:none!important;transition:none!important}}
`
 document.head.append(css)
 const picture=n=>'art/spirit-story/page-'+n+'.webp'
 // The full screen both use. step(i) shows part i and says false when there are no more.
 function screen(label,step,done){
  document.getElementById('storyPage')?.remove()
  const d=document.createElement('dialog');d.id='storyPage';d.setAttribute('aria-label',label);d.tabIndex=-1
  let i=0,since=performance.now(),finished=false,hush=false
  const next=()=>{if(hush||performance.now()-since<TAP_GAP)return;since=performance.now();const wait=step(d,++i);if(wait===false)d.close();else if(wait>0){hush=true;setTimeout(()=>{hush=false;since=-1e9;if(!finished)next()},wait)}}
  d.onclick=e=>{if(hush)return;if(!e.target.closest('[data-skip]'))next();else d.close()}
  d.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')){e.preventDefault();if(hush)return;if(e.target.closest?.('[data-skip]'))d.close();else next()}}
  d.onclose=()=>{if(finished)return;finished=true;d.remove();window.StorySounds?.close();done?.()}
  step(d,0);document.body.append(d);d.showModal();d.focus({preventScroll:true})
  return d
 }
 // Opens these pages one after the other. seen(n) is called as each one is shown.
 function pages(list,{seen,done}={}){
  for(const n of list.slice(0,2))new Image().src=picture(n)
  return screen('Story',(d,i)=>{
   const n=list[i];if(!n)return false
   d.innerHTML='<div class="leaf"><img alt=""><div class="words" aria-live="polite">'+PAGES[n].map(t=>'<p>'+t+'</p>').join('')+'</div><div class="foot"><span>Page '+n+'</span><span>'+(list[i+1]?'Tap for the next page':'Tap to close')+'</span></div></div>'
   d.querySelector('img').src=picture(n);if(list[i+1])new Image().src=picture(list[i+1]);window.StorySounds?.page(n);seen?.(n)
  },done)
 }
 const where=t=>typeof t.scene==='number'?picture(t.scene):t.scene
 // A talk: by the fire, after a fight. Skip closes it; what follows happens either way.
 function talk(id,done){
  const t=TALKS[id];new Image().src=t.art
  return screen(t.name,(d,i)=>{
   const l=t.lines[i];if(!l)return false
   if(!i){
    d.innerHTML='<div class="talk"><img alt="" src="'+where(t)+'"><div class="bust hero"></div><div class="bust girl" style="background-image:url(art/spirit-story/girl.webp)"></div><div class="bust him" style="background-image:url('+t.art+')"></div><div class="say" aria-live="polite"><b></b><p></p><div class="foot"><span role="button" tabindex="0" data-skip>Skip</span><span>Tap to go on</span></div></div></div>'
    hero(d.querySelector('.hero'))
    if(t.lines.some(l=>l[0]==='girl'))for(const g of ['girl','girl-glad'])new Image().src='art/spirit-story/'+g+'.webp'
   }
   window.StorySounds?.line(id,l[3]);const [who,text,face]=l,box=d.querySelector('.say'),him=d.querySelector('.him'),p=document.createElement('p')
   d.querySelector('.talk').classList.toggle('hushed',who==='hush');if(who==='hush'){for(const e of d.querySelectorAll('.bust'))e.classList.remove('on');return face}
   const his=typeof face==='number',wuk=d.querySelector('.hero')
   if(his)him.style.backgroundPosition=face*50+'% 0'
   if(his&&face===peace&&t.peace)d.querySelector('.talk>img').src=picture(t.peace)
   wuk.dataset.face=face==='glad'?face:''
   him.classList.toggle('on',who==='him'||who!=='hero'&&who!=='girl'&&his);wuk.classList.toggle('on',who==='hero'||face==='glad'&&who!=='girl');if(who==='girl')d.querySelector('.girl').style.backgroundImage='url(art/spirit-story/girl'+(face==='glad'?'-glad':'')+'.webp)';d.querySelector('.girl').classList.toggle('on',who==='girl')
   const name=box.querySelector('b');name.textContent=who==='him'?t.name:who==='hero'?'Spirit Wukong':who==='girl'?'Small girl':'';name.hidden=!name.textContent
   box.classList.toggle('told',who===''||who==='vow');p.textContent=text;box.querySelector('p').replaceWith(p)
   if(who==='vow'){const v=VOWS.find(v=>v.who===t.name);p.after(slat(v))}
  },done)
 }
 function slat(v){const e=document.createElement('span');e.className='blackVow';e.innerHTML='<s></s><em></em>';e.firstChild.textContent=v.old;e.lastChild.textContent=v.now;return e}
 // His own portrait in the form he has now: file, and the part of it from the hair to the belt.
 function hero(el){
  const form=Math.max(0,Math.min(4,typeof stage==='number'?stage:0))
  const [src,x,y,w,h]=form===0?['art/spirit-story/wukong.webp',0,0,350,420]:form===4||typeof WukongForms==='undefined'?['art/head-monkeyking.webp',0,0,240,240]:[WukongForms.talk(form),form===1?262:210,0,420,370]
  const draw=(src,x,y,w,h,face)=>{const c=document.createElement('canvas'),im=new Image();c.width=w;c.height=h;c.dataset.face=face;im.onload=()=>c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);im.src=src;el.append(c)}
  if(form===0){draw(src,x,y,w,h,'sad');draw('art/spirit-story/wukong-glad.webp',0,0,380,420,'glad')}else draw(src,x,y,w,h,'any')     // only the smallest form has two faces
 }
 const read=tale=>BEATS.slice(0,tale).filter(b=>b.page).map(b=>b.page)   // pages he may read again
 const talks=tale=>BEATS.slice(0,tale).filter(b=>b.talk).map(b=>({id:b.talk,title:TALKS[b.talk].title,art:where(TALKS[b.talk])}))   // talks he may hear again
 const beaten=who=>BEATS.findIndex(b=>b.fight===who)+1          // BEATS done once this spirit is beaten
 const vows=tale=>VOWS.filter(v=>tale>=v.after)
 return {BEATS,PAGES,TALKS,VOWS,pages,talk,read,talks,beaten,vows,slat,picture}
})()
