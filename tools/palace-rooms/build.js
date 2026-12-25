// The six rooms of the Dragon Palace, drawn as SVG in map steps (400 by 800) over painted pieces. Run cut.py first, then node tools/palace-rooms/build.js [room]
const fs=require('fs'),{chromium}=require('playwright'),DIR='/tmp/palace-rooms/',ART=require('path').join(__dirname,'../../art/')
const R={lamp:110/292,coral:251/255,fan:251/243,reef:227/226,banner:157/287,clam:386/350,palace:845/846,library:579/443,queen:690/449,guards:368/345,gate:681/392,sword:116/282,fork:115/293,halberd:126/308,stand:115/120,rack:277/300,chest:239/243,spire:185/313,rocks:287/204,weed:231/265,turtle:238/382}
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
const beam='<rect x="-10" y="-8" width="420" height="30" fill="#3f7c81"/><rect x="-10" y="22" width="420" height="9" fill="#a3946f"/><path d="M-10 22H410M-10 31H410" class="o"/><path d="M20 5h40v12h-40zM100 5h60v12h-60zM180 5h40v12h-40zM240 5h60v12h-60zM340 5h40v12h-40z" fill="#5f9f9f" class="i" style="fill:#5f9f9f"/>'
const wall=(plaster='#ded3b4',low='#4f8587')=>`<rect x="-10" y="-8" width="420" height="252" fill="${plaster}"/><rect x="-10" y="205" width="420" height="39" fill="${low}"/><path d="M-10 205H410M-10 212H410M-10 244H410" class="i"/>`
const cols=(...x)=>x.map(v=>`<use href="#col" x="${v}" y="242"/>`).join('')
const skirt='<rect y="244" width="400" height="16" fill="#2b1d14" opacity=".28" filter="url(#bl)"/>'
const sides=w(`<path d="M-6 244H14V806H-6Z" fill="#5d9596" class="o"/><path d="M386 244H406V806H386Z" fill="#5d9596" class="o"/><path d="M-6 330H14M-6 420H14M-6 510H14M-6 600H14M-6 690H14M386 330H406M386 420H406M386 510H406M386 600H406M386 690H406" class="i"/>`)
const exit=w(`<path d="M-6 712H150V806H-6Z" fill="#5d9596" class="o"/><path d="M250 712H406V806H250Z" fill="#5d9596" class="o"/><path d="M-6 730H150M250 730H406M50 730V800M110 730V800M290 730V800M350 730V800M-6 765H150M250 765H406" class="i"/>`)+'<image href="stairs.png" x="138" y="702" width="124" height="112" preserveAspectRatio="none"/>'
const seal=(y,d=124)=>`<ellipse cx="202" cy="${y+3}" rx="${d*.51}" ry="${d*.5}" fill="#2b1d14" opacity=".35" style="filter:blur(2px)"/><image href="seal.png" x="${200-d/2}" y="${y-d*.516}" width="${d}" height="${d*1.032}"/><circle cx="200" cy="${y}" r="${d*.48}" fill="none" stroke="#2b1d14" stroke-width="1.2" filter="url(#w)"/>`
const rug=(x,y,W,H)=>`<rect x="${x+2}" y="${y+3}" width="${W}" height="${H}" fill="#2b1d14" opacity=".4" style="filter:blur(2px)"/><image href="rug.png" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="none" style="filter:saturate(.75)"/><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="none" stroke="#2b1d14" stroke-width="1.25" filter="url(#w)"/>`
const step=(x,y,W,H=10,top=24)=>`<path d="M${x} ${y}h${W}v${top}h${-W}z" fill="#d6ccad" class="o"/><path d="M${x} ${y+top}h${W}v${H}h${-W}z" fill="#95896a" class="o"/>`
const wood='#a06c3c',dark='#7d5029',lite='#b98148'
function shelf(x,y,W,H,n){let s=shade(x+W/2,y+H,W*.5)+'<g filter="url(#w)">'+`<path d="M${x} ${y}h${W}v${H}h${-W}z" fill="${dark}" class="o"/><path d="M${x-3} ${y-6}h${W+6}v8h${-W-6}z" fill="${lite}" class="o"/>`
 const rh=(H-6)/n;for(let r=0;r<n;r++){const Y=y+5+r*rh;s+=`<path d="M${x+5} ${Y}h${W-10}v${rh-6}h${10-W}z" fill="#3d2617" class="i" style="fill:#3d2617"/>`
  // rolled scrolls, seen from their ends, stacked
  const c=['#e2d5b2','#cfc09a','#7fa89d','#e2d5b2','#b8604c'];for(let l=0;l<(rh>28?3:2);l++)for(let u=x+11+l*4.6,i=0;u<x+W-9-l*4.6;u+=9.2,i++){if((i*5+r*3+l*2+W)%11===4&&l)continue
   s+=`<circle cx="${u}" cy="${Y+rh-11-l*8}" r="4.3" fill="${c[(i*3+r+l)%5]}" stroke="#2b1d14" stroke-width=".8"/><circle cx="${u}" cy="${Y+rh-11-l*8}" r="1.3" fill="#7d5029"/>`}}
 return s+'</g>'}
