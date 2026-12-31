// Story scenes: short talks acted out on the real map. The speaker's portrait pops up above a text box.
// Tap to go on, Skip to leave. Each scene plays once by itself and is remembered in db.scenes.
// To add one: a row in SCENES. To preview one: #scene-seal (unsaved), or StoryScenes.play('seal').
const StoryScenes=(()=>{
 // ===== STORY TUNING =====
 const LETTERS=48          // letters per second
 const FACE={hero:.25,sash:.27,kid:.23,elder:.28,havoc:.29,fisher:.27,king:.3,queen:.28,crab:.26,subhuti:.31,wolf:.33,pupil:.31,scout:.25,pale:.23,white:.34,black:.34,ox:.33,horse:.33,old:.32,registrar:.35,seller:.27,soldier:.28,merchant:.3,granny:.27,monk:.29,bride:.29,girl:.25,scholar:.3}   // portrait height, as a share of the screen height
 const FADE=.35            // seconds to fade to and from black
 const FLY_OUT=.95,FLY_IN=1.25,FLY_FAR=300   // the view flies off through cloud: seconds to leave, seconds to arrive, distance seen at each end
 const CLOUD_MAX=6                             // never longer in the cloud than this many seconds
 const VILLAGE_NEAR=300    // how close to the middle of the village its scenes start
 const DUSK=19.8           // hour of the day in the two scenes after the raid
 const LOSE_AT=.5,LOSE_AFTER=2.5   // the first camp's last group: the band clamps with this much of the group left, but not before this many seconds
 const TAP_GAP=180         // a second tap this soon (ms) is ignored, so a double tap never skips a line
 // ========================
 const FACES={havoc:[0,0,845,460],havoc_roar:[849,0,777,460],havoc_rest:[0,464,662,460],elder:[666,464,566,460],elder_talk:[0,928,613,460],hero:[617,928,491,420],hero_angry:[0,1392,646,420],
  hero_scared:[650,1392,672,420],fisher:[0,1816,379,460],fisher_talk:[383,1816,433,460],fisher_laugh:[820,1816,432,460],hero_sad:[0,2280,491,420],elder_kind:[495,2280,584,460],kid_happy:[1083,2280,475,440],
  kid_scared:[0,2744,324,440],kid:[328,2744,340,440],scout:[672,2744,367,493],scout_sad:[1043,2744,329,493],scout_urgent:[0,3241,430,493],subhuti:[434,3241,378,567],subhuti_stern:[816,3241,376,567],
  subhuti_bye:[1196,3241,411,567],havoc_beaten:[0,3812,491,472],
  pale_happy:[495,3812,475,440],pale_scared:[974,3812,324,440],pale:[1302,3812,340,440]}
 // Once Wukong evolves, his own portrait is used: [file, the part of it to show, down to his belt, and how much bigger that is shown].
 const FORMS=[null,['second',[262,0,420,370],[262,0,420,560,1.7]],['third',[210,0,420,370],[210,0,420,560,1.7]],['fourth',[210,0,420,370],[210,0,420,560,1.7]],['monkeyking',[17,123,389,195]]]
 // (The waiting souls lose their lowest dots: the ragged edge of the painting.)
 // Portraits in files of their own: file, the part of it (or one part for each face), where they are needed.
 const EXTRA={sash:['art/scout-face.webp',{mean:[0,0,480,480],grin:[484,0,480,480]},r=>!!r.fighter&&Fighter.index(r.fighter)===0],
  wolf:['art/wolf-face.webp',[0,0,385,415],r=>r.den||!!db.wolf?.won||!!mountainReplay],
  pupil:['art/lingtai-faces.webp',{bruised:[0,0,249,441],proud:[253,0,245,440],shocked:[502,0,294,440],bow:[800,0,276,430]},r=>r.subzone==='lingtai'],
  king:['art/palace-faces.webp',[0,0,244,440],r=>r.subzone==='palace'],queen:['art/palace-faces.webp',[530,0,187,400],r=>r.subzone==='palace'],crab:['art/palace-faces.webp',[721,0,534,380],r=>r.subzone==='palace'],
  white:['art/underworld-faces.webp',[40,8,322,430],r=>r.uq],black:['art/underworld-faces.webp',[424,8,272,430],r=>r.uq],ox:['art/underworld-faces.webp',[868,8,460,430],r=>r.uq],horse:['art/horse-face.webp',[0,0,386,470],r=>r.uq],
  ...Object.fromEntries(Object.entries({old:[0,0,298,430],seller:[302,0,260,333],soldier:[566,0,276,339],merchant:[846,0,269,400],granny:[1119,0,303,357],monk:[0,434,332,379],bride:[336,434,312,388],girl:[652,434,307,366],scholar:[963,434,296,393],registrar:[0,831,408,430]}).map(([k,b])=>[k,['art/underworld-faces-2.webp',[b[0],b[1],b[2],b[3]-({old:0,registrar:34}[k]??16)],r=>r.uq?.step>2]]))},extra={}
 const KIDS={kidA_run:[0,0,181,120],kidA_scared:[185,0,161,120],kidA_sit:[350,0,121,120],kidB_run:[475,0,181,120],kidB_scared:[660,0,161,120],kidB_sit:[825,0,121,120]}
 // He has no name until Subhuti gives him one in quest 6.
 const NAMES={hero:()=>job?.stage.named||db.wins>0||!run?.fighter&&(run?.wave>5||run?.collected?.includes(105))?'Sun Wukong':'Stone Monkey',
  kid:()=>'Little Monkey',elder:()=>'Elder Gibbon',havoc:()=>'Demon King of Havoc',fisher:()=>'Old Fisher',subhuti:()=>'Master Subhuti',scout:()=>'Monkey Scout',sash:()=>'Red Sash Scout',wolf:()=>'Frost Wolf King',pupil:()=>'Top Pupil',king:()=>'Ao Guang',queen:()=>'Dragon Queen',crab:()=>'Crab General',pale:()=>'Young Monkey',white:()=>'White Summoner',black:()=>'Black Summoner',ox:()=>'Ox-Head',horse:()=>'Horse-Face',old:()=>'Old Monkey',registrar:()=>'The Registrar',seller:()=>'Noodle Seller',soldier:()=>'Old Soldier',merchant:()=>'Merchant',granny:()=>'Grandmother',monk:()=>'Wandering Monk',bride:()=>'Bride',girl:()=>'Girl with the lantern',scholar:()=>'Scholar'}
 const TURNED=new Set(['old','registrar'])   // painted looking left already
 const faces=SeaMemory.image(),kids=SeaMemory.image();let own=null   // own: Wukong's portrait in his present form
 // Automated tests drive the game directly, so scenes only start by themselves there with ?scenes.
 const quiet=navigator.webdriver&&!/[?&]scenes\b/.test(location.search)
 const ease=k=>k<.5?2*k*k:1-(2-2*k)**2/2,mix=(a,b,k)=>a+(b-a)*k,span=(k,a,b)=>Math.max(0,Math.min(1,(k-a)/(b-a)))

 // The elder's last words depend on how your vows are going.
 function vowLine(){
  const h=WukongHabitProgression.getDailyAura(db.days,key),kept=db.days[key(0)]?.done?.length
  if(kept)return 'You kept a vow today. I can see it in how you stand. Go, while that strength is fresh.'
  if(h.missed>1)return 'You have missed '+h.missed+' days, and it shows. Keep one vow first. Then go and get them.'
  return 'You are not strong enough yet. Keep your vows, every day, and you will be.'
 }

 // ---- Scenes ----
 // due: the moment it starts by itself. Scenes without one are started by the hooks further down.
 // stage: where it happens. steps: ['say',who,face,line] or ['act',seconds,k=>{}] with k running 0 to 1.
 // ['fly',place,dx,dy] sends the view through cloud to one of the stage's spots, in that direction. Wukong stays where he is.
 // stays: the player goes on from where the scene was. after: runs when it ends or is skipped.
 // Actor places are measured from the stage's x and y. Tuning a place: the camera always keeps Wukong in the middle.
 const SCENES={
  seal:{title:'The Sealed Bridges',
   due:r=>!!r.fighter&&db.wins===0&&!db.alternateStory&&Fighter.index(r.fighter)===0&&r.wave===0&&!!r.travel&&!r.subzone,
   // It happens where the player starts, so nobody is moved. The view flies to the bridge and to the first camp and back.
   stays:true,after:r=>OpeningTrail.begin(r),
   stage(r){
    const w=r.land.wild,o=w.fortRoad[0],b=w.bridge,camp=w.forts[0];OpeningTrail.load();r.signs=-1
    const t=OpeningTrail.plan(w),toy=t.signs[0],on=t.at(130)   // the ball ends up where it lies afterwards; he joins the road at `on`
    return {ball:{x:toy.x-o.x,y:toy.y-o.y},walk:{x:on.x-o.x,y:on.y-o.y,ux:Math.cos(on.a),uy:Math.sin(on.a),s:130},x:o.x,y:o.y,hero:{x:0,y:0},red:0,seal:0,ownSeal:true,sealAt:{x:b.x-o.x,y:b.y-o.y},shake:0,spots:{home:o,bridge:{x:b.x,y:b.y+46},camp:{x:camp.x-52,y:camp.y+26}},actors:{
     kidA:{art:'kidA_sit',x:-74,y:-34},kidB:{art:'kidB_sit',x:22,y:-62},ball:{x:-66,y:-46},elder:{art:'elder',x:86,y:26,flip:true},havoc:{art:'havoc',x:4,y:-138,a:0,row:0,col:1}}}
   },
   steps:[
    ['act',2.4,(k,s)=>{const a=s.actors,q=k*3%1,there=Math.floor(k*3)%2,u=there?1-q:q;if(k>=1){a.ball.x=-62;a.ball.y=-30;a.ball.hop=0;return}   // they throw the ball to and fro
     a.ball.x=mix(-62,12,u);a.ball.y=mix(-32,-58,u);a.ball.hop=12+Math.sin(q*Math.PI)*46;a.ball.turn=k*14;a.kidA.hop=there&&q>.75||!there&&q<.2?7:0;a.kidB.hop=!there&&q>.75||there&&q<.2?7:0}],
    ['say','kid','kid_happy','Catch! Last one to the river smells of fish!'],
    ['act',1.3,(k,s)=>{const h=s.actors.havoc,q=span(k,.25,.55);h.a=q;h.lift=(1-q)*(1-q)*260;h.col=1;s.red=span(k,0,.5)*.34;s.shake=k>.5?(1-k)*14:0
     for(const n of ['kidA','kidB'])s.actors[n].art=n+(k>.5?'_scared':'_sit')
     const b=s.actors.ball,r=ease(span(k,.5,1));b.x=mix(-62,s.ball.x,r);b.y=mix(-30,s.ball.y,r);b.turn=-r*9}],   // the ball rolls to where it stays
    ['say','havoc','havoc_rest','So this is the mountain with no king. No one to stop me, then.'],
    ['act',1.7,(k,s)=>{const h=s.actors.havoc;h.row=k<.25?1:2;h.col=k<.25?1:2
     for(const n of ['kidA','kidB']){const a=s.actors[n],q=ease(span(k,.2,.95));a.ghost=q;a.art=n+'_scared';a.x=mix(n==='kidA'?-74:22,4,q);a.y=mix(n==='kidA'?-34:-62,-142,q);a.hop=Math.sin(q*Math.PI)*34+q*40;a.a=1-span(q,.7,1);a.size=1-.55*q}}],
    ['say','kid','kid_scared','Stone Monkey! Help!'],
    ['say','hero','hero_angry','Give them back!'],
    ['act',.7,(k,s)=>{const h=s.actors.havoc;h.row=1;h.col=k<.4?0:1;s.shake=k>.5?(1-k)*8:0}],
    ['fly','bridge',0,-1],
    ['act',1.5,(k,s)=>{s.seal=ease(span(k,.1,.8));s.shake=k>.1?(1-k)*9:0;if(k>.1&&!s.rang){s.rang=true;chime('enter')}}],
    ['say','havoc','havoc_roar','Every bridge on this river is sealed. No one will come to help you.'],
    ['fly','home',0,1],
    ['say','havoc','havoc_roar','Want them back? Come to Red Ridge and try.'],
    // He walks off down the west road, and his footprints stay.
    ['act',2.6,(k,s)=>{const h=s.actors.havoc,p=s.walk,q=k<.3?ease(k/.3)*.3:k,at=q<.3?{x:mix(4,p.x,q/.3),y:mix(-138,p.y,q/.3)}:{x:p.x+p.ux*(q-.3)/.7*230,y:p.y+p.uy*(q-.3)/.7*230}
     h.x=at.x;h.y=at.y;h.row=0;h.col=[1,2,3,2][Math.floor(k*13)%4];h.hop=Math.abs(Math.sin(k*20))*3;s.red=.34*(1-k*.7);s.shake=Math.abs(Math.sin(k*20))>.96?3:0;job.r.face=-1
     if(q>.3)job.r.signs=p.s+(q-.3)/.7*230;if(k>=1){h.a=0;job.r.signs=Infinity}}],
    ['fly','camp',-1,.3],
    ['act',.6,()=>{}],
    ['say','elder','elder','Three of his camps stand between you and Red Ridge. The first is Smoldering Foothill, west of here.'],
    ['act',.5,()=>{}],
    ['fly','home',1,-.3],
    ['say','elder','elder_talk','He left deep footprints on the west road. Follow them.'],
    ['say','elder','elder_kind',vowLine]
   ]},
  // The first camp is always lost once: the band clamps on his temper, and half his soul walks off to the Spirit Road (Hayden, 2026-12-31).
  // Started by `losing` further down, in the last group or whenever he really goes down there before that.
  clamp:{title:'The band clamps',here:true,
   stage(r,f){
    const o=getCampArena(r)||r,side=f.x<r.x?-1:1,at=[[side*70,-62],[-side*78,-70],[side*4,-122]]
    // All three are there for it: whoever was beaten comes running back in.
    for(const g of Fighter.group(r,r.wave-1))if(r.foes.length<3)r.foes.push(Object.assign(g,{x:o.x+at[r.foes.length][0]*3.4,y:o.y-150}))
    const foes=[f,...r.foes.filter(g=>g!==f)].slice(0,3);r.foes=foes;MobAnimator.begin(r)
    return {red:0,dark:0,shake:0,f,side,from:{x:r.x,y:r.y},to:{x:o.x,y:o.y-14},foes:foes.map((g,i)=>({g,x0:g.x,y0:g.y,x:o.x+at[i][0],y:o.y+at[i][1]}))}
   },
   steps:[
    ['act',.9,(k,s)=>{const r=job.r,q=ease(k);r.x=mix(s.from.x,s.to.x,q);r.y=mix(s.from.y,s.to.y,q);r.walk=k<1?k*9+.1:0;r.face=s.side
     for(const o of s.foes)stand(o,o.x0,o.y0,o.x,o.y,k,r)
     s.zoom=q*.7}],
    ['say','sash','mean','Your little ones cried all the way to Red Ridge. We laughed the whole road.'],
    ['say','hero','hero_angry','Say that again.'],
    // He hits at everything and thinks of nothing.
    ['act',2.1,(k,s)=>{const r=job.r,n=Math.min(3,Math.floor(k*4)),u=k*4%1,a=[s.side>0?0:Math.PI,s.side>0?Math.PI:0,-Math.PI/2,s.side>0?0:Math.PI][n]
     r.punch=k<1?{a,heavy:true,t:HEAVY_TIME*u*.98,hit:true}:null;if(n!==2)r.face=Math.cos(a)<0?-1:1
     s.red=.1+.24*k;s.shake=u>.4&&u<.7?7:0
     for(const o of s.foes){const d=1+.34*ease(k);o.g.x=s.to.x+(o.x-s.to.x)*d;o.g.y=s.to.y+(o.y-s.to.y)*d;o.g.moving=k<1?1:0;o.g.gait=k*14;look(o.g,r);o.at={x:o.g.x,y:o.g.y}}}],
    ['act',1.3,(k,s)=>{const r=job.r;if(!s.rang){s.rang=true;chime('exit')}
     r.hitAnim={t:Math.min(.99,.35+k*.6)*.44,dur:.44,dx:0,dy:0};s.band=k;s.red=.34+.2*ease(k);s.shake=(1-k)*12;s.zoom=.7+.3*ease(k)}],
    ['say','hero','hero_scared','My head! The band! It is crushing me!'],
    ['act',.6,(k,s)=>{for(const o of s.foes)stand(o,o.at.x,o.at.y,mix(s.to.x,o.x,.62),mix(s.to.y,o.y,.62),k,job.r);s.band=1}],
    ['act',1.7,(k,s)=>{const r=job.r;for(const [i,o] of s.foes.entries())o.g.dash=k>i*.1&&k<.28+i*.1?{a:Math.atan2(r.y-o.g.y,r.x-o.g.x)}:null
     s.shake=k<.35?9:0;r.hitAnim=null;r.dying={t:Math.min(.94,k*1.5),dur:2.15,dx:0,dy:0,cardShown:false};s.dark=ease(span(k,.45,1))}]
   ]},
  soul:{title:'Half of me',dark:true,
   stage(r){
    const on=Fighter.outside(r,Fighter.target(r),270)   // he follows the road, away from the camp
    return {x:r.px,y:r.py,way:{x:on.x-r.px,y:on.y-r.py},hero:{x:0,y:0},heroHide:true,red:.2,seal:0,shake:0,down:1,ghost:{x:0,y:0,a:0},actors:{
     me:{x:0,y:0,draw(g,x,y){const s=job.stage;heroWas({...job.r,x,y,...(s.down>.5?{dying:{t:.94,dur:2.15,cardShown:false}}:s.down>0?{hitAnim:{t:(s.down>.25?.75:.95)*.44,dur:.44}}:{})})}},
     soul:{x:0,y:1,draw(g,x,y,t){const q=job.stage.ghost;spirit(g,x+q.x,y+q.y,q,t)}}}}
   },
   steps:[
    ['act',.7,()=>{}],
    ['act',1.6,(k,s)=>{const q=ease(k);Object.assign(s.ghost,{a:q,x:q*20,y:-q*14+Math.sin(k*Math.PI)*-12});s.red=.2*(1-k)}],
    ['act',3.6,(k,s)=>{s.ghost.x=20+k*s.way.x;s.ghost.y=-14+k*(s.way.y+14);s.ghost.walk=k*22+.1;s.ghost.a=1-span(k,.65,1);s.down=k>.55?.4:1}],
    ['act',.6,(k,s)=>{s.down=k<.5?.2:0}],
    ['say','hero','hero_sad','I feel weaker all of a sudden.']   // Hayden's own line
   ],
   after:r=>roadOpens(r)},
  // Red Ridge, before and after Havoc's camp fight.
  ridge:{title:'Red Ridge',
   due:r=>!!r.fighter&&walking(r)&&r.wave===9&&!Fighter.ready(r.fighter)&&near(r,Fighter.target(r),330),
   stage(r){
    const o=r.land.wild.forts[3]
    return {x:o.x,y:o.y,hide:o,hero:{x:0,y:128},red:0,seal:0,shake:0,actors:{havoc:{x:0,y:-4,row:0,col:0},kidA:{art:'kidA_scared',x:-112,y:12},kidB:{art:'kidB_scared',x:-82,y:34}}}
   },
   steps:[
    ['act',.8,()=>{}],
    ['say','havoc','havoc_rest','You walked through three camps for two little monkeys?'],
    ['say','hero','hero_angry','I would have walked through thirty.'],
    ['act',1,(k,s)=>{const h=s.actors.havoc;h.row=k>.25?1:0;h.col=k>.25?1:0;s.red=span(k,0,.6)*.26;s.shake=k>.25?(1-k)*8:0}]
   ]},
  freed:{title:'The little ones',
   due:r=>!!r.fighter&&walking(r)&&Fighter.ready(r.fighter)&&!r.fighter.built&&near(r,r.land.wild.forts[3],430),
   stage(r){
    const o=r.land.wild.forts[3]
    return {x:o.x,y:o.y,hero:{x:0,y:118},red:.12,seal:0,shake:0,actors:{havoc:{x:0,y:-4,sheet:'havoc3',row:2,col:3},kidA:{art:'kidA_scared',x:-112,y:12},kidB:{art:'kidB_scared',x:-82,y:34}}}
   },
   steps:[
    ['act',.7,()=>{}],
    ['say','havoc','havoc','Strong, for a thing with no name. But you will grow old, stone monkey. I will not.'],
    ['act',1.7,(k,s)=>{vanish(s,k)}],
    ['act',1,(k,s)=>{runTo(s.actors.kidA,'kidA',-112,12,-46,112,k);runTo(s.actors.kidB,'kidB',-82,34,44,122,span(k,.12,1))}],
    ['say','kid','kid_happy','You came! We knew you would come!'],
    ['say','hero','hero','What did he mean, grow old?']
   ]},
  // The raft goes in and Havoc's spell breaks. Started by building the raft.
  raft:{title:'The raft',
   stage(r){
    const o=r.land.route.raftDock,b=r.land.wild.bridge
    return {x:o.x,y:o.y,hero:{x:34,y:78},red:0,seal:1,crack:1,sealAt:{x:b.x-o.x,y:b.y-o.y},ownSeal:true,shake:0,actors:{raft:{x:-20,y:44},fisher:{x:-62,y:92,flip:true},kidA:{art:'kidA_sit',x:86,y:96}}}
   },
   steps:[
    ['say','fisher','fisher_talk','Good knots. She will float.'],
    ['say','fisher','fisher','That spell is cracked, not broken. It hates running water. Push her in and see.'],
    ['act',1.5,(k,s)=>{const a=s.actors.raft,q=ease(span(k,0,.8));a.y=mix(44,-2,q);a.x=mix(-20,-6,q);s.splash=span(k,.35,1)}],
    ['act',1.9,(k,s)=>{s.splash=0;s.broken=ease(span(k,.12,1));s.shake=k>.12&&k<.7?(1-k)*9:0;if(k>.12&&!s.rang){s.rang=true;if(!freeMode&&!mountainReplay)db.bridges=true;chime('exit')}}],
    ['act',.6,(k,s)=>{s.seal=0;s.actors.kidA.hop=Math.abs(Math.sin(k*Math.PI*2))*12}],
    ['say','kid','kid_happy','The bridges! They’re open!'],
    ['say','fisher','fisher_laugh','Keep the raft. One day you will want to go further than a river.']
   ]},
  // First walk into the monkey village, any time before the Jade Lion is beaten.
  village:{title:'The monkey village',
   due:r=>(r.fighter?db.wins===0&&!db.alternateStory:story(r))&&walking(r)&&r.wave<(r.fighter?99:4)&&!!r.land.wild&&near(r,r.land.wild.village,VILLAGE_NEAR),
   stage:r=>village(r,{x:122,y:14},{elder:{x:196,y:18,flip:true},scout:{troop:'scout',x:252,y:62,left:true}}),
   steps:[
    ['act',.8,()=>{}],
    ['say','elder','elder_kind','Welcome to our village, Stone Monkey. It is home, for now.'],
    ['say','hero','hero','For now?'],
    ['act',1.3,(k,s)=>{s.lion=ease(k);s.shake=k>.3&&k<.8?5:0;s.actors.scout.left=k<.3}],
    ['say','elder','elder_talk','Our real home is the cave behind the waterfall. The Jade Lion drove us out of it.'],
    ['say','scout','scout','I fought him twice. He threw me out twice. No monkey has ever got past him.'],
    ['act',.7,(k,s)=>{s.lion=1-ease(k)}],
    ['say','elder','elder','So we built this place. Here we train, and we wait.'],
    ['say','hero','hero_angry','Then I will beat him.'],
    ['say','elder','elder_kind',()=>run.fighter&&!Fighter.ready(run.fighter)?'Bring our little ones home first. The lion is not going anywhere.':'The falls are across the river. Train well before you go.']
   ]},
  king:{title:'King behind the falls',
   due:r=>story(r)&&r.wave===4&&!has(104)&&!r.subzone&&!!r.land.wild,
   stage:r=>pool(r,{elder:{x:62,y:284,flip:true},kidA:{art:'kidA_sit',x:-126,y:264},kidB:{art:'kidB_sit',x:-158,y:290}}),
   steps:[
    ['act',.7,()=>{}],
    ['say','elder','elder_talk','The Jade Lion bowed to you. In all these years he never bowed to one of us.'],
    ['say','elder','elder_talk','We said it plainly. Whoever leaps the falls and comes back wears the crown.'],
    ['act',.8,(k,s)=>{hop(s.actors.kidA,k,2);hop(s.actors.kidB,span(k,.15,1),2)}],
    ['say','kid','kid_happy','That’s you! You’re the king! And we can go home!'],
    ['say','hero','hero','Then this is home. No one here is ever taken again.'],
    ['say','elder','elder_kind','Careful, little king. That is a big vow.']
   ]},
  // First walk into the village after the lion: some pack for the cave, some will not leave.
  stay:{title:'Two homes',
   due:r=>story(r)&&r.wave>3&&r.wave<8&&!r.subzone&&!!r.land.wild&&near(r,r.land.wild.village,VILLAGE_NEAR),
   stage:r=>village(r,{x:122,y:14},{elder:{x:196,y:18,flip:true},pale:{troop:'pale',x:246,y:66,left:true},a1:{troop:'keeper',x:120,y:-62},a2:{troop:'brown',x:160,y:-50},a3:{troop:'scout',x:92,y:-44}}),
   steps:[
    ['act',2.6,(k,s)=>{const a=s.actors;[['a1',120,-62,0],['a2',160,-50,.08],['a3',92,-44,.16]].forEach(([n,x,y,d])=>{amble(a[n],x,y,172,-330,span(k,d,1));a[n].a=1-span(k,.75,1)})}],
    ['say','elder','elder_talk','Half of them are packing for the cave. The other half will not budge.'],
    ['act',.7,(k,s)=>hop(s.actors.pale,k,2)],
    ['say','pale','pale_happy','I’m staying! I have a treehouse!'],
    ['say','hero','hero','You waited years to go home. Why stay here?'],
    ['say','elder','elder_kind','They built it with their own hands, little king. That makes it home too.'],
    ['say','hero','hero','Then we have two homes. I will look after both.']
   ]},
  // Night by the water, before he sails. Started when quest 5 is won.
  mortal:{title:'Even a king must die',
   stage:r=>({...pool(r,{elder:{x:66,y:276,flip:true},kidA:{art:'kidA_sit',x:-126,y:286},kidB:{art:'kidB_sit',x:-162,y:266}}),hour:22}),
   steps:[
    ['act',1,()=>{}],
    ['say','kid','kid','Why are you crying? We have peaches!'],
    ['say','hero','hero_sad','I am happy today. But one day I will be old, and then I will be gone.'],
    ['say','elder','elder_talk','There are teachers across the sea who have learned not to die.'],
    ['say','hero','hero','Then I leave in the morning.'],
    ['say','elder','elder_talk','Who will guard us?'],
    ['say','hero','hero','I will be back before anyone knows I left.']
   ]},
  // ---- Mount Lingtai (lingtai-quests.js starts all but the first) ----
  name:{title:'A new name',lingtai:true,
   due:r=>story(r)&&r.subzone==='lingtai'&&r.wave===5&&!has(105)&&near(r,r.land.route.guide,110),
   stage(r){const o=r.land.route.guide;return {x:o.x,y:o.y,hero:{x:-64,y:4},red:0,seal:0,shake:0,actors:{master:folk('master',0,0,true)}}},
   steps:[
    ['act',.5,()=>{}],
    ['say','subhuti','subhuti','You crossed an ocean on a few logs. What is your name?'],
    ['say','hero','hero','I have none. I had no parents. I came out of a stone.'],
    ['say','subhuti','subhuti','Then I will give you one. Sun Wukong: the one who wakes to emptiness.'],
    ['act',1.5,(k,s)=>{s.glow=Math.sin(k*Math.PI);if(k>.4)s.named=true}],
    ['say','hero','hero','Sun Wukong. Sun Wukong! I have a name!'],
    ['say','subhuti','subhuti','You have a name. You do not have discipline yet.']
   ]},
  duel:{title:'The top pupil',lingtai:true,
   stage(){const o=LingtaiQuests.RING;return {x:o.x,y:o.y,hero:{x:-70,y:30},red:0,seal:0,shake:0,actors:{pupil:fighter(52,22,true)}}},
   steps:[
    ['act',.4,()=>{}],
    ['say','pupil','proud','A monkey. We scrub the floor for years to be let in, and the master gives a name to a monkey.'],
    ['say','hero','hero','You can have the broom back if you win.'],
    ['say','pupil','proud','Bare hands. First one on his knees loses.'],
    ['act',.6,(k,s)=>{s.actors.pupil.pose=k>.5?'LOW':'STAND'}]
   ]},
  beaten:{title:'On one knee',lingtai:true,
   stage(){const o=LingtaiQuests.RING;return {x:o.x,y:o.y,hero:{x:-60,y:34},red:0,seal:0,shake:0,actors:{pupil:fighter(34,30,true,'KNEEL')}}},
   steps:[
    ['act',.6,()=>{}],
    ['say','pupil','bruised','You fight like rocks falling down a hill. Who taught you that?'],
    ['say','hero','hero','Rocks, mostly.'],
    ['act',.7,(k,s)=>{s.actors.pupil.pose=k>.4?'LOW':'KNEEL'}],
    ['say','pupil','bow','Welcome to the school, Sun Wukong. The broom is still yours.']
   ]},
  // The riddle. He says nothing about it afterwards: working it out is the quest.
  taps:{title:'Three taps',lingtai:true,
   stage(r){const o=r.land.route.offers[6];return {x:o.x,y:o.y,hero:{x:-56,y:8},red:0,seal:0,shake:0,actors:{master:folk('master',0,0,true)}}},
   steps:[
    ['act',.4,()=>{}],
    ['say','subhuti','subhuti','I could teach you to read the stars. Or to sit still for a year. Which will you have?'],
    ['say','hero','hero','Would I live forever?'],
    ['say','subhuti','subhuti','No.'],
    ['say','hero','hero_angry','Then I won’t learn either one.'],
    ['say','subhuti','subhuti_stern','You won’t learn this. You won’t learn that. What are you waiting for, monkey?'],
    ['act',2.4,(k,s)=>{const m=s.actors.master,n=Math.min(2,Math.floor(k*3)),q=k*3-n;m.x=mix(0,-26,ease(Math.min(1,k*4)));m.y=mix(0,4,ease(Math.min(1,k*4)));s.knock=k<1?{n,q}:null;s.shake=q>.5&&q<.62&&k<1?5:0}],
    ['say','pupil','shocked','He hit him on the head! Three times!'],
    ['act',2.6,(k,s)=>{const m=s.actors.master;m.art='leaving';m.x=mix(-26,0,ease(span(k,0,.25)));m.y=mix(4,-78,ease(span(k,.15,.8)));m.a=1-span(k,.8,.95);if(k>.95&&job.r.ling)job.r.ling.shut=true;s.shake=k>.95&&k<1?4:0}],
    ['say','pupil','shocked','He went in without a word and shut the main door. Now you’ve done it. He is furious.'],
    ['say','hero','hero','Then why did he look so pleased?']
   ]},
  lesson:{title:'The secret lesson',lingtai:true,
   stage(){const o=LingtaiQuests.MASTER;return {x:o.x,y:o.y,hero:{x:0,y:44},red:0,seal:0,shake:0,actors:{master:folk('teach',0,-34)}}},
   steps:[
    ['act',.6,()=>{}],
    ['say','subhuti','subhuti_stern','It is the middle of the night. Why are you not in bed?'],
    ['say','hero','hero','You told me to come. Three taps, the third watch. Hands behind your back, the back gate.'],
    ['say','subhuti','subhuti','Nobody else saw it. Sit down. What I say now is for you alone.'],
    ['act',2.2,(k,s)=>{s.glow=Math.sin(k*Math.PI)}],
    ['say','subhuti','subhuti','The hawk was one shape. There are seventy-one more. And your little cloud can cross the sea in one leap.'],
    ['say','subhuti','subhuti','Now pluck a hair and blow on it. Every hair on your body can be you.'],
    ['say','hero','hero','And living forever?'],
    ['say','subhuti','subhuti_stern','That too. Heaven will not like it. So learn to hide before you learn to boast.']
   ]},
  // He shows off, and is sent home.
  farewell:{title:'Never say my name',lingtai:true,
   stage(){const o=LingtaiQuests.COURT;return {x:o.x,y:o.y,hero:{x:0,y:20},heroHide:true,red:0,seal:0,shake:0,actors:{
    pine:{x:0,y:40,draw:(g,x,y)=>lingtai.thing(g,'tree',x,y,.62)},one:folk('cheer',-104,6),two:folk('clap',108,-22,true),three:folk('clap',-66,-44),four:fighter(92,58,true,'LOW'),master:{...folk('master',20,-190,false),a:0}}}},
   steps:[
    ['say','pupil','proud','Go on then. Show us one of your seventy-two. Can you be a pine tree?'],
    ['act',1.8,(k,s)=>{s.claps=k;for(const n of ['one','two','three'])s.actors[n].hop=Math.abs(Math.sin(k*14))*6}],
    ['act',1.1,(k,s)=>{s.claps=0;const a=s.actors.master,q=ease(k);a.a=Math.min(1,k*3);a.y=mix(-150,-46,q);a.x=mix(20,34,q);for(const n of ['one','two','three'])s.actors[n].art='stand'}],
    ['say','subhuti','subhuti_stern','Is that what I taught you it for? Applause?'],
    ['act',.9,(k,s)=>{s.puff=k<1?k:0;if(k>.35){s.heroHide=false;s.actors.pine.a=0}}],
    ['say','hero','hero_scared','Master, they asked to see it.'],
    ['say','subhuti','subhuti_stern','And tomorrow they will ask how it is done. Go home, Wukong.'],
    ['say','hero','hero_sad','I still owe you everything.'],
    ['say','subhuti','subhuti_bye','Then owe me this. Whatever trouble you make, never say who taught you.'],
    ['act',1.4,(k,s)=>{const a=s.actors.master,q=ease(k);a.y=mix(-46,-170,q);a.a=1-span(k,.6,1)}],
    ['say','hero','hero','I won’t say it. I swear.'],
    ['say','hero','hero_belt','You never said anything about writing it on my belt.']
   ]},
  // He comes home to an empty cave, and the view goes straight on to the burnt village (next).
  empty:{title:'The empty cave',next:'ruins',
   due:r=>story(r)&&r.wave===8&&!has(108)&&!r.subzone&&!!r.land.wild,
   stage:r=>({...pool(r,{scout:{troop:'scout',x:130,y:330,a:0}}),hour:DUSK}),
   steps:[
    ['act',1.1,k=>{run.face=k<.35?1:k<.7?-1:1}],
    ['say','hero','hero','I’m back! Little ones, come out! Where is everyone?'],
    ['act',1,(k,s)=>{const a=s.actors.scout;a.a=Math.min(1,k*4);amble(a,130,330,-18,300,k)}],
    ['say','scout','scout','You said you would be back before anyone knew.'],
    ['say','scout','scout_sad','Havoc knew. He came while you were gone. He took nearly all of them.'],
    ['say','hero','hero_scared','And the village?'],
    ['act',.8,()=>{}]
   ]},
  // Slow and quiet on purpose. If he skipped the cave scene, this plays when he walks into the village.
  ruins:{title:'What is left',
   due:r=>story(r)&&r.wave===8&&!r.subzone&&!!r.land.wild&&seen('empty')&&near(r,r.land.wild.village,VILLAGE_NEAR),
   stage:r=>village(r,{x:-800,y:62},{pale:{troop:'pale',x:-226,y:172,a:0},scout:{troop:'scout',x:-420,y:66,a:0}},{hour:DUSK,fires:[[-695,-78,150],[-672,-62,95]]}),
   steps:[
    ['act',4,(k,s)=>stroll(s,-800,62,-470,62,k)],
    ['say','hero','hero_sad','They stayed because they were happy here.'],
    ['act',3.6,(k,s)=>stroll(s,-470,62,-170,30,k)],
    ['act',1.3,(k,s)=>{const a=s.actors.pale;a.a=Math.min(1,k*3);a.special=k<.45;amble(a,-226,172,-108,78,span(k,.45,1))}],
    ['say','pale','pale_scared','Is he gone?'],
    ['say','hero','hero','He is gone. It’s only me. Who else is left?'],
    ['say','pale','pale','A few of us hid. Elder Gibbon stood in the road so we could run.'],
    ['act',1.8,()=>{}],
    ['say','hero','hero_sad','I told them no one here would ever be taken again.'],
    ['act',1.2,(k,s)=>{const a=s.actors.scout;a.a=Math.min(1,k*4);amble(a,-420,66,-246,44,k)}],
    ['say','scout','scout_urgent','They went north. Keep low. His guards are everywhere.'],
    ['say','hero','hero_angry','Stay hidden. I will bring back every one of them.']
   ]},
  // The end of quest 9: a look along Havoc's snow camp. The view slides over the yards, with nobody seen talking.
  camp:{title:'His winter camp',
   stage(r){const n=r.land.nodes[9];SnowCamp.kit.load();SnowCamp.setup(r.land);return {x:n.x,y:n.y,hero:{x:-1790,y:-70},heroHide:true,red:0,seal:0,shake:0,actors:{},from:n.x-1790,to:n.x-760}},
   steps:[
    ['act',1.6,(k,s)=>{run.px=mix(s.from,s.to,ease(k)*.18)}],
    ['say','elder','elder_talk','There. His winter camp.'],
    ['act',3.4,(k,s)=>{run.px=mix(s.from,s.to,.18+.82*ease(k))}],
    ['say','hero','hero','That is a lot of fence for one demon.'],
    ['say','elder','elder','Do not count the fences. Count the cages. Everyone he took is in there.'],
    ['say','hero','hero_angry','Then I will open every one.']
   ]},
  // The last fight with Havoc, before and after.
  rematch:{title:'Havoc again',
   due:r=>story(r)&&r.wave===9&&!r.subzone&&!!r.land.wild&&near(r,r.land.nodes[9],330),
   stage(r){const o=r.land.nodes[9];return {x:o.x,y:o.y,hide:o,hero:{x:0,y:128},red:0,seal:0,shake:0,actors:{havoc:{x:0,y:-4,row:0,col:0}}}},
   steps:[
    ['act',.8,()=>{}],
    ['say','havoc','havoc_rest','The stone monkey. Did you find a way to live forever?'],
    ['say','hero','hero_angry','I found a name. Sun Wukong. Remember it.'],
    ['say','havoc','havoc_rest','You have no armour and no weapon.'],
    ['say','hero','hero_angry','I will borrow yours.'],
    ['act',.9,(k,s)=>{const h=s.actors.havoc;h.row=k>.2?1:0;h.col=k>.2?1:0;s.red=span(k,0,.6)*.26;s.shake=k>.2?(1-k)*8:0}]
   ]},
  // ---- In the middle of a fight: nobody leaves the arena, the fight just holds its breath ----
  ridgerage:{title:'No more games',here:true,stage:part,
   steps:[
    ['act',.7,(k,s)=>fallBack(k,s)],
    ['say','havoc','havoc_rest','You cracked my armour. A pebble cracked my armour!'],
    ['say','hero','hero_angry','Let the little ones go.'],
    ['say','havoc','havoc_roar','Let them go? Until now I was only playing!'],
    ['act',.9,(k,s)=>swell(k,s)]
   ]},
  rage:{title:'He bleeds',here:true,stage:part,
   steps:[
    ['act',.7,(k,s)=>fallBack(k,s)],
    ['say','havoc','havoc_rest','Blood. Mine?'],
    ['say','hero','hero_angry','You bleed like everyone else.'],
    ['say','havoc','havoc_roar','I am the storm that ate this mountain. Now it eats you!'],
    ['act',.9,(k,s)=>swell(k,s)]
   ]},
  // In the novel Wukong takes Havoc's own broadsword and kills him with it.
  fall:{title:'His own blade',here:true,
   stage(r,f){const a=f.hv.face,o=getCampArena(r)||f,mid=inRing(r,{x:f.x,y:Math.min(f.y,o.y-20)},.4)
    return {red:.14,shake:0,f,from:{x:r.x,y:r.y},to:{x:mid.x+a*58,y:mid.y+84},king0:{x:f.x,y:f.y},king:mid,a}},
   steps:[
    ['act',.8,(k,s)=>{const r=job.r,q=ease(k);r.x=mix(s.from.x,s.to.x,q);r.y=mix(s.from.y,s.to.y,q);s.f.x=mix(s.king0.x,s.king.x,q);s.f.y=mix(s.king0.y,s.king.y,q);r.walk=k<1?1:0;r.face=-s.a;s.zoom=q}],
    ['say','havoc','havoc_beaten','Beaten. By a thing that hatched from a rock.'],
    ['say','hero','hero_angry','You burned my home. You put chains on children.'],
    ['say','havoc','havoc_beaten','Then finish it, monkey. With what? Your bare hands?'],
    ['act',.7,(k,s)=>{s.f.hv.taken=true;s.blade=ease(k)}],
    ['say','hero','hero_angry','I told you I would borrow yours.'],
    ['act',1.5,(k,s)=>{
     const r=job.r,h=s.f.hv,q=span(k,0,.3)
     r.punch={a:Math.atan2(s.f.y-r.y,s.f.x-r.x),heavy:true,t:HEAVY_TIME*span(k,0,.45)*.98,hit:true};r.face=-s.a
     s.swing=k<.7?Math.min(.99,q):1;s.cut=span(k,.26,.6);s.shake=k>.28&&k<.6?7:0;s.red=.14+.22*span(k,.28,.34)*(1-span(k,.5,1))
     if(k>.3)h.t=HavocBoss.KNEES+span(k,.3,.85)*1.1
     s.zoom=1-ease(span(k,.7,1));if(k>=1){r.punch=null;s.red=.1}
    }]
   ]},
  troop:{title:'Home again',
   stage(r){const o=r.land.nodes[9];return {x:o.x,y:o.y,hero:{x:0,y:112},red:.1,seal:0,shake:0,actors:{havoc:{x:0,y:-4,sheet:'havoc3',row:3,col:2},blade:{x:17,y:113},elder:{x:176,y:150,a:0,flip:true},kidA:{art:'kidA_run',x:-190,y:90,a:0},kidB:{art:'kidB_run',x:-190,y:130,a:0}}}},
   steps:[
    ['act',1.8,(k,s)=>{vanish(s,k)}],
    ['act',1.2,(k,s)=>{const a=s.actors;for(const n of ['kidA','kidB','elder'])a[n].a=Math.min(1,k*4);runTo(a.kidA,'kidA',-190,90,-50,104,k);runTo(a.kidB,'kidB',-190,130,-84,130,span(k,.1,1));a.elder.x=mix(176,90,ease(k));a.elder.y=mix(150,118,ease(k))}],
    ['say','kid','kid_happy','You came back!'],
    ['say','hero','hero','I left you with no guard. That will not happen again.'],
    ['say','elder','elder_talk','Then we need weapons, my king. And so do you. That blade is too light for you already.'],
    ['say','elder','elder_kind','There is a river under our bridge. The old ones say it runs to a dragon’s palace.']
   ]}
 }
 const near=(r,p,d)=>Math.hypot(r.px-p.x,r.py-p.y)<d
 const walking=r=>!!r.travel&&!r.travel.full&&!r.subzone&&!r.hall
 const story=r=>!r.fighter&&(db.wins===0||!!mountainReplay?.scenes)&&!!r.land.route&&!!r.travel&&!r.travel.full&&!r.hall&&!r.trial&&!r.companion
 // A fighter of the scene goes from one place to another, looking at Wukong.
 function stand(o,x0,y0,x1,y1,k,r){const g=o.g,q=ease(k);g.x=mix(x0,x1,q);g.y=mix(y0,y1,q);g.moving=k<1?1:0;g.gait=k*12;g.faceAngle=Math.atan2(r.y-g.y,r.x-g.x);look(g,r);g.release=0;g.plan=null;g.flash=0}
 const look=(g,r)=>{if(g.anim)g.anim.face=g.x>r.x?-1:1}
 // The half of his soul that left: himself, pale as jade and see-through.
 let mist=null
 function spirit(g,x,y,q,t){
  if(q.a<=0)return
  mist||=SeaMemory.canvas();const W=120,K=3;mist.width=mist.height=W*K
  const m=mist.getContext('2d');m.scale(K,K)
  WukongForms.draw(m,{...job.r,x:W/2,y:W*.68,travel:null,foes:null,aloft:true,hp:stats.hp,walk:q.walk||0,heading:0,face:1,time:t},formStage,stats.hp)
  m.globalCompositeOperation='source-atop';m.fillStyle='rgba(214,255,240,.6)';m.fillRect(0,0,W,W)
  const l=g.createRadialGradient(x,y-6,4,x,y-6,58);l.addColorStop(0,'#e6fff4e0');l.addColorStop(.45,'#b8ffe070');l.addColorStop(1,'#c8ffe800')
  g.save();g.globalAlpha=q.a;g.fillStyle=l;g.fillRect(x-58,y-64,116,116);g.globalAlpha=q.a*.95;g.drawImage(mist,x-W/2,y-W*.68+Math.sin(t*2.6)*2,W,W);g.restore()
 }
 const chime=n=>{try{ArenaMist.playSFX(n)}catch{}}
 const pool=(r,actors)=>({x:r.land.wild.falls.x,y:r.land.wild.falls.y,hero:{x:-74,y:278},red:0,seal:0,shake:0,actors})   // on the bank, clear of the pool and the stream
 // The village scenes: places are measured from the middle of the square. The big tree fills x -75 to 75, y -60 to 92.
 const village=(r,hero,actors,more)=>({x:r.land.wild.village.x,y:r.land.wild.village.y,hero,red:0,seal:0,shake:0,actors,...more})
 // One of the troop walks from one place to another. Wukong himself strolls the same way.
 function amble(a,x0,y0,x1,y1,k){a.x=mix(x0,x1,k);a.y=mix(y0,y1,k);a.left=x1<x0;a.walk=k>0&&k<1?1+k*Math.hypot(x1-x0,y1-y0)/9:0}
 function stroll(s,x0,y0,x1,y1,k){const r=job.r;r.px=s.x+mix(x0,x1,k);r.py=s.y+mix(y0,y1,k);r.face=x1<x0?-1:1;r.walk=k<1?1+k*Math.hypot(x1-x0,y1-y0)/9:0}
 const hop=(a,k,n)=>{a.hop=Math.abs(Math.sin(k*Math.PI*n))*11}
 // Fights: keep a spot inside the ring.
 function inRing(r,p,part=.86){
  const o=getCampArena(r);if(!o)return p
  const d=Math.hypot(p.x-o.x,p.y-o.y),m=o.r*part
  return d>m?{x:o.x+(p.x-o.x)*m/d,y:o.y+(p.y-o.y)*m/d}:p
 }
 // The view is fixed on the ring, so the last blow drives them to its middle: Havoc above, Wukong below,
 // both clear of the text box.
 function part(r,f){
  const side=f.x<r.x?-1:1,o=getCampArena(r)||r,king={x:o.x+side*26,y:o.y-66}
  const to={x:o.x-side*4,y:o.y+38},mid={x:(king.x+to.x)/2,y:(king.y+to.y)/2}
  // His guards back off to both sides.
  const guards=r.foes.filter(g=>g!==f).map((g,i)=>({g,x0:g.x,y0:g.y,...inRing(r,{x:mid.x+(i%2?1:-1)*(96+(i>>1)%2*26),y:mid.y-46+(i>>1)*40})}))
  return {red:0,shake:0,f,from:{x:r.x,y:r.y},to,king0:{x:f.x,y:f.y},king,guards}
 }
 function fallBack(k,s){
  const r=job.r,f=s.f,h=f.hv,q=1-(1-k)**3
  r.x=mix(s.from.x,s.to.x,q);r.y=mix(s.from.y,s.to.y,q);f.x=mix(s.king0.x,s.king.x,q);f.y=mix(s.king0.y,s.king.y,q)
  for(const o of s.guards){o.g.x=mix(o.x0,o.x,q);o.g.y=mix(o.y0,o.y,q)}
  s.zoom=ease(k)
  r.face=f.x<r.x?-1:1;h.face=-r.face;h.state='stagger';h.t=k*.55;s.shake=(1-k)*5
 }
 // He gets up and the wind rises. The fight's own roar comes straight after.
 function swell(k,s){const h=s.f.hv;h.state='idle';h.t=0;s.zoom=1-ease(span(k,.55,1));s.wind=.15+k*.35;s.red=span(k,0,.7)*.3;s.shake=k*7}
 // A little monkey runs from one place to another, then sits.
 function runTo(a,kid,x0,y0,x1,y1,k,stand){
  const q=ease(k);a.art=kid+(k>0&&k<1?'_run':stand&&k>=1?'_sit':k>=1?'_sit':a.art.slice(4));a.x=mix(x0,x1,q);a.y=mix(y0,y1,q);a.left=x1<x0;a.hop=k<1?Math.abs(Math.sin(k*18))*5:0
 }
 // Somebody from the school (lingtai.js), and the top pupil in one of his fight poses.
 const folk=(art,x,y,flip)=>({art,x,y,draw(g,u,v){lingtai.person(g,this.art,u,v-(this.hop||0),flip)}})
 const fighter=(x,y,flip,pose='STAND')=>({x,y,pose,draw(g,u,v){PupilFight.stand(g,u,v,this.pose,flip)}})
 // Havoc turns to dark wind and is gone.
 function vanish(s,k){const h=s.actors.havoc;h.a=1-span(k,.35,.85);h.lift=ease(span(k,.25,1))*90;h.wind=k<1?k:0;s.red=(1-k)*.12;s.shake=k>.2&&k<.8?4:0}

 // ---- Text box ----
 let el,job=null
 function build(){
  for(const n in EXTRA)if(!extra[n]&&run&&EXTRA[n][2](run)){extra[n]=SeaMemory.image();extra[n].src=EXTRA[n][0]}
  if(el)return
  if(!faces.src){faces.src='art/story-faces.webp';kids.src='art/story-kids.webp'}
  el=document.createElement('div');el.id='storyScene';el.hidden=true
  el.innerHTML='<canvas aria-hidden="true"></canvas><div class="ssBox" aria-live="polite"><b></b><p></p><i aria-hidden="true"></i></div><button type="button" class="ssSkip">Skip</button><div class="ssMist"></div><div class="ssBlack"></div>'
  document.body.append(el)
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!e.target.closest('.ssSkip'))next()})
  for(const t of ['touchstart','touchmove','pointermove','pointerup'])el.addEventListener(t,e=>{if(t==='touchstart'&&e.target.closest('.ssSkip'))return;e.stopPropagation();if(t==='touchmove')e.preventDefault()},{passive:false})
  el.querySelector('.ssSkip').onclick=e=>{e.stopPropagation();end()}
 }
 addEventListener('keydown',e=>{
  if(!job)return
  e.stopImmediatePropagation()
  if(e.key==='Escape')end();else if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();next()}
 },true)
 function face(name,who){
  const form=who==='hero'&&own?.naturalWidth?FORMS[formStage]:null,more=EXTRA[who],pic=form?own:more?extra[who]:faces
  const cv=el.querySelector('canvas'),box=form?name==='hero_belt'&&form[2]||form[1]:more?more[1][name]||more[1]:FACES[name]||FACES.hero,left=who==='hero',dpr=Math.min(3,devicePixelRatio||1)
  const h=Math.round(Math.max(120,innerHeight*(innerHeight<520?1.7:1)*FACE[who])*(box[4]||1)),w=Math.round(h*box[2]/box[3])
  cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px'
  const g=cv.getContext('2d');g.imageSmoothingQuality='high'
  if(!left&&!TURNED.has(who)){g.translate(cv.width,0);g.scale(-1,1)}   // people on the right look left
  if(pic.naturalWidth)g.drawImage(pic,...box.slice(0,4),0,0,cv.width,cv.height)
  cv.className=left?'left':'right'
  if(job.who!==who){cv.style.animation='none';void cv.offsetWidth;cv.style.animation=''}
  job.who=who
 }

 // ---- Playing ----
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 // then: what follows it. must: it follows even if the player leaves halfway, for scenes that hold up a quest.
 // foe: only for a scene in the middle of a fight, the one it is about.
 function play(id,then,must,foe){
  const r=run,scene=SCENES[id]
  if(job||film||!scene||!r?.land?.route||(scene.here?r.travel||!foe:!r.travel)||(scene.zone||scene.lingtai?r.subzone!==(scene.zone||'lingtai'):!r.land.wild))return false
  build()
  const form=FORMS[formStage]?.[0]
  if(!form)own=null;else if(own?.form!==form){own=SeaMemory.image();own.form=form;own.src=''}
  if(form)own.src=WukongForms.talk(formStage,id==='farewell'?1:undefined)
  job={id,r,then,must,scene,bonus:r.land.tileBonus,home:{px:r.px,py:r.py,face:r.face,auto:r.travel?.auto},stage:scene.stage(r,foe),i:-1,t:0,phase:'in',black:0,letters:0,text:'',who:'',tapped:0}
  if(job.stage.leave)Object.assign(job.home,job.stage.leave)   // where he stands afterwards
  if(scene.here){
   // Whatever was in the air is gone. Taps from the fight must not skip the first line.
   for(const n of ['punch','pop','callout','slashFX','dodge','dodgeTrail','hitAnim','tapQueued'])r[n]=null
   r.swing=r.charging=r.hurt=0;r.pending=r.chase=false;r.hazards=[];combatTouch=null;job.phase='load'
   if(foe.hv){for(const s of foe.hv.shots)s.on=false;foe.hv.puff=null}
   foe.flash=0
  }else r.travel.auto=false
  if(scene.stays){
   r.land.tileBonus=Math.max(r.land.tileBonus||0,16)   // room for the ground at both ends of a flight
   const s=job.stage;if(Math.hypot(r.px-s.x,r.py-s.y)<900)Object.assign(job.home,{px:s.x,py:s.y,face:-1})
  }
  if(scene.dark)job.black=1   // it follows a scene that ended in the dark
  active=false;keys.clear();drag=null;r.walk=0;deck()
  document.body.classList.add('storyOn');el.hidden=false;el.classList.remove('talk')
  if(job.stage.hide){job.pack=job.stage.hide.pack;job.stage.hide.pack=[]}
  last=performance.now();job.last=last;requestAnimationFrame(tick)
  return true
 }
 function place(p){const r=job.r;r.px=p.px;r.py=p.py;r.lastStepX=r.lastStepY=null}
 // Paint the ground under the black screen, a few milliseconds per frame. True when nothing is missing.
 function ground(){
  const r=job.r,m=r.land,cy=gameHUD.center(),began=performance.now()
  if(r.den||r.room)return true
  for(let j=Math.floor((r.py-cy)/512);j*512<r.py-cy+gameHUD.height;j++)for(let i=Math.floor((r.px-200-gameHUD.wing)/512);i*512<r.px+200+gameHUD.wing;i++){
   const k=i+','+j;if(m.tiles.has(k))continue
   if(performance.now()-began>20)return false
   if(m.tiles.size>=(m.cacheLimit||20)+(m.tileBonus||0)){const old=m.tiles.keys().next().value;m.tiles.get(old).width=0;m.tiles.delete(old)}
   m.tiles.set(k,m.render(i*512,j*512))
  }
  return true
 }
 // Paints the ground of the next flight a little at a time while people talk, so the cloud is short.
 function lookAhead(ms){
  const j=job,m=j.r.land;if(!j.scene.stays||!m.paintTile)return true
  const began=performance.now()
  do{
   if(j.tile){const q=j.tile.it.next();if(q.done){if(!m.tiles.has(j.tile.key))m.tiles.set(j.tile.key,q.value);j.tile=null}continue}
   const f=j.scene.steps.slice(Math.max(0,j.i)).find(q=>q[0]==='fly');if(!f)return true
   const key=missing(f);if(!key)return true
   if(m.tiles.size>=(m.cacheLimit||20)+8&&!forget(f))return false
   const [i,n]=key.split(',').map(Number);j.tile={key,it:m.paintTile(i*512,n*512)}
  }while(performance.now()-began<ms)
  return false
 }
 function needed(f){
  const p=job.stage.spots[f[1]],cy=gameHUD.center(),m=job.r.land,back=calm()?0:FLY_FAR
  const x0=Math.min(p.x,p.x-f[2]*back),x1=Math.max(p.x,p.x-f[2]*back),y0=Math.min(p.y,p.y-f[3]*back),y1=Math.max(p.y,p.y-f[3]*back)
  const need=[]
  for(let n=Math.floor((y0-cy)/512);n*512<y1-cy+gameHUD.height;n++)for(let i=Math.floor((x0-200-gameHUD.wing)/512);i*512<x1+200+gameHUD.wing;i++)need.push(i+','+n)
  return need
 }
 const missing=f=>needed(f).find(k=>!job.r.land.tiles.has(k))
 // Memory for the ground is full: let go of the piece seen longest ago, but none this flight needs.
 // Without this the cloud waited forever for ground that had no room (v151 and before, every new player).
 function forget(f){
  const tiles=job.r.land.tiles,need=new Set(needed(f))
  for(const [k,tile] of tiles)if(!need.has(k)){tile.width=0;tiles.delete(k);return true}
  return false
 }
 // One flight: off through the cloud, wait there until the ground is painted, then glide in.
 function fly(f,dt){
  const r=job.r,s=job.stage,to=s.spots[f[1]],far=calm()?0:FLY_FAR,g=job.flight||={k:0,x:r.px,y:r.py,part:0}
  if(g.part===0){
   s.heroHide=true;s.actors.me={x:0,y:0,me:true}
   g.k=Math.min(1,g.k+dt/FLY_OUT);r.px=g.x+f[2]*far*g.k*g.k;r.py=g.y+f[3]*far*g.k*g.k;job.mist=ease(span(g.k,.35,1))
   if(g.k>=1)g.part=1
  }else if(g.part===1){
   if(!lookAhead(24)&&(g.wait=(g.wait||0)+dt)<CLOUD_MAX)return   // what is still missing is painted on arrival
   g.part=2;g.k=0;r.px=to.x-f[2]*far;r.py=to.y-f[3]*far
  }else{
   g.k=Math.min(1,g.k+dt/FLY_IN);const q=(1-g.k)**2;r.px=to.x-f[2]*far*q;r.py=to.y-f[3]*far*q;job.mist=1-ease(span(g.k,0,.6))
   if(g.k>=1){job.flight=null;job.mist=0;if(f[1]==='home'){s.heroHide=false;delete s.actors.me}step1()}
  }
 }
 function step1(){   // the next line or action
  job.i++;job.t=0
  const s=job.scene.steps[job.i]
  if(!s){end(true);return}
  if(s[0]!=='say'){el.classList.remove('talk');job.who='';return}
  if(job.scene.here)job.tapped=performance.now()+(job.i<2?350:0)
  job.text=typeof s[3]==='function'?s[3]():s[3];job.letters=calm()?1e9:0
  face(s[2],s[1])
  const box=el.querySelector('.ssBox');box.className='ssBox '+(s[1]==='hero'?'left':'right')
  box.querySelector('b').textContent=NAMES[s[1]]();write()
  el.classList.add('talk')
 }
 // The whole line is laid out from the start, so words never jump to the next row while typing.
 function write(){
  const p=el.querySelector('.ssBox p'),n=Math.min(job.text.length,Math.floor(job.letters)),rest=document.createElement('span')
  if(p.dataset.n===n+job.text)return
  p.dataset.n=n+job.text;rest.textContent=job.text.slice(n);p.replaceChildren(job.text.slice(0,n),rest)
  el.classList.toggle('done',n>=job.text.length)
 }
 function next(){
  if(!job||job.phase!=='play')return
  const now=performance.now();if(now-job.tapped<TAP_GAP)return
  job.tapped=now
  const s=job.scene.steps[job.i]
  if(s[0]==='fly')return
  if(s[0]==='act'){if(!job.scene.here)job.t=s[1];return}
  if(job.letters<job.text.length){job.letters=1e9;write();return}
  step1()
 }
 // Under the black screen: straight on to the next scene, without a look at the game in between.
 function cutTo(id){
  const r=job.r,hour=job.hour,scene=SCENES[id],s=scene.stage(r)
  Object.assign(job,{id,scene,stage:s,i:-1,t:0,phase:'load',who:'',on:null})
  if(s.hour!==undefined){job.hour=hour??mountainTime.hour;mountainTime.set(s.hour)}
  place({px:s.x+s.hero.x,py:s.y+s.hero.y});r.face=1;r.walk=0
 }
 function end(done){
  if(!job||job.phase==='out'||job.phase==='back')return
  if(done===true&&job.scene.next)job.on=job.scene.next
  job.phase='out';job.skipped=done!==true;el.classList.remove('talk')
  remember(job.id)
  if(job.scene.here)backToFight()
  job?.scene.after?.(job.r)
 }
 // The fight goes on from the same moment. startFight() would restart a camp fight.
 function backToFight(){
  const j=job,r=j.r;job=null
  r.punch=null;r.walk=0;r.inv=Math.max(r.inv||0,.6);if(r.message)r.notice=r.time+2.8
  document.body.classList.remove('storyOn');el.hidden=true;el.classList.remove('talk')
  active=true;last=performance.now();deck();focusHUD();j.then?.(j.skipped)
 }
 function close(resume){
  const j=job;job=null
  if(j?.scene.stays)j.r.land.tileBonus=j.bonus||0
  if(j?.pack)j.stage.hide.pack=j.pack
  if(j?.hour!==undefined)mountainTime.set(j.hour)
  if(j?.scene.here){document.body.classList.remove('storyOn');el.hidden=true;deck();return}
  if(j){j.r.px=j.home.px;j.r.py=j.home.py;j.r.face=j.home.face;j.r.lastStepX=j.r.lastStepY=null}
  document.body.classList.remove('storyOn');el.hidden=true;el.classList.remove('talk')
  if(!resume){deck();if(j?.must&&run===j.r)j.then?.();return}
  if(run===j.r){last=performance.now();if(j.then)deck();else{startFight();run.travel.auto=j.home.auto}}
  j.then?.()
 }
 function tick(now){
  if(!job)return
  const mine=job
  if(run!==job.r||$('game').hidden){close(false);return}
  const dt=Math.max(0,Math.min(.05,(now-job.last)/1000));job.last=now
  const r=job.r,s=job.stage
  r.time+=dt;r.fxTime=(r.fxTime||0)+dt;ArenaMist.tick(r,dt)
  if(job.phase==='in'){job.black+=dt/FADE;if(job.black>=1){job.black=1;job.phase='load';if(s.hour!==undefined){job.hour=mountainTime.hour;mountainTime.set(s.hour)}place({px:s.x+s.hero.x,py:s.y+s.hero.y});r.face=1}}
  else if(job.phase==='load'){if((job.scene.here||ground())&&faces.complete&&kids.complete&&(!own||own.complete)&&Object.values(extra).every(i=>i.complete)){job.phase='play';step1()}}
  else if(job.phase==='out'){job.black+=dt/FADE;if(job.black>=1&&job.on){cutTo(job.on)}else if(job.black>=1){job.black=1;job.phase='back';if(job.hour!==undefined){mountainTime.set(job.hour);job.hour=undefined}place(job.home)}}
  else if(job.phase==='back'){if(ground()){paintSafe();el.querySelector('.ssBlack').style.opacity=0;close(true);return}}
  else{
   job.black=Math.max(0,job.black-dt/FADE);job.t+=dt
   const q=job.scene.steps[job.i]
   if(q[0]==='act'){const k=Math.min(1,job.t/q[1]);q[2](k,s);if(k>=1)step1()}
   else if(q[0]==='fly')fly(q,dt)
   else{job.letters+=dt*LETTERS;write();lookAhead(5)}
   if(job!==mine)return   // over, or the next scene has already begun
  }
  el.querySelector('.ssBlack').style.opacity=Math.max(job.black,s.dark||0)
  el.querySelector('.ssMist').style.opacity=job.phase==='back'?0:job.mist||0
  if(job.black<1)paintSafe()
  requestAnimationFrame(tick)
 }
 function paintSafe(){
  try{
   const q=job?.scene.here&&!calm()?job.stage.shake:0
   // The view leans in on the two of them.
   const z=1+.4*(job?.scene.here&&job.stage.zoom||0),zy=gameHUD.center()-34
   c.save();if(z>1){c.translate(200,zy-34*job.stage.zoom);c.scale(z,z);c.translate(-200,-zy)}
   if(q)c.translate(Math.sin(job.r.time*70)*q*.5,Math.cos(job.r.time*57)*q*.5)
   try{paint()}finally{c.restore()}
  }catch(err){console.error('Story scene',err);if(job?.scene.here)end();else close(true)}
 }
 // Havoc's broadsword goes from the ground into Wukong's hand, up over the shoulder, then down.
 function holdBlade(f,r,k,q){
  const a=f.hv.face,up=q<.45?-ease(q/.45)*.9:mix(-.9,2,ease((q-.45)/.55)),x=mix(f.x+a*34,r.x-a*15,k),y=mix(f.y+40,r.y+2-(q>0&&q<1?14:0),k)
  if(!faces.naturalWidth)return
  c.save();c.translate(x,y);c.scale(-a,1);c.rotate(mix(1.4,0,k)+(q<1?up:0));c.drawImage(faces,592,45,253,335,-3,-50,39,52);c.restore()
 }
 // Over a fight that has stopped for a scene, in the arena's own coordinates.
 function drawHere(){
  const s=job.stage,r=job.r,f=s.f
  if(s.wind)wind(f.x,f.y+34,s.wind,r.time)
  if(s.band){   // the golden band glows and closes in on his head
   const y=r.y+25-WukongForms.HEIGHT[formStage]*.74,q=s.band,R=mix(64,13,ease(Math.min(1,q*1.3))),b=.75+.25*Math.sin(r.time*22),l=c.createRadialGradient(r.x,y,2,r.x,y,46)
   l.addColorStop(0,'#ffe28ad0');l.addColorStop(1,'#ff9a2000');c.save();c.globalCompositeOperation='screen';c.globalAlpha=b*Math.min(1,q*3);c.fillStyle=l;c.fillRect(r.x-46,y-46,92,92);c.restore()
   c.save();c.globalAlpha=q<1?.95*(1-span(q,.8,1)):0;c.strokeStyle='#ffd65a';c.lineWidth=3;c.beginPath();c.ellipse(r.x,y,R,R*.42,0,0,7);c.stroke();c.restore()
  }
  if(s.blade)holdBlade(f,r,s.blade,s.swing||0)
  if(s.cut>0&&s.cut<1){
   const q=s.cut,x=f.x,y=f.y-22,w=Math.sin(Math.PI*Math.min(1,q*1.2+.1))
   c.save();c.translate(x,y);c.scale(-s.a,1);c.rotate(.95);c.globalAlpha=1-q*q
   for(const [col,h] of [['#ff6a3a',13],['#fff6dc',6]]){c.fillStyle=col;c.beginPath();c.moveTo(-98,0);c.quadraticCurveTo(0,-h*w,98,0);c.quadraticCurveTo(0,h*w,-98,0);c.fill()}
   c.restore()
  }
 }

 // ---- Drawing on the map ----
 function drawActors(r){
  const s=job.stage,cy=gameHUD.center(),ox=s.x-r.px+200,oy=s.y-r.py+cy,t=r.time
  if(s.seal)seal(ox+(s.sealAt?.x||0),oy+(s.sealAt?.y||0),s.seal,t,s.crack,s.broken)
  if(s.glow){
   const g=c.createRadialGradient(200,cy-18,4,200,cy-18,120);g.addColorStop(0,'#ffe9a0');g.addColorStop(.4,'#ffcf5a88');g.addColorStop(1,'#ffcf5a00')
   c.save();c.globalAlpha=s.glow;c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(70,cy-148,260,260);c.restore()
  }
  // Firelight on the burning cabin and the ground before it.
  for(const [i,[fx,fy,R]] of (s.fires||[]).entries()){
   const x=ox+fx,y=oy+fy;if(x<-R-gameHUD.wing||x>400+R+gameHUD.wing)continue
   const g=c.createRadialGradient(x,y,6,x,y,R);g.addColorStop(0,'#ff9a3cb0');g.addColorStop(.45,'#ff6a2050');g.addColorStop(1,'#ff5a1000')
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=.85+.15*Math.sin(t*9+i*2)*Math.sin(t*5.3);c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2);c.restore()
  }
  if(s.lion)memory(r,s.lion,cy)
  for(const [n,a] of Object.entries(s.actors).sort((p,q)=>p[1].y-q[1].y)){
   const alpha=a.a??1;if(alpha<=0)continue
   const x=ox+a.x,y=oy+a.y
   c.save();c.globalAlpha=alpha
   if(a.draw){a.draw(c,x,y,t);c.restore();continue}
   if(a.me){c.restore();heroWas({...r,x,y});continue}
   if(n==='ball'){OpeningTrail.thing(c,'ball',x,y-(a.hop||0),22,a.turn||0);c.restore();continue}
   if(a.troop){Troop.draw(c,a.troop,x,y-(a.hop||0),{face:a.left?-1:1,walk:a.walk||0,special:a.special,time:t});c.restore();continue}
   if(n==='raft'){drawRaft({px:200,py:0,time:t},{x,y},0,a.y<20);c.restore();continue}
   if(n==='blade'){if(faces.naturalWidth){c.translate(x,y);c.drawImage(faces,592,45,253,335,-3,-50,39,52)}c.restore();continue}
   const [rx,ry]=SHADOW[n]||[14,6]
   c.fillStyle='#00000040';c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()
   if(n==='elder'||n==='fisher')folkBody(n,x,y,t,false,a.flip)
   else if(n==='subhuti'){const p=castPortrait(0,0);if(p)c.drawImage(p,x-37,y-70,74,74)}
   else if(n==='pine')sprite(c,'env_redpine',x,y,104)
   else if(n==='havoc'){
    const h=MobAnim.load(a.sheet||'havoc1')
    if(a.wind)wind(x,y,a.wind,t)
    if(h.ready){const k=(a.sheet?112*.97/291:112/291);c.translate(x+(a.row===3?10:0),y-(a.lift||0)-(a.hop||0)+Math.sin(t*2)*.8);c.scale(-1,1);c.drawImage(h.tile,a.col*h.frameW,a.row*h.frameH,h.frameW,h.frameH,-h.ax*k,-h.ay*k,h.frameW*k,h.frameH*k)}
   }else if(kids.naturalWidth){
    const b=KIDS[a.art],k=40/120*(a.size||1),up=(a.hop||0)
    if(a.ghost){const l=c.createRadialGradient(x,y-20-up,3,x,y-20-up,36);l.addColorStop(0,'#ff4a2ac8');l.addColorStop(1,'#7a001000');c.fillStyle=l;c.fillRect(x-36,y-56-up,72,72)}
    c.translate(x,y-up);if(a.left||x>200&&!a.art.endsWith('run'))c.scale(-1,1)
    c.drawImage(kids,...b,-b[2]*k/2,-b[3]*k,b[2]*k,b[3]*k)
   }
   c.restore()
  }
  if(s.knock&&s.knock.q>.45){const {n,q}=s.knock,u=(q-.45)/.55;c.save();c.globalAlpha=1-u;c.font='800 19px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#3a2410';c.fillStyle='#ffe59a';c.strokeText('Tok!',200+(n-1)*16,cy-62-u*18);c.fillText('Tok!',200+(n-1)*16,cy-62-u*18);c.restore()}
  if(s.splash){c.save();c.strokeStyle='#eafcff';c.lineWidth=2;for(let i=0;i<3;i++){const q=(s.splash*1.6-i*.2);if(q<=0||q>=1)continue;c.globalAlpha=(1-q)*.8;c.beginPath();c.ellipse(ox-6,oy+4,30+q*46,12+q*17,0,0,7);c.stroke()}c.restore()}
  if(s.puff){c.save();for(let i=0;i<11;i++){const q=s.puff,u=i*2.4;c.globalAlpha=Math.sin(q*Math.PI)*.85;c.fillStyle=i%2?'#f4efe0':'#dfe8d8';c.beginPath();c.arc(200+Math.cos(u)*(10+q*40),cy-14+Math.sin(u)*(12+q*26)-q*14,9+q*10+i%3*3,0,7);c.fill()}c.restore()}
  // The pupils stand out of view: only their clapping is seen.
  if(s.claps){c.save();c.font='800 17px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#3a2410';c.fillStyle='#ffe59a'
   CLAPS.forEach(([dx,dy,at,w])=>{const q=span(s.claps,at,at+.45);if(q<=0||q>=1)return;c.globalAlpha=Math.sin(q*Math.PI);c.strokeText(w,200+dx,cy+dy-q*14);c.fillText(w,200+dx,cy+dy-q*14)});c.restore()}
 }
 // The Jade Lion as the elder remembers him: the day goes dark and he stands over the square.
 function memory(r,q,cy){
  c.save();c.globalAlpha=q;c.fillStyle='rgba(3,20,18,.62)';c.fillRect(-gameHUD.wing-20,-20,gameHUD.width+40,gameHUD.height+40)
  const x=200,y=cy-120,g=c.createRadialGradient(x,y-40,10,x,y-40,190);g.addColorStop(0,'#6dffd08c');g.addColorStop(1,'#6dffd000');c.fillStyle=g;c.fillRect(x-190,y-230,380,380)
  c.globalAlpha=q*.94;c.translate(x,y+(1-q)*30);c.scale(1.9,1.9);drawJadeLion(s0,{...r,x:-60,y:0});c.restore()
 }
 const s0={jade:true,region:0,slot:1,boss:true,cycle:0,role:'charge',seed:0,x:0,y:0,t:1,max:1,hp:1,release:0}
 const SHADOW={havoc:[34,9],elder:[24,6],fisher:[24,6],subhuti:[24,6],pine:[24,8]}
 const CLAPS=[[-118,-40,0,'Clap!'],[112,-74,.12,'Clap!'],[-84,-116,.27,'Clap clap!'],[124,6,.4,'Again!'],[-124,24,.52,'Clap!']]
 function wind(x,y,q,t){
  c.save();c.lineCap='round'
  for(let i=0;i<9;i++){const h=i*13,w=30+Math.sin(i*1.7)*9+q*22;c.globalAlpha=Math.sin(q*Math.PI)*.8;c.strokeStyle=i%3?'#1a0d12':'#8c2018';c.lineWidth=4-i%3;c.beginPath();c.ellipse(x,y-h-q*20,w,w*.3,0,t*7+i,t*7+i+3.6);c.stroke()}
  c.restore()
 }
 // Havoc's spell looks the same here as on the real bridges.
 const seal=(x,y,q,t,crack=0,broken=0)=>BridgeSeal.scene(c,x,y,q,t,crack,broken)
 // ---- Films: Hayden's painted scrolls, with captions under them ----
 // focus: [second, how far across the picture to look], for upright phones, where the film is enlarged.
 // lines: [second it appears, words]. The sound follows Settings > Music and wind.
 const FILMS={
  birth:{src:'art/film/birth.mp4',focus:[[0,.4],[1.2,.72],[2.6,.62],[3.9,.62],[5,.68],[6.3,.5],[7.5,.4]],lines:[[.2,'High on Flower-Fruit Mountain sat a stone that drank the light of the sun and moon.'],[3.1,'One day it split open.'],[5.2,'Out climbed a monkey, wild and alone, who knew no master.']]},
  raid:{src:'art/film/raid.mp4',focus:[[0,.35],[1.6,.5],[3.2,.62],[4.8,.62],[6.4,.75],[8,.45],[9.5,.45]],lines:[[.2,'Seven years he slept in the master’s halls, and dreamed of home.'],[2.7,'Then the master said: go.'],[4.6,'But the mountain was already burning.'],[7.3,'The bell rang. Only a few got away.']]},
  peach:{src:'art/film/peach.mp4',focus:[[0,.6],[2.4,.55],[4,.8],[5.6,.55],[7.2,.4],[9.5,.6]],lines:[[.2,'East of the hills the peach trees never stop blooming.'],[3.4,'Bandits in red sashes hold the gate.'],[7.4,'They came for the peaches. They stayed for the mountain.']]},
  bamboo:{src:'art/film/bamboo.mp4',focus:[[0,.3],[1.6,.5],[4,.75],[5.4,.6],[6.6,.7],[8,.5]],lines:[[.2,'Beyond the river the bamboo hides everything.'],[3.8,'Havoc’s soldiers wait in the mist.'],[6.6,'And far off, something hums. It has been waiting for a hand.']]}
 }
 let film=null
 function showFilm(id,then,must){
  const f=FILMS[id];if(film||job||!f)return false
  const box=document.createElement('div');box.id='storyFilm'
  box.innerHTML='<div class="sfPlay"><video playsinline preload="auto"></video><p aria-live="polite"></p></div><button type="button" class="ssSkip">Skip</button>'
  const v=box.querySelector('video'),p=box.querySelector('p');let shown=-1,over=false
  function finish(){
   if(over)return;over=true
   remember(id)
   removeEventListener('hashchange',leave);clearTimeout(slow);v.pause();v.removeAttribute('src');v.load();film=null
   box.classList.add('gone');setTimeout(()=>box.remove(),350)
   then?.()
  }
  const leave=()=>{if(!must)then=null;finish()}
  // No signal: don't leave the player looking at an empty scroll.
  const slow=setTimeout(()=>{if(v.readyState<2)finish()},6000)
  v.ontimeupdate=()=>{const i=f.lines.findLastIndex(l=>v.currentTime>=l[0]);if(i!==shown){shown=i;p.classList.remove('in');void p.offsetWidth;p.textContent=f.lines[i]?.[1]||'';p.classList.add('in')}}
  // Follow the action: object-position 0% shows the left of the film, 100% the right.
  ;(function pan(){
   if(over)return
   const t=v.currentTime,list=f.focus,i=list.findLastIndex(q=>t>=q[0]),a=list[Math.max(0,i)],b=list[i+1]||a
   const at=mix(a[1],b[1],b===a?0:ease((t-a[0])/(b[0]-a[0]))),seen=Math.min(1,v.clientWidth/(v.clientHeight*16/9||1))
   v.style.objectPosition=(seen<1?Math.max(0,Math.min(1,(at-seen/2)/(1-seen)))*100:50)+'% 50%'
   requestAnimationFrame(pan)
  })()
  v.onended=()=>setTimeout(finish,700);v.onerror=finish
  box.querySelector('.ssSkip').onclick=finish
  for(const t of ['pointerdown','touchmove'])box.addEventListener(t,e=>{e.stopPropagation();if(t==='touchmove')e.preventDefault()},{passive:false})
  addEventListener('hashchange',leave);document.body.append(box);film=box
  v.muted=!(window.GameMusic?.on()??true);v.poster=f.src.replace('.mp4','-first.webp')   // its first picture, so the scroll is never empty while the film loads
  v.src=f.src
  v.play().catch(()=>{v.muted=true;v.play().catch(finish)})
  return true
 }
 // The opening film plays once, before a brand-new story starts.
 const startWas=startFight
 startFight=function(){
  if(film)return
  if(!quiet&&!run&&!freeMode&&!mountainReplay&&db.wins===0&&!db.checkpoint&&!db.fighter&&!db.ravine?.done&&!db.ravine?.step&&!(db.scenes||[]).includes('birth')&&showFilm('birth',()=>startFight()))return
  return startWas.apply(this,arguments)
 }
 // The game is paused during a scene, but the map still fills the screen.
 const layoutWas=gameHUD.layout
 gameHUD.layout=function(on,r){return layoutWas.call(this,on||!!job,r)}
 const walkWas=walkView,hudWas=travelHUD,stepWas=step,saveWas=saveQuest
 walkView=function(r){
  if(!job||r!==job.r)return walkWas.apply(this,arguments)
  const s=job.stage,on=job.phase==='play'||job.phase==='out',jolt=on&&s.shake&&!calm()?s.shake:0
  c.save();if(jolt)c.translate(Math.sin(r.time*70)*jolt*.5,Math.cos(r.time*57)*jolt*.5)
  walkWas.apply(this,arguments)
  if(on&&s.actors)drawActors(r)
  c.restore()
  if(on&&s.red){c.fillStyle='rgba(48,2,10,'+s.red+')';job.scene.here?c.fillRect(-2000,-2000,4400,5000):c.fillRect(-gameHUD.wing,0,gameHUD.width,gameHUD.height)}
 }
 travelHUD=function(){if(!job)return hudWas.apply(this,arguments)}
 // While a scene plays Wukong stands somewhere else, so saves keep his real place.
 saveQuest=function(r){
  if(!job||r!==job.r)return saveWas.apply(this,arguments)
  const at=[r.px,r.py];r.px=job.home.px;r.py=job.home.py
  try{return saveWas.apply(this,arguments)}finally{[r.px,r.py]=at}
 }
 const heroWas=heroSprite
 heroSprite=function(){if(job?.stage.heroHide&&job.phase!=='in'&&job.phase!=='back')return;return heroWas.apply(this,arguments)}
 const airWas=HavocBoss.air,barWas=foeInfo
 HavocBoss.air=function(g,r){airWas(g,r);if(job?.scene.here&&r===job.r)drawHere();else if(r.fallen?.hv?.taken)holdBlade(r.fallen,r,1,1)}
 foeInfo=function(){if(!job)return barWas.apply(this,arguments)}
 const labelWas=mapLabel
 mapLabel=function(){if(!job)return labelWas.apply(this,arguments)}
 // In a scene that breaks the seal, the scene draws that bridge's seal itself.
 const wallWas=BridgeSeal.draw
 BridgeSeal.draw=function(){if(!job?.stage.ownSeal)return wallWas.apply(this,arguments)}
 // A quest replay that tells the story keeps its own list, so the scenes play again there and the save is not touched.
 const seen=id=>(mountainReplay?.scenes||db.scenes||[]).includes(id),free=()=>quiet||(freeMode||mountainReplay)&&!mountainReplay?.scenes
 function remember(id){
  if(mountainReplay?.scenes)mountainReplay.scenes.push(id)
  else if(!freeMode&&!mountainReplay){db.scenes=[...new Set([...(db.scenes||[]),id])];persist()}
 }
 const fresh=id=>again()||!free()&&!seen(id)   // should a scene started by a quest play now?
 const due=r=>!free()&&r?.travel&&!r.ravine&&!LoadingScreen.busy&&!modal.open&&Object.keys(SCENES).find(id=>SCENES[id].due&&!seen(id)&&SCENES[id].due(r))
 // The scroll films for the first visit to a place.
 const PLACES={'Peach Blossom Valley':'peach','Bamboo Gorge':'bamboo'}
 function visit(r){
  const id=PLACES[r?.zoneName]
  if(!id||free()||seen(id)||r.wave===8||!r.travel||r.travel.full||r.subzone||r.hall||r.ravine||LoadingScreen.busy||modal.open)return false
  const auto=r.travel.auto
  active=false;keys.clear();drag=null
  return showFilm(id,()=>{if(run!==r)return;startFight();r.travel.auto=auto})
 }
 step=function(){
  if(job||film)return
  if(run?.fighter&&!run.travel&&run.wave===Fighter.target(run).last&&run.battleTime>LOSE_AFTER&&losing(run)){
   const left=run.foes.reduce((n,f)=>n+Math.max(0,f.hp)/f.max,0)
   if(left<=LOSE_AT*3&&lose(run))return
  }
  const id=due(run)
  if(id&&play(id)||visit(run))return
  return stepWas.apply(this,arguments)
 }
 // ---- The fight he always loses once ----
 const losing=r=>!free()&&!mountainReplay&&!seen('clamp')&&db.wins===0&&!!r.fighter&&!r.roam&&!r.travel&&!r.gorgeBattle&&!r.dying&&Fighter.index(r.fighter)===0
 function lose(r){
  r.hp=Math.max(1,r.hp);r.stone=0;r.animal=null;r.dying=null
  const f=r.foes[0]||Fighter.group(r,r.wave-1)[0];if(!r.foes.length)r.foes=[f]
  return play('clamp',skipped=>beaten(r,skipped),true,f)
 }
 // app.js asks this at his last breath: at the first camp a real defeat is the story's defeat.
 const struck=r=>losing(r)&&lose(r)
 // No card, no Shaken: he lies on the road outside, healthy, and only the group that beat him is left.
 function beaten(r,skipped){
  if(run!==r)return
  Fighter.beaten(r)
  if(skipped||!play('soul')){remember('soul');roadOpens(r)}
 }
 function roadOpens(r){r.message='The Spirit Road is open. Your real steps follow your lost half';r.notice=(r.time||0)+6;window.EasyStart?.paint()}
 const wonFight=fightWon
 fightWon=function(r){if(r.fighter&&losing(r)&&r.wave===Fighter.target(r).last&&lose(r))return;return wonFight.apply(this,arguments)}
 // Called by havoc-boss.js: at half health, and when he is on both knees.
 // A quest replay saves nothing, so there they play every time.
 const again=()=>!quiet&&!!mountainReplay&&!mountainReplay.scenes
 const wants=(id,r)=>(again()||!free()&&!seen(id)&&(db.wins===0||!!mountainReplay))&&!r.travel&&!!r.land?.wild
 const fight=(id,r,f)=>wants(id,r)&&play(id,null,false,f)
 // Scenes that hold up a quest: they play first, then the game goes on exactly as before.
 const wonWas=waveDone,doneWas=completeStory,raftWas=buildRaftComplete,launchWas=Fighter.launch
 waveDone=function(r){
  const id=!r.fighter&&!r.subzone&&arenaWins()===0&&r.land.route&&!r.travel?({5:'mortal',10:'troop'})[r.wave]:null
  if(!id||(mountainReplay&&id==='troop'||!again()&&(free()||seen(id))))return wonWas.apply(this,arguments)
  ArenaMist.leave(r);r.land.nodes[r.wave-1].pack=[]
  Object.assign(r,{px:r.x,py:r.y,travel:{},cam:null,arenaFX:null,mobFX:null,hazards:[],walk:0})
  // The rest of the game has no quest 11, so the counter waits at the last quest while the scene plays.
  const wave=r.wave;r.wave=Math.min(wave,stages-1)
  const on=()=>{r.wave=wave;return wonWas(r)}
  if(!play(id,on,true))return on()
 }
 completeStory=function(r){
  // Quest 9 ends with a look at the snow camp.
  if(r.wave===8&&!free()&&!seen('camp')&&!r.subzone){
   const on=()=>{doneWas(r);if(run===r&&!panel.innerHTML)startFight()}
   if(play('camp',on,true))return
  }
  if(r.wave!==7||r.subzone!=='lingtai')return doneWas.apply(this,arguments)
  // The last thing on Lingtai: he flies home, and a film shows what is waiting there.
  const home=()=>{doneWas(r);active=false;drag=null;keys.clear();deck();paint();if(!lingtai.showCard(r,'The seventy-two changes · +2% power'))startFight()}
  if(!fresh('raid')||!showFilm('raid',home,true))home()
 }
 // Only when this press really launches the raft: every camp beaten, and no older quest still to finish first.
 function launches(r){
  if(free()||mountainReplay||seen('raft')||!r?.travel||!inReach(r,r.land.route.raftLanding,68))return false
  if(!r.fighter)return mission(r)?.type==='gather'&&[80,81,82].every(has)&&Fighter.ready(db.fighter||Fighter.normalize())
  const old=db.alternateStory
  return Fighter.ready(r.fighter)&&Fighter.canTrack(r)&&(!old||old.fighter||old.wave===0&&!old.collected?.includes(100)||old.wave===1&&[80,81,82,101].every(id=>old.collected?.includes(id)))
 }
 buildRaftComplete=function(r){
  if(launches(r)&&play('raft',()=>raftWas(r)))return true
  return raftWas.apply(this,arguments)
 }
 Fighter.launch=function(r){
  if(launches(r)&&play('raft',()=>launchWas(r)))return true
  return launchWas.apply(this,arguments)
 }
 function preview(){
  const m=location.hash.match(/^#scene-([a-z]+)$/);if(m)watch(m[1]);else if(location.hash==='#start')watch('seal')
 }
 // Plays one scene in a quest replay, whatever was going on. The player's own quest is saved first and not touched.
 function watch(id){
  if(!SCENES[id]&&!FILMS[id]||film)return
  const m=[0,id],mine=run
  if(mine&&!freeMode&&(mine.travel||mine.hall)&&!job)saveQuest(mine)
  active=false;run=null
  if(job)close(false)
  if(mountainReplay)exitMountainReplay()
  history.replaceState(null,'','#game');$('wukongSplash')?.remove();route()
  if(FILMS[m[1]]){showFilm(m[1]);return}
  startMountainReplay(['seal','ridge','freed','clamp','soul'].includes(m[1]))
  if(m[1]==='clamp'||m[1]==='soul'){
   const r=run;r.fighter=Fighter.normalize();r.fighter.cleared=[false,false,false,false];r.wave=2;Fighter.prepare(r);const o=Fighter.target(r);r.px=o.x;r.py=o.y+70;engage(r,o,false)
   if(m[1]==='clamp')lose(r);else{Fighter.beaten(r);play('soul')}
   return
  }
  if(SCENES[m[1]].here){
   const r=run,n=r.land.nodes[9];r.wave=9;r.travel={};r.px=n.x;r.py=n.y+60;engage(r,n,false)
   const f=r.foes.find(f=>f.featured),h=HavocBoss.mind(f,r);h.spoke=true;f.x=n.x;f.y=n.y-20;r.x=n.x+30;r.y=n.y+70
   if(m[1]==='fall'){r.foes=[];HavocBoss.fall(f,r);h.t=HavocBoss.KNEES}else f.hp=f.max/2
   play(m[1],null,false,f);return
  }
  if(m[1]==='seal'){   // the start of the game: from the first step, with the camps still standing
   run.fighter=Fighter.normalize();run.wave=0;Fighter.prepare(run);const o=run.land.wild.fortRoad[0];run.px=o.x;run.py=o.y
  }
  if(SCENES[m[1]].zone){const s={crabdone:'crab',throne:'king',light:'yard'}[m[1]]||m[1];PalaceQuests.preview(s);if(s==='king')DragonSea.room(run,1)}
  if(SCENES[m[1]].lingtai&&!run.subzone){run.wave={taps:6,lesson:7,farewell:7}[m[1]]||5;run.collected.push(100+run.wave);if(m[1]==='farewell')run.collected.push(134);if(m[1]==='lesson')mountainTime.set('third watch');lingtai.enter(run)}
  // The village looks different before the lion, after it and after the raid.
  const wave={stay:4,empty:8,ruins:8}[m[1]];if(wave)run.wave=wave
  play(m[1])
 }
 addEventListener('hashchange',preview);setTimeout(preview)
 return {play,watch,fresh,fight,wants,struck,film:showFilm,get filming(){return !!film},FILMS,SCENES,next,end,get busy(){return !!job},get id(){return job?.id},get step(){return job?.i??null},get phase(){return job?.phase}}
})()
window.StoryScenes=StoryScenes
