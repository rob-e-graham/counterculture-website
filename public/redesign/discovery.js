/* Deterministic, device-local catalogue discovery. No external service, model, tracking or account required. */
(function(){
 const aliases=[
  {value:'dnb',label:'Drum & bass',re:/\b(?:drum\s*(?:&|and|n)\s*bass|d\s*&\s*b|dnb)\b/i},
  {value:'jungle',label:'Jungle',re:/\b(?:jungle|junglist)\b/i},
  {value:'dub',label:'Dub',re:/\bdub\b/i},
  {value:'reggae',label:'Reggae',re:/\breggae\b/i},
  {value:'ukg',label:'UK garage',re:/\b(?:ukg|uk garage)\b/i},
  {value:'hardcore',label:'Hardcore',re:/\bhardcore\b/i},
  {value:'hiphop',label:'Hip hop',re:/\bhip[\s-]?hop\b/i},
  {value:'dancehall',label:'Dancehall',re:/\bdancehall\b/i},
  {value:'bass',label:'Bass music',re:/\bbass\b/i}
 ];
 const moods=['Deep','Energetic','Late night','Soulful'];
 const formats=[{value:'',label:'Everything'},{value:'artist',label:'Artist pages'},{value:'creator',label:'Sound systems & labels'},{value:'collection',label:'Merch collections'},{value:'merch',label:'Merch'},{value:'radio',label:'Radio shows'},{value:'gig',label:'Upcoming gigs'},{value:'track',label:'Digital tracks'},{value:'dubplate',label:'Dubplate'},{value:'cassette',label:'Cassette'}];
 const stop=new Set(['a','an','the','for','and','or','to','me','i','my','can','you','where','what','how','is','are','find','show','buy','please','some','of','in','on','like']);
 function norm(x){return String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/drum\s*(?:&|and|n)\s*bass|\bd\s*&\s*b\b|\bdnb\b/g,' drum bass dnb ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
 function terms(q){return [...new Set(norm(q).split(' ').filter(x=>x&&!stop.has(x)))].slice(0,12)}
 function eligible(t){return t.rightsCleared===true&&t.artistApproved===true&&t.losslessMasterVerified===true&&typeof t.id==='string'&&typeof t.title==='string'&&Number.isInteger(t.duration)&&t.duration>0}
 function field(name,text){return {name,text:String(text||'')}}
 function upcomingGigs(gigs,now=Date.now()){return gigs.filter(g=>{if(g.verified!==true||!g.startLocal||!g.url)return false;const end=g.endLocal?Date.parse(g.endLocal):NaN;if(Number.isFinite(end))return end>=now;const parts=new Intl.DateTimeFormat('en-CA',{timeZone:g.timezone||'Australia/Melbourne',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const day=parts.find(x=>x.type==='year').value+'-'+parts.find(x=>x.type==='month').value+'-'+parts.find(x=>x.type==='day').value;return g.date>=day}).sort((a,b)=>Date.parse(a.startLocal)-Date.parse(b.startLocal))}
 function rows(D){
  const artists=Object.fromEntries(D.artists.map(a=>[a.slug,a])),curatedA=new Set(D.curated.artists),curatedP=new Set(D.curated.products);
  return [...D.artists.map(a=>({type:a.profileType||'artist',id:a.slug,title:a.displayName||a.name,sub:a.category||a.kind,href:a.path,featured:curatedA.has(a.slug),own:[field('artist name',a.name),field('artist category',a.category),field('artist description',a.bio),field('artist location',a.location),field('collection type',a.kind)]})),
   ...D.products.map(p=>({type:'merch',id:p.id,title:p.displayTitle||p.title,sub:p.displayOwnerName||p.ownerName,href:'/products/'+encodeURIComponent(p.id)+'/',price:p.price,availability:p.availability,conceptOnly:p.conceptOnly,image:p.images?.[0]?.displayPath||p.images?.[0]?.path,photo:p.images?.[0],featured:curatedP.has(p.id),own:[field('product title',p.title),field('product description',p.description),field('garment',p.garment),field('named owner',p.ownerName),field('house design collection',p.collectionName)],related:[field('linked artist category',artists[p.owner]?.category),field('linked approved artist description',artists[p.owner]?.bio)]})),
   ...D.episodes.map((e,i)=>({type:'radio',id:e.slug,title:e.title,sub:e.artist+' · '+e.date,href:e.source,official:true,date:e.date,featured:i===0,own:[field('show title',e.title),field('listed artist',e.artist),field('show date',e.date)]})),
   ...D.artists.flatMap(a=>(a.residentMixes||[]).map(m=>({type:'radio',id:m.url,title:m.title,sub:(a.displayName||a.name)+' · '+m.publisher,href:m.url,official:true,date:m.date||'',own:[field('mix title',m.title),field('listed artist',a.name),field('official publisher',m.publisher),field('recording date',m.date)]}))),...upcomingGigs(D.gigs||[]).map(g=>({type:'gig',id:g.url,title:g.title,sub:g.venue+' · '+g.date,href:g.url,official:true,date:g.date,own:[field('event title',g.title),field('event venue',g.venue),field('verified event genres',(g.genres||[]).join(' ')),field('public promoter',g.promoter),field('listed artists',(g.lineup||[]).join(' ')),field('event date',g.date)]})),...(D.tracks||[]).filter(eligible).map(t=>({type:'track',id:t.id,title:t.title,sub:t.artist||'Artist-approved track',href:'/mixtape/',mood:t.mood||'',own:[field('track title',t.title),field('artist',t.artist),field('verified track genre',t.genre)],approved:true}))];
 }
 function recommend(D,params={}){
  const query=String(params.query||'').slice(0,120),genre=aliases.find(g=>g.value===params.genre),mood=moods.includes(params.mood)?params.mood:'',format=formats.some(x=>x.value===params.format)?params.format:'',tokens=terms(query),groups={artist:[],creator:[],collection:[],merch:[],radio:[],gig:[],track:[]},physical=format==='dubplate'||format==='cassette';
  for(const r of rows(D)){
   if(format&&!physical&&r.type!==format)continue;if(physical&&r.type!=='track')continue;
   if(mood&&r.type==='track'&&r.mood!==mood)continue;
   const fields=[...r.own,...(r.related||[])],normalized=fields.map(f=>({name:f.name,text:norm(f.text)})),all=normalized.map(f=>f.text).join(' ');
   if(tokens.some(t=>!all.includes(t)))continue;
   let genreField=genre?fields.find(f=>genre.re.test(f.text)):null;if(genre&&!genreField)continue;
   let score=0,reasons=[];for(const t of tokens){if(norm(r.title).includes(t))score+=8;else if(normalized.find(f=>f.name==='named owner'&&f.text.includes(t)))score+=5;else score+=2;}
   if(tokens.length){const matched=normalized.find(f=>tokens.some(t=>f.text.includes(t)));reasons.push('Search matches '+(matched?.name||'listed details'))}
   if(genreField){reasons.push(genre.label+' appears in '+genreField.name);score+=4;}
   if(mood&&r.type==='track'){reasons.push('Artist-provided mood: '+mood);score+=2}
   if(!tokens.length&&!genre){if(r.featured){score+=15;reasons.push(r.type==='radio'?'Latest official archive':'Featured by Counterculture')}else if(format)reasons.push('Matches selected format');}
   if(!reasons.length)reasons.push(r.type==='gig'?'Verified public event listing':'Listed in the verified catalogue');
   groups[r.type].push({...r,score,reasons});
  }
  for(const key of Object.keys(groups))groups[key].sort((a,b)=>b.score-a.score||(key==='radio'?(b.date||'').localeCompare(a.date||''):key==='gig'?(a.date||'').localeCompare(b.date||''):a.title.localeCompare(b.title))||a.id.localeCompare(b.id));
  return {groups,total:Object.values(groups).reduce((n,g)=>n+g.length,0),genre:genre?.label||'',mood,moodUngraded:!!mood&&Object.entries(groups).some(([k,g])=>k!=='track'&&g.length),physical,format,trackCount:(D.tracks||[]).filter(eligible).length,query};
 }
 function deliveryHelp(D,itemId,postcode,quantity){const p=D.products.find(x=>x.id===itemId),pc=String(postcode||'').trim(),qty=Number(quantity);if(!p||p.availability==='coming-soon'||!p.url)return {ok:false,message:'Select an available listed product; coming-soon merchandise has no postage or checkout yet.'};if(!/^\d{4}$/.test(pc))return {ok:false,message:'Enter a four-digit Australian postcode.'};if(!Number.isInteger(qty)||qty<1||qty>20)return {ok:false,message:'Choose between 1 and 20 items.'};return {ok:true,product:p.displayTitle||p.title,quantity:qty,productUrl:p.url,rateAvailable:false,message:'Delivery availability, exact shipping and variant stock must be confirmed at the current Square checkout. This local preview does not calculate postage or pass your postcode to Square.'}}
 const api={genres:aliases.map(({value,label})=>({value,label})),moods,formats,recommend,deliveryHelp,upcomingGigs};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.CCDiscover=api;
})();
