const root=document.getElementById("stationScan");
if(root){
 const el=id=>document.getElementById(id), list=el("scanResults"), region=el("scanRegion"), query=el("scanQuery");
 const norm=s=>String(s).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 const statuses={
 "native-user-confirmed":"Previously worked on iPhone; integration permission unconfirmed.",
 "native-candidate":"Published listening source; integration permission unconfirmed.",
 "native-candidate-two-channels":"Published listening sources; integration permission unconfirmed.",
 "native-playlist-candidate":"Published playlist; secure playback and permission unconfirmed.",
 "user-failed-held":"Secure playback failed previously; permission / compatible source pending.",
 "scheduled-show-not-separate-station":"Scheduled show, not a separate live station.",
 "archive-only":"Archive only; not a live radio station."
 };
 const make=(tag,txt,cls)=>{let e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e};
 function render(rows){
   const loc=region.value, terms=norm(query.value.trim()).split(/\s+/).filter(Boolean);
   const found=rows.filter(r=>(!loc||norm(r.city+" "+r.region).includes(norm(loc)))&&terms.every(t=>norm([r.name,r.city,r.region,...r.styles].join(" ")).includes(t)));
   el("scanCount").textContent=found.length+" match"+(found.length===1?"":"es")+" · curated directory, not an RF scan";
   list.replaceChildren();
   for(const r of found){
      const article=make("article","","scanCard");
      article.append(make("h3",r.name),make("p",r.city+" · "+r.region+" · "+r.styles.join(" / ")),make("p",statuses[r.technicalStatus]||"Official link only; secure integration not verified.","scanState"));
      for(const [txt,raw] of [["Visit official station",r.officialURL],["Source evidence",r.sourceURL]]){
         const url=new URL(raw);if(url.protocol!=="https:"||url.username||url.password)continue;
         if(url.hostname==="mixcloud.com"||url.hostname.endsWith(".mixcloud.com")){if(txt==="Visit official station")article.append(make("p","Provider link held: commercial permission pending.","scanState"));continue;}
         const a=make("a",txt,"button");a.href=url.href;a.rel="noopener noreferrer";a.target="_blank";article.append(a);
      }
      list.append(article);
   }
   if(!found.length)list.append(make("p","No verified matches. Choose another city or style."));
 }
 fetch("/boombox/station-scan.json",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
   if(d.schemaVersion!==1||!Array.isArray(d.stations))throw Error();
   query.addEventListener("input",()=>render(d.stations));region.addEventListener("change",()=>render(d.stations));
   el("scanReset").onclick=()=>{query.value="";region.value="";render(d.stations)};
   render(d.stations);
 }).catch(()=>el("scanCount").textContent="Directory unavailable. Try again later.");
}
