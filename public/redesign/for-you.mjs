import {KEY,model,clean,rank,following,crate,exportPrefs,restorePrefs} from './for-you-engine.mjs?v=display-labels-20261229';
const main=document.getElementById('main');
const m=model(window.CC,window.CCDirectory);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let warning='',open=false,p,mode=main.dataset.route==='community'?'crate':'foryou',limit=8,pending=null;
try{p=clean(JSON.parse(localStorage.getItem(KEY)),m)}catch{p=clean(null,m)}
function save(next){p=clean(next,m);try{if(p.enabled)localStorage.setItem(KEY,JSON.stringify(p));else localStorage.removeItem(KEY);warning=''}catch{warning='Storage is unavailable. Changes last only for this open page.'}draw();}
const choices=(k,rows,title)=>'<fieldset><legend>'+esc(title)+'</legend><div class="fy-options">'+rows.map(r=>'<label><input type="checkbox" data-fy-group="'+k+'" value="'+esc(r.id)+'"'+(p[k].includes(r.id)?' checked':'')+'><span>'+esc(r.title)+'</span></label>').join('')+'</div></fieldset>';
const route=()=>main.dataset.route.split('/');
const groupFor={artist:'artists',art:'art',station:'stations',show:'shows'};
function toggle(r){
 const k=groupFor[r.type];if(!k)return '';
 const saved=p[k].includes(r.id),verb=r.type==='artist'?(saved?'Unfollow':'Follow'):(saved?'Unsave':'Save');
 return '<button class="button fy-save" data-fy-single="'+esc(k)+'" data-fy-id="'+esc(r.id)+'" aria-pressed="'+saved+'" aria-label="'+esc(verb+' '+r.title)+'">'+verb+'</button>';
}
function card(r){
 const href=esc(r.url),external=r.url.startsWith('https:')?' target="_blank" rel="noopener"':'',label=({artist:'View artist / crew',art:'View merch',station:'View station',show:'View archived show',gig:'View event source'})[r.type];
 return '<article class="fy-card"><div class="fy-card-top">'+(r.img?'<a class="fy-thumb" href="'+href+'" aria-label="'+esc(label+' '+r.title)+'"><img src="'+esc(r.img)+'" alt="'+esc(r.type==='artist'?r.title+' merchandise':r.title)+'" loading="lazy"></a>':'')+'<div class="fy-card-copy"><span class="eyebrow">'+esc({artist:'Artist / crew',art:'Merch artwork',station:'Station',show:'Archived show',gig:'Upcoming event'}[r.type])+'</span><h3>'+esc(r.title)+'</h3><small>'+esc(r.sub)+'</small></div></div><p>'+esc(r.reasons.join(' · '))+'</p><div class="fy-card-actions"><a class="fy-cta textlink" href="'+href+'"'+external+'>'+esc(label)+' →</a>'+toggle(r)+'</div>'+(r.type==='station'?'<small class="fy-source">Official source · availability varies</small>':'')+'</article>'
}
function draw(){
 const [name,id]=route(),hub=['home','discover','radio','underground-radio','community'].includes(name),single=name==='artist'||name==='product';
 if(!hub&&!single)return;
 let pane=main.querySelector('#cc-for-you');
 if(!pane){pane=document.createElement('section');pane.id='cc-for-you';pane.className='section fy';pane.setAttribute('aria-labelledby','fy-heading');const anchor=main.querySelector(name==='product'?'.gallery':name==='home'?'.home-merch':'.page-title');if(name==='artist')main.append(pane);else if(anchor)anchor.after(pane);else if(name==='product'||name==='home')main.append(pane);else main.prepend(pane)}
 const radio=name==='radio'||name==='underground-radio',results=mode==='following'?following(m,p,radio):mode==='crate'?crate(m,p,radio):rank(m,p,radio);
 const row=single&&((name==='artist'?m.artists:m.art).find(x=>x.id===id));
 const action=row?'<div class="fy-single"><strong>'+esc(row.title)+'</strong>'+toggle(row)+'</div>':'';
 const expandedArt=pane.querySelector('#fy-settings details')?.open;
 const tabs=hub?'<div class="fy-tabs" role="group" aria-label="Discovery view">'+[['foryou','For You'],['following','Following'],['crate','My Crate']].map(([k,title])=>'<button class="button" data-fy-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+title+'</button>').join('')+'</div>':'';
 const empty={foryou:'Choose interests below to see matching recommendations.',following:'Follow an artist or favourite a station to see their actual listed content. No matches are invented.',crate:'Save merchandise, radio, archived shows or follow artists. This is a wantlist of links, not your owned records.'};
 pane.classList.toggle('fy-guest',!p.enabled);
 pane.innerHTML='<div class="fy-head"><div><span class="eyebrow">YOUR DISCOVERY</span><h2 id="fy-heading">For You'+(radio?' · Radio':'')+'</h2><p>'+(!p.enabled?'Follow, save and curate your own discovery. Everything else stays available.':'Your chosen tastes, followed artists and saved links. No listening history or account.')+'</p></div>'+(!p.enabled?'<button class="button primary" data-fy-action="enable">Personalise</button>':'<button class="button" data-fy-action="edit" aria-expanded="'+open+'" aria-controls="fy-settings">'+(open?'Close preferences':'Edit preferences')+'</button>')+'</div>'
 +'<p class="fy-privacy" role="status">Stored only in this browser, not synced or sent to Counterculture. '+esc(warning)+'</p>'
 +(p.enabled?(action+(hub?tabs+(mode==='crate'?'<p class="fy-privacy">Saved links &amp; wantlist — not an ownership or purchase record. <a href="/record-scan/">Open Vinyl Scan for record tags</a>.</p>':mode==='following'?'<p class="fy-privacy">Source-linked content from artists and stations you follow. <a href="/events/">Browse all events</a>.</p>':'')
 +(results.length?'<div class="fy-grid" tabindex="0" aria-label="Discovery results">'+results.slice(0,limit).map(card).join('')+'</div>'+(results.length>limit?'<button class="button fy-more" data-fy-action="more">Show more ('+String(results.length-limit)+')</button>':''):'<p class="muted">'+empty[mode]+'</p>'):'')
 +'<div id="fy-settings" '+(open?'':'hidden')+'>'+choices('genres',m.genres,'Music styles')+choices('artists',m.artists,'Follow artists & crews')+choices('stations',m.stations,'Favourite radio stations')+choices('formats',m.formats,'Artwork & merchandise formats')+'<details '+(expandedArt?'open':'')+'><summary>Favourite specific artworks</summary>'+choices('art',m.art,'Save artwork')+'</details><div class="fy-actions"><button class="button primary" data-fy-action="done">Done</button><button class="button" data-fy-action="export">Export preferences</button><label class="button fy-import">Restore from file<input type="file" id="fy-import-file" accept="application/json,.json"></label><button class="button" data-fy-action="reset">Reset &amp; turn off</button></div>'+(pending?'<div class="fy-restore"><p>Replace your current follows, preferences and saved links with this validated local file?</p><button class="button" data-fy-action="restore">Replace preferences</button> <button class="button" data-fy-action="cancel-import">Cancel</button></div>':'')+'</div>'):'');
}
if(main){
main.addEventListener('click',e=>{const b=e.target.closest('[data-fy-action],[data-fy-single],[data-fy-mode]');if(!b)return;let a=b.dataset.fyAction;
 if(b.dataset.fyMode){mode=b.dataset.fyMode;limit=8;draw();main.querySelector('[data-fy-mode="'+mode+'"]')?.focus();return}
 if(a==='enable'){open=true;save({enabled:true})}else if(a==='edit'||a==='done'){open=a==='edit'?!open:false;draw();document.querySelector('[data-fy-action="edit"]')?.focus()}else if(a==='reset'){open=false;mode='foryou';pending=null;save(null);document.querySelector('[data-fy-action="enable"]')?.focus()}
 else if(a==='more'){limit+=8;draw();main.querySelector('[data-fy-action="more"]')?.focus({preventScroll:true})}
 else if(a==='export'){const blob=new Blob([JSON.stringify(exportPrefs(p,m),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='counterculture-local-preferences.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 else if(a==='restore'){const next=pending;pending=null;if(next)save(next)}else if(a==='cancel-import'){pending=null;draw()}
 else if(b.dataset.fySingle){const k=b.dataset.fySingle,id=b.dataset.fyId;save({...p,[k]:p[k].includes(id)?p[k].filter(v=>v!==id):[...p[k],id]});[...main.querySelectorAll('[data-fy-single]')].find(x=>x.dataset.fyId===id&&x.dataset.fySingle===k)?.focus({preventScroll:true})}
});
main.addEventListener('change',async e=>{const x=e.target,k=x.dataset.fyGroup;if(x.id==='fy-import-file'){const f=x.files?.[0];if(!f)return;try{if(f.size>65536)throw new Error('Preference file is too large.');pending=restorePrefs(JSON.parse(await f.text()),m);warning='File validated. Choose Replace preferences to restore it.'}catch(err){pending=null;warning=err.message||'Invalid preference file.'}draw();return}if(!k||!p.enabled)return;const id=x.value;save({...p,[k]:x.checked?[...p[k],id]:p[k].filter(v=>v!==id)});[...main.querySelectorAll('[data-fy-group]')].find(v=>v.dataset.fyGroup===k&&v.value===id)?.focus({preventScroll:true})});
new MutationObserver(()=>{if(!main.querySelector('#cc-for-you'))draw()}).observe(main,{childList:true});draw();
}
