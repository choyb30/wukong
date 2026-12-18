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
    let records = loadRecords(ctx.getTasks()), expanded = false, timer;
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
      const live = titles(records);
      d.done = [...new Set(d.done.filter(t=>live.includes(t)))];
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
    function editTasks(tasks) {
      const exact = new Set(tasks);
      const old = active(records);
      const list = tasks.map((title,i)=>{
        const prior = records.find(r=>r.title===title) || (!exact.has(old[i]?.title) && old[i]);
        if (prior && prior.title!==title) delete day().habitProgress[prior.id];
        return {...prior,title,archived:false};
      });
      const used = new Set(list.map(r=>r.id));
      for (const r of records) if (!used.has(r.id)) {
        day().habitProgress[r.id].started=0;
        list.push({...r,archived:true});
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
    function editor(r) {
      const current = r || {title:'',type:'check',target:1};
      ctx.popup('<h2>'+(r?'Edit habit':'New habit')+'</h2><form id="hfEditor"><label>Name <input style="width:65%" name="title" required value="'+safe(current.title)+'"></label><label>Tracking <select name="type"><option value="check">Check off</option><option value="counter">Counter</option><option value="timer">Timer</option></select></label><label><span></span><input type="number" min="1" step="1" name="target" value="'+current.target+'"></label><p>Earn 10 XP on completion. Changing the goal resets today’s progress.</p><button>Save habit</button></form><button id="hfCancel">Cancel</button> '+(r?'<button id="hfArchive" '+(active(records).length===1?'disabled':'')+'>Archive</button>':''));
      const f=document.getElementById('hfEditor'), {type,target}=f.elements;
      const close=()=>f.closest('dialog').close();
      type.value=current.type;
      function fields(){
        target.disabled=type.value==='check';
        target.parentElement.style.display=target.disabled?'none':'flex';
        target.previousElementSibling.textContent=type.value==='timer'?'Duration in seconds':'Daily target';
      }
      fields();
      type.onchange=()=>{target.value=type.value==='timer'?300:1;fields()};
      document.getElementById('hfCancel').onclick=close;
      if(r)document.getElementById('hfArchive').onclick=()=>{
        if(!ctx.current()){close();ctx.draw();return}
        const p=progress(r);
        day().habitProgress[r.id]={value:Math.min(r.target,elapsed(p)),started:0};
        close();setRecords(records.map(o=>o===r?{...o,archived:true}:o));ctx.draw();
      };
      f.onsubmit=e=>{
        e.preventDefault();
        if(!ctx.current()){close();ctx.draw();return}
        const title=f.elements.namedItem('title').value.trim(),goal=target.disabled?1:Number(target.value);
        if(!title||records.some(o=>o!==r&&o.title===title)||!Number.isSafeInteger(goal))return alert('Use a unique name and a whole-number goal.');
        const next={...current,title,type:type.value,target:goal};
        if(r){
          const changed=r.type!==next.type||r.target!==goal;
          if(changed)delete day().habitProgress[r.id];
          day().done=day().done.flatMap(t=>t!==r.title?[t]:changed?[]:[title]);
        }
        close();setRecords(r?records.map(o=>o===r?next:o):records.concat(next));ctx.draw();
      };
    }
    function renderInto(box) {
      clearInterval(timer);
      const d=day(), live=active(records), archived=records.filter(r=>r.archived);
      const btn=(action,label)=>'<button type="button" data-hf="'+action+'">'+label+'</button>';
      box.innerHTML='<div class=row><h3>Daily habits</h3><b>'+d.done.length+' / '+live.length+'</b></div>'+
        live.map(r=>{
          const p=progress(r),done=d.done.includes(r.title);
          const name=safe(r.title);
          const control=r.type==='check'?'<label><input type="checkbox" '+(done?'checked':'')+'>'+name+'<span>+10 XP</span></label>':
            '<div style="flex:1;min-width:0"><b>'+name+'</b><p style="margin:5px 0" data-time>'+ (r.type==='timer'?clock(p.value)+' / '+clock(r.target):p.value+' / '+r.target)+' · +10 XP</p>'+
            (r.type==='timer'?btn('timer',done?'Reset':running(p)?'Pause':'Start')+(!done?btn('reset','Reset'):''):btn('minus','−')+btn('plus','+'))+'</div>';
          return '<div class=row data-record="'+safe(r.id)+'" style="border-top:var(--line);padding:6px 0;overflow-wrap:anywhere">'+control+btn('edit','Edit')+'</div>';
        }).join('')+'<div class=row style="margin-top:12px">'+btn('new','+ Add habit')+(archived.length?btn('list','Archived · '+archived.length):'')+'</div>'+
        (expanded?archived.map(r=>'<div class=track data-record="'+safe(r.id)+'">'+safe(r.title)+btn('restore','Restore')+'</div>').join(''):'');
      const record=el=>records.find(r=>r.id===el.closest('[data-record]')?.dataset.record);
      box.onchange=e=>{const r=record(e.target);if(r)change(r,e.target.checked?1:0)};
      box.onclick=e=>{
        const action=e.target.dataset.hf;
        if(!action)return;
        if(!ctx.current())return ctx.draw();
        const r=record(e.target);
        if(action==='new'||action==='edit')return editor(r);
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
          el.textContent=clock(n)+' / '+clock(r.target)+' · +10 XP';
        }
      },500);
    }
    ctx.setTasks(titles(records));
    save();
    return {build:BUILD_TARGET,getRecords:()=>records,setRecords,editTasks,syncDay,renderInto,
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
