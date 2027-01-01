const REGIONS=new Set(['VIC','NSW','QLD','SA','WA','TAS','ACT','NT','NZ']);
export const STYLES=['Drum & bass','Jungle','UK garage','Dubstep / 140','Breaks','Hardcore / rave','Bass / other','Dub / reggae'];
const STYLE=new Set(STYLES);
const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ');
const finiteDate=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&finiteDate(s)&&new Date(s).toISOString().slice(0,10)===s;
const checked=s=>finiteDate(s)&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(s);
const absolute=s=>{try{const u=new URL(s);return u.protocol==='https:'&&u.hostname.includes('.')&&!u.username&&!u.password&&!u.port&&u.hostname!=='localhost'&&!/^\d+\./.test(u.hostname)&&!u.hostname.endsWith('.local')?u:null}catch{return null}};
const cleanUrl=s=>{const u=absolute(s);if(!u)return '';u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return u.href};
const text=(v,min=1,max=180)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u001f]/.test(v);
export const localDay=(ms,tz)=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);
const datePlus=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const safeTZ=(s)=>{try{return typeof s==='string'&&(/^Australia\//.test(s)||s==='Pacific/Auckland')&&!!localDay(0,s)}catch{return false}};
export function review(row,now=Date.now()){
 const problems=[];
 if(!row||typeof row!=='object')return ['invalid row'];
 if(row.reviewStatus!=='approved')problems.push('review not approved');
 if(!text(row.id,3,90)||!text(row.title)||!text(row.city)||!text(row.venue)||!REGIONS.has(row.region))problems.push('identity/location');
 if(!day(row.date)||!safeTZ(row.timezone))problems.push('date/timezone');
 if(row.endDate!=null&&(!day(row.endDate)||row.endDate<row.date))problems.push('invalid end date');
 if(row.startLocal!==null&&(!checked(row.startLocal)||!safeTZ(row.timezone)||localDay(Date.parse(row.startLocal),row.timezone)!==row.date))problems.push('start date conflict');
 if(row.endLocal!==null&&(!checked(row.endLocal)||row.startLocal===null||Date.parse(row.endLocal)<Date.parse(row.startLocal)))problems.push('end date conflict');
 if(!Array.isArray(row.genres)||!row.genres.length||row.genres.some(x=>!STYLE.has(x)))problems.push('genre evidence');
 if(!Array.isArray(row.lineup)||row.lineup.some(x=>!text(x,1,100)))problems.push('lineup evidence');
 if(!text(row.sourceName)||!absolute(row.sourceUrl)||!['promoter','venue','official-ticket','official-event'].includes(row.sourceType))problems.push('source must be official');
 if(row.ticketUrl!==null&&(!absolute(row.ticketUrl)||row.ticketVerified!==true))problems.push('ticket not verified');
 if(row.ticketUrl===null&&row.ticketVerified===true)problems.push('missing ticket link');
 const checkedOn=day(row.checkedAt)&&safeTZ(row.timezone)?localDay(now,row.timezone):null;
 if(checkedOn?(row.checkedAt>checkedOn||row.checkedAt<datePlus(checkedOn,-7)):(!checked(row.checkedAt)||Date.parse(row.checkedAt)>now||now-Date.parse(row.checkedAt)>7*86400000))problems.push('stale/unverified check');
 if(!['listed','sold-out','allocation-exhausted','door-only','cancelled','postponed'].includes(row.status))problems.push('unknown status');
 if(row.status==='cancelled'||row.status==='postponed')problems.push('not upcoming');
 if(day(row.date)&&safeTZ(row.timezone)){
  const today=localDay(now,row.timezone),end=row.endLocal&&Date.parse(row.endLocal);
  if(end?end<=now:(row.endDate||row.date)<today)problems.push('past event');
 }
 return problems;
}
export function selectRows(rows,now=Date.now()){
 const accepted=[],held=[];const ids=new Set(),keys=new Set(),ticketKeys=new Map();
 for(const row of rows){
  const why=review(row,now);
  if(why.length){held.push({id:row?.id??null,why});continue}
  const identity=[norm(row.title),row.date,norm(row.city),norm(row.venue)].join('|');
  const link=cleanUrl(row.ticketUrl),dateLink=link&&[link,row.date,norm(row.city)].join('|');
  if(ids.has(row.id)||keys.has(identity)||(dateLink&&ticketKeys.has(dateLink))){held.push({id:row.id,why:['duplicate or competing event; manual reconcile']});continue}
  ids.add(row.id);keys.add(identity);if(dateLink)ticketKeys.set(dateLink,row.id);accepted.push(row);
 }
 accepted.sort((a,b)=>a.date.localeCompare(b.date)||((a.startLocal?Date.parse(a.startLocal):Infinity)-(b.startLocal?Date.parse(b.startLocal):Infinity))||a.city.localeCompare(b.city)||a.title.localeCompare(b.title));
 return {accepted,held};
}
export function matches(row,filters,now=Date.now()){
 if(review(row,now).length)return false;
 if(filters.region&&filters.region!==row.region)return false;
 if(filters.style&&!row.genres.includes(filters.style))return false;
 const today=localDay(now,row.timezone);
 if(filters.when==='today'&&(row.date>today||(row.endDate||row.date)<today)&&!(row.startLocal&&row.endLocal&&Date.parse(row.startLocal)<=now&&Date.parse(row.endLocal)>now))return false;
 if(filters.when==='7days'&&row.date>datePlus(today,6))return false;
 if(filters.when==='30days'&&row.date>datePlus(today,29))return false;
 const q=norm(filters.q);if(q&&!norm([row.title,row.city,row.venue,row.region,...row.genres,...row.lineup].join(' ')).includes(q))return false;
 return true;
}
export const displayDate=s=>new Intl.DateTimeFormat('en-AU',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(Date.parse(s));
