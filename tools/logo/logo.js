// draws the square-headband logo: ring alone (transparent) and three icon backgrounds
const {chromium}=require('playwright'),fs=require('fs');const R='/home/user/wukong/art/';const uri=f=>'data:image/webp;base64,'+fs.readFileSync(R+f).toString('base64')
const INK='#2b1d14',G=['#f6d98a','#e0a93b','#c4872c','#8f5a1e']
const X=256,RX=214,RY=88,T=214,H=46,B=T+H
const arc=(cy,sweep,a=X-RX,b=X+RX)=>`A${RX} ${RY} 0 0 ${sweep} ${b} ${cy}`
const at=(cy,x)=>cy+RY*Math.sqrt(1-((x-X)/RX)**2)
const front=`M${X-RX} ${T}${arc(T,0)}L${X+RX} ${B}A${RX} ${RY} 0 0 1 ${X-RX} ${B}Z`
const back=`M${X-RX} ${T}${arc(T,1)}L${X+RX} ${B}A${RX} ${RY} 0 0 0 ${X-RX} ${B}Z`
const facet=(x1,x2,c,o)=>`<path clip-path="url(#f)" d="M${x1} 0L${x2} 0L${x2-26} 512L${x1-26} 512Z" fill="${c}" opacity="${o}"/>`
const plate=s=>{const id=s<0?'l':'r',p=[[16,360],[16,192],[114,192],[114,282],[49,282],[49,225],[82,225],[82,254]].map(([x,y])=>[X+s*x,y]);const d='M'+p.map(q=>q.join(' ')).join('L')
 return `<mask id="m${id}"><path d="${d}" fill="none" stroke="#fff" stroke-width="24"/></mask><g clip-path="url(#u)"><rect x="${s<0?X-130:X}" y="176" width="130" height="122" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M${X+s*31.5} 290V360" stroke="${INK}" stroke-width="7"/><path d="M${X} 290V360" stroke="${INK}" stroke-width="8"/>
 <path d="${d}" fill="none" stroke="${G[1]}" stroke-width="24"/><g mask="url(#m${id})"><path d="${d}" fill="none" stroke="${G[2]}" stroke-width="24" transform="translate(5 17)" opacity="0"/><path d="${d}" fill="none" stroke="${G[2]}" stroke-width="9" transform="translate(${s*0+8} 9)"/><path d="${d}" fill="none" stroke="${G[0]}" stroke-width="8" transform="translate(-8 -9)"/></g></g>`}
const ring=`<defs><clipPath id=u><rect x="118" y="168" width="276" height="136"/><path d="${front}"/></clipPath><clipPath id=f><path d="${front}"/></clipPath><clipPath id=b><path d="${back}"/></clipPath><clipPath id=hole><path d="M${X-RX} ${T}${arc(T,1)}${`A${RX} ${RY} 0 0 1 ${X-RX} ${T}`}Z"/></clipPath></defs>
<g clip-path="url(#hole)"><path d="${back}" fill="${G[3]}"/><path clip-path="url(#b)" d="M150 0L300 0L280 512L130 512Z" fill="${G[2]}"/><path clip-path="url(#b)" d="M350 0L385 0L370 512L335 512Z" fill="${G[2]}" opacity=".7"/><path d="M${X-RX} ${B}A${RX} ${RY} 0 0 1 ${X+RX} ${B}" fill="none" stroke="${INK}" stroke-width="6"/></g>
<path d="${front}" fill="${G[1]}"/>${facet(20,78,G[3],.75)}${facet(78,120,G[2],.9)}${facet(150,172,G[0],.9)}${facet(395,425,G[0],.9)}${facet(432,440,G[0],.9)}${facet(455,520,G[3],.75)}
<path clip-path="url(#f)" d="M${X-RX} ${T+5}A${RX} ${RY} 0 0 0 ${X+RX} ${T+5}" fill="none" stroke="${G[0]}" stroke-width="8"/><path clip-path="url(#f)" d="M${X-RX} ${B-6}A${RX} ${RY} 0 0 0 ${X+RX} ${B-6}" fill="none" stroke="${G[2]}" stroke-width="12"/>
<path d="${front}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M${X-RX} ${T}${arc(T,1)}" fill="none" stroke="${INK}" stroke-width="7"/>${plate(-1)}${plate(1)}<path d="M${X-RX} ${B}A${RX} ${RY} 0 0 0 ${X+RX} ${B}" fill="none" stroke="${INK}" stroke-width="7"/>`
const svg=(bg,g)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width=512 height=512>${bg}${g}</svg>`
const hill=(d,c)=>`<path d="${d}" fill="${c}"/>`
const A=`<rect width=512 height=512 fill="#22382c"/>`+hill('M0 250L60 170L110 225L170 130L240 215L300 150L372 220L440 120L512 210V512H0Z','#2f4d3a')+hill('M0 340Q130 280 256 330T512 300V512H0Z','#3f5b3c')+hill('M0 430Q150 390 280 425T512 400V512H0Z','#314a33')
const im=(f,x,y,w,h)=>`<image href="${uri(f)}" x=${x} y=${y} width=${w} height=${h} preserveAspectRatio="xMidYMid slice"/>`
module.exports={ring,svg,A,im}
if(require.main===module)(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});const p=await b.newPage({viewport:{width:512,height:512},deviceScaleFactor:2})
const shot=async(n,s,t)=>{await p.setContent(`<body style="margin:0;background:transparent">${s}`);await p.waitForTimeout(400);await p.screenshot({path:'/tmp/w/logo/'+n+'.png',omitBackground:!!t})}
await shot('ring',svg('',ring),1)
const c=`<g transform="translate(256 256) scale(.98) translate(-256 -243)">${ring}</g>`
await shot('A',svg(A,c));await shot('B',svg(im('home-scene.webp',-60,-40,632,632)+'<rect width=512 height=512 fill="#f3e6c8" opacity=".3"/>',c))
await shot('C',svg(A,`<image href="${uri('opening-wukong-awakening.webp')}" x="-256" y="14" width="1190" height="1071"/>`));await b.close()})()
