// The training grounds: small Wukong balancing on posts above the clouds, with staff moves, in place of the Home picture.
// A TEST ONLY (Hayden, 2026-12-31): it shows only when the address has ?training, saves nothing and knows nothing about real places.
// The film holds his colours in the upper half and his outline (white = there) in the lower half, because iPhones can't play see-through films.
// It is one take, forward and then back, so it has no cut. Made by tools/training-grounds (read its README).
window.TrainingGrounds=(()=>{
 const on=/[?&]training\b/.test(location.search)
 if(!on)return {on}
 // TRAINING GROUNDS TUNING
 const ART='art/training/',PICTURE=[1180,3258]      // size of the painting
 const UP=76                                        // how far the painting starts above the title, in screen points
 const HIM=[203.6,533.2,856.4,738.1]                // where his film lies on the painting: left, top, width, height
 const GROUND='#a9ada0',DEEP='#6f7568',SKY='#e9e4d8' // below the painting, behind the tab bar, above the painting
 const INK='#2b1d14',GLOW='#f5efe2'                 // words under the vows by day and at sunrise
 const SUN='82%'                                    // sun and moon stand to the right, or they cover his face
 const NIGHT=['#4a5f86','#7d98b8','#6d85a4']        // night light over the scene: top, around him, below
 // Weather darkens the pale painting, or white rain and snow could not be seen on it: colour at the top, colour at the vows.
 const WEATHER={Cloudy:['#a9b4bf','#d3d8da'],Rain:['#7c8f9d','#a3b1b8'],Thunderstorm:['#5f6f82','#84939e'],Fog:['#b9c4ca','#d0d7d8'],Snow:['#93a6b8','#b7c4cf']}
 const AFTER_DARK=.55                               // how much of that is left at night and dusk
 const pc=(a,b)=>(a/b*100).toFixed(3)+'%'
 const body=document.body,today=document.getElementById('today'),css=document.createElement('style')
 css.textContent=`
body.training[data-v2-area]{--v2-area-ground:${GROUND};--v2-area-deep:${DEEP};--v2-edge:${GROUND}}
#tgScene{--mx:inherit;--my:inherit;position:absolute;inset:-24px;z-index:-2;isolation:isolate;overflow:hidden;pointer-events:none;background:linear-gradient(${SKY},${SKY}) top/100% 200px no-repeat,${GROUND};transform:translate3d(calc(var(--mx,0)*-9px),calc(var(--my,0)*-6px),0)}
body[data-anim=off] #tgScene,body[data-motion=off] #tgScene{transform:none}
#tgPicture{position:absolute;left:0;right:0;top:calc(var(--v2-top-pad,0px) - ${UP-24}px);aspect-ratio:${PICTURE.join('/')};background:url(${ART}posts.webp) 0 0/100% 100%}
#tgPicture>*{position:absolute;left:${pc(HIM[0],PICTURE[0])};top:${pc(HIM[1],PICTURE[1])};width:${pc(HIM[2],PICTURE[0])}!important;height:${pc(HIM[3],PICTURE[1])}!important}
#tgLight,#tgWeather{position:absolute;inset:0;mix-blend-mode:multiply}
#tgWeather{opacity:0;transition:opacity 1.5s}
${Object.entries(WEATHER).map(([k,[a,b]])=>`body[data-weather=${k}] #tgWeather{opacity:1;background:linear-gradient(${a},${b} calc(480px + var(--v2-top-pad)))}`).join('\n')}
body:is([data-light=night],[data-light=dusk])[data-wet] #tgWeather{opacity:${AFTER_DARK}}
#tgLight{background:linear-gradient(var(--v2-sky-top,#fff),var(--v2-sky-mid,#fff) calc(310px + var(--v2-top-pad)),var(--v2-tone,#fff) calc(460px + var(--v2-top-pad)))}
body[data-light=night] #tgLight{background:linear-gradient(${NIGHT[0]},${NIGHT[1]} calc(310px + var(--v2-top-pad)),${NIGHT[2]} calc(520px + var(--v2-top-pad)))}
body.training[data-heat] #v2HeatWash,body.training[data-cold] #v2ColdWash{opacity:.4}
body.training :is(#v2Stage,#v2FgCanopy,#v2FgFerns){display:none!important}
#tgPicture:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:130px;background:linear-gradient(transparent,${GROUND})}
body.training #today #v2Hero:after,body.training #today #v2Hero>#v2HeatSun{left:${SUN}!important}
body.training.playing #tgScene{display:none}
body.training:not([data-light=night]):not([data-light=dusk]):not([data-weather=Thunderstorm]) #today :is(#habits .vowLinks button,#habits .vowLinks button *,.v2-focus-note,#mountainFocus~*){color:${INK}!important;text-shadow:0 1px 3px ${GLOW}!important}`
 document.head.append(css);body.classList.add('training')
 const scene=document.createElement('div');scene.id='tgScene';scene.setAttribute('aria-hidden','true')
 scene.innerHTML=`<div id="tgPicture"><img src="${ART}posts-small-still.webp" alt=""><canvas width="760" height="656" hidden></canvas></div><div id="tgLight"></div><div id="tgWeather"></div>`
 today.append(scene)
 const still=scene.querySelector('img'),canvas=scene.querySelector('canvas')
 const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto'
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'})
 let ready=false,asked=0
 function build(){
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s},p=gl.createProgram()
  gl.attachShader(p,shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'))
  // .499 and .501: the two halves must not run into each other at the seam
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float a=smoothstep(.04,.97,texture2D(t,vec2(u.x,max(.5+u.y*.5,.501))).r);gl_FragColor=vec4(texture2D(t,vec2(u.x,min(u.y*.5,.499))).rgb*a,a);}'))
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false
  gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const [k,w] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,w)
  return ready=true
 }
 function draw(){
  if(!ready||v.readyState<2)return
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  if(canvas.hidden){canvas.hidden=false;still.hidden=true}
 }
 // One picture per frame of the film, never more.
 const next=v.requestVideoFrameCallback?f=>v.requestVideoFrameCallback(f):f=>requestAnimationFrame(f)
 const wanted=()=>!document.hidden&&!today.hidden&&!body.classList.contains('playing')&&body.dataset.anim!=='off'&&!document.querySelector('.v2-book:not([hidden]),dialog[open]')
 function loop(id){if(id!==asked||v.paused)return;draw();next(()=>loop(id))}
 function check(){
  if(!ready)return
  if(!wanted()){if(!v.paused)v.pause();return}
  // Low Power Mode refuses films until the first touch: until then the still picture stays.
  if(v.paused)v.play().then(()=>loop(++asked)).catch(()=>{})
 }
 // If the phone takes the graphics away the still picture comes back.
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;v.pause();canvas.hidden=true;still.hidden=false})
 canvas.addEventListener('webglcontextrestored',()=>{build();check()})
 if(gl&&build()){v.src=ART+'posts-small.mp4';setInterval(check,600);document.addEventListener('visibilitychange',check);addEventListener('pointerup',check);check()}
 return {on,film:v,check}
})()
