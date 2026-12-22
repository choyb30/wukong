// Paints the loadout sheet's ink frames and buttons into art/loadout-ui/*.webp.
// All drawn from shapes here, nothing is cut from a mockup. The paper is build-loadout-paper.py.
// CHROME=/path/to/chrome node tools/build-loadout-ui.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),out=path.join(__dirname,'../art/loadout-ui')
const INK='#26231f',GOLD='#b98a35'
// Brush wobble: `amt` pixels of push, plus dry-brush gaps in the ink when `dry` is set.
const rough=(id,amt,seed,dry)=>`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${amt}" xChannelSelector="R" yChannelSelector="G" result="d"/>${dry?`<feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="3" seed="${seed+4}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.6" result="g"/><feComposite in="d" in2="g" operator="in"/>`:''}</filter>`
const wash=(id,seed,f=.012)=>`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="4" seed="${seed}" result="n"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 3 -1.1" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>`
const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
const frame=(fill,seed)=>`<defs>${rough('r',9,seed,1)}${rough('t',5,seed+9,1)}</defs>${fill}
 <rect x="14" y="14" width="272" height="272" rx="24" fill="none" stroke="${INK}" stroke-width="11" filter="url(#r)" opacity=".92"/>
 <path d="M30 34V262M270 40V268M40 28H262M36 272H266" stroke="${INK}" stroke-width="3" fill="none" filter="url(#t)" opacity=".75"/>`
const gold=(w,h,r,seed)=>`<defs><radialGradient id="g"><stop stop-color="#fdf0c4"/><stop offset=".6" stop-color="#f2d489"/><stop offset="1" stop-color="#dba94b"/></radialGradient>${wash('w',seed,.02)}</defs>
 <rect x="16" y="16" width="${w-32}" height="${h-32}" rx="${r}" fill="url(#g)"/><rect x="16" y="16" width="${w-32}" height="${h-32}" rx="${r}" fill="#c98f2c" opacity=".45" filter="url(#w)"/>`
