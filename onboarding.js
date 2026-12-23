// Wukong's Vow — Main Home Screen Onboarding Tutorial (Standalone Zero-Conflict Drop-In)
// Full-screen swipeable 5-page walkthrough for new users on #today.
// Leaves app.js, style.css, and localStorage.wukong1 completely untouched.
(() => {
  if (window.WukongOnboarding) return;

  const STORAGE_KEY = 'wukong25_onboarding_v1';
  const TOTAL_SLIDES = 5;

  const FRET_SVG = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Cpath fill='none' stroke='%23edc575' stroke-opacity='.68' d='M1 28V8h13V1H8v13H1V8h7V1h20'/%3E%3C/svg%3E\")";

  const CROWN_SVG = `<svg class="wgCrown" viewBox="0 0 120 52" aria-hidden="true">
    <defs>
      <linearGradient id="wgGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff0b5"/>
        <stop offset="45%" stop-color="#f2be57"/>
        <stop offset="100%" stop-color="#b57722"/>
      </linearGradient>
    </defs>
    <path d="M12 36 C16 14, 42 10, 56 26 C60 30, 60 30, 64 26 C78 10, 104 14, 108 36 C100 32, 90 30, 78 33 C69 35, 64 40, 60 40 C56 40, 51 35, 42 33 C30 30, 20 32, 12 36 Z" fill="none" stroke="url(#wgGold)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M46 21 C41 11, 26 11, 22 21 C20 27, 27 30, 31 25" fill="none" stroke="url(#wgGold)" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M74 21 C79 11, 94 11, 98 21 C100 27, 93 30, 89 25" fill="none" stroke="url(#wgGold)" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="60" cy="29" r="3.4" fill="#fff0b5"/>
  </svg>`;

  const CSS = `
#wukongGuide{
  position:fixed;
  inset:0;
  z-index:99990;
  display:flex;
  flex-direction:column;
  background-color:#0b1817;
  color:#faf3e5;
  font:15px/1.45 system-ui,-apple-system,BlinkMacSystemFont,sans-serif;
  padding:max(12px,env(safe-area-inset-top,12px)) max(14px,env(safe-area-inset-right,14px)) max(14px,env(safe-area-inset-bottom,14px)) max(14px,env(safe-area-inset-left,14px));
  overflow:hidden;
  isolation:isolate;
  opacity:0;
  transform:scale(1.02);
  transition:opacity .34s cubic-bezier(.16,1,.3,1),transform .38s cubic-bezier(.16,1,.3,1);
  overscroll-behavior:contain;
  -webkit-tap-highlight-color:transparent;
}
#wukongGuide.open{opacity:1;transform:scale(1)}
#wukongGuide.closing{opacity:0;transform:scale(1.03);pointer-events:none}

#wukongGuide::before{
  content:"";
  position:absolute;
  inset:0;
  z-index:-2;
  background:
    radial-gradient(ellipse 85% 55% at 50% 18%,rgba(235,184,78,.16),transparent 65%),
    linear-gradient(180deg,rgba(7,23,23,.86) 0%,rgba(11,29,28,.80) 45%,rgba(7,20,19,.94) 100%),
    url("art/today-bg.webp") center/cover no-repeat;
}
#wukongGuide::after{
  content:"";
  position:absolute;
  inset:0;
  z-index:-1;
  pointer-events:none;
  background:radial-gradient(circle at 50% 100%,rgba(34,92,76,.22),transparent 58%);
}

#wukongGuide *{box-sizing:border-box}

/* Top bar */
#wukongGuide .wgTop{
  width:100%;
  max-width:440px;
  margin:0 auto 10px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex:none;
  min-height:36px;
}
#wukongGuide .wgStep{
  display:inline-flex;
  align-items:center;
  gap:8px;
  font-size:11px;
  font-weight:700;
  letter-spacing:.18em;
  text-transform:uppercase;
  color:#f2cb77;
  padding:5px 11px;
  border-radius:999px;
  background:rgba(19,43,40,.78);
  border:1px solid rgba(214,164,64,.42);
}
#wukongGuide .wgSkip{
  background:transparent;
  border:1px solid rgba(235,207,140,.28);
  color:#d9cfb9;
  font-size:13px;
  font-weight:600;
  padding:6px 13px;
  border-radius:999px;
  cursor:pointer;
  transition:border-color .2s,color .2s,background .2s;
}
#wukongGuide .wgSkip:hover,#wukongGuide .wgSkip:active{
  color:#ffdf94;
  border-color:rgba(255,203,112,.68);
  background:rgba(255,203,112,.09);
}

/* Viewport & swipe track */
#wukongGuide .wgViewport{
  position:relative;
  flex:1;
  min-height:0;
  width:100%;
  max-width:440px;
  margin:0 auto;
  overflow:hidden;
  touch-action:pan-y;
}
#wukongGuide .wgTrack{
  display:flex;
  height:100%;
  will-change:transform;
  transition:transform .38s cubic-bezier(.22,1,.36,1);
}
#wukongGuide .wgTrack.dragging{transition:none}

#wukongGuide .wgSlide{
  flex:0 0 100%;
  width:100%;
  height:100%;
  padding:2px 2px 6px;
  display:flex;
  flex-direction:column;
  text-align:left;
}

/* Main jade-glass card */
#wukongGuide .wgCard{
  position:relative;
  flex:1;
  min-height:0;
  display:flex;
  flex-direction:column;
  background:linear-gradient(148deg,rgba(32,68,61,.84),rgba(12,30,31,.90) 64%,rgba(9,23,24,.94));
  border:1px solid rgba(214,164,64,.55);
  border-radius:22px;
  padding:20px 18px 18px;
  box-shadow:inset 0 1px 0 rgba(255,243,196,.18),0 14px 34px rgba(3,10,9,.52);
  -webkit-backdrop-filter:blur(10px);
  backdrop-filter:blur(10px);
  overflow-y:auto;
  scrollbar-width:thin;
  scrollbar-color:rgba(214,164,64,.4) transparent;
}
#wukongGuide .wgCard::before,
#wukongGuide .wgCard::after{
  content:"";
  position:absolute;
  top:9px;
  left:9px;
  width:24px;
  height:24px;
  pointer-events:none;
  background:${FRET_SVG} center/contain no-repeat;
}
#wukongGuide .wgCard::after{
  inset:auto 9px 9px auto;
  transform:rotate(180deg);
}

/* Hero visual area per slide */
#wukongGuide .wgVisual{
  position:relative;
  flex:none;
  min-height:158px;
  margin-bottom:14px;
  border-radius:16px;
  background:radial-gradient(ellipse at 50% 42%,rgba(244,193,86,.16),rgba(11,28,27,.68) 72%);
  border:1px solid rgba(214,164,64,.26);
  display:flex;
  align-items:center;
  justify-content:center;
  overflow:hidden;
  padding:12px;
}

/* Typography */
#wukongGuide .wgKicker{
  font-size:11px;
  font-weight:700;
  letter-spacing:.18em;
  text-transform:uppercase;
  color:#9ce3be;
  margin:0 0 5px;
}
#wukongGuide h2{
  font:400 clamp(22px,6vw,27px)/1.18 Georgia,serif;
  color:#fff2cc;
  margin:0 0 8px;
  text-shadow:0 2px 8px rgba(4,12,11,.6);
}
#wukongGuide .wgLead{
  font-size:14px;
  line-height:1.45;
  color:#dcd3c3;
  margin:0 0 14px;
}

/* List items inside cards */
#wukongGuide .wgList{
  display:grid;
  gap:8px;
  margin-top:auto;
}
#wukongGuide .wgRow{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:9px 11px;
  border-radius:12px;
  background:rgba(8,22,22,.62);
  border:1px solid rgba(214,164,64,.22);
}
#wukongGuide .wgBadge{
  flex:none;
  width:28px;
  height:28px;
  border-radius:9px;
  display:grid;
  place-items:center;
  font-size:14px;
  font-weight:700;
  color:#ffe29b;
  background:linear-gradient(145deg,rgba(61,115,96,.55),rgba(20,49,44,.9));
  border:1px solid rgba(235,193,97,.42);
}
#wukongGuide .wgRowText{
  min-width:0;
  font-size:13px;
  line-height:1.35;
  color:#cfc6b6;
}
#wukongGuide .wgRowText strong{
  color:#ffdf93;
  font-weight:700;
}
#wukongGuide .wgRowText>strong:first-child{
  display:block;
  font-size:13.5px;
  letter-spacing:0;
  margin-bottom:1px;
}

/* Slide 1 visual: Evolution arc */
#wukongGuide .wgArc{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  width:100%;
}
#wukongGuide .wgSpriteBox{
  position:relative;
  width:102px;
  height:112px;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
}
#wukongGuide .wgSpriteBox::before{
  content:"";
  position:absolute;
  width:88px;
  height:88px;
  border-radius:50%;
  border:1px solid rgba(236,175,71,.38);
  background:radial-gradient(circle,rgba(255,196,86,.26),transparent 70%);
}
#wukongGuide .wgSpriteBox.king::before{
  border-style:dashed;
  border-color:rgba(255,213,115,.65);
  background:radial-gradient(circle,rgba(255,199,79,.36),rgba(66,164,132,.14) 55%,transparent 75%);
}
#wukongGuide .wgSpriteBox img{
  position:relative;
  z-index:1;
  width:86px;
  height:86px;
  object-fit:contain;
  filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));
}
#wukongGuide .wgSpriteBox span{
  position:relative;
  z-index:1;
  margin-top:4px;
  font-size:10.5px;
  font-weight:700;
  letter-spacing:.08em;
  text-transform:uppercase;
  color:#e7d8b5;
}
#wukongGuide .wgArcMid{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:4px;
  color:#ffcb70;
}
#wukongGuide .wgCrown{
  width:52px;
  height:24px;
  filter:drop-shadow(0 0 8px rgba(255,204,92,.45));
}
#wukongGuide .wgArrow{
  font-size:18px;
  line-height:1;
  color:#ffd87c;
  opacity:.9;
}

/* Slide 2 visual: Mock Habit Cards */
#wukongGuide .wgHabitDemo{
  width:100%;
  display:grid;
  gap:7px;
}
#wukongGuide .wgHabitRow{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  padding:7px 10px;
  border-radius:10px;
  background:rgba(15,37,35,.88);
  border:1px solid rgba(214,164,64,.3);
  font-size:12.5px;
  color:#f6eedc;
}
#wukongGuide .wgHabitRow.done{
  border-color:rgba(116,217,171,.5);
  background:rgba(20,56,48,.85);
}
#wukongGuide .wgHabitLeft{
  display:flex;
  align-items:center;
  gap:8px;
  font-weight:600;
}
#wukongGuide .wgCheck{
  width:18px;
  height:18px;
  border-radius:5px;
  display:grid;
  place-items:center;
  font-size:11px;
  font-weight:800;
  background:#ffcb70;
  color:#201406;
}
#wukongGuide .wgPill{
  font-size:10.5px;
  font-weight:700;
  padding:2px 7px;
  border-radius:6px;
  background:rgba(255,203,112,.16);
  color:#ffda85;
  border:1px solid rgba(255,203,112,.32);
  white-space:nowrap;
}
#wukongGuide .wgPill.jade{
  background:rgba(93,210,166,.16);
  color:#9ef2ce;
  border-color:rgba(93,210,166,.38);
}

/* Slide 3 visual: Aura comparison */
#wukongGuide .wgAuraWrap{
  width:100%;
  display:grid;
  gap:8px;
}
#wukongGuide .wgAuraGrid{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:8px;
}
#wukongGuide .wgAuraBox{
  padding:9px 10px;
  border-radius:12px;
  text-align:left;
}
#wukongGuide .wgAuraBox.good{
  background:linear-gradient(145deg,rgba(25,78,63,.86),rgba(13,41,36,.92));
  border:1px solid rgba(110,224,178,.58);
}
#wukongGuide .wgAuraBox.rust{
  background:linear-gradient(145deg,rgba(78,34,24,.78),rgba(34,18,15,.92));
  border:1px solid rgba(227,118,88,.48);
}
#wukongGuide .wgAuraBox b{
  display:block;
  font-size:12.5px;
  margin-bottom:3px;
}
#wukongGuide .wgAuraBox.good b{color:#9ff4cf}
#wukongGuide .wgAuraBox.rust b{color:#ffb499}
#wukongGuide .wgAuraBox span{
  display:block;
  font-size:11.5px;
  line-height:1.3;
  color:#e4dccb;
}
#wukongGuide .wgBarBox{
  padding:8px 10px;
  border-radius:10px;
  background:rgba(9,24,23,.82);
  border:1px solid rgba(214,164,64,.35);
}
#wukongGuide .wgBarTop{
  display:flex;
  justify-content:space-between;
  font-size:11px;
  font-weight:700;
  color:#ffdc88;
  margin-bottom:5px;
}
#wukongGuide .wgBarTrack{
  height:6px;
  border-radius:999px;
  background:rgba(255,255,255,.12);
  overflow:hidden;
}
#wukongGuide .wgBarFill{
  width:72%;
  height:100%;
  border-radius:inherit;
  background:linear-gradient(90deg,#47aa91,#ffda82);
}

/* Slide 4 visual: Real satchel sprites + health icons */
#wukongGuide .wgLootGrid{
  width:100%;
  display:grid;
  grid-template-columns:repeat(4,1fr);
  gap:8px;
}
#wukongGuide .wgLootTile{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:5px;
  padding:9px 4px 8px;
  border-radius:12px;
  background:rgba(13,34,32,.84);
  border:1px solid rgba(214,164,64,.32);
}
#wukongGuide .wgSprite{
  width:42px;
  height:42px;
  background-image:url("art/satchel.webp");
  background-size:400% 400%;
  background-repeat:no-repeat;
  filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));
}
#wukongGuide .wgLootTile span{
  font-size:10.5px;
  font-weight:700;
  color:#f2dfae;
  text-align:center;
  line-height:1.15;
}

/* Slide 5 visual: Bird's-eye Foothills map preview */
#wukongGuide .wgMapVisual{
  padding:0;
  min-height:152px;
  background:#0f2421;
}
#wukongGuide .wgMapImg{
  width:100%;
  height:152px;
  object-fit:cover;
  object-position:28% 72%;
  display:block;
  filter:saturate(1.06) contrast(1.04);
}
#wukongGuide .wgMapShade{
  position:absolute;
  inset:0;
  background:linear-gradient(180deg,rgba(8,22,20,.14) 0%,rgba(8,22,20,.72) 100%);
  display:flex;
  align-items:flex-end;
  justify-content:space-between;
  padding:10px 12px;
}
#wukongGuide .wgMapTag{
  font-size:11.5px;
  font-weight:700;
  color:#ffeaad;
  text-shadow:0 1px 4px #000;
}
#wukongGuide .wgCampPips{
  display:flex;
  gap:5px;
}
#wukongGuide .wgCampPips i{
  font-style:normal;
  width:21px;
  height:21px;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:11px;
  font-weight:800;
  background:rgba(16,38,33,.92);
  color:#ffdc82;
  border:1px solid #f0c060;
}
#wukongGuide .wgCampPips i.boss{
  background:linear-gradient(145deg,#c94a28,#7d2013);
  color:#fff2cc;
  border-color:#ffca72;
}

/* Bottom controls */
#wukongGuide .wgBottom{
  width:100%;
  max-width:440px;
  margin:10px auto 0;
  flex:none;
  display:flex;
  flex-direction:column;
  gap:10px;
}
#wukongGuide .wgDots{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
}
#wukongGuide .wgDot{
  width:8px;
  height:8px;
  padding:0;
  border:0;
  border-radius:999px;
  background:rgba(255,235,186,.28);
  cursor:pointer;
  transition:width .26s cubic-bezier(.22,1,.36,1),background .26s;
}
#wukongGuide .wgDot[aria-selected="true"]{
  width:26px;
  background:linear-gradient(90deg,#e09f38,#ffe08a);
  box-shadow:0 0 10px rgba(255,204,96,.48);
}
#wukongGuide .wgActions{
  display:grid;
  grid-template-columns:88px 1fr;
  gap:9px;
}
#wukongGuide .wgActions.first{
  grid-template-columns:1fr;
}
#wukongGuide .wgActions.first .wgPrev{
  display:none;
}
#wukongGuide .wgPrev,
#wukongGuide .wgNext{
  height:46px;
  border-radius:13px;
  font-size:15px;
  font-weight:700;
  cursor:pointer;
  transition:transform .14s,filter .18s,border-color .18s;
  touch-action:manipulation;
}
#wukongGuide .wgPrev:active,
#wukongGuide .wgNext:active{transform:scale(.98)}
#wukongGuide .wgPrev{
  background:rgba(19,43,40,.85);
  color:#efe2c4;
  border:1px solid rgba(214,164,64,.42);
}
#wukongGuide .wgNext{
  background:linear-gradient(180deg,#ffda7e,#dfa23c);
  color:#231507;
  border:1px solid #ffeab0;
  box-shadow:0 4px 16px rgba(224,162,60,.32),inset 0 1px 0 rgba(255,250,224,.7);
}
#wukongGuide .wgNext:hover{filter:brightness(1.06)}

/* Short phone screens (iPhone SE / landscape) */
@media (max-height:700px){
  #wukongGuide .wgCard{padding:14px 15px 14px}
  #wukongGuide .wgVisual{min-height:126px;margin-bottom:10px;padding:9px}
  #wukongGuide .wgMapVisual,#wukongGuide .wgMapImg{min-height:118px;height:118px}
  #wukongGuide .wgLead{margin-bottom:10px;font-size:13px}
  #wukongGuide .wgRow{padding:7px 9px}
  #wukongGuide .wgPrev,#wukongGuide .wgNext{height:42px}
}
@media (prefers-reduced-motion:reduce){
  #wukongGuide,#wukongGuide .wgTrack,#wukongGuide .wgDot{transition:none}
}
`;

  const SLIDES_HTML = `
    <!-- Slide 1: The Vow -->
    <div class="wgSlide" role="tabpanel" aria-label="Page 1 of 5: The Vow">
      <div class="wgCard">
        <div class="wgVisual">
          <div class="wgArc">
            <div class="wgSpriteBox">
              <img src="art/portrait-awakening.webp" alt="Awakening Wukong">
              <span>Awakening</span>
            </div>
            <div class="wgArcMid">
              ${CROWN_SVG}
              <span class="wgArrow" aria-hidden="true">→</span>
            </div>
            <div class="wgSpriteBox king">
              <img src="art/portrait-monkeyking.webp" alt="Monkey King Wukong">
              <span>Monkey King</span>
            </div>
          </div>
        </div>
        <p class="wgKicker">Welcome to Wukong’s Vow</p>
        <h2>Your Habits Forge the Monkey King</h2>
        <p class="wgLead">Every real-world habit you complete on this screen empowers Sun Wukong on Flower-Fruit Mountain.</p>
        <div class="wgList">
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">✦</div>
            <div class="wgRowText"><strong>Today Fuels the Journey</strong>Check off daily habits, sleep, and nutrition to earn XP &amp; copper.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">⚔</div>
            <div class="wgRowText"><strong>Strength You Can Feel</strong>Discipline unlocks combat bonuses, weapons, armor, and healing brews.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">⛰</div>
            <div class="wgRowText"><strong>Evolve Through Five Forms</strong>Grow from Awakening to Monkey King as your streak builds.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Slide 2: Daily Habits -->
    <div class="wgSlide" role="tabpanel" aria-label="Page 2 of 5: Daily Habits">
      <div class="wgCard">
        <div class="wgVisual">
          <div class="wgHabitDemo" aria-hidden="true">
            <div class="wgHabitRow done">
              <span class="wgHabitLeft"><span class="wgCheck">✓</span>Drink water</span>
              <span class="wgPill jade">+10 XP · +5c</span>
            </div>
            <div class="wgHabitRow">
              <span class="wgHabitLeft">Read 10 pages</span>
              <span class="wgPill">Counter · 6 / 10</span>
            </div>
            <div class="wgHabitRow">
              <span class="wgHabitLeft">Meditate</span>
              <span class="wgPill">Timer · 05:00</span>
            </div>
          </div>
        </div>
        <p class="wgKicker">Daily Habits</p>
        <h2>Check-Offs, Counters &amp; Timers</h2>
        <p class="wgLead">Tap <strong>+ New Vow</strong> or <strong>Edit</strong> to customize your routine with checkboxes, daily counters, or live timers.</p>
        <div class="wgList">
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">10</div>
            <div class="wgRowText"><strong>XP &amp; Copper Per Habit</strong>Each habit gives +10 XP. Your first 5 checks pay 5 copper each (2 copper after).</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">★</div>
            <div class="wgRowText"><strong>Full-Day Completion Bonus</strong>Clear your entire daily list for an extra +25 XP and +20 copper.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🔥</div>
            <div class="wgRowText"><strong>Perfect-Day Milestones</strong>Hit 3, 7, 14, and 30 perfect days for massive bonus XP and copper drops.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Slide 3: Cultivation Aura -->
    <div class="wgSlide" role="tabpanel" aria-label="Page 3 of 5: The Headband">
      <div class="wgCard">
        <div class="wgVisual">
          <div class="wgAuraWrap" aria-hidden="true">
            <div class="wgAuraGrid">
              <div class="wgAuraBox good">
                <b>✦ Headband loose</b>
                <span>+25% ATK · −15% dmg taken · Faster guard</span>
              </div>
              <div class="wgAuraBox rust">
                <b>⚠ Headband tight</b>
                <span>+30% to +50% dmg taken (2+ days missed)</span>
              </div>
            </div>
            <div class="wgBarBox">
              <div class="wgBarTop"><span>→ Handsome Monkey King</span><span>72 / 100 XP</span></div>
              <div class="wgBarTrack"><div class="wgBarFill"></div></div>
            </div>
          </div>
        </div>
        <p class="wgKicker">Cultivation &amp; Combat Wall</p>
        <h2>Keep Your Headband Loose</h2>
        <p class="wgLead">Late Foothill enemies wear heavy armor that punishes uncultivated runs. One real habit changes the whole fight.</p>
        <div class="wgList">
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">⚡</div>
            <div class="wgRowText"><strong>1 Vow Today = Loose headband</strong>Activate +25% attack and −15% damage taken before entering Story battles.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🛡</div>
            <div class="wgRowText"><strong>Pierce Late-Camp Armor</strong>Reach 100 Habit XP for Handsome Monkey King to break through armored foes.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">☯</div>
            <div class="wgRowText"><strong>Banked Qi Never Wastes</strong>Hit a story bottleneck? Up to 150 surplus XP banks until your breakthrough.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Slide 4: Copper, Satchel, Gear & Health -->
    <div class="wgSlide" role="tabpanel" aria-label="Page 4 of 5: Copper, Satchel and Health">
      <div class="wgCard">
        <div class="wgVisual">
          <div class="wgLootGrid" aria-hidden="true">
            <div class="wgLootTile">
              <i class="wgSprite" style="background-position:66.6667% 100%"></i>
              <span>Copper</span>
            </div>
            <div class="wgLootTile">
              <i class="wgSprite" style="background-position:0% 100%"></i>
              <span>Satchel</span>
            </div>
            <div class="wgLootTile">
              <i class="wgSprite" style="background-position:100% 33.3333%"></i>
              <span>Jujubes</span>
            </div>
            <div class="wgLootTile">
              <i class="wgSprite" style="background-position:33.3333% 0%"></i>
              <span>Lingzhi</span>
            </div>
          </div>
        </div>
        <p class="wgKicker">Supplies, Gear &amp; Recovery</p>
        <h2>Stock Your Satchel &amp; Log Health</h2>
        <p class="wgLead">Your wallet, Satchel, gear summary, and health cards work together to keep Wukong alive across multi-stage camps.</p>
        <div class="wgList">
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🍵</div>
            <div class="wgRowText"><strong>Satchel &amp; Healing Brews</strong>Spend copper with Mei or gather herbs to brew Lin’s Tonic (+35 HP, 2 brews per camp run).</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🥢</div>
            <div class="wgRowText"><strong>Habit-Unlocked Gear</strong>Total habits unlock weapons &amp; armor up to Willow Staff and Bronze Armour on Mountain 1.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🌙</div>
            <div class="wgRowText"><strong>Sleep &amp; Nutrition XP</strong>Log Sleep (+20 XP at goal) and Nutrition macros (+5 XP each) to evolve faster.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Slide 5: Adventure & Backup -->
    <div class="wgSlide" role="tabpanel" aria-label="Page 5 of 5: Ready for Adventure">
      <div class="wgCard">
        <div class="wgVisual wgMapVisual">
          <img class="wgMapImg" src="art/foothills-map.webp" alt="Flower-Fruit Mountain Foothills Map">
          <div class="wgMapShade">
            <span class="wgMapTag">Southwest Foothill Camps</span>
            <div class="wgCampPips" aria-hidden="true">
              <i>1</i><i>2</i><i>3</i><i class="boss">4</i>
            </div>
          </div>
        </div>
        <p class="wgKicker">Begin Your Journey</p>
        <h2>Enter Flower-Fruit Mountain</h2>
        <p class="wgLead">When you’ve warmed up with a habit, tap <strong>⚔ Adventure · Lv 1</strong> or the <strong>⚔ Game</strong> tab to step onto the mountain.</p>
        <div class="wgList">
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">🗺</div>
            <div class="wgRowText"><strong>Raid 4 Camps to Build the Raft</strong>HP carries across stages—gather all four camp drops and defeat the Demon King of Havoc.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">💾</div>
            <div class="wgRowText"><strong>Keep Your Save Safe</strong>Progress lives in this browser. Use <strong>Settings → Export progress</strong> to back up anytime.</div>
          </div>
          <div class="wgRow">
            <div class="wgBadge" aria-hidden="true">?</div>
            <div class="wgRowText"><strong>Revisit Anytime</strong>Open <strong>Settings → View tutorial</strong> whenever you want a refresher.</div>
          </div>
        </div>
      </div>
    </div>
  `;

  let styleEl = null;
  let rootEl = null;
  let trackEl = null;
  let stepEl = null;
  let skipEl = null;
  let actionsEl = null;
  let nextEl = null;
  let dots = [];
  let index = 0;
  let isOpen = false;
  let prevOverflow = '';

  function ensureStyles() {
    if (styleEl && document.head.contains(styleEl)) return;
    styleEl = document.createElement('style');
    styleEl.id = 'wukongGuideCSS';
    styleEl.textContent = CSS;
    document.head.appendChild(styleEl);
  }

  function hasSeen() {
    try { return localStorage.getItem(STORAGE_KEY) === 'done'; }
    catch { return false; }
  }

  function markSeen() {
    try { localStorage.setItem(STORAGE_KEY, 'done'); }
    catch {}
  }

  function hasExistingProgress() {
    try {
      const raw = localStorage.getItem('wukong1');
      if (!raw) return false;
      const save = JSON.parse(raw);
      if (!save || typeof save !== 'object') return false;
      if ((save.wins || 0) > 0) return true;
      if (save.checkpoint && (save.checkpoint.wave > 0 || save.checkpoint.level > 0)) return true;
      if (save.days && typeof save.days === 'object') {
        for (const d of Object.values(save.days)) {
          if (Array.isArray(d?.done) && d.done.length > 0) return true;
          if (Array.isArray(d?.log) && d.log.some(v => Number(v) > 0)) return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  function isTodayRoute() {
    const h = (location.hash || '').toLowerCase();
    return h === '' || h === '#today';
  }

  function shouldAutoOpen() {
    const q = new URLSearchParams(location.search);
    if (q.has('notutorial')) return false;
    if (q.has('tutorial') || q.has('onboarding')) return true;
    if (navigator.webdriver) return false;
    if (!isTodayRoute()) return false;
    if (hasSeen()) return false;
    if (hasExistingProgress()) return false;
    return true;
  }

  function updateUI(animate = true) {
    if (!trackEl) return;
    if (!animate) trackEl.classList.add('dragging');
    trackEl.style.transform = `translate3d(${-index * 100}%,0,0)`;
    if (!animate) {
      void trackEl.offsetWidth;
      trackEl.classList.remove('dragging');
    }
    stepEl.textContent = `0${index + 1} / 0${TOTAL_SLIDES}`;
    const last = index === TOTAL_SLIDES - 1;
    actionsEl.classList.toggle('first', index === 0);
    nextEl.textContent = last ? 'Begin Your Vow' : 'Next →';
    skipEl.style.visibility = last ? 'hidden' : 'visible';
    dots.forEach((d, i) => {
      d.setAttribute('aria-selected', i === index ? 'true' : 'false');
    });
  }

  function goTo(n) {
    index = Math.max(0, Math.min(TOTAL_SLIDES - 1, Number(n) || 0));
    updateUI(true);
  }

  function close() {
    if (!isOpen || !rootEl) return;
    isOpen = false;
    markSeen();
    rootEl.classList.remove('open');
    rootEl.classList.add('closing');
    document.body.style.overflow = prevOverflow;
    window.removeEventListener('keydown', onKey);
    const el = rootEl;
    setTimeout(() => {
      if (el && el.parentNode && !isOpen) {
        el.remove();
        rootEl = null;
        trackEl = null;
      }
    }, 340);
  }

  function onKey(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') {
      if (index < TOTAL_SLIDES - 1) goTo(index + 1);
      else close();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      goTo(index - 1);
    }
  }

  function attachSwipe(viewport) {
    let startX = 0, startY = 0, dx = 0, startTime = 0;
    let tracking = false, locked = null; // 'h' or 'v'

    const onStart = (x, y) => {
      startX = x;
      startY = y;
      dx = 0;
      startTime = Date.now();
      tracking = true;
      locked = null;
    };

    const onMove = (x, y, prevent) => {
      if (!tracking) return;
      const mx = x - startX;
      const my = y - startY;
      if (locked === null) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        locked = Math.abs(mx) > Math.abs(my) * 1.1 ? 'h' : 'v';
      }
      if (locked !== 'h') return;
      if (prevent) prevent();
      trackEl.classList.add('dragging');
      const atEdge = (index === 0 && mx > 0) || (index === TOTAL_SLIDES - 1 && mx < 0);
      dx = atEdge ? mx * 0.28 : mx;
      const width = viewport.clientWidth || 360;
      const pct = (-index * 100) + (dx / width) * 100;
      trackEl.style.transform = `translate3d(${pct}%,0,0)`;
    };

    const onEnd = () => {
      if (!tracking) return;
      tracking = false;
      trackEl.classList.remove('dragging');
      if (locked === 'h') {
        const elapsed = Math.max(1, Date.now() - startTime);
        const velocity = Math.abs(dx) / elapsed;
        const threshold = Math.min(64, (viewport.clientWidth || 360) * 0.16);
        if ((dx < -threshold || (dx < -22 && velocity > 0.32)) && index < TOTAL_SLIDES - 1) {
          index++;
        } else if ((dx > threshold || (dx > 22 && velocity > 0.32)) && index > 0) {
          index--;
        }
      }
      updateUI(true);
      locked = null;
      dx = 0;
    };

    viewport.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    viewport.addEventListener('touchmove', e => {
      if (e.touches.length !== 1) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY, () => e.preventDefault());
    }, { passive: false });
    viewport.addEventListener('touchend', onEnd, { passive: true });
    viewport.addEventListener('touchcancel', onEnd, { passive: true });

    // Mouse drag support for desktop preview
    viewport.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      onStart(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', e => {
      if (!tracking) return;
      onMove(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', onEnd);
  }

  function open(startIndex = 0) {
    ensureStyles();
    if (rootEl) rootEl.remove();
    index = Math.max(0, Math.min(TOTAL_SLIDES - 1, Number(startIndex) || 0));

    rootEl = document.createElement('div');
    rootEl.id = 'wukongGuide';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', "Wukong's Vow New User Guide");
    rootEl.innerHTML = `
      <div class="wgTop">
        <span class="wgStep" id="wgStep">01 / 05</span>
        <button type="button" class="wgSkip" id="wgSkip">Skip</button>
      </div>
      <div class="wgViewport" id="wgViewport">
        <div class="wgTrack" id="wgTrack">${SLIDES_HTML}</div>
      </div>
      <div class="wgBottom">
        <div class="wgDots" role="tablist" aria-label="Guide pages">
          ${Array.from({ length: TOTAL_SLIDES }, (_, i) =>
            `<button type="button" class="wgDot" role="tab" aria-label="Go to page ${i + 1}" aria-selected="${i === 0}" data-slide="${i}"></button>`
          ).join('')}
        </div>
        <div class="wgActions first" id="wgActions">
          <button type="button" class="wgPrev" id="wgPrev">← Back</button>
          <button type="button" class="wgNext" id="wgNext">Next →</button>
        </div>
      </div>
    `;

    document.body.appendChild(rootEl);
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    trackEl = rootEl.querySelector('#wgTrack');
    stepEl = rootEl.querySelector('#wgStep');
    skipEl = rootEl.querySelector('#wgSkip');
    actionsEl = rootEl.querySelector('#wgActions');
    nextEl = rootEl.querySelector('#wgNext');
    dots = [...rootEl.querySelectorAll('.wgDot')];

    skipEl.addEventListener('click', close);
    rootEl.querySelector('#wgPrev').addEventListener('click', () => goTo(index - 1));
    nextEl.addEventListener('click', () => {
      if (index < TOTAL_SLIDES - 1) goTo(index + 1);
      else close();
    });
    dots.forEach(d => d.addEventListener('click', () => goTo(Number(d.dataset.slide))));
    attachSwipe(rootEl.querySelector('#wgViewport'));

    updateUI(false);
    isOpen = true;
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(() => rootEl && rootEl.classList.add('open'));
  }

  function injectTriggers() {
    // Replay lives only inside the Settings dialog (zero edits to app.js)
    const body = document.getElementById('body');
    if (body && !body.dataset.wgObserved) {
      body.dataset.wgObserved = '1';
      const mo = new MutationObserver(() => {
        const h2 = body.querySelector('h2');
        if (!h2 || h2.textContent.trim() !== 'Settings') return;
        if (body.querySelector('#wgSettingsBtn')) return;
        const wrap = document.createElement('div');
        wrap.style.marginTop = '12px';
        wrap.style.paddingTop = '12px';
        wrap.style.borderTop = 'var(--line)';
        const b = document.createElement('button');
        b.id = 'wgSettingsBtn';
        b.type = 'button';
        b.textContent = 'View tutorial';
        b.style.width = '100%';
        b.addEventListener('click', () => {
          const dlg = body.closest('dialog');
          if (dlg && dlg.open) dlg.close();
          open(0);
        });
        wrap.appendChild(b);
        body.appendChild(wrap);
      });
      mo.observe(body, { childList: true });
    }
  }

  function launchWhenReady() {
    injectTriggers();
    if (!shouldAutoOpen()) return;
    // Plays only once: mark as seen the moment it auto-plays, so a reload,
    // closed tab or app switch mid-tutorial never shows it again.
    markSeen();

    const startPage = Math.max(0, Math.min(TOTAL_SLIDES - 1, (Number(new URLSearchParams(location.search).get('page')) || 1) - 1));
    const splash = document.getElementById('wukongSplash');
    if (!splash) {
      open(startPage);
      return;
    }
    // Wait cleanly for splash-screen.js to dissolve & remove #wukongSplash
    const obs = new MutationObserver(() => {
      if (!document.getElementById('wukongSplash')) {
        obs.disconnect();
        setTimeout(() => open(startPage), 60);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  window.WukongOnboarding = {
    open,
    close,
    goTo,
    reset() {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', launchWhenReady, { once: true });
  } else {
    launchWhenReady();
  }
})();
