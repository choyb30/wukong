// Wukong with the gear he really wears, piece by piece, on the Equipment screen and the Game tab (Hayden, 2026-12-30). Display only.
// One picture and one table per form: per slot and look [x, y, width, height in the picture, then where it goes on him].
// Small Wukong: art/worn-small.webp and SMALL from tools/build-worn-gear.py. The other four: tools/build-worn-forms.py (then `table`).
// Which picture a tier shows is Gear.look (no jade before he is a Warrior, no gold before he is the Monkey King).
// The Monkey King here is Hayden's new design; in the game he still wears the old gold one.
const WornGear=(()=>{
 // ===== WORN GEAR TUNING =====
 const TALL=598                   // height of the painting the places are measured in
 const SIZE=[478,478,478,478,540] // how tall that painting stands on the sheet, per form (the sheet is 400 x 620)
 const MIDDLE=[176,338,339,365,380]   // what stands in the middle of the sheet, per form, in the painting
 // His story marks stay (WukongForms.look): name = his master's name on the sash, scar and claw = the wolf's marks on face and arm.
 // From under to over. body, hand, wheat, staff and back (the cape) are drawn as they are; arm = the bare shoulder beside a one-sided shoulder piece.
 const ORDER=['back','body','arm','shoes','pants','chest','belt','name','hand','gloves','claw','shoulders','staff','face','head','scar','wheat']
 const SLOTS=['shoes','pants','chest','belt','gloves','shoulders','head']
 // On the Game tab his tail and the wheat move a little. TAIL = the part of the painting that is tail, then the point it swings on; per form.
 const TAIL=[[[[296,190],[415,190],[415,455],[312,455],[312,405],[306,350],[296,250]],[312,432]],
  [[[447,290],[525,290],[525,392],[447,392]],[447,364]],
  [[[403,355],[442,355],[450,262],[532,262],[532,405],[403,405]],[405,362]],
  [[[451,340],[560,340],[560,515],[451,515]],[451,500]],
  [[[480,345],[575,345],[575,500],[480,500]],[480,481]]]
 const SHARP=1.25                 // pixels of the Game tab figure for each unit of the 400 x 620 sheet
 // ============================
 const SMALL={"body":{"0":[0,0,382,521,20,5]},"face":{"0":[386,0,297,258,35,5]},"chest":{"0":[419,525,136,150,109,244],"1":[559,525,157,149,103,245],"2":[0,525,236,154,71,240]},"pants":{"0":[720,525,177,142,85,374],"1":[240,525,175,153,89,371],"2":[0,683,175,134,89,371]},"shoulders":{"0":[179,683,243,121,68,256],"1":[901,525,223,136,72,239],"2":[426,683,72,99,225,237]},"belt":{"0":[259,821,145,90,105,371],"1":[502,683,134,95,106,367],"2":[873,683,129,91,106,371]},"shoes":{"0":[641,821,230,88,67,503],"1":[640,683,229,91,69,507],"2":[408,821,229,89,68,503]},"head":{"0":[200,916,197,58,76,57],"1":[875,821,199,60,76,56],"2":[0,916,196,59,76,57]},"gloves":{"1":[0,821,255,91,59,363],"2":[687,0,287,156,40,330]}}
 const SECOND={"body":{"0":[0,0,275,367,239,130]},"pants":{"0":[958,0,173,167,265,311],"1":[609,0,170,180,264,311],"2":[783,0,171,180,263,311]},"chest":{"0":[312,371,142,153,262,155],"1":[449,0,156,226,261,155],"2":[279,0,166,231,255,155]},"head":{"0":[602,371,140,150,263,20],"1":[458,371,140,152,263,18],"2":[458,371,140,152,263,18]},"shoes":{"0":[199,541,212,108,227,477],"1":[415,541,212,106,227,479],"2":[631,541,210,101,230,480]},"gloves":{"0":[845,541,251,97,212,276],"1":[558,670,208,76,243,265],"2":[0,670,227,93,232,259]},"shoulders":{"0":[231,670,204,93,239,171],"1":[746,371,222,135,228,156],"2":[972,371,80,129,373,143]},"belt":{"0":[439,670,115,77,293,292],"1":[169,371,139,162,277,286],"2":[0,371,165,166,235,282]},"claw":{"0":[770,670,32,63,398,185]},"wheat":{"0":[806,670,36,53,269,142]},"hand":{"0":[846,670,192,48,257,324]},"scar":{"0":[1042,670,28,47,338,79]},"name":{"0":[70,767,56,15,303,304],"1":[1074,670,70,19,312,295],"2":[0,767,66,18,316,298]},"arm":{"2":[0,541,195,125,247,155]}}
 const THIRD={"body":{"0":[0,0,297,376,223,125]},"chest":{"0":[1037,0,148,156,264,145],"1":[0,380,150,147,263,151],"2":[301,0,161,228,264,148]},"pants":{"0":[154,380,158,144,266,303],"1":[628,0,158,176,264,299],"2":[466,0,158,181,264,299]},"head":{"0":[316,380,136,139,270,19],"1":[456,380,136,139,270,19],"2":[456,380,136,139,270,19]},"shoes":{"0":[900,380,209,128,243,465],"1":[492,531,195,117,249,469],"2":[808,531,202,106,247,478]},"gloves":{"0":[228,531,260,123,199,260],"1":[225,660,222,78,225,259],"2":[451,660,224,75,222,265]},"belt":{"0":[691,531,113,107,287,288],"1":[790,0,123,175,282,274],"2":[917,0,116,171,288,276]},"shoulders":{"0":[0,660,221,95,232,161],"1":[0,531,224,125,227,146],"2":[596,380,86,138,222,146]},"wheat":{"0":[679,660,43,52,273,140]},"hand":{"0":[726,660,197,51,243,317]},"scar":{"0":[927,660,15,40,348,78]},"claw":{"0":[946,660,20,38,408,198]},"name":{"0":[1122,660,60,16,300,295],"1":[970,660,72,19,304,287],"2":[1046,660,72,19,304,287]},"arm":{"2":[686,380,210,130,235,150]}}
 const FOURTH={"staff":{"0":[0,0,52,542,192,37]},"body":{"0":[56,0,321,475,230,69]},"head":{"0":[181,546,112,174,315,20],"1":[297,546,126,174,308,20],"3":[427,546,126,173,308,19],"2":[297,546,126,174,308,20]},"chest":{"0":[840,546,159,151,291,148],"1":[126,736,162,147,290,151],"2":[552,0,161,241,291,150],"3":[381,0,167,267,287,147]},"pants":{"0":[1003,546,182,150,283,305],"1":[717,0,177,186,283,300],"2":[898,0,177,186,283,300],"3":[0,546,177,186,283,300]},"gloves":{"0":[552,736,286,136,221,235],"1":[0,1138,291,88,221,239],"2":[587,1021,297,107,221,238],"3":[888,1021,296,107,221,237]},"belt":{"0":[0,888,123,129,314,287],"1":[292,736,124,146,315,276],"2":[420,736,128,145,314,276],"3":[0,736,122,148,317,278]},"shoes":{"0":[127,888,236,123,253,469],"1":[0,1021,233,113,255,476],"2":[623,888,233,117,254,468],"3":[860,888,233,117,254,468]},"shoulders":{"0":[237,1021,259,110,247,156],"1":[367,888,252,118,249,150],"2":[500,1021,83,110,247,140],"3":[557,546,279,153,233,125]},"wheat":{"0":[295,1138,51,57,302,159]},"claw":{"0":[350,1138,48,52,461,275]},"hand":{"0":[402,1138,41,45,419,301]},"scar":{"0":[447,1138,34,34,371,107]},"name":{"0":[707,1138,60,16,326,295],"1":[485,1138,72,19,334,287],"2":[637,1138,66,18,328,287],"3":[561,1138,72,19,334,287]},"arm":{"2":[842,736,268,130,242,154]}}
 const FIFTH={"staff":{"0":[0,0,45,482,258,99]},"body":{"0":[49,0,311,390,257,184]},"back":{"0":[899,0,207,204,174,263]},"pants":{"0":[778,683,172,143,324,319],"1":[515,486,178,180,316,313],"2":[697,486,179,180,315,313],"3":[880,486,178,180,316,313],"4":[0,683,178,180,316,313]},"chest":{"0":[954,683,139,135,332,177],"1":[0,867,141,134,331,178],"2":[727,0,168,234,320,177],"3":[555,0,168,266,319,179],"4":[364,0,187,299,315,179]},"gloves":{"0":[382,867,287,124,229,260],"1":[273,1226,240,74,283,262],"2":[436,1119,244,93,283,264],"3":[886,1119,268,83,258,260],"4":[0,1226,269,79,256,259]},"head":{"0":[673,867,100,122,353,93],"1":[777,867,95,118,356,97],"3":[876,867,103,114,351,100],"4":[0,486,241,193,208,19],"2":[777,867,95,118,356,97]},"shoes":{"0":[635,1005,212,103,302,485],"1":[851,1005,214,103,302,481],"2":[0,1119,215,103,301,483],"3":[418,1005,213,104,302,483],"4":[0,1005,204,110,307,475]},"shoulders":{"0":[684,1119,198,84,305,189],"1":[208,1005,206,107,303,180],"2":[983,867,84,113,434,174],"3":[543,683,231,150,293,162],"4":[145,867,233,131,293,174]},"belt":{"0":[517,1226,111,65,355,304],"1":[429,683,110,150,354,294],"2":[245,486,266,189,193,301],"3":[182,683,243,151,216,294],"4":[632,1226,97,46,359,289]},"hand":{"0":[733,1226,39,43,443,314]},"wheat":{"0":[776,1226,31,32,364,186]},"name":{"0":[1039,1226,60,16,366,312],"1":[889,1226,72,19,369,306],"2":[965,1226,70,19,371,312],"3":[811,1226,74,20,370,306]},"arm":{"2":[219,1119,213,102,301,188]}}
 const TABLE=[SMALL,SECOND,THIRD,FOURTH,FIFTH],NAME=['small','second','third','fourth','fifth']
 let art=null,of=-1               // only the picture of his present form is kept
 const load=form=>{if(of!==form&&TABLE[form]){of=form;art=SeaMemory.image();art.src='art/worn-'+NAME[form]+'.webp'}return art}
 const has=form=>!!TABLE[form]&&load(form).naturalWidth>0
 // Feet at (x, ground). `tiers` = tier per slot, 0 to 4. `only` = just these pieces, `not` = all but these.
 function draw(c,x,ground,tiers,breath,form,only,not){
  const T=TABLE[form],k=SIZE[form]/TALL,look=s=>Gear.look(s,tiers[s]||0),shoulders=look('shoulders'),story=WukongForms.look()
  for(const s of ORDER){
   if(only&&!only.includes(s)||not?.includes(s))continue
   if(s==='back'&&shoulders<4||s==='name'&&story<1||s==='scar'&&story<2||s==='claw'&&(story<3||form===3&&look('gloves')!==3))continue   // the Warrior's are cuts in his arm guard
   const b=T[s]?.[SLOTS.includes(s)?look(s):s==='arm'?shoulders:s==='name'?look('belt'):0]
   if(b)c.drawImage(art,b[0],b[1],b[2],b[3],x+(b[4]-MIDDLE[form])*k,ground-(TALL-b[5])*k*breath,b[2]*k,b[3]*k*breath)
  }
 }
 // ---- The figure on the Game tab ----
 // Drawn once into three still sheets (tail, him, wheat); the browser only moves them, so it costs next to nothing.
 const GROUND=592
 function figure(form,tiers){
  const k=SIZE[form]/TALL,X=x=>200+(x-MIDDLE[form])*k,Y=y=>GROUND-(TALL-y)*k,T=TABLE[form],[line,root]=TAIL[form]
  const box=document.createElement('div');box.className='wornHim'
  const sheet=(name,pivot,paint)=>{
   const v=SeaMemory.canvas(),c=v.getContext('2d');v.width=400*SHARP;v.height=620*SHARP;v.className=name;c.setTransform(SHARP,0,0,SHARP,0,0);c.imageSmoothingQuality='high'
   if(pivot)v.style.transformOrigin=X(pivot[0])/4+'% '+Y(pivot[1])/6.2+'%'
   paint(c);box.append(v)
  }
  const cut=c=>{c.beginPath();line.forEach(([x,y])=>c.lineTo(X(x),Y(y)));c.closePath()}
  sheet('wornTail',root,c=>{cut(c);c.clip();draw(c,200,GROUND,tiers,1,form,['body'])})
  sheet('wornBody',null,c=>{
   draw(c,200,GROUND,tiers,1,form,['back','body'])
   c.save();cut(c);c.globalCompositeOperation='destination-out';c.fill();c.restore()
   draw(c,200,GROUND,tiers,1,form,null,['back','body','wheat'])
  })
  const w=T.wheat?.[0]
  if(w)sheet('wornWheat',[w[4]+w[2],w[5]],c=>draw(c,200,GROUND,tiers,1,form,['wheat']))
  return box
 }
 const worn=()=>Object.fromEntries(SLOTS.map(s=>[s,Gear.worn(s)]))
 // Puts him, in the gear he has on, where the picture `img` stands. Until (or if ever) his pieces have not loaded, the picture stays.
 function stand(img,form){
  if(!TABLE[form])return
  const a=load(form),go=()=>{
   if(!img.isConnected||of!==form)return
   const box=figure(form,worn());box.setAttribute('role','img');box.setAttribute('aria-label',img.alt);img.hidden=true;img.style.visibility='';img.after(box)
  }
  if(a.naturalWidth)return go()
  img.style.visibility='hidden'
  a.addEventListener('load',go,{once:true});a.addEventListener('error',()=>img.style.visibility='',{once:true})
 }
 return {load,has,draw,stand}
})()
window.WornGear=WornGear
