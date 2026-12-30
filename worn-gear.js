// Wukong with the gear he really wears, piece by piece, on the Equipment screen (Hayden, 2026-12-30). Display only.
// Only small Wukong (form 0) so far; the other forms keep their own painting. art/worn-small.webp and SMALL below come from
// tools/build-worn-gear.py: per slot and tier [x, y, width, height in the picture, then where it goes on him].
// Which picture a tier shows is Gear.look (no jade before he is a Warrior, no gold before he is the Monkey King).
const WornGear=(()=>{
 // ===== WORN GEAR TUNING =====
 const WIDE=420,TALL=598          // size of the painting the places are measured in
 const HEIGHT=478                 // how tall he stands on the sheet (the sheet is 400 x 620)
 const ORDER=['shoes','pants','chest','belt','gloves','shoulders']   // from under to over; his face and headband come last
 // ============================
 const SMALL={"body":{"0":[0,0,382,521,20,5]},"face":{"0":[386,0,297,258,35,5]},"chest":{"0":[419,525,136,150,109,244],"1":[559,525,157,149,103,245],"2":[0,525,236,154,71,240]},"pants":{"0":[720,525,177,142,85,374],"1":[240,525,175,153,89,371],"2":[0,683,175,134,89,371]},"shoulders":{"0":[179,683,243,121,68,256],"1":[901,525,223,136,72,239],"2":[426,683,72,99,225,237]},"belt":{"0":[259,821,145,90,105,371],"1":[502,683,134,95,106,367],"2":[873,683,129,91,106,371]},"shoes":{"0":[641,821,230,88,67,503],"1":[640,683,229,91,69,507],"2":[408,821,229,89,68,503]},"head":{"0":[200,916,197,58,76,57],"1":[875,821,199,60,76,56],"2":[0,916,196,59,76,57]},"gloves":{"1":[0,821,255,91,59,363],"2":[687,0,287,156,40,330]}}
 let art=null
 const load=()=>{if(!art){art=SeaMemory.image();art.src='art/worn-small.webp'}return art}
 const has=form=>form===0&&load().naturalWidth>0
 // Feet at (x, ground). `tiers` = tier per slot, 0 to 4.
 function draw(c,x,ground,tiers,breath=1){
  const k=HEIGHT/TALL,put=b=>{if(b)c.drawImage(art,b[0],b[1],b[2],b[3],x+(b[4]-MIDDLE)*k,ground-(TALL-b[5])*k*breath,b[2]*k,b[3]*k*breath)}
  put(SMALL.body[0]);for(const s of ORDER)put(SMALL[s][Gear.look(s,tiers[s]||0)]);put(SMALL.face[0]);put(SMALL.head[Gear.look('head',tiers.head||0)])
 }
 const MIDDLE=176                 // the middle of his feet in the painting
 return {load,has,draw}
})()
window.WornGear=WornGear
