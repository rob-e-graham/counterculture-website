import {UUID,clean} from './logic.mjs';
const norm=v=>clean(v,200).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const quote=v=>'"'+clean(v,120).replace(/[\\"]/g,'\\$&')+'"';
export function queryFor(record){let artist=clean(record.artist,120),title=clean(record.title,120),version=clean(record.version,80);if(!artist&&!title)return '';let a=[];if(artist)a.push('artistname:'+quote(artist));if(title)a.push('recording:'+quote(title+(version?' '+version:'')));return a.join(' AND ');}
// URL builder retained for future provider-authorized, properly identified rate-limited commercial backend only.
// Static site never calls this API directly.
export function apiURL(record){let q=queryFor(record);if(!q)return null;const u=new URL('https://musicbrainz.org/ws/2/recording');u.searchParams.set('query',q);u.searchParams.set('fmt','json');u.searchParams.set('limit','10');return u.href;}
export function searchPage(record){let q=queryFor(record);if(!q)return null;let u=new URL('https://musicbrainz.org/search');u.searchParams.set('query',q);u.searchParams.set('type','recording');u.searchParams.set('method','advanced');return u.href}
export function candidates(obj,record){
 if(!Array.isArray(obj?.recordings))throw Error('Expected official MusicBrainz recording search JSON.');
 let seen=new Set(),rows=[];
 for(let d of obj.recordings.slice(0,50)){if(!UUID.test(d?.id||'')||typeof d.title!=='string'||seen.has(d.id.toLowerCase()))continue;seen.add(d.id.toLowerCase());let credit=(Array.isArray(d['artist-credit'])?d['artist-credit']:[]).slice(0,8).map(a=>clean(a.name||a.artist?.name,100)+clean(a.joinphrase,12)).join(''),title=clean(d.title,160),disambiguation=clean(d.disambiguation,160),wantedTitle=norm(record.title),wantedVersion=norm(record.version),titleNorm=norm(title),artistMatch=norm(credit)===norm(record.artist)&&!!norm(record.artist),titleMatch=titleNorm===wantedTitle&&!!wantedTitle,versionMatch=!wantedVersion||norm(title+' '+disambiguation).includes(wantedVersion);let release=(Array.isArray(d.releases)?d.releases:[]).slice(0,5).flatMap(r=>UUID.test(r?.id||'')&&typeof r.title==='string'?[{id:r.id.toLowerCase(),title:clean(r.title,120),date:clean(r.date,12),country:clean(r.country,12)}]:[]);
 rows.push({id:d.id.toLowerCase(),title,artist:credit,disambiguation,lengthMs:Number.isFinite(d.length)&&d.length>0&&d.length<86400000?d.length:null,release,label:artistMatch&&titleMatch&&versionMatch?'Exact text match · verify version':'Possible match · verify recording',rank:(artistMatch?2:0)+(titleMatch?2:0)+(versionMatch?1:0)})
 }
 return rows.sort((a,b)=>b.rank-a.rank).slice(0,12);
}
