// Packs the faint figures of the Spirit Road (spirit-road.js) into art/spirit-road/figures-2.webp: every spirit of the duels, a few souls of
// the Underworld and the hooded pilgrim walking away from us (four steps, tools/spirit-story/pilgrim.webp). All in grey ink, their feet dissolved.
// Needs the server on port 8000. Run again after changing one of those pictures: node tools/pack-road-spirits.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await b.newPage()
 await p.goto('http://localhost:8000/?nosplash#today');await p.waitForTimeout(2500)
 const url=await p.evaluate(async()=>{
  const W=130,H=130,COLS=8,FOOT=122
  const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const cells=[]
  for(const o of Object.values(SpiritDuel.SPIRITS)){
   const l=o.look,im=await load('art/mob-'+l.src+'.webp'),n=l.idle[0],k=94*Math.min(1.12,l.tall)/l.body
   cells.push(c=>c.drawImage(im,n%4*l.cell[0],Math.floor(n/4)*l.cell[1],l.cell[0],l.cell[1],W/2-l.foot[0]*l.cell[0]*k,FOOT-l.foot[1]*l.cell[1]*k,l.cell[0]*k,l.cell[1]*k))
  }
  const folk=await load('art/underworld-folk.webp')
  for(const [x,y,w,h] of [[370,240,95,235],[915,240,85,240],[0,490,95,245],[125,490,95,240],[700,240,105,175]]){const k=(h<200?72:92)/h;cells.push(c=>c.drawImage(folk,x,y,w,h,W/2-w*k/2,FOOT-h*k,w*k,h*k))}
  const pilgrim=await load('tools/spirit-story/pilgrim.webp')   // from behind, four steps
  for(const [x,foot] of [[224,650],[543,645],[864,650],[1182,645]])cells.push(c=>{const k=96/520;c.drawImage(pilgrim,x-130,110,270,560,W/2-130*k,FOOT-(foot-110)*k,270*k,560*k)})
  const out=document.createElement('canvas');out.width=W*COLS;out.height=H*Math.ceil(cells.length/COLS);const o=out.getContext('2d')
  cells.forEach((draw,i)=>{
   const a=document.createElement('canvas');a.width=W;a.height=H;const c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high'
   c.save();draw(c);c.restore();const d=c.getImageData(0,0,W,H),q=d.data
   for(let j=0;j<q.length;j+=4){
    const y=Math.min(1,(q[j]*.3+q[j+1]*.59+q[j+2]*.11)/190),row=Math.floor(j/4/W),t=y**.7
    const k=i<cells.length-4?1:.72;q[j]=18+t*112*k;q[j+1]=27+t*116*k;q[j+2]=39+t*120*k   // the pilgrim is the darkest
    q[j+3]*=Math.min(1,Math.max(0,(FOOT+4-row)/42))   // the feet fade into the mist
   }
   c.putImageData(d,0,0);o.drawImage(a,i%COLS*W,Math.floor(i/COLS)*H)
  })
  console.log(cells.length,Object.keys(SpiritDuel.SPIRITS).join());window.__n=[cells.length,Object.keys(SpiritDuel.SPIRITS)]
  return out.toDataURL('image/webp',.86)
 })
 console.log(await p.evaluate(()=>window.__n))
 fs.writeFileSync(path.join(__dirname,'../art/spirit-road/figures-2.webp'),Buffer.from(url.split(',')[1],'base64'));await b.close()
})()
