import {KEY,model,clean,rank} from './for-you-engine.mjs';
const main=document.getElementById('main');
const m=model(window.CC,window.CCDirectory);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let warning='',open=false,p;
try{p=clean(JSON.parse(localStorage.getItem(KEY)),m)}catch{p=clean(null,m)}
function save(next){p=clean(next,m);try{if(p.enabled)localStorage.setItem(KEY,JSON.stringify(p));else localStorage.removeItem(KEY);warning=''}catch{warning='Storage is unavailable. Changes last only for this open page.'}draw();}
const choices=(k,rows,title)=>'<fieldset><legend>'+esc(title)+'</legend><div class="fy-options">'+rows.map(r=>'<label><input type="checkbox" data-fy-group="'+k+'" value="'+esc(r.id)+'"'+(p[k].includes(r.id)?' checked':'')+'><span>'+esc(r.title)+'</span></label>').join('')+'</div></fieldset>';
const route=()=>main.dataset.route.split('/');
function draw(){
 const [name,id]=route(), hub=['home','discover','radio','underground-radio'].includes(name),single=name==='artist'||name==='product';
 if(!hub&&!single)return;
 let pane=main.querySelector('#cc-for-you');
 if(!pane){pane=document.createElement('section');pane.id='cc-for-you';pane.className='section fy';pane.setAttribute('aria-labelledby','fy-heading');const anchor=main.querySelector(name==='home'?'.home-masthead':'.page-title');if(anchor)anchor.after(pane);else main.prepend(pane)}
 const radio=name==='radio'||name==='underground-radio';const results=rank(m,p,radio);
 const row=single&&((name==='artist'?m.artists:m.art).find(x=>x.id===id));
 const group=name==='artist'?'artists':'art';
 const action=row?'<button class="button" data-fy-single="'+esc(group)+'" data-fy-id="'+esc(row.id)+'" aria-pressed="'+String(p[group].includes(row.id))+'">'+(p[group].includes(row.id)?'Saved locally · Remove':name==='artist'?'Follow artist on this device':'Save artwork on this device')+'</button>':'';
 const expandedArt=pane.querySelector('#fy-settings details')?.open;
 pane.classList.toggle('fy-guest',!p.enabled);
 pane.innerHTML='<div class="fy-head"><div><span class="eyebrow">YOUR DISCOVERY</span><h2 id="fy-heading">For You'+(radio?' · Radio':'')+'</h2><p>'+(!p.enabled?'Choose your interests for an optional curated feed. Everything else stays available.':'Based only on the interests you choose. No listening history or account.')+'</p></div>'+(!p.enabled?'<button class="button primary" data-fy-action="enable">Personalise</button>':'<button class="button" data-fy-action="edit" aria-expanded="'+open+'" aria-controls="fy-settings">'+(open?'Close preferences':'Edit preferences')+'</button>')+'</div>'
 +'<p class="fy-privacy">Stored only in this browser, not synced or sent to Counterculture. '+esc(warning)+'</p>'
 +(p.enabled?(action+(hub?(results.length?'<p class="fy-privacy">Browse the recommendations below · swipe on mobile.</p><div class="fy-grid" tabindex="0" aria-label="Personalised recommendations">'+results.map(r=>{const href=esc(r.url),external=r.url.startsWith('https:')?' target="_blank" rel="noopener"':'',label=({artist:'View artist / crew',art:'View merch',station:'View station',show:'View archived show'})[r.type];return '<article class="fy-card"><div class="fy-card-top">'+(r.img?'<a class="fy-thumb" href="'+href+'" aria-label="'+esc(label+' '+r.title)+'"><img src="'+esc(r.img)+'" alt="'+esc(r.type==='artist'?r.title+' merchandise':r.title)+'" loading="lazy"></a>':'')+'<div class="fy-card-copy"><span class="eyebrow">'+esc({artist:'Artist / crew',art:'Merch artwork',station:'Station',show:'Archived show'}[r.type])+'</span><h3>'+esc(r.title)+'</h3><small>'+esc(r.sub)+'</small></div></div><p>'+esc(r.reasons.join(' · '))+'</p><a class="fy-cta textlink" href="'+href+'"'+external+'>'+esc(label)+' →</a>'+(r.type==='station'?'<small class="fy-source">Official source · availability varies</small>':'')+'</article>'}).join('')+'</div>':'<p class="muted">Choose interests below to see matching recommendations. No matches are invented.</p>'):'')
 +'<div id="fy-settings" '+(open?'':'hidden')+'>'+choices('genres',m.genres,'Music styles')+choices('artists',m.artists,'Follow artists & crews')+choices('stations',m.stations,'Favourite radio stations')+choices('formats',m.formats,'Artwork & merchandise formats')+'<details '+(expandedArt?'open':'')+'><summary>Favourite specific artworks</summary>'+choices('art',m.art,'Save artwork')+'</details><div class="fy-actions"><button class="button primary" data-fy-action="done">Done</button><button class="button" data-fy-action="reset">Reset &amp; turn off</button></div></div>'):'');
}
if(main){
main.addEventListener('click',e=>{const b=e.target.closest('[data-fy-action],[data-fy-single]');if(!b)return;let a=b.dataset.fyAction;
 if(a==='enable'){open=true;save({enabled:true})}else if(a==='edit'||a==='done'){open=a==='edit'?!open:false;draw();document.querySelector('[data-fy-action="edit"]')?.focus()}else if(a==='reset'){open=false;save(null);document.querySelector('[data-fy-action="enable"]')?.focus()}
 else {const k=b.dataset.fySingle,id=b.dataset.fyId;save({...p,[k]:p[k].includes(id)?p[k].filter(v=>v!==id):[...p[k],id]});document.querySelector('[data-fy-single]')?.focus()}
});
main.addEventListener('change',e=>{const x=e.target,k=x.dataset.fyGroup;if(!k||!p.enabled)return;const id=x.value;save({...p,[k]:x.checked?[...p[k],id]:p[k].filter(v=>v!==id)});[...main.querySelectorAll('[data-fy-group]')].find(v=>v.dataset.fyGroup===k&&v.value===id)?.focus({preventScroll:true})});
new MutationObserver(()=>{if(!main.querySelector('#cc-for-you'))draw()}).observe(main,{childList:true});draw();
}
