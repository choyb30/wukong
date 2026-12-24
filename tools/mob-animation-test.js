// Run with BASE_URL pointing to a local HTTP origin, WEBKIT=1 for WebKit.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const engine=process.env.WEBKIT?webkit:chromium
 const b=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8000')+'/#game',{timeout:90000})
  await p.evaluate(()=>Promise.all(FortArt.images.map(i=>i.decode())))
  const result=await p.evaluate(()=>{
   function check(condition,msg){if(!condition)throw Error(msg)}
   const before=localStorage.wukong1
   const ids=['Scout','Raider','Slinger','Brute','Vanguard','Shaman','Chieftain','Havoc']
   const poses={IDLE:.3,WINDUP:.6,STRIKE:.015,RECOVER:.13,HIT:.08,BLOCKED:.05}
   for(const id of ids){
    for(const [mode,t] of Object.entries(poses)){
     const d=debugTestMobAnim(id,mode,{frames:4})
     check(d.seek(t)===mode,id+' '+mode)
    }
   }
   debugTestMobAnim('Demon King of Havoc','PHASE2').seek(.55)
   check(document.querySelector('#mobPreview span').textContent==='ENRAGED · WINDUP','boss preview')
   debugTestMobAnim('stop')
   check(!document.getElementById('mobPreview')&&before===localStorage.wukong1,'preview changed save')
   startFight()
   const r=run,o=goal(r)
   r.px=o.x+81;r.py=o.y-12;step(.01);active=false
   check(r.mobFX&&r.foes[0].unit==='Scout','story entry')
   const pool=r.mobFX.pool,slots=pool.slice(),M=MobAnimator
   const cv=document.createElement('canvas');cv.width=cv.height=200
   const g=cv.getContext('2d',{willReadFrequently:true})
   g.translate(100,100)
   function render(f){
    g.clearRect(-100,-100,200,200)
    check(M.body(g,f,60),'sprite missing')
    return Array.from(g.getImageData(100,100,1,1).data).join(',')
   }
   function foe(unit){
    const f={unit,x:r.x-60,y:r.y,faceAngle:0,t:0,seed:0,hp:100,max:100}
    r.foes=[f];r.battleTime=0;M.tick(r,.2)
    return f
   }
   const test=foe('Scout')
   M.tick(r,.5);render(test)
   check(test.anim.sx===.97&&test.anim.sy===1.04,'breath')
   const strip=document.createElement('canvas');strip.width=40;strip.height=10
   const ctx=strip.getContext('2d')
   ;['red','lime','blue','black'].forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(i*10,0,10,10)})
   test.spriteStrip={frames:4,image:strip}
   check(render(test)==='255,0,0,255','strip idle')
   Fighter.tick(test,r,0,()=>{})
   check(test.plan.duration===.6,'scout windup')
   test.plan.left=.1;M.tick(r,.01)
   const pull=render(test).split(',').map(Number);check(pull[1]>230&&pull[0]<20&&pull[2]<60,'strip pull')   // green, with the faint jade tell over it
   Fighter.tick(test,r,.11,()=>{})
   const lunge=render(test).split(',').map(Number);check(lunge[2]>230&&lunge[0]<20&&lunge[1]<60,'strip strike')
   M.hit(r,test,true,false)
   check(test.anim.hold===.045&&M.hero(r)!==r,'light freeze')
   const blink=render(test).split(',').map(Number),after=render(test).split(',').map(Number);check(Math.min(...blink)>220&&Math.max(...after.slice(0,3))<40,'one white frame')
   M.tick(r,.04);check(test.anim.age===0,'frozen pose')
   M.tick(r,.01);check(test.anim.age>0&&M.hero(r)===r,'thaw')
   const v=foe('Vanguard')
   check(Fighter.hit(r,v,30,true)===0&&v.anim.state==='BLOCKED','frontal block')
   render(v);check(Math.abs(v.anim.dx)<=2&&!v.anim.flash,'shield shudder')
   v.faceAngle=Math.PI
   check(Fighter.hit(r,v,30,true)>0&&v.anim.state==='HIT','flanked')
   v.faceAngle=0;Fighter.hit(r,v,32,false)
   check(v.broken&&v.anim.state==='HIT','guard break')
   const brute=foe('Brute')
   r.turnAt=undefined;for(const e of r.foes)e.plan=null   // his turn to strike
   Fighter.tick(brute,r,0,()=>{})
   Fighter.hit(r,brute,20,false)
   check(brute.anim.state==='BLOCKED'&&brute.plan,'poise')
   M.tick(r,.3)
   brute.plan.left=.001;M.tick(r,.01);render(brute)
   check(Math.abs(brute.anim.sy-.84)<.001,'squash')
   Fighter.tick(brute,r,.002,()=>{r.hp--})
   check(brute.anim.hold===.09&&r.mobFX.shake===.12,'slam stop')
   M.tick(r,.13);check(!r.mobFX.shake&&brute.anim.state==='RECOVER','shake release')
   M.tick(r,.41);check(brute.anim.state==='IDLE','recover')
   const chief=foe('Chieftain')
   chief.hp=49;M.tick(r,.01);check(chief.anim.enraged&&chief.anim.roar>0,'low hp roar')
   const timed=foe('Chieftain')
   r.battleTime=25;M.tick(r,.01);check(timed.anim.enraged,'timed roar')
   const boss=foe('Havoc')
   boss.hp=49;Fighter.clock(r,.01);M.tick(r,.01)
   check(r.foes.length===3&&boss.anim.enraged&&pool.some(x=>x.type==='smoke'),'summons')
   // The King's own brain (havoc-boss.js) answers half health with one roar.
   for(let i=0;i<4;i++)Fighter.tick(boss,r,.4,()=>{})
   check(boss.hv.roared&&boss.hv.state==='roar'&&boss.hv.landed&&r.mobFX.strength===4,'phase two roar')
   paint()
   for(let i=0;i<100;i++)M.summon(r,boss)
   check(pool.length===40&&pool.every((v,i)=>v===slots[i]&&v.life>0),'particle reuse')
   M.tick(r,5);check(pool.filter(v=>v.life>0).length<=1,'particle expiry')
   const outside={fighter:{},roam:{},foes:[]}
   M.begin(outside);check(!outside.mobFX,'roaming scope')
   return ids.length*Object.keys(poses).length
  })
  assert.equal(result,48)
  assert.deepEqual(errors,[])
  console.log('PASS',engine.name(),'48 poses, preview isolation, story activation, strips, flash, hit-stop, shield, poise, enrage, shake, summon, 40-slot reuse and expiry')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
