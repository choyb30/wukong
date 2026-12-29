// The iron staff: he pulls it out of his ear as a needle, it grows to full size, and he fights with it.
// He owns it from the moment he shrinks the pillar in the Dragon Palace (quest 13). Before that, in replays of
// the older quests, he stays bare-handed. On the map he has it in his hand or in his ear: the staff button (hud-bars.js) or Settings. Damage and reach are the same.
// It only draws and keeps the clock of the draw; wukong-forms.js asks it for a pose. Art: tools/cut-staff.py.
const StaffMoves=(()=>{
 // ===== STAFF TUNING =====
 const DRAW={reach:.12,ear:.32,needle:.52,small:.62,grow:.84,spin:1.12} // seconds: when each part of the draw ends (hand up, hand in his ear, needle, small staff, growing, one spin)
 const OVERSHOOT=1.16              // how far the staff grows past its size before it settles
 const PUT={shrink:.24,ear:.42}    // seconds after a fight: the staff shrinks, then goes back in his ear
 const ON_THE_RUN={ear:.18,grow:.3,shrink:.24} // seconds, the staff button while he walks or runs: the needle leaves his ear, it grows in his hand; putting it away
 const SKIP_AFTER=.2               // seconds before a tap can skip the draw
 const LUNGE=[3,4,6,8,10]          // how far he steps into a thrust, per form
 const HIT_LAND=.45                // part of a basic attack (0-1) when the blow lands: the pictures below are timed to it
 const YOUNG={land:.08,long:.38}   // seconds, the two youngest forms: when their blow lands, how long the whole hit is shown
 const GRIP=.27                    // swings: how far below its middle he holds the staff (part of its length)
 const SWAY=.05                    // how much he leans through each picture of a swing, so he never stands still in it
 const TRAIL=.34                   // how strong the streak behind the staff is
 // The four hits. rod: [part of the hit, angle of the staff in degrees]: 0 is straight up, 90 straight ahead, -90 behind him.
 // body: which picture belongs to which angle ([up to this angle, picture]). step: how far he moves in, as a part of LUNGE.
 const SLASH={rod:[[0,-62],[.14,-78],[.3,-40],[.45,92],[.58,121],[.8,119],[1,118]],body:[[-28,'sw1'],[38,'sw2'],[108,'sw3'],[999,'sw4']],step:.8}
 const SMASH={rod:[[0,-62],[.2,-128],[.3,-112],[.45,84],[.54,101],[.8,98],[1,112]],body:[[-88,'sm1'],[2,'sm2'],[62,'sm3'],[999,'sm4']],step:1.5}
 const WHIRL={turns:1.5,end:.84}   // hit 3: turns around his fist, and when it stops
 const THRUST=[[.1,'guard',-1],[.24,'coil',-3],[.36,'half',0],[.68,'thrust',1],[.82,'half',.5],[9,'guard',.3]]   // [until, picture, step in]
 const BACK={x:-3,y:.5,turn:.72}   // the staff across his back while he runs in a fight: place (y in parts of his height) and slant
 // Carried in his right hand on the map (Settings > Carry the staff). Per way he faces: [slant in degrees,
 // how far below its middle he holds it]. 0 = upright, 90 = level and pointing where he goes.
 const CARRY={side:[66,0],down:[-13,.2],downright:[80,.02],up:[13,.2],upright:[56,.05],idle:[-2]}
 // Running, his fist is down at his right hip and the staff slants across his back, from his left shoulder to his right knee
 // (Hayden's drawing). slant in degrees from upright, long = how much of its length shows, grip as above
 // (away: seen from behind; near: seen from the front or the side, where his body hides the upper half).
 const RUN={slant:54,long:.82,away:.04,near:-.12,side:.03}
 // The first form, also from his drawings: from the side it slants the other way, over his leg, down to his front foot.
 const RUN_SMALL={slant:51,long:.92,away:-.1,near:-.12,side:.03}
 // Running away on the slant: out past his elbow, through his fist, across his hip to the back leg (his line).
 const RUN_SLANT={slant:57,long:.95,away:-.03}
 const OVER_LEG=[1,0,0,0,0]       // which forms run with it over the leg like that (1 = yes)
 const ARM=4                       // degrees the staff rocks with his arm
 const FINGERS=[11,8.5,8.5,8.5,8.5]               // size of the patch of hand painted over the staff (in his pictures)
 // His hand closed around the staff while he runs (art/staff-hands.webp, tools/cut-staff-hands.py). Seen from the front it is the
 // palm side with the fingers over the staff, seen from behind the back of his hand. Sizes: how wide a cell is in his pictures, per form.
 // cell = size of a picture in the file. palm = how the staff slants in the front view, in degrees from upright. behind = the slant of a staff that
 // lies along the knuckles in the back view, so the row of knuckles always follows the staff. slide = moved up along the staff, to stay under his wrist.
 // WRIST = the patch of his arm drawn over the top edge of that hand: half its width, its top, its bottom; lean = the slant of the forearm there.
 const GRASP={cell:96,front:[29,25,25,25,25],back:[28,25.5,25.5,25,25],palm:33,behind:-75,slide:[1.2,2.2,1.6,2.2,2.2],lean:{up:-5,upright:-20}},WRIST=[14,24,8.5]
 const SETTLE=14                   // how quickly the staff swings to a new slant when he turns
 // ==============================
 const names=['awakening','infant','disciple','warrior','monkeyking']
 const LONG=[214,264,264,264,257]  // length of the staff in each form's own pictures
 const NEEDLE=[[18,-119],[58,-184],[58,-185],[58,-185],[56,-170]]   // where the needle glints in the `needle` picture
 // Each frame: [x, y, width, height, feet x, feet y] in art/staff-<form>.webp (awakening: art/small-wukong-staff.webp, infant: art/second-wukong-staff.webp, disciple: art/third-wukong-staff.webp, warrior: art/fourth-wukong-staff.webp). fist = his fist in `up`, from his feet.
 const table={
  awakening:{"reach":[164,427,161,196,100.1,196.2],"ear":[1315,220,162,199,104.0,197.5],"needle":[815,427,142,187,116.1,186.8],"small":[1154,0,171,208,103.9,207.8],"up":[221,0,166,216,99.1,216.2],"thrust":[411,220,267,204,94.2,199.2],"guard":[861,220,205,201,109.2,200.1],"charge":[974,0,178,212,88.9,208.2],"leap":[389,0,231,216,112.0,217.0],"half":[0,220,255,205,94.2,199.1,38.5,-109.9,243.4],"coil":[1068,220,245,201,127.0,198.8,-4.9,-98.8,245.6],"sw1":[0,427,162,199,80.9,195.2,-8.9,-136.2],"sw2":[1327,0,157,207,97.9,203.6,47.6,-138.8],"sw3":[680,220,179,203,97.3,199.7,72.5,-121.5],"sw4":[495,427,164,190,93.3,185.9,59.2,-61.4],"sm1":[661,427,152,189,94.8,188.9,-8.5,-174.9],"sm2":[257,220,152,205,98.8,202.8,4.0,-194.0],"sm3":[327,427,166,191,99.2,184.9,55.6,-168.2],"sm4":[959,427,170,176,92.9,168.5,23.6,-30.3],"rest":[622,0,175,214,99.6,211.3],"over":[0,0,219,218,123.0,216.6],"hurt":[799,0,173,213,96.5,205.0],"fist":[58.7,-125.5]},
  infant:{"reach":[602,276,198,233,124.2,232.2],"ear":[537,525,198,227,127.4,227.7],"needle":[401,276,199,236,122.1,226.6],"small":[1201,0,201,257,133.0,253.5],"up":[0,276,203,247,120.1,247.8],"thrust":[208,525,327,228,114.6,223.4],"guard":[802,276,253,232,135.0,224.8],"charge":[992,0,207,262,99.6,253.8],"leap":[277,0,285,268,135.8,268.5],"half":[1040,525,287,224,112.3,216.8,30.8,-119.9,283.8],"coil":[737,525,301,226,151.5,218.0,-1.1,-113.9,300.3],"sw1":[1329,525,181,218,101.8,212.9,-13.2,-167.8],"sw2":[205,276,194,238,121.1,235.6,57.8,-172.2],"sw3":[1057,276,220,232,119.0,226.6,89.6,-150.7],"sw4":[0,759,212,216,126.8,206.9,73.2,-75.9],"sm1":[1279,276,187,232,119.2,228.0,-11.0,-215.0],"sm2":[1404,0,191,255,123.1,251.8,5.0,-238.7],"sm3":[0,525,206,232,124.8,225.4,67.6,-207.9],"sm4":[214,759,194,201,118.7,191.0,27.5,-36.3],"rest":[564,0,217,268,123.8,263.9],"over":[0,0,275,274,154.6,270.0],"hurt":[783,0,207,266,113.4,257.4],"coil_top":[0,977,301,127,151.5,218.0,-1.1,-113.9,300.3],"half_top":[421,977,284,126,109.3,216.8,30.8,-119.9,283.8],"thrust_top":[798,759,293,131,80.6,223.4],"sw1_top":[303,977,116,127,48.8,212.9,-13.2,-167.8],"sw2_top":[1093,759,110,131,41.1,235.6,57.8,-172.2],"sw3_top":[1205,759,132,131,31.0,226.6,89.6,-150.7],"sm1_top":[1339,759,120,130,61.2,228.0,-11.0,-215.0],"sm2_top":[410,759,102,156,50.1,251.8,5.0,-238.7],"sm3_top":[677,759,119,135,37.8,225.4,67.6,-207.9],"up_top":[514,759,161,137,78.1,247.8],"fist":[72.6,-155.1]},
  disciple:{"reach":[404,276,190,232,115.0,227.2],"ear":[0,526,203,228,131.9,225.5],"needle":[1064,276,196,229,117.6,220.8],"small":[1196,0,206,254,126.0,251.1],"up":[0,276,204,248,121.3,248.0],"thrust":[205,526,328,223,113.6,218.4],"guard":[804,276,258,230,138.5,221.6],"charge":[988,0,206,259,99.2,254.4],"leap":[0,0,289,274,138.7,271.5],"half":[755,526,283,221,115.3,216.2,26.1,-120.5,278.8],"coil":[1040,526,296,219,148.8,214.6,-2.2,-115.5,292.6],"sw1":[1338,526,181,213,102.8,205.7,-14.3,-167.8],"sw2":[206,276,196,235,122.1,230.4,57.8,-171.6],"sw3":[535,526,218,223,119.0,218.6,89.1,-150.7],"sw4":[0,756,211,211,124.8,202.6,73.2,-74.2],"sm1":[1262,276,186,229,120.4,229.5,-12.1,-214.5],"sm2":[1404,0,189,254,122.6,248.0,3.9,-235.4],"sm3":[596,276,206,232,123.8,224.3,67.6,-206.8],"sm4":[213,756,197,196,118.2,188.0,27.0,-36.3],"rest":[567,0,209,264,116.0,260.2],"over":[291,0,274,271,153.6,267.3],"hurt":[778,0,208,264,113.8,257.4],"coil_top":[0,969,296,121,148.8,214.6,-2.2,-115.5,292.6],"half_top":[922,756,282,124,114.3,216.2,26.1,-120.5,278.8],"thrust_top":[560,969,295,115,80.6,218.4],"sw1_top":[435,969,123,119,49.8,205.7,-14.3,-167.8],"sw2_top":[1206,756,114,124,43.1,230.4,57.8,-171.6],"sw3_top":[298,969,135,120,36.0,218.6,89.1,-150.7],"sm1_top":[798,756,122,128,64.4,229.5,-12.1,-214.5],"sm2_top":[412,756,98,152,48.6,248.0,3.9,-235.4],"sm3_top":[512,756,123,132,40.8,224.3,67.6,-206.8],"up_top":[637,756,159,132,76.3,248.0],"fist":[72.6,-155.1]},
  warrior:{"reach":[995,271,182,239,110.0,237.2],"ear":[796,271,197,242,125.9,239.5],"needle":[601,271,193,247,115.6,240.8],"small":[1180,0,209,259,126.0,257.1],"up":[0,271,211,254,124.3,253.0],"thrust":[1179,271,327,238,113.6,239.4],"guard":[0,527,252,238,135.5,231.6],"charge":[551,0,209,265,101.2,259.4],"leap":[0,0,280,269,135.7,269.5],"half":[478,527,283,234,114.3,231.2,26.1,-120.5,278.8],"coil":[947,527,285,229,142.8,230.6,-2.2,-115.5,292.6],"sw1":[763,527,182,233,101.8,225.7,-14.3,-167.8],"sw2":[213,271,194,249,122.1,245.4,57.8,-171.6],"sw3":[254,527,222,235,119.0,230.6,89.1,-150.7],"sw4":[205,767,204,217,123.8,210.6,73.2,-74.2],"sm1":[1234,527,180,226,117.4,231.5,-12.1,-214.5],"sm2":[409,271,190,249,122.6,246.0,3.9,-235.4],"sm3":[0,767,203,226,121.8,220.3,67.6,-206.8],"sm4":[411,767,192,202,117.2,195.0,27.0,-36.3],"rest":[762,0,205,262,113.0,260.2],"over":[282,0,267,269,151.6,266.3],"hurt":[969,0,209,262,113.8,255.4],"coil_top":[0,995,285,136,142.8,230.6,-2.2,-115.5,292.6],"half_top":[1126,767,281,138,112.3,231.2,26.1,-120.5,278.8],"thrust_top":[709,767,296,140,82.6,239.4],"sw1_top":[287,995,114,135,54.8,225.7,-14.3,-167.8],"sw2_top":[1007,767,117,140,45.1,245.4,57.8,-171.6],"sw3_top":[403,995,139,133,36.0,230.6,89.1,-150.7],"sm1_top":[544,995,126,128,66.4,231.5,-12.1,-214.5],"sm2_top":[605,767,102,146,52.6,246.0,3.9,-235.4],"sm3_top":[672,995,125,127,43.8,220.3,67.6,-206.8],"up_top":[1409,767,166,137,79.3,253.0],"fist":[72.6,-155.1]},
  monkeyking:{"reach":[447,274,190,255,122.0,254.7],"ear":[0,532,193,254,123.0,253.1],"needle":[195,532,186,254,114.5,252.0],"small":[1202,0,197,258,125.7,257.3],"up":[278,0,225,263,134.8,261.6],"thrust":[601,532,330,252,112.9,245.6],"guard":[0,274,249,256,124.7,254.7],"charge":[383,532,216,254,104.9,247.2],"leap":[0,0,276,272,124.1,270.2],"half":[639,274,291,255,116.1,246.1,29.2,-124.7,286.2],"coil":[1145,532,297,248,141.2,246.1,7.2,-116.1,292.6],"sw1":[0,788,188,248,103.3,240.2,-4.3,-161.6],"sw2":[505,0,203,263,122.5,261.6,65.3,-169.6],"sw3":[710,0,223,262,115.6,257.3,96.3,-148.7],"sw4":[190,788,212,243,119.3,235.9,80.2,-73.8],"sm1":[932,274,194,255,120.9,253.6,-2.1,-210.8],"sm2":[251,274,194,256,122.0,254.7,12.3,-233.8],"sm3":[933,532,210,251,121.4,248.2,75.4,-206.0],"sm4":[404,788,197,233,116.6,226.8,35.3,-36.4],"rest":[1128,274,220,255,122.5,254.1],"over":[935,0,265,262,140.7,260.5],"hurt":[1350,274,211,255,111.8,253.6],"fist":[79.7,-149.8]},
 }
 // His right hand in the map pictures, from his feet. A third number 1: the staff goes behind him, because the hand is hidden.
 // Two more numbers: where the hand is when it slides along the staff. No entry at all: the staff goes across his back.
 const hands={
  awakening:{"idle0":[-50,-49],"idle3":[-52,-51],"down0":[-44,-63],"down1":[-40,-77],"down2":[-56,-63],"down3":[-16,-89],"up0":[54,-61],"up1":[43,-59],"up2":[43,-61],"up3":[38,-61],"run0":[-56,-77],"run1":[-40,-83],"run2":[-54,-81],"run3":[-60,-79],"upright0":[66,-83],"upright1":[66,-88],"upright2":[66,-86],"upleft0":[-65,-85],"upleft1":[-64,-89],"upleft3":[-70,-83],"downright0":[-64,-67],"downright1":[-60,-69],"downright2":[-61,-65,0,22,-65],"downright3":[-64,-63],"downleft0":[58,-63],"downleft1":[58,-63],"downleft2":[60,-64,0,-22,-67],"downleft3":[62,-65],"dash0-0":[-62.5,-91],"dash0-1":[-59,-86],"dash0-2":[-58,-93],"dash0-3":[-61,-85],"dash1-0":[-60,-88],"dash1-1":[-59,-80.5],"dash1-2":[-12,-97],"dash1-3":[-58,-83],"dash2-0":[56,-83],"dash2-1":[54,-81.5],"dash2-2":[52,-82,1],"dash2-3":[52,-82,1],"dash3-0":[-65.5,-92],"dash3-1":[-62.5,-85.5],"dash3-2":[-65,-89,0,29,-95],"dash3-3":[-61,-85],"dash4-0":[61,-122],"dash4-1":[49,-118],"dash4-2":[60,-118],"dash4-3":[48,-115]},
  infant:{"walk0":[-54,-106],"walk1":[-9,-101],"walk2":[-51,-106],"walk3":[-10,-102],"walkdown0":[-46,-109],"walkdown1":[-50,-106],"walkdown2":[-48,-110],"walkdown3":[-51,-105],"walkup1":[51,-104],"walkup2":[49,-111],"walkup3":[51,-104],"walkdownright0":[-48,-101],"walkdownright1":[-34,-99],"walkdownright2":[-47,-99],"walkdownright3":[-27,-99],"walkupright0":[56,-105],"walkupright1":[56,-102],"walkupright2":[55,-104],"walkupright3":[56,-100],"run0":[-63,-123],"run1":[-44,-115],"run2":[-67,-123],"run3":[-38,-115],"rundown0":[-21,-147],"rundown1":[-58,-118],"rundown2":[-27,-146],"rundown3":[-58,-122],"runup1":[59,-113],"runup2":[55,-118],"runup3":[58,-112],"rundownright0":[-65,-123],"rundownright1":[-48,-116],"rundownright2":[-68,-122],"rundownright3":[-39,-114],"runupright0":[74,-170],"runupright1":[74,-156],"runupright2":[73,-169],"runupright3":[73,-161],"idle0":[-36,-100],"idle1":[-36,-100],"idle2":[-36,-100],"idle3":[-35,-99],"walkup0":[54,-107],"runup0":[59,-113,1]},
  disciple:{"walk0":[-53,-105],"walk1":[-10,-101],"walk2":[-51,-107],"walk3":[-10,-102],"walkdown0":[-46,-108],"walkdown1":[-50,-105],"walkdown2":[-48,-110],"walkdown3":[-50,-104],"walkup1":[54,-104],"walkup2":[49,-112],"walkup3":[52,-104],"walkdownright0":[-47,-101],"walkdownright1":[-32,-99],"walkdownright2":[-45,-99],"walkdownright3":[-26,-99],"walkupright0":[57,-105],"walkupright1":[57,-102],"walkupright2":[57,-105],"walkupright3":[57,-101],"run0":[-60,-122],"run1":[-44,-115],"run2":[-65,-123],"run3":[-38,-114],"rundown0":[-21,-147],"rundown1":[-57,-118],"rundown2":[-27,-146],"rundown3":[-57,-121],"runup1":[59,-113],"runup2":[54,-118],"runup3":[59,-112],"rundownright0":[-69,-124],"rundownright1":[-58,-122],"rundownright2":[-74,-126],"rundownright3":[-36,-114],"runupright0":[74,-172],"runupright1":[75,-155],"runupright2":[74,-169],"runupright3":[73,-161],"idle0":[-35,-100],"idle1":[-36,-102],"idle2":[-35,-100],"idle3":[-34,-100],"walkup0":[56,-108],"runup0":[59,-113,1]},
  warrior:{"walk0":[-53,-105],"walk1":[-10,-101],"walk2":[-51,-107],"walk3":[-10,-102],"walkdown0":[-46,-108],"walkdown1":[-50,-105],"walkdown2":[-48,-110],"walkdown3":[-50,-104],"walkup1":[54,-104],"walkup2":[49,-112],"walkup3":[52,-104],"walkdownright0":[-47,-101],"walkdownright1":[-32,-99],"walkdownright2":[-45,-99],"walkdownright3":[-26,-99],"walkupright0":[57,-105],"walkupright1":[57,-102],"walkupright2":[57,-105],"walkupright3":[57,-101],"run0":[-60,-122],"run1":[-44,-115],"run2":[-65,-123],"run3":[-38,-114],"rundown0":[-21,-147],"rundown1":[-57,-118],"rundown2":[-27,-146],"rundown3":[-57,-121],"runup1":[59,-113],"runup2":[54,-118],"runup3":[59,-112],"rundownright0":[-69,-124],"rundownright1":[-58,-122],"rundownright2":[-74,-126],"rundownright3":[-36,-114],"runupright0":[74,-172],"runupright1":[75,-155],"runupright2":[74,-169],"runupright3":[73,-161],"idle0":[-35,-100],"idle1":[-36,-102],"idle2":[-35,-100],"idle3":[-34,-100],"walkup0":[56,-108],"runup0":[59,-113,1]},
  monkeyking:{"walk0":[-40,-94],"walk1":[-20,-89],"walk2":[-18,-93],"walk3":[-21,-91],"walkdown0":[-44,-98],"walkdown1":[-44,-97],"walkdown2":[-47,-99],"walkdown3":[-46,-96],"walkup1":[54,-95],"walkup2":[57,-102],"walkup3":[55,-95],"walkdownright0":[-38,-94],"walkdownright1":[-19,-93],"walkdownright2":[-18,-93],"walkdownright3":[-22,-91],"walkupright0":[67,-103],"walkupright1":[54,-94],"walkupright2":[66,-104],"walkupright3":[54,-93],"run0":[-43,-104],"run1":[-15,-102],"run2":[-47,-105],"run3":[-21,-102],"rundown0":[-21,-144],"rundown1":[-49,-104],"rundown2":[-59,-112],"rundown3":[-32,-123],"runup1":[55,-105],"runup2":[58,-110],"runup3":[56,-103],"rundownright0":[-48,-115],"rundownright1":[-40,-112],"rundownright2":[-47,-115],"rundownright3":[-35,-109],"runupright0":[80,-154],"runupright1":[79,-123],"runupright2":[80,-155],"runupright3":[80,-127],"idle0":[-26,-98],"idle1":[-30,-100],"idle2":[-30,-100],"idle3":[-28,-99]}
 }
 // Running pictures where that hand swings up in front of him: the arm of another picture is laid over them.
 // [picture with the low arm, moved right by, the patch as x,y corners from his feet, moved down by]
 const chest=[-3,-205,-3,-98,-150,-98,-150,-205],plate=[-3,-205,-3,-124,-40,-124,-40,-98,-150,-98,-150,-205],plateKing=[-3,-205,-3,-124,-26,-124,-26,-112,-40,-112,-40,-98,-150,-98,-150,-205],lowArm=[22,-142,74,-142,74,-86,66,-73,42,-73,36,-93,24,-93],back=[8,-198,150,-198,150,-98,38,-98,38,-118,8,-118],arms={
  awakening:{'dash0-2':['dash0-0',0,[-78,-260,150,-260,150,-74,10,-74,-42,-94,-48,-80,-78,-80]],'dash1-2':['dash1-0',0,[-150,-260,150,-260,150,-50,40,-50,38,-91,24,-81,-24,-81,-34,-91,-39,-62,-43,-50,-150,-50]],
   'dash2-0':['dash2-1',0,[22,-142,112,-142,112,-46,-10,-46,-10,-84,24,-84]],'dash2-2':['dash2-1',0,lowArm],'dash2-3':['dash2-1',0,lowArm],'dash3-2':['dash3-0',0,[-79,-260,150,-260,150,-76,18,-76,0,-79,-20,-85,-42,-96,-50,-82,-79,-82]],'dash4-':['dash2-1',-4,[20,-125,36,-125,46,-140,74,-140,74,-88,50,-72.5,40,-72,30,-93,22,-93],2]},
  infant:{runup0:['runup2',0,back],rundown0:['rundown1',0,chest],rundown2:['rundown1',0,chest],runupright:['walkupright3',4,[30,-192,39,-192,43,-196,150,-196,150,-90,48,-90,48,-128,30,-138]]},
  disciple:{runup0:['runup2',0,back],rundown0:['rundown1',0,chest],rundown2:['rundown1',0,chest],runupright:['walkupright1',4,[30,-192,39,-192,43,-196,150,-196,150,-99,47,-99,47,-128,30,-138]]},
  warrior:{runup0:['runup2',0,back],rundown0:['rundown1',0,chest],rundown2:['rundown1',0,chest],runupright:['walkupright1',4,[30,-192,39,-192,43,-196,150,-196,150,-99,47,-99,47,-128,30,-138]]},
  monkeyking:{rundown0:['rundown1',0,plateKing],rundown3:['rundown2',0,plateKing],runupright:['walkupright1',4,[34,-186,43,-186,47,-200,150,-200,150,-87.5,46,-87.5,46,-128,34,-138]]},
 }
 const arm=(form,key)=>arms[names[form]][key]||arms[names[form]][key.replace(/\d$/,'')]
 const art=[];let loose=null,gripImg=null
 const image=src=>{const i=typeof SeaMemory!=='undefined'?SeaMemory.image():new Image();i.src=src;return i}
 const sheet=form=>{loose=loose||image('art/staff.webp');gripImg=gripImg||image('art/staff-hands.webp');art[form]=art[form]||image(['art/small-wukong-staff.webp','art/second-wukong-staff.webp','art/third-wukong-staff.webp','art/fourth-wukong-staff.webp'][form]||'art/staff-'+names[form]+'.webp');return art[form].naturalWidth&&loose.naturalWidth?art[form]:null}
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-v)**3,size=form=>WukongForms.HEIGHT[form]/WukongForms.packed[form]
 let lent=null,carryTest=null      // test links and the Underworld lend him the staff, for that one replay only: leaving it hands the staff back. carryTest: out or away there, null = as in his settings
 const testing=()=>!!lent&&lent===mountainReplay
 function owns(r){
  if(testing())return true
  if(!r?.seaTest&&mountainReplay&&!mountainReplay.home)return false
  return ((r?.seaTest||db.palace)?.step||0)>=(window.PalaceQuests?.STEP.serpent??5)
 }
 // ---- The clock. True while he is still drawing it: the fight waits for him. ----
 function begin(r,from=0){r.staff={t:from,put:null}}
 function tick(r,dt){
  if(r.ravine||!owns(r)){r.staff=null;return false}
  if(!sheet(formStage))return false
  const s=r.staff
  if(r.travel){
   const q=r.pull;if(q&&(q.t+=dt)>=(q.out?ON_THE_RUN.ear+ON_THE_RUN.grow:ON_THE_RUN.shrink))r.pull=null
   if(!s||s.show)return false
   if(s.pull){   // the staff button, standing still: the whole draw. If he sets off, the rest happens in his hand
    s.t+=dt
    if(r.walk||s.t>=DRAW.spin){
     if(s.t<DRAW.small)r.pull={t:s.t<DRAW.ear?0:ON_THE_RUN.ear,out:true}
     r.staff=null
    }
    return false
   }
   if(carrying(r)){r.staff=null;return false}
   s.put=(s.put??-dt)+dt
   if(s.button&&r.walk&&s.put<PUT.shrink)r.pull={t:ON_THE_RUN.shrink*s.put/PUT.shrink,out:false}
   if(s.put>=PUT.ear||r.walk||r.travel.full||s.t<DRAW.spin)r.staff=null
   return false
  }
  r.pull=null
  if(!r.foes.length)return false
  if(!s||s.put!=null){
   if(carrying(r)){begin(r,DRAW.spin);return false}   // already in his hand
   r.tapQueued=null
   begin(r,r.roam?.pack?.sea==='serpent'?DRAW.needle:0)   // the first time it is already in his hand
   return true
  }
  if(s.t>=DRAW.spin)return false
  s.t+=dt;r.time=(r.time||0)+dt
  if(s.t>SKIP_AFTER&&(r.tapQueued||r.punch||r.dodge||r.charging>0||r.qiCast||r.hitAnim||r.stone||r.animal||r.cloudTarget))s.t=DRAW.spin
  return s.t<DRAW.spin
 }
 // ---- The staff button on the map (hud-bars.js): out of his ear, or back in. ----
 const canToggle=r=>!!r?.travel&&!r.travel.full&&!r.ravine&&!r.hall&&!r.vista&&!r.mini&&!r.dying&&owns(r)
 function toggle(r){
  if(!canToggle(r))return false
  const out=!carrying(r)
  if(testing())carryTest=out;else setCarry(out)   // a test link or the Unlimited Underworld never changes his real setting
  r.pull=null
  if(r.walk||r.dodge){r.staff=null;r.pull={t:0,out}}
  else r.staff=out?{t:0,put:null,pull:true}:{t:DRAW.spin,put:null,button:true}
  return true
 }
 // How much of the staff shows in his hand on the map: 1 = all of it, 0 = still in his ear.
 function shown(r){
  const q=r.pull;if(!q)return 1
  if(!q.out)return Math.max(.04,1-ease(clamp(q.t/ON_THE_RUN.shrink)))
  const k=(q.t-ON_THE_RUN.ear)/ON_THE_RUN.grow
  return k<=0?0:k<.7?.06+(OVERSHOOT-.06)*ease(k/.7):OVERSHOOT-(OVERSHOOT-1)*clamp((k-.7)/.3)
 }
 // On the run: the needle flies from his ear to his hand.
 function needle(ctx,r,form){
  const q=r.pull;if(!q?.out||q.t>=ON_THE_RUN.ear)return
  const k=ease(q.t/ON_THE_RUN.ear)**2,H=WukongForms.HEIGHT[form],h=5
  const side=Math.sin(r.heading||0)<-.4?1:-1   // from behind, his right hand is on the right
  ctx.save();ctx.translate(side*H*(.12+.16*k),-H*(.74-.36*k));glow(ctx,9,.9);ctx.rotate(.5+2*k);ctx.fillStyle='#fff0b4'
  ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(1,0);ctx.lineTo(0,h);ctx.lineTo(-1,0);ctx.closePath();ctx.fill();ctx.restore()
 }
 // ---- Which picture ----
 function drawPose(t){
  if(t<DRAW.reach)return {key:'reach'}
  if(t<DRAW.ear)return {key:'ear'}
  if(t<DRAW.needle)return {key:'needle',glint:(t-DRAW.ear)/(DRAW.needle-DRAW.ear)}
  if(t<DRAW.small)return {key:'small'}
  if(t<DRAW.grow){const k=(t-DRAW.small)/(DRAW.grow-DRAW.small);return {key:'up',long:k<.7?.3+(OVERSHOOT-.3)*ease(k/.7):OVERSHOOT-(OVERSHOOT-1)*(k-.7)/.3,flash:1-k}}
  if(t<DRAW.spin){const k=(t-DRAW.grow)/(DRAW.spin-DRAW.grow);return {key:'up',long:1,spin:k}}
  return {key:'guard'}
 }
 // Null: nothing to do with the staff. {back:true}: his usual picture, with the staff across his back.
 function pose(r,form,maxHp){
  const s=r.staff;if(!s||r.carved||!sheet(form))return null
  if(r.travel&&s.button&&s.put==null)return null
  if(s.put!=null)return s.put<PUT.shrink?{key:'up',long:Math.max(.06,1-ease(s.put/PUT.shrink))}:{key:'reach'}
  if(s.t<DRAW.spin)return drawPose(s.t)
  const t=r.time||0,p=r.punch,step=LUNGE[form]
  if(r.qiCast){
   const q=clamp(r.qiCast.t/r.qiCast.dur),up=-16*Math.sin(Math.min(1,q*2)*Math.PI)
   if(r.qiCast.kind==='pillar')return {key:q<.35?'over':'rest'}
   if(r.qiCast.kind==='sunder')return q<.4?{key:'leap',y:up}:(q<.9?swing(SMASH,.33+(q-.5)*.9,0):{key:'guard'})
   return q<.5?{key:'leap',y:up*.8}:{key:'guard'}
  }
  if(r.dodge)return {back:true}
  if(r.charging>0)return {key:'charge',x:Math.sin(t*70)*.6*r.charging,legs:!r.travel&&!r.hitAnim&&r.legs||0}
  if(p?.heavy){
   const down=HEAVY_HIT_AT-.05
   if(p.t<HEAVY_CHARGE)return {key:'charge'}
   const k=(p.t-HEAVY_CHARGE)/(down-HEAVY_CHARGE),y=-15*Math.sin(clamp(k)*Math.PI)
   if(k<.42)return {key:'leap',y,tilt:-.08*k}
   if(p.t<HEAVY_TIME-.05)return {...swing(SMASH,k<1?.33+.13*(k-.42)/.58:.46+.5*(p.t-down)/(HEAVY_TIME-down),0),x:step*clamp(k),y:k<1?y:0,sy:k>=1&&p.t<down+.07?.95:1}
   return {key:'guard',x:step*.5}
  }
  // The four hits: 1 thrust, 2 slash from his shoulder down, 3 the staff whirls around his fist, 4 over his head and down.
  if(p&&!p.heavy)s.hit={at:t-p.t,id:p.id%4}
  const moving=r.legs&&!r.travel&&t<(r.hitUntil||0)&&!r.hitAnim?r.legs:0   // hits on the move: his legs keep walking (onTheMove in wukong-forms.js)
  const young=form<2&&s.hit&&(!r.walk||moving)?t-s.hit.at:9
  if(moving){
   const p=young<YOUNG.long?youngHit(s.hit.id,young,step):r.swing>0&&form>1?hit((r.combo||0)%4,1-Math.min(1,r.swing),step):{key:'half'}
   return {...p,key:(WukongForms.STAND_IN['s_'+p.key]||'s_'+p.key).slice(2),legs:moving}
  }
  if(young<YOUNG.long)return youngHit(s.hit.id,young,step)
  if(r.swing>0)return hit((r.combo||0)%4,1-Math.min(1,r.swing),step)
  if(r.hitAnim)return {key:r.hitAnim.t<r.hitAnim.dur*.7?'hurt':'guard'}
  if(r.walk)return {back:true}
  if(r.qiSeconds!=null)return null
  const breathe={sy:1+.012*Math.sin(t*2.8)}
  return {...breathe,key:r.hp>0&&r.hp<=maxHp*.25?'rest':'guard'}      // worn out: he leans on it
 }
 const youngHit=(id,t,step)=>hit(id,t<YOUNG.land?HIT_LAND*t/YOUNG.land:HIT_LAND+(1-HIT_LAND)*(t-YOUNG.land)/(YOUNG.long-YOUNG.land),step)
 // Smoothly from one [part, value] to the next, starting and ending each stretch gently.
 function along(list,q){
  let i=1;while(i<list.length-1&&list[i][0]<q)i++
  const [a,u]=list[i-1],[b,v]=list[i],k=clamp((q-a)/(b-a));return u+(v-u)*(v-u>90?k*k*(1.6-.6*k):k*k*(3-2*k))
 }
 function swing(move,q,step){
  const turn=along(move.rod,q),i=move.body.findIndex(b=>turn<=b[0]),low=i?move.body[i-1][0]:-128,high=Math.min(move.body[i][0],132)
  return {key:move.body[i][1],turn:turn*RAD,grip:GRIP*Math.min(clamp(q/.14),clamp((1-q)/.25)),from:along(move.rod,Math.max(0,q-.075))*RAD,x:step*move.step*clamp((q-.2)/.25)*(1-.7*clamp((q-.7)/.3)),tilt:SWAY*(clamp((turn-low)/(high-low))-.5)}
 }
 const RAD=Math.PI/180
 function hit(n,q,step){
  if(q>=.985)return {key:'guard',x:step*.3}
  if(n===2){
   if(q>=WHIRL.end)return {key:'guard',x:step*.3}
   const k=q/WHIRL.end,go=v=>(-62+360*WHIRL.turns*(v*v*(3-2*v)))*RAD
   return {key:'up',long:1,at:go(k),from:go(Math.max(0,k-.13)),x:step*.6*Math.sin(k*Math.PI),tilt:SWAY*(k-.5)}
  }
  if(n===0){
   let i=THRUST.findIndex(f=>q<f[0]);const [end,key,x]=THRUST[i],start=i?THRUST[i-1][0]:0,k=clamp((q-start)/(Math.min(1,end)-start)),last=i?THRUST[i-1][2]:0
   return {key,x:step*(last+(x-last)*ease(k)),tilt:SWAY*.6*(k-.5)}
  }
  return swing(n===1?SLASH:SMASH,q,step)
 }
 // ---- Drawing. His feet are on (0, 0) and he faces right. ----
 // The loose staff, standing up around its middle. The gold ends keep their shape while it grows.
 function rod(ctx,form,long,turn,thick=1,grip=0){
  const k=size(form)*LONG[form]/266,H=266*k*long,W=13*k*thick,cap=Math.min(43*k*thick,H*.3)
  ctx.save();ctx.rotate(turn);ctx.translate(0,-grip*H)
  ctx.drawImage(loose,0,0,13,43,-W/2,-H/2,W,cap)
  ctx.drawImage(loose,0,43,13,180,-W/2,-H/2+cap,W,H-2*cap)
  ctx.drawImage(loose,0,223,13,43,-W/2,H/2-cap,W,cap)
  ctx.restore()
 }
 // Ruyi Jingu Bang (showArts in app.js): the same staff, lying flat and as long as `length`, with a streak behind each half.
 const GIANT=30                        // how thick it gets
 function giant(ctx,length,grown){
  loose=loose||image('art/staff.webp')
  if(!loose.naturalWidth)return false
  const W=GIANT*(.35+.65*grown),cap=Math.min(length*.12,W*3.3),R=length/2
  ctx.save()
  for(const side of [0,Math.PI])for(let j=0;j<7;j++){
   ctx.fillStyle='rgba(243,230,200,'+(.2*(1-j/7)*grown).toFixed(3)+')'
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,side-(j+1)*.055,side-j*.055);ctx.fill()
  }
  ctx.rotate(Math.PI/2)
  ctx.drawImage(loose,0,0,13,43,-W/2,-R,W,cap)
  ctx.drawImage(loose,0,43,13,180,-W/2,-R+cap,W,length-2*cap)
  ctx.drawImage(loose,0,223,13,43,-W/2,R-cap,W,cap)
  ctx.restore();return true
 }
 function glow(ctx,r,a){
  const g=ctx.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'rgba(255,246,196,'+a+')');g.addColorStop(.35,'rgba(255,205,90,'+a*.45+')');g.addColorStop(1,'rgba(255,190,60,0)')
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()
 }
 // The streak the end of the staff leaves in the air, from one angle to another.
 function trail(ctx,form,from,to,grip){
  const arc=to-from;if(Math.abs(arc)<.12)return
  const R=size(form)*LONG[form],n=Math.max(4,Math.ceil(Math.abs(arc)/.09)),ends=grip?[(.5+grip)*R]:[.5*R,-.5*R]
  for(const end of ends)for(let j=0;j<n;j++){
   const a=from+arc*j/n-Math.PI/2,b=from+arc*Math.min(n,j+1.03)/n-Math.PI/2,k=(j+1)/n,u=end*(1-.42*j/n),v=end*(1-.42*k)
   ctx.fillStyle='rgba(255,226,150,'+(TRAIL*k*k*Math.min(1,Math.abs(arc))).toFixed(3)+')'
   ctx.beginPath();ctx.moveTo(Math.cos(a)*end,Math.sin(a)*end);ctx.lineTo(Math.cos(b)*end,Math.sin(b)*end);ctx.lineTo(Math.cos(b)*v,Math.sin(b)*v);ctx.lineTo(Math.cos(a)*u,Math.sin(a)*u);ctx.fill()
  }
 }
 function figure(ctx,form,key){const [x,y,w,h,fx,fy]=table[names[form]][key],k=size(form);ctx.drawImage(art[form],x,y,w,h,-fx*k,-fy*k,w*k,h*k)}
 function frame(ctx,form,p){
  const k=size(form),fist=table[names[form]].fist,shift=p.legs&&WukongForms.hipShift(form,'s_'+p.key,p.legs)
  if(shift){ctx.save();ctx.translate(...shift)}   // on the move his upper body and the staff ride on his walking legs
  const [,,,,,,gx,gy,wide]=table[names[form]][p.key]
  if(gx!=null){
   ctx.save();ctx.translate(gx*k,gy*k)
   if(wide)rod(ctx,form,wide/LONG[form],Math.PI/2)
   else{const turn=p.turn??0;const grip=p.grip??GRIP;trail(ctx,form,p.from??turn,turn,GRIP);rod(ctx,form,1,turn,1,grip)}
   ctx.restore()
  }
  if(p.at!=null){
   ctx.save();ctx.translate(fist[0]*k,fist[1]*k);trail(ctx,form,p.from,p.at,0);rod(ctx,form,1,p.at);ctx.restore()
  }else if(p.long){
   ctx.save();ctx.translate(fist[0]*k,fist[1]*k)
   const spin=p.spin==null?0:Math.PI*2*(p.spin*p.spin*(3-2*p.spin))
   if(p.flash>0)glow(ctx,16+26*p.flash,.8*p.flash)
   if(p.spin>0)for(let j=5;j>0;j--){ctx.globalAlpha=.13*(1-j/7);rod(ctx,form,1,spin-j*.24*Math.sin(p.spin*Math.PI))}
   ctx.globalAlpha=1;rod(ctx,form,p.long,spin,Math.min(1,.55+.45*p.long));ctx.restore()
  }
  if(shift){ctx.restore();WukongForms.onTheMove(ctx,form,'s_'+p.key,p.legs,(part='')=>figure(ctx,form,p.key+part))}
  else figure(ctx,form,p.key)
  if(p.glint!=null){
   ctx.save();ctx.translate(NEEDLE[form][0]*k,NEEDLE[form][1]*k);const h=2.5+4*p.glint
   glow(ctx,7+7*Math.sin(p.glint*Math.PI),.9);ctx.fillStyle='#fff0b4'
   ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(.7,0);ctx.lineTo(0,h);ctx.lineTo(-.7,0);ctx.closePath();ctx.fill();ctx.restore()
  }
 }
 // Across his back while he runs or dodges. Seen from behind it lies over him, otherwise under him.
 const onTop=(r,form)=>!r.dodge&&Math.sin(r.heading||0)<(form?-.4:-.92)   // Awakening shows his face on the slant
 function slung(ctx,form,part=1){ctx.save();ctx.translate(BACK.x,-WukongForms.HEIGHT[form]*BACK.y);rod(ctx,form,part,BACK.turn,Math.min(1,.55+.45*part));ctx.restore()}
 // Out of fights: does he carry it, and how it lies in his hand. `figure(clip)` paints his picture again, only inside the clip.
 const wants=()=>{try{return localStorage.wukongCarry==='on'}catch{return false}}
 const setCarry=on=>{try{localStorage.wukongCarry=on?'on':'off'}catch{}}
 const has=()=>(db.palace?.step||0)>=(window.PalaceQuests?.STEP.serpent??5)   // is the staff his in the saved game: shows the switch in Settings
 const carrying=r=>(testing()?carryTest??wants():wants())&&owns(r)
 const carries=r=>!!r.travel&&!r.ravine&&!r.dodge&&(r.pull?owns(r)&&shown(r)>0:carrying(r))
 const slants=new WeakMap()
 // The staff turns to its new slant and grip smoothly instead of jumping.
 function settle(r,want,low,long,turned){
  const t=r.time||0;let s=slants.get(r.travel)
  if(!s||s.turned!==turned||t<s.t||t-s.t>.3)slants.set(r.travel,s={at:want,grip:low,long,turned,t})
  const q=1-Math.exp(-SETTLE*(t-s.t));s.at+=(want-s.at)*q;s.grip+=(low-s.grip)*q;s.long+=(long-s.long)*q;s.t=t
  return s
 }
 // His picture while he carries it: draw(key) draws one of his pictures.
 function body(ctx,form,key,draw){
  const swap=arm(form,key);if(!swap)return draw(key)
  const k=size(form),c=swap[2],n=c.length/2;let mx=0,my=0;for(let i=0;i<n;i++){mx+=c[2*i]/n;my+=c[2*i+1]/n}
  // less = the same patch a little smaller, so the two pictures overlap and no seam shows
  const edge=less=>{for(let i=0;i<n;i++){const x=c[2*i],y=c[2*i+1];ctx[i?'lineTo':'moveTo']((x+Math.sign(mx-x)*less)*k,(y+Math.sign(my-y)*less)*k)}ctx.closePath()}
  ctx.save();ctx.beginPath();ctx.rect(-400,-400,800,800);edge(1.5);ctx.clip('evenodd');draw(key);ctx.restore()
  ctx.save();ctx.beginPath();edge(0);ctx.clip();ctx.translate(swap[1]*k,(swap[3]||0)*k);draw(swap[0]);ctx.restore()
 }
 function held(ctx,r,form,key,again,under){
  const swap=arm(form,key),own=hands[names[form]][swap?.[0]||key];if(!sheet(form))return
  const hand=swap&&own?[own[0]+swap[1],own[1]+(swap[3]||0)]:own
  const part=shown(r)
  if(!hand){if(under)slung(ctx,form,part);return}
  const left=/left\d$/.test(key),row=/^dash(\d)/.exec(key)?.[1],fast=row!=null||form>0&&key.startsWith('run')
  const kind=row!=null?['side','down','up','downright','upright'][row]:key.replace(/^(walk|run)|\d$/g,'').replace('left','right')||'side'
  const away=kind.startsWith('up'),across=away||fast&&OVER_LEG[form]&&kind!=='down',halves=fast&&!across,slant=fast&&OVER_LEG[form]&&kind==='upright',R=slant?RUN_SLANT:form?RUN:RUN_SMALL
  if(!halves&&under!==(!fast&&!!hand[2]))return
  const [walk,grip]=CARRY[kind],k=size(form),side=left?-1:1
  const want=fast?(across&&!slant?-1:1)*R.slant:side*walk
  const low=fast?R[away?'away':across?'side':'near']:kind==='idle'?.5+hand[1]/LONG[form]:grip   // standing still, it rests on the ground
  const s=settle(r,want+(r.walk?side*ARM*Math.sin(r.walk*.75):0),low,fast?R.long:1,(r.face||1)*side)
  ctx.save();ctx.translate(hand[0]*k,hand[1]*k)
  if(halves&&!under){ctx.beginPath();ctx.rect(-400,-400,400,800);ctx.clip()}   // the end behind him passes in front of his cape
  if(part!==1)glow(ctx,10+20*Math.min(1,part),.6*(r.pull.out?1-clamp((r.pull.t-ON_THE_RUN.ear)/ON_THE_RUN.grow):1-part))
  rod(ctx,form,s.long*part,s.at*RAD,Math.min(1,.55+.45*part),s.grip);ctx.restore()
  if(under)return
  ctx.save();ctx.beginPath();ctx.arc((hand[3]??hand[0])*k,(hand[4]??hand[1])*k,FINGERS[form]*k,0,7);ctx.clip();again();ctx.restore()
  const lean=(slant?-1:1)*(GRASP.lean[kind]||0)*RAD,tilt=(s.at-(slant?-1:1)*GRASP.behind)*RAD   // the smallest form's hand turns with the staff, the others' runs on from the forearm
  if(fast&&(away||kind==='down'))grasp(ctx,form,hand[0]*k,hand[1]*k,s.at*RAD,kind,tilt,slant)
  if(fast&&away){   // his wrist lies over the top edge of that hand
   ctx.save();ctx.translate(hand[0]*k,hand[1]*k);ctx.rotate(lean);ctx.beginPath();ctx.rect(-WRIST[0]*k,-WRIST[1]*k,2*WRIST[0]*k,(WRIST[1]-WRIST[2])*k);ctx.restore();ctx.save();ctx.clip();again();ctx.restore()
  }
 }
 // The painted hand over the staff, turned with it, so the staff runs through his fist and not behind it.
 function grasp(ctx,form,x,y,turn,kind,tilt,mirror){
  if(!gripImg?.naturalWidth)return
  const palm=kind==='down',w=GRASP[palm?'front':'back'][form]*size(form),c=GRASP.cell
  ctx.save();ctx.translate(x,y);if(!palm&&!mirror)ctx.translate(Math.sin(turn)*GRASP.slide[form]*size(form),-Math.cos(turn)*GRASP.slide[form]*size(form));ctx.rotate(palm?turn-GRASP.palm*RAD:tilt)
  if(mirror)ctx.scale(-1,1)
  ctx.drawImage(gripImg,form*c,palm?c:0,c,c,-w/2,-w/2,w,w);ctx.restore()
 }
 // Beaten: it slips out of his hand and lies in front of him.
 function dropped(ctx,r,form){
  if(!r.staff||r.staff.t<DRAW.spin||!sheet(form))return
  const q=clamp(r.dying.t/.42),H=WukongForms.HEIGHT[form]
  ctx.save();ctx.translate(H*.3+6*q,-H*.42*(1-q*q)+4);rod(ctx,form,1,.35+1.12*q);ctx.restore()
 }
 // The draw on its own, for a story scene: t runs from 0 to StaffMoves.DRAW.spin, then he stands on guard.
 function paint(ctx,x,y,form,t,face=1){
  if(!sheet(form))return false
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);frame(ctx,form,drawPose(t));ctx.restore();return true
 }
 return {DRAW,owns,has,wants,setCarry,begin,tick,pose,frame,slung,onTop,carries,canToggle,toggle,carrying,needle,body,held,dropped,paint,giant,sheet,test(carry){lent=mountainReplay;carryTest=carry?true:null}}
})()
window.StaffMoves=StaffMoves
