// Small factual, manually source-verified starter index; no pictures, audio or copied descriptions.
// Expand only with reviewed label/CC0 recording metadata. This is not a comprehensive catalogue.
export const releaseIndex=[{artist:'Ontology',title:'This Music Belongs To All Of Us',catalogue:'FR038',label:'Future Retro London',date:'2024-05-03',source:'https://futureretrolondon.bandcamp.com/album/fr038',tracks:[
 {position:'A1',version:'Original',mbid:'859035a9-66d0-4c6d-9772-ece8d4b64449',isrc:'UKN6K2400474'},
 {position:'A2',version:'DJ Sofa Remix',mbid:'50ec133e-519c-4733-b3d7-ef424d039eba',isrc:'UKN6K2400475'},
 {position:'B1',version:'Tim Reaper Remix',mbid:'02774e66-75f9-41c8-86da-74d3532f0fa9',isrc:'UKN6K2400476'},
 {position:'B2',version:'VIP Mix',mbid:'de663a7c-4d98-4660-997f-7400fb966b13',isrc:'UKN6K2400477'}]},
 {artist:'Mr Sensi & Tim Reaper',title:'FR021',catalogue:'FR021',label:'Future Retro London',date:'2023-09-01',source:'https://futureretrolondon.bandcamp.com/album/fr021',tracks:[{position:'A',title:'Strictly Ragga',version:'Original'},{position:'B',title:'FM Dial',version:'with Kid Lib'}]},
 {artist:'DJ Sofa',title:'FR011',catalogue:'FR011',label:'Future Retro London',date:'2023-04-07',source:'https://futureretrolondon.bandcamp.com/album/fr011',tracks:[{position:'A1',title:'Ready Set Go',version:'Original'},{position:'A2',title:'Panic At The Disco',version:'Original'},{position:'B1',artist:'DJ Sofa & Tim Reaper',title:'Helsinki To London Connection',version:'Original'},{position:'B2',title:'Ready Set Go',version:'Dev/Null Remix'}]},
 {artist:'Dwarde',title:'FR025 — Piper',catalogue:'FR025',label:'Future Retro London',date:'2023-11-03',source:'https://futureretrolondon.bandcamp.com/album/fr025',tracks:[{position:'A',title:'Piper',version:'Original'},{position:'B',title:'Piper',version:'DJ Chromz Remix'}]}];
const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function findLocalReleases(record,ocr=''){
 const words=norm([record.artist,record.title,record.catalogue,record.version,ocr].join(' ')),tokens=words.split(' '),has=x=>(' '+words+' ').includes(' '+norm(x)+' ');
 return releaseIndex.flatMap(r=>{
 const code=norm(r.catalogue),cm=code.match(/^([a-z]+)([0-9]+)$/),cat=has(r.catalogue),catOCR=!!cm&&tokens.some(t=>t.startsWith(cm[1])&&t.slice(cm[1].length).replace(/o/g,'0')===cm[2]);
 const artist=has(r.artist),title=!r.title.startsWith('FR')&&has(r.title),label=has(r.label)||has('Future Retro'),credit=r.tracks.some(t=>t.version.includes('Remix')&&has(t.version));
 const trackTitles=[...new Set(r.tracks.map(t=>t.title).filter(Boolean))].filter(t=>norm(t).length>=8&&has(t));
 const exact=cat||(catOCR&&(artist||label||trackTitles.length>0||credit))||(artist&&title)||(trackTitles.length>=2);
 const possible=exact||artist&&(label||credit||trackTitles.length>0)||credit||trackTitles.length>0;
 if(!possible)return[];
 return[{release:r,exact,evidence:[cat?'catalogue':catOCR?'OCR catalogue correction (O/0)':null,artist?'artist':null,title?'full title':null,label?'label':null,credit?'remix credit':null,trackTitles.length?trackTitles.length+' track title(s)':null].filter(Boolean).join(', ')}]
 }).sort((a,b)=>Number(b.exact)-Number(a.exact));
}
