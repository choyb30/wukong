// The training grounds: small Wukong balancing on posts above the clouds, with staff moves, in place of the Home picture.
// A TEST ONLY (Hayden, 2026-12-31): it shows when the address has ?training, or when my-gym.js calls `show` because he is at his gym.
// Nothing is built or loaded before that.
// The film holds his colours in the upper half and his outline (white = there) in the lower half, because iPhones can't play see-through films.
// It is one take, forward and then back, so it has no cut. Made by tools/training-grounds (read its README).
window.TrainingGrounds=(()=>{
 const TEST=/[?&]training\b/.test(location.search)
 let on=TEST,built=null,asking=0
 // TRAINING GROUNDS TUNING
 const ART='art/training/',PICTURE=[1180,3258]      // size of the painting
 const UP=76                                        // how far the painting starts above the title, in screen points
 const HIM=[203.6,533.2,856.4,738.1]                // where his film lies on the painting: left, top, width, height
 // The painting in layers, far to near: picture, top and height on the painting, how far past its sides, how far it moves when the phone is tilted (sideways, up and down).
 // Keep far within 11 and rocks within 20, or their edges show.
 const FAR=['posts-far',0,3258,0,-9,-6],PAVILION=['posts-pavilion',780,420,0,-3,-2],POSTS=['posts-near',1020,490,0,7,4],ROCKS=['posts-rocks',1100,450,59,15,9]
 // Companions (Hayden, 2026-12-31): the rabbit sits on the second post, the dragon flies about behind Wukong.
 const RABBIT=[304,1140,128]                        // where his feet are on the painting, his width
 const DRAGON=300,FLIGHT=46                         // his width, seconds for one round
 const ROUTE=[[0,850,610,1,1],[8,800,680,1,1],[22,90,600,.86,1],[25,40,650,.84,1],[27,40,665,.84,-1],[36,330,660,.72,-1],[46,800,640,.94,-1],[48,850,650,.96,-1],[50,850,650,.96,1],[60,640,820,1.06,1],[74,30,760,1,1],[77,20,740,.98,1],[79,20,730,.98,-1],[96,840,600,1,-1],[98,850,605,1,-1],[100,850,610,1,1]] // percent of the round, left, top, size, 1 = faces left
 const GROUND='#a9ada0',DEEP='#6f7568',SKY='#e9e4d8' // below the painting, behind the tab bar, above the painting
 const INK='#2b1d14',GLOW='#f5efe2'                 // words under the vows by day and at sunrise
 const SUN='82%'                                    // sun and moon stand to the right, or they cover his face
 const NIGHT=['#4a5f86','#7d98b8','#6d85a4']        // night light over the scene: top, around him, below
 // Weather darkens the pale painting, or white rain and snow could not be seen on it: colour at the top, colour at the vows.
 const WEATHER={Cloudy:['#a9b4bf','#d3d8da'],Rain:['#7c8f9d','#a3b1b8'],Thunderstorm:['#3d4b5e','#6b7a87'],Fog:['#b9c4ca','#d0d7d8'],Snow:['#93a6b8','#b7c4cf']}
 const WEATHER_SCENE=.5,WEATHER_HIM=.2              // how strongly that colours the painting, and Wukong (Hayden, 2026-12-31: full strength was too much)
 const AFTER_DARK=.55                               // how much of that is left at night and dusk
 // A thunderstorm has its own painted sky (Google Flow, tools/training-grounds/storm.py), and its lightning strikes on the clock of the thunder in home-weather.js.
 const STORM=['posts-far-storm','#909391','#4b5863','#c6ced6'] // picture, the tone it ends in below, above it, how much darker than painted
 const BOLTS=[440,540],STRIKE=11,SECOND=5.5,BRIGHT=.3 // where the bolts lie on the painting: top, height; seconds between strikes; when the small one on the left follows; how much the clouds light up
 const VEIL=550                                      // milliseconds the mist takes to close, and again to open, when the scene changes
 const pc=(a,b)=>(a/b*100).toFixed(3)+'%'
 const body=document.body,today=document.getElementById('today')
 function build(){
 const css=document.createElement('style')
 css.textContent=`
body.training[data-v2-area]{--v2-area-ground:${GROUND};--v2-area-deep:${DEEP};--v2-edge:${GROUND}}
#tgScene{--mx:inherit;--my:inherit;position:absolute;inset:-24px;z-index:-2;isolation:isolate;overflow:hidden;pointer-events:none;background:linear-gradient(var(--tg-sky,${SKY}),var(--tg-sky,${SKY})) top/100% 200px no-repeat,var(--tg-ground,${GROUND})}
#tgScene{scale:1.06;transform-origin:50% 330px} /* bigger than the page, or its edge shows when the phone is tilted */
body.training #today #v2Hero #v2Stage{overflow:visible;-webkit-mask-image:none;mask-image:none}
body.training #today #v2Hero #v2Stage #wvPortrait{left:33%;top:-2%;width:36%;height:46%} /* over him, head to foot */
body.training #today::before{display:none!important}
#tgPicture{position:absolute;left:0;right:0;top:calc(var(--v2-top-pad,0px) - ${UP-24}px);aspect-ratio:${PICTURE.join('/')}}
#tgPicture,#tgPicture *{--mx:inherit;--my:inherit}
#tgPicture>*,#tgNear>*{position:absolute}
#tgNear{inset:0}
${[FAR,PAVILION,POSTS,ROCKS].map(([n,y,h,out,dx,dy])=>`.${n}{left:${pc(-out,PICTURE[0])};top:${pc(y,PICTURE[1])};width:${pc(PICTURE[0]+out*2,PICTURE[0])};height:${pc(h,PICTURE[1])};background:url(${ART}${n}.webp) 0 0/100% 100%;background-blend-mode:multiply${n===FAR[0]?'':`;-webkit-mask:url(${ART}${n}.webp) 0 0/100% 100%;mask:url(${ART}${n}.webp) 0 0/100% 100%`}}
${n===POSTS[0]?'#tgNear':'.'+n}{will-change:transform;transform:translate3d(calc(var(--mx,0)*${dx}px),calc(var(--my,0)*${dy}px),0)}`).join('\n')}
#tgNear>#v2Companion{left:${pc(RABBIT[0]-RABBIT[2]/2,PICTURE[0])};bottom:${pc(PICTURE[1]-RABBIT[1],PICTURE[1])};width:${pc(RABBIT[2],PICTURE[0])};padding:0;margin:0}
#tgDragon{left:0;top:0;width:${pc(DRAGON,PICTURE[0])};animation:tgFly ${FLIGHT}s linear infinite}
#tgDragon>#v2DragonCompanion{position:static;width:100%}
#tgDragon.wait{animation-play-state:paused}
@keyframes tgFly{${ROUTE.map(([t,x,y,z,way])=>`${t}%{transform:translate(${(x/DRAGON*100).toFixed(1)}%,${(y/(DRAGON*360/420)*100).toFixed(1)}%) scale(${z*way},${z});animation-timing-function:ease-in-out}`).join('')}}
body[data-anim=off] #tgDragon{animation:none!important;transform:translate(${(850/DRAGON*100).toFixed(1)}%,${(610/(DRAGON*360/420)*100).toFixed(1)}%)!important}
body:is([data-anim=off],[data-motion=off]) #tgPicture>:is(.${FAR[0]},.${PAVILION[0]},.${ROCKS[0]}),body:is([data-anim=off],[data-motion=off]) #tgNear{transform:none}
#tgNear>:is(img,canvas){left:${pc(HIM[0],PICTURE[0])};top:${pc(HIM[1],PICTURE[1])};width:${pc(HIM[2],PICTURE[0])}!important;height:${pc(HIM[3],PICTURE[1])}!important}
body.training[data-heat] #v2HeatWash,body.training[data-cold] #v2ColdWash{opacity:.4}
body.training :is(#v2Stage>:not(#wvPortrait),#v2FgCanopy,#v2FgFerns){display:none!important}
.${FAR[0]}:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:130px;background:linear-gradient(transparent,var(--tg-ground,${GROUND}))}
body.training #today #v2Hero:after,body.training #today #v2Hero>#v2HeatSun{left:${SUN}!important}
body.training[data-weather=Thunderstorm] #today #v2Hero :is(.v2-headband-title,.v2-headband-buffs){text-shadow:0 0 3px #1d2833,0 1px 4px #1d2833,0 0 12px rgba(29,40,51,.9)}
body.training[data-weather=Thunderstorm] #wvCog{color:#fff4d5!important}
#tgStorm{position:absolute;inset:0;visibility:hidden}
.storm>#tgStorm{visibility:visible}
#tgStorm>i{position:absolute;top:${pc(BOLTS[0],PICTURE[1])};height:${pc(BOLTS[1],PICTURE[1])};width:50%;background:0 0/200% 100% no-repeat}
#tgStorm>i+i{left:50%;background-position:100% 0}
#tgStorm>b{position:absolute;left:0;right:0;top:0;height:${pc(1300,PICTURE[1])};background:radial-gradient(60% 45% at 82% 40%,rgba(240,244,248,${BRIGHT}),rgba(240,244,248,0))}
body.training.playing #tgScene,body:not(.training) #tgScene{display:none}
body.training:not([data-light=night]):not([data-light=dusk]):not([data-weather=Thunderstorm]) #today :is(#habits .vowLinks button,#habits .vowLinks button *,.v2-focus-note,#mountainFocus~*){color:${INK}!important;text-shadow:0 1px 3px ${GLOW}!important}`
 document.head.append(css)
 const scene=document.createElement('div');scene.id='tgScene';scene.setAttribute('aria-hidden','true')
 scene.innerHTML=`<div id="tgPicture"><div class="${FAR[0]}"><div id="tgStorm"><b></b><i></i><i></i></div></div><div class="${PAVILION[0]}"></div><div id="tgDragon"></div><div id="tgNear"><div class="${POSTS[0]}"></div><img src="${ART}posts-small-still.webp" alt=""><canvas width="760" height="656" hidden></canvas></div><div class="${ROCKS[0]}"></div></div>`
 today.append(scene)
 const picture=scene.firstElementChild
 const still=scene.querySelector('img'),canvas=scene.querySelector('canvas')
 // LIGHTNING. The bolts are painted; they only come and go. With animations off they simply stay.
 const farAway=picture.firstElementChild,storm=farAway.firstElementChild,[lit,small,big]=storm.children
 let have=0,strikes=[]                               // the storm picture: 0 not asked for, 1 loading, 2 there
 function fetchStorm(){
  if(have)return;have=1
  const names=[STORM[0],'posts-bolts'];Promise.all(names.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=ART+n+'.webp'}))).then(()=>{have=2;small.style.backgroundImage=big.style.backgroundImage=`url(${ART}posts-bolts.webp)`;tint()}).catch(()=>{setTimeout(()=>{have=0},9000)})
 }
 function lightning(run){
  const still=body.dataset.anim==='off'
  lit.style.opacity=still?0:''
  if(!run||still){strikes.forEach(a=>a.cancel());strikes=[];return}
  if(strikes.length)return
  const f=(...k)=>k.map(([t,o])=>({offset:t/STRIKE,opacity:o})),hit=[[0,0],[.05,1],[.16,.45],[.24,1],[.7,.9],[1.5,0],[STRIKE,0]]
  strikes=[[big,hit,0],[lit,[[0,0],[.06,1],[.16,.35],[.26,.8],[1,0],[STRIKE,0]],0],[small,hit,SECOND]].map(([e,k,at])=>{const a=e.animate(f(...k),{duration:STRIKE*1e3,iterations:Infinity,fill:'backwards'});a.startTime=at*1e3;return a})
 }
 // The companions of the normal Home move in. They lie under the page there, so taps on them are passed on.
 const pets=[]
 function join(){
  for(const [id,put] of [['v2Companion',e=>still.before(e)],['v2DragonCompanion',e=>scene.querySelector('#tgDragon').append(e)]]){const e=document.getElementById(id);if(e&&!pets.includes(e)){homes.set(e,[e.parentNode,e.nextSibling]);put(e);pets.push(e)}}
 }
 const homes=new Map()
 function part(){for(const e of pets.splice(0).reverse()){const [home,next]=homes.get(e);home.insertBefore(e,next?.parentNode===home?next:null)}}
 // Phones hand a tap beside a button to that button, so the place counts, not only what was hit. On Wukong himself it is always his profile.
 const inside=(el,e)=>{const r=el.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom}
 let finger=null;today.addEventListener('pointerdown',e=>{finger=e},true)
 today.addEventListener('click',c=>{
  const e={target:c.target,clientX:(finger||c).clientX,clientY:(finger||c).clientY}
  if(!on||!c.isTrusted||pets.some(p=>p.contains(e.target)))return
  const hit=e.target.closest('button,a,input,select,textarea,.wvBubble')
  if(hit&&(hit.id!=='wvPortrait'||inside(hit,e)))return
  const pet=pets.find(p=>!p.hidden&&inside(p,e))
  if(pet){c.stopPropagation();c.preventDefault();pet.click()}
 },true)
 const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto'
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'})
 let ready=false,asked=0,light=null,last=''
 // LIGHT AND WEATHER. Two colours are multiplied into the painting itself and into his film. Never lay a layer with
 // mix-blend-mode over the moving film: a browser can drop the blending for a moment, and the layer flashes as a white box.
 const dot=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 const rgb=c=>{dot.fillStyle='#fff';dot.fillRect(0,0,1,1);dot.fillStyle=c||'#fff';dot.fillRect(0,0,1,1);return [...dot.getImageData(0,0,1,1).data].slice(0,3).map(n=>n/255)}
 const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t),times=(a,b)=>a.map((n,i)=>n*b[i]),css3=c=>`rgb(${c.map(n=>Math.round(n*255))})`
 const at=(stops,y)=>{let i=1;while(i<stops.length-1&&y>stops[i][1])i++;const [a,p]=stops[i-1],[b,q]=stops[i];return mix(a,b,Math.min(1,Math.max(0,(y-p)/(q-p))))}
 // A notice above the page (such as Back up your progress) pushes the title and the vows down: the scene goes with them.
 const hero=()=>document.getElementById('v2Hero')?.offsetTop||0
 function tint(){
  const low=hero()+'px';if(picture.style.marginTop!==low)picture.style.marginTop=low
  const s=getComputedStyle(body),pad=picture.offsetTop+UP-24,wide=picture.clientWidth
  if(!wide)return
  const of=k=>s.getPropertyValue(k).trim(),d=body.dataset,dark=d.light==='night'||d.light==='dusk',off=-picture.offsetTop // off: from the page to the painting
  const day=d.light==='night'?[[NIGHT[0],0],[NIGHT[1],310+pad],[NIGHT[2],520+pad]]:[[of('--v2-sky-top'),0],[of('--v2-sky-mid'),310+pad],[of('--v2-tone'),460+pad]]
  const sky=WEATHER[d.weather]||['#fff','#fff']
  const one=day.map(([c,y])=>[rgb(c),y+off]),wet=power=>sky.map((c,i)=>[mix([1,1,1],rgb(c),power*(dark?AFTER_DARK:1)),i*(480+pad)+off]),two=wet(WEATHER_SCENE),onHim=wet(WEATHER_HIM)
  const stormy=d.weather==='Thunderstorm';if(stormy)fetchStorm()
  const painted=stormy&&have===2,shade=rgb(STORM[3]),deep=[[shade,0],[shade,99]]
  farAway.classList.toggle('storm',painted);lightning(painted)
  const now=JSON.stringify([one,two,wide,painted]);if(now===last)return;last=now
  const k=wide/PICTURE[0],line=(g,top)=>`linear-gradient(${g.map(([c,y])=>css3(c)+' '+(y-top).toFixed(1)+'px')})`,both=y=>times(at(one,y),at(two,y))
  for(const [n,y] of [FAR,PAVILION,POSTS,ROCKS])picture.querySelector('.'+n).style.backgroundImage=`${line(one,y*k)},${line(two,y*k)},url(${ART}${n}.webp)`
  if(painted)farAway.style.backgroundImage=`${line(one,0)},${line(deep,0)},url(${ART}${STORM[0]}.webp)`
  const under=y=>painted?times(at(one,y),shade):both(y)
  scene.style.setProperty('--tg-ground',css3(times(rgb(painted?STORM[1]:GROUND),under(9999))));scene.style.setProperty('--tg-sky',css3(times(rgb(painted?STORM[2]:SKY),under(0))))
  light=[0,.5,1].flatMap(n=>{const y=(HIM[1]+HIM[3]*n)*k;return times(at(one,y),at(onHim,y))})
  still.style.filter=`brightness(${((light[3]+light[4]+light[5])/3).toFixed(2)})`
  if(ready){gl.uniform3fv(tone,light);draw()}
 }
 let tone
 function painter(){
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s},p=gl.createProgram()
  gl.attachShader(p,shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'))
  // .499 and .501: the two halves must not run into each other at the seam
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec3 l[3];void main(){vec3 c=u.y<.5?mix(l[0],l[1],u.y*2.):mix(l[1],l[2],u.y*2.-1.);float a=smoothstep(.04,.97,texture2D(t,vec2(u.x,max(.5+u.y*.5,.501))).r);gl_FragColor=vec4(texture2D(t,vec2(u.x,min(u.y*.5,.499))).rgb*c*a,a);}'))
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false
  gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const [k,w] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,w)
  tone=gl.getUniformLocation(p,'l');gl.uniform3fv(tone,light||Array(9).fill(1))
  return ready=true
 }
 function draw(){
  if(!ready||v.readyState<2)return
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  if(canvas.hidden){canvas.hidden=false;still.hidden=true}
 }
 // One picture per frame of the film, never more.
 const next=v.requestVideoFrameCallback?f=>v.requestVideoFrameCallback(f):f=>requestAnimationFrame(f)
 const wanted=()=>on&&!document.hidden&&!today.hidden&&!body.classList.contains('playing')&&body.dataset.anim!=='off'&&!document.querySelector('.v2-book:not([hidden]),dialog[open]')
 function loop(id){if(id!==asked||v.paused)return;draw();next(()=>loop(id))}
 function check(){
  scene.querySelector('#tgDragon').classList.toggle('wait',!wanted())
  if(!ready)return
  if(!wanted()){if(!v.paused)v.pause();return}
  // Low Power Mode refuses films until the first touch: until then the still picture stays.
  if(v.paused)v.play().then(()=>loop(++asked)).catch(()=>{})
 }
 // If the phone takes the graphics away the still picture comes back.
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;v.pause();canvas.hidden=true;still.hidden=false})
 canvas.addEventListener('webglcontextrestored',()=>{painter();check()})
 if(gl&&painter()){v.src=ART+'posts-small.mp4';setInterval(check,600);document.addEventListener('visibilitychange',check);addEventListener('pointerup',check);check()}
 new MutationObserver(tint).observe(body,{attributes:true});addEventListener('resize',tint);setInterval(tint,2000);if(window.ResizeObserver)new ResizeObserver(tint).observe(today)
 return {film:v,join,part,tint,check,rest(){lightning(false);farAway.classList.remove('storm');last=''}}
 }
 function change(want){
  on=want
  if(on){built=built||build();built.join()}
  body.classList.toggle('training',on)
  if(on)built.tint();else{built.rest();built.part()}
  built.check()
 }
 // Ask for the scene or the normal Home. Its pictures are loaded first, so a bad connection never leaves an empty page.
 async function show(want){
  want=TEST||!!want
  const n=++asking;if(want===on)return true
  if(want&&!built)try{await Promise.all([FAR,PAVILION,POSTS,ROCKS].map(l=>l[0]).concat('posts-small-still').map(name=>new Promise((ok,no)=>{const i=new Image();i.onload=ok;i.onerror=no;i.src=ART+name+'.webp'})))}catch{return false}
  if(n!==asking)return false
  if(document.hidden||today.hidden||body.classList.contains('playing')||body.dataset.anim==='off'){change(want);return true}
  const veil=document.createElement('div');veil.style.cssText=`position:fixed;inset:0;z-index:2147483000;pointer-events:none;background:${SKY};opacity:0`
  document.body.append(veil)
  const fade=(a,b)=>Promise.race([veil.animate({opacity:[a,b]},{duration:VEIL,fill:'forwards',easing:'ease-in-out'}).finished,new Promise(r=>setTimeout(r,VEIL+300))])
  await fade(0,1);if(n===asking)change(want);await new Promise(r=>setTimeout(r,120));await fade(1,0);veil.remove()
  return n===asking
 }
 if(TEST){change(true);addEventListener('DOMContentLoaded',()=>built.join());addEventListener('load',()=>built.join())}
 return {get on(){return on},get film(){return built?.film},show}
})()
