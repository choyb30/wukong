// The tree under Wukong on Home matches the story area (Hayden, 2026-12-31): blossom, bamboo leaves, temple pine, snow, coral, bare in the Underworld.
// The tree is part of his films, so the films keep playing as they are: the shader in home-ui-v2.js cuts him out with `matte` (his outline, one small
// picture per two film frames) and draws him over the area's `tree`. Pictures come from tools/home-trees/. The first mountain keeps the films' own tree.
window.HomeTrees=(()=>{
 // HOME TREES TUNING
 const AREAS=['peach','bamboo','lingtai','frost','palace','underworld']
 const WARRIOR='disciple'                       // this film has a tree of its own
 const X=[282/1280,986/1280],COLS=12,CELL=180,STEP=1/12   // must match tools/home-trees/matte.py: the part of the film's width the outlines cover, columns, height of one, seconds each
 const ART='art/home-ui/trees/'
 // ---- end of tuning ----
 const have=new Map(),told=new Set(),body=document.body
 const picture=src=>{
  let p=have.get(src);if(p)return p
  p={img:new Image(),state:'wait'};have.set(src,p)
  p.img.onload=()=>{p.state='ok';told.forEach(f=>f())}
  p.img.onerror=()=>{p.state='bad';told.forEach(f=>f());setTimeout(()=>have.get(src)===p&&have.delete(src),30000)}   // no connection: the green tree meanwhile
  p.img.src=src;return p
 }
 const area=()=>AREAS.includes(body.dataset.v2Area)&&!window.TrainingGrounds?.on?body.dataset.v2Area:''
 const treeSrc=(a,film)=>`${ART}${film.includes(WARRIOR)?'warrior':'tree'}-${a}.webp`
 // for a film: null = its own tree, 'wait' = still loading, else the two pictures
 function forFilm(film){
  const a=area();if(!a||!film)return null
  const tree=picture(treeSrc(a,film)),matte=picture(ART+'matte/'+film.split('/').pop().replace('.mp4','.webp'))
  if(tree.state==='bad'||matte.state==='bad')return null
  if(tree.state!=='ok'||matte.state!=='ok')return 'wait'
  return {tree:tree.img,matte:matte.img,rows:Math.round(matte.img.naturalHeight/CELL)}
 }
 // column and row of the outline at this moment of the film
 function cell(time,length,rows){
  const last=Math.min(COLS*rows,Math.ceil((length||99)/STEP-.01))-1,n=Math.max(0,Math.min(last,Math.floor(time/STEP+.02)))
  return [n%COLS,Math.floor(n/COLS)]
 }
 return {AREAS,X,COLS,area,forFilm,cell,treeSrc,onLoad:f=>told.add(f)}
})()
