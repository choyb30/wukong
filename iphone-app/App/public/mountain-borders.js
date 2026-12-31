// Where Map 1 changes from bamboo to pine to snow. The borders run along the cliffs of
// mountain-ledges.js, and wander softly where there is no cliff. Loaded after it, before app.js.
const MountainBorders=(()=>{
 // BORDER TUNING (map units)
 const FALLS={x0:12150,x1:14700}        // the snow border climbs behind the Water Curtain Fall here
 const EAST_SNOW=9650                   // how far down the snow comes, east of the fall
 const PINE_EAST=12350                  // where the pine terrace ends, towards the fall
 const GORGE_EAST=12150                 // where the dark gorge floor ends, towards the river basin
 const SOFT={cliff:46,open:420}         // width of the change at a cliff, and on open ground
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t)
 const ledge=n=>MountainLedge.list.find(l=>l.LEDGE.name===n)
 const wander=x=>240*Math.sin(x/1270)+120*Math.sin(x/463+1)+50*Math.sin(x/171)
 // Tables, one entry every 32 units, because the map asks for these thousands of times a tile.
 const STEP=32,N=900;let snowY,snowS,pineY,pineS
 function build(){
  snowY=new Float32Array(N);snowS=new Float32Array(N);pineY=new Float32Array(N);pineS=new Float32Array(N)
  const top=ledge('ravine'),low=ledge('pine'),east=ledge('basin'),full=MountainLedge.HEIGHT
  const cliff=(l,x)=>x>l.LEDGE.x0&&x<l.LEDGE.x1?ease(clamp(l.tall(x)/full,0,1)):0
  for(let i=0;i<N;i++){
   const x=i*STEP,a=cliff(top,x),b=cliff(low,x),t=ease(clamp((x-FALLS.x0)/(FALLS.x1-FALLS.x0),0,1))
   snowY[i]=mix(top.lip(Math.min(x,FALLS.x0))+58,x>18000?Math.min(EAST_SNOW,east.lip(x)-900):EAST_SNOW,t)+wander(x)*(1-a)*(x<FALLS.x0?.6:1);snowS[i]=mix(SOFT.open,SOFT.cliff,a)
   pineY[i]=low.lip(x)+58+wander(x+900)*(1-b)*.6;pineS[i]=mix(SOFT.open,SOFT.cliff,b)
  }
 }
 const side=(x,y,Y,S)=>{const i=clamp(Math.round(x/STEP),0,N-1),r=45*Math.sin(x/83+y/140)+25*Math.sin(y/47-x/61);return (Y[i]+r*S[i]/SOFT.open-y)/S[i]}   // above 0: uphill
 const eastOf=(y,edge)=>edge+260*Math.sin(y/610+1)+130*Math.sin(y/233)
 // The Jade River's middle line (firstMap.river, in percent of the map).
 const river=x=>{const R=firstMap.river,u=x/edge*100;for(let i=1;i<R.length;i++)if(u>=R[i][0])return mix(R[i][1],R[i-1][1],(u-R[i][0])/(R[i-1][0]-R[i][0]))*edge/100;return 1e9}
 const wide=v=>ease(clamp(v+.5,0,1))
 // How much of each ground lies here, 0 to 1. Pine carries on under the snow.
 const WEIGHT={
  'Northern Ravine':(x,y)=>wide(side(x,y,snowY,snowS)),
  'Pine Terrace':(x,y)=>wide(side(x,y,pineY,pineS))*wide((eastOf(y,PINE_EAST)-x)/900),
  gorge:(x,y)=>(1-wide(side(x,y,pineY,pineS)))*wide((river(x)-y)/260)*wide((eastOf(y,GORGE_EAST)-x)/1100)
 }
 // Which of the two cold regions a spot is in, or null.
 function region(x,y){
  if(!snowY)build()
  if(side(x,y,snowY,snowS)>0)return 'Northern Ravine'
  return side(x,y,pineY,pineS)>0&&x<eastOf(y,PINE_EAST)?'Pine Terrace':null
 }
 let small=null
 // Is any of this region on a 512 tile? Asked first, so nothing is painted for the others.
 function touches(name,X,Y){
  if(!snowY)build()
  const f=WEIGHT[name];for(let j=0;j<18;j++)for(let i=0;i<18;i++)if(f(X-16+i*32,Y-16+j*32)>0)return true
  return false
 }
 // Keep only this region's share of what is drawn on a 512 tile. False if none of it is here.
 function mask(g,name,X,Y,k=1){   // k: pixels per map unit of that sheet
  if(!snowY)build()
  const n=35,data=new Uint8ClampedArray(n*n*4),f=WEIGHT[name];let most=0,least=1
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=f(X+(i-1)*16,Y+(j-1)*16);if(v>most)most=v;if(v<least)least=v;data[4*(j*n+i)+3]=Math.round(255*v)}
  if(!most)return false
  if(least>=1)return true
  if(!small){small=document.createElement('canvas');small.width=small.height=n}
  small.getContext('2d').putImageData(new ImageData(data,n,n),0,0)
  g.save();g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(small,-24,-24,560,560);g.restore()
  return true
 }
 const has=name=>name in WEIGHT
 return {build,region,mask,touches,has,WEIGHT}
})()
window.MountainBorders=MountainBorders
