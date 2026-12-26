// Version-aware exact DJ metadata match (port of native Build28 SetCSV / LocalDJMetadata).
import {clean,bpm,camelot} from './logic.mjs';
const norm=v=>String(v??'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
export function parseCSV(text){
 if(typeof text!=='string'||text.length>1000000)throw Error('CSV too large (maximum 1 MB).');
 let rows=[],row=[],field='',quoted=false,afterQuote=false;
 function fieldEnd(){row.push(field);field='';afterQuote=false;if(row.length>100)throw Error('CSV column limit exceeded.')}
 function rowEnd(){fieldEnd();if(row.some(x=>x!=='')){rows.push(row);if(rows.length>2001)throw Error('CSV maximum 2,000 data rows.')}row=[]}
 for(let i=0;i<text.length;i++){let c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;afterQuote=true}}else field+=c}
 else if(c===',' ){fieldEnd()}
 else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;rowEnd()}
 else if(c==='"'&&!field&&!afterQuote){quoted=true}
 else if(afterQuote&&!/\s/.test(c)||c==='"'){throw Error('Invalid quoted CSV.')}
 else if(!afterQuote)field+=c
 if(field.length>10000)throw Error('CSV field too large.');
 }if(quoted)throw Error('Unclosed CSV quote.');if(row.length||field)rowEnd();return rows;
}
export function djRows(text){
 let rows=parseCSV(text);if(!rows.length)throw Error('No CSV rows.');let h=rows.shift().map(v=>norm(v.replace(/^\uFEFF/,'')));
 const col=(aliases)=>aliases.map(x=>h.indexOf(x)).find(n=>n>=0);
 const A=col(['artist','track artist']),T=col(['title','track title','track name']),C=col(['catalog number','catalogue number','catalogue','catalog no','catno']),B=col(['bpm','tempo']),K=col(['key','initial key','tonality']),V=col(['version','mix','remix']),Q=col(['cues json']);
 if(A===undefined||T===undefined||C===undefined)throw Error('CSV needs Artist, Title and Catalog Number columns for exact match.');
 return rows.slice(0,2000).flatMap((r,i)=>{let artist=clean(r[A],120),title=clean(r[T],120),version=clean(r[V],80),catalogue=clean(r[C],50);if(!artist||!title||!catalogue)return [];
 if(version)title=title+' ('+version+')';let bb=bpm(r[B]),kk=camelot(r[K]);if(bb===null&&!kk)return [];
 let cues=[];try{let q=JSON.parse(r[Q]||'[]');if(Array.isArray(q))cues=q.slice(0,8).flatMap(c=>typeof c?.label==='string'&&Number.isFinite(c.seconds)&&c.seconds>=0&&c.seconds<=86400?[clean(c.label,30)+' '+Number(c.seconds).toFixed(2)+' s']:[])}catch{}
 return [{row:i+2,artist,title,catalogue,bpm:bb,key:kk,cues}];});
}
export function exactDJMatches(rows,r){let a=norm(r.artist),t=norm(r.title+(r.version?' ('+r.version+')':'')),c=norm(r.catalogue);if(!a||!t||!c)return [];return rows.filter(x=>norm(x.artist)===a&&norm(x.title)===t&&norm(x.catalogue)===c).slice(0,20)}
