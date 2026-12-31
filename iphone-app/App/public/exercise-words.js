// Is this vow about moving? (Hayden, 2026-12-31: every exercise word there is.) Whole words only, any ending, capital or hyphen.
// Used by easy-start.js (opens My gym) and my-gym.js (Finish). Test: node tools/exercise-words-test.js
;(root=>{
 // WORDS. SURE counts by itself. PARTNER has a second meaning and needs a number, a word from BESIDE or another word from here next to it.
 const SURE=`exercise|excercise|exersise|exercize|excersise|excersize|workout|work out|working out|worked out|gym|fitness|training|sport|sweat|cardio|get moving|move my body|moving my body|warm up|cool down|pe|personal trainer|pt session|health club
weight|weightlifting|lift|strength|resistance|bodybuilding|powerlifting|olympic lifting|strongman|dumbbell|dumbell|barbell|kettlebell|bench press|squat|deadlift|overhead press|leg press|lunge|lat pulldown|hip thrust|dips|leg day|arm day|chest day|back day|push day|pull day|upper body|lower body|glutes|hypertrophy
push up|press up|pull up|chin up|sit up|crunch|plank|burpee|jumping jack|star jump|mountain climber|wall sit|handstand|muscle up|calisthenics|callisthenics|bodyweight|abs|six pack
hiit|tabata|crossfit|hyrox|f45|circuit|boot camp|spinning|aerobics|step class|zumba|jazzercise|pilates|pilaties|reformer|barre|yoga|vinyasa|sun salutation|stretch|streching|mobility|flexibility|foam roll|tai chi|qigong|qi gong
run|ran|runing|jog|joging|sprint|walk|step count|5k|10k|half marathon|marathon|parkrun|couch to 5k|treadmill|hike|trek|ramble|bushwalk|rucking|stairs|stair climber|orienteering|track and field|athletics|parkour|triathlon
cycle|bike|bicycle|bmx|peloton|elliptical|cross trainer|rowing|erg|skateboard|roller skate|rollerblade|scooter|skipping|jump rope|trampoline|hula hoop
swim|swam|swiming|aqua|surf|bodyboard|paddle|paddleboard|kayak|canoe|rafting|sailing|windsurf|kitesurf|water ski|wakeboard|snorkel|scuba|freediving|water polo
boxing|kickboxing|muay thai|mma|martial art|kung fu|wushu|wing chun|karate|taekwondo|judo|jiu jitsu|ju jitsu|bjj|aikido|hapkido|kendo|wrestling|sparring|shadow box|punch bag|punching bag|fencing|self defence|self defense
football|soccer|futsal|footy|rugby|basketball|netball|volleyball|baseball|softball|cricket|hockey|lacrosse|handball|dodgeball|kickball|tennis|ping pong|badminton|squash|racquetball|pickleball|padel|golf|bowling|frisbee|polo
dance|ballet|hip hop|salsa|ballroom|breakdance|cheerleading|gymnastics|acrobatics|tumbling
climb|bouldering|abseil|mountaineering|horse riding|horseback riding|archery|ski|snowboard|snowshoe|ice skate|sledding|curling|dog walk`
 const PARTNER='set|rep|press|row|curl|core|spin|active|activity|activities|train|step|sail|lap'
 const BESIDE='chest|back|leg|arm|shoulder|bicep|tricep|bench|barbell|class|session|bike|body|hard|pool|daily|get my|stay|min|minute|hour|hr'
 // Never, whatever else is in the name.
 const NEVER=/\b(read|reading|watch|watching|book|booking|plan|planning|buy|buying|pack|packing|study|studying|listen|listening|no gym|box breathing|brain training|potty training)\b|\brun(ning|s)? (an? |the |some |my )?(errands?|bath|dishwasher|meeting|washing)|\b(catch|take|get|miss)(ing)? (the |my |a )?train\b|\btrain (home|ticket|station)|\bsurf(ing)? (the )?(web|net|internet)/
 // GYM: what "Finish" at the gym ticks first.
 const GYM=/\b(gym|work ?outs?|working out|weights?|weightlifting|lift(ing)?|strength|fitness|training|ex[ce]*r[cs]i[sz]e?(s|ing)?|exercises?|exercising)\b/
 const plain=s=>String(s||'').toLowerCase().replace(/(\d)[,.](?=\d{3}\b)/g,'$1').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\bsix ?packs?\b/,'abs')
 function ends(w){   // run: runs, running
  if(w.length<3)return w+'|'+w+'s'
  const l=[w,w+'s',w+'es',w+'ing',w+'ed']
  if(/e$/.test(w))l.push(w.slice(0,-1)+'ing',w+'d')
  if(/[^aeiou][aeiou][bdgklmnprt]$/.test(w))l.push(w+w.at(-1)+'ing',w+w.at(-1)+'ed')
  if(/[^aeiou]y$/.test(w))l.push(w.slice(0,-1)+'ies')
  return l.join('|')
 }
 const all=list=>list.split(/[|\n]/).map(w=>{const p=w.split(' '),z=p.pop();return p.map(q=>q+' ?').join('')+'(?:'+ends(z)+')'}).join('|')
 const sure=RegExp('\\b(?:'+all(SURE)+')\\b'),half=RegExp('\\b(?:'+all(PARTNER)+')\\b','g'),beside=RegExp('\\b(?:'+all(BESIDE)+')\\b|\\d')
 function test(name){
  const t=plain(name);if(!t||NEVER.test(t))return false
  if(sure.test(t))return true
  const n=t.match(half);return !!n&&(n.length>1||beside.test(t.replace(half,'')))
 }
 const api={test,gym:name=>{const t=plain(name);return !NEVER.test(t)&&GYM.test(t)}}
 if(typeof module==='object')module.exports=api;else root.ExerciseWords=api
})(globalThis)
