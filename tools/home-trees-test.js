// Home in every story area: tall painting to the end, Wukong's film on the area's own tree, an outline for every film. Server on port 8000.
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs')
const src=fs.readFileSync(__dirname+'/../home-ui-v2.js','utf8'),films=[...new Set(src.match(/art\/home-ui\/[\w-]+\.mp4/g))]
for(const f of films)assert(fs.existsSync(__dirname+'/../art/home-ui/trees/matte/'+f.split('/').pop().replace('mp4','webp')),'no outline for '+f+' (tools/home-trees/matte.py)')
;(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[],asked=[]
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/\/trees\/|\/tall-/.test(r.url()))asked.push(r.url().split('/').pop())})
 await p.addInitScript(()=>localStorage.setItem('wukong_intro_home_done','true'));await p.goto('http://localhost:8000/?nosplash');await p.waitForTimeout(3000)
 assert(!asked.length,'the first mountain loads other areas: '+asked)
 const see=(area,wait=1800)=>p.evaluate(a=>{const s=document.getElementById('v2AreaSel');s.value=a;s.dispatchEvent(new Event('change',{bubbles:true}))},area).then(()=>p.waitForTimeout(wait)).then(()=>p.evaluate(()=>{
  const m=document.getElementById('v2Movie'),t=document.getElementById('today'),bg=getComputedStyle(t,'::before').backgroundImage,k=document.createElement('canvas');k.width=128;k.height=72
  return new Promise(ok=>{const g=k.getContext('2d');const look=()=>{const gl=m.getContext('webgl'),px=new Uint8Array(4*m.width*m.height);dispatchEvent(new Event('pageshow'));requestAnimationFrame(()=>{g.drawImage(m,0,0,128,72);ok({bg,tree:document.getElementById('v2PineTree').getAttribute('src'),still:document.getElementById('v2Stage').classList.contains('area-tree'),film:!m.hidden,h:t.scrollHeight*1170/t.clientWidth})})};look()})}))
 for(const a of ['peach','bamboo','lingtai','frost','palace','underworld']){const s=await see(a);assert(s.bg.includes(`tall-${a}.webp`),a+' has no tall painting');assert(s.h<4400,a+': page longer than the painting');assert(s.film&&s.still&&s.tree.includes(`tree-${a}`),a+' '+JSON.stringify(s));assert(asked.includes(`tree-${a}.webp`),a+' tree not loaded')}
 const home=await see('foothills',500);assert(home.film&&!home.still&&home.tree.includes('pine_full'),'the first mountain lost its tree')
 // no outline to be had: his film still shows
 await p.route('**/trees/**',r=>r.abort());await p.reload();await p.waitForTimeout(2500);assert((await see('frost')).film,'no Wukong when the tree pictures fail')
 assert.deepEqual(errors,[]);await b.close();console.log('home trees: all good,',films.length,'films')})().catch(e=>{console.error(e);process.exit(1)})
