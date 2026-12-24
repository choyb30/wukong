const WolfCave=(()=>{
 const MOUTH={x:24700,wide:380,hole:[.405,.61],foot:.93}
 const TRACK=[[172,-335],[205,-470],[420,-760],[1300,-1030],[2300,-1330],[3150,-1800],[3900,-2130],[4480,-2290]]
 const HOLE=[-1.24,-.94]
 const mouthArt=SeaMemory.image();mouthArt.src='art/wolf-mouth.webp'
 let N=null,M=null
 const ledge=()=>MountainLedge.list.find(l=>l.LEDGE.name==='den')
 function smooth(P){const out=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],d=P[i+2]||c;for(let k=0;k<10;k++){const t=k/10,q=(p)=>.5*(2*b[p]+(c[p]-a[p])*t+(2*a[p]-5*b[p]+4*c[p]-d[p])*t*t+(3*b[p]-a[p]-3*c[p]+d[p])*t*t*t);out.push({x:q(0),y:q(1)})}}const e=P.at(-1);out.push({x:e[0],y:e[1]});return out}
 function roads(w,nodes){
  N=nodes[9];M={x:MOUTH.x,y:ledge().lip(MOUTH.x)+MountainLedge.HEIGHT+18}
  const pts=smooth([...TRACK.map(([x,y])=>[N.x+x,N.y+y]),[M.x-20,M.y+170],[M.x,M.y+70],[M.x,M.y-6]])
  const path=new Path2D();pts.forEach((p,i)=>path[i?'lineTo':'moveTo'](p.x,p.y));w.spurs.push({to:'wolf-den',pts,path})
  w.clearings.push({x:M.x,y:M.y+90,r:190})
 }
 function hole(u,v){const a=Math.atan2(v,u);return a>HOLE[0]&&a<HOLE[1]}
 function clear(X,Y,out){}
 function solid(){return false}
 function draw(g,r,cy,h,front){
  if(!M||!mouthArt.naturalWidth)return
  if((M.y>r.py+14)!==!!front)return
  const w=MOUTH.wide,k=w/mouthArt.naturalWidth;g.drawImage(mouthArt,M.x-r.px+200-w/2,M.y-r.py+cy-mouthArt.naturalHeight*k*MOUTH.foot,w,mouthArt.naturalHeight*k)
 }
 return {roads,hole,clear,solid,draw,get at(){return M}}
})()
window.WolfCave=WolfCave
