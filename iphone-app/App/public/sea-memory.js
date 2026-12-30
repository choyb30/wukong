// One document owns each map. Weak handles let the tile cache evict normally.
const SeaMemory=(()=>{
 const images=new Set(),surfaces=new Set()
 const remember=(set,value)=>{
  if(typeof WeakRef!=='undefined'){
   if(set.size>=96)for(const ref of set)if(!ref.deref())set.delete(ref)
   set.add(new WeakRef(value))
  }
  return value
 }
 function release(){
  let pixels=0,count=0
  for(const ref of surfaces){
   const sheet=ref.deref()
   if(sheet){pixels+=sheet.width*sheet.height;sheet.width=0;sheet.height=0}
  }
  for(const ref of images){
   const img=ref.deref()
   if(img){count++;img.onload=null;img.onerror=null;img.removeAttribute('src')}
  }
  images.clear();surfaces.clear()
  return {pixels,count}
 }
 return {canvas:()=>remember(surfaces,document.createElement('canvas')),image:()=>remember(images,new Image()),release}
})()
