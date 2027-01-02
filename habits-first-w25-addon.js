/**
 * WukongHabitsFirstW25 — Standalone "Habits First" Add-on Patch for Wukong-25
 *
 * Updates the earlier `habits-first-addon.js` / `habits-first-ui-addon.js` contract
 * to target `wukong-25` explicitly while keeping `localStorage.wukong1` v2 and
 * checkpoint world 4 intact.
 *
 * Usage:
 *   Load before app.js. Includes a local record normalizer and UI for W25.
 *   Does NOT mutate `Wukong/app.js` on its own; hand to ChatGPT for review & wiring.
 */
const WukongHabitsFirstW25 = (() => {
  const BUILD_TARGET = 'wukong-25';
  const STORAGE_KEY = 'wukong25_habits_first_v1';
  const LEGACY_STORAGE_KEY = 'wukong1_habits_first_v1';

  function getCore() {
    if (typeof WukongHabitsFirst === 'undefined') {
      return {migrateFromTasks:normalize};
    }
    return WukongHabitsFirst;
  }

  function loadRecords(fallbackTasks = []) {
    const core = getCore();
    let saved = [];
    for (const key of [STORAGE_KEY, LEGACY_STORAGE_KEY]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.records)) {
          saved = parsed.records;
          break;
        }
      } catch (_) {}
    }
    return core.migrateFromTasks(fallbackTasks, saved);
  }

  function saveRecords(records) {
    const payload = JSON.stringify({
      build: BUILD_TARGET,
      version: 1,
      records: Array.isArray(records) ? records : []
    });
    try {
      localStorage.setItem(STORAGE_KEY, payload);return true;
    } catch (_) {}
  }

  /**
   * Builds a non-destructive backup envelope merge helper for Wukong-25 exports.
   */
  function attachToBackup(backupObj = {}, records = []) {
    return {
      ...backupObj,
      habitsFirst: {
        build: BUILD_TARGET,
        version: 1,
        records: Array.isArray(records) ? records : []
      }
    };
  }

  function restoreFromBackup(backupObj = {}, fallbackTasks = []) {
    const core = getCore();
    const incoming = backupObj?.habitsFirst?.records;
    if (!Array.isArray(incoming)) return loadRecords(fallbackTasks);
    const merged = core.migrateFromTasks(fallbackTasks, incoming);
    saveRecords(merged);
    return merged;
  }

  // W25 has no separate Habits First runtime. Keep the fallback local to this file.
  const active = list => list.filter(r => !r.archived);
  const titles = list => active(list).map(r => r.title);
  const uid = () => 'h_' + (globalThis.crypto?.randomUUID?.() || Date.now()+'_'+Math.random().toString(36).slice(2));
  function normalize(tasks, saved) {
    const names = new Set(), ids = new Set(), out = [];
    for (const raw of saved) {
      const title = typeof raw?.title === 'string' ? raw.title.trim() : '';
      if (!title || names.has(title)) continue;
      let id = String(raw.id ?? '');
      if (!id || ids.has(id) || id in Object.prototype) id = uid();
      const kind = raw.type || raw.kind;
      const type = kind === 'timer' || kind === 'counter' ? kind : 'check';
      const goal = Number(raw.target ?? raw.goal ?? raw.targetSeconds);
      const target = type === 'check' ? 1 : Number.isSafeInteger(goal) && goal > 0 ? goal : 1;
      out.push({...raw,id,title,type,target,archived:!!raw.archived});
      ids.add(id); names.add(title);
    }
    for (const title of tasks) if (!names.has(title)) {
      out.push({id:uid(),title,type:'check',target:1,archived:false});
      names.add(title);
    }
    if (!active(out).length && out.length) out[0].archived = false;
    return out;
  }
  function createW25Adapter(ctx) {
    let records = loadRecords(ctx.getTasks()), expanded = false, editing = false, timer;
    const day = () => ctx.getDay();
    const safe = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const running = p => Number.isFinite(p?.started) && p.started > 0;
    function progress(r) {
      const data = day().habitProgress;
      const p = data?.[r.id] ?? (Object.hasOwn(data || {},r.title) ? data[r.title] : null);
      const value = Number(p?.value ?? p?.count ?? p?.seconds ?? p);
      return {value:Math.min(r.target,Math.max(0,Math.floor(value)||0)),started:running(p)?p.started:0};
    }
    function syncDay() {
      const d = day();
      if (!d.habitProgress || typeof d.habitProgress !== 'object' || Array.isArray(d.habitProgress)) d.habitProgress = {};
      d.paid = Math.max(Number.isSafeInteger(d.paid)?d.paid:0,d.done.length);
      const known = new Set(records.map(r=>r.title));   // a vow kept today and then removed keeps its XP
      d.done = [...new Set(d.done.filter(t=>known.has(t)))];
      for (const r of records) {
        const p = progress(r);
        if (d.done.includes(r.title)) {p.value=r.target;p.started=0}
        else if (!r.archived && p.value===r.target) p.value=0;
        d.habitProgress[r.id]=p;
      }
    }
    function save() {
      if (!saveRecords(records)) {ctx.warn();return}
      try {localStorage.removeItem(LEGACY_STORAGE_KEY)} catch {}
    }
    function setRecords(next) {
      const list = normalize([],next);
      if (!active(list).length) return;
      records=list;
      ctx.setTasks(titles(records));
      syncDay();
      save();
    }
    // Its old name stays with the vow, so its days (peach tree, pillar) come along.
    function oldNames(r) {
      if (typeof vowKeptOn !== 'function' || !Object.keys(db.days).some(k=>k<key()&&vowKeptOn(r,k))) return r.was;
      const was = Array.isArray(r.was) ? r.was : [];
      return was.at(-1)?.to===key(1) ? was : was.concat({name:r.title,to:key(1)});
    }
    function editTasks(tasks) {
      const exact = new Set(tasks);
      const old = active(records);
      const list = tasks.map((title,i)=>{
        const prior = records.find(r=>r.title===title) || (!exact.has(old[i]?.title) && old[i]);
        if (prior && prior.title!==title) delete day().habitProgress[prior.id];
        const was = prior && prior.title!==title ? oldNames(prior) : prior?.was;
        return {...prior,title,archived:false,...(was?{was}:{})};
      });
      const used = new Set(list.map(r=>r.id));
      const todayKey = typeof key==='function'?key():'';
      const d = day();
      if (typeof dueVows==='function') d.duePeak = Math.max(d.duePeak||0, dueVows().length);
      for (const r of records) if (!used.has(r.id)) {
        d.habitProgress[r.id].started=0;
        const hasPast = todayKey && typeof vowKeptOn==='function' && typeof db!=='undefined' && Object.keys(db.days).some(k=>k<todayKey&&vowKeptOn(r,k));
        if (!hasPast && d.done.includes(r.title)) {
          d.done = d.done.filter(t=>t!==r.title);
          if (Array.isArray(d.focusChecks)) d.focusChecks = d.focusChecks.filter(x=>!Array.isArray(x)||x[0]!==r.title);
        }
        list.push({...r,archived:true,archivedAt:todayKey||r.archivedAt});
      }
      setRecords(list);
    }
    function change(r,value,started=0) {
      if (!ctx.current()) return ctx.draw();
      const d=day();
      value=Math.max(0,Math.min(r.target,value));
      d.habitProgress[r.id]={value,started:value===r.target?0:started};
      // The game owns the done transition AND the high-water mark. Never
      // pre-fill done or pay based on a second per-record reward ledger.
      if ((value===r.target)!==d.done.includes(r.title)) ctx.check(ctx.getTasks().indexOf(r.title));
      else ctx.draw();
    }
    const clock = n => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    const elapsed = p => p.value+(running(p)?Math.max(0,Math.floor((Date.now()-p.started)/1000)):0);
    // + New Vow / Edit vow slide-up sheet (2026-12-19). Keeps check, counter and timer
    // tracking, and adds a stat pillar and a schedule. Uses vowSheet() and PILLARS from app.js.
    function editor(r) {
      const current = r || {title:'',type:'check',target:1};
      const DAYS=['S','M','T','W','T','F','S'],ORDER=[1,2,3,4,5,6,0];
      let pillar=current.pillar||'', sc=current.sched||{type:'daily'};
      let days=sc.type==='days'&&Array.isArray(sc.days)?sc.days.slice():[0,1,2,3,4,5,6];
      let mode=sc.type==='week'?'week':days.length===7?'daily':String(days)==='1,2,3,4,5'?'weekdays':'custom';
      let times=sc.type==='week'?Math.min(6,Math.max(1,sc.times||3)):3, type=current.type;
      const P=(typeof PILLARS!=='undefined'?PILLARS:{});
      const html='<h3>'+(r?'Edit vow':'New vow')+'</h3><form id="hfEditor">'+
        '<label class=vowLbl for=vowName>Name</label><input id=vowName class=vowInput name="title" required maxlength="60" placeholder="e.g. 30m Strength Training" value="'+safe(current.title)+'">'+
        '<div class=vowLbl>Pillar</div><div class=vowPillars>'+Object.keys(P).map(k=>'<button type=button data-p="'+k+'"><i>'+P[k].icon+'</i><b>'+P[k].name+'</b><small>'+P[k].gain+'</small></button>').join('')+'</div>'+
        '<div class=vowLbl>Schedule</div><div class=vowSeg data-seg=sched><button type=button data-s=daily>Daily</button><button type=button data-s=weekdays>Weekdays</button><button type=button data-s=week>3× / week</button></div>'+
        '<div class=vowDays>'+ORDER.map(i=>'<button type=button data-d="'+i+'" aria-label="'+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]+'">'+DAYS[i]+'</button>').join('')+'</div>'+
        '<div class=vowTimes><span>Times per week</span><button type=button data-t=-1>−</button><b></b><button type=button data-t=1>+</button></div>'+
        '<details class=vowMore'+(type!=='check'?' open':'')+'><summary>Tracking · check off, counter or timer</summary><div class=vowSeg data-seg=type><button type=button data-k=check>Check off</button><button type=button data-k=counter>Counter</button><button type=button data-k=timer>Timer</button></div>'+
        '<label class=vowTarget><span></span><input class=vowInput type="number" min="1" step="1" name="target" value="'+current.target+'"></label></details>'+
        '<div class=vowGain></div><p class=vowErr role=alert></p>'+
        '<button class="gold vowSeal">'+(r?'Save this vow':'Seal this vow')+'</button>'+
        '<p class=vowNote>'+(r?'Changing tracking or the goal resets today’s progress.':'Vow will be added to your Today list')+'</p>'+
        (r?'<button type=button id="hfArchive" class=vowLink>Remove this vow</button>':'')+
        '<button type=button id="hfCancel" class=vowLink>Cancel</button></form>';
      const open=globalThis.vowSheet||((h,w)=>{ctx.popup(h);w(document.getElementById('body'))});
      const shut=()=>globalThis.closeVowSheet?closeVowSheet():document.querySelector('dialog')?.close();
      open(html,box=>{
        const f=box.querySelector('#hfEditor'), {target}=f.elements, err=box.querySelector('.vowErr');
        function paint(){
          box.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===pillar));
          box.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===mode));
          box.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===type));
          box.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',days.includes(+b.dataset.d)));
          box.querySelector('.vowDays').hidden=mode==='week';
          box.querySelector('.vowTimes').hidden=mode!=='week';
          box.querySelector('.vowTimes b').textContent=times+'×';
          box.querySelector('[data-s=week]').textContent=(mode==='week'?times:3)+'× / week';
          target.disabled=type==='check';
          target.parentElement.style.display=target.disabled?'none':'flex';
          target.previousElementSibling.textContent=type==='timer'?'Duration in seconds':'Daily target';
          const p=P[pillar];
          box.querySelector('.vowGain').innerHTML='Each check: <b>+10 XP</b>'+(p?' and <b>+1 '+p.name+'</b>. Every '+(typeof PILLAR_STEP!=='undefined'?PILLAR_STEP:10)+' '+p.name+' checks = <b>'+p.name+' level up</b> ('+p.gain+').':'. Pick a pillar to grow Wukong’s build.');
        }
        box.onclick=e=>{
          const b=e.target.closest('button');if(!b)return;
          if(b.dataset.p)pillar=pillar===b.dataset.p?'':b.dataset.p;
          else if(b.dataset.s){mode=b.dataset.s;if(mode==='daily')days=[0,1,2,3,4,5,6];if(mode==='weekdays')days=[1,2,3,4,5]}
          else if(b.dataset.d){const d=+b.dataset.d;days=days.includes(d)?days.filter(x=>x!==d):days.concat(d).sort();if(!days.length)days=[d];mode=days.length===7?'daily':String(days)==='1,2,3,4,5'?'weekdays':'custom'}
          else if(b.dataset.t)times=Math.min(6,Math.max(1,times+(+b.dataset.t)));
          else if(b.dataset.k){type=b.dataset.k;target.value=type==='timer'?300:type==='counter'?Math.max(1,+target.value||1):1}
          else return;
          paint();
        };
        paint();
        box.querySelector('#hfCancel').onclick=shut;
        if(r)box.querySelector('#hfArchive').onclick=()=>askRemove(r);
        f.onsubmit=e=>{
          e.preventDefault();
          if(!ctx.current()){shut();ctx.draw();return}
          const title=f.elements.namedItem('title').value.trim(),goal=target.disabled?1:Number(target.value);
          const back=!r&&records.find(o=>o.archived&&o.title===title);   // a removed vow comes back with its history
          if(!title||records.some(o=>o!==r&&o!==back&&o.title===title)){err.textContent='Use a name that isn’t already on your list.';return}
          if(!Number.isSafeInteger(goal)||goal<1){err.textContent='Use a whole-number goal of 1 or more.';return}
          const sched=mode==='week'?{type:'week',times}:days.length===7?{type:'daily'}:{type:'days',days:days.slice()};
          const todayKey=typeof key==='function'?key():'';
          const next={...current,title,type,target:goal,pillar:pillar||undefined,sched};
          if(!next.pillar){delete next.pillar;delete next.pillarFrom}
          else if(r&&r.pillar&&r.pillar!==next.pillar&&todayKey)next.pillarFrom=todayKey;
          if(!r&&!back&&todayKey)next.created=todayKey;
          if(r&&r.title!==title){
            const was=oldNames(r);if(was)next.was=was;
            if(Array.isArray(day().focusChecks))day().focusChecks=day().focusChecks.map(x=>Array.isArray(x)&&x[0]===r.title?[title,x[1]]:x);
          }
          if(r){
            const changed=r.type!==next.type||r.target!==goal;
            if(changed)delete day().habitProgress[r.id];
            day().done=day().done.flatMap(t=>t!==r.title?[t]:changed?[]:[title]);
          }
          if(back){next.id=back.id;next.archived=false;delete next.archivedAt}
          shut();setRecords(r?records.map(o=>o===r?next:o):back?records.filter(o=>o!==back).concat(next):records.concat(next));ctx.draw();
        };
        if(!r)setTimeout(()=>{try{f.elements.namedItem('title').focus({preventScroll:true})}catch{}},280);
      });
    }
    // Removing a vow only takes it off the list: its XP and history stay, and it waits under Removed.
    function askRemove(r) {
      const last=active(records).length===1, name='“'+safe(r.title)+'”';
      vowSheet(last?
        '<h3>Your last vow</h3><p class=graceText>Keep at least one vow. Add a new one first, then you can remove '+name+'.</p><button type=button class=gold data-r=new>New vow</button><button type=button class=vowLink data-r=no>Not now</button>':
        '<h3>Remove this vow?</h3><p class=graceText>'+name+' leaves your list. The XP and history you earned with it stay, and you can bring it back later.</p><button type=button class=gold data-r=yes>Remove vow</button><button type=button class=vowLink data-r=no>Keep it</button>',
        box=>{box.onclick=e=>{
          const a=e.target.closest('[data-r]')?.dataset.r;
          if(!a)return;
          closeVowSheet();
          if(a==='new'){editing=false;ctx.draw();return editor()}
          if(a==='no')return;
          if(ctx.current()&&records.includes(r)){
            const d=day(), todayKey=typeof key==='function'?key():'';
            if(typeof dueVows==='function')d.duePeak=Math.max(d.duePeak||0,dueVows().length);
            d.habitProgress[r.id]={value:Math.min(r.target,elapsed(progress(r))),started:0};
            const hasPast=todayKey&&typeof vowKeptOn==='function'&&typeof db!=='undefined'&&Object.keys(db.days).some(k=>k<todayKey&&vowKeptOn(r,k));
            if(!hasPast&&d.done.includes(r.title)){
              d.done=d.done.filter(t=>t!==r.title);
              if(Array.isArray(d.focusChecks))d.focusChecks=d.focusChecks.filter(x=>!Array.isArray(x)||x[0]!==r.title);
            }
            setRecords(records.map(o=>o===r?{...o,archived:true,archivedAt:todayKey||o.archivedAt}:o));
          }
          ctx.draw();
        }});
    }
    function renderInto(box) {
      clearInterval(timer);
      const d=day(), live=active(records), archived=records.filter(r=>r.archived);
      const btn=(action,label)=>'<button type="button" data-hf="'+action+'"'+(label==='Done'?' class=done':'')+'>'+label+'</button>';
      // Schedules and pillars (app.js). Fall back to plain daily habits if missing.
      const due=r=>typeof vowDue==='function'?vowDue(r):true;
      const P=(typeof PILLARS!=='undefined'?PILLARS:{}), DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      const schedText=r=>{const sc=r.sched;if(!sc||sc.type==='daily')return 'Daily';
        if(sc.type==='week'){const left=typeof weekLeft==='function'?weekLeft(r):0;return sc.times+'× / week · '+(left?left+' left this week':'week done ✓')}
        const ds=(sc.days||[]).slice().sort((a,b)=>((a+6)%7)-((b+6)%7));return String(ds)==='1,2,3,4,5'?'Weekdays':ds.map(i=>DN[i]).join(' ')};
      const pic=r=>P[r.pillar]?'<img class=vowPic src="art/pillar-'+r.pillar+'.webp" alt="'+P[r.pillar].name+'">':'';
      // "Daily" goes without saying; other schedules and rest days are written under the name.
      const meta=(r,extra='')=>{const on=due(r)||r.sched?.type==='week'&&typeof weekLeft==='function'&&weekLeft(r)>0;
        const text=[schedText(r)==='Daily'?'':schedText(r),on||d.done.includes(r.title)?'':'rest day'].filter(Boolean).join(' · ');
        return extra+(text?'<small>'+text+'</small>':'')};
      const tree=r=>globalThis.VowTrees?VowTrees.mark(r):'';
      const counted=live.filter(r=>due(r)||d.done.includes(r.title)||(r.sched?.type==='week'&&typeof weekLeft==='function'&&weekLeft(r)>0));
      const G=typeof db!=='undefined'?db.grace:null, scrolls=G?.scrolls??0, rested=!!d.grace;
      box.innerHTML='<div class=vowTop><h3>'+new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</h3><b>'+counted.filter(r=>d.done.includes(r.title)).length+' of '+counted.length+' vows</b>'+(G?'<button type="button" data-hf="grace" class="graceChip'+(rested?' rested':'')+'" aria-label="Grace Scrolls: '+scrolls+'">'+vowIcon('scroll')+' '+(rested?'Rested':scrolls)+'</button>':'')+'</div><div class=vowMat>'+
        live.map(r=>{
          const p=progress(r),done=d.done.includes(r.title);
          const name=safe(r.title), off=!due(r)&&!done&&!(r.sched?.type==='week'&&typeof weekLeft==='function'&&weekLeft(r)>0);
          const label='<span class=vowName>'+name;
          const control=r.type==='check'?'<label'+(done?' class=kept':'')+'><input type="checkbox" '+(done?'checked':'')+'>'+pic(r)+label+meta(r)+'</span>'+tree(r)+'<span class=vowXP>10 XP</span></label>':
            '<div class="vowSet'+(done?' kept':'')+'">'+pic(r)+label+meta(r,'<small data-time>'+(r.type==='timer'?clock(p.value)+' / '+clock(r.target):p.value+' / '+r.target)+'</small>')+'<span class=vowTools>'+
            (r.type==='timer'?btn('timer',done?'Reset':running(p)?'Pause':'Start')+(!done?btn('reset','Reset'):''):btn('minus','−')+btn('plus','+'))+'</span></span>'+tree(r)+'<span class=vowXP>10 XP</span></div>';
          return '<div class="row'+(off?' vowOff':'')+'" data-record="'+safe(r.id)+'">'+control+'<button type="button" class=vowEdit data-hf="edit" aria-label="Edit '+name+'">Edit</button><button type="button" class=vowEdit data-hf="drop" aria-label="Remove '+name+'">Remove</button></div>';
        }).join('')+'</div><div class=vowLinks>'+btn('new','New vow')+btn('editing',editing?'Done':'Edit')+(typeof pillarHelp==='function'?btn('pillars','Pillars'):'')+(archived.length?btn('list','Removed · '+archived.length):'')+'</div>'+
        (expanded?archived.map(r=>'<div class=track data-record="'+safe(r.id)+'">'+safe(r.title)+btn('restore','Bring back')+'</div>').join(''):'');
      box.classList.toggle('editing',editing);
      const record=el=>records.find(r=>r.id===el.closest('[data-record]')?.dataset.record);
      box.onchange=e=>{const r=record(e.target);if(r)change(r,e.target.checked?1:0)};
      box.onclick=e=>{
        const action=e.target.closest('[data-hf]')?.dataset.hf;
        if(!action)return;
        if(!ctx.current())return ctx.draw();
        const r=record(e.target);
        if(action==='edit'){editing=false;renderInto(box);return editor(r)}   // back to ticking once a vow is picked
        if(action==='tree'){e.preventDefault();return VowTrees.open(r)}
        if(action==='drop')return askRemove(r);
        if(action==='new')return editor(r);
        if(action==='editing'){editing=!editing;return renderInto(box)}
        if(action==='grace')return graceSheet();
        if(action==='pillars')return pillarHelp();
        if(action==='list'){expanded=!expanded;return renderInto(box)}
        const p=progress(r);
        if(action==='restore'){
          if(p.value===r.target&&!d.done.includes(r.title))d.done.push(r.title);
          setRecords(records.map(o=>o===r?{...o,archived:false}:o));return ctx.draw();
        }
        if(action==='timer')return p.value===r.target?change(r,0):change(r,elapsed(p),running(p)?0:Date.now());
        change(r,action==='reset'?0:p.value+(action==='plus'?1:-1));
      };
      const timers=[...box.querySelectorAll('[data-time]')].filter(el=>running(progress(record(el))));
      if(timers.length)timer=setInterval(()=>{
        if(!ctx.current())return ctx.draw();
        for(const el of timers){
          const r=record(el),n=elapsed(progress(r));
          if(n>=r.target)return change(r,r.target);
          el.textContent=clock(n)+' / '+clock(r.target);
        }
      },500);
    }
    ctx.setTasks(titles(records));
    save();
    return {build:BUILD_TARGET,getRecords:()=>records,setRecords,editor,editTasks,syncDay,renderInto,
      attachToBackup:b=>attachToBackup(b,records),
      restoreFromBackup:b=>{
        const data=Array.isArray(b.habitsFirst?.records)?b:{habitsFirst:{records:[]}};
        records=restoreFromBackup(data,ctx.getTasks());
        ctx.setTasks(titles(records));save();
      }};
  }

  return {
    BUILD_TARGET,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    loadRecords,
    saveRecords,
    attachToBackup,
    restoreFromBackup,
    createW25Adapter
  };
})();

if (typeof window !== 'undefined') {
  window.WukongHabitsFirstW25 = WukongHabitsFirstW25;
}
