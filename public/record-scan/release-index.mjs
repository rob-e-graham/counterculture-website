// Small factual, manually source-verified starter index; no pictures, audio or copied descriptions.
// Expand only with reviewed label/CC0 recording metadata. This is not a comprehensive catalogue.
export const releaseIndex=[{artist:'Ontology',title:'This Music Belongs To All Of Us',catalogue:'FR038',label:'Future Retro London',date:'2024-05-03',source:'https://futureretrolondon.bandcamp.com/album/fr038',tracks:[
 {position:'A1',version:'Original',mbid:'859035a9-66d0-4c6d-9772-ece8d4b64449',isrc:'UKN6K2400474'},
 {position:'A2',version:'DJ Sofa Remix',mbid:'50ec133e-519c-4733-b3d7-ef424d039eba',isrc:'UKN6K2400475'},
 {position:'B1',version:'Tim Reaper Remix',mbid:'02774e66-75f9-41c8-86da-74d3532f0fa9',isrc:'UKN6K2400476'},
 {position:'B2',version:'VIP Mix',mbid:'de663a7c-4d98-4660-997f-7400fb966b13',isrc:'UKN6K2400477'}]}];
const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function findLocalReleases(record,ocr=''){const words=norm([record.artist,record.title,record.catalogue,record.version,ocr].join(' '));const has=x=>(' '+words+' ').includes(' '+norm(x)+' ');return releaseIndex.flatMap(r=>{let cat=has(r.catalogue),artist=has(r.artist),title=has(r.title),label=has(r.label)||has('Future Retro'),remix=r.tracks.some(t=>t.version.includes('Remix')&&has(t.version));let exact=cat||(artist&&title),possible=exact||artist&&(label||remix)||remix;if(!possible)return[];return[{release:r,exact,evidence:[cat?'catalogue':null,artist?'artist':null,title?'full title':null,label?'label':null,remix?'remix credit':null].filter(Boolean).join(', ')}]})}
