/* Preference-only ranking. No telemetry, network, accounts or listening inference. */
export const KEY='cc-local:for-you-v1';
const uniq=a=>[...new Set(a)];
const slug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const style=s=>({dnb:'drum-bass','drum-and-bass':'drum-bass','ukg':'uk-garage'}[slug(s)]||slug(s));
const styles=[['Jungle',/\b(?:jungle|junglist)\b/i],['Drum & bass',/\b(?:drum\s*(?:&|and|n)\s*bass|d\s*&\s*b|dnb)\b/i],['UK garage',/\b(?:uk garage|ukg)\b/i],['Dubstep',/\bdubstep\b/i],['Dub',/\bdub\b/i],['Reggae',/\breggae\b/i],['Dancehall',/\bdancehall\b/i],['Hip hop',/\bhip[\s-]?hop\b/i],['Hardcore',/\bhardcore\b/i],['Breaks',/\bbreak(?:s|beat)\b/i],['Techno',/\btechno\b/i],['House',/\bhouse\s+music\b/i],['Turntablism',/\bturntablis[mt]\b/i],['Bass',/\bbass music\b/i]];
const extract=s=>styles.filter(([,r])=>r.test(s||'')).map(([n])=>style(n));
const format=t=>/hoodie/i.test(t)?'hoodies':/sweatshirt|sweater/i.test(t)?'sweatshirts':/sticker/i.test(t)?'stickers':/tote/i.test(t)?'totes':/tank/i.test(t)?'tanks':/tee|t-shirt/i.test(t)?'tees':'other';
const label=s=>s==='drum-bass'?'Drum & bass':s==='uk-garage'?'UK garage':s.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ');
export function model(D,dir){
 const localImage=p=>{const im=p?.images?.[0];const path=im?.displayPath||im?.path;return typeof path==='string'&&path.startsWith('/assets/')?path:undefined};
 const artists=D.artists.filter(a=>a.profileType==='artist'||a.profileType==='creator').map(a=>({type:'artist',id:a.slug,title:a.displayName||a.name,url:a.path,styles:uniq(extract([a.category,a.bio].join(' '))),artist:a.slug,sub:a.category||a.kind,img:localImage(D.products.find(p=>p.owner===a.slug&&p.availability!=='coming-soon'))}));
 const owner=Object.fromEntries(artists.map(a=>[a.id,a]));
 const stations=(dir?.stations||[]).filter(s=>s.kind==='station'||s.kind==='show').filter(s=>/^https:\/\//.test(s.url||'')).map(s=>({type:'station',id:slug(s.name),title:s.name,url:s.name==='Counterculture Radio'?'/radio/#counterculture':s.playerUrl||s.url,styles:uniq((s.styles||[]).map(style)),sub:s.city||s.region,source:s.source}));
 const art=D.products.filter(p=>p.availability!=='coming-soon'&&p.images?.length&&p.url).map(p=>({type:'art',id:p.id,title:p.displayTitle||p.title,url:'/products/'+encodeURIComponent(p.id)+'/',styles:uniq([...extract(p.title),...(owner[p.owner]?.styles||[])]),artist:p.owner,format:format(p.title),sub:p.displayOwnerName||p.ownerName,img:localImage(p)}));
 const linked=Object.fromEntries(D.episodes.map(e=>[e.slug,D.artists.filter(a=>(a.archiveSources||[]).some(x=>x.episodeSlug===e.slug&&typeof x.source==='string'&&x.source.startsWith('https://'))).map(a=>a.slug)]));
 const radio=D.episodes.filter(e=>/^https:\/\//.test(e.source||'')).map(e=>{
  const a=artists.find(a=>[a.title,D.artists.find(x=>x.slug===a.id)?.name].filter(Boolean).some(n=>String(e.artist||'').toLowerCase()===n.toLowerCase()));
  return {type:'show',id:e.slug,title:e.title,url:e.source,artist:a?.id||linked[e.slug]?.[0],artists:uniq([...(a?[a.id]:[]),...(linked[e.slug]||[])]),styles:uniq([...extract(e.title),...(a?.styles||[])]),sub:e.date+' · '+e.artist};
 });
 const knownUrls=new Set(radio.map(r=>r.url));
 for(const a of D.artists.filter(a=>owner[a.slug])) for(const mix of a.residentMixes||[]){
  if(!/^https:\/\//.test(mix.url||'')||!/^https:\/\//.test(mix.source||'')||!mix.title)continue;
  if(knownUrls.has(mix.url)) {const existing=radio.find(r=>r.url===mix.url);existing.artists=uniq([...(existing.artists||[]),a.slug]);continue;}
  knownUrls.add(mix.url);radio.push({type:'show',id:'mix:'+mix.url,title:mix.title,url:mix.url,artist:a.slug,artists:[a.slug],styles:owner[a.slug].styles,sub:[mix.publisher,mix.date].filter(Boolean).join(' · '),source:mix.source});
 }
 const gigs=(D.gigs||[]).filter(g=>g.verified===true&&/^https:\/\//.test(g.url||'')&&Number.isFinite(Date.parse(g.startLocal))).map(g=>({type:'gig',id:g.url,title:g.title,url:g.url,styles:uniq((g.genres||[]).map(style)),artists:artists.filter(a=>(g.lineup||[]).some(x=>slug(x)===slug(a.title)||slug(x)===slug(D.artists.find(y=>y.slug===a.id)?.name))).map(a=>a.id),sub:[g.date,g.venue,g.time].filter(Boolean).join(' · '),start:g.startLocal,end:g.endLocal||g.startLocal}));
 return {artists,stations,art,radio,gigs,genres:uniq([...styles.map(([n])=>style(n)),...stations.flatMap(s=>s.styles)]).sort().map(id=>({id,title:label(id)})),formats:uniq(art.map(a=>a.format)).sort().map(id=>({id,title:label(id)}))};
}
export function clean(raw,m){
 const allowed={artists:m.artists.map(a=>a.id),stations:m.stations.map(a=>a.id),art:m.art.map(a=>a.id),genres:m.genres.map(a=>a.id),formats:m.formats.map(a=>a.id),shows:m.radio.map(a=>a.id)};
 if(raw?.enabled!==true)return {enabled:false,artists:[],stations:[],art:[],genres:[],formats:[],shows:[]};
 return {enabled:true,...Object.fromEntries(Object.entries(allowed).map(([k,ids])=>[k,uniq(Array.isArray(raw[k])?raw[k].filter(v=>ids.includes(v)):[]).slice(0,100)]))};
}
export function rank(m,p,radioOnly=false){
 p=clean(p,m);if(!p.enabled)return [];
 const rows=radioOnly?[...m.stations,...m.radio]:[...m.artists,...m.stations,...m.art,...m.radio];
 const favouriteStationStyles=uniq(m.stations.filter(s=>p.stations.includes(s.id)).flatMap(s=>s.styles));
 const ranked=rows.map((r,i)=>{let score=0,reasons=[];const add=(n,s)=>{score+=n;reasons.push(s)};
  if(followed(r,p))add(r.type==='artist'?12:8,r.type==='artist'?'You follow this artist':'From an artist you follow');
  if(r.type==='station'&&p.stations.includes(r.id))add(12,'One of your stations');
  if(r.type==='show'&&p.shows.includes(r.id))add(14,'Archive show saved to your crate');
  if(r.type==='art'&&p.art.includes(r.id))add(14,'Artwork you saved');
  else if(r.type==='art'&&m.art.some(a=>p.art.includes(a.id)&&a.artist===r.artist))add(4,'More from a creator you saved');
  if(r.format&&p.formats.includes(r.format))add(3,'Your '+label(r.format).toLowerCase()+' interest');
  const shared=r.type==='station'&&!p.stations.includes(r.id)?r.styles.filter(s=>favouriteStationStyles.includes(s)):[];
  if(shared.length)add(Math.min(3,shared.length),'Shares '+shared.map(label).join(', ')+' with a favourite station');
  const g=r.styles.filter(s=>p.genres.includes(s)); if(g.length)add(3*Math.min(3,g.length),'Listed style: '+g.map(label).join(', '));
  return {...r,score,reasons,i};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.i-b.i);
 // First pass one per type, then score order with owner caps, avoiding repetitive recommendations.
 const out=[],used=new Set(),owners={}; const limit=radioOnly?6:8;
 const take=r=>{const key=r.type+':'+r.id;if(used.has(key)||out.length>=limit||r.artist&&(owners[r.artist]||0)>=2)return;used.add(key);out.push(r);if(r.artist)owners[r.artist]=(owners[r.artist]||0)+1};
 for(const type of radioOnly?['station','show']:['artist','station','art','show']){const r=ranked.find(r=>r.type===type);if(r)take(r)}
 ranked.forEach(take);
 return out;
}

// Only explicit artist IDs and existing source-backed associations; never infer a lineup.
const followed=(r,p)=>[r.artist,...(r.artists||[])].some(id=>id&&p.artists.includes(id));
export function following(m,p,radioOnly=false,now=Date.now()){
 p=clean(p,m);if(!p.enabled)return [];
 const upcoming=m.gigs.filter(g=>Number.isFinite(Date.parse(g.end))&&Date.parse(g.end)>=now);
 const rows=radioOnly?[...m.stations,...m.radio]:[...m.artists,...m.art,...m.stations,...m.radio,...upcoming];
 return rows.filter(r=>followed(r,p)||r.type==='station'&&p.stations.includes(r.id)).map(r=>({...r,reasons:[r.type==='station'?'Your favourite station':r.type==='artist'?'You follow this artist':r.type==='gig'?'Verified event lineup includes an artist you follow':r.type==='show'?'Existing archive links to an artist you follow':'From an artist you follow']}));
}
export function crate(m,p,radioOnly=false){
 p=clean(p,m);if(!p.enabled)return [];
 const rows=radioOnly?[...m.stations,...m.radio]:[...m.artists,...m.art,...m.stations,...m.radio];
 return rows.filter(r=>({artist:p.artists,art:p.art,station:p.stations,show:p.shows})[r.type].includes(r.id)).map(r=>({...r,reasons:[r.type==='artist'?'Following locally':'Saved locally · not a purchase or ownership record']}));
}
export function exportPrefs(p,m){return {schema:'counterculture.local-preferences/1',preferences:clean(p,m)}}
export function restorePrefs(doc,m){if(!doc||doc.schema!=='counterculture.local-preferences/1'||doc.preferences?.enabled!==true||typeof doc.preferences!=='object')throw new Error('Choose a Counterculture preferences export.');return clean(doc.preferences,m)}
