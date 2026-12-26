// The Underworld (map 2): where everything is. All numbers are metres (one metre is 12 map steps), x to the right, y down,
// on a map of 1750 by 1750. The drawing and walking is in underworld.js. To move a place, change its row here: roads,
// bridges, wall openings, lanterns and buildings work themselves out from these lists.
window.UnderworldMap=(()=>{
 const SIZE=1750
 const START=[1610,1590]
 // ===== PLACES: id, name, x, y, yard (half width, half height, 'paved' or 'earth', or null), what stands there =====
 // A thing is [art, x and y from the middle of the place, height in map steps, 1 = mirrored]. `main` = one of the ten big places.
 const PLACES=[
  {id:'start',name:'Start',at:START,yard:[9,6,'earth'],things:[['banner',-9,-5,120],['banner',9,-5,120,1]]},
  {id:'rope',name:'Where the rope breaks',at:[1395,1500],yard:[24,15,'earth'],things:[['tree',-27,14,230]]},
  {id:'springs',name:'Yellow springs',at:[1645,1405],yard:[17,9,'earth'],things:[]},
  {id:'inn',name:'Souls’ inn',at:[1480,1325],yard:[17,9,'earth'],things:[['inn',0,-9,360]]},
  {id:'flowers',name:'Red flower fields',at:[1240,1620],yard:[10,7,'earth'],things:[['grave',-8,-6,90]]},
  {id:'lookout',name:'Home lookout',at:[1430,1682],yard:[15,8,'earth'],things:[]},
  {id:'gate',name:'Ghost Gate',main:1,at:[1190,1452],yard:[25,20,'paved'],things:[['banner',-19,-21,150],['banner',19,-21,150,1]]},
  {id:'town',name:'Town of waiting souls',main:1,at:[800,1385],yard:[24,16,'paved'],things:[['house',-34,-12,190],['house',34,-14,190,1],['house',-46,14,190],['stall',26,16,130],['house',-20,-26,190],['inn',10,-30,300],['house',50,8,190],['hut',-32,34,160],['house',38,36,190,1]]},
  {id:'camp1',name:'Camp shrine',at:[960,1550],yard:[13,9,'earth'],things:[['shrine',0,-5,150]]},
  {id:'market',name:'Lantern market',at:[700,1610],yard:[22,13,'paved'],things:[['stall',-20,-10,140],['stall',-7,-14,140,1],['stall',7,-14,140],['stall',20,-10,140,1],['house',30,8,190],['lantern',-12,8,110],['lantern',12,8,110]]},
  {id:'opera',name:'Ghost opera',at:[470,1660],yard:[19,12,'paved'],things:[['hall',0,-10,330],['banner',-18,-4,150],['banner',18,-4,150,1]]},
  {id:'hill',name:'Grave hill',at:[540,1430],yard:[12,8,'earth'],graves:46,things:[['tree',12,-12,280]]},
  {id:'soup',name:'Old lady’s soup',at:[1010,1265],yard:[12,8,'earth'],things:[['hut',0,-7,180],['stall',14,-3,130]]},
  {id:'stone',name:'Three lives stone',at:[640,1235],yard:[13,9,'paved'],things:[['spire',0,-6,250]]},
  {id:'mill',name:'Drowned mill',at:[170,1560],yard:[13,8,'earth'],things:[['hut',0,-7,230],['tree',-17,-3,210]]},
  {id:'reeds',name:'Reed huts',at:[280,1370],yard:[14,9,'earth'],things:[['hut',-14,-9,170],['hut',4,-13,170,1],['hut',19,-6,160]]},
  {id:'ferry',name:'Ferry',at:[385,1165],yard:[10,7,'earth'],things:[['hut',-13,-6,160],['lantern',9,-6,110]]},
  {id:'headless',name:'Headless camp',at:[110,1090],yard:[17,12,'earth'],things:[['banner',-15,-9,150],['banner',15,-9,150,1],['stall',0,-13,140]]},
  {id:'dead',name:'City of the Wrongly Dead',main:1,at:[265,800],yard:[20,14,'paved'],things:[['hall',0,-24,300],['house',-52,-22,190],['house',52,-26,190,1],['house',-56,18,190],['hut',44,34,170],['house',-34,44,190],['hut',-78,-52,170],['house',70,60,190,1],['hut',-84,56,170]]},
  {id:'weeping',name:'Weeping tower',at:[100,640],yard:[10,7,'paved'],things:[['tower',0,-6,420]]},
  {id:'store',name:'Coin store',at:[392,655],yard:[15,10,'paved'],things:[['house',0,-9,250],['lantern',-13,-5,110],['lantern',13,-5,110]]},
  {id:'orchard',name:'Withered orchard',at:[210,470],yard:[9,6,'earth'],orchard:1,things:[]},
  {id:'terrace',name:'Mirror terrace',at:[500,420],yard:[15,10,'paved'],things:[['mirror',0,-7,230]]},
  {id:'bones',name:'Bone garden',at:[130,140],yard:[14,9,'earth'],graves:22,things:[['tree',-14,-8,260],['tree',15,-6,220,1]]},
  {id:'judge',name:'Judge’s house',at:[480,130],yard:[14,9,'paved'],things:[['house',0,-9,250]]},
  {id:'emerald',name:'Emerald Cloud Palace',main:1,at:[300,300],yard:[28,17,'paved'],things:[['hall',0,-16,430],['lantern',-20,-9,120],['lantern',20,-9,120],['tower',-40,-14,330],['tower',40,-14,330,1]]},
  {id:'oldbridge',name:'Old stone bridge',at:[690,122],yard:[10,7,'earth'],things:[['grave',9,-6,100]]},
  {id:'camp2',name:'Camp shrine',at:[850,370],yard:[13,9,'earth'],things:[['shrine',0,-5,150]]},
  {id:'fiends',name:'Fiends’ caves',at:[960,130],yard:[16,11,'earth'],things:[['spire',-15,-10,330],['spire',14,-11,300],['spire',0,-14,380],['banner',-9,-5,140]]},
  {id:'shade',name:'Shade Mountain',main:1,at:[1130,265],yard:[24,16,'earth'],things:[['spire',-24,-14,420],['spire',24,-15,440],['spire',0,-20,450]]},
  {id:'lost',name:'Lost shrine',at:[1350,130],yard:[11,8,'earth'],things:[['shrine',0,-6,190],['tree',-14,-4,230]]},
  {id:'wheel',name:'Wheel of rebirth',main:1,at:[1545,215],yard:[29,20,'paved'],things:[['wheel',0,-15,500],['lantern',-25,-8,120],['lantern',25,-8,120]]},
  {id:'barracks',name:'Barracks',at:[1340,400],yard:[18,12,'earth'],things:[['house',-14,-12,210],['house',14,-12,210,1],['banner',0,-10,150]]},
  {id:'knives',name:'Knife hill',at:[1650,480],yard:[14,9,'earth'],spikes:26,things:[]},
  {id:'ice',name:'Ice hell',at:[1350,600],yard:[12,8,'earth'],things:[]},
  {id:'hells',name:'Eighteen hells',main:1,at:[1465,790],yard:[26,18,'paved'],things:[['tower',-27,-12,380],['tower',27,-12,380,1],['banner',-13,-15,160],['banner',13,-15,160,1]]},
  {id:'fire',name:'Fire hell',at:[1650,760],yard:[12,8,'earth'],things:[]},
  {id:'camp3',name:'Camp shrine',at:[1590,980],yard:[13,9,'earth'],things:[['shrine',0,-5,150]]},
  {id:'carters',name:'Bone carters’ camp',at:[1330,1040],yard:[16,11,'earth'],things:[['stall',-12,-9,140],['hut',10,-12,170]]},
  {id:'clothes',name:'Clothes trees',at:[1640,1135],yard:[11,7,'earth'],things:[['tree',-15,-5,280],['tree',14,-7,260,1],['tree',0,-14,300]]},
  {id:'silver',name:'Silver bridge',at:[392,868],things:[]},
  {id:'gold',name:'Gold bridge',at:[1360,850],things:[]},
  {id:'city',name:'City of Darkness',main:1,at:[875,900],yard:[22,15,'paved'],things:[['house',-62,-30,200],['house',62,-30,200,1],['house',-110,10,200],['house',110,10,200,1],['house',-60,34,200],['house',60,34,200,1],['tower',-140,-60,340],['tower',140,-60,340,1],['house',-108,-52,200],['house',108,-52,200,1]]},
  {id:'kings',name:'Hall of the Ten Kings',main:1,at:[875,745],yard:[44,26,'paved'],things:[['hall',0,-24,560],['lantern',-34,-12,130],['lantern',34,-12,130],['lantern',-34,12,130],['lantern',34,12,130],['house',-92,-20,220],['house',92,-20,220,1],['house',-150,-70,220],['house',150,-70,220,1]]}
 ]
 // ===== ROADS: points they pass through. Width classes are in ROAD (underworld.js) =====
 const ROADS={
  main:[[START,[1540,1560],[1480,1505],[1395,1500],[1330,1490],[1255,1490],[1190,1452],[1190,1370],[1140,1325],[1050,1315],[940,1345],[800,1385]]],
  loop:[[[800,1385],[640,1235],[500,1190],[385,1165],[290,1060],[265,960],[265,800],[262,700],[230,600],[210,470],[300,300],[480,250],[620,150],[760,110],[960,130],[1130,265],[1240,330],[1340,400],[1390,500],[1420,650],[1465,790],[1450,920],[1330,1040],[1180,1160],[1010,1265],[930,1340]]],
  ways:[[[265,800],[340,850],[392,868],[475,850],[620,830],[740,790],[875,745]],[[1465,790],[1360,850],[1272,834],[1120,820],[1010,790],[875,745]],[[800,1385],[850,1290],[875,1190],[875,1000],[875,900],[875,745]]],
  last:[[[875,745],[960,690],[968,600],[962,480],[1000,400],[1060,320],[1130,265]],[[1130,265],[1240,270],[1400,280],[1545,215]]],
  side:[[START,[1660,1490],[1645,1405],[1585,1350],[1530,1327],[1480,1325],[1430,1327],[1385,1355],[1350,1410],[1330,1490]],[[1395,1500],[1330,1590],[1240,1620],[1250,1680],[1340,1700],[1430,1682],[1520,1650],START],[[1240,1620],[1185,1560],[1190,1452]],
   [[960,1550],[930,1450],[900,1360]],[[960,1550],[820,1610],[700,1610],[580,1660],[470,1660],[310,1590],[170,1560],[200,1450],[280,1370],[350,1260],[385,1165]],[[700,1610],[600,1510],[540,1430],[400,1420],[280,1370]],[[540,1430],[680,1420],[800,1385]],
   [[280,1040],[180,1060],[110,1090]],[[230,600],[160,630],[100,640]],[[250,650],[320,662],[392,655],[425,580],[455,500],[500,420],[400,350],[300,300]],[[300,300],[190,240],[130,140],[300,110],[480,130],[525,170],[545,205]],
   [[500,420],[640,412],[760,385],[850,370],[930,250],[960,130]],[[850,370],[930,385],[1000,400]],[[1130,265],[1230,160],[1350,130],[1460,140],[1545,215]],[[1545,215],[1640,330],[1650,480],[1610,620],[1650,760],[1580,800],[1465,790]],[[1390,500],[1355,540],[1350,600],[1390,690],[1465,790]],
   [[1650,760],[1680,880],[1590,980],[1570,1080],[1640,1135],[1530,1130],[1420,1100],[1330,1040]],[[1450,920],[1520,960],[1590,980]]]
 }
 // ===== WATER: the River of Helplessness round the city, and where it runs out of the map. [points, half its width] =====
 const RIVER=[[[[560,-40],[600,150],[640,330],[560,480],[475,640],[455,850],[560,1040],[720,1120],[875,1130],[1050,1110],[1200,1010],[1285,830],[1250,650],[1120,520],[960,470],[790,470],[660,480],[590,430]],32],[[[500,960],[400,1080],[250,1190],[120,1240],[-40,1230]],26]]
 // Pools: x, y, half width, half height, kind
 const POOLS=[[1657,1387,13,6.5,'gold'],[1639,1380,7,3.5,'gold'],[1677,1398,6.4,3.2,'gold'],[1312,632,30,17,'ice'],[1395,628,16,10,'ice'],[1688,786,30,17,'lava'],[1588,716,17,10,'lava'],[60,1480,30,18,'marsh'],[360,1480,26,14,'marsh'],[110,1660,34,18,'marsh'],[240,1640,20,12,'marsh'],[420,1560,18,10,'marsh'],[540,340,20,11,'marsh']]
 // Single things that belong to no yard: [art, x, y, height, 1 = mirrored]. They stand exactly here, so keep them off the roads.
 const DRESS=[
  // Souls' inn: a table outside, wine by the door, wood against the wall, the well, a cart that lost its load, the shrine
  ['table',1465,1319,62],['jars',1491,1318.5,42],['wood',1453,1316,34],['well',1521,1322,104],['cart',1448,1340,70],['shrine',1507,1320,125],
  // where the rope breaks: the rope itself, and a cart somebody left at the roadside
  ['rope',1403,1508,96],['cart',1411,1486,78,1],['lantern',1421,1507,110],['lantern',1370,1505,110],['boulder',1381,1486,58],
  // the springs: offerings on the path side
  ['burner',1645,1396.5,60],['jars',1665,1406,36],
  // home lookout: a lantern on each side of the steps, incense beside them
  ['lantern',1417,1673,110],['lantern',1443,1673,110],['burner',1448.5,1674,62],
  // before the Ghost Gate: incense for those who go through
  ['burner',1180,1434,80],['burner',1200,1434,80],
  // chained stakes on both sides of the gate's steps, paper charms strung up to hold the dead back
  ['stake',1175.5,1431.5,104],['stake',1204.5,1431.5,104,1],['charms',1163,1433,84],['charms',1217,1433,84,1],
  // where the rope breaks: charms behind the yard, and the tablet of somebody nobody remembers
  ['charms',1390.5,1484,84],['tablet',1373,1489,80],['post',1417.5,1488,96],
  // beside the inn, and at the start
  ['post',1455.5,1331.5,92],['tablet',1594,1581.6,78],
  // one soul by the first lantern, others where the light just reaches
  ['hand',1549.5,1557,62],['hands',1583,1346.5,58,1],['hand',1256.5,1604.5,60],
  // the town: lanterns round the yard where the souls wait
  ['lantern',781,1374,110],['lantern',819.5,1374.5,110],['lantern',775.5,1401,110],['lantern',811,1408,110],
  // the carters' camp, where the prisoner cart stands
  ['lantern',1346,1045,110]]
 const TERRACES=[[1430,1675,43]]   // the foot of the steps, and how wide
 // Which kind of bridge a road gets where it crosses the river: the nearest of these.
 const BRIDGES=[[464,853,'silver'],[1275,833,'gold'],[875,1130,'thin'],[640,412,'stone'],[600,163,'stone'],[383,1135,'wood'],[960,478,'stone']]
 // ===== WALLS. An opening is left where a road goes through. `gate` puts a gate house in it =====
 const WALLS=[
  {name:'ghost',pts:[[1098,1790],[1090,1680],[1100,1580],[1092,1480],[1100,1405],[1130,1396],[1190,1395],[1250,1394],[1300,1360],[1330,1290],[1390,1230],[1500,1208],[1620,1216],[1790,1210]],curve:1,gate:380},
  {name:'city',pts:[[665,585],[1085,585],[1085,975],[665,975],[665,585]],gate:330},
  {name:'dead',pts:[[150,700],[380,700],[380,905],[150,905],[150,700]],gate:270}]
 // ===== COUNTRY: ground colour and what grows there. The first that holds a point counts =====
 // tint: colour laid over the ground. trees, rocks, lilies, graves: how thick, 0 to 1. mist: how foggy.
 const COUNTRY=[
  {name:'City of Darkness',blob:[[655,560],[870,540],[1080,570],[1180,720],[1170,900],[1060,1020],[875,1060],[690,1010],[570,870],[570,700]],tint:'#9ea3c4',trees:.03,rocks:.06,lilies:0},
  {name:'Yellow Springs',blob:[[1130,1400],[1300,1360],[1390,1240],[1500,1210],[1900,1210],[1900,1900],[1100,1900],[1095,1560]],tint:'#e8d3b4',trees:.10,rocks:.09,lilies:.12,money:1,grim:1},
  {name:'Marsh of the drowned',blob:[[-150,1290],[250,1230],[560,1330],[600,1560],[560,1900],[-150,1900]],tint:'#9fc0b0',trees:.12,rocks:.05,lilies:.02,mist:1},
  {name:'City of the Wrongly Dead',blob:[[-150,540],[200,560],[430,620],[440,900],[330,1120],[-150,1180]],tint:'#aba3bd',trees:.09,rocks:.10,lilies:0,graves:.04},
  {name:'Emerald Cloud',blob:[[-150,-150],[560,-150],[600,250],[540,480],[250,540],[-150,520]],tint:'#a3c6ba',trees:.15,rocks:.07,lilies:0},
  {name:'Wheel',blob:[[1430,-150],[1900,-150],[1900,350],[1560,370],[1440,250]],tint:'#d6c890',trees:.05,rocks:.07,lilies:.05},
  {name:'Shade Mountain',blob:[[740,-150],[1500,-150],[1420,330],[1200,450],[860,440],[720,250]],tint:'#88879f',trees:.12,rocks:.20,lilies:0,mist:1},
  {name:'Eighteen hells',blob:[[1300,450],[1900,360],[1900,1130],[1500,1110],[1330,960],[1290,700]],tint:'#c99a92',trees:.05,rocks:.22,lilies:0},
  {name:'Grey plain',tint:'#bdb8bb',trees:.10,rocks:.08,lilies:.02}]
 const FIELDS=[[1250,1575,95,60],[1290,1650,70,36],[1430,1590,80,40],[1570,1660,60,26]]   // thick red flowers: x, y, half width, half height
 // ===== MOUNTAINS: masses of rock nobody can cross: x, y, half width, half height. Roads are kept free =====
 const PEAKS=[[1040,300,58,62],[1235,235,66,30],[1130,350,64,40],[1200,400,60,36],[1060,200,50,50],[1235,90,70,40],[870,220,38,64],[860,60,60,34],[1440,350,44,40],[1470,440,44,40],[1545,520,46,60],[1530,650,50,50],[1700,620,34,60],[1560,890,44,40],[1700,1010,40,60],[1470,1020,50,34],[1480,1170,60,20],[1560,330,50,30],[740,250,40,60],[60,860,60,70],[40,520,50,50],[1100,1270,40,16],[760,1240,46,30],[460,1290,46,30],[420,60,60,20],[370,440,40,40]]
 const EDGE=[16,34]   // the outer rim of the map: nobody gets past the first, rocks stand up to the second
 return {SIZE,START,PLACES,ROADS,RIVER,POOLS,DRESS,TERRACES,BRIDGES,WALLS,COUNTRY,FIELDS,PEAKS,EDGE}
})()
