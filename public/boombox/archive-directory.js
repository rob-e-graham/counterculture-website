const root=document.getElementById('archiveDirectory');
if(root){
 const by=id=>document.getElementById(id),controls=by('archiveControls'),query=by('archiveQuery'),kind=by('archiveKind'),region=by('archiveRegion'),platform=by('archivePlatform'),count=by('archiveCount'),empty=by('archiveEmpty');
 const cards=[...root.querySelectorAll('.archive-card')],mixes=[...by('archiveMixTemplate').querySelectorAll('.archive-mix')],shuffle=by('archiveShuffle'),shuffleResult=by('archiveShuffleResult');
 let lastPick=null;
 const norm=s=>String(s).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 function matches(card){const d=card.dataset,terms=norm(query.value.trim()).split(/\s+/).filter(Boolean);return (!kind.value||kind.value===d.kind)&&(!region.value||region.value===d.region)&&(!platform.value||d.platforms.split('|').includes(platform.value))&&terms.every(t=>norm(d.search).includes(t));}
 function render(){let found=0;
   for(const card of cards){const ok=matches(card);card.hidden=!ok;if(ok)found++;}shuffleResult.hidden=true;lastPick=null;
   const mixCount=mixes.filter(matches).length;count.textContent=found+' source'+(found===1?'':'s')+' · '+mixCount+' individual mix'+(mixCount===1?'':'es');empty.hidden=found!==0;
 }
 for(const el of [kind,region,platform])el.addEventListener('change',render);query.addEventListener('input',render);
 by('archiveReset').addEventListener('click',()=>{for(const el of [query,kind,region,platform])el.value='';render();query.focus();});
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 by('archiveShuffleButton').addEventListener('click',()=>{const eligibleMixes=mixes.filter(matches),eligibleSources=cards.filter(matches),isMix=eligibleMixes.length>0;let pool=isMix?eligibleMixes:eligibleSources;shuffleResult.replaceChildren();shuffleResult.hidden=false;if(!pool.length){shuffleResult.append(make('p','No matching mix or source. Clear the filters and try again.'));return}if(pool.length>1&&lastPick)pool=pool.filter(x=>x!==lastPick);const choice=pool[Math.floor(Math.random()*pool.length)];lastPick=choice;const heading=make('p',isMix?'RANDOM MIX · discovery only':'RANDOM SOURCE · no individual mix indexed for these filters');heading.className='archive-kicker';const title=make('h4',isMix?choice.querySelector('[data-field="title"]').textContent:choice.querySelector('h3').textContent),detail=make('p',isMix?choice.querySelector('[data-field="description"]').textContent:choice.querySelector('p').textContent);shuffleResult.append(heading,title,detail);shuffleResult.append(make('p','Not verified for direct playback. Choose SOURCE on the deck for an authorized source.'));let links=[...choice.querySelectorAll('a.archive-link')];if(platform.value){links=links.filter(a=>{const url=new URL(a.href);return platform.value==='YouTube'?url.hostname==='www.youtube.com':platform.value==='Mixcloud'?url.hostname==='www.mixcloud.com':!['www.youtube.com','www.mixcloud.com'].includes(url.hostname)})}for(const link of links)shuffleResult.append(link.cloneNode(true));});
 controls.hidden=false;shuffle.hidden=false;render();
}
