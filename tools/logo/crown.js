// Hayden's second crown drawing (2026-12-26): two halves with a gap, a square curl on each. Writes d2.png (icon) and r2.png (crown alone)
const {chromium}=require('playwright'),{svg,A}=require('./logo.js');const INK='#2b1d14',G=['#f8dc90','#e0a93b','#c4872c']
const X=256,GAP=10,STEM=38,HEAD=[94,66],NECK=50,BAND=56,HALF=222,TOP=152,ARCH=9,LINE=13
const y1=TOP+HEAD[1],y2=y1+NECK,y3=y2+BAND
const shapes=[];const half=(s,id)=>{const p=(x,y)=>`${X+s*x} ${y}`
 const d=`M${p(GAP,TOP)}L${p(GAP+HEAD[0],TOP)}L${p(GAP+HEAD[0]-2,y1)}L${p(GAP+STEM,y1)}L${p(GAP+STEM,y2)}Q${p(130,y2+1)} ${p(HALF,y2+ARCH)}L${p(HALF-5,y3+ARCH)}Q${p(130,y3+1)} ${p(GAP,y3)}Z`
 const a=GAP+30,b=GAP+HEAD[0]-19,t=TOP+20,u=TOP+HEAD[1]-19,c=`M${p(a,u-5)}V${t}H${X+s*b}V${u}H${X+s*(a+17)}`
 shapes.push([d,c]);return [`<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/>`,
 `<defs><clipPath id=${id}><path d="${d}"/></clipPath><mask id=${id}m><rect width=512 height=512 fill="#fff"/><path d="${d}" fill="#000" transform="translate(-6 -8)"/></mask></defs><g clip-path="url(#${id})"><path d="${d}" fill="${G[0]}"/><path d="${d}" fill="${G[1]}" transform="translate(5 7)"/><g mask="url(#${id}m)"><path d="${d}" fill="${G[2]}"/></g></g><path d="${c}" fill="none" stroke="${G[0]}" stroke-width="8" transform="translate(2 4)" stroke-linejoin="round"/><path d="${c}" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`]}
const l=half(-1,'l'),r=half(1,'r'),crown=l[0]+r[0]+l[1]+r[1]
;(async()=>{const br=await chromium.launch({executablePath:process.env.CHROME});const p=await br.newPage({viewport:{width:512,height:512},deviceScaleFactor:4})
const mv=g=>`<g transform="translate(0 ${256-(TOP+y3+ARCH)/2})">${g}</g>`,black='<rect width=512 height=512 fill="#000"/>'
for(const [n,s] of [['bg',svg(A,'')],['body',svg(black,mv(shapes.map(q=>`<path d="${q[0]}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`).join('')))],['curl',svg(black,mv(shapes.map(q=>`<path d="${q[1]}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`).join('')))]]){await p.setContent('<body style="margin:0">'+s);await p.screenshot({path:n+'.png'})}await br.close()})()