const cut=(w,h,m,c)=>`M${m+c} ${m}H${w-m-c}Q${w-m-c} ${m+c} ${w-m} ${m+c}V${h-m-c}Q${w-m-c} ${h-m-c} ${w-m-c} ${h-m}H${m+c}Q${m+c} ${h-m-c} ${m} ${h-m-c}V${m+c}Q${m+c} ${m+c} ${m+c} ${m}Z`
// one curl of fret, mirrored into the four corners
const corners=(w,h,p,s)=>[[1,1,0,0],[-1,1,w,0],[1,-1,0,h],[-1,-1,w,h]].map(([a,b,x,y])=>`<g transform="translate(${x} ${y}) scale(${a} ${b})"><path d="${p}" ${s}/></g>`).join('')
const art={
 tile:[300,300,frame('<rect x="16" y="16" width="268" height="268" rx="22" fill="#fffaf0" opacity=".7"/>',5)],
 'tile-on':[300,300,frame(gold(300,300,22,8),12)],
 rim:[340,340,`<defs>${rough('r',7,31,1)}</defs><g fill="none" stroke="${GOLD}" stroke-width="7" filter="url(#r)">${corners(340,340,'M10 120V10H120','')}</g>`],
 tier:[180,180,`<defs>${rough('r',7,44,1)}</defs><rect x="14" y="14" width="152" height="152" rx="26" fill="#fffaf0" opacity=".8"/><rect x="14" y="14" width="152" height="152" rx="26" fill="none" stroke="${INK}" stroke-width="7" filter="url(#r)"/>`],
 'tier-on':[180,180,`${gold(180,180,26,15)}<defs>${rough('r',7,47,1)}</defs><rect x="14" y="14" width="152" height="152" rx="26" fill="none" stroke="#a9782a" stroke-width="8" filter="url(#r)"/>`],
 'tier-off':[180,180,`<defs>${rough('r',7,51,1)}</defs><rect x="14" y="14" width="152" height="152" rx="26" fill="#d8d0bf"/><rect x="14" y="14" width="152" height="152" rx="26" fill="none" stroke="#8a857b" stroke-width="7" filter="url(#r)"/>`],
 attune:[840,220,`<defs>${rough('r',12,61)}${rough('t',4,63)}${wash('w',9,.008)}${wash('v',33,.02)}<linearGradient id="g" x2="0" y2="1"><stop stop-color="#b9351f"/><stop offset=".5" stop-color="#a92c1a"/><stop offset="1" stop-color="#8d2115"/></linearGradient></defs>
  <rect x="14" y="12" width="812" height="196" rx="16" fill="url(#g)" filter="url(#r)"/><rect x="22" y="20" width="796" height="180" rx="12" fill="#d9502d" filter="url(#w)" opacity=".55"/><rect x="22" y="20" width="796" height="180" rx="12" fill="#5f120b" filter="url(#v)" opacity=".3"/>
  <g fill="none" stroke="#e3b458" stroke-width="5" filter="url(#t)"><path d="${cut(840,220,24,22)}"/>${corners(840,220,'M40 92V40H112M54 78V54H92V70H70V84M54 98q18 0 18 14t-14 10','')}</g>`],
 close:[840,220,`<defs>${rough('r',9,71,1)}${rough('t',4,73,1)}${wash('w',14,.01)}</defs><path d="${cut(840,220,16,24)}" fill="#fbf1da"/><path d="${cut(840,220,16,24)}" fill="#e3c48c" filter="url(#w)" opacity=".5"/><path d="${cut(840,220,16,24)}" fill="none" stroke="${INK}" stroke-width="9" filter="url(#r)"/><path d="${cut(840,220,32,24)}" fill="none" stroke="${INK}" stroke-width="3" filter="url(#t)" opacity=".8"/>`],
 pill:[640,150,(()=>{const b='M70 22H560Q572 48 596 52V98Q572 102 560 128H70Q60 104 34 100Q46 88 18 75Q46 62 34 50Q60 46 70 22Z',k='M588 75q-22 -34 0 -46q22 12 0 46q34 -22 46 0q-12 22 -46 0q22 34 0 46q-22 -12 0 -46q-34 22 -46 0q12 -22 46 0z'
  return `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#4f9474"/><stop offset=".5" stop-color="#2f7458"/><stop offset="1" stop-color="#25604a"/></linearGradient>${wash('w',17,.02)}<filter id="s" x="-5%" y="-10%" width="110%" height="130%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#3b2a10" flood-opacity=".4"/></filter></defs><g filter="url(#s)"><path d="${b}" fill="url(#g)" stroke="#6d4d17" stroke-width="13"/><path d="${b}" fill="none" stroke="#d3a950" stroke-width="8"/></g><path d="${b}" fill="#123f30" filter="url(#w)" opacity=".5"/><path d="M80 36H552M80 114H552" stroke="#d3a950" stroke-width="2.5" opacity=".7"/><path d="${k}" fill="#2f7458" stroke="#6d4d17" stroke-width="10"/><path d="${k}" fill="none" stroke="#e0bb63" stroke-width="5"/>`})()],
 swirl:[330,100,`<defs>${rough('r',4,91,1)}</defs><g filter="url(#r)" fill="none" stroke="${INK}" stroke-linecap="round"><path d="M6 60Q70 40 120 58T214 66" stroke-width="5"/><path d="M110 58Q160 76 200 52Q236 14 262 34Q276 56 250 62Q232 58 242 46" stroke-width="7"/><path d="M196 70Q250 88 280 62Q300 50 322 62" stroke-width="6"/></g>`],
 dart:[260,70,`<defs>${rough('r',3,97,1)}</defs><g filter="url(#r)" fill="none" stroke="${INK}"><path d="M4 35L150 32L252 35L150 38Z" fill="${INK}" stroke="none"/><path d="M176 35Q204 30 214 12Q222 30 246 35Q222 40 214 58Q204 40 176 35Z" fill="#f6ecd6" stroke-width="4"/><path d="M204 35l10 -7l10 7l-10 7z" stroke-width="3"/></g>`],
 grip:[420,48,`<defs>${rough('r',7,101)}<linearGradient id="g"><stop stop-color="#1d211f"/><stop offset=".45" stop-color="#1f3a31"/><stop offset=".7" stop-color="#2f7d5d"/><stop offset="1" stop-color="#1d2a25"/></linearGradient></defs><rect x="10" y="9" width="400" height="30" rx="15" fill="url(#g)" filter="url(#r)"/>`],
}
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await b.newPage()
 fs.mkdirSync(out,{recursive:true})
 for(const [name,[w,h,body,q=92]] of Object.entries(art)){
  const data=await p.evaluate(async([s,w,h,q])=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',q/100)},[svg(w,h,body),w,h,q])
  fs.writeFileSync(path.join(out,name+'.webp'),Buffer.from(data.split(',')[1],'base64'))
 }
 await b.close()
})()