// a table seen from the front, its top y; drawn items go on it
const table=(x,y,W,D=14,H=24)=>shade(x+W/2,y+D+H,W*.5)+w(`<path d="M${x+4} ${y+D+4}h9v${H-4}h-9zM${x+W-13} ${y+D+4}h9v${H-4}h-9z" fill="${dark}" class="o"/><path d="M${x} ${y}h${W}v${D}h${-W}z" fill="${lite}" class="o"/><path d="M${x} ${y+D}h${W}v7h${-W}z" fill="${wood}" class="o"/>`)
const cushion=(x,y,W=34)=>shade(x,y,W*.5,5)+w(`<path d="M${x-W/2} ${y-10}q${W/2}-5 ${W} 0q3 6 0 12q${-W/2} 5 ${-W} 0q-3-6 0-12z" fill="#a8402f" class="o"/><path d="M${x-W/2+2} ${y-9}q${W/2-2}-4 ${W-4} 0q2 3 0 6q${2-W/2} 3 ${4-W} 0q-2-3 0-6z" fill="#c25a48"/>`)
const bowl=(x,y,c)=>w(`<path d="M${x-13} ${y-9}q13-3 26 0q-2 11-9 11h-8q-7 0-9-11z" fill="#7fb0a8" class="o"/>`+[[-7,-11],[1,-12],[8,-11],[-3,-17],[5,-17]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="5" fill="${c}" class="o" style="stroke-width:.9"/>`).join(''))
const rooms={
 0(){ // the open court: each side door is its own small house, the way to the throne is the great hall
  return `<rect width="400" height="800" fill="#2f7a84"/><image href="sea.png" x="-60" y="-60" width="520" height="360" preserveAspectRatio="none"/><rect width="400" height="250" fill="#0c4250" opacity=".18"/>`+
  floor.replace(/<rect[^>]*>/,'')+shade(200,256,140,9,.5)+thing('palace',200,262,322,0,1)+
  w('<path d="M176 262H224V712H176Z" fill="#e0d6ba" class="o"/><path d="M176 300H224M176 335H224M176 372H224M176 410H224M176 590H224M176 628H224M176 668H224M200 262V300M192 300V335M206 335V372M196 372V410M204 590V628M194 628V668M203 668V712" class="i"/>')+
  sides+seal(500,96)+
  thing('library',84,366,88)+thing('queen',316,366,80,1)+thing('guards',80,550,96)+thing('gate',324,552,70)+
  both('lamp',150,300,70)+both('coral',42,672,54)+exit},
 1(){ // the throne is a giant clam
  return `<rect width="400" height="800" fill="#0a3a44"/>
<image href="floor.png" x="14" y="236" width="372" height="476" preserveAspectRatio="none" style="filter:contrast(.82) brightness(1.06)"/>
<g filter="url(#w)">
 <!-- back wall -->
 <rect x="-10" y="-8" width="420" height="252" fill="#ded3b4"/>
 <rect x="-10" y="205" width="420" height="39" fill="#4f8587"/><path d="M0 205H400M0 212H400M0 244H400" class="i"/>
 <use href="#win" x="70" y="118"/><use href="#win" x="330" y="118"/>
 <rect x="118" y="38" width="164" height="206" fill="#2f6a70" class="o"/><rect x="124" y="44" width="152" height="196" fill="#3b7a7e"/>
 <g fill="none" stroke="#8fc0b6" stroke-width="1.6" opacity=".55"><path id="wv" d="M124 78q9.500-9 19 0t19 0 19 0 19 0 19 0 19 0 19 0 19 0"/><use href="#wv" y="24"/><use href="#wv" y="48"/><use href="#wv" y="72"/><use href="#wv" y="96"/></g>
 <rect x="-10" y="-8" width="420" height="30" fill="#3f7c81"/><rect x="-10" y="22" width="420" height="9" fill="#a3946f"/><path d="M0 22H400M0 31H400" class="o"/>
 <g fill="#5f9f9f" class="i"><path d="M20 5h40v12h-40zM100 5h60v12h-60zM180 5h40v12h-40zM240 5h60v12h-60zM340 5h40v12h-40z" fill="#5f9f9f"/></g>
 <use href="#col" x="22" y="242"/><use href="#col" x="112" y="242"/><use href="#col" x="288" y="242"/><use href="#col" x="378" y="242"/>
</g>
<rect y="244" width="400" height="16" fill="#2b1d14" opacity=".28" filter="url(#bl)"/>
<g filter="url(#w)">
 <!-- runner -->
 <path d="M160 300H240V712H160Z" fill="#2f6f74" class="o"/><path d="M166 300V706H234V300" fill="none" stroke="#d9cba6" stroke-width="2"/>
 <g fill="none" stroke="#6fa9a6" stroke-width="1.6" stroke-linecap="round"><path id="m" d="M186 360a14 10 0 0 1 28 0M191 360a9 6.500 0 0 1 18 0"/><use href="#m" y="40"/><use href="#m" y="230"/><use href="#m" y="270"/><use href="#m" y="310"/></g>
</g>
<g filter="url(#w)">
 <!-- dais -->
 <path d="M96 236H304V268H96Z" fill="#cfc5a6" class="o"/><path d="M130 236V268M200 236V268M270 236V268M96 252H304" class="i" opacity=".4"/>
 <path d="M96 268H304V276H96Z" fill="#9c9070" class="o"/><path d="M86 276H314V284H86Z" fill="#d6ccad" class="o"/><path d="M86 284H314V291H86Z" fill="#95896a" class="o"/><path d="M76 291H324V299H76Z" fill="#dcd3b6" class="o"/><path d="M76 299H324V306H76Z" fill="#8d8163" class="o"/>
 <path d="M160 236H240V268H160Z" fill="#2f6f74"/><path d="M160 268H240V276H160Z" fill="#23565b"/><path d="M160 276H240V284H160Z" fill="#2f6f74"/><path d="M160 284H240V291H160Z" fill="#23565b"/><path d="M160 291H240V299H160Z" fill="#2f6f74"/><path d="M160 299H240V306H160Z" fill="#23565b"/><path d="M166 236V306M234 236V306" stroke="#d9cba6" stroke-width="2"/><path d="M160 236V306M240 236V306M160 268H240M160 276H240M160 284H240M160 291H240M160 299H240" class="i"/>
</g>
<ellipse cx="204" cy="244" rx="68" ry="8" fill="#2b1d14" opacity=".4" filter="url(#bl)"/>
<image href="clam.png" x="112" y="92" width="176" height="160"/>
<g filter="url(#w)"><path d="M152 192C170 186 230 186 248 192C254 200 253 210 247 216C228 223 172 223 153 216C147 210 146 200 152 192Z" fill="#a8402f" class="o"/><path d="M154 193C172 188 228 188 246 193C250 197 250 201 246 204C228 209 172 209 154 204C150 201 150 197 154 193Z" fill="#c25a48"/><path d="M153 206C172 211 228 211 247 206" class="i"/><circle cx="149" cy="205" r="3.500" fill="#d8b35a" class="i" style="fill:#d8b35a"/><circle cx="251" cy="205" r="3.500" class="i" style="fill:#d8b35a"/></g>
<!-- side walls seen from above -->
<g filter="url(#w)"><path d="M-6 244H14V806H-6Z" fill="#5d9596" class="o"/><path d="M386 244H406V806H386Z" fill="#5d9596" class="o"/><path d="M-6 330H14M-6 420H14M-6 510H14M-6 600H14M-6 690H14M386 330H406M386 420H406M386 510H406M386 600H406M386 690H406" class="i"/>
<path d="M-6 712H150V806H-6Z" fill="#5d9596" class="o"/><path d="M250 712H406V806H250Z" fill="#5d9596" class="o"/><path d="M-6 730H150M250 730H406" class="i"/><path d="M50 730V800M110 730V800M290 730V800M350 730V800M-6 765H150M250 765H406" class="i"/></g>
<image href="stairs.png" x="138" y="702" width="124" height="112" preserveAspectRatio="none"/>
<ellipse cx="202" cy="499" rx="64" ry="63" fill="#2b1d14" opacity=".35" filter="url(#bl)" style="filter:blur(2px)"/><image href="seal.png" x="138" y="432" width="124" height="128"/><circle cx="200" cy="496" r="59.500" fill="none" stroke="#2b1d14" stroke-width="1.2" filter="url(#w)"/>${[['banner',112,142,92],['banner',288,142,92],['lamp',58,330,96],['lamp',342,330,96],['coral',46,440,56],['fan',354,440,56],['lamp',46,568,90],['lamp',354,568,90],['fan',46,672,56],['coral',354,672,56]].map(a=>a[0]==='banner'?thing(a[0],a[1],a[2],a[3],0,1):thing(...a)).join('')}`},
 2(){
  const rackWall=w(`<path d="M40 70H128V200H40ZM272 70H360V200H272Z" fill="${dark}" class="o"/><path d="M45 75H123V195H45ZM277 75H355V195H277Z" fill="#8f5f34" class="i" style="fill:#8f5f34"/>`)
  return floor+w(wall('#cbbf9d','#3f6f73')+`<rect x="142" y="38" width="116" height="206" fill="#2f6a70" class="o"/><path d="M148 44H252V238H148Z" fill="#3b7a7e"/>`+beam)+rackWall+
  w(`<g fill="none" stroke="#8fc0b6" stroke-width="1.6" opacity=".55"><path d="M148 74q9-9 17 0t17 0 17 0 17 0 17 0 17 0"/><path d="M148 100q9-9 17 0t17 0 17 0 17 0 17 0 17 0"/></g>`)+
  `<g transform="translate(84 196)"><image href="rack.png" x="-41" y="-96" width="82" height="89"/></g><g transform="translate(316 196) scale(-1 1)"><image href="rack.png" x="-41" y="-96" width="82" height="89"/></g>`+
  w(cols(18,140,260,382))+skirt+w(step(118,246,164,8,18)+step(106,272,188,8,14))+shade(203,254,32,7,.5)+thing('fork',200,260,176,0,1)+
  sides+seal(500)+
  both('rack',52,404,82)+thing('sword',44,520,84)+thing('halberd',356,520,92)+both('chest',48,612,56)+both('lamp',44,694,78)+exit},
 3(){
  return floor+w(wall()+beam)+shelf(30,44,98,198,5)+shelf(272,44,98,198,5)+
  w(`<circle cx="200" cy="120" r="58" fill="#8a7a58" class="o"/>`)+`<clipPath id="cc"><circle cx="200" cy="120" r="50"/></clipPath><g clip-path="url(#cc)"><image href="sea.png" x="110" y="60" width="180" height="130" preserveAspectRatio="none"/><rect x="140" y="60" width="120" height="120" fill="#0c4250" opacity=".2"/></g>`+
  w(`<circle cx="200" cy="120" r="50" fill="none" class="o"/><circle cx="200" cy="120" r="20" fill="none" stroke="#8a7a58" stroke-width="5"/><path d="M200 70V100M200 140V170M150 120H180M220 120H250M165 85L186 106M235 85L214 106M165 155L186 134M235 155L214 134" stroke="#8a7a58" stroke-width="4"/>`)+
  w(cols(16,142,258,384))+skirt+w(step(118,246,164,8,18)+step(106,272,188,8,14))+shade(203,262,56,7,.5)+
  // the chimes: a wooden frame with three pearls
  w(`<path d="M150 178H158V264H150ZM242 178H250V264H242Z" fill="${wood}" class="o"/><path d="M144 260H164V267H144ZM236 260H256V267H236Z" fill="${dark}" class="o"/><path d="M138 178Q200 164 262 178L258 188Q200 176 142 188Z" fill="${lite}" class="o"/><path d="M174 180V204M200 178V212M226 180V204" class="o"/>`+[[174,214],[200,224],[226,214]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="11" fill="#dfeee6" class="o"/><path d="M${x-6} ${y-3}q2-5 7-5" stroke="#fff" stroke-width="2" fill="none"/><path d="M${x} ${y+11}v14m-3 0h6l-1 7h-4z" fill="#a8402f" stroke="#2b1d14" stroke-width=".9"/>`).join(''))+
  sides+rug(134,372,132,180)+
  shelf(22,336,64,78,2)+shelf(314,336,64,78,2)+
  thing('turtle',58,512,74)+table(24,500,66)+w(`<path d="M36 501H72V510H36Z" fill="#f0e6c9" class="o"/><path d="M42 504H66M42 507H60" class="i"/><path d="M80 488V503" class="o"/>`)+
  table(310,500,66)+w('<use href="#scroll" transform="translate(326 508) rotate(78)"/><use href="#scroll" transform="translate(338 503) rotate(84)"/>')+
  both('lamp',44,628,84)+both('fan',46,684,46)+exit},
 4(){
  return floor+w(wall()+beam)+w('<circle cx="200" cy="140" r="96" fill="#8a7a58" class="o"/>')+`<clipPath id="cc"><circle cx="200" cy="140" r="86"/></clipPath><g clip-path="url(#cc)"><image href="sea.png" x="60" y="40" width="280" height="200" preserveAspectRatio="none"/><rect x="100" y="40" width="200" height="200" fill="#0c4250" opacity=".18"/><image href="spire.png" x="118" y="120" width="60" height="102"/><image href="rocks.png" x="206" y="176" width="78" height="56"/><image href="reef.png" x="160" y="180" width="48" height="48"/></g>`+
  w('<circle cx="200" cy="140" r="86" fill="none" class="o"/>'+`<g fill="#a8402f"><path d="M-6 31H92Q88 120 54 168Q40 190 34 236H-6Z" class="o"/><path d="M406 31H308Q312 120 346 168Q360 190 366 236H406Z" class="o"/></g><path d="M20 34Q24 130 8 230M48 34Q46 120 22 200M74 34Q68 110 44 160M380 34Q376 130 392 230M352 34Q354 120 378 200M326 34Q332 110 356 160" class="i"/><path d="M24 176Q40 186 52 172L56 180Q40 196 22 186Z" fill="#c9b78f" class="o"/><path d="M376 176Q360 186 348 172L344 180Q360 196 378 186Z" fill="#c9b78f" class="o"/>`)+
  skirt+sides+rug(140,330,120,164)+
  table(140,218,120,16,22)+ // the king's table with the tea
  w('<path d="M186 214q-2-20 14-20t14 20q-14 6-28 0z" fill="#dfeee6" class="o"/><path d="M214 204q10-2 11-10M186 200q-11 0-10 9t10 4" fill="none" class="o"/><path d="M194 194h12M200 194v-4" class="o"/><path d="M193 206q4-5 7 0t7 0" stroke="#4f8587" stroke-width="1.6" fill="none"/><path d="M162 212h12l-2 9h-8zM228 212h12l-2 9h-8z" fill="#dfeee6" class="o"/>')+
  [366,520].map(y=>[24,308].map(x=>table(x,y,68)+bowl(x+(x<200?22:46),y+8,y<400?'#e0925f':'#b8493a')+w(`<path d="M${x+(x<200?44:12)} ${y}h11l-2 9h-7z" fill="#dfeee6" class="o"/>`)+cushion(x+(x<200?34:34),y+62)).join('')).join('')+
  both('coral',42,680,50)+both('lamp',66,324,82)+exit},
 5(){ // the top of the wall, with the deep behind it
  const cren=(y,n,W)=>{let s='';for(let i=0;i<n;i++)s+=`<path d="M${-6+i*W} ${y}h${W*.62}v24h${-W*.62}z" fill="#cfc5a6" class="o"/><path d="M${-6+i*W} ${y}h${W*.62}v6h${-W*.62}z" fill="#e0d6ba" class="o"/>`;return s}
  const edge=x=>{let s='';for(let y=290;y<700;y+=46)s+=`<path d="M${x} ${y}h26v22h-26z" fill="#e0d6ba" class="o"/><path d="M${x} ${y+22}h26v8h-26z" fill="#95896a" class="o"/>`;return s}
  return `<rect width="400" height="800" fill="#0a3a44"/><image href="deep.png" x="0" y="-10" width="400" height="300" preserveAspectRatio="none"/>`+
  `<g opacity=".5"><image href="spire.png" x="20" y="70" width="86" height="146"/><image href="spire.png" x="86" y="110" width="60" height="102"/><image href="spire.png" x="286" y="80" width="80" height="136"/></g>`+
  `<image href="floor.png" x="14" y="250" width="372" height="462" preserveAspectRatio="none" style="filter:contrast(.82) brightness(1.06)"/>`+
  w(cren(184,11,37)+`<path d="M-8 206H408V262H-8Z" fill="#cfc5a6" class="o"/><path d="M-8 206H408V214H-8Z" fill="#e0d6ba" class="o"/><path d="M-8 238H408M30 214V238M88 214V238M150 214V238M212 214V238M274 214V238M336 214V238M60 238V262M120 238V262M182 238V262M244 238V262M306 238V262M366 238V262" class="i"/>`)+
  `<rect y="262" width="400" height="14" fill="#2b1d14" opacity=".3" filter="url(#bl)"/>`+
  thing('dragon',104,209,74,1,1)+thing('dragon',296,209,74,0,1)+thing('banner',200,272,74,0,1)+
  w(`<path d="M-6 262H18V712H-6Z" fill="#cfc5a6" class="o"/><path d="M382 262H406V712H382Z" fill="#cfc5a6" class="o"/>`+edge(-6)+edge(380))+
  seal(500)+both('halberd',50,400,90)+both('sword',50,500,82)+both('lamp',46,606,86)+both('reef',50,692,52)+exit},
}
R.dragon=1.2551020408163265
;(async()=>{const b=await chromium.launch(),want=process.argv.slice(2)
 await Promise.all(Object.keys(rooms).filter(k=>!want.length||want.includes(k)).map(async k=>{
  const f=DIR+'room-'+k+'.html';fs.writeFileSync(f,`<!doctype html><style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="887" height="1774" viewBox="0 0 400 800">${defs}${rooms[k]()}<g style="mix-blend-mode:multiply" opacity=".5"><rect width="400" height="800" filter="url(#tx)"/></g></svg>`)
  const p=await b.newPage({viewport:{width:887,height:1774}});await p.goto('file://'+f);await p.waitForTimeout(700);await p.screenshot({path:DIR+'room-'+k+'.png'})}))
 await b.close()
 require('child_process').execFileSync('python3',['-c',`from PIL import Image\nimport sys\nfor k in sys.argv[1:]:Image.open('${DIR}room-'+k+'.png').convert('RGB').save('${ART}room-'+k+'.webp',quality=90,method=6)`,...(want.length?want:Object.keys(rooms))])})()
