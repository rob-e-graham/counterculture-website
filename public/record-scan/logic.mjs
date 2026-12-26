export const KEY='cc-record-stickers-web-v1';
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const clean=(v,max=180)=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
export const bpm=v=>{const s=String(v??'').trim().replace(',','.');return /^\d{2,3}(?:\.\d{1,3})?$/.test(s)&&Number(s)>=30&&Number(s)<=300?Number(s):null};
export function camelot(v){
 const k=clean(v,30).toUpperCase().replace(/♯/g,'#').replace(/♭/g,'B');
 if(/^(?:[1-9]|1[0-2])[AB]$/.test(k))return k;
 const m=k.match(/^([A-G](?:#|B)?)\s*(MAJOR|MINOR|MAJ|MIN|M)$/); if(!m)return null;
 const aliases={'DB':'C#','EB':'D#','GB':'F#','AB':'G#','BB':'A#','CB':'B','FB':'E','B#':'C','E#':'F'}, p=aliases[m[1]]||m[1];
 const major=['B','F#','C#','G#','D#','A#','F','C','G','D','A','E'], minor=['G#','D#','A#','F','C','G','D','A','E','B','F#','C#'];
 const isMajor=['MAJOR','MAJ'].includes(m[2]), n=(isMajor?major:minor).indexOf(p);
 return n<0?null:String(n+1)+(isMajor?'B':'A');
}
export function validBarcode(v){let s=String(v).trim();if(!/^\d+$/.test(s)||![8,12,13,14].includes(s.length))return false;let a=s.slice(0,-1).split('').reverse().reduce((n,c,i)=>n+Number(c)*(i%2===0?3:1),0);return (10-a%10)%10===Number(s.at(-1));}
export function extractFields(lines){
 const rows=lines.map(x=>({text:clean(x.text??x),confidence:Number(x.confidence??0),height:Number(x.height??0)})).filter(x=>x.text&&x.confidence>=60).slice(0,40);
 const result={artist:'',title:'',catalogue:'',barcode:'',bpm:'',key:'',tentative:false,artistTentative:false,titleTentative:false,catalogueTentative:false};
 const prep=[['artist',/^ARTIST\s*[:\-]\s*(.+)$/i],['title',/^TITLE\s*[:\-]\s*(.+)$/i],['catalogue',/^(?:CAT(?:ALOGUE|ALOG)?(?:\s*NO\.?)?|CAT\.NO\.)\s*[:#\-]?\s*(.+)$/i]];
 for(const row of rows){
  for(const [k,p] of prep)if(!result[k]){const m=row.text.match(p);if(m?.[1])result[k]=clean(m[1],k==='catalogue'?50:120)}
  if(!result.bpm){let m=row.text.match(/\bBPM\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)\b/i)||row.text.match(/\b(\d{2,3}(?:[.,]\d+)?)\s*BPM\b/i);if(m&&bpm(m[1])!==null)result.bpm=String(bpm(m[1]))}
  if(!result.key){let m=row.text.match(/\bKEY\s*[:=]\s*((?:1[0-2]|[1-9])[AB]|[A-G](?:[#b♯♭])?\s*(?:major|minor|maj|min))\b/i);if(m)result.key=camelot(m[1])||''}
  if(!result.catalogue&&row.confidence>=75&&/^[A-Z]{2,8}[- ]?\d{2,6}[A-Z]?$/i.test(row.text)){result.catalogue=row.text;result.catalogueTentative=true;}
  if(!result.barcode&&validBarcode(row.text.replace(/\s+/g,'')))result.barcode=row.text.replace(/\s+/g,'');
 }
 const candidates=rows.filter(r=>r.confidence>=70&&r.text.length>=3&&r.text.length<=90&&/[A-Za-z]/.test(r.text)&&!/:|©|℗|\b(?:BPM|RPM|KEY|SIDE|CAT(?:ALOGUE)?|STEREO|COPYRIGHT|RIGHTS|PRODUCED|PUBLISHED|MADE IN|WWW|HTTP|LABEL|REMIX|VIP|MIX|ORIGINAL)\b/i.test(r.text)&&r.text.toLowerCase()!==result.catalogue.toLowerCase()).sort((a,b)=>b.height-a.height).slice(0,2).sort((a,b)=>rows.indexOf(a)-rows.indexOf(b));
 for(const row of (candidates.length>=2||result.artist||result.title?candidates:[])){if(!result.artist&&row.text!==result.title){result.artist=row.text;result.tentative=true;result.artistTentative=true}else if(!result.title&&row.text!==result.artist){result.title=row.text;result.tentative=true;result.titleTentative=true}}
 return result;
}
export function parseRecordId(raw,origin,pathname='/record-scan/'){
 const s=String(raw??'').trim();if(UUID.test(s))return s.toLowerCase();if(/^cc-record-id:/i.test(s))return UUID.test(s.slice(13))?s.slice(13).toLowerCase():null;
 try{const u=new URL(s);if(u.origin!==origin||u.pathname.replace(/index\.html$/,'')!==pathname.replace(/index\.html$/,'')||u.search||u.username||u.password)return null;const m=u.hash.match(/^#record=([a-f0-9-]+)$/i);return m&&UUID.test(m[1])?m[1].toLowerCase():null}catch{return null}
}
export function qrTarget(origin,pathname,id){if(!UUID.test(id))throw Error('Invalid ID');const u=new URL(pathname,origin);if(u.origin!==origin||!/^https?:$/.test(u.protocol))throw Error('Invalid route');u.search='';u.hash='record='+id.toLowerCase();return u.href}
export function recordingID(v){const s=String(v??'').trim();if(UUID.test(s))return s.toLowerCase();try{let u=new URL(s),m=u.pathname.match(/^\/recording\/([a-f0-9-]+)\/?$/i);return u.origin==='https://musicbrainz.org'&&!u.search&&!u.hash&&!u.username&&!u.password&&m&&UUID.test(m[1])?m[1].toLowerCase():null}catch{return null}}
export function historyURL(id){if(!UUID.test(id))throw Error('Invalid recording ID');const u=new URL('https://acousticbrainz.org/api/v1/low-level');u.searchParams.set('recording_ids',[0,1,2].map(i=>id.toLowerCase()+':'+i).join(';'));u.searchParams.set('features','rhythm.bpm;tonal.key_key;tonal.key_scale;tonal.key_strength');return u.href}
export function decodeHistory(obj,id){if(!UUID.test(id))throw Error('Invalid recording ID');const d=obj?.[id.toLowerCase()];if(!d||typeof d!=='object'||Array.isArray(d))return [];return [0,1,2].flatMap(i=>{let p=d[String(i)],b=p?.rhythm?.bpm,k=p?.tonal?.key_key,s=p?.tonal?.key_scale,c=p?.tonal?.key_strength; b=typeof b==='number'&&Number.isFinite(b)&&b>=30&&b<=300?b:null;const key=typeof k==='string'&&typeof s==='string'?camelot(k+' '+s):null;return b!==null||key?[{offset:i,bpm:b,key,keyStrength:typeof c==='number'&&c>=0&&c<=1?c:null}]:[]})}
export function searchLinks({artist,title,catalogue,barcode}){let q=[artist,title,catalogue,barcode].map(v=>clean(v,80)).filter(Boolean).join(' ').slice(0,240);if(!q)return [];return [['Discogs','https://www.discogs.com/search/?q='+encodeURIComponent(q)],['MusicBrainz','https://musicbrainz.org/search?type=recording&query='+encodeURIComponent(q)],['Bandcamp','https://bandcamp.com/search?q='+encodeURIComponent(q)],['Spotify','https://open.spotify.com/search/'+encodeURIComponent(q)],['SoundCloud','https://soundcloud.com/search?q='+encodeURIComponent(q)],['YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent(q)]];}
export function validRecord(input){
 const r={id:String(input.id||'').toLowerCase(),artist:clean(input.artist,120),title:clean(input.title,120),version:clean(input.version,80),catalogue:clean(input.catalogue,50),barcode:clean(input.barcode,14),matrix:clean(input.matrix,60),side:input.side==='B'?'B':'A',pressingConfirmed:input.pressingConfirmed===true,bpm:bpm(input.bpm),key:camelot(input.key),notes:clean(input.notes,200),source:clean(input.source,40),sourceRef:clean(input.sourceRef,150),updated:clean(input.updated,40)};
 if(!UUID.test(r.id||'')||(!r.artist&&!r.title))throw Error('Add an artist or title first.');
 if(String(input.bpm??'').trim()&&r.bpm===null)throw Error('BPM must be 30–300 or blank.');
 if(input.key&&!r.key)throw Error('Choose a valid Camelot key or Unknown.');
 if(r.barcode&&!validBarcode(r.barcode))throw Error('Barcode checksum is invalid. Leave blank if uncertain.');
 if(r.bpm===null&&!r.key){r.source='UNMEASURED';r.sourceRef=''}
 if(!['USER','PRINTED LABEL','ACOUSTICBRAINZ','UNMEASURED','LOCAL DJ METADATA','LOCAL ANALYSIS','MIXED METADATA'].includes(r.source)){r.source='USER';r.sourceRef=''}
 if(r.source==='ACOUSTICBRAINZ'&&!/^([a-f0-9-]+):[0-2](?:,[0-2]){0,2}$/.test(r.sourceRef))throw Error('Historical source must match a recording.');
 return r;
}
export function loadRecords(storage){try{const x=JSON.parse(storage.getItem(KEY)||'[]');if(!Array.isArray(x))return [];return x.slice(0,500).flatMap(v=>{try{return [validRecord(v)]}catch{return []}})}catch{return []}}
export function saveRecord(storage,record){let r=validRecord(record),a=loadRecords(storage).filter(x=>x.id!==r.id);if(a.length>=499)throw Error('Local crate full. Export or remove an old record first.');a.unshift(r);storage.setItem(KEY,JSON.stringify(a));return r;}
export function removeRecord(storage,id){storage.setItem(KEY,JSON.stringify(loadRecords(storage).filter(r=>r.id!==id)))}
