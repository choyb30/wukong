;(()=>{
if(document.getElementById('firstSteps'))return
const $=s=>document.querySelector(s), el=t=>document.createElement(t)
const isApp=location.protocol==='capacitor:'
const cards={
 home:['The Golden Band','The Band holds what can be weighed. Seal your first vow to loosen it.','Seal a Vow'],
 game:['The Waking World','Demons have crept down to the stone. Strike to build Qi; vows fuel your strength.','Enter Foothills'],
 pilgrimage:['The Spirit Road','When the golden band closed on Wukong’s head, half of his soul tore loose. It woke on a cold road under a sky with no sun. '+(isApp?'Your real steps carry him on':'Log your steps under Daily activity on Home to carry him on')+', and something waits in the mist ahead.','Walk with him']
}
const key=t=>'wukong_intro_'+t+'_done', cache={}
function get(k){try{return localStorage.getItem(k)??cache[k]}catch{return cache[k]}}
function set(k,v='true'){cache[k]=v;try{localStorage.setItem(k,v)}catch{}}
const won='wukong_intro_victory',flag='wukong_intro_stone'
const style=el('style')
style.textContent=`
#firstSteps::before,#firstSteps::after,#firstSteps button::before,#firstSteps button::after{content:none;display:none}
#firstSteps,#firstSteps button,#firstSteps h2{border-image:none;padding:0;box-sizing:border-box;min-width:0;text-transform:none;letter-spacing:normal}
#firstSteps[open]{display:block}
#firstSteps .go{position:static;display:block}

#firstSteps{position:fixed;inset:0;margin:auto;width:min(90vw,364px);height:fit-content;max-height:calc(100dvh - 32px - env(safe-area-inset-top) - env(safe-area-inset-bottom));padding:0;border:0;box-shadow:none;border-radius:14px;background:#f5e8ca;color:#342316;text-align:center;overflow:auto;font:17px/1.28 'Loadout Sans',sans-serif}
#firstSteps:not([open]){display:none}
#firstSteps::backdrop{background:#121a13bb}
#firstSteps img{display:block;width:100%;height:min(118vw,53dvh,477px);object-fit:contain;background:#f5e8ca;mask-image:linear-gradient(black 91%,transparent);-webkit-mask-image:linear-gradient(black 91%,transparent)}
#firstSteps h2{font:400 clamp(24px,7vw,30px)/1.1 'Wukong Wei',serif;margin:4px 10px 8px;color:inherit;text-shadow:none}
#firstSteps p{font:inherit;color:inherit;margin:0 18px 15px;text-align:center}
#firstSteps button{font:600 17px 'Loadout Sans',sans-serif;text-shadow:none;box-shadow:none;background:#244b39;color:#fff2ce;border:none;border-radius:30px;min-height:46px;margin:0 auto 17px;padding:8px 16px;width:86%}
#firstSteps .exit{position:absolute;top:8px;right:8px;width:46px;padding:0;font:24px sans-serif;background:#f8ebd9ed;color:#402616}
#firstHint{position:fixed;top:calc(5px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#20392fe8;color:#fff1cb;white-space:nowrap;font:clamp(12px,3.6vw,16px) 'Loadout Sans',sans-serif;border-radius:20px;padding:6px 12px;z-index:50;pointer-events:none}
#introShelf button,#stoneBirth{display:block;width:100%;min-height:44px;color:#254b38;text-align:left;background:transparent;font:600 16px 'Loadout Sans',sans-serif;border:0;border-bottom:1px solid #84502142}
#pilgrim #stoneBirth{color:#883422;background:transparent}
`
style.textContent=style.textContent.replace(/([;}])/g,' !important$1')
document.head.append(style)
const dlg=el('dialog'),hint=el('div'),shelf=el('div'),marker=el('button')
dlg.id='firstSteps';hint.id='firstHint';hint.hidden=true;hint.textContent='Strike to build Qi · Dodge to stay alive'
dlg.setAttribute('aria-labelledby','introTitle')
document.body.append(dlg,hint)
shelf.id='introShelf';marker.id='stoneBirth';marker.textContent='⚑  Seal 1 · Stone Birth'
marker.onclick=()=>{set(flag,'read');marker.remove();show('pilgrimage',true)}
for(const t in cards){
 const b=el('button');b.textContent=cards[t][0];b.onclick=()=>show(t,true);shelf.append(b)
}
let last='',shown=false,current='',review=false
function show(t,replay=false){
 if(dlg.open)return
 current=t;review=replay
 const [title,body,label]=cards[t]
 dlg.innerHTML='<img alt="" src="intro-art/'+t+'.jpg"><button class="exit" aria-label="Close">×</button><h2 id="introTitle">'+title+'</h2><p>'+body+'</p><button class="go">'+(replay?'Back to journal':label)+'</button>'
 dlg.querySelector('.exit').onclick=()=>dlg.close()
 dlg.querySelector('.go').onclick=()=>{
  dlg.close()
  if(replay)return
  if(t==='home'){
   const b=$('#habits [data-hf="new"]')
   b?.focus();b?.click();return
  }
  if(t==='pilgrimage'){
   if(!get(flag))set(flag,'waiting')
   const h=$('#healthSwitch')
   if(h&&!h.checked&&!h.disabled)h.click()
  }
  set(key(t));refresh()
 }
 dlg.showModal();dlg.scrollTop=0
}
function tab(){
 if(!$('#v2Settings')?.hidden)return ''
 if(!$('#v2Journey')?.hidden)return $('#v2Journey').dataset.page==='trail'?'pilgrimage':''
 return location.hash==='#game'?'game':!$('#today')?.hidden?'home':''
}
function refresh(){
 const t=tab()
 if(t!==last){shown=false;last=t;if(dlg.open&&!review)dlg.close()}
 // Somebody who already plays or just finished the 3-screen welcome doesn't need another Home popup.
 if(get(key('home'))!=='true'&&(get('wukong25_onboarding_v1')==='done'||Object.values(db.days||{}).some(d=>d.done?.length)))set(key('home'))
 if(get(key('game'))!=='true'&&db.eased)set(key('game'))   // the film and the tutorial already say it
 if(get(key('game'))!=='true'&&db.wins>0){set(key('game'));set(won)}
 if($('#habits [data-record] .kept')&&get(key('home'))!=='true'){
  set(key('home'));if(dlg.open&&!review&&current==='home')dlg.close()
 }
 hint.hidden=!(t==='game'&&get(key(t))==='true'&&!get(won)&&!dlg.open)
 if(t==='pilgrimage'){
  let journal=$('#pilgrim details')
  const fallback=$('#v2Journey .wvBlank')
  if(!journal&&fallback){
   journal=fallback.querySelector('details')
   if(!journal){journal=el('details');journal.innerHTML='<summary>Travel journal</summary>';fallback.prepend(journal)}
  }
  if(journal&&shelf.parentNode!==journal)journal.querySelector('summary').after(shelf)
  if(journal&&get(flag)==='waiting'&&!marker.isConnected)journal.before(marker)
 }
 if(!t||shown||dlg.open||document.body.classList.contains('playing')||get(key(t))==='true'||$('dialog[open],#wukongGuide,#wukongSplash')||document.hidden)return
 shown=true;show(t)
}
window.addEventListener('vow:trailWin',()=>{set(won);hint.hidden=true})
document.addEventListener('click',e=>{
 if(e.target.closest('#v2Wipe2'))for(const k of [...Object.keys(cards).map(key),won,flag]){delete cache[k];try{localStorage.removeItem(k)}catch{}}
},true)
const erase=el('button');erase.textContent='Erase progress';erase.style.color='#913523';erase.onclick=()=>$('#v2PfEraseBtn')?.click()
$('.v2-set-btns')?.append(erase)
const check=()=>setTimeout(refresh,50)
window.addEventListener('hashchange',check)
document.addEventListener('click',check)
setInterval(refresh,450);check()
})()
