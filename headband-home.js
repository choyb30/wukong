// The golden headband on the Today card. It shows how the vows are going:
// loose, at rest, snug, tight, or easing. The rules and numbers are HEADBAND in
// habit-progression-addon.js. This file only draws. Awakening has painted poses;
// the other forms keep their portrait and still get the box and card colour.
const HeadbandHome=(()=>{
 // POSES · [row, column, seconds] in art/home-awakening.webp
 const CALM=[[0,0,1],[0,3,.6],[0,2,.16],[0,0,.84],[0,1,1.4]]
 const POSES={
  loose:CALM,rest:CALM,easing:[[3,2,2.24],[0,2,.16]],
  snug:[[1,0,1],[1,1,.9],[1,2,1.1],[1,3,1]],
  tight:[[2,0,.4],[2,1,.4],[2,2,.8],[2,1,.24],[2,3,.56],[2,0,.4],[2,2,.8],[2,1,.4]]
 }
 const RELIEF=[[3,0,.4],[3,1,.8],[3,2,.4],[3,3,1.5]]
 const HEAD=[[235,68],[246,85],[250,90],[198,60]] // headband spot in each tight pose
 const SIZE=180,ROOM=40,FPS=30                     // drawn size and space above him, in CSS pixels
 const ICON={loose:44,rest:41,easing:41,snug:38,tight:32}
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 canvas.className='homeWukong';canvas.setAttribute('role','img')
 let art,fx,ready=false,band='',was='',relief=0,started=0,last=0,ticking=false

 function load(){
  if(art)return
  art=new Image();fx=new Image()
  art.src='art/home-awakening.webp';fx.src='art/home-awakening-fx.webp'
  Promise.all([art.decode(),fx.decode()]).then(()=>{ready=true;mount()}).catch(()=>{art=null})
 }
 function words(h){
  const pct=n=>Math.round(Math.abs(n-1)*100)
  return {
   loose:['Headband loose','+'+pct(h.atkMult)+'% attack · '+pct(h.dmgTakenMult)+'% less damage taken'],
   rest:['Headband at rest','Keep one vow today for +'+pct(WukongHabitProgression.HEADBAND.LOOSE_ATTACK)+'% attack'],
   snug:['Headband snug','Bonus lost · no penalty yet'],
   easing:['Headband easing','Penalty gone · finish today’s vows'],
   tight:['Headband tight · '+h.missed+' days missed','Enemies hit '+pct(h.dmgTakenMult)+'% harder']
  }[h.band]
 }
 // Called by draw() each time the Today card is rebuilt.
 function show(){
  const h=WukongHabitProgression.getDailyAura(db.days,key),hero=$('hero'),text=words(h)
  if(was&&was!==h.band&&/tight|snug/.test(was)&&/loose|easing/.test(h.band))relief=performance.now()
  if(!/loose|easing/.test(h.band))relief=0
  was=band=h.band
  hero.dataset.band=band
  hero.querySelector('h1').insertAdjacentHTML('afterend','<div id=headband role=status><img src="icons/crown-mark.png" alt="" style="width:'+ICON[band]+'px"><div><b>'+text[0]+'</b><span>'+text[1]+'</span></div></div>')
  if(stage===0){canvas.setAttribute('aria-label','Awakening Wukong. '+text.join('. '));load();mount()}
 }
 function mount(){
  const orbit=document.querySelector('#hero .orbit')
  if(!ready||!orbit||stage!==0)return
  orbit.classList.add('painted');orbit.prepend(canvas)
  const scale=Math.min(3,devicePixelRatio||1),w=Math.round(SIZE*scale),h=Math.round((SIZE+ROOM)*scale)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(relief&&performance.now()-relief<100&&!still.matches){
   const ring=document.createElement('i');ring.className='bandRing';orbit.append(ring)
   ring.onanimationend=()=>ring.remove()
  }
  if(!started)started=performance.now()
  paint(performance.now())
  if(!ticking&&!still.matches){ticking=true;requestAnimationFrame(tick)}
 }
 function tick(now){
  // Stops itself when Today is hidden, another form is shown or motion is off.
  if(!canvas.isConnected||!canvas.offsetParent||still.matches){ticking=false;return}
  if(now-last>=1000/FPS-3){last=now;paint(now)}
  requestAnimationFrame(tick)
 }
 function pick(list,t){
  for(const p of list){if(t<p[2])return p;t-=p[2]}
  return null
 }
 function paint(now){
  const quiet=still.matches,t=quiet?0:(now-started)/1000,list=POSES[band]
  let pose=relief&&!quiet?pick(RELIEF,(now-relief)/1000):null
  if(!pose){relief=0;pose=pick(list,t%list.reduce((s,p)=>s+p[2],0))||list[0]}
  const [r,c]=pose,k=canvas.width/SIZE,tight=band==='tight'
  const pulse=.5+.5*Math.sin(t*(tight?6.5:2.6)),tall=SIZE*(1+.007*Math.sin(t*2.6)),x=tight&&!quiet?1.1*Math.sin(t*38):0,y=SIZE+ROOM-tall
  g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,SIZE,SIZE+ROOM)
  g.drawImage(art,c*360,r*360,360,360,x,y,SIZE,tall)
  const lit=(row,alpha)=>{g.globalAlpha=alpha;g.drawImage(fx,c*180,row*180,180,180,x,y,SIZE,tall)}
  g.globalCompositeOperation='screen'
  if(tight){
   g.globalCompositeOperation='source-over';lit(3,1)
   g.globalCompositeOperation='screen';lit(2,.55+.45*pulse)
  }else if(band==='loose'&&r===0)lit(0,.55+.45*pulse)
  else if(r===3)lit(1,(band==='loose'||relief?.55:.2)+.3*pulse)
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
  if(tight){
   const hx=x+(HEAD[c][0]-22)/2,hy=y+(HEAD[c][1]+14)/2
   g.strokeStyle='#ff704be6';g.lineWidth=2.5;g.beginPath()
   ;[-150,-122,-94,-66,-38].forEach((deg,i)=>{
    const a=deg*Math.PI/180,near=31+4.5*pulse+1.5*Math.sin(t*9+i),far=near+11+4*pulse
    g.moveTo(hx+near*1.05*Math.cos(a),hy+near*Math.sin(a));g.lineTo(hx+far*1.05*Math.cos(a),hy+far*Math.sin(a))
   })
   g.stroke()
  }
 }
 // Coming back to Today, or a new day while the app was in the background.
 const wake=()=>{if(document.hidden||$('today').hidden)return;if(day!==db.days[key()])draw();else mount()}
 addEventListener('hashchange',()=>setTimeout(wake));addEventListener('pageshow',wake);document.addEventListener('visibilitychange',wake)
 return {show}
})()
