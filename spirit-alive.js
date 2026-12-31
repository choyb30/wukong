// The paintings of the Spirit Road's story move (Hayden, 2026-12-31: "make the story more alive"): the fire flickers and lights what is around
// it, sparks rise, mist drifts, water ripples, trees and boats sway, the souls shuffle on, a rope gives when he pulls. No new pictures: the
// painting itself is bent a little by a small WebGL program (flat, 2D). What moves where is painted in art/spirit-story/live-*.webp (red =
// water, green = sway, blue = souls), made by LIVE in tools/spirit-story/pack.py. Without WebGL, or with reduced motion, the still painting
// stays. Used by spirit-story.js. Test: tools/spirit-story-test.js
window.StoryAlive=(()=>{
 // ===== LIVING PAINTINGS TUNING =====
 const FPS=30,SHARP=2              // pictures a second, and at most this many pixels per point
 const DRIFT=1.05,DRIFT_TIME=26    // the eye slowly comes closer: how much, in how many seconds
 // Places in tenths of the painting (x, y). fire = where it burns; lamp = its light; walk = where the souls shuffle to; mist = how much,
 // between which heights; fog = its colour; focus = what the eye comes closer to; rope = where he pulls
 const SCENES={
  'page-1':{mist:.55,band:[3.6,9.6],fog:[.87,.88,.86],focus:[5.4,6]},
  'page-2':{mist:.55,band:[3.2,9.8],fog:[.86,.87,.86],focus:[5.6,4.4],walk:[-.006,-.002]},
  'page-3':{mist:.42,band:[2,6.4],fog:[.8,.83,.88],focus:[5,5.6],lamp:[8.92,7.4],walk:[-.016,.008]},
  'page-4':{mist:.4,band:[2.2,6],fog:[.78,.81,.86],focus:[4.9,5.8],walk:[.012,0],rope:[4.9,5.75]},
  'page-5':{mist:.42,band:[2.4,7],fog:[.86,.89,.93],focus:[6.4,6],lamp:[3.95,6.55],walk:[.012,.002]},
  fire:{mist:.34,band:[2.6,6],fog:[.62,.67,.74],focus:[5.05,6.6],fire:[5.05,7.12],walk:[-.012,0]}}
 // ===================================
 const VS='attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'
 const FS=`precision highp float;
varying vec2 p;uniform sampler2D pic,mask;uniform vec2 size,off,focus,walk,band;uniform float t,zoom,mist,level,shed,tall;uniform vec3 fog;uniform vec4 fire,lamp,pull;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float cloud(vec2 v){return n(v)*.55+n(v*2.1+7.)*.3+n(v*4.3+3.)*.15;}
void main(){
 vec2 u=focus+(p*size+off-focus)/zoom,flat_=vec2(1.,tall);vec3 m=texture2D(mask,u).rgb;vec2 o=u;
 u.x+=m.r*(sin(o.y*230.+t*1.7)*.0015+sin(o.y*95.-t*1.1+o.x*9.)*.0024);u.y+=m.r*sin(o.x*38.+t*.9)*.0014;
 u.x+=m.g*sin(t*.85+o.y*4.)*.0034;u.y+=m.g*sin(t*1.1+o.x*3.)*.0024;
 u.y+=m.b*sin(o.x*85.+t*2.1)*.0013;
 float flick=.86+.2*n(vec2(t*6.,1.))+.1*n(vec2(t*17.,5.));
 vec2 f=(o-fire.xy)*flat_;
 if(fire.z>0.){float e=exp(-dot(f*vec2(1.,.62)+vec2(0.,.035),f*vec2(1.,.62)+vec2(0.,.035))/.0016)*step(o.y,fire.y);
  u.x+=e*(n(vec2(o.x*36.,o.y*30.+t*4.5))-.5)*.022*clamp(-f.y*18.,0.,1.);u.y=fire.y+(u.y-fire.y)/(1.+e*((flick-1.)*.5+(level-1.)*.55));}
 vec2 d=(o-pull.xy)*flat_;u-=pull.zw*exp(-dot(d,d)/.011);
 vec3 c;if(m.b>.02){float ph=fract(t*.11);c=mix(texture2D(pic,u-walk*m.b*(ph-.5)).rgb,texture2D(pic,u-walk*m.b*(fract(ph+.5)-.5)).rgb,abs(ph*2.-1.));}else c=texture2D(pic,u).rgb;
 float in_=smoothstep(band.x,band.x+.12,o.y)*(1.-smoothstep(band.y-.14,band.y,o.y));
 float w=smoothstep(.42,.8,cloud(vec2(o.x*2.3-t*.035,o.y*6.+t*.008)))*.75+smoothstep(.5,.85,cloud(vec2(o.x*3.6+t*.022+4.,o.y*9.)))*.45;
 c=mix(c,fog,clamp(w*in_*mist,0.,.7));
 if(fire.z>0.){float g=exp(-length(f+vec2(0.,.05))/.115),l=flick*level;c+=(vec3(.95,.5,.2)*.5+c*vec3(.5,.22,.02))*g*(l-.9)*1.5;
  vec2 v=(f+vec2(0.,.042))*vec2(1.,.52);c+=vec3(1.,.66,.24)*exp(-dot(v,v)/.00055)*l*.34;
  if(abs(f.x)<.12)for(int i=0;i<10;i++){float k=float(i),q=fract(t*(.16+.1*h(vec2(k,1.)))+h(vec2(k,2.)));vec2 s=vec2((h(vec2(k,3.))-.5)*.07+sin(t*1.7+k*2.)*.018*q,-.05-q*(.2+.14*h(vec2(k,4.))));
   c+=vec3(1.,.62,.25)*exp(-dot(f-s,f-s)/.0000075)*(1.-q)*smoothstep(0.,.12,q)*clamp(level*1.2-.3,0.,1.6);}}
 if(lamp.z>0.){float g=exp(-length((o-lamp.xy)*flat_)/.06);c+=vec3(.95,.62,.32)*g*(.10+.55*(flick-.98));}
 if(shed>0.)for(int i=0;i<12;i++){float k=float(i),q=shed*(.8+.5*h(vec2(k,5.)));vec2 s=vec2((h(vec2(k,6.))-.5)*.2+(h(vec2(k,7.))-.5)*.12*q,(h(vec2(k,8.))-.5)*.12+q*.06+q*q*.32),r=d-s;
  c=mix(c,vec3(.27,.31,.2)*(.8+.5*h(vec2(k,9.))),smoothstep(.000045+.00005*h(vec2(k,10.)),.00001,dot(r*vec2(1.,1.5),r*vec2(1.,1.5)))*(1.-smoothstep(.8,1.2,shed)));}
 gl_FragColor=vec4(c,1.);}`
 const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
 const loaded=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
 let running=0
 // Brings a painting to life: `img` is the still one on the page. Returns null when it stays still.
 function wake(img,scene){
  const S=SCENES[scene];if(!S||calm())return null
  const c=document.createElement('canvas');c.className='alive';c.setAttribute('aria-hidden','true')
  const gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});if(!gl)return null
  const part=(kind,text)=>{const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);return s}
  const prog=gl.createProgram();gl.attachShader(prog,part(gl.VERTEX_SHADER,VS));gl.attachShader(prog,part(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('StoryAlive',gl.getProgramInfoLog(prog));return null}
  gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
  const spots={},U=k=>spots[k]??=gl.getUniformLocation(prog,k)
  let on=true,ready=false,raf=0,last=0,born=0,ratio=1.24,w=0,h=0,size=[1,1],off=[0,0],level=1,want=1,pull=[0,0],aim=[0,0],shedAt=0,near=1
  running++
  function fit(){                                    // the same cut as the still picture (object-fit: cover)
   const W=c.clientWidth,H=c.clientHeight;if(!W||!H)return false
   const k=Math.min(SHARP,devicePixelRatio||1),x=Math.round(W*k),y=Math.round(H*k);if(x!==w||y!==h){c.width=w=x;c.height=h=y;gl.viewport(0,0,w,h)}
   const at=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100),wide=H*(1/ratio)>W
   size=wide?[W*ratio/H,1]:[1,H/(W*ratio)];off=[(1-size[0])*at[0],(1-size[1])*at[1]];return true
  }
  function draw(now){
   if(!on)return;raf=requestAnimationFrame(draw);if(!ready||document.hidden||now-last<1000/FPS-4)return
   const gone=Math.min(.1,(now-last)/1000);last=now;born||=now;if(!fit())return
   level+=(want-level)*Math.min(1,gone*2.2);for(const i of [0,1])pull[i]+=(aim[i]-pull[i])*Math.min(1,gone*9)
   const t=(now-born)/1000,e=Math.min(1,t/DRIFT_TIME);near=1+(DRIFT-1)*(e*(2-e))
   gl.uniform2fv(U('size'),size);gl.uniform2fv(U('off'),off);gl.uniform1f(U('zoom'),near);gl.uniform1f(U('t'),t+20);gl.uniform1f(U('tall'),ratio);gl.uniform1f(U('level'),level)
   gl.uniform4f(U('pull'),(S.rope?.[0]||0)/10,(S.rope?.[1]||0)/10,pull[0],pull[1]);const fell=shedAt?(now-shedAt)/1000:0;gl.uniform1f(U('shed'),fell>0&&fell<1.6?fell:0)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(!c.dataset.on){c.dataset.on='1';img.style.visibility='hidden'}
  }
  Promise.all([loaded('art/spirit-story/'+scene+'.webp'),loaded('art/spirit-story/live-'+scene+'.webp')]).then(list=>{
   if(!on)return;ratio=list[0].naturalHeight/list[0].naturalWidth
   list.forEach((im,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)})
   gl.uniform1i(U('pic'),0);gl.uniform1i(U('mask'),1);gl.uniform2f(U('focus'),S.focus[0]/10,S.focus[1]/10);gl.uniform2fv(U('walk'),S.walk||[0,0]);gl.uniform2f(U('band'),S.band[0]/10,S.band[1]/10)
   gl.uniform1f(U('mist'),S.mist);gl.uniform3fv(U('fog'),S.fog);for(const k of ['fire','lamp'])gl.uniform4f(U(k),(S[k]?.[0]||0)/10,(S[k]?.[1]||0)/10,S[k]?1:0,0);ready=true
  }).catch(()=>{})
  c.addEventListener('webglcontextlost',()=>{img.style.visibility='';sleep()})
  function sleep(){if(!on)return;on=false;running--;cancelAnimationFrame(raf);c.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()}
  img.after(c);raf=requestAnimationFrame(draw)
  return {scene,canvas:c,sleep,
   fire(v,at){if(at!==undefined)level=at;want=v},                      // 1 = as painted, .5 = burning low; at = where it starts from now
   pull(x,y){aim=[x,y]},shed(){shedAt=performance.now()},
   spot(k){const [x,y]=S[k],r=c.getBoundingClientRect(),q=(v,i)=>((v/10-S.focus[i]/10)*near+S.focus[i]/10-off[i])/size[i];return [r.left+q(x,0)*r.width,r.top+q(y,1)*r.height]},
   get state(){return {ready,level,pull:[...pull],near}}}
 }
 return {wake,SCENES,get running(){return running}}
})()
