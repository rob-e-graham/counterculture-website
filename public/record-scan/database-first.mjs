import{UUID,clean}from'./logic.mjs';
const norm=v=>clean(v,220).normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
const credit=a=>Array.isArray(a)?a.map(c=>String(c.name||c.artist?.name||'')+String(c.joinphrase||'')).join(''):'';
// Native permitted MusicBrainz release lookup / CC0 export. Exact identity only.
export function releaseMatches(raw,r){
 const a=norm(r.artist),t=norm(r.title+(r.version?' ('+r.version+')':'')),cat=norm(r.catalogue),barcode=String(r.barcode||'').trim();if(!a||!t||!cat)return [];
 const releases=Array.isArray(raw?.releases)?raw.releases:[raw];if(releases.length>200)throw Error('Maximum 200 release rows.');const out=[];
 for(const rel of releases){if(!UUID.test(rel?.id||'')||!Array.isArray(rel?.media)||!rel['label-info']?.some(l=>norm(l['catalog-number'])===cat)||barcode&&barcode!==String(rel.barcode||''))continue;
  for(const media of rel.media.slice(0,30)){if(!/vinyl/i.test(String(media.format||'')))continue;for(const track of (media.tracks||[]).slice(0,200)){
    const rec=track.recording,id=rec?.id,side=String(track.number||'').trim().toUpperCase();if(!UUID.test(id||'')||!new RegExp('^'+(r.side==='B'?'B':'A')+'(?:[0-9]+)?$').test(side))continue;
    const title=track.title||rec.title,artist=credit(track['artist-credit']||rec['artist-credit']);if(norm(title)!==t||norm(artist)!==a)continue;
    out.push({id:id.toLowerCase(),releaseId:rel.id.toLowerCase(),releaseTitle:clean(rel.title,120),artist:clean(artist,120),title:clean(title,160),side,barcode:clean(rel.barcode,14),catalogue:clean(r.catalogue,50)});
  }}
 }
 return out.filter((x,i,ls)=>ls.findIndex(y=>y.id===x.id&&y.releaseId===x.releaseId&&y.side===x.side)===i).slice(0,20);
}
// Conservative: only agreement from >=2 historical submissions. Exact MBID is user-confirmed.
// No false certainty: BPM half/double disagreements and low/unknown key strength stay unknown.
export function historyConsensus(rows){let tempos=rows.filter(x=>x.bpm!==null),keys=rows.filter(x=>x.key);let bpm=null,key=null;
 if(tempos.length>=2&&Math.max(...tempos.map(x=>x.bpm))-Math.min(...tempos.map(x=>x.bpm))<=1)bpm=Math.round(tempos.reduce((a,b)=>a+b.bpm,0)/tempos.length*10)/10;
 if(keys.length>=2&&keys.every(x=>x.key===keys[0].key&&x.keyStrength!==null&&x.keyStrength>=.65))key=keys[0].key;
 return{bpm,key,offsets:rows.map(x=>x.offset).join(',')};
}
