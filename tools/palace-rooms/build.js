// The six rooms of the Dragon Palace, drawn as SVG in map steps (400 by 800) over painted pieces. Run cut.py first, then node tools/palace-rooms/build.js [room]
const fs=require('fs'),{chromium}=require('playwright'),DIR='/tmp/palace-rooms/',ART=require('path').join(__dirname,'../../art/')
const R={lamp:110/292,coral:251/255,fan:251/243,reef:227/226,banner:157/287,clam:386/350,palace:845/846,library:579/443,queen:690/449,guards:368/345,gate:681/392,sword:116/282,fork:115/293,halberd:126/308,stand:115/120,rack:277/300,chest:239/243,spire:185/313,rocks:287/204,weed:231/265,turtle:238/382,dragonpillar:138/422,pillar:96/420,curtain:220/413,lattice:157/349,moon:322/323,pearl:96/344,tall:237/365,low:253/175,chimes:186/298,cabinet:179/341,burner:138/161,banquet:502/174,desk:318/152,cushion:197/116,vase:143/305,planter:194/292,armour:163/319,ramparts:634/426,kelppot:162/432,fish:318/150,buns:280/168,peaches:192/178,pot:190/180}
const defs=`<defs>
<filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="tx" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".014 .02" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .16  0 0 0 0 .1  1.5 0 0 0 -.62"/></filter>
<filter id="bl" x="-60%" y="-250%" width="220%" height="600%"><feGaussianBlur stdDeviation="5"/></filter>
<pattern id="lat" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H13M0 0V13" stroke="#2f4a48" stroke-width="2.6"/><path d="M0 0H13M0 0V13" stroke="#7d9a8c" stroke-width="1.2"/></pattern>
<g id="col"><rect x="-11" y="-222" width="22" height="214" fill="#4f8f92"/><rect x="-11" y="-222" width="6" height="214" fill="#6fadab"/><rect x="5" y="-222" width="6" height="214" fill="#356d74"/><path d="M-11-222V-8M11-222V-8" class="o"/><path d="M-15-8H15L17 4H-17Z" fill="#b9ab88" class="o"/><path d="M-13-22H13V-8H-13Z" fill="#a3946f" class="o"/><path d="M-14-224H14V-208H-14Z" fill="#a3946f" class="o"/><path d="M-12-203H12" class="i"/></g>
<g id="win"><rect x="-27" y="-62" width="54" height="124" fill="#8a7a58" class="o"/><svg x="-22" y="-57" width="44" height="114" viewBox="0 0 44 114"><image href="sea.png" x="-60" y="-20" width="220" height="164" preserveAspectRatio="none"/><rect width="44" height="114" fill="#0c4250" opacity=".25"/><rect width="44" height="114" fill="url(#lat)"/></svg><rect x="-22" y="-57" width="44" height="114" fill="none" class="i"/></g>
<g id="pot"><path d="M-24-9H24L18 13H-18Z" fill="#a3987a" class="o"/><path d="M4-9H24L18 13H6Z" fill="#857a5e"/><path d="M-27-15H27V-7H-27Z" fill="#cfc5a6" class="o"/><path d="M-15 1q5-6 10 0t10 0 10 0" class="i"/></g>
<g id="scroll"><path d="M-3-22H3V0H-3Z" fill="#e8dcbb" class="i" style="fill:#e8dcbb"/><path d="M-4-24H4V-21H-4ZM-4-1H4V2H-4Z" fill="#8f5f34"/></g>
</defs><style>.o{stroke:#2b1d14;stroke-width:1.25;stroke-linejoin:round;stroke-linecap:round}.i{stroke:#2b1d14;stroke-width:.8;fill:none;stroke-linecap:round;opacity:.75}</style>`
const w=s=>`<g filter="url(#w)">${s}</g>`,shade=(x,y,rx,ry=6,o=.38)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2b1d14" opacity="${o}" filter="url(#bl)"/>`
// a painted piece standing with its foot at x, y; H high
function thing(k,x,y,H,flip,flat){const W=H*R[k],pot=k==='coral'||k==='fan'
 return(flat?'':shade(x+W*.1,y+(pot?11:-3),W*.5))+`<g transform="translate(${x} ${y-H}) scale(${flip?-1:1} 1)"><image href="${k}.png" x="${-W/2}" width="${W}" height="${H}"/></g>`+(pot?w(`<use href="#pot" x="${x}" y="${y}"/>`):'')}
const both=(k,x,y,H)=>thing(k,x,y,H)+thing(k,400-x,y,H,1)
const floor=`<rect width="400" height="800" fill="#0a3a44"/><image href="floor.png" x="14" y="236" width="372" height="476" preserveAspectRatio="none" style="filter:contrast(.82) brightness(1.06)"/>`
// the same stone border with another floor inside it. size of the repeating piece in map steps
const FLOOR={wood:[214,378],slate:[330,243],rose:[201,135],teal:[176,97.5]}
const ground=(k,look='')=>floor+`<pattern id="fl" x="37" y="262" width="${FLOOR[k][0]}" height="${FLOOR[k][1]}" patternUnits="userSpaceOnUse"><image href="floor-${k}.png" width="${FLOOR[k][0]+.6}" height="${FLOOR[k][1]+.6}" preserveAspectRatio="none"/></pattern><rect x="37" y="250" width="326" height="435" fill="url(#fl)" style="filter:${look||'none'}"/><path d="M37 250V685H363V250" fill="none" stroke="#2b1d14" stroke-width="1.2" filter="url(#w)"/><path d="M39 250V683H361V250" fill="none" stroke="#2b1d14" stroke-width="7" opacity=".16"/>`
const pic=(k,x,y,W,H,box)=>box?`<svg x="${x}" y="${y}" width="${W}" height="${H}" viewBox="${box}" preserveAspectRatio="none"><image href="${k}.png"/></svg>`:`<image href="${k}.png" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="none"/>`
const beam=shade(200,42,220,6,.4)+pic('beam',-4,-6,408,44)
const wall=()=>pic('wallpiece',-4,30,408,150,'20 40 890 210')+[-6,197].map(x=>pic('wallpiece',x,176,209,69,'4 258 924 188')).join('')
const cols=(...x)=>x.map(v=>shade(v+4,240,20,6,.4)+thing('pillar',v,244,212,0,1)).join(''),dragons=(...x)=>x.map((v,i)=>shade(v+4,240,26,6,.4)+thing('dragonpillar',v,246,214,i%2,1)).join('')
const steps=(x,y,W,H)=>shade(x+W/2+3,y+H-2,W*.5,8,.4)+pic('steps',x,y,W,H)
// the dark teal wall behind the throne and the trident, with rows of waves
const alcove=(x,W)=>w(`<path d="M${x} 30h${W}v216h${-W}z" fill="#2f6468" class="o"/><g fill="none" stroke="#86b3a8" stroke-width="1.5" opacity=".5">${[62,86,110,134,158].map(y=>`<path d="M${x} ${y}${'q5-8 11 0t11 0'.repeat(Math.ceil(W/22))}"/>`).join('')}</g>`)+`<rect x="${x}" y="30" width="${W}" height="26" fill="#2b1d14" opacity=".3" filter="url(#bl)"/>`
const skirt='<rect y="244" width="400" height="16" fill="#2b1d14" opacity=".28" filter="url(#bl)"/>'
const sides=w(`<path d="M-6 244H14V806H-6Z" fill="#5d9596" class="o"/><path d="M386 244H406V806H386Z" fill="#5d9596" class="o"/><path d="M-6 330H14M-6 420H14M-6 510H14M-6 600H14M-6 690H14M386 330H406M386 420H406M386 510H406M386 600H406M386 690H406" class="i"/>`)
const exit=w(`<path d="M-6 712H150V806H-6Z" fill="#5d9596" class="o"/><path d="M250 712H406V806H250Z" fill="#5d9596" class="o"/><path d="M-6 730H150M250 730H406M50 730V800M110 730V800M290 730V800M350 730V800M-6 765H150M250 765H406" class="i"/>`)+'<image href="stairs.png" x="138" y="702" width="124" height="112" preserveAspectRatio="none"/>'
const seal=(y,d=124)=>`<ellipse cx="202" cy="${y+3}" rx="${d*.51}" ry="${d*.5}" fill="#2b1d14" opacity=".35" style="filter:blur(2px)"/><image href="seal.png" x="${200-d/2}" y="${y-d*.516}" width="${d}" height="${d*1.032}"/><circle cx="200" cy="${y}" r="${d*.48}" fill="none" stroke="#2b1d14" stroke-width="1.2" filter="url(#w)"/>`
const rug=(x,y,W,H)=>`<rect x="${x+2}" y="${y+3}" width="${W}" height="${H}" fill="#2b1d14" opacity=".4" style="filter:blur(2px)"/><image href="rug.png" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="none" style="filter:saturate(.75)"/><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="none" stroke="#2b1d14" stroke-width="1.25" filter="url(#w)"/>`
// the outer wall seen from above, along the left and right of the open courts
const edge=(x,top=290)=>{let s='';for(let y=top;y<700;y+=46)s+=`<path d="M${x} ${y}h26v22h-26z" fill="#e0d6ba" class="o"/><path d="M${x} ${y+22}h26v8h-26z" fill="#95896a" class="o"/>`;return s}
const rooms={
 0(){ // the open court: each side door is its own small house, the way to the throne is the great hall
  const way=(d,fill)=>`<path d="${d}" fill="${fill}" class="o"/>`,WALK='M176 262H224V712H176Z',WAYS=['M38 394H178V422H38Z','M222 394H362V422H222Z','M38 584H178V612H38Z','M222 584H362V612H222Z']
  // a house stands against the side wall, its steps on the path that leads to it
  const house=(k,x,y,H)=>shade(x,y-1,H*R[k]*.52,9,.55)+shade(x+(x<200?10:-10),y+4,H*R[k]*.46,6,.35)+thing(k,x,y,H,0,1)
  return `<rect width="400" height="800" fill="#2f7a84"/><image href="sea.png" x="-60" y="-60" width="520" height="360" preserveAspectRatio="none"/><rect width="400" height="250" fill="#0c4250" opacity=".18"/>`+
  floor.replace(/<rect[^>]*>/,'')+shade(200,256,140,9,.5)+thing('palace',200,262,322,0,1)+
  w(WAYS.concat(WALK).map(d=>way(d,'#e0d6ba')).join('')+WAYS.map(d=>`<path d="${d}" fill="#e0d6ba"/>`).join('')+WAYS.map(d=>{const [x,y]=d.match(/\d+/g).map(Number);return `<path d="M${x<200?`${x} ${y}H176M${x} ${y+28}H176`:`224 ${y}H362M224 ${y+28}H362`}" fill="none" class="o"/>`+`<path d="M${x+34} ${y}v28M${x+72} ${y}v28M${x+108} ${y}v28" class="i"/>`}).join('')+
  '<path d="M176 300H224M176 335H224M176 366H224M176 450H224M176 560H224M176 640H224M176 676H224M200 262V300M192 300V335M206 335V366M196 366V394M204 612V640M194 640V676M203 676V712" class="i"/>')+
  sides+w(`<path d="M-6 262H18V712H-6Z" fill="#cfc5a6" class="o"/><path d="M382 262H406V712H382Z" fill="#cfc5a6" class="o"/>`+edge(-6,268)+edge(380,268))+seal(504,82)+
  house('library',79,398,124)+house('queen',326,398,112)+house('guards',80,588,149)+`<rect x="322" y="528" width="28" height="50" fill="#0c4250"/>`+house('ramparts',338,588,118).replace('<image href="ramparts','<image style="filter:brightness(.93) saturate(1.15)" href="ramparts')+
  // the gate's wall joins the outer wall on the right and ends behind a carved lamp pillar on the left
  thing('lamp',258,592,122)+
  both('lamp',160,300,70)+both('planter',46,696,76)+exit},
 1(){ // the throne is a giant clam
  return ground('teal','brightness(1.12) saturate(.9)')+wall()+alcove(122,156)+beam+
  thing('lattice',69,176,128,0,1)+thing('lattice',331,176,128,0,1)+dragons(22,378)+cols(122,278)+skirt+
  w('<path d="M162 296H238V712H162Z" fill="#8c3a2f" class="o"/><path d="M168 296V706H232V296" fill="none" stroke="#d9b98a" stroke-width="2"/><path d="M173 296V701H227V296" fill="none" stroke="#6f2a22" stroke-width="1.5"/>'+[330,362,394,590,622,654].map(y=>`<path d="M185 ${y+10}q0-11 9-11 8 0 8 7 0 5-5 5M215 ${y+10}q0-11-9-11" fill="none" stroke="#d9b98a" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>`).join(''))+
  steps(84,232,232,74)+shade(204,250,68,8,.5)+pic('clam',112,92,176,160)+shade(200,216,46,5,.35)+pic('cushion',152,178,96,44)+
  thing('pearl',96,128,98,0,1)+thing('pearl',304,128,98,1,1)+
  sides+seal(497,118)+both('burner',52,352,58)+both('lamp',46,456,88)+both('planter',48,566,72)+both('lamp',46,672,88)+exit},
 2(){
  return ground('slate','brightness(1.08)')+wall()+beam+both('cabinet',72,238,176)+
  alcove(134,132)+
  cols(18,132,268,382)+skirt+steps(104,232,192,58)+shade(203,250,32,7,.5)+thing('fork',200,254,172,0,1)+
  sides+seal(500)+both('armour',54,400,104)+thing('rack',54,500,86)+thing('rack',346,500,86,1)+both('chest',50,588,58)+both('lamp',46,686,86)+exit},
 3(){
  return ground('wood','brightness(1.12)')+wall()+beam+`<clipPath id="cc"><circle cx="200" cy="112" r="44"/></clipPath><g clip-path="url(#cc)">${pic('sea',110,56,180,120)}<rect x="140" y="60" width="120" height="110" fill="#0c4250" opacity=".2"/></g>`+pic('moon',142,50,116,116)+
  both('tall',76,240,190)+cols(14,138,262,386)+skirt+steps(104,232,192,58)+shade(203,250,46,7,.5)+thing('chimes',200,256,150,0,1)+
  sides+rug(134,372,132,180)+both('low',56,392,54)+
  thing('turtle',56,502,80)+shade(60,518,40,5)+pic('desk',14,478,86,42)+shade(346,518,40,5)+`<g transform="translate(386 478) scale(-1 1)">${pic('desk',0,0,86,42)}</g>`+
  both('lamp',46,612,86)+both('vase',48,692,74)+exit},
 4(){
  return ground('rose','saturate(.72) brightness(1.02)')+wall()+beam+`<clipPath id="cc"><circle cx="200" cy="141" r="72"/></clipPath><g clip-path="url(#cc)">${pic('sea',60,50,280,190)}<rect x="100" y="40" width="200" height="200" fill="#0c4250" opacity=".18"/><image href="spire.png" x="130" y="118" width="52" height="88"/><image href="rocks.png" x="206" y="170" width="68" height="48"/><image href="reef.png" x="168" y="172" width="42" height="42"/></g>`+
  pic('moon',104,42,192,192)+dragons(22,378)+thing('curtain',84,238,206,0,1)+thing('curtain',316,238,206,1,1)+skirt+
  sides+shade(200,264,86,6,.4)+pic('banquet',114,206,172,60)+thing('fish',200,222,24,0,1)+thing('buns',152,222,25,0,1)+rug(140,330,120,164)+
  [[366,1],[520,0]].map(([y])=>shade(64,y+30,50,5)+pic('banquet',14,y-8,100,38)+shade(338,y+30,50,5)+`<g transform="translate(386 ${y-8}) scale(-1 1)">${pic('banquet',0,0,100,38)}</g>`+both(y>400?'buns':'fish',50,y+(y>400?2:1),y>400?17:14).replace(/<ellipse[^>]*>/g,'')+both(y>400?'fish':'pot',76,y+2,y>400?14:18).replace(/<ellipse[^>]*>/g,'')+both('cushion',42,y+62,24)+both('cushion',88,y+62,24)).join('')+
  both('planter',48,696,76)+exit},
 5(){ // the top of the wall, with the deep behind it
  const cren=(y,n,W)=>{let s='';for(let i=0;i<n;i++)s+=`<path d="M${-6+i*W} ${y}h${W*.62}v24h${-W*.62}z" fill="#cfc5a6" class="o"/><path d="M${-6+i*W} ${y}h${W*.62}v6h${-W*.62}z" fill="#e0d6ba" class="o"/>`;return s}
  return `<rect width="400" height="800" fill="#0a3a44"/><image href="deep.png" x="0" y="-10" width="400" height="300" preserveAspectRatio="none"/>`+
  `<g opacity=".5"><image href="spire.png" x="20" y="70" width="86" height="146"/><image href="spire.png" x="86" y="110" width="60" height="102"/><image href="spire.png" x="286" y="80" width="80" height="136"/></g>`+
  `<image href="floor.png" x="14" y="250" width="372" height="462" preserveAspectRatio="none" style="filter:contrast(.82) brightness(1.06)"/>`+
  w(cren(184,11,37)+`<path d="M-8 206H408V262H-8Z" fill="#cfc5a6" class="o"/><path d="M-8 206H408V214H-8Z" fill="#e0d6ba" class="o"/><path d="M-8 238H408M30 214V238M88 214V238M150 214V238M212 214V238M274 214V238M336 214V238M60 238V262M120 238V262M182 238V262M244 238V262M306 238V262M366 238V262" class="i"/>`)+
  `<rect y="262" width="400" height="14" fill="#2b1d14" opacity=".3" filter="url(#bl)"/>`+
  thing('dragon',104,209,74,1,1)+thing('dragon',296,209,74,0,1)+thing('banner',200,272,74,0,1)+
  w(`<path d="M-6 262H18V712H-6Z" fill="#cfc5a6" class="o"/><path d="M382 262H406V712H382Z" fill="#cfc5a6" class="o"/>`+edge(-6)+edge(380))+
  seal(500)+both('burner',50,372,58)+both('halberd',50,488,90)+both('lamp',46,606,86)+both('kelppot',48,694,82)+exit},
}
R.dragon=1.2551020408163265
;(async()=>{const b=await chromium.launch(),want=process.argv.slice(2)
 await Promise.all(Object.keys(rooms).filter(k=>!want.length||want.includes(k)).map(async k=>{
  const f=DIR+'room-'+k+'.html';fs.writeFileSync(f,`<!doctype html><style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="887" height="1774" viewBox="0 0 400 800">${defs}${rooms[k]()}<g style="mix-blend-mode:multiply" opacity=".5"><rect width="400" height="800" filter="url(#tx)"/></g></svg>`)
  const p=await b.newPage({viewport:{width:887,height:1774}});await p.goto('file://'+f);await p.waitForTimeout(700);await p.screenshot({path:DIR+'room-'+k+'.png'})}))
 await b.close()
 require('child_process').execFileSync('python3',['-c',`from PIL import Image\nimport sys\nfor k in sys.argv[1:]:Image.open('${DIR}room-'+k+'.png').convert('RGB').save('${ART}palace-room-'+k+'.webp',quality=90,method=6)`,...(want.length?want:Object.keys(rooms))])})()
