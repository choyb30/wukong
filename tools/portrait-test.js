const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const data=fs.readFileSync(path.join(__dirname,'../art/faces.webp'))
 let finish
 const server=http.createServer((req,res)=>{
  if(req.url==='/art/faces.webp'){
   res.writeHead(200,{'Content-Type':'image/webp','Content-Length':data.length})
   res.write(data.subarray(0,32768));finish=()=>res.end(data.subarray(32768));return
  }
  fetch(process.env.BASE_URL+req.url).then(async r=>{res.setHeader('Content-Type',r.headers.get('content-type')||'text/plain');res.end(Buffer.from(await r.arrayBuffer()))})
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
 for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 await p.goto('http://127.0.0.1:'+server.address().port+'/#game',{waitUntil:'domcontentloaded',timeout:60000})
 await p.waitForFunction(()=>typeof cleanFace==='function')
 const partial=await p.evaluate(()=>[faces.naturalWidth,faces.complete,cleanFace(0)===null,cleanFaces.length])
 assert.deepEqual(partial.slice(1),[false,true,0])
 finish()
 await p.evaluate(()=>faces.decode())
 const opaque=await p.evaluate(()=>portraits.map((_,i)=>{
  const cv=cleanFace(i)
  return cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data.filter((a,n)=>n%4===3&&a>128).length
 }))
 assert(opaque.every(n=>n>10000))
 console.log('PASS',engine.name(),'partial image',partial,'six portraits',opaque)
 }finally{await browser.close()}
 }
 }finally{server.close()}
})()
