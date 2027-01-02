// Wukong's five painted forms.
// Awakening is cut from Hayden's 4x4 sheet by tools/cut-forms.py.
// Infant, Disciple, Warrior and Monkey King fight bare-handed and walk and run in eight
// directions; their sheets (five each) are cut by tools/cut-moves.py.
// Used by the game and by the Dragon Palace page. It only draws: no input,
// saves or fight rules live here.
const WukongForms=(()=>{
 // ===== LOOK TUNING · one number per form: Awakening, Infant, Disciple, Warrior, Monkey King =====
 const HEIGHT=[52,58,64,68,72]     // height on screen, feet to hair (plumes come on top)
 const IDLE_FPS=[1.4,3,3,3,2.6]    // breathing speed when standing still
 const RUN_SPEED=[1,.9,.85,.8,.75] // leg speed (1 = matches walking pace)
 const RUN_FROM=[170,145]          // he breaks into a run above the first speed and drops to a walk below the second (walk is 125, run 300: MAP_WALK, MAP_RUN in app.js)
 const RUN_SIZE=.97                // size of his running pictures next to the walking ones
 const TURN=[.38,.92]              // how steeply he moves (0-1) before he turns diagonal, then fully front or back
 const LUNGE=[4,4,8,11,14]          // how far he steps into a basic punch
 const PUNCH_AT=[.18,.68]          // part of a basic attack (0-1) when the arm is out
 const DEATH_FALL=[.25,.6]         // seconds: when he starts to fall, when he is flat on his back
 const SHADOW={dark:.64,wide:.5,tall:.145} // shadow under his feet: darkness 0-1, then half its width and half its depth as parts of his height

 const names=['awakening','infant','disciple','warrior','monkeyking']
 const packed=[208,253,252,252,222]    // the same heights inside the art files
 // Which frames play, in order.
 const idle=[[0,0,3,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3]]
 const run=[[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3]]
 // Monkey King's cape and plumes jump across in his first picture from behind, so it is left out.
 const steps=[{},{},{},{},{walkup:[1,2,3,2],runup:[1,2,3,2]}]
 // Diagonal walking. Upright 3 shows his chest and upleft 2 turns his head away, so they are left out.
 const diagonal={upright:[0,1,2,1],upleft:[0,3,1,3],downright:[0,1,2,3],downleft:[0,1,2,3]}
 // Infant only: how far through a swing (0-1) the 2nd, 3rd and 4th attack frames start.
 // The blow lands at .45, so frame 3 must be showing by then.
 const swingAt=[[.2,.42,.8],[.2,.42,.8],[.2,.42,.8],[.22,.42,.8],[.2,.42,.8]]
 // Each frame: [x, y, width, height, feet x, feet y] in art/form-<name>.webp (awakening: art/small-wukong.webp, infant: art/second-wukong.webp, disciple: art/third-wukong.webp, warrior: art/fourth-wukong.webp).
 const table={
  awakening:{"down0":[480,877,159,209,59.4,207.9],"down1":[0,1089,156,208,82.9,208.7],"down2":[158,1089,161,208,104.0,206.0],"down3":[641,877,167,209,97.4,208.3],"up0":[821,226,171,216,105.9,214.6],"up1":[994,226,141,216,52.1,215.6],"up2":[1137,226,173,215,61.8,213.3],"up3":[429,446,162,214,60.2,213.7],"run0":[455,663,214,211,139.3,211.0],"run1":[402,226,205,217,127.7,214.6],"run2":[671,663,212,211,138.0,210.4],"run3":[885,663,211,211,135.9,212.9],"downright0":[609,226,210,217,136.0,217.8],"downright1":[739,0,196,218,123.4,219.6],"downright2":[0,663,210,212,138.0,216.0],"downright3":[937,0,201,218,123.5,215.9],"upright0":[839,446,234,213,151.4,211.7],"upright1":[1140,0,238,218,153.2,215.5],"upright2":[1075,446,229,213,147.9,210.8],"upright3":[593,446,244,214,162.0,213.5],"idle0":[0,877,158,210,62.6,207.9],"idle1":[1040,1299,179,192,84.8,191.9],"idle2":[0,226,196,218,82.6,217.1],"idle3":[0,1299,161,201,64.0,200.4],"downleft0":[526,0,211,219,72.1,218.0],"downleft1":[333,0,191,220,65.3,218.9],"downleft2":[0,446,201,215,67.3,215.3],"downleft3":[198,226,202,218,76.6,217.1],"upleft0":[212,663,241,212,78.7,208.8],"upleft1":[203,446,224,215,79.8,213.6],"upleft2":[1098,663,223,211,77.8,209.9],"upleft3":[810,877,228,209,82.4,210.7],"ready0":[524,1502,203,184,120.8,182.8],"ready1":[0,1693,228,173,145.7,171.7],"dash0":[805,1089,250,202,163.2,199.0],"dash1":[321,1089,251,207,162.1,205.4],"attack0":[1057,1089,230,202,117.8,202.8],"attack1":[163,1299,252,201,156.8,208.5],"attack2":[753,1299,285,198,168.8,202.2],"attack3":[975,1502,200,174,120.4,173.6],"jab0":[230,1693,255,170,155.9,172.6],"jab1":[234,1502,288,186,177.3,202.2],"hit0":[574,1089,229,207,111.1,209.2],"hit1":[729,1502,244,182,114.3,195.9],"hit2":[1040,877,236,209,110.6,208.2],"hit3":[487,1693,217,163,139.6,165.0],"fall0":[0,1502,232,189,152.2,189.2],"fall1":[706,1693,277,101,173.9,101.8],"fall2":[985,1693,329,87,190.6,90.4],"fall3":[417,1299,334,199,191.6,202.3],"climb0":[0,0,160,224,78.5,221.6],"climb1":[162,0,169,224,77.5,222.5],"stone":[160,877,158,210,62.6,207.9],"ghost":[320,877,158,210,62.6,207.9]},
  infant:{"walk0":[0,778,193,253,114.0,254.0],"walk1":[473,262,144,256,93.0,253.0],"walk2":[195,778,195,253,115.0,254.0],"walk3":[799,262,147,255,96.0,253.0],"walkdown0":[317,0,135,259,73.0,256.0],"walkdown1":[0,0,133,260,71.0,256.0],"walkdown2":[454,0,131,259,59.0,256.0],"walkdown3":[1231,0,135,258,60.0,255.0],"walkup0":[430,521,128,254,56.0,252.0],"walkup1":[717,778,137,251,76.0,251.0],"walkup2":[392,778,138,253,61.0,252.0],"walkup3":[1402,1033,129,250,69.0,251.0],"walkdownright0":[619,262,178,256,111.0,254.0],"walkdownright1":[856,778,145,251,86.0,251.0],"walkdownright2":[948,262,178,255,110.0,254.0],"walkdownright3":[1003,778,145,251,87.0,251.0],"walkupright0":[135,0,180,260,94.0,258.0],"walkupright1":[587,0,147,259,83.0,258.0],"walkupright2":[736,0,165,259,78.0,259.0],"walkupright3":[1368,0,139,258,75.0,257.0],"idle0":[1128,262,141,255,84.0,255.0],"ready0":[1150,778,183,251,108.0,252.0],"ready1":[1335,778,181,251,107.0,251.0],"jab0":[0,1033,181,251,107.0,251.0],"run0":[183,1033,216,251,136.0,252.0],"run1":[560,521,180,254,109.0,252.0],"run2":[401,1033,216,251,135.0,252.0],"run3":[532,778,183,252,115.0,251.0],"rundown0":[742,521,170,254,99.0,253.0],"rundown1":[1271,262,170,255,96.0,253.0],"rundown2":[914,521,156,254,75.0,252.0],"rundown3":[1072,521,170,254,70.0,252.0],"runup0":[1443,262,142,255,67.0,254.0],"runup1":[1244,521,141,254,73.0,253.0],"runup2":[1387,521,134,254,59.0,252.0],"runup3":[0,521,142,255,73.0,253.0],"rundownright0":[182,1286,215,245,137.0,245.0],"rundownright1":[0,1286,180,247,110.0,245.0],"rundownright2":[592,1286,215,244,136.0,245.0],"rundownright3":[1281,1286,180,243,114.0,243.0],"runupright0":[211,1535,209,240,124.0,250.0],"runupright1":[619,1033,189,251,106.0,249.0],"runupright2":[0,1535,209,243,125.0,250.0],"runupright3":[810,1033,185,251,103.0,249.0],"jab1":[809,1286,234,244,113.0,245.0],"hook":[1045,1286,234,244,124.0,243.0],"attack0":[810,1535,204,216,120.0,213.0],"attack1":[903,0,183,259,120.0,263.0],"attack2":[1190,1535,199,163,131.0,161.0],"attack3":[399,1286,191,245,113.0,243.0],"hit0":[997,1033,199,251,94.0,249.0],"hit1":[1198,1033,202,251,87.0,249.0],"hit2":[422,1535,151,235,96.0,233.0],"hit3":[0,262,185,257,104.0,254.0],"fall0":[575,1535,233,221,98.0,220.0],"fall1":[1016,1535,172,191,117.0,190.0],"fall2":[0,1780,221,162,132.0,161.0],"fall3":[0,1944,267,68,154.0,67.0],"legs0":[1144,1780,192,131,113.0,132.0],"legs1":[617,1780,141,136,92.0,134.0],"legs2":[760,1780,195,133,115.0,134.0],"legs3":[360,1780,141,139,95.0,136.0],"idle1":[187,262,141,257,84.0,257.0],"idle2":[1088,0,141,259,84.0,259.0],"idle3":[330,262,141,257,84.0,257.0],"stone":[144,521,141,255,84.0,255.0],"ghost":[287,521,141,255,84.0,255.0],"jab0_top":[503,1780,112,138,47.0,251.0],"jab1_top":[957,1780,185,132,64.0,245.0],"hook_top":[1338,1780,183,130,73.0,243.0],"attack3_top":[223,1780,135,153,57.0,243.0]},
  disciple:{"walk0":[1190,519,190,251,112.0,252.0],"walk1":[720,262,144,253,93.0,252.0],"walk2":[1168,774,195,250,115.0,252.0],"walk3":[866,262,149,253,98.0,252.0],"walkdown0":[134,0,135,259,74.0,257.0],"walkdown1":[0,0,132,260,69.0,258.0],"walkdown2":[271,0,131,259,61.0,257.0],"walkdown3":[404,0,135,259,60.0,257.0],"walkup0":[146,262,130,254,57.0,252.0],"walkup1":[1382,519,138,251,75.0,251.0],"walkup2":[1165,0,139,255,62.0,252.0],"walkup3":[0,774,130,251,68.0,252.0],"walkdownright0":[1017,262,177,253,109.0,252.0],"walkdownright1":[278,262,147,254,87.0,253.0],"walkdownright2":[1196,262,177,253,109.0,252.0],"walkdownright3":[1375,262,147,253,89.0,252.0],"walkupright0":[427,262,148,254,83.0,252.0],"walkupright1":[0,519,146,253,82.0,252.0],"walkupright2":[577,262,141,254,76.0,253.0],"walkupright3":[148,519,146,253,82.0,252.0],"idle0":[1306,0,144,255,84.0,252.0],"ready0":[483,519,187,252,111.0,250.0],"ready1":[672,519,184,252,107.0,250.0],"jab0":[858,519,185,252,107.0,250.0],"run0":[640,1279,216,245,135.0,246.0],"run1":[599,1027,181,248,110.0,247.0],"run2":[858,1279,215,245,133.0,246.0],"run3":[1270,1027,183,247,116.0,246.0],"rundown0":[132,774,146,251,75.0,250.0],"rundown1":[280,774,135,251,71.0,250.0],"rundown2":[417,774,135,251,63.0,250.0],"rundown3":[554,774,144,251,68.0,250.0],"runup0":[700,774,142,251,67.0,250.0],"runup1":[1365,774,142,250,73.0,249.0],"runup2":[844,774,134,251,60.0,250.0],"runup3":[1045,519,143,252,72.0,250.0],"rundownright0":[0,1279,221,247,132.0,247.0],"rundownright1":[223,1279,194,246,118.0,245.0],"rundownright2":[419,1279,219,246,131.0,246.0],"rundownright3":[1075,1279,181,244,110.0,245.0],"runupright0":[212,1528,210,242,124.0,250.0],"runupright1":[0,1027,190,250,105.0,249.0],"runupright2":[0,1528,210,243,124.0,250.0],"runupright3":[980,774,186,251,102.0,249.0],"jab1":[782,1027,241,248,117.0,247.0],"hook":[1025,1027,243,248,127.0,247.0],"attack0":[814,1528,231,224,127.0,222.0],"attack1":[687,0,184,257,118.0,259.0],"attack2":[1236,1528,217,156,141.0,155.0],"attack3":[1258,1279,202,244,129.0,243.0],"hit0":[192,1027,201,250,95.0,249.0],"hit1":[395,1027,202,249,87.0,248.0],"hit2":[424,1528,155,233,96.0,232.0],"hit3":[296,519,185,253,104.0,251.0],"fall0":[581,1528,231,228,100.0,227.0],"fall1":[1047,1528,187,187,123.0,185.0],"fall2":[0,1773,239,150,142.0,147.0],"fall3":[0,1925,262,74,153.0,72.0],"legs0":[617,1773,192,133,113.0,134.0],"legs1":[949,1773,129,132,93.0,131.0],"legs2":[1080,1773,195,132,115.0,134.0],"legs3":[811,1773,136,133,97.0,132.0],"idle1":[873,0,144,257,84.0,254.0],"idle2":[541,0,144,259,84.0,256.0],"idle3":[1019,0,144,257,84.0,254.0],"stone":[1452,0,144,255,84.0,252.0],"ghost":[0,262,144,255,84.0,252.0],"jab0_top":[1416,1773,118,130,48.0,250.0],"jab1_top":[426,1773,189,134,65.0,247.0],"hook_top":[241,1773,183,135,67.0,247.0],"attack3_top":[1277,1773,137,132,64.0,243.0]},
  warrior:{"walk0":[1083,0,195,258,112.0,258.0],"walk1":[705,269,136,255,87.0,254.0],"walk2":[534,0,196,259,115.0,260.0],"walk3":[0,269,142,256,95.0,254.0],"walkdown0":[399,0,133,266,76.0,265.0],"walkdown1":[0,0,132,267,73.0,264.0],"walkdown2":[134,0,130,267,59.0,264.0],"walkdown3":[266,0,131,267,56.0,265.0],"walkup0":[843,269,132,255,57.0,255.0],"walkup1":[977,269,135,255,75.0,257.0],"walkup2":[1114,269,138,255,62.0,254.0],"walkup3":[1254,269,130,255,69.0,257.0],"walkdownright0":[732,0,174,259,107.0,259.0],"walkdownright1":[1280,0,150,257,88.0,255.0],"walkdownright2":[908,0,173,259,105.0,258.0],"walkdownright3":[1385,784,149,251,89.0,252.0],"walkupright0":[0,1039,148,251,84.0,248.0],"walkupright1":[632,527,151,253,86.0,251.0],"walkupright2":[236,1292,145,250,81.0,249.0],"walkupright3":[999,1292,150,248,85.0,247.0],"idle0":[785,527,140,253,81.0,252.0],"ready0":[927,527,186,253,110.0,250.0],"ready1":[1115,527,185,253,106.0,250.0],"jab0":[1302,527,185,253,105.0,250.0],"run0":[1300,1292,224,247,136.0,246.0],"run1":[677,1292,182,249,110.0,246.0],"run2":[150,1039,224,251,134.0,248.0],"run3":[0,1545,195,247,118.0,245.0],"rundown0":[1084,784,150,252,79.0,248.0],"rundown1":[861,1292,136,249,73.0,247.0],"rundown2":[376,1039,133,251,60.0,249.0],"rundown3":[383,1292,145,250,67.0,250.0],"runup0":[1151,1292,147,248,70.0,246.0],"runup1":[1236,784,147,252,78.0,247.0],"runup2":[284,527,147,254,68.0,250.0],"runup3":[530,1292,145,250,75.0,248.0],"rundownright0":[511,1039,217,251,132.0,250.0],"rundownright1":[730,1039,194,251,118.0,250.0],"rundownright2":[926,1039,217,251,133.0,250.0],"rundownright3":[144,269,180,256,109.0,255.0],"runupright0":[197,1545,203,247,125.0,254.0],"runupright1":[326,269,194,256,109.0,252.0],"runupright2":[0,784,207,253,126.0,260.0],"runupright3":[1386,269,186,255,103.0,255.0],"jab1":[1145,1039,236,251,117.0,251.0],"hook":[0,1292,234,251,124.0,252.0],"attack0":[788,1545,229,229,125.0,230.0],"attack1":[209,784,178,253,114.0,259.0],"attack2":[1204,1545,215,165,139.0,163.0],"attack3":[433,527,197,254,124.0,253.0],"hit0":[389,784,201,253,96.0,252.0],"hit1":[592,784,206,253,88.0,254.0],"hit2":[402,1545,154,240,95.0,237.0],"hit3":[522,269,181,256,105.0,256.0],"fall0":[558,1545,228,232,96.0,232.0],"fall1":[1019,1545,183,185,119.0,184.0],"fall2":[0,1794,235,158,138.0,155.0],"fall3":[0,1954,256,80,151.0,80.0],"legs0":[1129,1794,194,129,114.0,130.0],"legs1":[737,1794,130,134,93.0,131.0],"legs2":[1325,1794,201,126,118.0,128.0],"legs3":[869,1794,133,132,96.0,130.0],"idle1":[0,527,140,255,81.0,254.0],"idle2":[1432,0,140,257,81.0,256.0],"idle3":[142,527,140,255,81.0,254.0],"stone":[800,784,140,253,81.0,252.0],"ghost":[942,784,140,253,81.0,252.0],"jab0_top":[1004,1794,123,130,53.0,250.0],"jab1_top":[237,1794,181,137,62.0,251.0],"hook_top":[420,1794,174,137,64.0,252.0],"attack3_top":[596,1794,139,137,70.0,253.0]},
  monkeyking:{"walk0":[191,1313,194,254,113.0,255.0],"walk1":[626,533,168,259,109.0,257.0],"walk2":[387,1313,198,254,115.0,255.0],"walk3":[796,533,170,259,113.0,258.0],"walkdown0":[334,0,167,265,92.0,264.0],"walkdown1":[0,0,167,266,90.0,265.0],"walkdown2":[169,0,163,266,78.0,265.0],"walkdown3":[503,0,168,265,81.0,264.0],"walkup0":[639,268,160,261,71.0,260.0],"walkup1":[1311,533,152,258,89.0,261.0],"walkup2":[476,268,161,262,95.0,261.0],"walkup3":[0,533,151,260,87.0,261.0],"walkdownright0":[793,1055,194,255,113.0,256.0],"walkdownright1":[968,533,169,259,109.0,258.0],"walkdownright2":[989,1055,198,255,116.0,256.0],"walkdownright3":[1139,533,170,259,113.0,259.0],"walkupright0":[801,268,168,261,91.0,259.0],"walkupright1":[153,533,153,260,89.0,260.0],"walkupright2":[971,268,167,261,93.0,260.0],"walkupright3":[308,533,152,260,88.0,260.0],"idle0":[828,0,147,263,87.0,262.0],"idle1":[977,0,146,263,86.0,262.0],"idle2":[673,0,153,264,92.0,263.0],"idle3":[1125,0,147,263,87.0,262.0],"run0":[636,1570,205,248,119.0,252.0],"run1":[0,1055,183,256,112.0,255.0],"run2":[423,1570,211,249,120.0,253.0],"run3":[183,795,183,257,117.0,256.0],"rundown0":[1140,268,176,261,94.0,262.0],"rundown1":[1274,0,174,263,93.0,262.0],"rundown2":[1318,268,171,261,82.0,262.0],"rundown3":[0,268,176,263,85.0,262.0],"runup0":[368,795,159,257,72.0,256.0],"runup1":[529,795,153,257,88.0,257.0],"runup2":[462,533,162,260,96.0,258.0],"runup3":[684,795,155,257,88.0,257.0],"rundownright0":[1145,1313,210,251,119.0,252.0],"rundownright1":[217,1570,204,250,117.0,250.0],"rundownright2":[1357,1313,212,251,124.0,252.0],"rundownright3":[587,1313,198,253,120.0,252.0],"runupright0":[943,1313,200,252,107.0,256.0],"runupright1":[841,795,181,257,95.0,256.0],"runupright2":[1189,1055,197,255,108.0,256.0],"runupright3":[1024,795,184,257,99.0,256.0],"hit0":[843,1570,199,248,98.0,247.0],"hit1":[0,1570,215,251,102.0,250.0],"hit2":[787,1313,154,253,93.0,252.0],"hit3":[0,795,181,258,102.0,257.0],"ready0":[1388,1055,192,255,116.0,254.0],"jab1":[185,1055,239,256,118.0,255.0],"hook":[1210,795,225,257,116.0,257.0],"jab0":[0,1313,189,255,113.0,254.0],"attack0":[1044,1570,206,246,115.0,244.0],"attack1":[426,1055,185,256,114.0,265.0],"attack2":[0,1823,205,213,118.0,212.0],"attack3":[613,1055,178,256,101.0,255.0],"fall0":[1252,1570,249,224,116.0,223.0],"fall1":[207,1823,184,206,122.0,205.0],"fall2":[393,1823,231,162,130.0,160.0],"fall3":[626,1823,267,112,140.0,110.0],"stone":[178,268,147,263,87.0,262.0],"ghost":[327,268,147,263,87.0,262.0],"ready1":[0,1313,189,255,113.0,254.0]},
 }
 // ===== HITTING ON THE MOVE =====
 // The attack pictures stand still, so while he moves their legs are swapped for the legs of his side walk.
 // The seam lies under the hem of his skirt. belt = middle of his belt in each picture, from his feet, in the
 // pixels of the art: first the four walking pictures, then every attack picture. s_ = the staff sheet.
 const LEGS_ART={
  infant:{walk:[[-3,-128],[1,-130],[1,-130],[-1,-132]],s_charge:[8,-100],jab0:[-4,-125],jab1:[3,-125],hook:[2,-125],attack3:[6,-120],s_coil:[5,-103],s_half:[10,-103],s_thrust:[8,-105],s_sw1:[5,-98],s_sw2:[-5,-117],s_sw3:[0,-108],s_sm1:[-3,-110],s_sm2:[1,-108],s_sm3:[5,-103],s_up:[-13,-123]},
  disciple:{walk:[[0,-130],[0,-127],[1,-130],[-3,-128]],s_charge:[0,-97],jab0:[-4,-128],jab1:[-10,-121],hook:[-4,-120],attack3:[-8,-119],s_coil:[-4,-102],s_half:[10,-101],s_thrust:[13,-112],s_sw1:[4,-95],s_sw2:[-13,-115],s_sw3:[-6,-107],s_sm1:[-14,-110],s_sm2:[-9,-104],s_sm3:[-10,-101],s_up:[-22,-124]},
  warrior:{walk:[[-2,-126],[-1,-127],[-4,-124],[-4,-126]],s_charge:[8,-97],jab0:[-4,-128],jab1:[-8,-122],hook:[-6,-123],attack3:[2,-124],s_coil:[9,-103],s_half:[6,-102],s_thrust:[11,-108],s_sw1:[3,-99],s_sw2:[-12,-114],s_sw3:[-6,-106],s_sm1:[-10,-112],s_sm2:[-9,-108],s_sm3:[-9,-102],s_up:[-20,-124]},
  monkeyking:{walk:[[20,-122],[18,-123],[18,-123],[20,-123]],s_charge:[25,-100],jab0:[18,-118],jab1:[15,-120],hook:[10,-120],attack3:[22,-118],s_coil:[22,-107],s_half:[18,-111],s_thrust:[28,-113],s_sw1:[18,-99],s_sw2:[10,-117],s_sw3:[10,-111],s_sm1:[8,-113],s_sm2:[10,-106],s_sm3:[15,-107],s_up:[-2,-124]},
  awakening:{walk:[[5,-64],[8,-70],[5,-67],[-5,-72]],s_charge:[5,-75],s_coil:[-2,-75],s_half:[15,-82],s_thrust:[10,-80],s_sw1:[13,-75],s_sw2:[0,-83],s_sw3:[5,-80],s_sm1:[0,-80],s_sm2:[-3,-80],s_sm3:[5,-78],s_up:[-10,-95]},
 }
 const HEM=[[30,26,30],[44,28,46],[48,30,46],[42,26,46],[50,30,46]]   // his skirt, from the middle: how wide to the left, to the right, and how far down the hem is
 // How far below the belt the attack picture still counts behind his back: his cape and the Warrior's tail do, the tail
 // of the others does not (it comes with the legs). One number per form, then the pictures that differ.
 const LEFT_LOW=[8,4,4,24,34],LEFT_ODD=[{s_charge:[32,18]},{hook:-6,s_charge:[-34,0]},{hook:-8,s_charge:[-34,0]},{s_charge:[-34,0]},{hook:24,s_charge:[16,16],s_coil:26,s_half:25,s_thrust:27,s_sw1:[17,-4],s_sm2:20,s_sm3:20,s_up:46}]
 const UNDER_ROD=[52,49,58,53,34]                       // charging a Heavy the staff is painted in the picture and slants down past his hip: how far from his belt it passes, per form
 const STAND_IN={attack0:'jab0',s_guard:'s_half',s_sw4:'s_sw3',s_sm4:'s_sw3'}         // pictures whose arms hang over his legs: these take their place on the move
 const legPicture=legs=>((Math.floor(legs/(Math.PI/2))%4)+4)%4
 // How far the attack picture moves so that its belt sits on the walking legs, or null when it can't.
 function hipShift(form,key,legs){
  const art=LEGS_ART[names[form]],at=art[key],k=HEIGHT[form]/packed[form];if(!at||!sheet(form))return null
  const hip=art.walk[legPicture(legs)];return [(hip[0]-at[0])*k,(hip[1]-at[1])*k]
 }
 // Picture `key` with walking legs, or false when it has none. torso() draws the whole attack picture.
 // A form with its own pictures for this (legs0 to legs3, and key_top = the attack without legs) needs no cutting.
 function onTheMove(ctx,form,key,legs,torso){
  const art=LEGS_ART[names[form]],at=art[key];if(!at||!sheet(form))return false
  if(has(form,'legs0')&&key!=='s_charge'){   // the charge has no picture without legs: it is cut
   frame(ctx,form,'legs'+legPicture(legs))
   ctx.save();ctx.translate(...hipShift(form,key,legs));torso('_top');ctx.restore();return true
  }
  const i=legPicture(legs),hip=art.walk[i],k=HEIGHT[form]/packed[form],[w,v,h]=HEM[form]
  const [low,near=low]=[].concat(LEFT_ODD[form][key]??(form===3&&key.startsWith('s_')&&key!=='s_up'?8:LEFT_LOW[form]))
  const cut=(list,x,y)=>{ctx.beginPath();list.forEach(([a,b],j)=>ctx[j?'lineTo':'moveTo']((x+a)*k,(y+b)*k));ctx.closePath();ctx.clip()}
  if(has(form,'legs0'))frame(ctx,form,'legs'+i)
  else{
  ctx.save();cut([...(form?[[-300,h-10]]:[[-300,h+2],[-w-2,h+2]]),[-w+8,h-10],[-w+8,12],[v-8,12],[v-8,h+8],[300,h+8],[300,300],[-300,300]],...hip)
  frame(ctx,form,(form?'walk':'run')+i);ctx.restore()
  }
  ctx.save();ctx.translate(...hipShift(form,key,legs))
  cut([[-300,-400],[400,-400],...(key==='s_charge'?[[400,400-UNDER_ROD[form]],[UNDER_ROD[form]+4,4]]:[[400,4]]),[v+4,6],[v,h-14],[v-8,h],[-w-4,h],[-w-4,near],[-120,low],[-300,low]],...at)
  torso();ctx.restore()
  return true
 }
 const sheets=[],idleSince=new WeakMap()
 function sheet(form){
  if(!sheets[form]){
   const img=sheets[form]=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image()
   img.src=['art/small-wukong.webp','art/second-wukong.webp','art/third-wukong.webp','art/fourth-wukong.webp'][form]||'art/form-'+names[form]+'.webp'   // the first four forms are Hayden's own drawings
  }
  return sheets[form].naturalWidth?sheets[form]:null
 }
 // Draws one frame with his feet on (0, 0), facing right.
 function frame(ctx,form,key,size=1){
  const [x,y,w,h,fx,fy]=table[names[form]][key],k=HEIGHT[form]/packed[form]*size
  ctx.drawImage(sheets[form],x,y,w,h,-fx*k,-fy*k,w*k,h*k)
 }
 // Running pictures, Awakening only: rows are side, toward us, away, down-right, up-right.
 const RUN_ART={src:'art/small-wukong-run.webp',w:256,h:240,x:140,y:226}
 let runImg=null
 const runSheet=()=>{
  if(!runImg){runImg=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image();runImg.src=RUN_ART.src}
  return runImg.naturalWidth?runImg:null
 }
 function runFrame(ctx,row,col){
  const a=RUN_ART,k=HEIGHT[0]/packed[0]*RUN_SIZE
  ctx.drawImage(runImg,col*a.w,row*a.h,a.w,a.h,-a.x*k,-a.y*k,a.w*k,a.h*k)
 }
 // How fast he really moves on the map, smoothed, so a gentle push of the stick stays a walk.
 // In a fight he always runs. The drawing code passes copies of the run, so this is kept per travel object.
 const pace=new WeakMap()
 function running(r){
  if(!r.travel||typeof r.travel!=='object')return true
  const x=r.px,y=r.py,t=r.time||0
  let p=pace.get(r.travel)
  if(!p)pace.set(r.travel,p={x,y,t,v:0,run:false})
  const dt=t-p.t
  if(dt<0||dt>.25){p.v=0;p.run=false}
  else if(dt>0){
   const v=Math.min(700,Math.hypot(x-p.x,y-p.y)/dt)
   p.v+=(v-p.v)*Math.min(1,dt*14)
   p.run=p.v>RUN_FROM[p.run?1:0]
  }
  if(dt){p.x=x;p.y=y;p.t=t}
  return p.run
 }
 // His shadow: one soft dark pad, painted once and stretched to the size of his form.
 let pad=null
 const softPad=()=>{
  if(pad?.width)return pad
  pad=typeof SeaMemory!=='undefined'?SeaMemory.canvas():document.createElement('canvas');pad.width=pad.height=128
  const g=pad.getContext('2d'),v=g.createRadialGradient(64,64,0,64,64,64)
  for(const [at,k] of [[0,1],[.42,.88],[.7,.42],[1,0]])v.addColorStop(at,'rgba(24,20,14,'+SHADOW.dark*k+')')
  g.fillStyle=v;g.fillRect(0,0,128,128)
  return pad
 }
 const shade=(ctx,form,grow=1)=>{const x=HEIGHT[form]*SHADOW.wide*grow,y=HEIGHT[form]*SHADOW.tall*grow;ctx.drawImage(softPad(),-x,-2-y,x*2,y*2)}
 const clamp=v=>Math.max(0,Math.min(1,v))
 // Extra art: a form gets eight walking directions, a fighting crouch, punches and
 // a painted defeat as soon as its table has those frames.
 const has=(form,key)=>key in table[names[form]]
 // dy is -1 going straight up the screen, 1 straight down.
 // Older forms have painted walks and runs for right, down, up and the two right-hand
 // diagonals. draw() mirrors them for the left. Names: walk0, walkdown0, runupright0...
 function stepFrame(form,walk,dy=0,face=1,fast=false){
  const list=run[form],i=Math.floor(walk*RUN_SPEED[form]/(Math.PI/2)),steep=Math.abs(dy)
  if(has(form,'walkdown0')){
   const way=(fast?'run':'walk')+(steep>TURN[0]?dy<0?'up':'down':'')+(steep>TURN[0]&&steep<=TURN[1]?'right':'')
   return way+(steps[form][way]?.[i%4]??i%4)
  }
  if(steep>TURN[1]&&has(form,'up0'))return (dy<0?'up':'down')+i%4
  if(steep>TURN[0]&&has(form,'upleft0')){const way=(dy<0?'up':'down')+(face<0?'left':'right');return way+diagonal[way][i%4]}
  return 'run'+list[i%list.length]
 }
 // Picks the frame and small body movement for what he is doing now.
 function pose(r,form,maxHp){
  const t=r.time||0,p=r.punch
  if(r.travel&&typeof r.travel==='object'&&(r.walk||p||r.dodge||r.hitAnim||r.swing>0||r.charging>0))idleSince.delete(r.travel)
  if(r.qiCast){
   const q=clamp(r.qiCast.t/r.qiCast.dur),kind=r.qiCast.kind
   if(kind==='sunder')return q<.5?{key:'attack1',y:-16*Math.sin(q*Math.PI*2)}:{key:q<.8?'attack2':'attack3'}
   if(kind==='pillar')return {key:q<.4?'attack0':q<.8?'attack2':'attack3'}
   return q<.5?{key:'attack1',y:-14*Math.sin(q*2*Math.PI)}:{key:'hit2'}
  }
  if(r.dodge){
   const q=clamp(r.dodge.t/DODGE_TIME)
   return {key:has(form,'dash0')?q<.45?'dash0':'dash1':'run'+run[form][q<.6?0:1],y:-7*Math.sin(q*Math.PI),tilt:.2*Math.sin(q*Math.PI),sx:1+.1*Math.sin(q*Math.PI),sy:1-.1*Math.sin(q*Math.PI),dash:q}
  }
  if(r.charging>0&&!form&&r.legs&&!r.travel&&runSheet()){   // the smallest form walks on while he gathers his strength
   const col=Math.floor(((r.legs*.7/(Math.PI/2))%4+4)%4)
   return {run:[0,col],y:-1}
  }
  if(r.charging>0)return {key:'attack0',x:Math.sin(t*70)*.6*r.charging}
  if(p?.heavy){
   if(p.t<HEAVY_CHARGE)return {key:'attack0'}
   if(p.t<HEAVY_HIT_AT-.05)return {key:'attack1',y:-12*Math.sin((p.t-HEAVY_CHARGE)/(HEAVY_HIT_AT-.05-HEAVY_CHARGE)*Math.PI)}
   return p.t<HEAVY_TIME-.1?{key:'attack2',sy:p.t<HEAVY_HIT_AT+.05?.94:1}:{key:'attack3'}
  }
  if(p&&has(form,'jab1'))return p.t<.05?{key:'jab0'}:p.t<.16?{key:p.id%2?has(form,'hook')?'hook':'attack2':'jab1',x:4}:{key:'jab0',x:2}
  if(p)return p.t<.05?{key:'attack1'}:{key:p.t<.15?'attack2':'attack3',x:3}
  if(r.swing>0){
   const q=1-Math.min(1,r.swing),[a,b,d]=swingAt[form]
   // Bare hands: left and right punches in turn, with a step in. The blow lands at .45.
   // Hit 3 of the combo is a wide hook from a wind-up, hit 4 a long lunging punch.
   if(has(form,'hook')&&r.combo===2)return q<.24?{key:'attack0',x:-2}:q<.74?{key:'hook',x:LUNGE[form]*1.3,tilt:.05}:{key:'jab0',x:LUNGE[form]*.5}
   if(has(form,'hook')&&r.combo===3)return q<.36?{key:'attack0',x:-6*q/.36,sy:.96}:q<.76?{key:'jab1',x:LUNGE[form]*2.1,sx:1.06,tilt:.05}:{key:'attack3',x:LUNGE[form]}
   if(has(form,'hook'))return q>PUNCH_AT[0]&&q<PUNCH_AT[1]?{key:r.hand<0?'hook':'jab1',x:LUNGE[form]}:{key:'jab0',x:q<.5?0:LUNGE[form]*.4}
   return {key:'attack'+(q<a?0:q<b?1:q<d?2:3),x:3*Math.sin(q*Math.PI)}
  }
  if(form&&r.legs&&(r.time||0)<(r.hitUntil||0)&&!r.hitAnim)return {key:'jab0'}   // between two hits on the move: fists up
  if(!r.travel&&!r.walk&&!r.hitAnim&&(r.cool||0)>0&&(r.time||0)-(r.comboAt??-99)<.65)return {key:has(form,'jab0')?'jab0':'attack3',x:2}   // hold guard between standing combo hits without blocking walk animation
  if(r.hitAnim){
   const q=r.hitAnim.t/r.hitAnim.dur
   return {key:'hit'+(q<.3?0:q<.62?1:q<.85?2:3)}
  }
  if(form===0&&running(r)&&r.walk&&runSheet()){
   const dy=Math.sin(r.heading||0),steep=Math.abs(dy),col=Math.floor(r.walk/(Math.PI/2))%4
   const row=steep>TURN[1]?dy<0?2:1:steep>TURN[0]?dy<0?4:3:0
   return {run:[row,col],y:col%2?-1:-3}   // off the ground on the long strides
  }
  if(r.walk)return {key:stepFrame(form,r.walk,Math.sin(r.heading||0),r.face,form>0&&running(r)),y:-1.6*Math.abs(Math.sin(r.walk*RUN_SPEED[form]))}
  if(r.qiSeconds!=null)return {key:'attack0'}
  const breathe={sy:1+.012*Math.sin(t*2.8)}
  if(r.travel&&typeof r.travel==='object'){
   if(!idleSince.has(r.travel)||window.StoryScenes?.busy)idleSince.set(r.travel,t)   // he never dozes off during a story scene
   const still=t-idleSince.get(r.travel),left=r.notice-t
   if(r.message?.startsWith?.('Rested at ')&&left>2.3)return {key:left>2.55?'hit2':'hit3'}
   if(form===0&&r.message?.startsWith?.('Recovered · ')&&left>3.4)return hop((4-left)/.6)
   if(form===0&&r.hp>maxHp*.25){
    if(still>=30)return {...breathe,key:'fall1'}         // curls up and dozes off
    if(still>=8&&still%8<.9)return hop(still%8/.9)       // a restless little jump
   }
  }
  if(form===0&&r.hp>0&&r.hp<=maxHp*.25)return {...breathe,key:'hit3'}   // tired
  if(r.foes?.length&&!r.travel&&has(form,'ready0'))return {...breathe,key:'ready'+Math.floor(t*IDLE_FPS[form])%2}
  const list=idle[form]
  return {...breathe,key:'idle'+list[Math.floor(t*IDLE_FPS[form])%list.length]}
 }
 const hop=q=>q<.25||q>.85?{key:'idle1'}:{key:'idle2',y:-9*Math.sin((q-.25)/.6*Math.PI)}
 function chargeGlow(ctx,q,t){
  const pulse=1+.08*Math.sin(t*18)
  ctx.save();ctx.translate(0,-25)
  const g=ctx.createRadialGradient(0,18,6,0,18,44*pulse)
  g.addColorStop(0,'rgba(255,244,160,'+(.28+.34*q)+')');g.addColorStop(.6,'rgba(255,196,68,'+(.2+.25*q)+')');g.addColorStop(1,'rgba(255,176,40,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,18,46*pulse,22*pulse,0,0,7);ctx.fill()
  ctx.strokeStyle='rgba(255,232,126,'+(.55+.4*q)+')';ctx.lineWidth=2.4
  ctx.beginPath();ctx.ellipse(0,19,28+14*q,12+6*q,0,0,Math.PI*2*q);ctx.stroke()
  ctx.strokeStyle='rgba(255,250,210,'+(.38+.4*q)+')';ctx.lineWidth=1.6
  ctx.beginPath();ctx.ellipse(0,19,22,9.5,0,t*5,t*5+Math.PI*1.3);ctx.stroke()
  for(let j=0;j<6;j++){
   const a=t*3.8+j*1.05,rad=22+Math.sin(t*6+j)*8,y=16-((t*44+j*17)%44)
   ctx.fillStyle='rgba(255,244,174,'+(.45+.45*q)+')'
   ctx.beginPath();ctx.arc(Math.cos(a)*rad,y,1.8+q*1.1,0,7);ctx.fill()
  }
  ctx.restore()
 }
 // He is knocked down, then his golden spirit rises.
 function death(ctx,r,form){
  const t=r.time||0,d=r.dying,s=d.cardShown?d.dur:d.t,[a,b]=DEATH_FALL
  // Disciple and Monkey King sink to one knee instead: on their backs, the staff
  // would stand on end.
  const painted=has(form,'fall3'),kneel=form===2||form===4,q=clamp((s-a)/(b-a)),fall=kneel||painted?0:q*q,lift=clamp((s-1)/(d.dur-1)),H=HEIGHT[form]
  shade(ctx,form,1+.47*fall)
  ctx.scale(r.face||1,1)
  window.StaffMoves?.dropped(ctx,r,form)
  if(painted&&has(form,'hook')){
   // Older forms: knocked back, down on his knees, onto his hands, then flat on the ground.
   ctx.save();ctx.globalAlpha=1-.6*lift
   frame(ctx,form,s<.18?'hit0':s<.42?'fall0':s<.66?'fall1':s<.88?'fall2':'fall3')
   ctx.restore()
  }else if(painted){
   // Knocked back, crawls, collapses, then turns to ash.
   const ash=clamp((s-1.15)/.6)
   ctx.save()
   if(ash<1){ctx.globalAlpha=1-ash;frame(ctx,form,s<.25?'hit1':s<.5?'hit3':s<.72?'fall0':s<.95?'fall1':'fall2')}
   if(ash>0){ctx.globalAlpha=ash;frame(ctx,form,'fall3')}
   ctx.restore()
  }else{
  ctx.save();ctx.globalAlpha=1-.35*lift
  ctx.translate(H*.42*fall,-H*.24*fall);ctx.rotate(-1.42*fall)
  frame(ctx,form,s<a*.6?'hit0':kneel&&q>.4?'hit2':'hit1');ctx.restore()
  }
  if(!lift)return
  const y=-H*.95*lift+(d.cardShown?Math.sin(t*2.4)*2.2:0),mid=y-H*.5
  const g=ctx.createRadialGradient(0,mid,4,0,mid,H)
  g.addColorStop(0,'rgba(255,244,180,'+.42*lift+')');g.addColorStop(.55,'rgba(246,198,86,'+.18*lift+')');g.addColorStop(1,'rgba(246,198,86,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,mid,H,0,7);ctx.fill()
  for(let j=0;j<8;j++){
   const k=(t*1.1+j*.37)%1
   ctx.fillStyle='rgba(255,246,195,'+(Math.sin(k*Math.PI)*.78*lift).toFixed(3)+')'
   ctx.beginPath();ctx.arc(Math.sin(t*2.4+j*1.7)*(12+k*16),-10-k*H*1.5,1.4+(j%2)*.9,0,7);ctx.fill()
  }
  ctx.save();ctx.globalAlpha=.72*lift;ctx.translate(0,y);frame(ctx,form,'ghost',.9);ctx.restore()
 }
 function draw(ctx,r,form,maxHp){
  if(!sheet(form))return false
  ctx.save();ctx.translate(r.x,r.y+25)
  try{
   if(r.dying){death(ctx,r,form);return true}
   if(r.carved){shade(ctx,form);ctx.scale(r.face||1,1);frame(ctx,form,'stone');return true}
   const armed=window.StaffMoves?.pose(r,form,maxHp),p=armed&&!armed.back?armed:pose(r,form,maxHp)   // with the staff: staff-moves.js
   if(r.charging>0)chargeGlow(ctx,r.charging,r.time||0)
   if(!r.aloft)shade(ctx,form)   // no shadow while he rides a cloud in a picture
   if(p===armed)ctx.scale(r.face||1,1)
   else if(p.run?p.run[0]!==1&&p.run[0]!==2:!/^(up|down|idle)/.test(p.key)||form)ctx.scale(r.face||1,1)
   const legs=form&&!r.travel&&!r.dodge&&!r.punch?.heavy&&!r.qiCast&&!r.hitAnim&&r.legs||0
   const place=back=>{ctx.translate((p.x||0)-back,p.y||0);ctx.rotate(p.tilt||0);ctx.scale(p.sx||1,p.sy||1);
    if(p===armed)return StaffMoves.frame(ctx,form,p)
    if(legs&&!armed){const key=STAND_IN[p.key]||p.key;if(onTheMove(ctx,form,key,legs,(part='')=>frame(ctx,form,key+part)))return}
    const top=armed&&StaffMoves.onTop(r,form)
    if(armed&&!top)StaffMoves.slung(ctx,form)
    const carry=!armed&&window.StaffMoves?.carries(r)&&(p.run?'dash'+p.run.join('-'):p.key)   // the staff in his hand on the map
    const picture=key=>key.startsWith('dash')&&form===0?runFrame(ctx,...key.slice(4).split('-').map(Number)):frame(ctx,form,key)
    const body=()=>carry?StaffMoves.body(ctx,form,carry,picture):p.run?runFrame(ctx,...p.run):frame(ctx,form,p.key)
    if(carry)StaffMoves.held(ctx,r,form,carry,body,true)
    body()
    if(carry)StaffMoves.held(ctx,r,form,carry,body,false)
    else if(r.pull)StaffMoves.needle(ctx,r,form)
    if(top)StaffMoves.slung(ctx,form)}
   if(p.dash!=null)for(const k of [2,1]){ctx.save();ctx.globalAlpha=(1-p.dash)*.3/k;place(k*11);ctx.restore()}
   place(0)
   return true
  }finally{ctx.restore()}
 }
 // Walking away from us, for the cliff path of the Spirit Road (spirit-trials.js). Feet at (0, 0), `tall` high on screen.
 function away(ctx,form,walk,tall){
  if(!sheet(form))return false
  frame(ctx,form,stepFrame(form,walk,-1),tall/HEIGHT[form]);return true
 }
 // His stone statue, for Stone form and the Stone Decoy. Feet at (x, y).
 function statue(ctx,form,x,y,face=1){
  if(!sheet(form))return false
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);frame(ctx,form,'stone');ctx.restore()
  return true
 }
 // The Dragon Palace is its own page, with its own walking clock.
 function drawSea(ctx,actor,t,trip){
  const form=trip?.form
  if(!sheet(form))return false
  const size=1.08*(actor.scale||1),list=idle[form]
  const key=actor.walk?stepFrame(form,actor.walk*1.75,actor.dy,actor.face):form===0&&trip.hp<=trip.max*.25?'hit3':'idle'+list[Math.floor(t*IDLE_FPS[form])%list.length]
  ctx.save();ctx.translate(actor.x,actor.y+5);if(!/^(up|down|idle)/.test(key)||form)ctx.scale(actor.face||1,1)
  frame(ctx,form,key,size)
  ctx.restore()
  return true
 }
 // The big pictures of the second to fourth form follow the story: 0 plain, 1 his master's name on the belt (after quest 8, he was told
 // never to say it), 2 claw marks on his face (the Frost Wolf King beaten), 3 on his arm too (the scrap with the wolf).
 const look=()=>db.wolf?.won?(db.scenes?.includes('scrap')?3:2):window.Abilities&&Abilities.quests()>=8?1:0
 const own=[,'second','third','fourth']
 const big=(form,at)=>own[form]?own[form]+'-'+(at??look()):names[form]
 // The fourth form always holds his staff in the big pictures (Hayden, 2026-12-27), whatever quest he is on. Only the talks (`talk`) show him without it, there is no room.
 const talk=(form,at)=>'art/portrait-'+big(form,at)+'.webp'
 const portrait=(form,at)=>form===3?'art/portrait-fourth-staff-'+(at??look())+'.webp':talk(form,at)
 const face=form=>'art/head-'+(own[form]?own[form]+(look()>1?'-scar':''):names[form])+'.webp'   // head and shoulders for the small round frames, from tools/make-heads.py
 // How many times a foot has come down so far on this walk, for footsteps.js.
 const stepsTaken=(r,form)=>Math.floor(r.walk*RUN_SPEED[form]/Math.PI)
 return {look,pose,draw,onTheMove,hipShift,STAND_IN,drawSea,statue,away,sheet,portrait,talk,face,HEIGHT,packed,running,stepsTaken}
})()
window.WukongForms=WukongForms
