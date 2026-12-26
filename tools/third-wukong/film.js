const {chromium}=require('playwright'),fs=require('fs');const part=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:560},deviceScaleFactor:2,hasTouch:true})).newPage();p.on('pageerror',e=>console.log('ERR',e.message))
await p.addInitScript(()=>{window.__real=window.requestAnimationFrame.bind(window)})
await p.goto('http://localhost:8000/?nosplash#'+({map:'trails',fist:'combat-tap',staff:'staff-3',carry:'carry-3'}[part]));await p.waitForTimeout(6000)
await p.evaluate(()=>{formStage=2;window.requestAnimationFrame=()=>0});await p.waitForTimeout(1500)
const dir='/tmp/t3/film/'+part;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir)
const n={map:270,fist:270,staff:210,carry:120}[part]
const out=await p.evaluate(async([part,n])=>{let t=performance.now();const fr=[];const D=[['ArrowRight'],['ArrowRight','ArrowDown'],['ArrowDown'],['ArrowDown','ArrowLeft'],['ArrowLeft'],['ArrowLeft','ArrowUp'],['ArrowUp'],['ArrowUp','ArrowRight']]
 if(!active){active=true;panel.innerHTML=''}
 if(part==='map'||part==='carry'){run.px=run.px;for(let i=0;i<30;i++){t+=33;frame(t);await new Promise(r=>setTimeout(r,20))}}
 for(let i=0;i<n;i++){
  if(part==='map'||part==='carry'){
   const seg=part==='map'?26:14,j=Math.floor(i/seg);keys.clear();if(j<8){if(part==='map'&&i%seg<13)keys.add('creep');for(const k of D[j])keys.add(k)}
  }else{
   run.hp=stats.hp;run.inv=1;run.foes.forEach((f,k)=>{f.hp=1e6;f.plan=f.dash=null;f.t=9});run.foes=run.foes.slice(0,1)
   const f=run.foes[0],m=getCampArena(run);if(i===0){run.x=m.x-70;run.y=m.y+105;f.x=run.x+44;f.y=run.y;run.punch=null}
   if(i<90){drag=null;if(i%7===0)triggerBasicTap(run)}
   else if(i<170){drag={x:Math.floor((i-80)/20)%2?36:-36,y:0,a:0,b:0,id:99};f.x=run.x+42;f.y=run.y;if(i%7===0)triggerBasicTap(run)}
   else if(i===175){drag=null;triggerHeavyRelease(run,1)}else if(i===205)dodgeNow(-1,0)
   else if(i===225){run.inv=0;run.hitAnim={t:.06,dur:.48,dx:-1,dy:.2}}
  }
  t+=33.34;frame(t);if(i%6===0)await new Promise(r=>setTimeout(r,4));fr.push(c.canvas.toDataURL('image/jpeg',.9))
 }
 return {fr,w:c.canvas.width,h:c.canvas.height,active,form:formStage}},[part,n])
out.fr.forEach((d,i)=>fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(d.split(',')[1],'base64')));console.log(part,out.w,out.h,out.active,out.form)
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
