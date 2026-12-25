// Draws the woven bamboo ball of the little monkeys and puts it into art/trail-signs2.webp (last picture, see RECT in opening-trail.js). Run: node tools/make-bamboo-ball.js
const {chromium}=require('playwright')
// a ball woven from split bamboo: strips over a dark hollow, lit from the upper left
const strips=[[20,.42,1],[80,.3,1],[140,.42,1],[-10,.12,-1],[50,.55,-1],[110,.12,-1]]
const arc=(a,k,s)=>`<path transform="rotate(${a})" d="M-31 0A31 ${31*k} 0 0 ${s>0?1:0} 31 0"`
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="-36 -36 72 72"><defs><clipPath id="c"><circle r="32"/></clipPath></defs>
<circle r="32" fill="#5a3518"/><g clip-path="url(#c)" fill="none">${strips.map(([a,k,s],i)=>arc(a,k,s)+` stroke="#2b1d14" stroke-width="12"/>`+arc(a,k,s)+` stroke="${i%2?'#c98a4b':'#b8743a'}" stroke-width="9.4"/>`+arc(a,k,s)+` stroke="#7d4b22" stroke-width="1"/>`).join('')}
<path d="M-40 -40H40V40H-40ZM-8-10m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0" fill="#2b1d14" fill-rule="evenodd" opacity=".28"/></g><circle r="32" fill="none" stroke="#2b1d14" stroke-width="2.4"/></svg>`
;(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:288,height:288}});await p.setContent('<style>body{margin:0}</style>'+svg);await p.screenshot({path:'/tmp/bamboo-ball.png',omitBackground:true});await b.close()
 require('child_process').execFileSync('python3',['-c',`from PIL import Image
i=Image.open('art/trail-signs2.webp').convert('RGBA');o=Image.new('RGBA',(620,180));o.paste(i.crop((0,0,546,180)),(0,0));o.paste(Image.open('/tmp/bamboo-ball.png').resize((72,72),Image.LANCZOS),(548,0));o.save('art/trail-signs2.webp',quality=90,method=6)`],{cwd:require('path').join(__dirname,'..')})})()
