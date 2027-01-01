// The story of the Spirit Road (Hayden's own, "Arc 1", 2026-12-31), told like a storybook: a shape stands in the mist ahead with the steps
// left, and reaching it opens a page: one painting and a few short sentences. This file has the words, the page and the talk; where they
// come in is `goStory` in home-ui-v2.js, the shape on the map is `shape` in spirit-road.js. How far he is: `road.tale` in the road's save
// (number of BEATS done). Old saves start at page 1 and may read on at once.
// Paintings: Google Flow, art/spirit-story/, packed by tools/spirit-story/pack.py. Hayden's outline has the last word on every line.
// Alive (2026-12-31, "how do we make the story more alive"): the paintings move (spirit-alive.js), the faces blink and breathe, lines come at
// speaking pace, and a few things he does himself: wood on the fire, half a rice cake, the mossy rope.
// The hooded pilgrim is never named and his face never shown. Test: tools/spirit-story-test.js
window.SpiritStory=(()=>{
 // ===== SPIRIT STORY TUNING =====
 const TURN=.45            // seconds a page takes to fade in
 const TAP_GAP=450         // ms a new page or line ignores taps, so a double tap skips nothing
 // How fast they speak: ms for one letter (told = nobody speaks), and how long they wait after a comma, a full stop and “…”. A line may be
 // slower: `pace` in its last part. The first tap shows the whole line, the next one goes on.
 const SPEECH={him:46,hero:38,girl:46,told:30,comma:170,stop:360,dots:620,page:34}
 const BLINK=[2300,5600,130]                       // ms between two blinks, from and to; how long the eyes stay shut
 const FACES=900,SNUFF=2400                        // ms one face takes to become the next; the kind face going out
 const TUGS=3,TUG=.05                              // how often he pulls at the rope; how far it gives (of the painting)
 // One row for everything that happens, in this order. at = steps. page = the painting and its words; fight = the spirit he meets (his
 // numbers are in spirit-duel.js); talk = the scene before the page. shape = who stands in the mist until then, go = the red button.
 // day = a new visit: opens on a later day than the part before it, so a friendship has time to grow. seal = the seal of the Pine Gate comes first.
 const BEATS=[
  {at:0,page:1,go:'Open the first page'},
  {at:500,page:2,shape:'pilgrim',go:'Open the page'},
  {at:1500,talk:'fire',shape:'ferryman',go:'Sit by the fire'},
  {at:2500,page:3,day:true,shape:'ferryman',go:'Open the page'},
  {at:3500,talk:'oar',day:true,shape:'ferryman',go:'Offer to row'},
  {at:5000,page:4,day:true,seal:true,shape:'ferryman',go:'Open the page'},
  {at:5000,talk:'act',shape:'ferryman',go:'Turn around',follows:true},      // follows: comes straight after the page before it
  {at:5000,fight:'ferryman',shape:'ferryman',go:'Face the Ferryman',follows:true},
  {at:5000,talk:'ferryman',page:5,shape:'ferryman',go:'Go to the Ferryman'}]
 const PAGES={
  1:['He remembered the camp, and the fight. Then nothing.','He woke on a cold road under a sky with no sun, and moss had grown on his sleeve.'],
  2:['There was only one road, so he took it.','Twice he turned around. Twice there was nobody there.'],
  3:['He knew every soul on the bank by name, and had a joke for each.','“Next trip, little fish,” he told a small girl, and she laughed.','When I am old, Wukong thought, I want to be like him.'],
  4:['Wukong got up early, to ready the boat for him.','The rope would not come loose. Moss had grown over the knot.','The boat had never left the bank.'],
  5:['Where the boat had been, there was a bridge.','The last soul crossed, and the old man went with the mist.','“May they find their way, even without me.”']}
 // The talks. [who, line, face, sound, more]: '' is told, him, hero and girl speak, 'hush' = no words at all for so many ms,
 // 'do' = he does something himself (DO below). more: pace = so much slower, shut = eyes closed, look = eyes closed at first, fire = how high it
 // burns from here on (1 = as painted), snuff = the kind face goes out, show = something small in the picture. His faces are in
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
  ['','The old man looks at the fire for a long time.',,'pop',{pace:1.6}],
  ['him','“I had a boat, and a village on the river. Forty years I rowed them. Day or night, they called my name and I came.”',kind],
  ['hero','“That’s nice of you. Did you ever get paid for helping people cross?”','glad'],
  ['him','“A coin, if they had one. Most did not.”',kind],
  ['him','“There was a small girl. She paid me with half her rice cake.”',kind,'warm'],
  ['hero','“Only half?”','glad'],
  ['him','“The bigger half. Every time.”',kind],
  ['','He smiles at that.',kind,,{shut:1}],
  ['do','He breaks his own rice cake in two and holds it out.','cake'],
  ['hero','“I’d row all day for rice cake.”','glad'],
  ['him','“So did I, little one.”',kind],
  ['him','“Then they built a bridge. A fine bridge. After that, it was quiet on my side of the river.”',wry,'low'],
  ['him','“One night a storm came. They all ran for the bridge, and the ropes gave way.”',weep,'low',{pace:1.25,look:1,fire:.75}],
  ['him','“She was on it too.”',weep,'low',{pace:2,shut:1}],
  ['him','“They called my name from the water. All of them. I rowed until my hands bled.”',weep,'low',{pace:1.3}],
  ['hush','',4200,'hush'],
  ['him','“When I woke up here, they were waiting on the bank. So now I carry them. It is the least I can do.”',weep,'low',{pace:1.2,look:1}],
  ['do','The fire burns low.','wood','low',{fire:.42}],
  ['hero','“I would have come to see you, old man.”',,'lit',{pace:1.2}],
  ['','The Ferryman smiles. He does not answer.',kind,'lit',{shut:1,pace:1.5}]]},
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
  ['','The kind face goes out like a lamp.',cold,'snuff',{snuff:1,pace:1.4}],
  ['him','“None shall cross without me.”',cold,'black',{pace:1.6}],
  ['','He takes up his oar. At the crossing, the water begins to rise.',cold,'rise']]},
 ferryman:{title:'The crossing',peace:5,name:'The Ferryman',art:'art/spirit-story/ferryman.webp',scene:3,lines:[
  ['','After the battle, the Ferryman falls to his knees beside his shattered boat.',,'knees'],
  ['him','“Without me, how will they reach the other side?”',cold],
  ['hero','“You have carried them for a thousand years. Tell me, how many have reached the other shore?”'],
  ['','The Ferryman falls silent. The mist begins to clear. Beneath the water lie the remains of the bridge he destroyed.',,'clears'],
  ['hero','“Did you wish to save them… or did you wish to be needed?”'],
  ['','The Ferryman looks towards the waiting souls. Among them, he recognises the villagers who drowned that night.',,'souls'],
  ['him','“I knew the bridge would fall.”',1,,{pace:1.5,look:1}],
  ['him','“I loosened the ropes myself.”',1,'rope',{pace:1.6}],
  ['him','“I wanted them to call my name again.”',1,'name',{pace:2.1}],
  ['','He begins to weep.',1,'weeps',{shut:1}],
  ['him','“Forgive me. I have kept you waiting long enough.”',1],
  ['','He dismantles his boat, using its timber to rebuild the crossing.',2,'builds'],
  ['','One by one, the spirits walk across. The Ferryman remains behind until the last soul has departed.',2,'cross'],
  // Added for Hayden (asked for 2026-12-31, go given): he hears his name
  ['','The last one is the small girl. In the middle of the bridge she turns and runs back.',2,'girl'],
  ['','She puts half a rice cake in his hand.',2,,{show:'cake-big'}],
  ['girl','“The bigger half, Old Shen.”','glad','cake',{pace:1.3}],
  ['','The old man holds it in both hands.',1,'weeps',{shut:1,pace:1.6}],
  ['vow','His Black Vow cracks.',2,'vow']]}}
 // What he does himself: hint = what stands at the foot of the page. On page 4 the rope comes after the first sentence.
 const DO={wood:'Put wood on the fire',cake:'Take a half',rope:'Pull the rope'}
 const NOT_THAT='“The other one, little one.”'       // he reaches for the smaller half
 // The Black Vows he has undone, in the travel journal: after = the beat it is won with.
 const VOWS=[{after:8,who:'The Ferryman',old:'None shall cross without me.',now:'May they find their way, even without me.'}]
 // ===============================
 const css=document.createElement('style')
 css.textContent=`
html body dialog#storyPage#storyPage{position:fixed;inset:0;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-image:none!important;border-radius:0!important;background:#141a21!important;overflow:hidden;color:#241e18;font:400 clamp(20px,5.4vw,24px)/1.42 'Wukong Wei',Georgia,serif;text-align:left;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#storyPage::backdrop{background:#141a21}
#storyPage *{box-sizing:border-box}
#storyPage .leaf{position:absolute;inset:0;margin:auto;width:100%;max-width:520px;background:url(art/spirit-road/parchment-paper.jpg) center/cover no-repeat,#e8dec8;animation:storyTurn ${TURN}s ease-out}
#storyPage .leaf{--h:62%}
#storyPage .leaf img,#storyPage .leaf .alive{display:block;position:absolute;left:0;top:0;width:100%;height:var(--h);object-fit:cover;object-position:50% 62%;-webkit-mask-image:linear-gradient(#000 72%,rgba(0,0,0,.62) 86%,transparent 100%);mask-image:linear-gradient(#000 72%,rgba(0,0,0,.62) 86%,transparent 100%)}
#storyPage .words{position:absolute;left:0;right:0;top:calc(var(--h) - 10px);padding:6px 30px 0;max-height:32%}
#storyPage .words p{transition:opacity .9s}
#storyPage .words p.later{opacity:0}
#storyPage p{margin:0;font:inherit!important;color:inherit!important;text-align:left!important}
#storyPage .words p{margin:0 0 .55em}
#storyPage .foot{position:absolute;left:30px;right:30px;bottom:calc(18px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:space-between;font:500 15px/1 'Loadout Sans',system-ui,sans-serif;color:#5b5044}
#storyPage .foot [data-go].chev{font:300 26px/1 system-ui,sans-serif;color:#3d3228;letter-spacing:0}
#storyPage [data-skip]{cursor:pointer;padding:12px;margin:-12px}
#storyPage [data-skip]:focus-visible{outline:2px solid #5b5044}
#storyPage .talk{--h:64%;position:absolute;inset:0;margin:auto;width:100%;max-width:520px;overflow:hidden;background:url(art/spirit-road/parchment-paper.jpg) center/cover no-repeat,#e8dec8}
#storyPage .talk>img,#storyPage .talk>.alive{position:absolute;left:0;top:0;width:100%;height:calc(var(--h) + 3%);object-fit:cover;object-position:55% 48%;opacity:1;transition:opacity 1s;z-index:0;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 72%,rgba(0,0,0,.55) 88%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 72%,rgba(0,0,0,.55) 88%,transparent 100%)}
#storyPage .talk:after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(to bottom,rgba(20,26,33,.16) 0%,transparent 18%);transition:opacity 1s}
#storyPage .bust{position:absolute;z-index:1;bottom:calc(100% - var(--h) - 2%);height:min(45vh,70vw,365px);opacity:0;transform-origin:50% 100%;transition:opacity .5s ease,transform .65s ease-out,filter .45s ease;-webkit-mask-image:linear-gradient(#000 66%,rgba(0,0,0,.52) 84%,transparent 100%);mask-image:linear-gradient(#000 66%,rgba(0,0,0,.52) 84%,transparent 100%)}
#storyPage .bust.him{right:-10px;aspect-ratio:300/447;transform:translateX(14px)}
#storyPage .bust.hero{left:-6px;height:min(36vh,57vw,298px);transform:translateX(-14px);filter:grayscale(.64) brightness(.92) sepia(.10)}
#storyPage .bust.girl{right:10px;height:min(32vh,51vw,265px);aspect-ratio:2/3;transform:translateX(14px)}
#storyPage .talk.girl-left .bust.girl{left:14px;right:auto;transform:translateX(-14px)}
#storyPage .talk.girl-left .bust.girl.on{transform:none}
#storyPage .talk>.alive{z-index:0}
#storyPage .hushed>img,#storyPage .hushed>.alive{height:100%;opacity:1}
#storyPage .hushed:after{opacity:0}
#storyPage .hushed .say{opacity:0;pointer-events:none}
#storyPage .say{transition:opacity .65s}
#storyPage .hero canvas,#storyPage .hero .lids{height:100%;width:auto;display:block}
#storyPage .hero [data-face]{display:block;height:100%;position:relative;transition:opacity .4s}
#storyPage .hero .lids{position:absolute;left:0;top:0;width:100%}
#storyPage .hero [data-face=glad]{position:absolute;left:0;bottom:0}
#storyPage .hero[data-face=glad] [data-face=sad],#storyPage .hero:not([data-face=glad]) [data-face=glad]{opacity:0}
#storyPage .bust.on{opacity:.94;transform:none}
#storyPage .bust.on:not(.speaks){filter:brightness(.93) saturate(.92)}
#storyPage .bust.hero.on:not(.speaks){filter:grayscale(.68) brightness(.88) sepia(.10)}
#storyPage .bust.on.speaks{opacity:1;transform:scale(1.035);z-index:1}
#storyPage .bust.hero.on.speaks{filter:grayscale(.56) brightness(.98) sepia(.08)}
#storyPage .in{height:100%;position:relative;transform-origin:50% 100%;animation:storyBreath 4.4s ease-in-out infinite}
#storyPage .hero .in{animation-duration:3.7s;animation-delay:-1.3s}
#storyPage .speaks .in{animation:storyBreath 4.4s ease-in-out infinite,storyNod 1.9s ease-in-out infinite}
#storyPage .him .face,#storyPage .him .lids,#storyPage .girl .face,#storyPage .girl .lids{position:absolute;inset:0;background-repeat:no-repeat}
#storyPage .him .face,#storyPage .him .lids{background-size:300% 100%;background-position:inherit}
#storyPage .him .face{background-image:url(art/spirit-story/ferryman.webp);opacity:0}
#storyPage .him .lids{background-image:url(art/spirit-story/ferryman-closed.webp)}
#storyPage .girl .face,#storyPage .girl .lids{background-size:contain;background-position:50% 100%}
#storyPage .lids{opacity:0}
#storyPage .him .lids{transition:opacity .16s}
#storyPage .blinks .lids,#storyPage .shut .lids{opacity:1}
#storyPage .shut .lids{transition:opacity .7s}
#storyPage .glow{position:absolute;left:0;top:0;width:100%;height:var(--h);z-index:1;pointer-events:none;opacity:0;transition:opacity 1.2s;background:radial-gradient(70% 42% at 44% 72%,#ff9a4822,#ff9a480c 55%,transparent)}
#storyPage .glow:before{content:'';position:absolute;inset:0;background:inherit;animation:storyFlick 2.3s infinite}
#storyPage .thing{position:absolute;z-index:4;cursor:grab;touch-action:none;filter:drop-shadow(0 5px 7px #0009);transition:transform .5s,opacity .5s}
#storyPage .thing img{display:block;width:100%;animation:storyCall 2.4s ease-in-out infinite;pointer-events:none}
#storyPage .thing.held{transition:none;cursor:grabbing}
#storyPage .thing.held img,#storyPage .thing.gone img,#storyPage .thing.shown img{animation:none}
#storyPage .thing:focus-visible{outline:2px solid #fff6de;outline-offset:6px;border-radius:8px}
#storyPage .foot .hint{color:#8f2b1e;font-weight:600;animation:storyCall 2.4s ease-in-out infinite}
#storyPage .leaf.pull{cursor:grab;touch-action:none}
#storyPage .ring{position:absolute;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;border:2px solid #f4ecd8;opacity:.8;pointer-events:none;animation:storyRing 1.9s ease-out infinite}
#storyPage .say p span{font:inherit!important;color:inherit!important;opacity:0;transition:opacity .22s}
#storyPage .say p span.said{opacity:1}
#storyPage .say [data-go]{transition:opacity .4s}
#storyPage .talking [data-go]{opacity:0}
#storyPage .say{position:absolute;z-index:3;left:0;right:0;top:var(--h);bottom:0;min-height:0;padding:12px 30px calc(52px + env(safe-area-inset-bottom,0px));border-radius:0;background:none;box-shadow:none}
#storyPage .say b{display:flex;align-items:center;gap:9px;font:400 20px/1.1 'Wukong Wei',Georgia,serif;letter-spacing:.04em;text-transform:uppercase;color:#2a2018;margin:0 0 10px}
#storyPage .say b[hidden]{display:none}
#storyPage .say b:before{content:'印';display:inline-grid;place-items:center;flex:none;width:22px;height:22px;border-radius:3px;background:#a32b22;border:1px solid #7d1d16;box-shadow:inset 0 0 0 1.5px rgba(246,236,214,.32);color:#f5ead2;font:600 12px/1 Georgia,serif;letter-spacing:0;text-transform:none}
#storyPage .say.told p{color:#3c342b!important;font-style:normal}
#storyPage .say .foot{left:30px;right:30px;bottom:calc(18px + env(safe-area-inset-bottom,0px));font-size:15px}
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
@keyframes storyBreath{50%{transform:scale(1.006,1.014)}}
@keyframes storyNod{30%{translate:0 2px}65%{translate:0 -1px}}
@keyframes storyFlick{0%,100%{opacity:.5}18%{opacity:.95}31%{opacity:.6}47%{opacity:1}63%{opacity:.45}80%{opacity:.85}}
@keyframes storyCall{50%{transform:translateY(-4px)}}
@keyframes storyRing{from{transform:scale(.55);opacity:.9}to{transform:scale(1.25);opacity:0}}
@keyframes storyTurn{from{opacity:0}}
@keyframes storyCrack{0%{opacity:1;text-decoration-color:transparent}35%{transform:translateX(-3px)}42%{transform:translateX(3px)}50%{transform:none}100%{opacity:.6}}
@media(max-height:620px){#storyPage .leaf{--h:55%}html body dialog#storyPage#storyPage{font-size:17px}}
@media(prefers-reduced-motion:reduce){#storyPage *{animation:none!important;transition:none!important}}
`
 document.head.append(css)
 const picture=n=>'art/spirit-story/page-'+n+'.webp'
 let instant=false                                 // tests: every line is there at once
 const still=()=>instant||matchMedia('(prefers-reduced-motion:reduce)').matches
 const after=(d,ms,f)=>setTimeout(()=>{if(d.isConnected)f()},ms)
 // The full screen both use. step(i) shows part i: false = there are no more, a number = nothing but silence for so many ms. While somebody
 // speaks d.finish shows the rest at once; while d.held is set a tap does not go on (he has something to do first), d.go() does.
 function screen(label,step,done){
  document.getElementById('storyPage')?.remove()
  const d=document.createElement('dialog');d.id='storyPage';d.setAttribute('aria-label',label);d.tabIndex=-1
  let i=0,since=performance.now(),finished=false,hush=false
  const next=()=>{
   if(hush||performance.now()-since<TAP_GAP)return;since=performance.now()
   if(d.finish)return d.finish()
   if(d.held)return d.held()
   const wait=step(d,++i);if(wait===false)d.close();else if(wait>0){hush=true;setTimeout(()=>{hush=false;since=-1e9;if(!finished)next()},wait)}}
  d.go=()=>{if(finished)return;d.held=d.finish=null;since=-1e9;next()}
  d.onclick=e=>{if(e.target.closest('[data-skip]'))return hush?0:d.close();if(!e.target.closest('.thing'))next()}
  d.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')){e.preventDefault();if(hush)return;if(e.target.closest?.('[data-skip]'))d.close();else if(e.target.onkey)e.target.onkey();else next()}}
  d.onclose=()=>{if(finished)return;finished=true;d.live?.sleep();clearInterval(d.eyes);d.remove();window.StorySounds?.close();done?.()}
  document.body.append(d);d.showModal();step(d,0);d.focus({preventScroll:true})
  return d
 }
 const alive=(d,img,scene)=>{d.live?.sleep();d.live=window.StoryAlive?.wake(img,scene)||null}
 // Opens these pages one after the other. seen(n) is called as each one is shown.
 function pages(list,{seen,done}={}){
  for(const n of list.slice(0,2))new Image().src=picture(n)
  return screen('Story',(d,i)=>{
   const n=list[i];if(!n)return false
   d.innerHTML='<div class="leaf"><img alt=""><div class="words" aria-live="polite">'+PAGES[n].map(t=>'<p>'+t+'</p>').join('')+'</div><div class="foot"><span>Page '+n+'</span><span data-go class="chev" aria-label="'+(list[i+1]?'Next page':'Close')+'">&#8250;</span></div></div>'
   const img=d.querySelector('img');img.src=picture(n);if(list[i+1])new Image().src=picture(list[i+1]);window.StorySounds?.page(n);seen?.(n)
   alive(d,img,'page-'+n)
   const all=[...d.querySelectorAll('.words p')]
   n===4&&!still()?rope(d,all):sentences(d,all)
  },done)
 }
 // The sentences of a page, one after the other.
 function sentences(d,list){
  if(still())return
  const clocks=[];let at=250;for(const p of list.slice(0)){p.classList.add('later');clocks.push(after(d,at,()=>{p.classList.remove('later');if(p===list.at(-1))d.finish=null}));at+=700+p.textContent.length*SPEECH.page}
  d.finish=()=>{clocks.forEach(clearTimeout);d.finish=null;for(const p of list)p.classList.remove('later')}
 }
 // Page 4: he pulls at the rope himself. It gives a little, moss falls, and it does not come loose.
 function rope(d,list){
  const leaf=d.querySelector('.leaf'),foot=d.querySelector('[data-go]'),text=foot.textContent,ring=document.createElement('i');ring.className='ring';let tugs=0,from=null,free=0
  for(const p of list.slice(1))p.classList.add('later')
  leaf.classList.add('pull');foot.textContent=DO.rope;foot.className='hint';leaf.append(ring)
  const [x,y]=StoryAlive_rope();const place=()=>{const s=d.live?.state.ready?d.live.spot('rope'):null,r=leaf.getBoundingClientRect();ring.style.left=(s?s[0]-r.left:r.width*x)+'px';ring.style.top=(s?s[1]-r.top:r.height*y)+'px'};place();const watch=setInterval(place,400)
  const tug=()=>{
   if(performance.now()<free||tugs>=TUGS)return;free=performance.now()+520;tugs++;window.StorySounds?.play('pull');d.live?.shed()
   if(tugs<TUGS)return
   clearInterval(watch);d.held=null;leaf.classList.remove('pull');ring.remove();foot.textContent=text;foot.className='';leaf.onpointerdown=leaf.onpointermove=leaf.onpointerup=leaf.onpointercancel=null
   after(d,500,()=>sentences(d,list.slice(1)));d.finish=()=>{}
  }
  const nudge=()=>{d.live?.pull(-TUG*.5,TUG*.8);tug();after(d,260,()=>d.live?.pull(0,0))}
  d.held=nudge;let done=false
  leaf.onpointerdown=e=>{from=[e.clientX,e.clientY];done=false;leaf.setPointerCapture?.(e.pointerId)}
  leaf.onpointermove=e=>{if(!from)return;const dx=e.clientX-from[0],dy=e.clientY-from[1],far=Math.hypot(dx,dy);if(far<8)return;const k=TUG*(1-Math.exp(-far/70))/far;d.live?.pull(dx*k,dy*k);if(far>46&&!done){done=true;tug()}}
  leaf.onpointerup=leaf.onpointercancel=()=>{from=null;d.live?.pull(0,0)}
  leaf.onclick=e=>{if(done){done=false;e.stopPropagation()}}          // a pull is not a tap as well
 }
 const StoryAlive_rope=()=>{const r=window.StoryAlive?.SCENES['page-4'].rope||[5,6];return [r[0]/10,r[1]/10*.64]}
 const where=t=>typeof t.scene==='number'?picture(t.scene):t.scene
 const scene=t=>typeof t.scene==='number'?'page-'+t.scene:t.scene.split('/').pop().replace('.webp','')
 // His face: the new one comes up over the old one.
 function wear(him,face,ms,shut){
  const now=him.querySelector('.face.now'),lids=()=>him.classList.toggle('shut',!!shut)
  if(now?.dataset.cell===String(face))return lids()
  const f=document.createElement('div');f.className='face now';f.dataset.cell=face;f.style.backgroundPosition=face*50+'% 0';f.innerHTML='<div class="lids"></div>'
  now?.classList.remove('now');him.querySelector('.in').append(f);if(!now||!ms||still())ms=0;f.style.transition='opacity '+ms+'ms ease-in-out';f.offsetWidth;f.style.opacity=1;setTimeout(()=>now?.remove(),ms+30);lids()
 }
 // Says a line: word by word, with the pauses somebody makes who has to look for the next one.
 function say(d,p,text,ms,then){
  if(still()){p.textContent=text;return then()}
  const box=d.querySelector('.say'),words=text.match(/\S+\s*/g)||[],clocks=[];let at=120
  box.classList.add('talking')
  for(const w of words){const e=document.createElement('span');e.textContent=w;p.append(e);const bare=w.replace(/[”’ ]+$/,'')
   if(bare.startsWith('“…')||bare.startsWith('…'))at+=SPEECH.dots
   clocks.push(setTimeout(()=>e.classList.add('said'),at));at+=w.length*ms+(bare.endsWith('…')?SPEECH.dots:/[.?!]$/.test(bare)?SPEECH.stop:/[,;:]$/.test(bare)?SPEECH.comma:0)}
  const end=()=>{clocks.forEach(clearTimeout);d.finish=null;box.classList.remove('talking');for(const e of p.children)e.classList.add('said');then()}
  clocks.push(setTimeout(end,Math.max(0,at-SPEECH.stop)));d.finish=end
 }
 // Something he can pick up: drag it or tap it. at = where it lies [left %, top %], wide = its width in %.
 function thing(d,name,label,[x,y],wide,taken){
  const e=document.createElement('div'),box=d.querySelector('.talk');e.className='thing';e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',label);e.style.cssText='left:'+x+'%;top:'+y+'%;width:'+wide+'%'
  e.innerHTML='<img alt="" src="art/spirit-story/'+name+'.webp">';let from=null
  const move=(dx,dy,more='')=>e.style.transform='translate('+dx+'px,'+dy+'px)'+more
  e.onpointerdown=v=>{from=[v.clientX,v.clientY];e.classList.add('held');e.setPointerCapture?.(v.pointerId)}
  e.onpointermove=v=>{if(from)move(v.clientX-from[0],v.clientY-from[1])}
  e.onpointerup=e.onpointercancel=v=>{if(!from)return;const far=[v.clientX-from[0],v.clientY-from[1]];from=null;e.classList.remove('held');taken(e,v.type==='pointerup',far)}
  e.onkey=()=>taken(e,true,[0,0])
  e.to=(px,py,small)=>{const r=e.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(e).transform);e.classList.add('gone');e.style.pointerEvents='none';move(m.e+px-r.left-r.width/2,m.f+py-r.top-r.height/2,' scale('+small+')')}
  e.back=()=>{e.style.transform=''};box.append(e);return e
 }
 const middle=(d,sel)=>{const r=d.querySelector(sel).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
 function act(d,what,t){
  const hint=d.querySelector('[data-go]');hint.textContent=DO[what];hint.classList.remove('chev');hint.classList.add('hint');let gone=false
  const end=ms=>after(d,still()?0:ms,()=>{hint.textContent='\u203a';hint.classList.remove('hint');hint.classList.add('chev');d.querySelectorAll('.thing').forEach(e=>e.remove());d.go()})
  if(what==='wood'){
   const log=thing(d,'branch',DO.wood,[52,56],36,(e,let_go)=>{
    if(gone||!let_go)return e.back();gone=true;const to=d.live?.state.ready?d.live.spot('fire'):[innerWidth*.44,innerHeight*.6];e.to(to[0],to[1],.3)
    after(d,430,()=>{e.style.opacity=0;window.StorySounds?.play('feed');d.live?.fire(1.25,2.1);d.querySelector('.glow').style.opacity=1});end(2100)})
   d.held=()=>log.onkey()
  }else{
   const him=d.querySelector('.him'),small=thing(d,'cake-small','The smaller half',[33,40],17,e=>{
    if(gone)return;e.back();e.classList.add('gone');const box=d.querySelector('.say');box.classList.remove('told');const b=box.querySelector('b');b.textContent=t.name;b.hidden=false;const p=document.createElement('p');box.querySelector('p').replaceWith(p);say(d,p,NOT_THAT,SPEECH.him,()=>{})
    e.style.opacity=.25;e.style.pointerEvents='none'})
   const big=thing(d,'cake-big','The bigger half',[6,37],25,(e,let_go)=>{
    if(gone||!let_go)return e.back();gone=true;d.finish?.();small.style.opacity=0;wear(him,kind,FACES,1);window.StorySounds?.play('take');e.to(innerWidth/2-Math.min(520,innerWidth)*.28,innerHeight*.66,.5);after(d,480,()=>e.style.opacity=0);end(1500)})
   d.held=()=>big.onkey()
  }
 }
 // A talk: by the fire, after a fight. Skip closes it; what follows happens either way.
 function talk(id,done){
  const t=TALKS[id];new Image().src=t.art;new Image().src='art/spirit-story/ferryman-closed.webp'
  if(t.lines.some(l=>l[0]==='do'))for(const n of ['branch','cake-big','cake-small'])new Image().src='art/spirit-story/'+n+'.webp'
  return screen(t.name,(d,i)=>{
   const l=t.lines[i];if(!l)return false
   if(!i){
    d.innerHTML='<div class="talk"><img alt="" src="'+where(t)+'"><div class="glow"></div><div class="bust hero"><div class="in"></div></div><div class="bust girl"><div class="in"><div class="face"></div><div class="lids"></div></div></div><div class="bust him"><div class="in"></div></div><div class="say" aria-live="polite"><b></b><p></p><div class="foot"><span role="button" tabindex="0" data-skip>Skip</span><span data-go class="chev" aria-label="Next">&#8250;</span></div></div></div>'
    hero(d.querySelector('.hero .in'));alive(d,d.querySelector('.talk>img'),scene(t));if(id==='fire')d.querySelector('.glow').style.opacity=1
    if(t.lines.some(l=>l[0]==='girl'))for(const g of ['girl','girl-glad'])for(const k of ['','-closed'])new Image().src='art/spirit-story/'+g+k+'.webp'
    let blink=performance.now()+BLINK[0];d.eyes=setInterval(()=>{const now=performance.now();if(still()||now<blink)return;blink=now+BLINK[0]+Math.random()*(BLINK[1]-BLINK[0]);const b=[...d.querySelectorAll('.bust.on')],e=b[Math.floor(Math.random()*b.length)];if(!e)return;e.classList.add('blinks');setTimeout(()=>e.classList.remove('blinks'),BLINK[2]+(e.classList.contains('him')?90:0))},110)
   }
   const [who,text,face,cue,more={}]=l,talkEl=d.querySelector('.talk'),box=d.querySelector('.say'),him=d.querySelector('.him'),wuk=d.querySelector('.hero'),girl=d.querySelector('.girl'),p=document.createElement('p')
   window.StorySounds?.line(id,cue);if(more.fire!==undefined){d.live?.fire(more.fire);d.querySelector('.glow').style.opacity=more.fire}
   d.querySelectorAll('.thing').forEach(e=>e.remove())
   for(const e of d.querySelectorAll('.bust'))e.classList.remove('speaks')
   talkEl.classList.toggle('hushed',who==='hush');if(who==='hush'){for(const e of d.querySelectorAll('.bust'))e.classList.remove('on');return face}
   const his=typeof face==='number',does=who==='do'
   if(his){
    if(more.snuff&&!still()){him.classList.add('shut');after(d,900,()=>{wear(him,face,SNUFF-900,1);after(d,SNUFF-600,()=>him.classList.remove('shut'))})}
    else{wear(him,face,FACES,more.shut||more.look);if(more.look)after(d,still()?0:1500,()=>{if(t.lines[i]===l&&him.dataset.line===String(i))him.classList.remove('shut')})}
   }
   him.dataset.line=i
   if(his&&face===peace&&t.peace&&!d.crossed){d.crossed=true;const img=d.querySelector('.talk>img'),old=d.live;img.src=picture(t.peace);img.style.visibility='';d.live=null;old?.sleep();alive(d,img,'page-'+t.peace)}
   wuk.dataset.face=face==='glad'?face:''
   // Keep both scene participants framed together inside the unified painting!
   const girlWithHim=id==='ferryman'&&(who==='girl'||cue==='girl'||more.show==='cake-big')
   talkEl.classList.toggle('girl-left',girlWithHim)
   const himHere=id==='act'?i>=4:(his||who==='him'||who==='hero'||who==='vow'||does||girlWithHim||him.classList.contains('on'))
   const girlHere=who==='girl'||girlWithHim||(id==='act'&&i<4)
   const heroHere=!girlWithHim&&(who==='hero'||who==='him'||does||id==='act'||wuk.classList.contains('on')||id==='fire'||id==='oar')
   if(himHere&&!him.querySelector('.face.now'))wear(him,id==='ferryman'?cold:kind,0,false)
   him.classList.toggle('on',himHere);wuk.classList.toggle('on',heroHere);girl.classList.toggle('on',girlHere)
   if(girlHere){const n='art/spirit-story/girl'+(face==='glad'||girlWithHim?'-glad':'');girl.querySelector('.face').style.backgroundImage='url('+n+'.webp)';girl.querySelector('.lids').style.backgroundImage='url('+n+'-closed.webp)'}
   const one=who==='him'?him:who==='hero'?wuk:who==='girl'?girl:null;one?.classList.add('speaks')
   const name=box.querySelector('b');name.textContent=who==='him'?t.name:who==='hero'?'Spirit Wukong':who==='girl'?'Small girl':'';name.hidden=!name.textContent
   box.classList.toggle('told',who===''||does||who==='vow');box.querySelector('p').replaceWith(p);box.querySelectorAll('.blackVow').forEach(e=>e.remove())
   if(more.show){const e=thing(d,more.show,'',[8,40],22,()=>{});e.classList.add('shown');e.style.pointerEvents='none';e.tabIndex=-1;e.style.opacity=0;after(d,350,()=>e.style.opacity=1)}
   say(d,p,text,(SPEECH[who]||SPEECH.told)*(more.pace||1),()=>{one?.classList.remove('speaks')})
   if(does)act(d,face,t)
   if(who==='vow'){const v=VOWS.find(v=>v.who===t.name);p.after(slat(v))}
  },done)
 }
 function slat(v){const e=document.createElement('span');e.className='blackVow';e.innerHTML='<s></s><em></em>';e.firstChild.textContent=v.old;e.lastChild.textContent=v.now;return e}
 // His own portrait in the form he has now: file, and the part of it from the hair to the belt.
 function hero(el){
  const form=Math.max(0,Math.min(4,typeof stage==='number'?stage:0))
  const small=form===0,[src,x,y,w,h]=small?['art/spirit-story/wukong.webp',0,0,350,420]:form===4||typeof WukongForms==='undefined'?['art/head-monkeyking.webp',0,0,240,240]:[WukongForms.talk(form),form===1?262:210,0,420,370]
  const draw=(src,x,y,w,h,face)=>{const c=document.createElement('canvas'),im=new Image();c.width=w;c.height=h;c.dataset.face=face;im.onload=()=>c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);im.src=src;const f=document.createElement('div');f.dataset.face=face;delete c.dataset.face;f.append(c);if(small){const e=new Image();e.className='lids';e.alt='';e.src=src.replace('.webp','-closed.webp');f.append(e)}el.append(f)}
  if(small){draw(src,x,y,w,h,'sad');draw('art/spirit-story/wukong-glad.webp',0,0,380,420,'glad')}else draw(src,x,y,w,h,'any')     // only the smallest form has two faces
 }
 const read=tale=>BEATS.slice(0,tale).filter(b=>b.page).map(b=>b.page)   // pages he may read again
 const talks=tale=>BEATS.slice(0,tale).filter(b=>b.talk).map(b=>({id:b.talk,title:TALKS[b.talk].title,art:where(TALKS[b.talk])}))   // talks he may hear again
 const beaten=who=>BEATS.findIndex(b=>b.fight===who)+1          // BEATS done once this spirit is beaten
 const vows=tale=>VOWS.filter(v=>tale>=v.after)
 return {BEATS,PAGES,TALKS,VOWS,pages,talk,read,talks,beaten,vows,slat,picture,set instant(v){instant=v}}
})()
